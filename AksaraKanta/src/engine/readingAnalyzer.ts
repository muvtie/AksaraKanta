import type {
  ReadingAnalysisResult,
  ReadingWordDiagnosis,
  ReadingWordStatus,
  RiskLevel,
} from '../types';
import { syllabifyWord } from './syllabifier';

/** Ambang batas jeda keraguan fonologis (> 600 ms). */
export const HESITATION_THRESHOLD_MS = 600;

const MIRROR_LETTER_PAIRS = new Set([
  'b:d',
  'd:b',
  'p:q',
  'q:p',
  'm:w',
  'w:m',
  'u:n',
  'n:u',
  'b:p',
  'p:b',
  'd:q',
  'q:d',
]);

interface NormalizedToken {
  display: string;
  norm: string;
}

interface SpokenUnit {
  display: string;
  norm: string;
  repeated: boolean;
}

function normalizeLexicalWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}-]+$/gu, '')
    .replace(/-+$/g, '');
}

function tokenizeTargetWords(targetText: string): NormalizedToken[] {
  const parts = targetText.trim().split(/\s+/).filter(Boolean);
  const tokens: NormalizedToken[] = [];
  for (const part of parts) {
    const display = part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const norm = display.toLowerCase();
    if (norm) {
      tokens.push({ display, norm });
    }
  }
  return tokens;
}

function isInternalStutterHyphen(rawToken: string): {
  isStutter: boolean;
  resolvedNorm: string;
} {
  const cleaned = rawToken.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (!cleaned.includes('-')) {
    return { isStutter: false, resolvedNorm: cleaned };
  }
  const segments = cleaned.split('-').filter(Boolean);
  if (segments.length >= 2) {
    const last = segments[segments.length - 1];
    const allPrefixes = segments
      .slice(0, -1)
      .every((seg) => seg !== last && last.startsWith(seg));
    if (allPrefixes) {
      return { isStutter: true, resolvedNorm: last };
    }
  }
  return { isStutter: false, resolvedNorm: cleaned };
}

function consolidateSpokenTranscript(
  spokenTranscript: string,
  targetWords: NormalizedToken[]
): SpokenUnit[] {
  const rawParts = spokenTranscript.trim().split(/\s+/).filter(Boolean);
  const targetBigrams = new Set<string>();
  for (let i = 0; i < targetWords.length - 1; i += 1) {
    targetBigrams.add(`${targetWords[i].norm} ${targetWords[i + 1].norm}`);
  }

  const units: SpokenUnit[] = [];
  let idx = 0;

  while (idx < rawParts.length) {
    const currentRaw = rawParts[idx];
    const trimmedPunct = currentRaw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}-]+$/gu, '');
    const endsWithHyphen = trimmedPunct.endsWith('-');
    const internal = isInternalStutterHyphen(trimmedPunct);
    const currentNorm = internal.isStutter
      ? internal.resolvedNorm
      : normalizeLexicalWord(trimmedPunct);

    if (!currentNorm) {
      idx += 1;
      continue;
    }

    // Penggalan gagap eksplisit berakhiran tanda hubung, mis. "du- duduk" atau "me- me- membawa"
    if (endsWithHyphen && idx + 1 < rawParts.length) {
      const nextRaw = rawParts[idx + 1];
      const nextNorm = normalizeLexicalWord(nextRaw);
      if (nextNorm && (nextNorm === currentNorm || nextNorm.startsWith(currentNorm))) {
        units.push({
          display: `${currentRaw} ${nextRaw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')}`,
          norm: nextNorm,
          repeated: true,
        });
        idx += 2;
        continue;
      }
    }

    // Pengulangan kata penuh berurutan (mis. "bola bola") bila teks target tidak memuat frasa tersebut
    if (idx + 1 < rawParts.length) {
      const nextRaw = rawParts[idx + 1];
      const nextNorm = normalizeLexicalWord(nextRaw);
      if (
        nextNorm === currentNorm &&
        !targetBigrams.has(`${currentNorm} ${nextNorm}`)
      ) {
        const cleanNext = nextRaw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        units.push({
          display: `${currentRaw} ${cleanNext}`,
          norm: nextNorm,
          repeated: true,
        });
        idx += 2;
        continue;
      }
    }

    units.push({
      display: currentRaw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''),
      norm: currentNorm,
      repeated: internal.isStutter,
    });
    idx += 1;
  }

  return units;
}

