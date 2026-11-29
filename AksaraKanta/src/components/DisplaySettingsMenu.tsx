import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TextSizeControl } from './TextSizeControl';

interface DisplaySettingsMenuProps {
  showGuide: boolean;
  onToggleGuide: () => void;
}

/** Satu tombol "Tampilan" yang mengelompokkan pengaturan ukuran teks & pemandu Kanta. */
export function DisplaySettingsMenu({ showGuide, onToggleGuide }: DisplaySettingsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointer(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setIsOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-colors ${
          isOpen
            ? 'border-charcoal bg-charcoal text-white'
            : 'border-cream-border bg-white text-charcoal hover:bg-cream-soft'
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Tampilan</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Pengaturan tampilan"
          className="absolute right-0 top-full z-50 mt-2 w-64 animate-pop-in space-y-4 rounded-3xl border-2 border-cream-border bg-white p-4 shadow-pop"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-charcoal">Ukuran teks</span>
            <TextSizeControl />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span id="guide-switch-label" className="text-sm font-semibold text-charcoal">
              Pemandu Kanta
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showGuide}
              aria-labelledby="guide-switch-label"
              onClick={onToggleGuide}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                showGuide ? 'bg-teal-hover' : 'bg-cream-border'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  showGuide ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
