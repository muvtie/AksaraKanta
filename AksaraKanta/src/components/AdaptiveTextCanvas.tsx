import { useRef, useState, type MouseEvent, type ReactNode, type TouchEvent } from 'react';
import { syllabifyText } from '../engine/syllabifier';
import type { ReaderPaperTheme, ReaderSettings } from '../types';

export type ComparisonViewMode = 'after' | 'before' | 'split';

interface AdaptiveTextCanvasProps {
  text: string;
  settings: ReaderSettings;
  comparisonMode: ComparisonViewMode;
  difficultWordsSet: Set<string>;
  activeWord: string | null;
  mirrorTargetChars: Set<string>;
  onSelectWord: (word: string) => void;
}

/** Palet kontras lembut 3 warna suku kata ramah mata disleksia */
export const SYLLABLE_COLORS = ['#1D4ED8', '#C2410C', '#15803D'] as const;

export const PAPER_THEME_STYLES: Record<
  ReaderPaperTheme,
  { label: string; bgHex: string; borderClass: string }
> = {
  cream: {
    label: 'Krem Hangat',
    bgHex: '#FDFBF7',
    borderClass: 'border-[#E5DEC9]',
  },
  pastel_yellow: {
    label: 'Kuning Pastel',
    bgHex: '#FDF8E1',
    borderClass: 'border-[#E6DCAB]',
  },
  soft_mint: {
    label: 'Hijau Mint Lembut',
    bgHex: '#EDFDF4',
    borderClass: 'border-[#BCEAD0]',
  },
  standard_white: {
    label: 'Putih Standar',
    bgHex: '#FFFFFF',
    borderClass: 'border-slate-200',
  },
};

function renderSyllableWithMirrorAnchors(
  syllable: string,
  enableMirrorAnchor: boolean,
  mirrorChars: Set<string>
): ReactNode {
  if (!enableMirrorAnchor) return syllable;

  return [...syllable].map((ch, idx) => {
    const lower = ch.toLowerCase();
    if (!mirrorChars.has(lower)) {
      return <span key={idx}>{ch}</span>;
    }

    const isLeftStem = lower === 'b' || lower === 'p';
    return (
      <span
        key={idx}
        data-mirror-anchor={lower}
        className={`inline-block rounded-sm px-[1.5px] font-bold ${
          isLeftStem
            ? 'bg-teal-soft/75 border-b-2 border-teal-brand'
            : 'bg-amber-200/70 border-b-2 border-terracotta-brand'
        }`}
      >
        {ch}
      </span>
    );
  });
}

