import { ChevronDown, Lightbulb, Square, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppView, StudentProfile } from '../types';
import { readLocalJson, speakIndonesianText, stopSpeaking, writeLocalJson } from '../utils/speak';
import { KantaMascot, type KantaMood } from './KantaMascot';

interface KantaGuideProps {
  view: AppView;
  student: StudentProfile;
  onHide?: () => void;
}

const GUIDE_TIPS_OPEN_KEY = 'aksarakanta_guide_tips_open_v2';

function buildGuide(view: AppView, name: string): { mood: KantaMood; title: string; tips: string[] } {
  const firstName = name.split(' ')[0] ?? name;
  switch (view) {
    case 'handwriting':
      return {
        mood: 'think',
        title: `Ayo lihat tulisan ${firstName}!`,
        tips: [
          'Pilih contoh buku tulis, atau foto tulisan anak dengan kamera.',
          'Kotak berwarna menandai huruf terbalik, baris miring, atau spasi yang belum rapi.',
          'Tekan tombol biru untuk menyimpan dan lanjut membaca.',
        ],
      };
    case 'reading':
      return {
        mood: 'read',
        title: `Saatnya ${firstName} membaca nyaring!`,
        tips: [
          'Pakai Mode Layar Anak supaya teks tampil besar dan tenang.',
          'Tekan rekam, baca sampai selesai, lalu tekan lagi untuk berhenti.',
          'Kata berwarna merah adalah kata yang perlu dilatih bersama.',
        ],
      };
    case 'reader':
      return {
        mood: 'happy',
        title: 'Ruang baca yang nyaman untuk mata!',
        tips: [
          'Suku kata diberi warna berbeda supaya mudah dieja.',
          'Ketuk kata mana saja untuk mendengar cara membacanya pelan-pelan.',
          'Atur huruf, jarak, dan warna kertas sampai paling enak dibaca.',
        ],
      };
    case 'dashboard':
      return {
        mood: 'cheer',
        title: 'Ringkasan untuk guru dan orang tua',
        tips: [
          'Pilih siswa untuk melihat profil dan rencana akomodasinya.',
          'Centang akomodasi yang sudah dilakukan di kelas atau di rumah.',
          'Cetak laporan untuk dibicarakan bersama psikolog atau dokter tumbuh kembang.',
        ],
      };
    default:
      return {
        mood: 'cheer',
        title: `Halo! Aku Kanta, teman belajar ${firstName}.`,
        tips: [
          'Ada 4 langkah: menulis, membaca nyaring, latihan membaca, lalu melihat hasil.',
          'Tidak ada jawaban salah. Semua anak belajar dengan caranya sendiri.',
        ],
      };
  }
}

/**
 * Pemandu ringkas dari maskot Kanta: satu baris judul, tips bisa dibuka,
 * dan petunjuk bisa dibacakan (TTS id-ID).
 */
export function KantaGuide({ view, student, onHide }: KantaGuideProps) {
  const guide = buildGuide(view, student.name);
  const [tipsOpen, setTipsOpen] = useState<boolean>(() =>
    readLocalJson<boolean>(GUIDE_TIPS_OPEN_KEY, false)
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIsSpeaking(false);
    stopSpeaking();
  }, [view]);

  function toggleTips() {
    setTipsOpen((prev) => {
      writeLocalJson(GUIDE_TIPS_OPEN_KEY, !prev);
      return !prev;
    });
  }

  function handleSpeak() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakIndonesianText(`${guide.title} ${guide.tips.join(' ')}`);
    setIsSpeaking(ok);
    if (ok) window.setTimeout(() => setIsSpeaking(false), 12000);
  }

  return (
    <aside
      aria-label="Pemandu Kanta"
      data-testid="kanta-guide"
      className="no-print mb-5 flex items-start gap-3"
    >
      <KantaMascot size={52} mood={guide.mood} className="shrink-0" />

      <div className="min-w-0 flex-1 rounded-2xl border-2 border-cream-border bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p className="min-w-0 flex-1 font-lexend text-base font-bold text-charcoal">
            {guide.title}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTips}
              aria-expanded={tipsOpen}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-bold text-charcoal hover:bg-cream-soft"
            >
              <Lightbulb className="h-4 w-4 text-sun-deep" aria-hidden="true" />
              <span>Tips</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${tipsOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleSpeak}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-teal-surface px-3 text-xs font-bold text-teal-brand hover:bg-teal-soft"
            >
              {isSpeaking ? (
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSpeaking ? 'Berhenti' : 'Dengarkan Petunjuk'}</span>
            </button>
            {onHide && (
              <button
                type="button"
                onClick={onHide}
                aria-label="Sembunyikan pemandu Kanta"
                title="Sembunyikan (bisa diaktifkan lagi di menu Tampilan)"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-charcoal-muted hover:bg-cream-soft"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {tipsOpen && (
          <ul className="mt-2 space-y-1 border-t-2 border-dashed border-cream-border pt-2">
            {guide.tips.map((tip, idx) => (
              <li key={tip} className="flex items-start gap-2 text-sm text-charcoal-muted">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sun-soft text-xs font-bold text-charcoal"
                >
                  {idx + 1}
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
