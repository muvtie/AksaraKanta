import {
  getHandwritingSampleById,
  HANDWRITING_SAMPLES,
  type HandwritingSampleId,
} from '../data/handwritingSamples';
import { computeRiskAssessment } from '../engine/riskEngine';
import type {
  HandwritingAnalysisResult,
  HandwritingAnomalyType,
  HandwritingFinding,
  NormalizedBox2D,
  RiskLevel,
} from '../types';

export interface AnalyzeHandwritingInput {
  studentId: string;
  imageDataUrl: string;
  expectedText: string;
  sampleId?: HandwritingSampleId | string;
  apiKey?: string;
  endpointUrl?: string;
}

const VALID_ANOMALY_TYPES = new Set<HandwritingAnomalyType>([
  'letter_reversal',
  'baseline_drift',
  'spacing_anomaly',
  'letter_omission',
  'inconsistent_size',
]);

const VALID_SEVERITIES = new Set<RiskLevel>(['low', 'moderate', 'high']);

export const VISION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    extractedText: { type: 'STRING' },
    intendedText: { type: 'STRING' },
    words: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          written: { type: 'STRING' },
          intended: { type: 'STRING' },
          box2d: { type: 'ARRAY', items: { type: 'NUMBER' } },
        },
        required: ['written', 'intended', 'box2d'],
      },
    },
    mirrorReversalCount: { type: 'INTEGER' },
    reversedPairs: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    baselineDriftDeg: { type: 'NUMBER' },
    spacingIrregularityIndex: { type: 'NUMBER' },
    pedagogicalSummary: { type: 'STRING' },
    findings: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: {
            type: 'STRING',
            enum: [
              'letter_reversal',
              'baseline_drift',
              'spacing_anomaly',
              'letter_omission',
              'inconsistent_size',
            ],
          },
          label: { type: 'STRING' },
          detail: { type: 'STRING' },
          severity: {
            type: 'STRING',
            enum: ['low', 'moderate', 'high'],
          },
          confidence: { type: 'NUMBER' },
          box2d: {
            type: 'ARRAY',
            items: { type: 'NUMBER' },
          },
          targetToken: { type: 'STRING' },
          writtenToken: { type: 'STRING' },
        },
        required: ['type', 'label', 'detail', 'severity', 'box2d'],
      },
    },
  },
  required: [
    'extractedText',
    'mirrorReversalCount',
    'reversedPairs',
    'baselineDriftDeg',
    'spacingIrregularityIndex',
    'pedagogicalSummary',
    'findings',
  ],
} as const;

function clampCoord(value: unknown, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(0, Math.min(1000, Math.round(num)));
}

export function sanitizeBox2d(raw: unknown): NormalizedBox2D {
  if (!Array.isArray(raw) || raw.length < 4) {
    return [250, 150, 400, 450];
  }
  const y1 = clampCoord(raw[0], 250);
  const x1 = clampCoord(raw[1], 150);
  const y2 = clampCoord(raw[2], y1 + 80);
  const x2 = clampCoord(raw[3], x1 + 120);

  const ymin = Math.min(y1, y2);
  const xmin = Math.min(x1, x2);
  const ymax = Math.min(1000, Math.max(ymin + 30, Math.max(y1, y2)));
  const xmax = Math.min(1000, Math.max(xmin + 30, Math.max(x1, x2)));

  return [ymin, xmin, ymax, xmax];
}

function finalizeWithDeterministicScore(
  draft: Omit<HandwritingAnalysisResult, 'dysgraphiaScore' | 'riskLevel'>
): HandwritingAnalysisResult {
  const provisional: HandwritingAnalysisResult = {
    ...draft,
    dysgraphiaScore: 0,
    riskLevel: 'low',
  };
  const assessment = computeRiskAssessment(provisional);
  return {
    ...provisional,
    dysgraphiaScore: assessment.dysgraphiaScore,
    riskLevel: assessment.dysgraphiaRisk,
  };
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const base64Match = dataUrl.match(/^data:([^;,]+);base64,(.+)$/s);
  if (base64Match) {
    return { mimeType: base64Match[1], base64Data: base64Match[2] };
  }
  return null;
}

async function rasterizeSvgDataUrlToPng(
  dataUrl: string
): Promise<{ mimeType: string; base64Data: string } | null> {
  const direct = parseDataUrl(dataUrl);
  if (direct && direct.mimeType !== 'image/svg+xml') {
    return direct;
  }

  if (
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return direct;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: { mimeType: string; base64Data: string } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(val);
    };

    const timeoutId = window.setTimeout(() => finish(direct), 400);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1000;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(direct);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        finish(parseDataUrl(pngUrl));
      } catch {
        finish(direct);
      }
    };
    img.onerror = () => finish(direct);
    img.src = dataUrl;
  });
}

