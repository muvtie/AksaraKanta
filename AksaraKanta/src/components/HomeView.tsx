import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardList,
  Mic,
  PenTool,
  Sparkles,
  Star,
} from 'lucide-react';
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
  badge: string;
  description: string;
  highlights: string[];
  icon: typeof PenTool;
  kidLabel: string;
  tone: { card: string; icon: string; dot: string; text: string };
}[] = [
  {
    stepNumber: 'Langkah 1',
    view: 'handwriting',
    title: '1. Skrining Tulisan (Disgrafia)',
    badge: 'Vision AI',
    description:
      'Unggah foto buku tulis siswa untuk memetakan pola visual-motorik tulisan tangan tanpa tekanan ujian.',
    highlights: [
      'Deteksi huruf cermin b/d dan p/q',
      'Kemiringan baris (baseline drift)',
      'Konsistensi spasi antarkata',
    ],
    icon: PenTool,
    kidLabel: 'Menulis',
    tone: { card: 'bg-sun-soft', icon: 'bg-sun text-charcoal', dot: 'bg-sun-deep', text: 'text-charcoal' },
  },
  {
    stepNumber: 'Langkah 2',
    view: 'reading',
    title: '2. Skrining Suara (Disleksia Fonologis)',
    badge: 'Audio AI',
    description:
      'Rekam bacaan nyaring Bahasa Indonesia untuk mengenali hambatan dekode fonologis secara objektif.',
    highlights: [
      'Jeda keraguan >600ms sebelum kata',
      'Pengulangan suku kata atau kata',
      'Analisis salah baca verbatim',
    ],
    icon: Mic,
    kidLabel: 'Membaca Nyaring',
    tone: { card: 'bg-berry-soft', icon: 'bg-berry-deep text-white', dot: 'bg-berry', text: 'text-berry-deep' },
  },
  {
    stepNumber: 'Langkah 3',
    view: 'reader',
    title: '3. Pembaca Adaptif (Dyslexia Reader)',
    badge: 'Fonotaktik KBBI',
    description:
      'Ubah teks pelajaran biasa menjadi ruang baca ramah mata yang menyesuaikan kebutuhan visual anak.',
    highlights: [
      'Pemenggalan suku kata berwarna otomatis KBBI',
      'Pilihan font Lexend & OpenDyslexic',
      'Bilah pemandu baris (reading ruler)',
    ],
    icon: BookOpen,
    kidLabel: 'Latihan Membaca',
    tone: { card: 'bg-mint-soft', icon: 'bg-mint-deep text-white', dot: 'bg-mint', text: 'text-mint-deep' },
  },
  {
    stepNumber: 'Langkah 4',
    view: 'dashboard',
    title: '4. Dasbor Guru & Orang Tua',
    badge: 'Permendikbudristek 48/2023',
    description:
      'Rangkum profil risiko belajar multimodal menjadi langkah akomodasi kelas yang langsung dapat diterapkan.',
    highlights: [
      'Peta risiko disgrafia & disleksia non-klinis',
      'Panduan akomodasi kelas & asesmen adaptif',
      'Catatan kolaborasi guru dan orang tua',
    ],
    icon: ClipboardList,
    kidLabel: 'Lihat Hasil',
    tone: { card: 'bg-grape-soft', icon: 'bg-grape-deep text-white', dot: 'bg-grape', text: 'text-grape-deep' },
  },
];

const PASSAGE_TONES = ['border-sun', 'border-berry', 'border-mint'];

