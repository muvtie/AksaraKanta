import { ChevronDown, ChevronUp, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppView, StudentProfile } from '../types';
import { readLocalJson, speakIndonesianText, stopSpeaking, writeLocalJson } from '../utils/speak';
import { KantaMascot, type KantaMood } from './KantaMascot';

interface KantaGuideProps {
  view: AppView;
  student: StudentProfile;
}

const GUIDE_COLLAPSE_KEY = 'aksarakanta_guide_collapsed_v1';

function buildGuide(view: AppView, name: string): { mood: KantaMood; title: string; tips: string[] } {
  const firstName = name.split(' ')[0] ?? name;
  switch (view) {
    case 'handwriting':
      return {
        mood: 'think',
        title: `Ayo lihat tulisan ${firstName}!`,
        tips: [
          'Pilih contoh buku tulis, atau foto tulisan anak dengan kamera.',
          'Kotak berwarna menandai huruf yang terbalik, baris yang miring, atau spasi yang belum rapi.',
          'Kalau sudah, tekan tombol biru untuk menyimpan dan lanjut membaca.',
        ],
      };
    case 'reading':
      return {
        mood: 'read',
        title: `Saatnya ${firstName} membaca nyaring!`,
        tips: [
          'Duduk santai, lalu baca teks besar pelan-pelan. Tidak apa-apa kalau berhenti sebentar.',
          'Tekan tombol rekam, baca sampai selesai, lalu tekan lagi untuk berhenti.',
          'Kata berwarna merah adalah kata yang masih perlu dilatih bersama.',
        ],
      };
    case 'reader':
      return {
        mood: 'happy',
        title: 'Ruang baca yang nyaman untuk mata!',
        tips: [
          'Suku kata diberi warna berbeda supaya lebih mudah dieja.',
          'Ketuk kata mana saja untuk mendengar cara membacanya pelan-pelan.',
          'Atur huruf, jarak, dan warna kertas sampai terasa paling enak dibaca.',
        ],
      };
    case 'dashboard':
      return {
        mood: 'cheer',
        title: 'Ringkasan untuk guru dan orang tua',
        tips: [
          'Lihat siapa saja yang perlu bantuan lebih, lalu buka profil tiap anak.',
          'Centang akomodasi yang sudah dilakukan di kelas atau di rumah.',
          'Cetak laporan untuk dibicarakan bersama psikolog atau dokter tumbuh kembang.',
        ],
      };
    default:
      return {
        mood: 'cheer',
        title: `Halo! Aku Kanta, teman belajar ${firstName}.`,
        tips: [
          'Kita akan melewati 4 langkah seru: menulis, membaca nyaring, latihan membaca, lalu melihat hasilnya.',
          'Tidak ada jawaban salah. Semua anak belajar dengan caranya sendiri.',
        ],
      };
  }
}

/**
 * Gelembung pemandu dari maskot Kanta di atas setiap halaman.
 * Petunjuk dapat dibacakan (TTS id-ID) sehingga anak & orang tua tidak perlu membaca panjang.
 */
export function KantaGuide({ view, student }: KantaGuideProps) {
  const guide = buildGuide(view, student.name);
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    readLocalJson<boolean>(GUIDE_COLLAPSE_KEY, false)
  );
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setIsSpeaking(false);
    stopSpeaking();
  }, [view]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      writeLocalJson(GUIDE_COLLAPSE_KEY, !prev);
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
    if (ok) {
      window.setTimeout(() => setIsSpeaking(false), 12000);
    }
  }

  return (
    <aside
      aria-label="Pemandu Kanta"
      className="no-print mb-6 flex items-start gap-3 sm:gap-4"
      data-testid="kanta-guide"
    >
      <div className="shrink-0">
        <KantaMascot size={collapsed ? 56 : 84} mood={guide.mood} />
      </div>

      <div className="relative min-w-0 flex-1 rounded-2xl border-2 border-cream-border bg-white px-4 py-3 shadow-chunky-sm sm:px-5 sm:py-4">
        {/* ekor gelembung */}
        <span
          aria-hidden="true"
          className="absolute -left-[9px] top-6 h-4 w-4 rotate-45 border-b-2 border-l-2 border-cream-border bg-white"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-lexend text-base font-bold text-charcoal sm:text-lg">
            {guide.title}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSpeak}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-teal-soft bg-teal-surface px-3.5 py-1.5 text-xs font-bold text-teal-brand hover:bg-teal-soft"
            >
              {isSpeaking ? (
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSpeaking ? 'Berhenti' : 'Dengarkan Petunjuk'}</span>
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Tampilkan petunjuk Kanta' : 'Ringkas petunjuk Kanta'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-cream-border bg-cream text-charcoal hover:bg-cream-soft"
            >
              {collapsed ? (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {!collapsed && (
          <ul className="mt-2 space-y-1.5">
            {guide.tips.map((tip, idx) => (
              <li key={tip} className="flex items-start gap-2.5 text-sm text-charcoal-muted">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-charcoal ${
                    ['bg-sun-soft', 'bg-mint-soft', 'bg-grape-soft'][idx % 3]
                  }`}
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