const MAX_UPLOAD_SIDE_PX = 2048;
const MAX_UPLOAD_BASE64_CHARS = 3500000;

function canUseCanvas(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof Image !== 'undefined' &&
    !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  );
}

/**
 * Memperkecil foto (mis. kamera HP 12 MP) menjadi JPEG maks. 1600 px agar muat
 * di batas request serverless Vercel (4,5 MB) dan tetap tajam untuk dibaca Gemini.
 * Bila browser tidak bisa membaca formatnya (mis. HEIC di Chrome), data asli dikembalikan.
 */
export async function downscaleImageDataUrl(dataUrl: string): Promise<string> {
  if (!canUseCanvas() || !dataUrl.startsWith('data:image/')) return dataUrl;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(val);
    };

    const timeoutId = window.setTimeout(() => finish(dataUrl), 8000);
    const img = new Image();
    img.onload = () => {
      try {
        const srcW = img.naturalWidth || 1000;
        const srcH = img.naturalHeight || 600;
        const scale = Math.min(1, MAX_UPLOAD_SIDE_PX / Math.max(srcW, srcH));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(srcW * scale));
        canvas.height = Math.max(1, Math.round(srcH * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const jpegUrl = canvas.toDataURL('image/jpeg', 0.9);
        const isSvg = dataUrl.startsWith('data:image/svg+xml');
        finish(isSvg || jpegUrl.length < dataUrl.length ? jpegUrl : dataUrl);
      } catch {
        finish(dataUrl);
      }
    };
    img.onerror = () => finish(dataUrl);
    img.src = dataUrl;
  });
}

async function prepareInlineImage(
  dataUrl: string
): Promise<{ mimeType: string; base64Data: string } | null> {
  const small = await downscaleImageDataUrl(dataUrl);
  const parsed = parseDataUrl(small);
  if (parsed && parsed.mimeType !== 'image/svg+xml') return parsed;
  return rasterizeSvgDataUrlToPng(small);
}

const MIRROR_PAIRS = new Set([
  'b|d', 'd|b', 'p|q', 'q|p', 'b|p', 'p|b', 'd|q', 'q|d',
  'm|w', 'w|m', 'n|u', 'u|n', 's|z', 'z|s', '6|9', '9|6',
]);

/**
 * Pemeriksa deterministik: membandingkan kata yang tertulis dengan kata yang dimaksud
 * (keduanya dari AI) huruf demi huruf, lalu menandai pasangan huruf cermin.
 * Menutup celah ketika AI membaca "dola" dengan benar tetapi tidak menghitungnya sebagai b->d.
 */
function applyDeterministicReversalCheck(
  parsed: Record<string, unknown>,
  aiFindings: HandwritingFinding[]
): { findings: HandwritingFinding[]; reversedPairs: string[]; count: number; summaryOverride?: string } {
  const words = Array.isArray(parsed.words) ? (parsed.words as unknown[]) : [];
  const aiPairs = Array.isArray(parsed.reversedPairs) ? parsed.reversedPairs.map(String) : [];
  const aiCount = Math.max(0, Number(parsed.mirrorReversalCount ?? 0) || 0);
  const pairs = new Set<string>(aiPairs);
  const derivedPairs = new Set<string>();
  const extra: HandwritingFinding[] = [];
  let derivedCount = 0;
  const aiReversalWords = new Set(
    aiFindings
      .filter((f) => f.type === 'letter_reversal')
      .map((f) => (f.writtenToken ?? '').toLowerCase())
  );

  words.forEach((item, idx) => {
    const w = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const written = String(w.written ?? '').trim().toLowerCase();
    const intended = String(w.intended ?? '').trim().toLowerCase();
    if (!written || !intended || written === intended || written.length !== intended.length) return;
    const found: string[] = [];
    for (let i = 0; i < written.length; i += 1) {
      const want = intended.charAt(i);
      const got = written.charAt(i);
      if (want !== got && MIRROR_PAIRS.has(`${want}|${got}`)) found.push(`${want}->${got}`);
    }
    if (found.length === 0) return;
    derivedCount += found.length;
    found.forEach((p) => {
      pairs.add(p);
      derivedPairs.add(p);
    });
    if (!aiReversalWords.has(written)) {
      extra.push({
        id: `det-reversal-${idx + 1}`,
        type: 'letter_reversal',
        label: `Huruf cermin pada "${written}" (maksudnya "${intended}")`,
        detail: `Pemeriksa otomatis membandingkan huruf demi huruf dan menemukan ${found.join(', ')}: huruf yang ditulis adalah pasangan cermin dari huruf yang dimaksud.`,
        severity: found.length > 1 ? 'high' : 'moderate',
        confidence: 0.8,
        box2d: sanitizeBox2d(w.box2d),
        targetToken: intended,
        writtenToken: written,
      });
    }
  });

  const summaryOverride =
    aiCount === 0 && derivedCount > 0
      ? `Tulisan terbaca "${String(parsed.extractedText ?? '')}" dan kemungkinan maksudnya "${String(parsed.intendedText ?? '')}". Pemeriksa otomatis menemukan ${derivedCount} huruf cermin (${[...derivedPairs].join(', ')}). Pola ini perlu diamati lebih lanjut dengan beberapa contoh tulisan lain; ini skrining awal, bukan diagnosis.`
      : undefined;

  return {
    findings: [...aiFindings, ...extra],
    reversedPairs: [...pairs],
    count: Math.max(aiCount, derivedCount),
    summaryOverride,
  };
}

