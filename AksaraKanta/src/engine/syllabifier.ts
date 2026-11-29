/**
 * Mesin Pemenggal Suku Kata Deterministik Bahasa Indonesia (Kaidah Fonotaktik KBBI / EYD V).
 * Menangani digraf konsonan (ng, ny, sy, kh), diftong (ai, au, oi, ei) vs hiatus vokal,
 * pola V-KV, VK-KV, KVK-KV, kluster konsonan, serta awalan morfologis kata dasar SD.
 */

export interface SyllabifiedToken {
  type: 'word' | 'whitespace' | 'punctuation';
  raw: string;
  syllables: string[];
}

interface PhonemeUnit {
  text: string;
  kind: 'V' | 'C';
}

const VOWELS = new Set(['a', 'i', 'u', 'e', 'o']);
const CONSONANT_DIGRAPHS = ['ng', 'ny', 'sy', 'kh'] as const;
const DIPHTHONGS = new Set(['ai', 'au', 'oi', 'ei']);

/** Kata pendek sehari-hari yang berakhir dengan deret vokal hiatus (bukan diftong). */
const HIATUS_VOWEL_WORDS = new Set([
  'mau',
  'bau',
  'tau',
  'kue',
  'doa',
  'dua',
  'tua',
  'dia',
  'ia',
]);

/** Pengecualian morfologis kata berimbuhan populer pada bacaan SD. */
const EXPLICIT_WORD_SYLLABLES: Record<string, string[]> = {
  belajar: ['be', 'la', 'jar'],
  pelajar: ['pe', 'la', 'jar'],
  pelajaran: ['pe', 'la', 'ja', 'ran'],
  bekerja: ['be', 'ker', 'ja'],
  pekerja: ['pe', 'ker', 'ja'],
  pekerjaan: ['pe', 'ker', 'ja', 'an'],
  berangkat: ['be', 'rang', 'kat'],
  mengapa: ['me', 'nga', 'pa'],
  pengap: ['pe', 'ngap'],
  pengin: ['pe', 'ngin'],
};

/**
 * Daftar pangkal kata berawalan vokal umum agar awalan tertutup (meng-, peng-, ber-, ter-, per-)
 * tidak melebur ke suku kata berikutnya (mis. meng + ambil -> meng-am-bil, bukan me-ngam-bil).
 */
const VOWEL_INITIAL_ROOTS = [
  'ambil',
  'ajar',
  'atur',
  'isi',
  'ukur',
  'ingat',
  'ikat',
  'ikut',
  'antar',
  'angkat',
  'anggap',
  'olah',
  'obat',
  'ubah',
  'ucap',
  'uji',
  'ulang',
  'ejek',
  'ekor',
  'intip',
  'injak',
  'undang',
  'urus',
  'ukir',
  'ajak',
  'aduk',
  'amat',
  'ancam',
  'angkut',
  'asuh',
  'awas',
  'alam',
  'arah',
  'arti',
  'aman',
  'ampun',
  'andal',
  'anjur',
  'antre',
  'apung',
  'arsir',
  'asah',
  'asin',
  'ayun',
  'edar',
  'eja',
  'elus',
  'embun',
  'empuk',
  'endap',
  'idam',
  'ikhlas',
  'iklan',
  'imbau',
  'impor',
  'inap',
  'indah',
  'iring',
  'isap',
  'istirahat',
  'izin',
  'obrol',
  'oles',
  'oper',
  'uap',
  'ulur',
  'umum',
  'unggul',
  'ungkap',
  'ungkit',
  'unjuk',
  'untung',
  'upah',
  'urai',
  'urut',
  'usaha',
  'usik',
  'usir',
  'usul',
  'utama',
  'utang',
  'utus',
] as const;

const CLOSED_PREFIXES = ['meng', 'peng', 'ber', 'ter', 'per'] as const;

function applyOriginalCasing(originalWord: string, lowerSyllables: string[]): string[] {
  const result: string[] = [];
  let cursor = 0;
  for (const part of lowerSyllables) {
    result.push(originalWord.slice(cursor, cursor + part.length));
    cursor += part.length;
  }
  return result;
}

function isVerbalLocativeSuffixAi(lowerWord: string): boolean {
  if (lowerWord.length < 6 || !lowerWord.endsWith('ai')) return false;
  return (
    lowerWord.startsWith('me') ||
    lowerWord.startsWith('di') ||
    lowerWord.startsWith('ter') ||
    lowerWord.startsWith('ke')
  );
}

