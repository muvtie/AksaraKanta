import { CheckCircle2, Eye, EyeOff, Info } from 'lucide-react';
import { useState } from 'react';
import type { HandwritingAnomalyType, HandwritingFinding } from '../types';

interface HandwritingOverlayCanvasProps {
  imageDataUrl: string;
  findings: HandwritingFinding[];
  activeFindingId: string | null;
  onSelectFinding: (findingId: string | null) => void;
  extractedText: string;
  expectedText?: string;
}

const ANOMALY_STYLES: Record<
  HandwritingAnomalyType,
  { stroke: string; fill: string; badgeBg: string; typeLabel: string }
> = {
  letter_reversal: {
    stroke: '#C2410C',
    fill: 'rgba(194, 65, 12, 0.16)',
    badgeBg: 'bg-terracotta-brand text-white',
    typeLabel: 'Pembalikan Huruf',
  },
  baseline_drift: {
    stroke: '#B45309',
    fill: 'rgba(180, 83, 9, 0.11)',
    badgeBg: 'bg-amber-700 text-white',
    typeLabel: 'Kemiringan Baris',
  },
  spacing_anomaly: {
    stroke: '#0F766E',
    fill: 'rgba(15, 118, 110, 0.15)',
    badgeBg: 'bg-teal-brand text-white',
    typeLabel: 'Anomali Spasi',
  },
  letter_omission: {
    stroke: '#0369A1',
    fill: 'rgba(3, 105, 161, 0.15)',
    badgeBg: 'bg-sky-700 text-white',
    typeLabel: 'Huruf Terlewat',
  },
  inconsistent_size: {
    stroke: '#4338CA',
    fill: 'rgba(67, 56, 202, 0.14)',
    badgeBg: 'bg-slate-700 text-white',
    typeLabel: 'Ukuran Huruf',
  },
};

export function getAnomalyStyle(type: HandwritingAnomalyType) {
  return ANOMALY_STYLES[type];
}

export function HandwritingOverlayCanvas({
  imageDataUrl,
  findings,
  activeFindingId,
  onSelectFinding,
  extractedText,
  expectedText,
}: HandwritingOverlayCanvasProps) {
  const [showOverlay, setShowOverlay] = useState(true);

  const activeFinding =
    findings.find((item) => item.id === activeFindingId) ?? findings[0] ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-charcoal-muted">
          Klik atau arahkan kursor pada kotak penanda untuk melihat rincian anomali
        </span>
        {findings.length > 0 && (
          <button
            type="button"
            onClick={() => setShowOverlay((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cream-border bg-cream-soft px-3 py-1 text-xs font-semibold text-charcoal hover:bg-cream-border/50"
          >
            {showOverlay ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
                <span>Sembunyikan Kotak ({findings.length})</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
                <span>Tampilkan Kotak ({findings.length})</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Kanvas Lembar Buku Tulis + SVG Bounding Box Overlay */}
      <div className="relative overflow-hidden rounded-xl border border-cream-border bg-cream-soft">
        <img
          src={imageDataUrl}
          alt="Lembar tulisan tangan siswa yang dianalisis"
          className="block h-auto w-full select-none"
        />

        {showOverlay && findings.length > 0 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            aria-label="Overlay kotak temuan tulisan tangan"
            className="absolute inset-0 h-full w-full"
          >
            {findings.map((finding, idx) => {
              const [ymin, xmin, ymax, xmax] = finding.box2d;
              const width = Math.max(20, xmax - xmin);
              const height = Math.max(20, ymax - ymin);
              const isSelected = activeFinding?.id === finding.id;
              const style = ANOMALY_STYLES[finding.type];
              const isDriftGuide = finding.type === 'baseline_drift' && width > 400;

              return (
                <g
                  key={finding.id}
                  data-testid={`bbox-${finding.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${idx + 1}. ${finding.label}`}
                  onClick={() => onSelectFinding(finding.id)}
                  onMouseEnter={() => onSelectFinding(finding.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFinding(finding.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {isSelected && (
                    <rect
                      x={Math.max(0, xmin - 6)}
                      y={Math.max(0, ymin - 6)}
                      width={Math.min(1000 - xmin + 6, width + 12)}
                      height={Math.min(1000 - ymin + 6, height + 12)}
                      rx={10}
                      fill="none"
                      stroke={style.stroke}
                      strokeWidth={4}
                      className="animate-pulse"
                    />
                  )}
                  <rect
                    x={xmin}
                    y={ymin}
                    width={width}
                    height={height}
                    rx={8}
                    fill={isSelected ? style.fill : 'rgba(255, 255, 255, 0.04)'}
                    stroke={style.stroke}
                    strokeWidth={isSelected ? 3.5 : 2.2}
                    strokeDasharray={isDriftGuide ? '12 8' : undefined}
                    className={isSelected ? 'animate-pulse' : 'transition-opacity'}
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Kartu Rincian Temuan Aktif */}
      {activeFinding ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-terracotta-brand/30 bg-terracotta-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  ANOMALY_STYLES[activeFinding.type].badgeBg
                }`}
              >
                {ANOMALY_STYLES[activeFinding.type].typeLabel}
              </span>
              <span className="font-lexend text-sm font-bold text-charcoal">
                {activeFinding.label}
              </span>
            </div>
            <span className="text-xs font-medium text-charcoal-muted">
              Keyakinan Deteksi: {Math.round(activeFinding.confidence * 100)}%
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
            {activeFinding.detail}
          </p>
        </div>
      ) : (
        <div className={`flex items-center gap-2.5 rounded-xl border border-teal-brand/30 bg-teal-surface p-4 text-sm text-charcoal ${extractedText.trim() ? '' : 'hidden'}`}>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-brand" aria-hidden="true" />
          <span>
            Tidak ditemukan anomali pembalikan huruf, kemiringan baris, atau spasi yang
            bermakna pada sampel ini.
          </span>
        </div>
      )}

      {/* Perbandingan Kalimat Target vs Transkripsi Tertulis */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-cream-border bg-cream p-3.5 text-xs sm:grid-cols-2">
        <div>
          <span className="font-semibold text-charcoal-muted">Kata yang Dimaksud (tebakan AI):</span>
          <p className="mt-0.5 font-lexend text-sm font-medium text-charcoal">
            {expectedText || '—'}
          </p>
        </div>
        <div>
          <span className="inline-flex items-center gap-1 font-semibold text-charcoal-muted">
            <Info className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
            Terbaca pada Buku Tulis:
          </span>
          <p className="mt-0.5 font-lexend text-sm font-semibold text-terracotta-brand">
            {extractedText || 'Belum terbaca oleh AI. Lihat penjelasan di Daftar Temuan.'}
          </p>
        </div>
      </div>
    </div>
  );
}
