import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  PenTool,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  DICTATION_PRESETS,
  HANDWRITING_SAMPLES,
  type HandwritingSamplePreset,
} from '../data/handwritingSamples';
import {
  analyzeHandwriting,
  buildCuratedFallbackResult,
} from '../services/visionService';
import type { HandwritingAnalysisResult, RiskLevel, StudentProfile } from '../types';
import {
  getAnomalyStyle,
  HandwritingOverlayCanvas,
} from './HandwritingOverlayCanvas';

interface HandwritingScreenerProps {
  activeStudent: StudentProfile;
  savedResult?: HandwritingAnalysisResult;
  onSaveAndContinue: (result: HandwritingAnalysisResult) => void;
}

const RISK_BADGE: Record<RiskLevel, { label: string; className: string }> = {
  low: {
    label: 'Indikasi Rendah (Sesuai Usia)',
    className: 'bg-teal-surface text-teal-brand border-teal-brand/30',
  },
  moderate: {
    label: 'Indikasi Sedang (Perlu Akomodasi)',
    className: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  high: {
    label: 'Indikasi Tinggi (Prioritas Pendampingan)',
    className: 'bg-terracotta-surface text-terracotta-brand border-terracotta-brand/35',
  },
};

export function HandwritingScreener({
  activeStudent,
  savedResult,
  onSaveAndContinue,
}: HandwritingScreenerProps) {
  const defaultSample = HANDWRITING_SAMPLES[0];

  const [expectedText, setExpectedText] = useState<string>(
    savedResult?.expectedText ?? defaultSample.targetText
  );
  const [selectedSampleId, setSelectedSampleId] = useState<string | undefined>(
    savedResult?.sampleId ?? defaultSample.id
  );
  const [imageDataUrl, setImageDataUrl] = useState<string>(
    savedResult?.imageDataUrl ?? defaultSample.imageDataUrl
  );
  const [analysisResult, setAnalysisResult] = useState<HandwritingAnalysisResult>(() =>
    savedResult
      ? savedResult
      : buildCuratedFallbackResult({
          studentId: activeStudent.id,
          sampleId: defaultSample.id,
          imageDataUrl: defaultSample.imageDataUrl,
          expectedText: defaultSample.targetText,
        })
  );
  const [activeFindingId, setActiveFindingId] = useState<string | null>(
    () => analysisResult.findings[0]?.id ?? null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (savedResult && savedResult.studentId === activeStudent.id) {
      setExpectedText(savedResult.expectedText ?? defaultSample.targetText);
      setSelectedSampleId(savedResult.sampleId);
      if (savedResult.imageDataUrl) {
        setImageDataUrl(savedResult.imageDataUrl);
      }
      setAnalysisResult(savedResult);
      setActiveFindingId(savedResult.findings[0]?.id ?? null);
    }
  }, [activeStudent.id, savedResult, defaultSample.targetText]);

  async function runVisionAnalysis(params: {
    nextImageUrl: string;
    nextExpectedText: string;
    nextSampleId?: string;
  }) {
    setIsAnalyzing(true);
    try {
      const result = await analyzeHandwriting({
        studentId: activeStudent.id,
        imageDataUrl: params.nextImageUrl,
        expectedText: params.nextExpectedText,
        sampleId: params.nextSampleId,
      });
      setAnalysisResult(result);
      setActiveFindingId(result.findings[0]?.id ?? null);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleSelectSample(sample: HandwritingSamplePreset) {
    setSelectedSampleId(sample.id);
    setExpectedText(sample.targetText);
    setImageDataUrl(sample.imageDataUrl);
    await runVisionAnalysis({
      nextImageUrl: sample.imageDataUrl,
      nextExpectedText: sample.targetText,
      nextSampleId: sample.id,
    });
  }

  function handleImageFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setSelectedSampleId(undefined);
      setImageDataUrl(dataUrl);
      await runVisionAnalysis({
        nextImageUrl: dataUrl,
        nextExpectedText: expectedText,
      });
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    handleImageFile(event.target.files?.[0]);
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleImageFile(event.dataTransfer.files?.[0]);
  }

  const spacingRegularityPercent = Math.max(
    0,
    Math.min(100, 100 - Math.round(analysisResult.spacingIrregularityIndex))
  );
  const driftLabel =
    Math.abs(analysisResult.baselineDriftDeg) <= 3
      ? 'Stabil di Garis'
      : Math.abs(analysisResult.baselineDriftDeg) <= 7.5
      ? 'Miring Ringan'
      : 'Miring Signifikan';

  const isLiveAi = analysisResult.sourceBadge === 'Mode Live Gemini Vision AI';

  return (
    <div className="space-y-6">
      {/* Header Tahap 1 & Badge Mode AI */}
      <section className="rounded-2xl border border-cream-border bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-white shadow-chunky-sm bg-sun text-charcoal"
              aria-hidden="true"
            >
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-brand">
                Tahap 1 dari 4 &bull; Skrining Disgrafia Multimodal Vision
              </span>
              <h1 className="mt-1 font-lexend text-2xl font-bold text-charcoal">
                1. Skrining Tulisan Tangan
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-charcoal-muted">
                Deteksi non-klinis pembalikan huruf cermin (b↔d, p↔q), kemiringan
                baris (baseline drift), dan ketidakteraturan spasi pada buku tulis{' '}
                <strong>{activeStudent.name}</strong> (Kelas {activeStudent.grade} SD).
              </p>
            </div>
          </div>

          <span
            data-testid="vision-mode-badge"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              isLiveAi
                ? 'border-teal-brand/35 bg-teal-surface text-teal-brand'
                : 'border-terracotta-brand/30 bg-terracotta-surface text-terracotta-brand'
            }`}
          >
            {isLiveAi ? (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{analysisResult.sourceBadge}</span>
          </span>
        </div>

        {/* Input Kalimat Dikte Target + Preset */}
        <div className="mt-5 rounded-xl border border-cream-border bg-cream p-4">
          <label
            htmlFor="dictation-target-input"
            className="block text-xs font-bold uppercase tracking-wide text-charcoal"
          >
            Kalimat Dikte Target
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="dictation-target-input"
              type="text"
              value={expectedText}
              onChange={(e) => setExpectedText(e.target.value)}
              placeholder="Ketik kalimat dikte yang disalin siswa..."
              className="flex-1 rounded-lg border border-cream-border bg-white px-3.5 py-2 font-lexend text-sm text-charcoal focus:border-teal-brand focus:outline-none"
            />
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() =>
                runVisionAnalysis({
                  nextImageUrl: imageDataUrl,
                  nextExpectedText: expectedText,
                  nextSampleId: selectedSampleId,
                })
              }
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-teal-brand px-4 py-2 text-xs font-semibold text-white hover:bg-teal-hover disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isAnalyzing ? 'Menganalisis...' : 'Analisis Ulang'}</span>
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-charcoal-muted">Preset dikte:</span>
            {DICTATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setExpectedText(preset.sentence)}
                className="rounded-md border border-cream-border bg-white px-2.5 py-1 text-xs font-medium text-charcoal hover:border-teal-brand/50"
              >
                {preset.gradeLabel}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Kartu Pilih Cepat Sampel Uji + Area Drag & Drop / Kamera */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-8">
            <p className="text-xs font-bold uppercase tracking-wide text-charcoal">
              Pilih Cepat Sampel Uji Buku Tulis (Siap Demo)
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {HANDWRITING_SAMPLES.map((sample) => {
                const isSelected = selectedSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    aria-pressed={isSelected}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-teal-brand bg-teal-surface/70'
                        : 'border-cream-border bg-cream/60 hover:bg-cream-soft'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-lexend text-xs font-bold text-teal-brand">
                          {sample.code}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-charcoal">
                          {sample.badgeLabel}
                        </span>
                      </div>
                      <p className="mt-1 font-lexend text-sm font-bold text-charcoal">
                        {sample.studentCaseName}
                      </p>
                      <p className="mt-1 text-xs leading-snug text-charcoal-muted">
                        {sample.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drag & Drop + Kamera */}
          <div className="flex flex-col justify-end lg:col-span-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex h-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                isDragging
                  ? 'border-teal-brand bg-teal-surface'
                  : 'border-cream-border bg-cream/60'
              }`}
            >
              <Upload className="h-5 w-5 text-teal-brand" aria-hidden="true" />
              <p className="mt-1.5 text-xs font-semibold text-charcoal">
                Seret &amp; Lepas Foto Buku Tulis
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-cream-border bg-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream-soft"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unggah Berkas</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-cream-border bg-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream-soft"
                >
                  <Camera className="h-3.5 w-3.5 text-terracotta-brand" aria-hidden="true" />
                  <span>Kamera</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Unggah berkas foto buku tulis"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="Ambil foto tulisan dengan kamera"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Panel Hasil Interaktif: Kanvas Overlay SVG + Daftar Temuan */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-cream-border bg-white p-5 lg:col-span-7">
          <h2 className="mb-3 font-lexend text-base font-bold text-charcoal">
            Peta Visual Anomali Buku Tulis
          </h2>
          <HandwritingOverlayCanvas
            imageDataUrl={imageDataUrl}
            findings={analysisResult.findings}
            activeFindingId={activeFindingId}
            onSelectFinding={setActiveFindingId}
            extractedText={analysisResult.extractedText}
            expectedText={analysisResult.expectedText}
          />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-cream-border bg-white p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-lexend text-base font-bold text-charcoal">
                Daftar Temuan ({analysisResult.findings.length})
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  RISK_BADGE[analysisResult.riskLevel].className
                }`}
              >
                {RISK_BADGE[analysisResult.riskLevel].label}
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              {analysisResult.pedagogicalSummary}
            </p>

            {analysisResult.findings.length > 0 ? (
              <ul className="mt-4 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {analysisResult.findings.map((finding, index) => {
                  const isActive = activeFindingId === finding.id;
                  const style = getAnomalyStyle(finding.type);
                  return (
                    <li key={finding.id}>
                      <button
                        type="button"
                        onClick={() => setActiveFindingId(finding.id)}
                        onMouseEnter={() => setActiveFindingId(finding.id)}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          isActive
                            ? 'border-terracotta-brand bg-terracotta-surface'
                            : 'border-cream-border bg-cream/60 hover:bg-cream-soft'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-lexend text-xs font-bold text-charcoal">
                            {index + 1}. {finding.label}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${style.badgeBg}`}
                          >
                            {style.typeLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-snug text-charcoal-muted">
                          {finding.detail}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-teal-brand/30 bg-teal-surface p-4 text-xs text-charcoal">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-brand" aria-hidden="true" />
                <span>
                  Seluruh kata sejajar dengan garis buku dan bentuk huruf konsisten. Tidak ada
                  kotak anomali yang perlu ditindaklanjuti.
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Kartu Ringkasan Skor Indikasi Disgrafia (3 Metrik) + Tombol Simpan & Lanjut */}
      <section className="rounded-2xl border border-cream-border bg-white p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-lexend text-lg font-bold text-charcoal">
              Ringkasan Skor Indikasi Disgrafia ({analysisResult.dysgraphiaScore}/100)
            </h2>
            <p className="text-xs text-charcoal-muted">
              Dihitung secara deterministik oleh mesin risiko pedagogis berdasarkan 3 metrik
              visual-motorik utama:
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-cream-border bg-cream p-4">
            <span className="text-xs font-semibold text-charcoal-muted">
              1. Pembalikan Huruf
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-charcoal">
              {analysisResult.mirrorReversalCount}{' '}
              <span className="text-sm font-medium text-charcoal-muted">temuan</span>
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">
              {analysisResult.reversedPairs.length > 0
                ? `Pasangan terdeteksi: ${analysisResult.reversedPairs.join(', ')}`
                : 'Tidak ada huruf b/d atau p/q terbalik'}
            </p>
          </div>

          <div className="rounded-xl border border-cream-border bg-cream p-4">
            <span className="text-xs font-semibold text-charcoal-muted">
              2. Konsistensi Garis Dasar
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-charcoal">
              &plusmn;{Math.abs(analysisResult.baselineDriftDeg).toFixed(1)}&deg;
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">Status: {driftLabel}</p>
          </div>

          <div className="rounded-xl border border-cream-border bg-cream p-4">
            <span className="text-xs font-semibold text-charcoal-muted">
              3. Spasi Antarkata
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-charcoal">
              {spacingRegularityPercent}%{' '}
              <span className="text-sm font-medium text-charcoal-muted">teratur</span>
            </p>
            <p className="mt-1 text-xs text-charcoal-muted">
              Indeks anomali spasi: {Math.round(analysisResult.spacingIrregularityIndex)}/100
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-cream-border pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-charcoal-muted">
            Hasil akan ditautkan ke profil <strong>{activeStudent.name}</strong> untuk
            dikombinasikan dengan Skrining Suara di Dasbor Guru.
          </p>
          <button
            type="button"
            onClick={() =>
              onSaveAndContinue({
                ...analysisResult,
                studentId: activeStudent.id,
              })
            }
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-teal-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-hover"
          >
            <span>Simpan ke Profil Siswa &amp; Lanjut ke Skrining Suara &rarr;</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
