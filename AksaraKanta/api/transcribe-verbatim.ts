/**
 * Vercel Serverless Function: POST /api/transcribe-verbatim
 * Memanggil Gemini Multimodal Audio API di sisi server menggunakan process.env.GEMINI_API_KEY
 * dengan instruksi ketat Verbatim Phonetic Transcription Bahasa Indonesia.
 */

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: unknown) => void;
}

const VERBATIM_AUDIO_PROMPT = [
  'Anda adalah penyalin fonetik VERBATIM untuk skrining awal disleksia siswa SD Bahasa Indonesia.',
  'ATURAN KETAT:',
  '1. Transkripsikan persis apa yang diucapkan anak apa adanya tanpa memperbaiki ejaan atau tata bahasa.',
  '2. JANGAN mengoreksi salah ucap atau huruf/suku kata terbalik (contoh: "duku", "kepala", "patik" harus tetap ditulis persis seperti yang terdengar).',
  '3. Pertahankan setiap gagap atau pengulangan suku kata/kata (contoh: "bu- buku", "du- duduk", "bola bola").',
  '4. Keluarkan HANYA teks transkrip ucapan tanpa tanda kutip atau penjelasan tambahan.',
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

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${VERBATIM_AUDIO_PROMPT}\nKalimat acuan yang dicoba dibaca anak (jangan menyalin bila anak salah ucap): "${targetText}"`,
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
        }),
      }
    );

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
