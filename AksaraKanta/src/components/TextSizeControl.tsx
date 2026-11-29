import { useEffect, useState } from 'react';
import { readLocalJson, writeLocalJson } from '../utils/speak';

const TEXT_SCALE_KEY = 'aksarakanta_text_scale_v1';
const SCALES = [0.9, 1, 1.12, 1.25] as const;

/** Terapkan ukuran teks yang tersimpan saat aplikasi pertama dibuka. */
export function applyStoredTextScale(): void {
  if (typeof document === 'undefined') return;
  const saved = readLocalJson<number>(TEXT_SCALE_KEY, 1);
  const idx = saved >= 0 && saved < SCALES.length ? saved : 1;
  document.documentElement.style.setProperty('--app-font-scale', String(SCALES[idx]));
}

/** Pengatur ukuran teks seluruh aplikasi (A- / A+), tersimpan di perangkat. */
export function TextSizeControl() {
  const [scaleIndex, setScaleIndex] = useState<number>(() => {
    const saved = readLocalJson<number>(TEXT_SCALE_KEY, 1);
    return saved >= 0 && saved < SCALES.length ? saved : 1;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty('--app-font-scale', String(SCALES[scaleIndex]));
    writeLocalJson(TEXT_SCALE_KEY, scaleIndex);
  }, [scaleIndex]);

  return (
    <div
      role="group"
      aria-label="Ukuran teks aplikasi"
      className="flex items-center rounded-full border-2 border-cream-border bg-white p-0.5"
    >
      <button
        type="button"
        onClick={() => setScaleIndex((i) => Math.max(0, i - 1))}
        disabled={scaleIndex === 0}
        aria-label="Perkecil teks aplikasi"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full font-lexend text-xs font-bold text-charcoal hover:bg-cream-soft disabled:opacity-40"
      >
        A-
      </button>
      <span aria-hidden="true" className="h-5 w-px bg-cream-border" />
      <button
        type="button"
        onClick={() => setScaleIndex((i) => Math.min(SCALES.length - 1, i + 1))}
        disabled={scaleIndex === SCALES.length - 1}
        aria-label="Perbesar teks aplikasi"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full font-lexend text-base font-bold text-charcoal hover:bg-cream-soft disabled:opacity-40"
      >
        A+
      </button>
    </div>
  );
}
