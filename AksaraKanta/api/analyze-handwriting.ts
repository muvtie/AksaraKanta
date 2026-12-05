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
const MODEL_TIMEOUT_MS = 17000;

const VISION_RESPONSE_SCHEMA = {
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

  const expectedText = String(body.expectedText ?? '').trim().slice(0, 500);
  const prompt = [
    'Anda adalah asisten skrining awal pedagogis disgrafia untuk siswa SD kelas 1-3 Bahasa Indonesia (non-klinis).',
    'Foto berisi TULISAN TANGAN BEBAS anak (bukan dikte). Anak boleh menulis kata atau kalimat apa saja.',
    'Kerjakan berurutan:',
    '1. extractedText: salin huruf demi huruf PERSIS seperti bentuk yang tertulis di foto, baris demi baris dipisah spasi. JANGAN membetulkan ejaan dan JANGAN mengganti dengan kata yang benar. Jika bentuk hurufnya d, tulis d walaupun kata yang benar memakai b.',
    '2. intendedText: tebak kata/kalimat Bahasa Indonesia yang kemungkinan dimaksud anak berdasarkan kosakata umum. Jika tulisan sudah benar, isi sama dengan extractedText.',
    '3. Bandingkan extractedText dengan intendedText untuk mendeteksi letter_reversal (b/d, p/q, b/p, d/q, m/w, u/n, s/z, angka terbalik) dan letter_omission. Huruf yang tertulis sebagai pasangan cerminnya (mis. "dola" untuk "bola", "aqel" untuk "apel") WAJIB dihitung letter_reversal walaupun bentuk hurufnya rapi. Isi reversedPairs dengan format "b->d" (huruf seharusnya->yang tertulis) dan mirrorReversalCount sesuai jumlah huruf terbalik.',
    '3b. words: daftar SETIAP kata yang tertulis, berisi written (persis seperti tertulis), intended (kata yang dimaksud), dan box2d kata tersebut.',
    '4. Deteksi baseline_drift (baselineDriftDeg = kemiringan rata-rata baris dalam derajat), spacing_anomaly, dan inconsistent_size. spacingIrregularityIndex memakai skala 0-100 (0 = spasi sangat rapi).',
    '5. box2d = [ymin, xmin, ymax, xmax] skala 0-1000 relatif terhadap SELURUH foto, mengelilingi huruf atau kata yang dimaksud dengan rapat.',
    '6. SELALU usahakan membaca walaupun foto agak buram, miring, gelap, atau tulisannya berantakan. Huruf yang tidak jelas ditulis sebagai tebakan terbaik dan diberi tanda ? setelahnya. Kosongkan extractedText HANYA jika foto benar-benar tidak berisi tulisan, lalu jelaskan alasannya di pedagogicalSummary (mis. terlalu gelap, terlalu jauh, terpotong). Jangan mengarang temuan; jika ragu, beri confidence rendah.',
    '7. Tulis label, detail, dan pedagogicalSummary dalam Bahasa Indonesia yang ramah guru dan orang tua.',
    ...(expectedText
      ? [
          `Guru memberi kalimat acuan: "${expectedText}". Pakai HANYA sebagai konteks untuk intendedText, JANGAN disalin ke extractedText.`,
        ]
      : []),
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

  // Versi cepat: Gemini 3 diminta berpikir singkat agar jawaban tidak menggantung.
  const requestBodyFast = (() => {
    const parsedBody = JSON.parse(requestBody) as { generationConfig?: Record<string, unknown> };
    parsedBody.generationConfig = {
      ...(parsedBody.generationConfig ?? {}),
      thinkingConfig: { thinkingLevel: 'low' },
    };
    return JSON.stringify(parsedBody);
  })();

  // Batas waktu per percobaan: Gemini kadang "berpikir" terlalu lama sehingga permintaan menggantung.
  const callModel = async (model: string, payloadBody: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
    try {
      return await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          key
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payloadBody,
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timer);
    }
  };

  // Maksimal 3 percobaan: model utama -> model cadangan -> model utama lagi.
  const attempts = [PRIMARY_MODEL, FALLBACK_MODEL, PRIMARY_MODEL];

  try {
    let geminiRes: Awaited<ReturnType<typeof fetch>> | null = null;
    for (let i = 0; i < attempts.length; i += 1) {
      const model = attempts[i];
      try {
        geminiRes = await callModel(model, requestBodyFast);
        if (geminiRes.status === 400) {
          // Model tidak mengenal thinkingConfig: ulangi tanpa pengaturan itu.
          geminiRes = await callModel(model, requestBody);
        }
      } catch {
        geminiRes = null; // batas waktu habis atau jaringan putus
      }
      if (geminiRes && ![404, 429, 500, 503].includes(geminiRes.status)) break;
      if (i < attempts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }
    if (!geminiRes) {
      res.status(504).json({ error: 'Gemini Vision tidak merespons tepat waktu.' });
      return;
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
