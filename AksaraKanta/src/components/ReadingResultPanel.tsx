import { ArrowRight, BookOpen, ClipboardList, Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HESITATION_THRESHOLD_MS, syllabifyWord } from '../engine';
import type {
  GradeLevel,
  ReadingAnalysisResult,
  ReadingWordDiagnosis,
  ReadingWordStatus,
} from '../types';

export type ResultSection = 'all' | 'summary' | 'words' | 'chart';

interface ReadingResultPanelProps {
  /** Bagian yang ditampilkan (bagian lain hanya disembunyikan). */
  section?: ResultSection;
  result: ReadingAnalysisResult;
  grade: GradeLevel;
  targetWpmRange: [number, number];
  onPracticeDifficultWords: (result: ReadingAnalysisResult) => void;
  onOpenTeacherDashboard: (result: ReadingAnalysisResult) => void;
}

type HeatmapBand = 'green' | 'yellow' | 'red';

function classifyHeatmapBand(diag: ReadingWordDiagnosis): HeatmapBand {
  if (
    diag.status === 'omitted' ||
    diag.status === 'substituted' ||
    diag.status === 'transposed'
  ) {
    return 'red';
  }
  if (diag.status === 'repeated' || diag.isHesitant) {
    return 'yellow';
  }
  return 'green';
}

const BAND_STYLES: Record<HeatmapBand, string> = {
  green: 'border-teal-brand/35 bg-teal-surface text-teal-brand hover:bg-teal-soft/60',
  yellow: 'border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100/80',
  red: 'border-rose-400 bg-rose-50 text-rose-900 hover:bg-rose-100/80',
};

const STATUS_LABELS: Record<ReadingWordStatus, string> = {
  correct: 'Tepat',
  repeated: 'Pengulangan / Gagap',
  transposed: 'Transposisi Fonem / Huruf Cermin',
  substituted: 'Salah Ucap / Kata Tertukar',
  omitted: 'Kata Terlewat',
};

