import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Cpu,
  PenTool,
  RefreshCw,
  Save,
  Search,
  Settings2,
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
  downscaleImageDataUrl,
} from '../services/visionService';
import type { HandwritingAnalysisResult, RiskLevel, StudentProfile } from '../types';
import {
  getAnomalyStyle,
  HandwritingOverlayCanvas,
} from './HandwritingOverlayCanvas';
import { InfoBlock, PageShell, StepNav, StepPanel, type StepTab } from './ui/PageShell';

type HwTab = 'pilih' | 'temuan' | 'skor';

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
  const [tab, setTab] = useState<HwTab>('pilih');
  const [isDragging, setIsDragging] = useState(false);
  // true bila guru sendiri mengisi Kalimat Acuan; acuan bawaan sampel tidak dipakai untuk foto unggahan.
  const [acuanTouched, setAcuanTouched] = useState(false);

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
    setAcuanTouched(false);
    setImageDataUrl(sample.imageDataUrl);
    await runVisionAnalysis({
      nextImageUrl: sample.imageDataUrl,
      nextExpectedText: sample.targetText,
      nextSampleId: sample.id,
    });
    setTab('temuan');
  }

  function handleImageFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) return;
      // Foto kamera HP bisa 3-8 MB: perkecil dulu agar muat dikirim ke AI dan disimpan di profil.
      const dataUrl = await downscaleImageDataUrl(rawDataUrl);
      setSelectedSampleId(undefined);
      setImageDataUrl(dataUrl);
      // Tulisan bebas: AI menebak sendiri kata yang dimaksud, kecuali guru mengisi Kalimat Acuan.
      const acuan = acuanTouched ? expectedText.trim() : '';
      if (!acuan) setExpectedText('');
      await runVisionAnalysis({
        nextImageUrl: dataUrl,
        nextExpectedText: acuan,
      });
      setTab('temuan');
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

  const tabs: StepTab[] = [
    { id: 'pilih', label: 'Pilih Tulisan', icon: Camera },
    { id: 'temuan', label: 'Lihat Temuan', icon: Search },
    { id: 'skor', label: 'Skor & Simpan', icon: Save },
  ];

  return (
    <PageShell
      tone="sun"
      icon={PenTool}
      mood="think"
      eyebrow="Langkah 1 dari 4"
      title="1. Skrining Tulisan Tangan"
      kidLine="Pilih tulisan, lalu Kanta mencari huruf yang terbalik."
      badge={
        <span
          data-testid="vision-mode-badge"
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
          <span>{analysisResult.sourceBadge}</span>
        </span>
      }
      infoTitle="Tentang Skrining Tulisan"
      speakText="Langkah satu. Pilih contoh buku tulis, atau foto tulisan dengan kamera. Kanta akan memberi kotak berwarna pada huruf yang terbalik, baris yang miring, dan spasi yang belum rapi. Setelah itu simpan hasilnya dan lanjut membaca."
      info={
        <>
          <InfoBlock heading="Tahap 1 dari 4 • Skrining Disgrafia Multimodal Vision">
            <p>
              Deteksi non-klinis pembalikan huruf cermin (b↔d, p↔q), kemiringan baris (baseline
              drift), dan ketidakteraturan spasi pada buku tulis{' '}
              <strong>{activeStudent.name}</strong> (Kelas {activeStudent.grade} SD).
            </p>
          </InfoBlock>
          <InfoBlock heading="Cara memakai">
            <p>1. Pilih Cepat Sampel Uji Buku Tulis (Siap Demo), atau seret &amp; lepas foto buku tulis, unggah berkas, atau ambil foto dengan kamera.</p>
            <p>2. Kotak berwarna menandai huruf terbalik, baris miring, atau spasi yang belum rapi. Klik kotak atau daftar temuan untuk melihat rinciannya.</p>
            <p>3. Ringkasan skor dihitung secara deterministik oleh mesin risiko pedagogis berdasarkan 3 metrik visual-motorik utama.</p>
            <p>
              Hasil akan ditautkan ke profil <strong>{activeStudent.name}</strong> untuk
              dikombinasikan dengan Skrining Suara di Dasbor Guru.
            </p>
          </InfoBlock>
        </>
      }
      tabs={tabs}
      activeTab={tab}
      onTabChange={(id) => setTab(id as HwTab)}
    >
      {/* ===== Langkah 1: Pilih Tulisan ===== */}
      <StepPanel active={tab === 'pilih'} className="space-y-5">
        {isAnalyzing && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-2xl border-2 border-teal-brand/40 bg-teal-surface p-4 font-lexend text-base font-bold text-charcoal"
          >
            <RefreshCw className="h-5 w-5 animate-spin text-teal-brand" aria-hidden="true" />
            <span>Kanta sedang membaca tulisan... biasanya 10-30 detik.</span>
          </div>
        )}
        <section className="rounded-2xl border border-cream-border bg-white p-5 sm:p-6">
          <p className="font-lexend text-xl font-bold text-charcoal">
            Pilih Cepat Sampel Uji Buku Tulis (Siap Demo)
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {HANDWRITING_SAMPLES.map((sample) => {
              const isSelected = selectedSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[150px] flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-sun-deep bg-sun-soft'
                      : 'border-cream-border bg-cream/60 hover:bg-cream-soft'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-lexend text-base font-bold text-charcoal">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white"
                      >
                        <PenTool className="h-4 w-4 text-sun-deep" />
                      </span>
                      {sample.code}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                      {sample.badgeLabel}
                    </span>
                  </div>
                  <div>
                    <p className="mt-3 font-lexend text-lg font-bold text-charcoal">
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
        </section>

        <section
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center gap-4 rounded-3xl border-4 border-dashed p-6 text-center transition-colors sm:flex-row sm:text-left ${
            isDragging ? 'border-teal-brand bg-teal-surface' : 'border-cream-border bg-white'
          }`}
        >
          <span
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-surface"
          >
            <Upload className="h-8 w-8 text-teal-brand" />
          </span>
          <p className="flex-1 font-lexend text-lg font-bold text-charcoal">
            Foto Tulisan Bebas Anak (Boleh Menulis Apa Saja)
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-teal-brand px-5 text-base font-bold text-white hover:bg-teal-hover"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              <span>Kamera</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-5 text-base font-bold text-charcoal hover:bg-cream-soft"
            >
              <Upload className="h-5 w-5" aria-hidden="true" />
              <span>Unggah Berkas</span>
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
        </section>

        <details className="group rounded-2xl border-2 border-cream-border bg-white">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-2 px-5 text-sm font-bold text-charcoal">
            <span className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-sun-deep" aria-hidden="true" />
              Kalimat Acuan (Opsional)
            </span>
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="border-t-2 border-dashed border-cream-border px-5 py-4">
            <label htmlFor="dictation-target-input" className="sr-only">
              Kalimat Acuan (Opsional)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="dictation-target-input"
                type="text"
                value={expectedText}
                onChange={(e) => {
                  setExpectedText(e.target.value);
                  setAcuanTouched(true);
                }}
                placeholder="Kosongkan untuk tulisan bebas, atau ketik kalimat yang ingin ditulis siswa..."
                className="min-h-[48px] flex-1 rounded-xl border border-cream-border bg-white px-4 font-lexend text-base text-charcoal focus:border-teal-brand focus:outline-none"
              />
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={async () => {
                  await runVisionAnalysis({
                    nextImageUrl: imageDataUrl,
                    nextExpectedText: expectedText,
                    nextSampleId: selectedSampleId,
                  });
                  setTab('temuan');
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-brand px-5 text-sm font-bold text-white hover:bg-teal-hover disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isAnalyzing ? 'Menganalisis...' : 'Analisis Ulang'}</span>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-charcoal-muted">Preset dikte:</span>
              {DICTATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setExpectedText(preset.sentence);
                    setAcuanTouched(true);
                  }}
                  className="rounded-full border border-cream-border bg-cream px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-teal-brand/50"
                >
                  {preset.gradeLabel}
                </button>
              ))}
            </div>
          </div>
        </details>

        <StepNav nextLabel="Lihat Temuan" onNext={() => setTab('temuan')} />
      </StepPanel>

      {/* ===== Langkah 2: Lihat Temuan ===== */}
      <StepPanel active={tab === 'temuan'} className="space-y-5">
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-cream-border bg-white p-5 lg:col-span-7">
            <h2 className="mb-3 font-lexend text-lg font-bold text-charcoal">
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

          <div className="rounded-2xl border border-cream-border bg-white p-5 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-lexend text-lg font-bold text-charcoal">
                Daftar Temuan ({analysisResult.findings.length})
              </h2>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  RISK_BADGE[analysisResult.riskLevel].className
                }`}
              >
                {RISK_BADGE[analysisResult.riskLevel].label}
              </span>
            </div>

            {analysisResult.findings.length > 0 ? (
              <ul className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {analysisResult.findings.map((finding, index) => {
                  const isActive = activeFindingId === finding.id;
                  const style = getAnomalyStyle(finding.type);
                  return (
                    <li key={finding.id}>
                      <button
                        type="button"
                        onClick={() => setActiveFindingId(finding.id)}
                        onMouseEnter={() => setActiveFindingId(finding.id)}
                        className={`w-full rounded-2xl border-2 p-3.5 text-left transition-colors ${
                          isActive
                            ? 'border-terracotta-brand bg-terracotta-surface'
                            : 'border-cream-border bg-cream/60 hover:bg-cream-soft'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-lexend text-sm font-bold text-charcoal">
                            {index + 1}. {finding.label}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${style.badgeBg}`}
                          >
                            {style.typeLabel}
                          </span>
                        </div>
                        {isActive && (
                          <p className="mt-1 text-xs leading-snug text-charcoal-muted">
                            {finding.detail}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : !analysisResult.extractedText.trim() ? (
              <div
                role="alert"
                className="mt-4 space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-charcoal"
              >
                <p className="font-bold">AI belum bisa membaca tulisan di foto ini.</p>
                <p>{analysisResult.pedagogicalSummary}</p>
                <p className="text-xs text-charcoal-muted">
                  Tips: foto dari atas tegak lurus, cahaya terang tanpa bayangan, dan tulisan
                  memenuhi sebagian besar foto. Lalu tekan Ganti Tulisan dan foto ulang.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-teal-brand/30 bg-teal-surface p-4 text-sm text-charcoal">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-teal-brand" aria-hidden="true" />
                <span>
                  Seluruh kata sejajar dengan garis buku dan bentuk huruf konsisten. Tidak ada
                  kotak anomali yang perlu ditindaklanjuti.
                </span>
              </div>
            )}

            <details open className="mt-4 rounded-xl bg-cream-soft px-4 py-3 text-xs text-charcoal">
              <summary className="cursor-pointer font-bold">Ringkasan untuk guru</summary>
              <p className="mt-2 leading-relaxed">{analysisResult.pedagogicalSummary}</p>
            </details>
          </div>
        </section>

        <StepNav
          backLabel="Ganti Tulisan"
          onBack={() => setTab('pilih')}
          nextLabel="Lihat Skor"
          onNext={() => setTab('skor')}
        />
      </StepPanel>

      {/* ===== Langkah 3: Skor & Simpan ===== */}
      <StepPanel active={tab === 'skor'} className="space-y-5">
        <section className="rounded-2xl border border-cream-border bg-white p-5 sm:p-6">
          <h2 className="font-lexend text-xl font-bold text-charcoal">
            Ringkasan Skor Indikasi Disgrafia ({analysisResult.dysgraphiaScore}/100)
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-sun-soft p-5">
              <span className="text-sm font-semibold text-charcoal">1. Pembalikan Huruf</span>
              <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
                {analysisResult.mirrorReversalCount}{' '}
                <span className="text-base font-medium text-charcoal-muted">temuan</span>
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                {analysisResult.reversedPairs.length > 0
                  ? `Pasangan terdeteksi: ${analysisResult.reversedPairs.join(', ')}`
                  : 'Tidak ada huruf b/d atau p/q terbalik'}
              </p>
            </div>

            <div className="rounded-2xl bg-teal-surface p-5">
              <span className="text-sm font-semibold text-charcoal">2. Konsistensi Garis Dasar</span>
              <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
                &plusmn;{Math.abs(analysisResult.baselineDriftDeg).toFixed(1)}&deg;
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">Status: {driftLabel}</p>
            </div>

            <div className="rounded-2xl bg-mint-soft p-5">
              <span className="text-sm font-semibold text-charcoal">3. Spasi Antarkata</span>
              <p className="mt-1 font-lexend text-4xl font-bold text-charcoal">
                {spacingRegularityPercent}%{' '}
                <span className="text-base font-medium text-charcoal-muted">teratur</span>
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                Indeks anomali spasi: {Math.round(analysisResult.spacingIrregularityIndex)}/100
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setTab('temuan')}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-5 text-base font-bold text-charcoal hover:bg-cream-soft"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Kembali ke Temuan
          </button>
          <button
            type="button"
            onClick={() =>
              onSaveAndContinue({
                ...analysisResult,
                studentId: activeStudent.id,
              })
            }
            className="inline-flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-teal-brand px-6 text-base font-bold text-white transition-colors hover:bg-teal-hover"
          >
            <span>Simpan ke Profil Siswa &amp; Lanjut ke Skrining Suara &rarr;</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </StepPanel>
    </PageShell>
  );
}