export function isTransposedOrMirrorWord(targetNorm: string, spokenNorm: string): boolean {
  if (!targetNorm || !spokenNorm || targetNorm === spokenNorm) return false;

  // 1. Pembalikan huruf/fonem (anagram/metatesis seperti kelapa -> kepala, batu -> tabu)
  if (targetNorm.length >= 2 && targetNorm.length === spokenNorm.length) {
    const sortedTarget = [...targetNorm].sort().join('');
    const sortedSpoken = [...spokenNorm].sort().join('');
    if (sortedTarget === sortedSpoken) {
      return true;
    }

    // 2. Pertukaran huruf cermin khas disleksia (b/d, p/q, m/w, u/n seperti buku -> duku, bola -> dola)
    let diffCount = 0;
    let allDiffsAreMirror = true;
    for (let i = 0; i < targetNorm.length; i += 1) {
      if (targetNorm[i] !== spokenNorm[i]) {
        diffCount += 1;
        if (!MIRROR_LETTER_PAIRS.has(`${targetNorm[i]}:${spokenNorm[i]}`)) {
          allDiffsAreMirror = false;
          break;
        }
      }
    }
    if (diffCount > 0 && allDiffsAreMirror) {
      return true;
    }
  }

  // 3. Pembalikan urutan suku kata utuh
  const targetSyl = syllabifyWord(targetNorm);
  const spokenSyl = syllabifyWord(spokenNorm);
  if (
    targetSyl.length >= 2 &&
    targetSyl.length === spokenSyl.length &&
    [...targetSyl].sort().join('|') === [...spokenSyl].sort().join('|')
  ) {
    return true;
  }

  return false;
}

function charEditDistance(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array<number>(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const subCost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + subCost
      );
    }
  }
  return dp[a.length][b.length];
}

function computeSubstitutionCost(targetNorm: string, spokenNorm: string): number {
  if (targetNorm === spokenNorm) return 0;
  if (isTransposedOrMirrorWord(targetNorm, spokenNorm)) return 0.4;

  const maxLen = Math.max(targetNorm.length, spokenNorm.length);
  if (maxLen === 0) return 1;
  const ratio = charEditDistance(targetNorm, spokenNorm) / maxLen;
  return ratio <= 0.5 ? 0.65 : 0.9;
}

interface AlignedTargetEntry {
  targetIndex: number;
  spokenUnit: SpokenUnit | null;
  extraStutterAttached: boolean;
}

function alignWordSequences(
  targets: NormalizedToken[],
  spoken: SpokenUnit[]
): AlignedTargetEntry[] {
  const n = targets.length;
  const m = spoken.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array<number>(m + 1).fill(0)
  );
  const trace: Array<Array<'match' | 'delete' | 'insert'>> = Array.from(
    { length: n + 1 },
    () => Array<'match' | 'delete' | 'insert'>(m + 1).fill('match')
  );

  for (let i = 1; i <= n; i += 1) {
    dp[i][0] = i * 1.0;
    trace[i][0] = 'delete';
  }
  for (let j = 1; j <= m; j += 1) {
    dp[0][j] = j * 1.0;
    trace[0][j] = 'insert';
  }

  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const matchCost =
        dp[i - 1][j - 1] + computeSubstitutionCost(targets[i - 1].norm, spoken[j - 1].norm);
      const deleteCost = dp[i - 1][j] + 1.0;
      const isPrefixStutter =
        j < m &&
        spoken[j - 1].norm.length >= 2 &&
        targets[i - 1].norm !== spoken[j - 1].norm &&
        targets[i - 1].norm.startsWith(spoken[j - 1].norm);
      const insertCost = dp[i][j - 1] + (isPrefixStutter ? 0.35 : 1.0);

      if (matchCost <= deleteCost && matchCost <= insertCost) {
        dp[i][j] = matchCost;
        trace[i][j] = 'match';
      } else if (deleteCost <= insertCost) {
        dp[i][j] = deleteCost;
        trace[i][j] = 'delete';
      } else {
        dp[i][j] = insertCost;
        trace[i][j] = 'insert';
      }
    }
  }

  const aligned: AlignedTargetEntry[] = targets.map((_, idx) => ({
    targetIndex: idx,
    spokenUnit: null,
    extraStutterAttached: false,
  }));

  let i = n;
  let j = m;
  let pendingInsertedStutterForNext = false;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && trace[i][j] === 'match') {
      aligned[i - 1] = {
        targetIndex: i - 1,
        spokenUnit: spoken[j - 1],
        extraStutterAttached: pendingInsertedStutterForNext,
      };
      pendingInsertedStutterForNext = false;
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || trace[i][j] === 'delete')) {
      aligned[i - 1] = {
        targetIndex: i - 1,
        spokenUnit: null,
        extraStutterAttached: false,
      };
      pendingInsertedStutterForNext = false;
      i -= 1;
    } else {
      const inserted = spoken[j - 1];
      if (
        i < n &&
        aligned[i]?.spokenUnit &&
        (inserted.norm === targets[i].norm ||
          (inserted.norm.length >= 2 && targets[i].norm.startsWith(inserted.norm)))
      ) {
        aligned[i].extraStutterAttached = true;
      } else if (
        i > 0 &&
        (inserted.norm === targets[i - 1].norm ||
          (inserted.norm.length >= 2 && targets[i - 1].norm.startsWith(inserted.norm)))
      ) {
        pendingInsertedStutterForNext = true;
      }
      j -= 1;
    }
  }

  return aligned;
}

