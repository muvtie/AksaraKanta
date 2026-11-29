import { ShieldCheck } from 'lucide-react';
import { ETHICAL_DISCLAIMER_TEXT } from '../data/initialData';

export function EthicalFooter() {
  return (
    <footer className="mt-auto pb-28 sm:pb-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          role="note"
          aria-label="Catatan etis penggunaan instrumen"
          className="flex items-start gap-2.5 rounded-2xl border-2 border-terracotta-brand/20 bg-terracotta-surface px-4 py-3 sm:items-center"
        >
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-terracotta-brand sm:mt-0"
            aria-hidden="true"
          />
          <p className="text-xs font-medium text-charcoal sm:text-sm">{ETHICAL_DISCLAIMER_TEXT}</p>
        </div>
      </div>
    </footer>
  );
}
