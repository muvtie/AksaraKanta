import { PartyPopper, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { KantaMascot } from './KantaMascot';

export interface CelebrationMessage {
  title: string;
  body: string;
  nonce: number;
}

interface CelebrationToastProps {
  message: CelebrationMessage | null;
  onDismiss: () => void;
}

const CONFETTI_COLORS = ['#FDBA4D', '#2563EB', '#34A372', '#E0537A', '#7C5CDB', '#6B8CE8'];

/** Notifikasi apresiasi + konfeti setiap kali satu langkah skrining selesai disimpan. */
export function CelebrationToast({ message, onDismiss }: CelebrationToastProps) {
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(id);
  }, [message, onDismiss]);

  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 7) * 0.12,
        size: 8 + (i % 4) * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      })),
    [message?.nonce]
  );

  if (!message) return null;

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-[60]" aria-live="polite">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {pieces.map((p, i) => (
          <span
            key={`${message.nonce}-${i}`}
            className="absolute top-0 animate-confetti"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 1.6,
              backgroundColor: p.color,
              borderRadius: p.round ? '999px' : '3px',
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <div
        role="status"
        className="pointer-events-auto absolute bottom-5 left-1/2 flex w-[min(94vw,460px)] -translate-x-1/2 animate-pop-in items-center gap-3 rounded-3xl border-2 border-sun bg-white p-3 pr-4 shadow-pop"
      >
        <KantaMascot size={64} mood="cheer" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-lexend text-base font-bold text-charcoal">
            <PartyPopper className="h-5 w-5 text-terracotta-brand" aria-hidden="true" />
            {message.title}
          </p>
          <p className="text-sm text-charcoal-muted">{message.body}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pesan"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream-soft text-charcoal hover:bg-cream-border"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
