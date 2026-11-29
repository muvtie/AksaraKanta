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
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'handwriting', label: '1. Skrining Tulisan', icon: PenTool },
  { id: 'reading', label: '2. Skrining Suara', icon: Mic },
  { id: 'reader', label: '3. Pembaca Adaptif', icon: BookOpen },
  { id: 'dashboard', label: '4. Dasbor Guru', icon: ClipboardList },
];

/** Satu warna khas per langkah, dipakai konsisten di menu, beranda, dan judul halaman. */
export const VIEW_COLORS: Record<AppView, { active: string; icon: string }> = {
  home: { active: 'bg-charcoal text-white', icon: 'text-charcoal' },
  handwriting: { active: 'bg-sun text-charcoal', icon: 'text-sun-deep' },
  reading: { active: 'bg-berry-deep text-white', icon: 'text-berry-deep' },
  reader: { active: 'bg-mint-deep text-white', icon: 'text-mint-deep' },
  dashboard: { active: 'bg-grape-deep text-white', icon: 'text-grape-deep' },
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
  showGuide?: boolean;
  onToggleGuide?: () => void;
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
  showGuide = true,
  onToggleGuide = () => undefined,
}: NavbarProps) {
  return (
    <header className="no-print z-30 border-b-2 border-cream-border bg-cream/95 backdrop-blur-sm md:sticky md:top-0">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        {/* Baris 1: identitas + kelompok aksi */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectView('home')}
            aria-label="AksaraKanta, kembali ke beranda"
            className="flex items-center gap-2.5 rounded-2xl text-left"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-sun bg-sun-soft">
              <KantaMascot size={40} animated={false} />
            </span>
            <span className="leading-tight">
              <span className="block font-lexend text-xl font-bold tracking-tight text-charcoal">
                Aksara<span className="text-teal-brand">Kanta</span>
              </span>
              <span className="hidden text-xs text-charcoal-muted sm:block">
                Skrining Multimodal &amp; Ruang Baca Ramah Disleksia-Disgrafia SD
              </span>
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

            <DisplaySettingsMenu showGuide={showGuide} onToggleGuide={onToggleGuide} />

            <JudgeDemoBar
              onSelectDemoStep={onSelectDemoStep}
              onResetDemoData={onResetDemoData}
            />
          </div>
        </div>

        {/* Baris 2: satu bilah navigasi (geser ke samping di layar kecil) */}
        <nav
          aria-label="Navigasi utama"
          className="-mx-4 mt-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
          <ul className="flex w-max min-w-full gap-1 rounded-2xl border-2 border-cream-border bg-white p-1">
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
                    className={`flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${
                      isActive ? color.active : 'text-charcoal hover:bg-cream-soft'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? '' : color.icon}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                    {isDone && (
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded-full ${
                          isActive ? 'bg-white/30' : 'bg-mint-deep text-white'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
