import type { PhonologicalPassage } from '../data/readingPassages';
import { analyzeReading, HESITATION_THRESHOLD_MS } from '../engine/readingAnalyzer';
import type { ReadingAnalysisResult } from '../types';

export type SpeechTranscriptionBadge =
  | 'Mode Live Gemini Audio Verbatim'
  | 'Mode Web Speech API (id-ID)'
  | 'Mode Simulasi Demo Terkurasi';

export interface SpeechAnalysisOutput {
  result: ReadingAnalysisResult;
  sourceBadge: SpeechTranscriptionBadge;
}

export interface LiveAudioFrameState {
  elapsedSec: number;
  waveformBars: number[];
  liveHesitationCount: number;
  interimTranscript: string;
}

export interface ActiveRecordingController {
  stopAndAnalyze: (params: {
    studentId: string;
    passageId: string;
    targetText: string;
    apiKey?: string;
  }) => Promise<SpeechAnalysisOutput>;
  cancel: () => void;
}

/** Menghitung energi Root Mean Square (RMS) dari sampel domain waktu (-1..1). */
export function computeRmsFromFloatSamples(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const val = samples[i];
    sumSquares += val * val;
  }
  return Math.sqrt(sumSquares / samples.length);
}

/**
 * Pelacak jeda hening berbasis ambang energi RMS audio.
 * Merekam durasi setiap jeda antar-ucapan (>= minPauseMs) setelah anak mulai berbicara,
 * serta menghitung jumlah jeda keraguan > 600ms secara real-time.
 */
export class RmsSilenceTracker {
  private readonly speechThreshold: number;
  private readonly minPauseMs: number;
  private readonly hangoverMs: number;

  private hasSpoken = false;
  private lastVoiceTimestampMs: number | null = null;
  private silenceStartMs: number | null = null;
  private currentSilenceCountedAsHesitation = false;
  private completedPausesMs: number[] = [];
  private liveHesitationCount = 0;

  constructor(options?: {
    speechThreshold?: number;
    minPauseMs?: number;
    hangoverMs?: number;
  }) {
    this.speechThreshold = options?.speechThreshold ?? 0.022;
    this.minPauseMs = options?.minPauseMs ?? 180;
    this.hangoverMs = options?.hangoverMs ?? 110;
  }

  public pushFrame(rms: number, timestampMs: number): void {
    const isVoice = rms >= this.speechThreshold;

    if (isVoice) {
      if (this.hasSpoken && this.silenceStartMs !== null) {
        const silenceDuration = Math.round(timestampMs - this.silenceStartMs);
        if (silenceDuration >= this.minPauseMs) {
          this.completedPausesMs.push(silenceDuration);
        }
      }
      this.hasSpoken = true;
      this.lastVoiceTimestampMs = timestampMs;
      this.silenceStartMs = null;
      this.currentSilenceCountedAsHesitation = false;
      return;
    }

    if (!this.hasSpoken || this.lastVoiceTimestampMs === null) {
      return;
    }

    if (this.silenceStartMs === null) {
      if (timestampMs - this.lastVoiceTimestampMs >= this.hangoverMs) {
        this.silenceStartMs = this.lastVoiceTimestampMs;
      }
      return;
    }

    const ongoingGap = timestampMs - this.silenceStartMs;
    if (
      ongoingGap > HESITATION_THRESHOLD_MS &&
      !this.currentSilenceCountedAsHesitation
    ) {
      this.liveHesitationCount += 1;
      this.currentSilenceCountedAsHesitation = true;
    }
  }

  public getLiveHesitationCount(): number {
    return this.liveHesitationCount;
  }

  public getCompletedPausesMs(): number[] {
    return [...this.completedPausesMs];
  }
}

function buildWaveformBarsFromTimeDomain(
  samples: Float32Array,
  barCount = 32
): number[] {
  if (samples.length === 0) return Array<number>(barCount).fill(0.08);
  const bucketSize = Math.max(1, Math.floor(samples.length / barCount));
  const bars: number[] = [];

  for (let b = 0; b < barCount; b += 1) {
    const start = b * bucketSize;
    const end = Math.min(samples.length, start + bucketSize);
    let peak = 0;
    for (let i = start; i < end; i += 1) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }
    bars.push(Math.max(0.08, Math.min(1, peak * 3.2)));
  }

  return bars;
}

