import {
  AlertCircle,
  BarChart3,
  Cpu,
  Grid3x3,
  Maximize2,
  Mic,
  Play,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getReadingPassagesByGrade,
  READING_PASSAGES,
  type PhonologicalPassage,
} from '../data/readingPassages';
import { analyzeReading, HESITATION_THRESHOLD_MS } from '../engine';
import {
  runSimulatedChildReading,
  startLiveRecordingSession,
  type ActiveRecordingController,
  type SpeechTranscriptionBadge,
} from '../services/speechService';
import type { GradeLevel, ReadingAnalysisResult, StudentProfile } from '../types';
import { KantaMascot } from './KantaMascot';
import { ReadingResultPanel, type ResultSection } from './ReadingResultPanel';
import { InfoBlock, PageShell, StepNav, StepPanel, type StepTab } from './ui/PageShell';

type ReadTab = 'baca' | 'ringkas' | 'kata' | 'jeda';

interface ReadingScreenerProps {
  activeStudent: StudentProfile;
  savedResult?: ReadingAnalysisResult;
  onPracticeDifficultWords: (result: ReadingAnalysisResult) => void;
  onOpenTeacherDashboard: (result: ReadingAnalysisResult) => void;
}

const DEFAULT_WAVEFORM = Array.from({ length: 32 }, (_, i) =>
  Math.max(0.1, Math.min(0.45, 0.16 + Math.abs(Math.sin(i * 0.5)) * 0.2))
);

function buildInitialDemoResult(
  studentId: string,
  passage: PhonologicalPassage
): ReadingAnalysisResult {
  const sim = passage.simulations.struggling;
  const res = analyzeReading(
    passage.text,
    sim.spokenTranscript,
    sim.durationSec,
    sim.pauseTimestampsMs,
    { studentId, passageId: passage.id }
  );
  return { ...res, mode: 'simulation' };
}

