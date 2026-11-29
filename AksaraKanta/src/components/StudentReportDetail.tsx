import {
  BookOpen,
  CheckCircle2,
  FileText,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { syllabifyWord } from '../engine/syllabifier';
import type { StudentRecord } from '../storage/studentStore';
import type { AccommodationCategory, AccommodationItem, RiskLevel } from '../types';

interface StudentReportDetailProps {
  record: StudentRecord;
  classroomName: string;
  onToggleAccommodation: (accommodationId: string) => void;
  onOpenAdaptivePractice: () => void;
}

const RISK_META: Record<
  RiskLevel,
  { label: string; badgeClass: string; barClass: string }
> = {
  low: {
    label: 'Sesuai Usia (Rendah)',
    badgeClass: 'border-teal-brand/30 bg-teal-surface text-teal-brand',
    barClass: 'bg-teal-brand',
  },
  moderate: {
    label: 'Perlu Akomodasi (Sedang)',
    badgeClass: 'border-amber-400 bg-amber-50 text-amber-900',
    barClass: 'bg-amber-600',
  },
  high: {
    label: 'Perlu Observasi Lanjut (Tinggi)',
    badgeClass: 'border-terracotta-brand/40 bg-terracotta-surface text-terracotta-brand',
    barClass: 'bg-terracotta-brand',
  },
};

type ReportTab = 'risiko' | 'latihan' | 'akomodasi' | 'etis';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'risiko', label: 'Peta Risiko' },
  { id: 'latihan', label: 'Latihan' },
  { id: 'akomodasi', label: 'Akomodasi' },
  { id: 'etis', label: 'Batas Etis' },
];

const CATEGORY_ORDER: AccommodationCategory[] = [
  'Penyajian Materi',
  'Evaluasi/Ujian',
  'Pendampingan Kelas',
  'Latihan di Rumah',
];

