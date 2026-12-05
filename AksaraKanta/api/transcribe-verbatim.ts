/**
 * Vercel Serverless Function: POST /api/transcribe-verbatim
 * Memanggil Gemini Multimodal Audio API di sisi server menggunakan process.env.GEMINI_API_KEY
 * dengan instruksi ketat Verbatim Phonetic Transcription Bahasa Indonesia.
 *
 * Model utama: process.env.GEMINI_MODEL (default gemini-3.8-flash).
 * Bila model tidak tersedia (404), kuota habis (429), atau server sibuk (503), otomatis mencoba
 * gemini-3.5-flash-lite yang punya kuota gratis terpisah.
 */

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: unknown) => void;
}

const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const MODEL_TIMEOUT_MS = 17000;

const VERBATIM_AUDIO_PROMPT = [
  'Anda adalah penyalin fonetik VERBATIM untuk skrining awal disleksia siswa SD Bahasa Indonesia.',
  'ATURAN KETAT:',
  '1. Transkripsikan persis apa yang diucapkan anak apa adanya tanpa memperbaiki ejaan atau tata bahasa.',
  '2. JANGAN mengoreksi salah ucap atau huruf/suku kata terbalik (contoh: "duku", "kepala", "patik" harus tetap ditulis persis seperti yang terdengar).',
  '3. Pertahankan setiap gagap atau pengulangan suku kata/kata (contoh: "bu- buku", "du- duduk", "bola bola").',
  '4. Jangan menambahkan kata yang tidak terdengar, walaupun kata itu ada di kalimat acuan. Kata yang dilewati anak tidak ditulis.',
  '5. Keluarkan HANYA teks transkrip ucapan tanpa tanda kutip atau penjelasan tambahan.',
].join('\n');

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
  const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
  const mimeType =
    typeof body.mimeType === 'string' && body.mimeType
      ? body.mimeType
      : 'audio/webm';
  const targetText = String(body.targetText ?? '').slice(0, 600);

  if (!audioBase64) {
    res.status(400).json({ error: 'Data audioBase64 wajib disertakan.' });
    return;
  }

  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text: `${VERBATIM_AUDIO_PROMPT}\nKalimat acuan yang dicoba dibaca anak (hanya konteks, JANGAN disalin bila anak salah ucap): "${targetText}"`,
          },
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.0,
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
      res.status(504).json({ error: 'Gemini Audio tidak merespons tepat waktu.' });
      return;
    }

    if (!geminiRes.ok) {
      res.status(geminiRes.status).json({
        error: `Gemini Audio upstream HTTP ${geminiRes.status}`,
      });
      return;
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const transcript =
      payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    if (!transcript) {
      res.status(502).json({ error: 'Transkrip Gemini Audio kosong.' });
      return;
    }

    res.status(200).json({ transcript });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Kesalahan internal server Audio.',
    });
  }
}