export function ReadingScreener({
  activeStudent,
  savedResult,
  onPracticeDifficultWords,
  onOpenTeacherDashboard,
}: ReadingScreenerProps) {
  const initialPassage =
    getReadingPassagesByGrade(activeStudent.grade)[0] ?? READING_PASSAGES[0];

  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(
    initialPassage.grade
  );
  const [selectedPassageId, setSelectedPassageId] = useState<string>(
    savedResult?.passageId ?? initialPassage.id
  );
  const [sourceBadge, setSourceBadge] = useState<SpeechTranscriptionBadge>(
    savedResult?.mode === 'audio_ai'
      ? 'Mode Live Gemini Audio Verbatim'
      : savedResult?.mode === 'deterministic'
      ? 'Mode Web Speech API (id-ID)'
      : 'Mode Simulasi Demo Terkurasi'
  );
  const [analysisResult, setAnalysisResult] = useState<ReadingAnalysisResult>(() =>
    savedResult && savedResult.studentId === activeStudent.id
      ? savedResult
      : buildInitialDemoResult(activeStudent.id, initialPassage)
  );

  const [isRecording, setIsRecording] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveHesitations, setLiveHesitations] = useState(0);
  const [waveformBars, setWaveformBars] = useState<number[]>(DEFAULT_WAVEFORM);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const [tab, setTab] = useState<ReadTab>('baca');
  const [isChildMode, setIsChildMode] = useState(false);
  const [childFinished, setChildFinished] = useState(false);
  const [childFontPx, setChildFontPx] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 26 : 36
  );

  const controllerRef = useRef<ActiveRecordingController | null>(null);
  const isChildModeRef = useRef(false);
  isChildModeRef.current = isChildMode;

  const activePassage: PhonologicalPassage =
    READING_PASSAGES.find((p) => p.id === selectedPassageId) ?? initialPassage;

  useEffect(() => {
    return () => {
      controllerRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (savedResult && savedResult.studentId === activeStudent.id) {
      const matched = READING_PASSAGES.find((p) => p.id === savedResult.passageId);
      if (matched) {
        setSelectedGrade(matched.grade);
        setSelectedPassageId(matched.id);
      }
      setAnalysisResult(savedResult);
      return;
    }
    const gradePassage =
      getReadingPassagesByGrade(activeStudent.grade)[0] ?? READING_PASSAGES[0];
    setSelectedGrade(gradePassage.grade);
    setSelectedPassageId(gradePassage.id);
    setAnalysisResult(buildInitialDemoResult(activeStudent.id, gradePassage));
  }, [activeStudent.id, activeStudent.grade, savedResult]);

  function handleSelectGrade(grade: GradeLevel) {
    setSelectedGrade(grade);
    const passage = getReadingPassagesByGrade(grade)[0] ?? READING_PASSAGES[0];
    setSelectedPassageId(passage.id);
    setAnalysisResult(buildInitialDemoResult(activeStudent.id, passage));
    setMicError(null);
  }

  async function handleToggleRecording() {
    setMicError(null);

    if (isRecording && controllerRef.current) {
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      setIsRecording(false);
      try {
        const output = await ctrl.stopAndAnalyze({
          studentId: activeStudent.id,
          passageId: activePassage.id,
          targetText: activePassage.text,
        });
        setAnalysisResult(output.result);
        setSourceBadge(output.sourceBadge);
        if (!isChildModeRef.current) setTab('ringkas');
      } catch (err) {
        setMicError(
          err instanceof Error
            ? err.message
            : 'Gagal memproses rekaman suara. Gunakan tombol Simulasi Demo.'
        );
      }
      return;
    }

    try {
      setElapsedSec(0);
      setLiveHesitations(0);
      setInterimTranscript('');
      const ctrl = await startLiveRecordingSession((frame) => {
        setElapsedSec(frame.elapsedSec);
        setWaveformBars(frame.waveformBars);
        setLiveHesitations(frame.liveHesitationCount);
        setInterimTranscript(frame.interimTranscript);
      });
      controllerRef.current = ctrl;
      setIsRecording(true);
    } catch (err) {
      setMicError(
        err instanceof Error
          ? `${err.message} Anda tetap dapat menjalankan Simulasi Bacaan Anak di samping.`
          : 'Izin mikrofon ditolak atau tidak tersedia. Gunakan Simulasi Bacaan Anak.'
      );
    }
  }

  async function handleRunSimulation(scenarioId: 'struggling' | 'fluent') {
    if (isRecording || isSimulating) return;
    setMicError(null);
    setIsSimulating(true);
    try {
      const output = await runSimulatedChildReading({
        studentId: activeStudent.id,
        passage: activePassage,
        scenarioId,
        onFrame: (frame) => {
          setElapsedSec(frame.elapsedSec);
          setWaveformBars(frame.waveformBars);
          setLiveHesitations(frame.liveHesitationCount);
          setInterimTranscript(frame.interimTranscript);
        },
      });
      setAnalysisResult(output.result);
      setSourceBadge(output.sourceBadge);
      setTab('ringkas');
    } finally {
      setIsSimulating(false);
    }
  }

  const isLiveAi = sourceBadge === 'Mode Live Gemini Audio Verbatim';

  function openChildMode() {
    setChildFinished(false);
    setIsChildMode(true);
  }

  function closeChildMode() {
    if (isRecording) return;
    if (childFinished) setTab('ringkas');
    setIsChildMode(false);
    setChildFinished(false);
  }

  async function handleChildRecordToggle() {
    const wasRecording = isRecording;
    await handleToggleRecording();
    if (wasRecording) setChildFinished(true);
  }

  useEffect(() => {
    if (!isChildMode) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !controllerRef.current) {
        setIsChildMode(false);
        setChildFinished(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isChildMode]);

  const tabs: StepTab[] = [
    { id: 'baca', label: 'Baca Nyaring', icon: Mic },
    { id: 'ringkas', label: 'Hasil', icon: Star },
    { id: 'kata', label: 'Peta Kata', icon: Grid3x3 },
    { id: 'jeda', label: 'Grafik Jeda', icon: BarChart3 },
  ];
  const resultSection: ResultSection =
    tab === 'kata' ? 'words' : tab === 'jeda' ? 'chart' : 'summary';

  return (
    <PageShell
      tone="berry"
      icon={Mic}
      mood="read"
      eyebrow="Langkah 2 dari 4"
      title="2. Skrining Suara & Kefasihan Baca"
      kidLine="Baca teksnya dengan suara nyaring. Pelan-pelan saja!"
      badge={
        <span
          data-testid="speech-mode-badge"
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 px-3.5 text-xs font-semibold ${
            isLiveAi
              ? 'border-teal-brand/35 bg-teal-surface text-teal-brand'
              : 'border-white bg-white/80 text-terracotta-brand'
          }`}
        >
          {isLiveAi ? (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{sourceBadge}</span>
        </span>
      }
      infoTitle="Tentang Skrining Suara"
      speakText="Langkah dua. Pilih level bacaan, lalu tekan tombol rekam dan baca teks dengan suara nyaring. Tekan lagi untuk berhenti. Kata berwarna merah adalah kata yang perlu dilatih."
      info={
        <>
          <InfoBlock heading="Tahap 2 dari 4 • Skrining Disleksia Fonologis Berbasis Suara">
            <p>
              Evaluasi kelancaran membaca nyaring <strong>{activeStudent.name}</strong> untuk
              mengukur jeda keraguan &gt;{HESITATION_THRESHOLD_MS}ms, pengulangan suku kata, dan
              transposisi fonem secara verbatim.
            </p>
          </InfoBlock>
          <InfoBlock heading="Simulasi Bacaan Anak (Demo Cepat Ruangan Berisik)">
            <p>
              Putar gelombang suara &amp; jalankan mesin penyelarasan kata deterministik tanpa
              mikrofon. Cocok untuk presentasi di ruangan berisik.
            </p>
          </InfoBlock>
          <InfoBlock heading="Membaca hasil">
            <p>Hasil: kecepatan baca, akurasi, jumlah jeda, dan daftar kata sulit.</p>
            <p>Peta Kata: hijau berarti tepat, kuning berarti jeda/ulang, merah berarti salah, transposisi, atau terlewat. Klik kata untuk melihat perbandingan target dan yang terucap.</p>
            <p>Grafik Jeda: batang oranye terakota menandakan jeda dekode fonologis di atas ambang {HESITATION_THRESHOLD_MS} ms.</p>
          </InfoBlock>
        </>
      }
      tabs={tabs}
      activeTab={tab}
      onTabChange={(id) => setTab(id as ReadTab)}
    >
      <StepPanel active={tab === 'baca'} className="space-y-5">
      <section className="rounded-2xl border border-cream-border bg-white p-5 sm:p-6">
        {/* Pilih Level Kelas SD */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-charcoal">
            Pilih Level Bacaan:
          </span>
          {([1, 2, 3] as GradeLevel[]).map((grade) => {
            const isSelected = selectedGrade === grade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => handleSelectGrade(grade)}
                aria-pressed={isSelected}
                className={`min-h-[48px] rounded-2xl px-4 py-2 text-sm font-bold transition-colors ${
                  isSelected
                    ? 'bg-teal-brand text-white'
                    : 'border border-cream-border bg-cream text-charcoal hover:bg-cream-soft'
                }`}
              >
                Kelas {grade} SD ({grade <= 2 ? 'Fase A' : 'Fase B'})
              </button>
            );
          })}
        </div>

        {/* Kartu Teks Bacaan Berhuruf Besar & Ramah Mata */}
        <div className="mt-4 rounded-2xl border border-cream-border bg-cream p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-border pb-3">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-teal-brand" aria-hidden="true" />
              <span className="font-lexend text-sm font-bold text-charcoal">
                {activePassage.title}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activePassage.phoneticFocus.map((focus) => (
                <span
                  key={focus}
                  className="rounded-md bg-white px-2.5 py-0.5 text-[11px] font-medium text-charcoal-muted"
                >
                  {focus}
                </span>
              ))}
            </div>
          </div>

          <p
            data-testid="target-reading-passage"
            className="mt-4 font-lexend text-2xl leading-loose tracking-wide text-charcoal sm:text-3xl"
          >
            {activePassage.text}
          </p>
        </div>

        {/* Panel Kontrol Rekaman Mikrofon + Waveform Real-Time + Simulasi Demo Cepat */}
        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-cream-border bg-cream-soft/60 p-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isSimulating}
                onClick={handleToggleRecording}
                className={`inline-flex min-h-[60px] items-center gap-2.5 rounded-2xl px-6 py-3 text-base font-bold text-white transition-colors disabled:opacity-60 ${
                  isRecording
                    ? 'bg-terracotta-brand hover:bg-terracotta-hover'
                    : 'bg-teal-brand hover:bg-teal-hover'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Hentikan &amp; Analisis Rekaman</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" aria-hidden="true" />
                    <span>Mulai Rekam Suara Anak</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={openChildMode}
                disabled={isSimulating}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-sun bg-sun-soft px-4 py-2.5 text-sm font-bold text-charcoal hover:bg-sun disabled:opacity-60"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Buka Mode Layar Anak</span>
              </button>

              <div className="flex items-center gap-3 rounded-xl border border-cream-border bg-white px-3.5 py-2 text-xs">
                <div>
                  <span className="text-charcoal-muted">Durasi: </span>
                  <strong className="font-lexend text-charcoal">{elapsedSec} dtk</strong>
                </div>
                <span className="text-cream-border">|</span>
                <div>
                  <span className="text-charcoal-muted">Jeda &gt;600ms: </span>
                  <strong
                    data-testid="live-hesitation-counter"
                    className="font-lexend text-terracotta-brand"
                  >
                    {isRecording || isSimulating
                      ? liveHesitations
                      : analysisResult.hesitationCount}
                  </strong>
                </div>
              </div>
            </div>

            {/* Live Waveform Bars */}
            <div
              aria-label="Visualisasi gelombang suara"
              className="flex h-14 items-center gap-1 rounded-xl border border-cream-border bg-white px-3 py-2"
            >
              {waveformBars.map((heightRatio, idx) => (
                <div
                  key={idx}
                  style={{ height: `${Math.round(heightRatio * 100)}%` }}
                  className={`flex-1 rounded-full transition-all duration-100 ${
                    isRecording
                      ? 'bg-terracotta-brand'
                      : isSimulating
                      ? 'bg-teal-brand'
                      : 'bg-teal-brand/45'
                  }`}
                />
              ))}
            </div>

            {interimTranscript && (
              <p className="truncate text-xs text-charcoal-muted">
                Transkrip langsung: &ldquo;{interimTranscript}&rdquo;
              </p>
            )}

            {micError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-terracotta-brand/30 bg-terracotta-surface px-3 py-2 text-xs text-charcoal"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-brand"
                  aria-hidden="true"
                />
                <span>{micError}</span>
              </div>
            )}
          </div>

          {/* Skenario Simulasi Demo Cepat (Aman untuk Ruangan Berisik) */}
          <div className="flex flex-col justify-between rounded-xl border border-cream-border bg-white p-4 lg:col-span-5">
            <p className="text-sm font-bold text-charcoal">
              Simulasi Bacaan Anak (Demo Cepat)
            </p>

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                disabled={isRecording || isSimulating}
                onClick={() => handleRunSimulation('struggling')}
                className="inline-flex min-h-[40px] items-center justify-between rounded-lg border border-terracotta-brand/35 bg-terracotta-surface px-3.5 py-2 text-left text-xs font-semibold text-terracotta-brand hover:bg-terracotta-soft/70 disabled:opacity-60"
              >
                <span>Simulasi Bacaan Terbata-bata (Risiko Tinggi)</span>
                <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={isRecording || isSimulating}
                onClick={() => handleRunSimulation('fluent')}
                className="inline-flex min-h-[40px] items-center justify-between rounded-lg border border-teal-brand/35 bg-teal-surface px-3.5 py-2 text-left text-xs font-semibold text-teal-brand hover:bg-teal-soft/70 disabled:opacity-60"
              >
                <span>Simulasi Bacaan Lancar (Kontrol)</span>
                <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <StepNav nextLabel="Lihat Hasil" onNext={() => setTab('ringkas')} />
      </StepPanel>

      {/* Mode Layar Anak: tampilan layar penuh yang tenang, huruf besar, tanpa angka skor */}
      {isChildMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mode Layar Anak"
          data-testid="child-reading-mode"
          className="fixed inset-0 z-50 !m-0 overflow-y-auto bg-cream"
          style={{
            backgroundImage: 'radial-gradient(#F3E3C3 1.4px, transparent 1.4px)',
            backgroundSize: '28px 28px',
          }}
        >
          <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-6 px-4 py-5 sm:px-8 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <KantaMascot size={72} mood={childFinished ? 'cheer' : 'read'} className="shrink-0" />
                <div>
                  <p className="font-lexend text-xl font-bold text-charcoal sm:text-2xl">
                    {childFinished
                      ? `Hebat, ${activeStudent.name.split(' ')[0]}!`
                      : `Yuk baca bersama Kanta, ${activeStudent.name.split(' ')[0]}!`}
                  </p>
                  <p className="text-sm text-charcoal-muted">
                    {childFinished
                      ? 'Kamu sudah selesai membaca. Terima kasih sudah berani mencoba!'
                      : 'Baca pelan-pelan saja. Boleh berhenti sebentar, tidak apa-apa.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Ukuran huruf bacaan"
                  className="flex items-center rounded-full border-2 border-cream-border bg-white p-0.5"
                >
                  <button
                    type="button"
                    aria-label="Perkecil huruf bacaan"
                    onClick={() => setChildFontPx((v) => Math.max(22, v - 4))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full font-lexend text-sm font-bold text-charcoal hover:bg-cream-soft"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    aria-label="Perbesar huruf bacaan"
                    onClick={() => setChildFontPx((v) => Math.min(56, v + 4))}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full font-lexend text-lg font-bold text-charcoal hover:bg-cream-soft"
                  >
                    A+
                  </button>
                </div>
                <button
                  type="button"
                  onClick={closeChildMode}
                  disabled={isRecording}
                  aria-label="Tutup Mode Layar Anak"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-cream-border bg-white text-charcoal hover:bg-cream-soft disabled:opacity-40"
                >
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-3xl border-2 border-cream-border bg-white px-6 py-8 shadow-chunky sm:px-12 sm:py-12">
              <p className="mb-4 flex items-center gap-2 font-lexend text-base font-bold text-teal-brand">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
                {activePassage.title}
              </p>
              <p
                className="font-lexend font-medium text-charcoal"
                style={{ fontSize: childFontPx, lineHeight: 1.9, letterSpacing: '0.04em', wordSpacing: '0.25em' }}
              >
                {activePassage.text}
              </p>
            </div>

            {childFinished && !isRecording ? (
              <div className="flex flex-col items-center gap-4 pb-4">
                <div className="flex gap-2" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <Star
                      key={i}
                      className="h-14 w-14 animate-pop-in fill-sun text-sun-deep"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setChildFinished(false)}
                    className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-6 py-3 font-lexend text-base font-bold text-charcoal hover:bg-cream-soft"
                  >
                    <Mic className="h-5 w-5" aria-hidden="true" />
                    Baca Lagi
                  </button>
                  <button
                    type="button"
                    onClick={closeChildMode}
                    className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-teal-brand px-6 py-3 font-lexend text-base font-bold text-white hover:bg-teal-hover"
                  >
                    Selesai, Kembali ke Guru
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 pb-4">
                <div
                  aria-hidden="true"
                  className="flex h-12 w-full max-w-xl items-center gap-1 rounded-full border-2 border-cream-border bg-white px-4"
                >
                  {waveformBars.map((heightRatio, idx) => (
                    <div
                      key={idx}
                      style={{ height: `${Math.round(heightRatio * 100)}%` }}
                      className={`flex-1 rounded-full transition-all duration-100 ${
                        isRecording ? 'bg-berry' : 'bg-teal-brand/35'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleChildRecordToggle}
                  className={`flex h-32 w-32 flex-col items-center justify-center gap-1 rounded-full border-8 border-white font-lexend text-base font-bold text-white shadow-pop transition-transform active:scale-95 ${
                    isRecording ? 'animate-pulse bg-berry-deep' : 'bg-teal-brand hover:bg-teal-hover'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="h-9 w-9 fill-current" aria-hidden="true" />
                      <span>Selesai</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-10 w-10" aria-hidden="true" />
                      <span>Mulai Baca</span>
                    </>
                  )}
                </button>
                <p className="text-center text-sm font-semibold text-charcoal-muted">
                  {isRecording
                    ? `Kanta sedang mendengarkan... ${elapsedSec} detik`
                    : 'Tekan tombol biru, lalu bacalah teks di atas dengan suara nyaring.'}
                </p>
                {micError && (
                  <p
                    role="alert"
                    className="max-w-xl rounded-2xl border-2 border-terracotta-brand/30 bg-terracotta-surface px-4 py-3 text-center text-sm text-charcoal"
                  >
                    Mikrofon belum bisa dipakai. Minta bantuan guru atau orang tua, ya.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Panel Hasil Analisis Fonologis (dipecah menjadi Hasil, Peta Kata, Grafik Jeda) */}
      <StepPanel active={tab !== 'baca'}>
      <ReadingResultPanel
        section={resultSection}
        result={analysisResult}
        grade={activePassage.grade}
        targetWpmRange={activePassage.targetWpmRange}
        onPracticeDifficultWords={(res) =>
          onPracticeDifficultWords({ ...res, studentId: activeStudent.id })
        }
        onOpenTeacherDashboard={(res) =>
          onOpenTeacherDashboard({ ...res, studentId: activeStudent.id })
        }
      />
      </StepPanel>
    </PageShell>
  );
}
