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
  tone: { band: string; icon: string; dot: string };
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
    tone: { band: 'bg-sun-soft', icon: 'bg-sun text-charcoal', dot: 'bg-sun-deep' },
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
    tone: { band: 'bg-berry-soft', icon: 'bg-berry-deep text-white', dot: 'bg-berry' },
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
    tone: { band: 'bg-mint-soft', icon: 'bg-mint-deep text-white', dot: 'bg-mint' },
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
    tone: { band: 'bg-grape-soft', icon: 'bg-grape-deep text-white', dot: 'bg-grape' },
  },
];

export function HomeView({ activeStudent, onNavigate, completedViews = [] }: HomeViewProps) {
  const doneCount = WORKFLOW_STEPS.filter((s) => completedViews.includes(s.view)).length;
  const nextStep = WORKFLOW_STEPS.find((s) => !completedViews.includes(s.view));
  const firstName = activeStudent.name.split(' ')[0] ?? activeStudent.name;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-cream-border bg-white p-6 sm:p-8">
        <span aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-sun-soft" />

        <div className="relative flex flex-col-reverse items-start gap-6 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-surface px-3 py-1 text-teal-brand">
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

            <p className="mt-3 max-w-2xl text-base leading-relaxed text-charcoal-muted">
              AksaraKanta membantu guru dan orang tua melakukan skrining awal non-klinis disgrafia
              serta disleksia fonologis, sekaligus menyediakan pembaca suku kata adaptif yang nyaman
              di mata tanpa silau kontras tinggi.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onNavigate('handwriting')}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-teal-brand px-6 py-3 text-base font-bold text-white transition-colors hover:bg-teal-hover"
              >
                <span>Mulai Cepat Skrining Siswa</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('reader')}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-6 py-3 text-base font-bold text-charcoal transition-colors hover:bg-cream-soft"
              >
                <BookOpen className="h-5 w-5 text-mint-deep" aria-hidden="true" />
                <span>Coba Pembaca Adaptif</span>
              </button>
            </div>

            <p className="mt-5 text-sm text-charcoal-muted">
              <span className="font-semibold text-charcoal">Profil Siswa Aktif: </span>
              {activeStudent.name} — Kelas {activeStudent.grade} SD ({activeStudent.age} tahun,{' '}
              {activeStudent.schoolName})
              {activeStudent.teacherNotes && (
                <span className="mt-0.5 block text-xs">
                  Catatan awal guru: &ldquo;{activeStudent.teacherNotes}&rdquo;
                </span>
              )}
            </p>
          </div>

          <div className="relative mx-auto shrink-0 md:mx-0">
            <div className="flex h-44 w-44 items-center justify-center rounded-full bg-sun-soft sm:h-52 sm:w-52">
              <KantaMascot size={160} mood="cheer" />
            </div>
            <span className="absolute -left-3 top-3 rotate-[-8deg] rounded-2xl border-2 border-cream-border bg-white px-3 py-1 font-lexend text-sm font-bold text-charcoal">
              Halo, {firstName}!
            </span>
          </div>
        </div>
      </section>

      {/* Alur 4 Langkah + progres siswa aktif (digabung dalam satu bagian) */}
      <section aria-labelledby="workflow-heading">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="workflow-heading" className="font-lexend text-2xl font-bold text-charcoal">
              Alur Kerja 4 Langkah AksaraKanta
            </h2>
            <p className="text-sm text-charcoal-muted">
              Dari observasi tulisan dan suara hingga intervensi bacaan harian di kelas.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border-2 border-cream-border bg-white px-3 py-1.5">
            <span className="flex" role="img" aria-label={`${doneCount} dari 4 langkah selesai`}>
              {WORKFLOW_STEPS.map((s, i) => (
                <Star
                  key={s.view}
                  aria-hidden="true"
                  className={`h-5 w-5 ${i < doneCount ? 'fill-sun text-sun-deep' : 'fill-cream-soft text-cream-border'}`}
                />
              ))}
            </span>
            <span className="text-xs font-bold text-charcoal">
              {firstName}: {doneCount}/4 selesai
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = step.icon;
            const isDone = completedViews.includes(step.view);
            const isNext = nextStep?.view === step.view;
            return (
              <article
                key={step.view}
                className={`flex flex-col overflow-hidden rounded-xl border border-cream-border bg-white ${
                  isNext ? 'ring-4 ring-teal-brand/25' : ''
                }`}
              >
                <div className={`flex items-center justify-between gap-2 px-4 py-3 ${step.tone.band}`}>
                  <span
                    aria-hidden="true"
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${step.tone.icon}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isDone
                        ? 'bg-mint-deep text-white'
                        : isNext
                        ? 'bg-teal-brand text-white'
                        : 'bg-white text-charcoal-muted'
                    }`}
                  >
                    {isDone && <Check className="h-3 w-3" aria-hidden="true" />}
                    {isDone ? 'Selesai' : isNext ? 'Berikutnya' : step.stepNumber}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <span className="text-xs font-semibold text-charcoal-muted">
                    {step.stepNumber} · {step.badge}
                  </span>
                  <h3 className="mt-1 font-lexend text-base font-bold leading-snug text-charcoal">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
                    {step.description}
                  </p>

                  <ul className="mb-4 mt-3 space-y-1.5 text-xs text-charcoal">
                    {step.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${step.tone.dot}`}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onNavigate(step.view)}
                    aria-label={`Buka ${step.title}`}
                    className="mt-auto inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-surface px-3 py-2 text-sm font-bold text-teal-brand hover:bg-teal-soft"
                  >
                    <span>{isDone ? 'Lihat lagi' : 'Buka'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bank Bacaan Kurikulum Merdeka */}
      <section aria-labelledby="passages-heading">
        <h2 id="passages-heading" className="font-lexend text-lg font-bold text-charcoal">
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
