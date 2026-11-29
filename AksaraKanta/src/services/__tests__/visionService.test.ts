import { afterEach, describe, expect, it, vi } from 'vitest';
import { HANDWRITING_SAMPLES } from '../../data/handwritingSamples';
import { analyzeHandwriting, sanitizeBox2d } from '../visionService';

const PNG_STUB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('visionService — Prioritas /api/analyze-handwriting -> VITE_GEMINI_API_KEY -> Fallback Simulasi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menghasilkan data URL gambar buku tulis SVG valid dan skor berjenjang untuk Sampel A, B, dan C saat offline', async () => {
    const [sampleA, sampleB, sampleC] = HANDWRITING_SAMPLES;
    expect(sampleA.imageDataUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);

    const resA = await analyzeHandwriting({
      studentId: 'siswa-1',
      sampleId: sampleA.id,
      imageDataUrl: sampleA.imageDataUrl,
      expectedText: sampleA.targetText,
    });
    expect(resA.sourceBadge).toBe('Mode Simulasi Terkurasi');
    expect(resA.riskLevel).toBe('high');
    expect(resA.mirrorReversalCount).toBe(5);

    const resB = await analyzeHandwriting({
      studentId: 'siswa-1',
      sampleId: sampleB.id,
      imageDataUrl: sampleB.imageDataUrl,
      expectedText: sampleB.targetText,
    });
    expect(resB.riskLevel).toBe('moderate');

    const resC = await analyzeHandwriting({
      studentId: 'siswa-1',
      sampleId: sampleC.id,
      imageDataUrl: sampleC.imageDataUrl,
      expectedText: sampleC.targetText,
    });
    expect(resC.riskLevel).toBe('low');
    expect(resC.findings).toEqual([]);
  });

  it('memprioritaskan proxy /api/analyze-handwriting lalu jatuh ke apiKey lokal bila proxy 503', async () => {
    const mockParsedVision = {
      extractedText: 'idu perqi ke pasar',
      mirrorReversalCount: 2,
      reversedPairs: ['b/d', 'p/q'],
      baselineDriftDeg: 8.5,
      spacingIrregularityIndex: 55,
      pedagogicalSummary: 'Ditemukan dua pembalikan huruf cermin.',
      findings: [
        {
          type: 'letter_reversal',
          label: "Huruf b → d ('idu')",
          detail: "Pembalikan huruf b → d pada kata 'idu'",
          severity: 'high',
          confidence: 0.92,
          box2d: [310, 120, 410, 210],
        },
      ],
    };

    // Skenario 1: /api/analyze-handwriting berhasil langsung (Prioritas 1)
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(mockParsedVision), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const proxyRes = await analyzeHandwriting({
      studentId: 'siswa-1',
      imageDataUrl: PNG_STUB,
      expectedText: 'ibu pergi ke pasar',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(proxyRes.sourceBadge).toBe('Mode Live Gemini Vision AI');
    expect(proxyRes.findings[0].box2d).toEqual([310, 120, 410, 210]);

    // Skenario 2: /api/analyze-handwriting 503 -> fallback ke Gemini Direct (Prioritas 2)
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'No server key' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: JSON.stringify(mockParsedVision) }] } },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const directRes = await analyzeHandwriting({
      studentId: 'siswa-1',
      imageDataUrl: PNG_STUB,
      expectedText: 'ibu pergi ke pasar',
      apiKey: 'test-gemini-key',
    });
    expect(directRes.mode).toBe('vision_ai');
    expect(directRes.sourceBadge).toBe('Mode Live Gemini Vision AI');
    expect(sanitizeBox2d([-20, 1200, 10, 500])).toEqual([0, 500, 30, 1000]);
  });

  it('jatuh secara mulus ke Mode Simulasi Terkurasi bila /api/* 503 dan Gemini API 429', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
      .mockResolvedValueOnce(new Response('Rate limited', { status: 429 }));

    const sampleA = HANDWRITING_SAMPLES[0];
    const result = await analyzeHandwriting({
      studentId: 'siswa-1',
      sampleId: sampleA.id,
      imageDataUrl: PNG_STUB,
      expectedText: sampleA.targetText,
      apiKey: 'test-gemini-key',
    });

    expect(result.sourceBadge).toBe('Mode Simulasi Terkurasi');
    expect(result.riskLevel).toBe('high');
  });
});
