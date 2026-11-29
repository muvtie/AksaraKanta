import { afterEach, describe, expect, it, vi } from 'vitest';
import { READING_PASSAGES } from '../../data/readingPassages';
import {
  computeRmsFromFloatSamples,
  RmsSilenceTracker,
  runSimulatedChildReading,
  transcribeVerbatimAudio,
} from '../speechService';

describe('speechService — Detektor Jeda RMS Web Audio, Proxy /api/transcribe-verbatim, & Simulasi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menghitung energi RMS dan mendeteksi jeda keraguan > 600ms secara akurat', () => {
    expect(computeRmsFromFloatSamples([])).toBe(0);
    expect(computeRmsFromFloatSamples([0.5, -0.5, 0.5, -0.5])).toBeCloseTo(0.5, 4);

    const tracker = new RmsSilenceTracker({
      speechThreshold: 0.03,
      minPauseMs: 180,
      hangoverMs: 100,
    });

    tracker.pushFrame(0.12, 0);
    tracker.pushFrame(0.14, 150);
    tracker.pushFrame(0.1, 300);

    tracker.pushFrame(0.004, 420);
    tracker.pushFrame(0.003, 700);
    tracker.pushFrame(0.004, 980);
    expect(tracker.getLiveHesitationCount()).toBe(1);

    tracker.pushFrame(0.15, 1050);
    tracker.pushFrame(0.12, 1250);
    tracker.pushFrame(0.005, 1380);
    tracker.pushFrame(0.14, 1510);

    expect(tracker.getLiveHesitationCount()).toBe(1);
    expect(tracker.getCompletedPausesMs()).toEqual([750, 260]);
  });

  it('memprioritaskan /api/transcribe-verbatim lalu fallback ke VITE_GEMINI_API_KEY dengan transkrip verbatim utuh', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ transcript: 'du- duku kepala' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const blob = new Blob(['dummy-audio'], { type: 'audio/webm' });
    const proxyOut = await transcribeVerbatimAudio({
      audioBlob: blob,
      targetText: 'buku kelapa',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(proxyOut?.transcript).toBe('du- duku kepala');

    // Jika /api/transcribe-verbatim 503 -> fallback ke Gemini Direct
    fetchSpy
      .mockResolvedValueOnce(new Response('No server key', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: 'Ibu mem- membawa duku kepala' }] } },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const fallbackOut = await transcribeVerbatimAudio({
      audioBlob: blob,
      targetText: 'Ibu membawa buku kelapa',
      apiKey: 'test-gemini-key',
    });
    expect(fallbackOut?.badge).toBe('Mode Live Gemini Audio Verbatim');
    expect(fallbackOut?.transcript).toBe('Ibu mem- membawa duku kepala');
  });

  it('menjalankan skenario simulasi terbata-bata dan lancar pada bacaan Kelas 1–3 SD', async () => {
    const k2Passage = READING_PASSAGES[1];

    const strugglingOut = await runSimulatedChildReading({
      studentId: 'siswa-2',
      passage: k2Passage,
      scenarioId: 'struggling',
      instant: true,
    });
    expect(strugglingOut.result.transposedCount).toBeGreaterThanOrEqual(1);
    expect(strugglingOut.result.hesitationCount).toBeGreaterThan(0);
    expect(strugglingOut.result.difficultWords).toContain('kelapa');

    const fluentOut = await runSimulatedChildReading({
      studentId: 'siswa-2',
      passage: k2Passage,
      scenarioId: 'fluent',
      instant: true,
    });
    expect(fluentOut.result.accuracyPercent).toBe(100);
    expect(fluentOut.result.hesitationCount).toBe(0);
  });
});