export function AdaptiveTextCanvas({
  text,
  settings,
  comparisonMode,
  difficultWordsSet,
  activeWord,
  mirrorTargetChars,
  onSelectWord,
}: AdaptiveTextCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rulerY, setRulerY] = useState<number>(72);

  const tokens = syllabifyText(text);
  const paper = PAPER_THEME_STYLES[settings.paperTheme];

  const fontClass =
    settings.fontFamily === 'opendyslexic'
      ? 'font-dyslexic'
      : settings.fontFamily === 'lexend'
      ? 'font-lexend'
      : 'font-serif';

  function updateRulerPosition(clientY: number) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clamped = Math.max(
      settings.rulerHeightPx / 2,
      Math.min(rect.height - settings.rulerHeightPx / 2, clientY - rect.top)
    );
    setRulerY(clamped);
  }

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (!settings.readingRulerEnabled) return;
    updateRulerPosition(e.clientY);
  }

  function handleTouchMove(e: TouchEvent<HTMLDivElement>) {
    if (!settings.readingRulerEnabled || !e.touches[0]) return;
    updateRulerPosition(e.touches[0].clientY);
  }

  const showBefore = comparisonMode === 'before' || comparisonMode === 'split';
  const showAfter = comparisonMode === 'after' || comparisonMode === 'split';

  return (
    <div
      className={`grid grid-cols-1 gap-5 ${
        comparisonMode === 'split' ? 'lg:grid-cols-2' : ''
      }`}
    >
      {/* Panel Mode Buku Biasa (Before — Visual Crowding Kontras) */}
      {showBefore && (
        <article
          data-testid="before-standard-pane"
          className="rounded-2xl border border-slate-300 bg-white p-6"
        >
          <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              Mode Buku Biasa (Before)
            </span>
            <span className="text-[11px] text-slate-600">
              Putih silau &bull; Rapat &bull; Rata kanan-kiri
            </span>
          </div>
          <p
            style={{
              fontFamily: "Georgia, 'Times New Roman', Arial, serif",
              fontSize: '15px',
              lineHeight: 1.38,
              letterSpacing: '0em',
              textAlign: 'justify',
              color: '#000000',
            }}
          >
            {text}
          </p>
        </article>
      )}

      {/* Panel Mode AksaraKanta Adaptif (After — Deterministic DOM Engine) */}
      {showAfter && (
        <article
          ref={containerRef}
          data-testid="after-adaptive-pane"
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          style={{ backgroundColor: paper.bgHex }}
          className={`relative overflow-hidden rounded-2xl border-2 p-6 transition-colors sm:p-8 ${paper.borderClass}`}
        >
          <div className="relative z-20 mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/10 pb-2.5">
            <span className="rounded-md bg-teal-brand px-2.5 py-0.5 text-xs font-bold text-white">
              Mode AksaraKanta Adaptif (After)
            </span>
            <span className="text-xs font-medium text-charcoal-muted">
              Klik kata mana saja untuk mendengar ejaan per suku kata
            </span>
          </div>

          {/* Interactive Reading Ruler Overlay */}
          {settings.readingRulerEnabled && (
            <div
              data-testid="interactive-reading-ruler"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
            >
              <div
                style={{
                  height: `${Math.max(0, rulerY - settings.rulerHeightPx / 2)}px`,
                }}
                className="w-full bg-charcoal/[0.06]"
              />
              <div
                style={{ height: `${settings.rulerHeightPx}px` }}
                className="w-full border-y-2 border-teal-brand/60 bg-amber-200/20"
              />
              <div className="h-full w-full bg-charcoal/[0.06]" />
            </div>
          )}

          {/* Teks Suku Kata Berwarna & Penanda Kata Sulit */}
          <div
            className={`relative z-20 text-left text-charcoal ${fontClass}`}
            style={{
              fontSize: `${settings.fontSizePx}px`,
              lineHeight: settings.lineHeight,
              letterSpacing: `${settings.letterSpacingEm}em`,
              wordSpacing: `${settings.wordSpacingEm}em`,
            }}
          >
            {tokens.map((token, idx) => {
              if (token.type !== 'word') {
                return (
                  <span key={idx} className="whitespace-pre-wrap">
                    {token.raw}
                  </span>
                );
              }

              const lowerWord = token.raw.toLowerCase();
              const isDifficult = difficultWordsSet.has(lowerWord);
              const isSelected = activeWord?.toLowerCase() === lowerWord;

              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={token.raw}
                  data-difficult={isDifficult ? 'true' : undefined}
                  onClick={() => onSelectWord(token.raw)}
                  style={{
                    fontSize: 'inherit',
                    lineHeight: 'inherit',
                    letterSpacing: 'inherit',
                  }}
                  className={`inline rounded-md px-0.5 font-medium transition-colors hover:bg-teal-brand/10 focus:outline-none focus:ring-2 focus:ring-teal-brand ${
                    isDifficult
                      ? 'underline decoration-terracotta-brand decoration-2 underline-offset-8'
                      : ''
                  } ${isSelected ? 'bg-teal-soft/80 ring-2 ring-teal-brand' : ''}`}
                >
                  {token.syllables.map((syl, sIdx) => {
                    const sylColor = settings.syllableColoring
                      ? SYLLABLE_COLORS[sIdx % SYLLABLE_COLORS.length]
                      : '#1E293B';
                    return (
                      <span
                        key={`${idx}-${sIdx}`}
                        data-syllable="true"
                        style={{ color: sylColor }}
                      >
                        {renderSyllableWithMirrorAnchors(
                          syl,
                          settings.mirrorLetterHighlight,
                          mirrorTargetChars
                        )}
                      </span>
                    );
                  })}
                </button>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
}
