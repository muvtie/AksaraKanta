import { ShieldCheck } from 'lucide-react';
import { ETHICAL_DISCLAIMER_TEXT } from '../data/initialData';
import { KantaMascot } from './KantaMascot';

export function EthicalFooter() {
  return (
    <footer className="mt-auto border-t-2 border-cream-border bg-cream-soft/80">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div
          role="note"
          aria-label="Catatan etis penggunaan instrumen"
          className="flex flex-col gap-3 rounded-2xl border-2 border-terracotta-brand/25 bg-terracotta-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white"
            >
              <ShieldCheck className="h-5 w-5 text-terracotta-brand" />
            </span>
            <p className="text-sm font-medium text-charcoal">
              {ETHICAL_DISCLAIMER_TEXT}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-terracotta-brand">
            Acuan: Permendikbudristek No. 48/2023
          </span>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-2 text-xs text-charcoal-muted sm:flex-row sm:items-center">
          <span className="flex items-center gap-2">
            <KantaMascot size={32} animated={false} />
            <span>AksaraKanta — Prototipe Hackvidia Arkavidia 11.0 (HMIF ITB)</span>
          </span>
          <span>Bahasa Indonesia SD Kelas 1–3 (Fase A &amp; Fase B Kurikulum Merdeka)</span>
        </div>
      </div>
    </footer>
  );
}
