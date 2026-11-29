import {
  BookOpen,
  Check,
  ClipboardList,
  Home,
  Mic,
  PenTool,
  UserCheck,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { AppView, StudentProfile } from '../types';
import { JudgeDemoBar, type JudgeDemoStep } from './JudgeDemoBar';
import { KantaMascot } from './KantaMascot';
import { TextSizeControl } from './TextSizeControl';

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

/** Warna khas tiap langkah agar anak mudah mengingat "tombol kuning", "tombol hijau", dst. */
export const VIEW_COLORS: Record<
  AppView,
  { chip: string; active: string; icon: string; ring: string }
> = {
  home: {
    chip: 'bg-white',
    active: 'bg-charcoal text-white border-charcoal',
    icon: 'bg-cream-soft text-charcoal',
    ring: 'border-cream-border',
  },
  handwriting: {
    chip: 'bg-white',
    active: 'bg-sun text-charcoal border-sun-deep',
    icon: 'bg-sun-soft text-charcoal',
    ring: 'border-sun/70',
  },
  reading: {
    chip: 'bg-white',
    active: 'bg-berry-deep text-white border-berry-deep',
    icon: 'bg-berry-soft text-berry-deep',
    ring: 'border-berry/50',
  },
  reader: {
    chip: 'bg-white',
    active: 'bg-mint-deep text-white border-mint-deep',
    icon: 'bg-mint-soft text-mint-deep',
    ring: 'border-mint/50',
  },
  dashboard: {
    chip: 'bg-white',
    active: 'bg-grape-deep text-white border-grape-deep',
    icon: 'bg-grape-soft text-grape-deep',
    ring: 'border-grape/50',
  },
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
    <header className="no-print relative z-30 border-b-2 md:sticky md:top-0 border-cream-border bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-3.5 py-3 sm:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <button
            type="button"
            onClick={() => onSelectView('home')}
            aria-label="AksaraKanta, kembali ke beranda"
            className="flex items-center gap-2.5 rounded-2xl text-left"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-sun bg-sun-soft">
              <KantaMascot size={44} animated={false} />
            </div>
            <div>
              <span className="font-lexend text-xl font-bold tracking-tight text-charcoal">
                Aksara<span className="text-teal-brand">Kanta</span>
              </span>
              <p className="text-xs leading-tight text-charcoal-muted">
                Skrining Multimodal &amp; Ruang Baca Ramah Disleksia-Disgrafia SD
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="flex min-w-0 items-center gap-2 rounded-full border-2 border-cream-border bg-white px-3 py-1.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-surface"
              >
                <UserCheck className="h-4 w-4 text-teal-brand" />
              </span>
              <label
                htmlFor="active-student-select"
                className="text-xs font-semibold text-charcoal-muted"
              >
                Siswa:
              </label>
              <select
                id="active-student-select"
                value={selectedStudentId}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="max-w-[175px] cursor-pointer truncate bg-transparent text-xs font-bold text-charcoal focus:outline-none sm:max-w-none sm:text-sm"
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} (Kelas {student.grade} SD)
                  </option>
                ))}
              </select>
            </div>

            <TextSizeControl />

            <JudgeDemoBar
              onSelectDemoStep={onSelectDemoStep}
              onResetDemoData={onResetDemoData}
            />
          </div>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const isDone = completedViews.includes(item.id);
            const color = VIEW_COLORS[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[50px] items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left text-xs font-bold transition-transform hover:-translate-y-0.5 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? `${color.active} shadow-chunky-sm`
                    : `${color.chip} ${color.ring} text-charcoal`
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    isActive ? 'bg-white/25' : color.icon
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </span>
                <span className="leading-tight">{item.label}</span>
                {isDone && (
                  <span
                    aria-hidden="true"
                    title="Sudah selesai"
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-mint text-white"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