function tokenizePhonemes(lowerStem: string): PhonemeUnit[] {
  const rawUnits: PhonemeUnit[] = [];
  let i = 0;

  while (i < lowerStem.length) {
    const pair = lowerStem.slice(i, i + 2);
    if ((CONSONANT_DIGRAPHS as readonly string[]).includes(pair)) {
      rawUnits.push({ text: pair, kind: 'C' });
      i += 2;
      continue;
    }

    const ch = lowerStem[i];
    rawUnits.push({
      text: ch,
      kind: VOWELS.has(ch) ? 'V' : 'C',
    });
    i += 1;
  }

  if (HIATUS_VOWEL_WORDS.has(lowerStem)) {
    return rawUnits;
  }

  const avoidFinalDiphthong = isVerbalLocativeSuffixAi(lowerStem);
  const merged: PhonemeUnit[] = [];
  let idx = 0;

  while (idx < rawUnits.length) {
    const curr = rawUnits[idx];
    const next = rawUnits[idx + 1];

    if (curr.kind === 'V' && next?.kind === 'V') {
      const pair = curr.text + next.text;
      const afterIdx = idx + 2;
      const isAtWordEnd = afterIdx === rawUnits.length;
      const isOpenBeforeCV =
        rawUnits[afterIdx]?.kind === 'C' && rawUnits[afterIdx + 1]?.kind === 'V';

      // Bahasa Indonesia tidak memiliki suku kata diftong tertutup (*CVVC seperti ma-in, da-un, la-ut)
      if (
        DIPHTHONGS.has(pair) &&
        ((isAtWordEnd && !avoidFinalDiphthong) || isOpenBeforeCV)
      ) {
        merged.push({ text: pair, kind: 'V' });
        idx += 2;
        continue;
      }
    }

    merged.push(curr);
    idx += 1;
  }

  return merged;
}

function syllabifyStemLower(lowerStem: string): string[] {
  if (!lowerStem) return [];
  const explicit = EXPLICIT_WORD_SYLLABLES[lowerStem];
  if (explicit) return [...explicit];

  for (const prefix of CLOSED_PREFIXES) {
    if (lowerStem.length > prefix.length + 1 && lowerStem.startsWith(prefix)) {
      const remainder = lowerStem.slice(prefix.length);
      if (VOWEL_INITIAL_ROOTS.some((root) => remainder.startsWith(root))) {
        return [prefix, ...syllabifyStemLower(remainder)];
      }
    }
  }

  const units = tokenizePhonemes(lowerStem);
  const vowelPositions: number[] = [];
  for (let i = 0; i < units.length; i += 1) {
    if (units[i].kind === 'V') {
      vowelPositions.push(i);
    }
  }

  if (vowelPositions.length <= 1) {
    return [lowerStem];
  }

  // Tentukan indeks awal tiap suku kata pada array unit fonem
  const syllableStarts: number[] = [0];

  for (let v = 0; v < vowelPositions.length - 1; v += 1) {
    const leftVowel = vowelPositions[v];
    const rightVowel = vowelPositions[v + 1];
    const consonantCount = rightVowel - leftVowel - 1;

    if (consonantCount === 0) {
      // V-V: bu-ah, ma-in, da-un
      syllableStarts.push(rightVowel);
    } else if (consonantCount === 1) {
      // V-KV: ke-la-pa, bu-rung, me-nyu-su-ri
      syllableStarts.push(leftVowel + 1);
    } else if (consonantCount === 2) {
      // VK-KV / KVK-KV: am-bil, ban-tu, peng-ga-ris, makh-luk
      syllableStarts.push(leftVowel + 2);
    } else {
      // Kluster >=3 konsonan: eks-tra memisah setelah 'ks', selain itu setelah konsonan pertama (in-stru-men, bang-krut)
      const c1 = units[leftVowel + 1].text;
      const c2 = units[leftVowel + 2].text;
      const splitOffset = c1 === 'k' && c2 === 's' ? 3 : 2;
      syllableStarts.push(leftVowel + splitOffset);
    }
  }

  const syllables: string[] = [];
  for (let s = 0; s < syllableStarts.length; s += 1) {
    const start = syllableStarts[s];
    const end = s + 1 < syllableStarts.length ? syllableStarts[s + 1] : units.length;
    syllables.push(
      units
        .slice(start, end)
        .map((u) => u.text)
        .join('')
    );
  }

  return syllables;
}

export function syllabifyWord(word: string): string[] {
  const trimmed = word.trim();
  if (!trimmed) return [];

  if (trimmed.includes('-')) {
    return trimmed
      .split('-')
      .filter((part) => part.length > 0)
      .flatMap((part) => syllabifyWord(part));
  }

  const cleaned = trimmed.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (!cleaned) return [];

  const lower = cleaned.toLowerCase();
  const lowerSyllables = syllabifyStemLower(lower);
  return applyOriginalCasing(cleaned, lowerSyllables);
}

export function syllabifyText(text: string): SyllabifiedToken[] {
  if (!text) return [];

  const matches = text.match(/\p{L}+|\s+|[^\p{L}\s]+/gu);
  if (!matches) return [];

  return matches.map((segment) => {
    if (/^\p{L}+$/u.test(segment)) {
      return {
        type: 'word',
        raw: segment,
        syllables: syllabifyWord(segment),
      };
    }
    if (/^\s+$/u.test(segment)) {
      return {
        type: 'whitespace',
        raw: segment,
        syllables: [],
      };
    }
    return {
      type: 'punctuation',
      raw: segment,
      syllables: [],
    };
  });
}

export function formatSyllabifiedText(text: string, separator = '-'): string {
  return syllabifyText(text)
    .map((token) => (token.type === 'word' ? token.syllables.join(separator) : token.raw))
    .join('');
}
