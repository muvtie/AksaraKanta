import { afterEach, describe, expect, it, vi } from 'vitest';
import analyzeHandwritingHandler from '../../../api/analyze-handwriting';
import transcribeVerbatimHandler from '../../../api/transcribe-verbatim';

function createMockRes() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      jsonBody = payload;
    },
  };
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
  };
}

describe('Vercel Serverless API Proxies (api/*.ts)', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('mengembalikan 503 bila GEMINI_API_KEY belum diset dan 200 saat Gemini Vision sukses', async () => {
    delete process.env.GEMINI_API_KEY;
    const missingKeyMock = createMockRes();
    await analyzeHandwritingHandler(
      { method: 'POST', body: { imageBase64: 'abc', mimeType: 'image/png' } },
      missingKeyMock.res
    );
    expect(missingKeyMock.getStatus()).toBe(503);

    process.env.GEMINI_API_KEY = 'server-secret-key';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      extractedText: 'idu perqi',
                      mirrorReversalCount: 2,
                      reversedPairs: ['b/d', 'p/q'],
                      baselineDriftDeg: 9,
                      spacingIrregularityIndex: 60,
                      pedagogicalSummary: 'Ringkasan server.',
                      findings: [],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const okMock = createMockRes();
    await analyzeHandwritingHandler(
      {
        method: 'POST',
        body: {
          imageBase64: 'abc',
          mimeType: 'image/png',
          expectedText: 'ibu pergi',
        },
      },
      okMock.res
    );
    expect(okMock.getStatus()).toBe(200);
    expect((okMock.getBody() as { extractedText: string }).extractedText).toBe(
      'idu perqi'
    );
  });

  it('memvalidasi metode POST & meneruskan transkrip verbatim pada api/transcribe-verbatim', async () => {
    const getMock = createMockRes();
    await transcribeVerbatimHandler({ method: 'GET' }, getMock.res);
    expect(getMock.getStatus()).toBe(405);

    process.env.GEMINI_API_KEY = 'server-secret-key';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            { content: { parts: [{ text: 'bu- buku kepala' }] } },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const postMock = createMockRes();
    await transcribeVerbatimHandler(
      {
        method: 'POST',
        body: {
          audioBase64: 'UklGRg==',
          mimeType: 'audio/webm',
          targetText: 'buku kelapa',
        },
      },
      postMock.res
    );
    expect(postMock.getStatus()).toBe(200);
    expect(postMock.getBody()).toEqual({ transcript: 'bu- buku kepala' });
  });
});