async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const str = typeof reader.result === 'string' ? reader.result : '';
        const idx = str.indexOf(',');
        resolve(idx >= 0 ? str.slice(idx + 1) : str);
      };
      reader.onerror = () => reject(new Error('Gagal membaca berkas rekaman audio.'));
      reader.readAsDataURL(blob);
    });
  }
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const VERBATIM_TRANSCRIPTION_PROMPT = [
  'Anda adalah penyalin fonetik VERBATIM untuk skrining awal disleksia siswa SD Bahasa Indonesia.',
  'ATURAN KETAT:',
  '1. Transkripsikan persis apa yang diucapkan anak apa adanya tanpa memperbaiki ejaan atau tata bahasa.',
  '2. JANGAN mengoreksi salah ucap atau huruf/suku kata terbalik (contoh: jika terdengar "duku" atau "kepala" atau "patik", tulis persis "duku", "kepala", "patik").',
  '3. Pertahankan setiap gagap atau pengulangan suku kata/kata (contoh: "bu- buku", "du- duduk", "bola bola").',
  '4. Keluarkan HANYA teks transkrip ucapan tanpa tanda kutip atau penjelasan tambahan.',
].join('\n');

export async function transcribeVerbatimAudio(params: {
  audioBlob: Blob;
  targetText: string;
  apiKey?: string;
  endpointUrl?: string;
}): Promise<{ transcript: string; badge: SpeechTranscriptionBadge } | null> {
  const apiKey = (
    params.apiKey ?? (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined)
  )?.trim();
  const targetEndpoint =
    (
      params.endpointUrl ??
      (import.meta.env?.VITE_SPEECH_ENDPOINT as string | undefined)
    )?.trim() || '/api/transcribe-verbatim';

  const base64Audio = await blobToBase64(params.audioBlob);
  const mimeType = params.audioBlob.type || 'audio/webm';

  // Prioritas 1: Proxy Serverless /api/transcribe-verbatim
  if (typeof fetch === 'function') {
    try {
      const response = await fetch(targetEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64Audio,
          mimeType,
          targetText: params.targetText,
        }),
      });
      const contentType = response.headers.get('content-type') ?? '';
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as { transcript?: string };
        if (data.transcript?.trim()) {
          return {
            transcript: data.transcript.trim(),
            badge: 'Mode Live Gemini Audio Verbatim',
          };
        }
      }
    } catch {
      // Lanjut ke fallback VITE_GEMINI_API_KEY atau Web Speech API
    }
  }

  // Prioritas 2: VITE_GEMINI_API_KEY lokal (jika tersedia)
  if (apiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${VERBATIM_TRANSCRIPTION_PROMPT}\nKonteks kalimat yang sedang dicoba dibaca anak (jangan menyalin kalimat ini bila anak salah ucap): "${params.targetText}"`,
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64Audio,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.0,
          },
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            transcript: text,
            badge: 'Mode Live Gemini Audio Verbatim',
          };
        }
      }
    } catch {
      // Jatuh secara mulus ke Web Speech API / simulasi terkurasi
    }
  }

  return null;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function createWebSpeechRecognizer(
  onUpdate: (fullTranscript: string) => void
): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as Record<string, unknown>;
  const Ctor = (win.SpeechRecognition ?? win.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
  if (!Ctor) return null;

  try {
    const recognition = new Ctor();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalizedText = '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) {
          finalizedText += `${res[0].transcript} `;
        } else {
          interim += res[0].transcript;
        }
      }
      onUpdate(`${finalizedText}${interim}`.trim());
    };
    recognition.onerror = () => {
      // Diabaikan agar perekaman MediaRecorder tetap berjalan meski Web Speech tidak aktif
    };
    recognition.start();
    return recognition;
  } catch {
    return null;
  }
}

export async function startLiveRecordingSession(
  onFrame: (state: LiveAudioFrameState) => void
): Promise<ActiveRecordingController> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    throw new Error('Peramban ini belum mendukung akses mikrofon MediaDevices.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
    },
  });

  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioContext = new AudioCtx();
  const sourceNode = audioContext.createMediaStreamSource(stream);
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 1024;
  sourceNode.connect(analyser);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };
  recorder.start(200);

  let webSpeechTranscript = '';
  const recognition = createWebSpeechRecognizer((txt) => {
    webSpeechTranscript = txt;
  });

  const silenceTracker = new RmsSilenceTracker();
  const sampleBuffer = new Float32Array(analyser.fftSize);
  const startMs = performance.now();

  const timerId = window.setInterval(() => {
    analyser.getFloatTimeDomainData(sampleBuffer);
    const nowMs = performance.now();
    const rms = computeRmsFromFloatSamples(sampleBuffer);
    silenceTracker.pushFrame(rms, nowMs);

    onFrame({
      elapsedSec: Math.round(((nowMs - startMs) / 1000) * 10) / 10,
      waveformBars: buildWaveformBarsFromTimeDomain(sampleBuffer, 32),
      liveHesitationCount: silenceTracker.getLiveHesitationCount(),
      interimTranscript: webSpeechTranscript,
    });
  }, 90);

  function cleanupHardware() {
    window.clearInterval(timerId);
    try {
      recognition?.stop();
    } catch {
      // Ignore stop error
    }
    stream.getTracks().forEach((track) => track.stop());
    void audioContext.close().catch(() => undefined);
  }

  return {
    cancel() {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanupHardware();
    },

    async stopAndAnalyze({ studentId, passageId, targetText, apiKey }) {
      const durationSec = Math.max(
        1,
        Math.round(((performance.now() - startMs) / 1000) * 10) / 10
      );

      const audioBlob: Blob = await new Promise((resolve) => {
        if (recorder.state === 'inactive') {
          resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
          return;
        }
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
        };
        recorder.stop();
      });

      cleanupHardware();

      const pauseTimestampsMs = silenceTracker.getCompletedPausesMs();
      let finalTranscript = webSpeechTranscript.trim();
      let sourceBadge: SpeechTranscriptionBadge = 'Mode Web Speech API (id-ID)';

      try {
        const geminiOut = await transcribeVerbatimAudio({
          audioBlob,
          targetText,
          apiKey,
        });
        if (geminiOut) {
          finalTranscript = geminiOut.transcript;
          sourceBadge = geminiOut.badge;
        }
      } catch {
        // Gunakan hasil Web Speech API bila Gemini Audio gagal/offline
      }

      const analyzed = analyzeReading(
        targetText,
        finalTranscript,
        durationSec,
        pauseTimestampsMs,
        { studentId, passageId }
      );

      return {
        result: {
          ...analyzed,
          mode:
            sourceBadge === 'Mode Live Gemini Audio Verbatim'
              ? 'audio_ai'
              : 'deterministic',
        },
        sourceBadge,
      };
    },
  };
}

/**
 * Menjalankan simulasi bacaan anak (terbata-bata risiko tinggi vs lancar kontrol)
 * lengkap dengan progres gelombang suara dan analisis deterministik analyzeReading().
 */
export async function runSimulatedChildReading(params: {
  studentId: string;
  passage: PhonologicalPassage;
  scenarioId: 'struggling' | 'fluent';
  instant?: boolean;
  onFrame?: (state: LiveAudioFrameState) => void;
}): Promise<SpeechAnalysisOutput> {
  const scenario = params.passage.simulations[params.scenarioId];
  const words = scenario.spokenTranscript.split(/\s+/);

  if (!params.instant && params.onFrame) {
    const totalSteps = 8;
    for (let step = 1; step <= totalSteps; step += 1) {
      const ratio = step / totalSteps;
      const bars = Array.from({ length: 32 }, (_, idx) => {
        if (params.scenarioId === 'struggling' && idx % 7 === 0) {
          return 0.1; // Visualisasi celah jeda keraguan
        }
        const wave = Math.abs(Math.sin(step * 1.3 + idx * 0.45));
        return Math.max(0.12, Math.min(0.95, wave * 0.85));
      });

      const revealedPauses = scenario.pauseTimestampsMs.slice(
        0,
        Math.ceil(scenario.pauseTimestampsMs.length * ratio)
      );
      const liveHesitations = revealedPauses.filter(
        (ms) => ms > HESITATION_THRESHOLD_MS
      ).length;

      params.onFrame({
        elapsedSec: Math.round(scenario.durationSec * ratio * 10) / 10,
        waveformBars: bars,
        liveHesitationCount: liveHesitations,
        interimTranscript: words
          .slice(0, Math.max(1, Math.ceil(words.length * ratio)))
          .join(' '),
      });

      await new Promise((resolve) => setTimeout(resolve, 110));
    }
  }

  const analyzed = analyzeReading(
    params.passage.text,
    scenario.spokenTranscript,
    scenario.durationSec,
    scenario.pauseTimestampsMs,
    {
      studentId: params.studentId,
      passageId: params.passage.id,
    }
  );

  return {
    result: {
      ...analyzed,
      mode: 'simulation',
    },
    sourceBadge: 'Mode Simulasi Demo Terkurasi',
  };
}