export function ReadingResultPanel({
  result,
  grade,
  targetWpmRange,
  onPracticeDifficultWords,
  onOpenTeacherDashboard,
  section = 'all',
}: ReadingResultPanelProps) {
  const show = (part: ResultSection) => section === 'all' || section === part;
  const span = section === 'all';
  const firstProblemIndex = result.wordDiagnoses.findIndex(
    (d) => d.status !== 'correct' || d.isHesitant
  );
  const [selectedWordIndex, setSelectedWordIndex] = useState<number>(
    firstProblemIndex >= 0 ? firstProblemIndex : 0
  );

  useEffect(() => {
    const idx = result.wordDiagnoses.findIndex(
      (d) => d.status !== 'correct' || d.isHesitant
    );
    setSelectedWordIndex(idx >= 0 ? idx : 0);
  }, [result.id, result.wordDiagnoses]);

  const activeWord: ReadingWordDiagnosis | undefined =
    result.wordDiagnoses[selectedWordIndex] ?? result.wordDiagnoses[0];

  const maxChartMs = Math.max(
    1000,
    ...result.wordDiagnoses.map((d) => d.pauseBeforeMs)
  );
  const thresholdBottomPercent = Math.round(
    (HESITATION_THRESHOLD_MS / maxChartMs) * 100
  );

  return (
    <div className="space-y-6">
      {/* 4 Kartu Metrik Utama */}
      <section
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 ${show('summary') ? '' : 'hidden'}`}
      >
        <div className="rounded-2xl border-2 border-cream-border bg-white p-5">
          <span className="text-xs font-semibold text-charcoal-muted">
            Kecepatan Baca (WPM)
          </span>
          <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
            {result.wpm}{' '}
            <span className="text-sm font-medium text-charcoal-muted">KPM</span>
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">
            Acuan Kelas {grade} SD: {targetWpmRange[0]}–{targetWpmRange[1]} KPM
          </p>
        </div>

        <div className="rounded-2xl border-2 border-cream-border bg-white p-5">
          <span className="text-xs font-semibold text-charcoal-muted">
            Akurasi Fonologis
          </span>
          <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
            {result.accuracyPercent}%
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">
            {result.transposedCount} transposisi &bull; {result.verbatimErrorCount} salah/lewat
          </p>
        </div>

        <div className="rounded-2xl border-2 border-cream-border bg-white p-5">
          <span className="text-xs font-semibold text-charcoal-muted">
            Jumlah Jeda &gt;{HESITATION_THRESHOLD_MS}ms
          </span>
          <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
            {result.hesitationCount}{' '}
            <span className="text-sm font-medium text-charcoal-muted">jeda</span>
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">
            Rata-rata jeda: {result.averagePauseMs} ms
          </p>
        </div>

        <div className="rounded-2xl border-2 border-cream-border bg-white p-5">
          <span className="text-xs font-semibold text-charcoal-muted">
            Daftar Kata Sulit ({result.difficultWords.length})
          </span>
          {result.difficultWords.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {result.difficultWords.slice(0, 6).map((word) => (
                <span
                  key={word}
                  className="rounded-md bg-terracotta-surface px-2 py-0.5 font-lexend text-xs font-semibold text-terracotta-brand"
                >
                  {syllabifyWord(word).join('·')}
                </span>
              ))}
              {result.difficultWords.length > 6 && (
                <span className="text-xs font-medium text-charcoal-muted">
                  +{result.difficultWords.length - 6} lagi
                </span>
              )}
            </div>
          ) : (
            <p className="mt-1.5 text-xs font-medium text-teal-brand">
              Seluruh kata terbaca lancar tanpa hambatan.
            </p>
          )}
        </div>
      </section>

      {/* Heatmap Teks Per Kata + Inspektor Target vs Terucap */}
      <section
        className={`grid grid-cols-1 gap-6 lg:grid-cols-12 ${show('words') || show('chart') ? '' : 'hidden'}`}
      >
        <div
          className={`rounded-2xl border border-cream-border bg-white p-5 ${span ? 'lg:col-span-7' : 'lg:col-span-12'} ${show('words') ? '' : 'hidden'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-lexend text-base font-bold text-charcoal">
              Heatmap Teks Per Kata (Klik Kata untuk Detail)
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded bg-teal-surface px-2 py-0.5 text-teal-brand">
                ● Hijau: Tepat
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-amber-900">
                ▲ Kuning: Jeda/Ulang
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-rose-900">
                ✕ Merah: Salah/Transposisi/Lewat
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Heatmap diagnostik kata bacaan"
            className="mt-4 flex flex-wrap gap-2 rounded-xl border border-cream-border bg-cream p-4"
          >
            {result.wordDiagnoses.map((diag) => {
              const band = classifyHeatmapBand(diag);
              const isSelected = activeWord?.wordIndex === diag.wordIndex;
              const marker = band === 'green' ? '' : band === 'yellow' ? ' ▲' : ' ✕';
              return (
                <button
                  key={`${diag.wordIndex}-${diag.targetWord}`}
                  type="button"
                  data-testid={`heatmap-word-${diag.wordIndex}`}
                  data-band={band}
                  onClick={() => setSelectedWordIndex(diag.wordIndex)}
                  className={`rounded-xl border-2 px-4 py-2 font-lexend text-lg font-semibold transition-all ${
                    BAND_STYLES[band]
                  } ${isSelected ? 'ring-2 ring-charcoal ring-offset-1' : ''}`}
                >
                  {diag.targetWord}
                  <span className="text-xs" aria-hidden="true">
                    {marker}
                  </span>
                </button>
              );
            })}
          </div>

          {activeWord && (
            <div
              data-testid="word-comparison-card"
              className="mt-4 rounded-xl border border-cream-border bg-cream-soft/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-charcoal">
                  <Info className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
                  Perbandingan Target vs Terucap (Kata #{activeWord.wordIndex + 1})
                </span>
                <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                  {STATUS_LABELS[activeWord.status]}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-white p-3">
                  <span className="text-[11px] font-semibold text-charcoal-muted">
                    Kata Target (Suku Kata)
                  </span>
                  <p className="mt-0.5 font-lexend text-base font-bold text-charcoal">
                    {activeWord.targetWord}{' '}
                    <span className="text-xs font-normal text-teal-brand">
                      ({syllabifyWord(activeWord.targetWord).join('-')})
                    </span>
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <span className="text-[11px] font-semibold text-charcoal-muted">
                    Terucap Verbatim
                  </span>
                  <p className="mt-0.5 font-lexend text-base font-bold text-terracotta-brand">
                    {activeWord.spokenWord || '(terlewat / tidak diucapkan)'}
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <span className="text-[11px] font-semibold text-charcoal-muted">
                    Jeda Sebelum Kata
                  </span>
                  <p className="mt-0.5 font-lexend text-base font-bold text-charcoal">
                    {activeWord.pauseBeforeMs} ms
                  </p>
                  <p className="text-[11px] text-charcoal-muted">
                    {activeWord.isHesitant
                      ? `Melewati batas ${HESITATION_THRESHOLD_MS} ms`
                      : `Di bawah batas ${HESITATION_THRESHOLD_MS} ms`}
                  </p>
                </div>
              </div>

              {activeWord.note && (
                <p className="mt-2.5 text-xs text-charcoal-muted">{activeWord.note}</p>
              )}
            </div>
          )}
        </div>

        {/* Grafik Batang Jeda Keraguan (ms) dengan Garis Acuan 600 ms */}
        <div
          className={`flex-col justify-between rounded-2xl border border-cream-border bg-white p-5 ${span ? 'lg:col-span-5' : 'lg:col-span-12'} ${show('chart') ? 'flex' : 'hidden'}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-lexend text-base font-bold text-charcoal">
                Grafik Batang Jeda Keraguan (ms)
              </h2>
              <span className="text-xs font-semibold text-terracotta-brand">
                Garis Acuan: {HESITATION_THRESHOLD_MS} ms
              </span>
            </div>
            <p className="mt-1 text-xs text-charcoal-muted">
              Batang oranye terakota menandakan jeda dekode fonologis di atas ambang{' '}
              {HESITATION_THRESHOLD_MS} ms.
            </p>

            <div
              data-testid="hesitation-bar-chart"
              className="relative mt-5 h-72 rounded-xl border border-cream-border bg-cream px-3 pb-6 pt-6"
            >
              {/* Garis Batas Acuan 600 ms */}
              <div
                style={{ bottom: `calc(${thresholdBottomPercent}% + 1.25rem)` }}
                className="pointer-events-none absolute inset-x-2 z-10 border-t-2 border-dashed border-terracotta-brand"
              >
                <span className="absolute -top-5 right-1 rounded bg-terracotta-surface px-1.5 py-0.5 text-[10px] font-bold text-terracotta-brand">
                  Batas {HESITATION_THRESHOLD_MS} ms
                </span>
              </div>

              <div className="flex h-full items-end gap-1">
                {result.wordDiagnoses.map((diag) => {
                  const heightPct = Math.max(
                    6,
                    Math.min(100, Math.round((diag.pauseBeforeMs / maxChartMs) * 100))
                  );
                  const isSelected = activeWord?.wordIndex === diag.wordIndex;
                  return (
                    <button
                      key={`bar-${diag.wordIndex}`}
                      type="button"
                      onClick={() => setSelectedWordIndex(diag.wordIndex)}
                      title={`${diag.targetWord}: ${diag.pauseBeforeMs} ms`}
                      aria-label={`Jeda kata ${diag.targetWord}: ${diag.pauseBeforeMs} milidetik`}
                      style={{ height: `${heightPct}%` }}
                      className={`flex-1 rounded-t transition-all ${
                        diag.isHesitant
                          ? 'bg-terracotta-brand hover:bg-terracotta-hover'
                          : 'bg-teal-brand/75 hover:bg-teal-brand'
                      } ${isSelected ? 'ring-2 ring-charcoal' : ''}`}
                    />
                  );
                })}
              </div>

              <div className="mt-1 flex justify-between text-[10px] text-charcoal-muted">
                <span>Kata #1</span>
                <span>Kata #{result.wordDiagnoses.length}</span>
              </div>
            </div>
          </div>

          <p className="mt-4 rounded-lg bg-cream-soft p-3 text-xs leading-relaxed text-charcoal">
            {result.pedagogicalSummary}
          </p>
        </div>
      </section>

      {/* Tombol Aksi Ganda */}
      <section className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-cream-border bg-white p-5 sm:flex-row sm:items-center">
        <p className="text-xs text-charcoal-muted">
          Salurkan <strong>{result.difficultWords.length} kata sasaran</strong> ke Pembaca
          Adaptif atau tinjau profil risiko gabungan di Dasbor Guru.
        </p>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => onPracticeDifficultWords(result)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-brand bg-teal-surface px-4 py-2.5 text-sm font-semibold text-teal-brand transition-colors hover:bg-teal-soft"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Latih Kata Sulit di Pembaca Adaptif &rarr;</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTeacherDashboard(result)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-hover"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Lihat Laporan Lengkap di Dasbor Guru &rarr;</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