export function StudentReportDetail({
  record,
  classroomName,
  onToggleAccommodation,
  onOpenAdaptivePractice,
}: StudentReportDetailProps) {
  const [reportTab, setReportTab] = useState<ReportTab>('risiko');
  const { profile, handwritingResult, readingResult, assessment } = record;
  const reversedPairs = handwritingResult?.reversedPairs ?? [];
  const difficultWords = readingResult?.difficultWords ?? [];

  const completedSet = new Set(record.completedAccommodationIds);
  const groupedAccommodations = CATEGORY_ORDER.map((category) => ({
    category,
    items: assessment.accommodations.filter((item) => item.category === category),
  })).filter((group) => group.items.length > 0);

  function handlePrintReport() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  return (
    <section
      aria-label={`Detail profil dan laporan ${profile.name}`}
      data-testid="student-report-detail"
      className="space-y-6 rounded-2xl border border-cream-border bg-white p-6 sm:p-8"
    >
      {/* Kop Laporan Khusus Mode Cetak PDF */}
      <div className="print-only border-b-2 border-charcoal pb-3">
        <p className="font-lexend text-lg font-bold text-charcoal">
          LAPORAN OBSERVASI PEDAGOGIS AWAL &amp; RENCANA AKOMODASI BELAJAR
        </p>
        <p className="text-xs text-charcoal-muted">
          AksaraKanta &bull; {classroomName} &bull; Acuan Permendikbudristek No. 48 Tahun 2023
        </p>
      </div>

      {/* Header Siswa Terpilih & Tombol Cetak / Simpan PDF */}
      <div className="flex flex-col gap-4 border-b border-cream-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-lexend text-xl font-bold text-charcoal sm:text-2xl">
              Profil Belajar: {profile.name}
            </h2>
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                RISK_META[assessment.overallRisk].badgeClass
              }`}
            >
              {RISK_META[assessment.overallRisk].label}
            </span>
          </div>
          <p className="mt-1 text-sm text-charcoal-muted">
            Usia {profile.age} tahun &bull; Kelas {profile.grade} SD &bull;{' '}
            {profile.schoolName}
          </p>
          {profile.teacherNotes && (
            <p className="mt-1.5 text-xs italic text-charcoal-muted">
              Catatan Wali Kelas: &ldquo;{profile.teacherNotes}&rdquo;
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handlePrintReport}
          className="no-print inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-charcoal/90"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Cetak / Simpan PDF Laporan Orang Tua &amp; Psikolog</span>
        </button>
      </div>

      {/* Pilihan bagian laporan (semua bagian tetap ikut tercetak) */}
      <div role="tablist" aria-label="Bagian laporan" className="no-print flex flex-wrap gap-2">
        {REPORT_TABS.map((t) => {
          const isActive = reportTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setReportTab(t.id)}
              className={`min-h-[48px] rounded-2xl border-2 px-4 text-sm font-bold transition-colors ${
                isActive
                  ? 'border-grape-deep bg-grape-deep text-white'
                  : 'border-cream-border bg-white text-charcoal hover:bg-cream-soft'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className={reportTab === 'risiko' ? '' : 'hidden print:block'}>
      {/* 1. Peta Risiko Multimodal + Penjelasan Aturan Transparan */}
      <div className="print-break-avoid grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-cream-border bg-cream p-5 lg:col-span-6">
          <h3 className="font-lexend text-sm font-bold uppercase tracking-wide text-charcoal">
            Peta Risiko Belajar Multimodal
          </h3>

          {/* Bar Disgrafia */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-charcoal">
                Indikasi Disgrafia (Tulisan Tangan)
              </span>
              <span className="font-lexend text-sm font-bold text-charcoal">
                {assessment.dysgraphiaScore}/100 &bull;{' '}
                {RISK_META[assessment.dysgraphiaRisk].label}
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-cream-border/70">
              <div
                style={{ width: `${Math.max(4, assessment.dysgraphiaScore)}%` }}
                className={`h-full rounded-full ${
                  RISK_META[assessment.dysgraphiaRisk].barClass
                }`}
              />
            </div>
          </div>

          {/* Bar Disleksia Fonologis */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-charcoal">
                Indikasi Disleksia (Fonologi Suara)
              </span>
              <span className="font-lexend text-sm font-bold text-charcoal">
                {assessment.dyslexiaScore}/100 &bull;{' '}
                {RISK_META[assessment.dyslexiaRisk].label}
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-cream-border/70">
              <div
                style={{ width: `${Math.max(4, assessment.dyslexiaScore)}%` }}
                className={`h-full rounded-full ${
                  RISK_META[assessment.dyslexiaRisk].barClass
                }`}
              />
            </div>
          </div>

          {/* Skor Komposit */}
          <div className="flex items-center justify-between rounded-xl border border-cream-border bg-white px-4 py-3">
            <div>
              <span className="text-xs font-semibold text-charcoal-muted">
                Skor Komposit Multimodal
              </span>
              <p className="text-[11px] text-charcoal-muted">
                Bobot 75% domain puncak + 25% domain sekunder
              </p>
            </div>
            <span
              data-testid="composite-score-value"
              className="font-lexend text-2xl font-bold text-charcoal"
            >
              {assessment.compositeScore}
              <span className="text-sm font-normal text-charcoal-muted">/100</span>
            </span>
          </div>
        </div>

        {/* Penjelasan Aturan Transparan & Kekuatan Siswa */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-cream-border bg-cream-soft/50 p-5 lg:col-span-6">
          <div>
            <h3 className="font-lexend text-sm font-bold uppercase tracking-wide text-charcoal">
              Alasan Transparan Berbasis Aturan
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-charcoal">
              {assessment.rationale.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta-brand"
                    aria-hidden="true"
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-cream-border pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-brand">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Kekuatan Belajar Siswa:
            </span>
            <ul className="mt-1 space-y-1 text-xs text-charcoal-muted">
              {assessment.studentStrengths.map((st, idx) => (
                <li key={idx}>&bull; {st}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      </div>

      <div className={reportTab === 'latihan' ? '' : 'hidden print:block'}>
      {/* 2. Daftar Kata & Huruf Prioritas + Pintasan Pembaca Adaptif */}
      <div className="print-break-avoid flex flex-col justify-between gap-4 rounded-xl border border-cream-border bg-cream p-5 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <h3 className="font-lexend text-sm font-bold uppercase tracking-wide text-charcoal">
            Daftar Huruf Cermin &amp; Kata Prioritas Latihan
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-charcoal-muted">
              Huruf Rawan Terbalik:
            </span>
            {reversedPairs.length > 0 ? (
              reversedPairs.map((pair) => (
                <span
                  key={pair}
                  className="rounded-md border border-terracotta-brand/35 bg-terracotta-surface px-2.5 py-0.5 font-lexend font-bold text-terracotta-brand"
                >
                  {pair}
                </span>
              ))
            ) : (
              <span className="text-teal-brand font-medium">
                Tidak ada pembalikan huruf (stabil)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-charcoal-muted">
              Kata Tersulit Bacaan:
            </span>
            {difficultWords.length > 0 ? (
              difficultWords.map((word) => (
                <span
                  key={word}
                  className="rounded-md border border-cream-border bg-white px-2.5 py-0.5 font-lexend font-semibold text-charcoal"
                >
                  {syllabifyWord(word).join('·')}
                </span>
              ))
            ) : (
              <span className="text-teal-brand font-medium">
                Tidak ada kata bermasalah
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdaptivePractice}
          className="no-print inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-hover"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Buka Latihan Khusus Siswa Ini di Pembaca Adaptif</span>
        </button>
      </div>
      </div>

      <div className={reportTab === 'akomodasi' ? '' : 'hidden print:block'}>
      {/* 3. Matriks Akomodasi Mengajar (Permendikbudristek No. 48/2023) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-2 font-lexend text-base font-bold text-charcoal">
              <FileText className="h-4 w-4 text-teal-brand" aria-hidden="true" />
              <span>
                Matriks Akomodasi Mengajar &amp; Rumah (Permendikbudristek No. 48/2023)
              </span>
            </h3>
            <p className="text-xs text-charcoal-muted">
              Centang butir akomodasi yang sudah diterapkan di kelas atau disepakati bersama
              orang tua (tersimpan otomatis):
            </p>
          </div>
          <span className="rounded-full bg-teal-surface px-3 py-1 text-xs font-bold text-teal-brand">
            Terlaksana: {completedSet.size}/{assessment.accommodations.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {groupedAccommodations.map((group) => (
            <div
              key={group.category}
              className="print-break-avoid rounded-xl border border-cream-border bg-cream/60 p-4"
            >
              <span className="inline-block rounded-md bg-teal-brand px-2.5 py-0.5 text-xs font-bold text-white">
                {group.category}
              </span>

              <div className="mt-3 space-y-3">
                {group.items.map((item: AccommodationItem) => {
                  const isChecked = completedSet.has(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        isChecked
                          ? 'border-teal-brand/50 bg-teal-surface/50'
                          : 'border-cream-border bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleAccommodation(item.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded accent-teal-brand"
                      />
                      <div className="space-y-1">
                        <p className="font-lexend text-sm font-bold text-charcoal">
                          {item.title}
                        </p>
                        <p className="text-xs leading-relaxed text-charcoal-muted">
                          {item.description}
                        </p>
                        <ul className="space-y-0.5 pt-1 text-xs text-charcoal">
                          {item.classroomSteps.map((step, sIdx) => (
                            <li key={sIdx}>&bull; {step}</li>
                          ))}
                        </ul>
                        <p className="pt-1 text-[11px] font-semibold text-teal-brand">
                          {item.regulationRef}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      </div>

      <div className={reportTab === 'etis' ? '' : 'hidden print:block'}>
      {/* 4. Kotak Disclaimer Etis Tegas untuk Guru, Orang Tua, & Psikolog */}
      <div
        role="note"
        aria-label="Pernyataan batas etis non-klinis"
        className="print-break-avoid rounded-xl border-2 border-terracotta-brand/35 bg-terracotta-surface p-4"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-brand"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-lexend text-xs font-bold uppercase tracking-wide text-terracotta-brand">
              Batas Etis Penggunaan: Skrining Pedagogis Awal (Bukan Diagnosis Medis)
            </p>
            <p className="text-xs leading-relaxed text-charcoal">
              Laporan AksaraKanta ini merupakan <strong>instrumen observasi pedagogis awal</strong>{' '}
              untuk membantu guru dan orang tua menyusun Akomodasi yang Layak sesuai{' '}
              <strong>Permendikbudristek No. 48 Tahun 2023</strong>. Hasil ini{' '}
              <strong>bukan diagnosis klinis/medis</strong> atas disleksia atau disgrafia.
              {assessment.specialistReferralSuggested
                ? ' Mengingat tingginya indikasi hambatan pada profil ini, sangat disarankan membawa lembar observasi ini sebagai bahan rujukan awal ke psikolog pendidikan/klinis, dokter spesialis anak tumbuh kembang, atau Unit Layanan Disabilitas (ULD) setempat.'
                : ' Apabila hambatan belajar menetap setelah pemberian akomodasi rutin selama 3–6 bulan, konsultasikan lebih lanjut kepada psikolog pendidikan/klinis.'}
            </p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