function buildVisionPrompt(expectedText: string): string {
  const acuan = expectedText.trim();
  return [
    'Anda adalah asisten skrining awal pedagogis disgrafia untuk siswa SD kelas 1-3 Bahasa Indonesia (non-klinis).',
    'Foto berisi TULISAN TANGAN BEBAS anak (bukan dikte). Anak boleh menulis kata atau kalimat apa saja.',
    'Kerjakan berurutan:',
    '1. extractedText: salin huruf demi huruf PERSIS seperti bentuk yang tertulis di foto, baris demi baris dipisah spasi. JANGAN membetulkan ejaan dan JANGAN mengganti dengan kata yang benar. Jika bentuk hurufnya d, tulis d walaupun kata yang benar memakai b.',
    '2. intendedText: tebak kata/kalimat Bahasa Indonesia yang kemungkinan dimaksud anak berdasarkan kosakata umum. Jika tulisan sudah benar, isi sama dengan extractedText.',
    '3. Bandingkan extractedText dengan intendedText untuk mendeteksi letter_reversal (b/d, p/q, b/p, d/q, m/w, u/n, s/z, angka terbalik) dan letter_omission. Huruf yang tertulis sebagai pasangan cerminnya (mis. "dola" untuk "bola", "aqel" untuk "apel") WAJIB dihitung letter_reversal walaupun bentuk hurufnya rapi. Isi reversedPairs dengan format "b->d" (huruf seharusnya->yang tertulis) dan mirrorReversalCount sesuai jumlah huruf terbalik.',
    '3b. words: daftar SETIAP kata yang tertulis, berisi written (persis seperti tertulis), intended (kata yang dimaksud), dan box2d kata tersebut.',
    '4. Deteksi baseline_drift (baselineDriftDeg = kemiringan rata-rata baris dalam derajat), spacing_anomaly, dan inconsistent_size. spacingIrregularityIndex memakai skala 0-100 (0 = spasi sangat rapi).',
    '5. box2d = [ymin, xmin, ymax, xmax] skala 0-1000 relatif terhadap SELURUH foto, mengelilingi huruf atau kata yang dimaksud dengan rapat.',
    '6. Jangan mengarang temuan. Jika ragu, beri confidence rendah. Jika foto tidak berisi tulisan tangan atau tidak terbaca, kosongkan extractedText dan findings, lalu jelaskan di pedagogicalSummary.',
    '7. Tulis label, detail, dan pedagogicalSummary dalam Bahasa Indonesia yang ramah guru dan orang tua.',
    ...(acuan
      ? [
          `Guru memberi kalimat acuan: "${acuan}". Pakai HANYA sebagai konteks untuk intendedText, JANGAN disalin ke extractedText.`,
        ]
      : []),
  ].join('\n');
}