export function HomeView({ activeStudent, onNavigate, completedViews = [] }: HomeViewProps) {
  const doneCount = WORKFLOW_STEPS.filter((s) => completedViews.includes(s.view)).length;
  const nextStep = WORKFLOW_STEPS.find((s) => !completedViews.includes(s.view));
  const firstName = activeStudent.name.split(' ')[0] ?? activeStudent.name;

  return (
    <div className="space-y-8">
      {/* Hero Ringkas, Ceria & Ramah Mata */}
      <section className="relative overflow-hidden rounded-2xl border border-cream-border bg-white p-6 sm:p-8">
        {/* dekorasi lembut */}
        <span aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sun-soft" />
        <span aria-hidden="true" className="absolute right-10 top-10 hidden h-4 w-4 rotate-12 rounded bg-berry/60 md:block" />

        <div className="relative flex flex-col-reverse items-start gap-6 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-brand">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-surface px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Pendamping Literasi Inklusif SD Kelas 1–3
              </span>
              <span className="rounded-full bg-terracotta-surface px-3 py-1 text-terracotta-brand">
                Khusus Karakteristik Bahasa Indonesia
              </span>
            </div>

            <h1 className="mt-4 max-w-3xl text-balance font-lexend text-3xl font-bold leading-tight text-charcoal sm:text-4xl">
              Kenali Hambatan Baca-Tulis Lebih Dini, Hadirkan Ruang Belajar yang Ramah bagi Setiap Anak.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              AksaraKanta membantu guru dan orang tua melakukan skrining awal non-klinis disgrafia
              serta disleksia fonologis, sekaligus menyediakan pembaca suku kata adaptif yang nyaman
              di mata tanpa silau kontras tinggi.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onNavigate('handwriting')}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-teal-brand px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-teal-hover"
              >
                <span>Mulai Cepat Skrining Siswa</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('reader')}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-cream-border bg-cream-soft px-6 py-3.5 text-base font-bold text-charcoal transition-colors hover:bg-cream-border/50"
              >
                <BookOpen className="h-5 w-5 text-terracotta-brand" aria-hidden="true" />
                <span>Coba Pembaca Adaptif</span>
              </button>
            </div>
          </div>

          <div className="relative mx-auto shrink-0 md:mx-0">
            <div className="flex h-48 w-48 items-center justify-center rounded-full bg-sun-soft sm:h-60 sm:w-60">
              <KantaMascot size={190} mood="cheer" />
            </div>
            <span className="absolute -left-4 top-4 rotate-[-8deg] rounded-2xl border-2 border-cream-border bg-white px-3 py-1.5 font-lexend text-sm font-bold text-charcoal shadow-chunky-sm">
              Halo, {firstName}!
            </span>
          </div>
        </div>

        <div className="relative mt-6 flex flex-col gap-1 rounded-2xl border-2 border-cream-border bg-cream px-4 py-3 text-sm">
          <div>
            <span className="font-semibold text-charcoal">Profil Siswa Aktif: </span>
            <span className="text-charcoal">
              {activeStudent.name} — Kelas {activeStudent.grade} SD ({activeStudent.age} tahun,{' '}
              {activeStudent.schoolName})
            </span>
          </div>
          {activeStudent.teacherNotes && (
            <p className="text-xs text-charcoal-muted">
              Catatan awal guru: &ldquo;{activeStudent.teacherNotes}&rdquo;
            </p>
          )}
        </div>
      </section>

      {/* Perjalanan Belajar Siswa Aktif (Fitur baru: pelacak progres) */}
      <section
        aria-labelledby="journey-heading"
        className="rounded-2xl border border-cream-border bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 id="journey-heading" className="font-lexend text-xl font-bold text-charcoal">
              Perjalanan Belajar {firstName}
            </h2>
            <p className="text-sm text-charcoal-muted">
              {doneCount === WORKFLOW_STEPS.length
                ? 'Semua langkah sudah selesai. Luar biasa!'
                : `${doneCount} dari ${WORKFLOW_STEPS.length} langkah selesai. Kumpulkan semua bintangnya!`}
            </p>
          </div>
          <div className="flex items-center gap-1" aria-label={`${doneCount} bintang dari 4`} role="img">
            {WORKFLOW_STEPS.map((s, i) => (
              <Star
                key={s.view}
                aria-hidden="true"
                className={`h-8 w-8 ${
                  i < doneCount ? 'fill-sun text-sun-deep' : 'fill-cream-soft text-cream-border'
                }`}
              />
            ))}
          </div>
        </div>

        <ol className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {WORKFLOW_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isDone = completedViews.includes(step.view);
            const isNext = nextStep?.view === step.view;
            return (
              <li key={step.view} className="relative">
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[calc(50%+34px)] top-8 hidden h-1 w-[calc(100%-56px)] rounded-full bg-cream-border md:block"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(step.view)}
                  className={`relative flex w-full flex-col items-center gap-2 rounded-2xl p-3 text-center transition-transform hover:-translate-y-0.5 ${
                    isNext ? 'bg-teal-surface ring-2 ring-teal-brand/40' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white shadow-chunky-sm ${step.tone.icon}`}
                  >
                    <Icon className="h-7 w-7" />
                    {isDone && (
                      <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-mint-deep text-white">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                  <span className="font-lexend text-sm font-bold text-charcoal">
                    {idx + 1}. {step.kidLabel}
                  </span>
                  <span className={`text-xs font-semibold ${isDone ? 'text-mint-deep' : isNext ? 'text-teal-brand' : 'text-charcoal-muted'}`}>
                    {isDone ? 'Selesai' : isNext ? 'Ayo mulai!' : 'Belum'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Ringkasan Alur Kerja 4 Langkah */}
      <section aria-labelledby="workflow-heading">
        <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
          <div>
            <h2 id="workflow-heading" className="font-lexend text-2xl font-bold text-charcoal">
              Alur Kerja 4 Langkah AksaraKanta
            </h2>
            <p className="text-sm text-charcoal-muted">
              Dari observasi tulisan dan suara hingga intervensi bacaan harian di kelas.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.view}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-cream-border bg-white"
              >
                <div className={`flex items-center justify-between gap-2 px-5 py-3 ${step.tone.card}`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${step.tone.text}`}>
                    {step.stepNumber}
                  </span>
                  <span className="rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-charcoal-muted">
                    {step.badge}
                  </span>
                </div>

                <div className="flex-1 p-5 pt-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${step.tone.icon}`}
                      aria-hidden="true"
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-lexend text-lg font-bold text-charcoal">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                        {step.description}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2 border-t-2 border-dashed border-cream-border pt-3 text-sm text-charcoal">
                    {step.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${step.tone.dot}`}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onNavigate(step.view)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-teal-soft bg-teal-surface px-4 py-2 text-sm font-bold text-teal-brand hover:bg-teal-soft"
                  >
                    <span>Buka {step.title}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bank Bacaan Kurikulum Merdeka */}
      <section
        aria-labelledby="passages-heading"
        className="rounded-2xl border-2 border-cream-border bg-cream-soft/60 p-5 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <KantaMascot size={56} mood="read" animated={false} />
          <div>
            <h2 id="passages-heading" className="font-lexend text-lg font-bold text-charcoal">
              Bank Bacaan Terkalibrasi Kurikulum Merdeka (Kelas 1–3 SD)
            </h2>
            <p className="mt-0.5 text-xs text-charcoal-muted">
              Teks dirancang memuat distribusi huruf cermin dan pola suku kata bertingkat untuk skrining
              maupun latihan baca.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CURRICULUM_PASSAGES.map((passage, idx) => (
            <div
              key={passage.id}
              className={`rounded-2xl border-2 border-t-8 bg-white p-4 ${PASSAGE_TONES[idx % PASSAGE_TONES.length]}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold">
                <span className="text-teal-brand">
                  Kelas {passage.grade} SD ({passage.phase})
                </span>
                <span className="text-charcoal-muted">
                  Target {passage.targetWpmRange[0]}–{passage.targetWpmRange[1]} KPM
                </span>
              </div>
              <h3 className="mt-1.5 font-lexend text-base font-bold text-charcoal">
                {passage.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
                {passage.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
