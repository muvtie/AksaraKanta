import { ArrowLeft, ArrowRight, Info, Square, Volume2, X } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { speakIndonesianText, stopSpeaking } from '../../utils/speak';
import { KantaMascot, type KantaMood } from '../KantaMascot';

export type PageTone = 'sun' | 'berry' | 'mint' | 'grape';

export const TONE_STYLES: Record<
  PageTone,
  { hero: string; icon: string; tabActive: string; tabNum: string; text: string }
> = {
  sun: {
    hero: 'bg-sun-soft border-sun',
    icon: 'bg-sun text-charcoal',
    tabActive: 'bg-sun text-charcoal border-sun-deep',
    tabNum: 'bg-sun-soft text-charcoal',
    text: 'text-charcoal',
  },
  berry: {
    hero: 'bg-berry-soft border-berry/40',
    icon: 'bg-berry-deep text-white',
    tabActive: 'bg-berry-deep text-white border-berry-deep',
    tabNum: 'bg-berry-soft text-berry-deep',
    text: 'text-berry-deep',
  },
  mint: {
    hero: 'bg-mint-soft border-mint/40',
    icon: 'bg-mint-deep text-white',
    tabActive: 'bg-mint-deep text-white border-mint-deep',
    tabNum: 'bg-mint-soft text-mint-deep',
    text: 'text-mint-deep',
  },
  grape: {
    hero: 'bg-grape-soft border-grape/40',
    icon: 'bg-grape-deep text-white',
    tabActive: 'bg-grape-deep text-white border-grape-deep',
    tabNum: 'bg-grape-soft text-grape-deep',
    text: 'text-grape-deep',
  },
};

export interface StepTab {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

interface PageShellProps {
  tone: PageTone;
  icon: ComponentType<{ className?: string }>;
  eyebrow: string;
  title: string;
  kidLine: ReactNode;
  mood?: KantaMood;
  badge?: ReactNode;
  actions?: ReactNode;
  /** Penjelasan lengkap (dipindahkan dari halaman agar layar tetap ringkas). */
  infoTitle: string;
  info: ReactNode;
  /** Teks yang dibacakan oleh tombol "Dengarkan". */
  speakText: string;
  tabs?: StepTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  className?: string;
  children: ReactNode;
}

/**
 * Kerangka halaman ramah anak: satu pita judul besar, tombol Penjelasan & Dengarkan,
 * lalu langkah-langkah kecil (tab) supaya layar hanya menampilkan satu hal pada satu waktu.
 */
export function PageShell({
  tone,
  icon: Icon,
  eyebrow,
  title,
  kidLine,
  mood = 'happy',
  badge,
  actions,
  infoTitle,
  info,
  speakText,
  tabs,
  activeTab,
  onTabChange,
  className = '',
  children,
}: PageShellProps) {
  const style = TONE_STYLES[tone];
  const [infoOpen, setInfoOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  function handleSpeak() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speakIndonesianText(speakText);
    setSpeaking(ok);
    if (ok) window.setTimeout(() => setSpeaking(false), 10000);
  }

  return (
    <div className={`space-y-5 ${className}`}>
      {/* Pita judul besar */}
      <section
        className={`no-print relative overflow-hidden rounded-3xl border-2 px-4 py-4 sm:px-8 sm:py-6 ${style.hero}`}
      >
        <span aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/40" />
        <div className="relative flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="relative shrink-0">
              <KantaMascot size={88} mood={mood} className="h-16 w-16 sm:h-[88px] sm:w-[88px]" />
              <span
                aria-hidden="true"
                className={`absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white ${style.icon}`}
              >
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <div className="min-w-0">
              <span className={`text-xs font-bold uppercase tracking-wider ${style.text}`}>
                {eyebrow}
              </span>
              <h1 className="font-lexend text-xl font-bold leading-tight text-charcoal sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-charcoal sm:text-lg">{kidLine}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {badge && <span className="hidden sm:contents">{badge}</span>}
            <button
              type="button"
              onClick={handleSpeak}
              aria-label={speaking ? 'Berhenti membacakan' : 'Dengarkan petunjuk halaman'}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-white bg-white/80 text-teal-brand hover:bg-white"
            >
              {speaking ? (
                <Square className="h-5 w-5 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-white bg-white/80 px-4 text-sm font-bold text-charcoal hover:bg-white"
            >
              <Info className="h-5 w-5 text-teal-brand" aria-hidden="true" />
              <span>Penjelasan</span>
            </button>
            {actions}
          </div>
        </div>
      </section>

      {/* Langkah-langkah kecil */}
      {tabs && tabs.length > 0 && (
        <div
          role="tablist"
          aria-label={`Langkah di ${title}`}
          className="no-print grid gap-2"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map((tab, idx) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange?.(tab.id)}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-center text-xs font-bold transition-all sm:flex-row sm:gap-2.5 sm:text-base ${
                  isActive
                    ? `${style.tabActive} shadow-chunky-sm`
                    : 'border-cream-border bg-white text-charcoal hover:-translate-y-0.5'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    isActive ? 'bg-white/30' : style.tabNum
                  }`}
                >
                  <TabIcon className="h-4 w-4" />
                </span>
                <span>
                  <span className="sr-only">Langkah {idx + 1}: </span>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {children}

      {/* Panel Penjelasan (tulisan panjang dipindahkan ke sini) */}
      {infoOpen && (
        <div className="no-print fixed inset-0 z-[70] !m-0 flex justify-end">
          <button
            type="button"
            aria-label="Tutup penjelasan"
            onClick={() => setInfoOpen(false)}
            className="absolute inset-0 bg-charcoal/40"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={infoTitle}
            className="relative flex h-full w-[min(94vw,520px)] animate-pop-in flex-col bg-cream shadow-pop"
          >
            <div className={`flex items-center justify-between gap-3 border-b-2 px-5 py-4 ${style.hero}`}>
              <div className="flex items-center gap-3">
                <KantaMascot size={48} mood="think" animated={false} />
                <p className="font-lexend text-lg font-bold text-charcoal">{infoTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                aria-label="Tutup penjelasan"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-charcoal hover:bg-cream-soft"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-charcoal">
              {info}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Kotak panel satu langkah. Panel non-aktif hanya disembunyikan (tetap ada untuk cetak & aksesibilitas). */
export function StepPanel({
  active,
  printable = false,
  children,
  className = '',
}: {
  active: boolean;
  printable?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const hiddenClass = printable ? 'hidden print:block' : 'hidden';
  return <div className={`${active ? '' : hiddenClass} ${className}`}>{children}</div>;
}

/** Tombol besar "Lanjut" / "Kembali" di bawah panel. */
export function StepNav({
  backLabel,
  onBack,
  nextLabel,
  onNext,
}: {
  backLabel?: string;
  onBack?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
      {onBack && backLabel ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-cream-border bg-white px-5 text-base font-bold text-charcoal hover:bg-cream-soft"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          {backLabel}
        </button>
      ) : (
        <span />
      )}
      {onNext && nextLabel && (
        <button
          type="button"
          onClick={onNext}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-teal-brand px-6 text-base font-bold text-white hover:bg-teal-hover"
        >
          {nextLabel}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Paragraf + daftar tips untuk panel Penjelasan. */
export function InfoBlock({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-cream-border bg-white p-4">
      <p className="mb-1.5 font-lexend text-base font-bold text-charcoal">{heading}</p>
      <div className="space-y-2 text-sm text-charcoal-muted">{children}</div>
    </div>
  );
}
