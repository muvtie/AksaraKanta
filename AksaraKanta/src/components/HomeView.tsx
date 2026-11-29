import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardList,
  Info,
  Library,
  Mic,
  PenTool,
  Sparkles,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { CURRICULUM_PASSAGES } from '../data/curriculumPassages';
import type { AppView, StudentProfile } from '../types';
import { KantaMascot } from './KantaMascot';

interface HomeViewProps {
  activeStudent: StudentProfile;
  onNavigate: (view: AppView) => void;
  /** Langkah yang sudah diselesaikan siswa aktif. */
  completedViews?: AppView[];
}

const WORKFLOW_STEPS: {
  stepNumber: string;
  view: AppView;
  title: string;
  kidName: string;
  badge: string;
  description: string;
  highlights: string[];
  icon: typeof PenTool;
  tone: { tile: string; icon: string; dot: string };
}[] = [
  {
    stepNumber: 'Langkah 1',
    view: 'handwriting',
    title: '1. Skrining Tulisan (Disgrafia)',
    kidName: 'Cek Tulisan',
    badge: 'Vision AI',
    description:
      'Unggah foto buku tulis siswa untuk memetakan pola visual-motorik tulisan tangan tanpa tekanan ujian.',
    highlights: [
      'Deteksi huruf cermin b/d dan p/q',
      'Kemiringan baris (baseline drift)',
      'Konsistensi spasi antarkata',
    ],
    icon: PenTool,
    tone: { tile: 'bg-sun-soft border-sun', icon: 'bg-sun text-charcoal', dot: 'bg-sun-deep' },
  },
  {
    stepNumber: 'Langkah 2',
    view: 'reading',
    title: '2. Skrining Suara (Disleksia Fonologis)',
    kidName: 'Baca Nyaring',
    badge: 'Audio AI',
    description:
      'Rekam bacaan nyaring Bahasa Indonesia untuk mengenali hambatan dekode fonologis secara objektif.',
    highlights: [
      'Jeda keraguan >600ms sebelum kata',
      'Pengulangan suku kata atau kata',
      'Analisis salah baca verbatim',
    ],
    icon: Mic,
    tone: { tile: 'bg-berry-soft border-berry/50', icon: 'bg-berry-deep text-white', dot: 'bg-berry' },
  },
  {
    stepNumber: 'Langkah 3',
    view: 'reader',
    title: '3. Pembaca Adaptif (Dyslexia Reader)',
    kidName: 'Latihan Baca',
    badge: 'Fonotaktik KBBI',
    description:
      'Ubah teks pelajaran biasa menjadi ruang baca ramah mata yang menyesuaikan kebutuhan visual anak.',
    highlights: [
      'Pemenggalan suku kata berwarna otomatis KBBI',
      'Pilihan font Lexend & OpenDyslexic',
      'Bilah pemandu baris (reading ruler)',
    ],
    icon: BookOpen,
    tone: { tile: 'bg-mint-soft border-mint/50', icon: 'bg-mint-deep text-white', dot: 'bg-mint' },
  },
  {
    stepNumber: 'Langkah 4',
    view: 'dashboard',
    title: '4. Dasbor Guru & Orang Tua',
    kidName: 'Lihat Hasil',
    badge: 'Permendikbudristek 48/2023',
    description:
      'Rangkum profil risiko belajar multimodal menjadi langkah akomodasi kelas yang langsung dapat diterapkan.',
    highlights: [
      'Peta risiko disgrafia & disleksia non-klinis',
      'Panduan akomodasi kelas & asesmen adaptif',
      'Catatan kolaborasi guru dan orang tua',
    ],
    icon: ClipboardList,
    tone: { tile: 'bg-grape-soft border-grape/50', icon: 'bg-grape-deep text-white', dot: 'bg-grape' },
  },
];

