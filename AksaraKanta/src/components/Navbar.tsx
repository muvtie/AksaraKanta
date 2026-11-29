import {
  BookOpen,
  Check,
  ClipboardList,
  Home,
  Mic,
  PenTool,
  UserRound,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { AppView, StudentProfile } from '../types';
import { DisplaySettingsMenu } from './DisplaySettingsMenu';
import { JudgeDemoBar, type JudgeDemoStep } from './JudgeDemoBar';
import { KantaMascot } from './KantaMascot';

interface NavItem {
  id: AppView;
  /** Nama resmi langkah (dibacakan pembaca layar). */
  label: string;
  /** Label singkat yang tampil di menu bawah. */
  short: string;
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Beranda', short: 'Beranda', icon: Home },
  { id: 'handwriting', label: '1. Skrining Tulisan', short: 'Tulis', icon: PenTool },
  { id: 'reading', label: '2. Skrining Suara', short: 'Suara', icon: Mic },
  { id: 'reader', label: '3. Pembaca Adaptif', short: 'Baca', icon: BookOpen },
  { id: 'dashboard', label: '4. Dasbor Guru', short: 'Hasil', icon: ClipboardList },
];

/** Satu warna khas per langkah, dipakai konsisten di menu, beranda, dan judul halaman. */
export const VIEW_COLORS: Record<AppView, { active: string; soft: string; text: string }> = {
  home: { active: 'bg-charcoal text-white', soft: 'bg-cream-soft text-charcoal', text: 'text-charcoal' },
  handwriting: { active: 'bg-sun text-charcoal', soft: 'bg-sun-soft text-charcoal', text: 'text-charcoal' },
  reading: { active: 'bg-berry-deep text-white', soft: 'bg-berry-soft text-berry-deep', text: 'text-berry-deep' },
  reader: { active: 'bg-mint-deep text-white', soft: 'bg-mint-soft text-mint-deep', text: 'text-mint-deep' },
  dashboard: { active: 'bg-grape-deep text-white', soft: 'bg-grape-soft text-grape-deep', text: 'text-grape-deep' },
};

interface NavbarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  students: StudentProfile[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onSelectDemoStep: (step: JudgeDemoStep) => void;
  onResetDemoData: () => void;
  /** Langkah yang sudah diselesaikan siswa aktif (ditandai centang). */
  completedViews?: AppView[];
}

export function Navbar({
  activeView,
  onSelectView,
  students,
  selectedStudentId,
  onSelectStudent,
  onSelectDemoStep,
  onResetDemoData,
  completedViews = [],
}: NavbarProps) {
  return (
    <>
      {/* Bilah atas tipis: logo, siswa, tampilan, demo */}
      <header className="no-print z-30 border-b-2 border-cream-border bg-cream/95 backdrop-blur-sm md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectView('home')}
            aria-label="AksaraKanta, kembali ke beranda"
            className="flex items-center gap-2.5 rounded-2xl text-left"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-sun bg-sun-soft">
              <KantaMascot size={40} animated={false} />
            </span>
            <span className="font-lexend text-xl font-bold tracking-tight text-charcoal">
              Aksara<span className="text-teal-brand">Kanta</span>
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 items-center gap-2 rounded-full border-2 border-cream-border bg-white py-1 pl-1.5 pr-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-surface"
              >
                <UserRound className="h-4 w-4 text-teal-brand" />
              </span>
              <label htmlFor="active-student-select" className="sr-only">
                Siswa:
              </label>
              <select
                id="active-student-select"
                value={selectedStudentId}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="max-w-[150px] cursor-pointer truncate bg-transparent text-sm font-bold text-charcoal focus:outline-none sm:max-w-[240px]"
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} (Kelas {student.grade} SD)
                  </option>
                ))}
              </select>
            </div>

            <DisplaySettingsMenu />

            <JudgeDemoBar
              onSelectDemoStep={onSelectDemoStep}
              onResetDemoData={onResetDemoData}
            />
          </div>
        </div>
      </header>

      {/* Menu utama: dok besar di bawah layar seperti aplikasi */}
      <nav
        aria-label="Navigasi utama"
        className="no-print fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-3 sm:px-4 sm:pb-0"
      >
        <ul className="mx-auto flex max-w-2xl items-stretch justify-between gap-1 rounded-t-3xl border-2 border-cream-border bg-white p-1.5 shadow-pop sm:rounded-3xl sm:p-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const isDone = completedViews.includes(item.id);
            const color = VIEW_COLORS[item.id];
            return (
              <li key={item.id} className="flex-1">
                <button
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-transform hover:-translate-y-0.5 ${
                    isActive ? 'bg-cream-soft' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative flex h-11 w-11 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
                      isActive ? `${color.active} shadow-chunky-sm` : color.soft
                    }`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    {isDone && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-mint-deep text-white">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`text-xs sm:text-sm ${isActive ? `font-bold ${color.text}` : 'font-semibold text-charcoal-muted'}`}
                  >
                    {item.short}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