function normalizeFindingsFromAi(rawFindings: unknown): HandwritingFinding[] {
  if (!Array.isArray(rawFindings)) return [];

  return rawFindings.map((item, idx) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawType = String(obj.type ?? 'letter_reversal') as HandwritingAnomalyType;
    const type: HandwritingAnomalyType = VALID_ANOMALY_TYPES.has(rawType)
      ? rawType
      : 'spacing_anomaly';

    const rawSeverity = String(obj.severity ?? 'moderate') as RiskLevel;
    const severity: RiskLevel = VALID_SEVERITIES.has(rawSeverity)
      ? rawSeverity
      : 'moderate';

    const confidenceNum =
      typeof obj.confidence === 'number' && Number.isFinite(obj.confidence)
        ? Math.max(0, Math.min(1, obj.confidence))
        : 0.85;

    return {
      id: `ai-finding-${idx + 1}`,
      type,
      label: String(obj.label ?? `Temuan #${idx + 1}`),
      detail: String(obj.detail ?? 'Indikasi variasi visual-motorik pada area ini.'),
      severity,
      confidence: confidenceNum,
      box2d: sanitizeBox2d(obj.box2d),
      targetToken: obj.targetToken ? String(obj.targetToken) : undefined,
      writtenToken: obj.writtenToken ? String(obj.writtenToken) : undefined,
    };
  });
}

