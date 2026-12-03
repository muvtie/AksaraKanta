/**
 * Vercel Serverless Function: POST /api/analyze-handwriting
 * Memanggil Gemini Multimodal Vision API di sisi server menggunakan process.env.GEMINI_API_KEY
 * agar kunci rahasia tidak bocor ke bundle browser.
 *
 * Model utama: process.env.GEMINI_MODEL (default gemini-3.8-flash).
 * Bila model tidak tersedia (404), kuota habis (429), atau server sibuk (503), otomatis mencoba
 * gemini-3.5-flash-lite yang punya kuota gratis terpisah.
 */

export interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

export interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const VISION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    extractedText: { type: 'STRING' },
    mirrorReversalCount: { type: 'INTEGER' },
    reversedPairs: { type: 'ARRAY', items: { type: 'STRING' } },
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
          severity: { type: 'STRING', enum: ['low', 'moderate', 'high'] },
          confidence: { type: 'NUMBER' },
          box2d: { type: 'ARRAY', items: { type: 'NUMBER' } },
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

function parseBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function extractInlineImage(body: Record<string, unknown>): {
  mimeType: string;
  base64Data: string;
} | null {
  if (
    typeof body.imageBase64 === 'string' &&
    body.imageBase64.length > 0 &&
    typeof body.mimeType === 'string'
  ) {
    return { mimeType: body.mimeType, base64Data: body.imageBase64 };
  }

  if (typeof body.imageDataUrl === 'string') {
    const match = body.imageDataUrl.match(/^data:([^;,]+);base64,(.+)$/s);
    if (match && match[1] !== 'image/svg+xml') {
      return { mimeType: match[1], base64Data: match[2] };
    }
  }
  return null;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Gunakan POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY belum dikonfigurasi pada environment server.',
    });
    return;
  }
  const key: string = apiKey;

  const body = parseBody(req.body);
  const inlineImage = extractInlineImage(body);
  if (!inlineImage) {
    res.status(400).json({
      error: 'Data citra base64 (PNG/JPEG/WebP) wajib disertakan.',
    });
    return;
  }

  const expectedText = String(body.expectedText ?? '').slice(0, 500);
  const prompt = [
    'Anda adalah asisten skrining awal pedagogis disgrafia untuk siswa SD kelas 1-3 Bahasa Indonesia (non-klinis).',
    `Kalimat dikte target: "${expectedText}".`,
    'Transkripsikan tulisan tangan apa adanya (termasuk b/d atau p/q terbalik), deteksi letter_reversal, baseline_drift, spacing_anomaly, letter_omission, inconsistent_size beserta koordinat [ymin, xmin, ymax, xmax] skala 0-1000 dan penjelasan Bahasa Indonesia.',
    'Jika ragu apakah sebuah huruf terbalik, beri confidence rendah dan jangan mengarang temuan.',
  ].join('\n');

  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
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
  });

  const callModel = (model: string) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        key
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      }
    );

  try {
    let geminiRes = await callModel(PRIMARY_MODEL);
    if (
      [404, 429, 503].includes(geminiRes.status) &&
      PRIMARY_MODEL !== FALLBACK_MODEL
    ) {
      geminiRes = await callModel(FALLBACK_MODEL);
    }

    if (!geminiRes.ok) {
      res.status(geminiRes.status).json({
        error: `Gemini Vision upstream HTTP ${geminiRes.status}`,
      });
      return;
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const jsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonText) {
      res.status(502).json({ error: 'Respons kandidat Gemini Vision kosong.' });
      return;
    }

    res.status(200).json(JSON.parse(jsonText));
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Kesalahan internal server Vision.',
    });
  }
}
