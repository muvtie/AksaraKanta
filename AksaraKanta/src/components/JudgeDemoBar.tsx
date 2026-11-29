import {
  BookOpen,
  Check,
  ClipboardList,
  Mic,
  PenTool,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState } from 'react';

export type JudgeDemoStep = 1 | 2 | 3 | 4;

interface JudgeDemoBarProps {
  onSelectDemoStep: (step: JudgeDemoStep) => void;
  onResetDemoData: () => void;
}

const DEMO_STEPS: Array<{
  step: JudgeDemoStep;
  title: string;
  subtitle: string;
  icon: typeof PenTool;
}> = [
  {
    step: 1,
    title: 'Langkah 1: Scan Sampel Tulisan Budi',
    subtitle: 'Deteksi huruf cermin "idu perqi ke dasap" & baseline drift',
    icon: PenTool,
  },
  {
    step: 2,
    title: 'Langkah 2: Uji Simulasi Bacaan Terbata Budi',
    subtitle: 'Heatmap transposisi "kelapa → kepala" & jeda >600ms',
    icon: Mic,
  },
  {
    step: 3,
    title: 'Langkah 3: Transformasi Teks Pelajaran Budi',
    subtitle: 'Perbandingan Before vs After suku kata KBBI & eja 0.7x',
    icon: BookOpen,
  },
  {
    step: 4,
    title: 'Langkah 4: Profil & Akomodasi Kelas Budi',
    subtitle: 'Dasbor Guru Permendikbudristek 48/2023 & Cetak PDF',
    icon: ClipboardList,
  },
];

const STEP_TONES = [
  'bg-sun text-charcoal',
  'bg-berry-deep text-white',
  'bg-mint-deep text-white',
  'bg-grape-deep text-white',
];

export function JudgeDemoBar({
  onSelectDemoStep,
  onResetDemoData,
}: JudgeDemoBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [resetConfirmed, setResetConfirmed] = useState(false);

  function handleStepClick(step: JudgeDemoStep) {
    onSelectDemoStep(step);
    setIsOpen(false);
  }

  function handleResetClick() {
    onResetDemoData();
    setResetConfirmed(true);
    window.setTimeout(() => setResetConfirmed(false), 1800);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-colors ${
          isOpen
            ? 'border-terracotta-brand bg-terracotta-brand text-white'
            : 'border-terracotta-brand/40 bg-terracotta-surface text-terracotta-brand hover:bg-terracotta-soft'
        }`}
      >
        <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Mode Demo Juri</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Panel Mode Demo Juri — Narasi Budi Kelas 2 SD"
          data-testid="judge-demo-panel"
          className="absolute right-0 top-full z-50 mt-2 w-[min(92vw,390px)] animate-pop-in rounded-3xl border-2 border-terracotta-brand/40 bg-white p-4 shadow-pop"
        >
          <div className="flex items-start justify-between gap-2 border-b border-cream-border pb-2.5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-brand">
                Walkthrough Panggung 5 Menit
              </span>
              <h2 className="font-lexend text-sm font-bold text-charcoal">
                Alur Narasi: Budi Santoso (Kelas 2 SD)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup panel Mode Demo Juri"
              className="rounded-lg border border-cream-border bg-cream p-1 text-charcoal hover:bg-cream-soft"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {DEMO_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => handleStepClick(item.step)}
                  className="flex w-full items-start gap-3 rounded-2xl border-2 border-cream-border bg-cream/70 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-teal-brand hover:bg-teal-surface/60"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${STEP_TONES[item.step - 1]}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-lexend text-xs font-bold text-charcoal">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-charcoal-muted">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-cream-border pt-3">
            <span className="text-[11px] text-charcoal-muted">
              Ulang dari kondisi bersih:
            </span>
            <button
              type="button"
              onClick={handleResetClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cream-border bg-cream-soft px-3 py-1.5 text-xs font-bold text-charcoal hover:bg-cream-border/60"
            >
              {resetConfirmed ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
                  <span className="text-teal-brand">Data Demo Direset!</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-3.5 w-3.5 text-terracotta-brand" aria-hidden="true" />
                  <span>Reset Data Demo</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