function deriveQuickPhonologicalScore(params: {
  accuracyPercent: number;
  hesitationCount: number;
  transposedCount: number;
  repetitionCount: number;
}): { score: number; risk: RiskLevel } {
  const accuracyDeficit = Math.max(0, 100 - params.accuracyPercent);
  const accPts = Math.min(40, Math.round(accuracyDeficit * 0.9));
  const hesPts = Math.min(25, params.hesitationCount * 7);
  const transPts = Math.min(25, params.transposedCount * 12);
  const repPts = Math.min(10, params.repetitionCount * 5);

  const score = Math.max(0, Math.min(100, accPts + hesPts + transPts + repPts));
  const risk: RiskLevel = score >= 65 ? 'high' : score >= 35 ? 'moderate' : 'low';
  return { score, risk };
}

export function analyzeReading(
  targetText: string,
  spokenTranscript: string,
  durationSec: number,
  pauseTimestampsMs: number[] = [],
  metadata?: { studentId?: string; passageId?: string }
): ReadingAnalysisResult {
  const validPauses = pauseTimestampsMs.filter(
    (ms) => Number.isFinite(ms) && ms >= 0
  );
  const hesitationCount = validPauses.filter(
    (ms) => ms > HESITATION_THRESHOLD_MS
  ).length;
  const averagePauseMs =
    validPauses.length > 0
      ? Math.round(validPauses.reduce((acc, v) => acc + v, 0) / validPauses.length)
      : 0;
  const longestPauseMs = validPauses.length > 0 ? Math.max(...validPauses) : 0;

  const targetWords = tokenizeTargetWords(targetText);
  if (targetWords.length === 0) {
    return {
      id: 'reading-empty',
      studentId: metadata?.studentId ?? 'anonymous',
      passageId: metadata?.passageId ?? 'custom-passage',
      analyzedAt: new Date().toISOString(),
      mode: 'deterministic',
      durationSeconds: Math.max(0, durationSec),
      wpm: 0,
      wordsPerMinute: 0,
      accuracyPercent: 0,
      hesitationCount,
      averagePauseMs,
      longestPauseMs,
      repetitionCount: 0,
      transposedCount: 0,
      omittedCount: 0,
      substitutedCount: 0,
      verbatimErrorCount: 0,
      difficultWords: [],
      phonologicalScore: 0,
      riskLevel: 'low',
      wordDiagnoses: [],
      verbatimTranscript: spokenTranscript,
      pedagogicalSummary: 'Belum ada teks sasaran yang dianalisis.',
    };
  }

  const spokenUnits = consolidateSpokenTranscript(spokenTranscript, targetWords);
  const alignment = alignWordSequences(targetWords, spokenUnits);

  let correctCount = 0;
  let omittedCount = 0;
  let substitutedCount = 0;
  let transposedCount = 0;
  let repetitionCount = 0;
  const difficultSet = new Set<string>();

  const wordDiagnoses: ReadingWordDiagnosis[] = alignment.map((entry, idx) => {
    const target = targetWords[idx];
    const pauseBeforeMs = validPauses[idx] ?? 0;
    const isHesitant = pauseBeforeMs > HESITATION_THRESHOLD_MS;

    let status: ReadingWordStatus;
    let spokenWord = '';
    let note: string | undefined;

    if (!entry.spokenUnit) {
      status = 'omitted';
      omittedCount += 1;
      note = 'Kata terlewat saat membaca nyaring.';
    } else {
      spokenWord = entry.spokenUnit.display;
      const isSameLexeme = entry.spokenUnit.norm === target.norm;
      const hasRepetition = entry.spokenUnit.repeated || entry.extraStutterAttached;

      if (isSameLexeme && hasRepetition) {
        status = 'repeated';
        repetitionCount += 1;
        note = 'Pengulangan suku kata/kata sebelum berhasil mengucapkan penuh.';
      } else if (isSameLexeme) {
        status = 'correct';
        correctCount += 1;
        if (isHesitant) {
          note = `Jeda keraguan ${pauseBeforeMs}ms (> ${HESITATION_THRESHOLD_MS}ms) sebelum kata.`;
        }
      } else if (isTransposedOrMirrorWord(target.norm, entry.spokenUnit.norm)) {
        status = 'transposed';
        transposedCount += 1;
        if (hasRepetition) repetitionCount += 1;
        note = `Indikasi pembalikan fonem/huruf cermin: "${target.display}" diucapkan "${spokenWord}".`;
      } else {
        status = 'substituted';
        substitutedCount += 1;
        if (hasRepetition) repetitionCount += 1;
        note = `Penggantian kata: "${target.display}" diucapkan "${spokenWord}".`;
      }
    }

    if (status !== 'correct' || isHesitant) {
      difficultSet.add(target.norm);
    }

    return {
      wordIndex: idx,
      targetWord: target.display,
      spokenWord,
      pauseBeforeMs,
      isHesitant,
      status,
      note,
    };
  });

  const attemptedWords = targetWords.length - omittedCount;
  const wpm =
    durationSec > 0 ? Math.round((attemptedWords / durationSec) * 60) : 0;
  const accuracyPercent =
    Math.round((correctCount / targetWords.length) * 10000) / 100;
  const verbatimErrorCount = omittedCount + substitutedCount + transposedCount;
  const difficultWords = Array.from(difficultSet);

  const { score: phonologicalScore, risk: riskLevel } = deriveQuickPhonologicalScore({
    accuracyPercent,
    hesitationCount,
    transposedCount,
    repetitionCount,
  });

  const pedagogicalSummary =
    riskLevel === 'low'
      ? `Kelancaran baca baik (${wpm} KPM, akurasi ${accuracyPercent}%). Pertahankan latihan membaca nyaring harian.`
      : `Teridentifikasi akurasi ${accuracyPercent}% (${wpm} KPM) dengan ${hesitationCount} jeda >${HESITATION_THRESHOLD_MS}ms dan ${transposedCount} transposisi fonem/huruf cermin. Disarankan latihan suku kata berwarna pada ${difficultWords.length} kata sasaran.`;

  return {
    id: `reading-${Date.now()}`,
    studentId: metadata?.studentId ?? 'anonymous',
    passageId: metadata?.passageId ?? 'custom-passage',
    analyzedAt: new Date().toISOString(),
    mode: 'deterministic',
    durationSeconds: Math.max(0, durationSec),
    wpm,
    wordsPerMinute: wpm,
    accuracyPercent,
    hesitationCount,
    averagePauseMs,
    longestPauseMs,
    repetitionCount,
    transposedCount,
    omittedCount,
    substitutedCount,
    verbatimErrorCount,
    difficultWords,
    phonologicalScore,
    riskLevel,
    wordDiagnoses,
    verbatimTranscript: spokenTranscript,
    pedagogicalSummary,
  };
}
