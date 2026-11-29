import { Snail, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { syllabifyWord } from '../engine/syllabifier';

interface PhoneticWordDrawerProps {
  word: string | null;
  isDifficultWord: boolean;
  onClose: () => void;
}

const SYLLABLE_PALETTE = ['#1D4ED8', '#C2410C', '#15803D'] as const;

function speakIndonesian(text: string, rate: number): void {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
    if (idVoice) {
      utterance.voice = idVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Tetap aman pada lingkungan peramban tanpa modul TTS
  }
}

export function PhoneticWordDrawer({
  word,
  isDifficultWord,
  onClose,
}: PhoneticWordDrawerProps) {
  const [activeIndex, setActiveIndex] = useState<number | 'all' | null>(null);
  const timersRef = useRef<number[]>([]);

  function clearScheduledTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    setActiveIndex(null);
    return () => {
      clearScheduledTimers();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [word]);

  if (!word) return null;

  const syllables = syllabifyWord(word);

  function handlePlaySlowSyllables() {
    clearScheduledTimers();
    syllables.forEach((syl, idx) => {
      const timerId = window.setTimeout(() => {
        setActiveIndex(idx);
        speakIndonesian(syl.toLowerCase(), 0.7);
      }, idx * 620);
      timersRef.current.push(timerId);
    });

    const resetTimer = window.setTimeout(() => {
      setActiveIndex(null);
    }, syllables.length * 620 + 450);
    timersRef.current.push(resetTimer);
  }

  function handlePlayWholeWord() {
    clearScheduledTimers();
    setActiveIndex('all');
    speakIndonesian(word!.toLowerCase(), 0.85);
    const resetTimer = window.setTimeout(() => {
      setActiveIndex(null);
    }, 900);
    timersRef.current.push(resetTimer);
  }

  return (
    <div
      role="dialog"
      aria-label={`Uraian suku kata untuk ${word}`}
      data-testid="phonetic-word-drawer"
      className="rounded-2xl border-2 border-teal-brand bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-teal-surface px-2.5 py-0.5 text-xs font-bold text-teal-brand">
              Latihan Eja Multisensori (id-ID)
            </span>
            {isDifficultWord && (
              <span className="rounded-md bg-terracotta-surface px-2.5 py-0.5 text-xs font-bold text-terracotta-brand">
                Prioritas Kata Sulit Hasil Skrining
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-charcoal-muted">
            Ketuk tombol suara untuk mendengar bunyi tiap potongan suku kata secara perlahan:
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel eja kata"
          className="rounded-lg border border-cream-border bg-cream p-1.5 text-charcoal hover:bg-cream-soft"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Blok Suku Kata Berukuran Ekstra Besar */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 rounded-xl border border-cream-border bg-cream px-4 py-6">
        {syllables.map((syl, idx) => {
          const isLit = activeIndex === 'all' || activeIndex === idx;
          const color = SYLLABLE_PALETTE[idx % SYLLABLE_PALETTE.length];
          return (
            <div key={`${syl}-${idx}`} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  clearScheduledTimers();
                  setActiveIndex(idx);
                  speakIndonesian(syl.toLowerCase(), 0.7);
                }}
                style={{ color }}
                className={`rounded-xl border-2 px-4 py-2.5 font-lexend text-3xl font-bold tracking-wider transition-all sm:text-4xl ${
                  isLit
                    ? 'scale-105 border-teal-brand bg-teal-surface ring-2 ring-teal-brand/40'
                    : 'border-cream-border bg-white hover:border-teal-brand/50'
                }`}
              >
                {syl}
              </button>
              {idx < syllables.length - 1 && (
                <span
                  className="font-lexend text-2xl font-bold text-charcoal-muted"
                  aria-hidden="true"
                >
                  &middot;
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Tombol Suara Multisensori */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={handlePlaySlowSyllables}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-hover"
        >
          <Snail className="h-4 w-4" aria-hidden="true" />
          <span>Dengar Pelan per Suku Kata (0.7x)</span>
        </button>

        <button
          type="button"
          onClick={handlePlayWholeWord}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-brand bg-teal-surface px-5 py-2.5 text-sm font-semibold text-teal-brand transition-colors hover:bg-teal-soft"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>Dengar Kata Utuh</span>
        </button>
      </div>
    </div>
  );
}