export function HomeView({ activeStudent, onNavigate, completedViews = [] }: HomeViewProps) {
  const [showAbout, setShowAbout] = useState(false);
  const doneCount = WORKFLOW_STEPS.filter((s) => completedViews.includes(s.view)).length;
  const nextStep = WORKFLOW_STEPS.find((s) => !completedViews.includes(s.view));
  const firstName = activeStudent.name.split(' ')[0] ?? activeStudent.name;

  return (
    <div>
      {/* ================= Layar Mulai (sedikit tulisan, tombol besar) ================= */}
      <div className={showAbout ? 'hidden' : 'space-y-6'}>
        <section className="relative overflow-hidden rounded-3xl border-2 border-sun bg-sun-soft px-6 py-8 sm:px-10 sm:py-10">
          <span aria-hidden="true" className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/40" />
          <span aria-hidden="true" className="absolute -bottom-20 right-10 h-64 w-64 rounded-full bg-white/30" />

          <div className="relative flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <KantaMascot size={200} mood="cheer" className="h-32 w-32 shrink-0 sm:h-[200px] sm:w-[200px]" />

            <div className="min-w-0 flex-1">
              <p className="font-lexend text-lg font-bold text-charcoal-muted">Aku Kanta, teman belajarmu.</p>
              <h1 className="font-lexend text-4xl font-bold leading-tight text-charcoal sm:text-6xl">
                Halo, {firstName}!
              </h1>
              <p className="mt-2 text-xl text-charcoal sm:text-2xl">Mau mulai dari mana hari ini?</p>

              <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row md:items-start">
                <button
                  type="button"
                  onClick={() => onNavigate('handwriting')}
                  className="inline-flex min-h-[64px] items-center justify-center gap-2 rounded-3xl bg-teal-brand px-8 text-lg font-bold text-white hover:bg-teal-hover"
                >
                  <span>Mulai Cepat Skrining Siswa</span>
                  <ArrowRight className="h-6 w-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('reader')}
                  className="inline-flex min-h-[64px] items-center justify-center gap-2 rounded-3xl border-2 border-white bg-white px-7 text-lg font-bold text-charcoal hover:bg-cream"
                >
                  <BookOpen className="h-6 w-6 text-mint-deep" aria-hidden="true" />
                  <span>Coba Pembaca Adaptif</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4 ubin besar */}
        <section aria-label="Pilih langkah">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-lexend text-2xl font-bold text-charcoal">Pilih langkah</p>
            <span
              className="flex items-center gap-1 rounded-full border-2 border-cream-border bg-white px-3 py-1.5"
              role="img"
              aria-label={`${doneCount} dari 4 langkah selesai`}
            >
              {WORKFLOW_STEPS.map((s, i) => (
                <Star
                  key={s.view}
                  aria-hidden="true"
                  className={`h-6 w-6 ${i < doneCount ? 'fill-sun text-sun-deep' : 'fill-cream-soft text-cream-border'}`}
                />
              ))}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isDone = completedViews.includes(step.view);
              const isNext = nextStep?.view === step.view;
              return (
                <button
                  key={step.view}
                  type="button"
                  onClick={() => onNavigate(step.view)}
                  aria-label={`Buka ${step.title}`}
                  className={`relative flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-3xl border-2 p-5 text-center transition-transform hover:-translate-y-1 sm:min-h-[230px] ${
                    step.tone.tile
                  } ${isNext ? 'ring-4 ring-teal-brand/40 ring-offset-2 ring-offset-cream' : ''}`}
                  style={{ boxShadow: '0 6px 0 0 rgba(31,42,68,0.08)' }}
                >
                  <span className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white font-lexend text-base font-bold text-charcoal">
                    {idx + 1}
                  </span>
                  {(isDone || isNext) && (
                    <span
                      className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        isDone ? 'bg-mint-deep text-white' : 'bg-teal-brand text-white'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      {isDone ? 'Selesai' : 'Ayo!'}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`flex h-20 w-20 items-center justify-center rounded-3xl sm:h-24 sm:w-24 ${step.tone.icon}`}
                  >
                    <Icon className="h-10 w-10 sm:h-12 sm:w-12" />
                  </span>
                  <span className="font-lexend text-xl font-bold text-charcoal sm:text-2xl">
                    {step.kidName}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          onClick={() => setShowAbout(true)}
          className="flex w-full items-center gap-4 rounded-3xl border-2 border-cream-border bg-white p-4 text-left hover:bg-cream-soft"
        >
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-surface"
          >
            <Info className="h-7 w-7 text-teal-brand" />
          </span>
          <span className="flex-1">
            <span className="block font-lexend text-lg font-bold text-charcoal">Tentang AksaraKanta</span>
            <span className="block text-sm text-charcoal-muted">Penjelasan lengkap, alur kerja, dan bank bacaan</span>
          </span>
          <ArrowRight className="h-6 w-6 text-charcoal-muted" aria-hidden="true" />
        </button>
      </div>

      {/* ================= Halaman Tentang (semua tulisan panjang dipindah ke sini) ================= */}
      <div className={showAbout ? 'space-y-6' : 'hidden'}>
        <button
          type="button"
          onClick={() => setShowAbout(false)}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-5 text-base font-bold text-charcoal hover:bg-cream-soft"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          Kembali ke Beranda
        </button>

        <section className="rounded-2xl border border-cream-border bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-surface px-3 py-1 text-teal-brand">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Pendamping Literasi Inklusif SD Kelas 1–3
            </span>
            <span className="rounded-full bg-terracotta-surface px-3 py-1 text-terracotta-brand">
              Khusus Karakteristik Bahasa Indonesia
            </span>
          </div>

          <h2 className="mt-4 max-w-3xl text-balance font-lexend text-3xl font-bold leading-tight text-charcoal">
            Kenali Hambatan Baca-Tulis Lebih Dini, Hadirkan Ruang Belajar yang Ramah bagi Setiap Anak.
          </h2>

          <p className="mt-3 max-w-2xl text-base leading-relaxed text-charcoal-muted">
            AksaraKanta membantu guru dan orang tua melakukan skrining awal non-klinis disgrafia
            serta disleksia fonologis, sekaligus menyediakan pembaca suku kata adaptif yang nyaman
            di mata tanpa silau kontras tinggi.
          </p>

          <p className="mt-5 rounded-2xl bg-cream px-4 py-3 text-sm text-charcoal">
            <span className="font-semibold">Profil Siswa Aktif: </span>
            {activeStudent.name} — Kelas {activeStudent.grade} SD ({activeStudent.age} tahun,{' '}
            {activeStudent.schoolName})
            {activeStudent.teacherNotes && (
              <span className="mt-0.5 block text-xs text-charcoal-muted">
                Catatan awal guru: &ldquo;{activeStudent.teacherNotes}&rdquo;
              </span>
            )}
          </p>
        </section>

        <section aria-labelledby="workflow-heading">
          <h2 id="workflow-heading" className="font-lexend text-2xl font-bold text-charcoal">
            Alur Kerja 4 Langkah AksaraKanta
          </h2>
          <p className="text-sm text-charcoal-muted">
            Dari observasi tulisan dan suara hingga intervensi bacaan harian di kelas.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article key={step.view} className="rounded-xl border border-cream-border bg-white p-5">
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${step.tone.icon}`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-charcoal-muted">
                        {step.stepNumber} · {step.badge}
                      </span>
                      <h3 className="font-lexend text-lg font-bold text-charcoal">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1.5 border-t-2 border-dashed border-cream-border pt-3 text-sm text-charcoal">
                    {step.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          className={`mt-2 h-2 w-2 shrink-0 rounded-full ${step.tone.dot}`}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="passages-heading">
          <h2 id="passages-heading" className="flex items-center gap-2 font-lexend text-xl font-bold text-charcoal">
            <Library className="h-6 w-6 text-teal-brand" aria-hidden="true" />
            Bank Bacaan Terkalibrasi Kurikulum Merdeka (Kelas 1–3 SD)
          </h2>
          <p className="mt-0.5 text-sm text-charcoal-muted">
            Teks dirancang memuat distribusi huruf cermin dan pola suku kata bertingkat untuk skrining
            maupun latihan baca.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {CURRICULUM_PASSAGES.map((passage) => (
              <div key={passage.id} className="rounded-2xl border-2 border-cream-border bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold">
                  <span className="text-teal-brand">
                    Kelas {passage.grade} SD ({passage.phase})
                  </span>
                  <span className="text-charcoal-muted">
                    Target {passage.targetWpmRange[0]}–{passage.targetWpmRange[1]} KPM
                  </span>
                </div>
                <h3 className="mt-1 font-lexend text-base font-bold text-charcoal">{passage.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">{passage.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border-2 border-cream-border bg-cream-soft p-5 text-sm text-charcoal-muted">
          <p>AksaraKanta — Prototipe Hackvidia Arkavidia 11.0 (HMIF ITB)</p>
          <p>Bahasa Indonesia SD Kelas 1–3 (Fase A &amp; Fase B Kurikulum Merdeka)</p>
          <p className="mt-1">Acuan: Permendikbudristek No. 48/2023</p>
        </section>
      </div>
    </div>
  );
}