async function callGeminiVisionDirect(
  input: AnalyzeHandwritingInput,
  apiKey: string
): Promise<HandwritingAnalysisResult> {
  const inlineImage = await prepareInlineImage(input.imageDataUrl);
  if (!inlineImage) {
    throw new Error('Format citra tidak dapat diproses untuk Gemini Vision API.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: buildVisionPrompt(input.expectedText) },
            {
              inlineData: {
                mimeType: inlineImage.mimeType,
                data: inlineImage.base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: VISION_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini Vision HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const jsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!jsonText) {
    throw new Error('Respons JSON Gemini Vision kosong.');
  }

  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  const findings = normalizeFindingsFromAi(parsed.findings);
  const checked = applyDeterministicReversalCheck(parsed, findings);

  return finalizeWithDeterministicScore({
    id: `hw-live-${Date.now()}`,
    studentId: input.studentId,
    sampleId: input.sampleId,
    analyzedAt: new Date().toISOString(),
    mode: 'vision_ai',
    sourceBadge: 'Mode Live Gemini Vision AI',
    imageDataUrl: input.imageDataUrl,
    extractedText: String(parsed.extractedText ?? ''),
    expectedText: input.expectedText || String(parsed.intendedText ?? ''),
    mirrorReversalCount: checked.count,
    reversedPairs: checked.reversedPairs,
    baselineDriftDeg: Number(parsed.baselineDriftDeg ?? 0),
    spacingIrregularityIndex: Math.max(
      0,
      Math.min(100, Number(parsed.spacingIrregularityIndex ?? 0))
    ),
    findings: checked.findings,
    pedagogicalSummary: checked.summaryOverride ?? String(
      parsed.pedagogicalSummary ??
        'Analisis otomatis Gemini Vision berhasil memetakan fitur tulisan tangan siswa.'
    ),
  });
}

async function callBackendVisionEndpoint(
  input: AnalyzeHandwritingInput,
  endpointUrl: string
): Promise<HandwritingAnalysisResult> {
  const inlineImage = await prepareInlineImage(input.imageDataUrl);
  if (!inlineImage) {
    throw new Error('Format citra tidak dapat diproses untuk Vision endpoint.');
  }
  if (inlineImage.base64Data.length > MAX_UPLOAD_BASE64_CHARS) {
    throw new Error('Foto terlalu besar untuk dikirim ke server.');
  }

  const response = await fetch(endpointUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId: input.studentId,
      imageBase64: inlineImage.base64Data,
      mimeType: inlineImage.mimeType,
      expectedText: input.expectedText,
    }),
  });

  if (!response.ok) {
    throw new Error(`Vision endpoint HTTP ${response.status}`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint bukan layanan JSON aktif.');
  }

  const parsed = (await response.json()) as Record<string, unknown>;
  const findings = normalizeFindingsFromAi(parsed.findings);
  const checked = applyDeterministicReversalCheck(parsed, findings);

  return finalizeWithDeterministicScore({
    id: `hw-api-${Date.now()}`,
    studentId: input.studentId,
    sampleId: input.sampleId,
    analyzedAt: new Date().toISOString(),
    mode: 'vision_ai',
    sourceBadge: 'Mode Live Gemini Vision AI',
    imageDataUrl: input.imageDataUrl,
    extractedText: String(parsed.extractedText ?? ''),
    expectedText: input.expectedText || String(parsed.intendedText ?? ''),
    mirrorReversalCount: checked.count,
    reversedPairs: checked.reversedPairs,
    baselineDriftDeg: Number(parsed.baselineDriftDeg ?? 0),
    spacingIrregularityIndex: Math.max(
      0,
      Math.min(100, Number(parsed.spacingIrregularityIndex ?? 0))
    ),
    findings: checked.findings,
    pedagogicalSummary: checked.summaryOverride ?? String(
      parsed.pedagogicalSummary ?? 'Hasil analisis diterima dari endpoint Vision AI.'
    ),
  });
}

export function buildCuratedFallbackResult(
  input: AnalyzeHandwritingInput
): HandwritingAnalysisResult {
  const matchedSample =
    getHandwritingSampleById(input.sampleId) ??
    HANDWRITING_SAMPLES.find((sample) => sample.imageDataUrl === input.imageDataUrl);

  if (matchedSample) {
    return finalizeWithDeterministicScore({
      id: `hw-sim-${matchedSample.id}-${Date.now()}`,
      studentId: input.studentId,
      sampleId: matchedSample.id,
      analyzedAt: new Date().toISOString(),
      mode: 'simulation',
      sourceBadge: 'Mode Simulasi Terkurasi',
      imageDataUrl: input.imageDataUrl,
      extractedText: matchedSample.writtenText,
      expectedText: input.expectedText || matchedSample.targetText,
      mirrorReversalCount: matchedSample.curatedMetrics.mirrorReversalCount,
      reversedPairs: [...matchedSample.curatedMetrics.reversedPairs],
      baselineDriftDeg: matchedSample.curatedMetrics.baselineDriftDeg,
      spacingIrregularityIndex: matchedSample.curatedMetrics.spacingIrregularityIndex,
      findings: matchedSample.curatedFindings.map((finding) => ({
        ...finding,
        box2d: [...finding.box2d] as NormalizedBox2D,
      })),
      pedagogicalSummary: matchedSample.curatedSummary,
    });
  }

  return finalizeWithDeterministicScore({
    id: `hw-custom-sim-${Date.now()}`,
    studentId: input.studentId,
    analyzedAt: new Date().toISOString(),
    mode: 'simulation',
    sourceBadge: 'Mode Simulasi Terkurasi',
    imageDataUrl: input.imageDataUrl,
    extractedText: input.expectedText,
    expectedText: input.expectedText,
    mirrorReversalCount: 1,
    reversedPairs: ['b/d'],
    baselineDriftDeg: 4.5,
    spacingIrregularityIndex: 42,
    findings: [
      {
        id: 'custom-sim-area-1',
        type: 'spacing_anomaly',
        label: 'Analisis AI Belum Berhasil (Penanda Contoh)',
        detail:
          'Foto belum berhasil dianalisis AI (koneksi terputus, kuota habis, atau format foto tidak didukung). Kotak ini hanya penanda contoh. Tekan Analisis Ulang atau coba foto lain berformat JPG/PNG.',
        severity: 'moderate',
        confidence: 0.75,
        box2d: [280, 140, 560, 820],
      },
    ],
    pedagogicalSummary:
      'Foto belum berhasil dianalisis Gemini Vision AI, sehingga yang tampil hanya penanda simulasi. Periksa koneksi internet lalu tekan Analisis Ulang. Jika tetap gagal, foto ulang dengan cahaya terang dalam format JPG/PNG.',
  });
}

export function hasConfiguredVisionApiKey(explicitKey?: string): boolean {
  const envKey = (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  return Boolean((explicitKey ?? envKey)?.length);
}

/**
 * Menganalisis foto tulisan tangan dengan urutan prioritas:
 * 1. Endpoint serverless aman (/api/analyze-handwriting atau VITE_VISION_ENDPOINT)
 * 2. Fallback ke VITE_GEMINI_API_KEY lokal
 * 3. Fallback mulus ke Mode Simulasi Terkurasi tanpa crash
 */
export async function analyzeHandwriting(
  input: AnalyzeHandwritingInput
): Promise<HandwritingAnalysisResult> {
  const apiKey = (
    input.apiKey ?? (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined)
  )?.trim();
  const targetEndpoint =
    (
      input.endpointUrl ??
      (import.meta.env?.VITE_VISION_ENDPOINT as string | undefined)
    )?.trim() || '/api/analyze-handwriting';

  // Prioritas 1: Proxy Serverless /api/analyze-handwriting
  if (typeof fetch === 'function') {
    try {
      return await callBackendVisionEndpoint(input, targetEndpoint);
    } catch {
      // Lanjut ke fallback VITE_GEMINI_API_KEY atau simulasi terkurasi
    }
  }

  // Prioritas 2: Kunci VITE_GEMINI_API_KEY lokal (jika tersedia)
  if (apiKey) {
    try {
      return await callGeminiVisionDirect(input, apiKey);
    } catch {
      return buildCuratedFallbackResult(input);
    }
  }

  // Prioritas 3: Mode Simulasi Terkurasi
  return buildCuratedFallbackResult(input);
}
