import {
  ClipboardList,
  RotateCcw,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type {
  ClassroomStoreState,
  CreateStudentInput,
} from '../storage/studentStore';
import type { GradeLevel, RiskLevel } from '../types';
import { StudentReportDetail } from './StudentReportDetail';

interface TeacherDashboardProps {
  store: ClassroomStoreState;
  onSelectStudent: (studentId: string) => void;
  onCreateStudent: (input: CreateStudentInput) => void;
  onToggleAccommodation: (studentId: string, accommodationId: string) => void;
  onResetDemoData: () => void;
  onOpenAdaptiveReaderForStudent: (studentId: string) => void;
}

type RiskFilter = 'all' | RiskLevel;

const RISK_PILL: Record<RiskLevel, { text: string; className: string }> = {
  high: {
    text: 'Risiko Tinggi',
    className: 'bg-terracotta-surface text-terracotta-brand border-terracotta-brand/35',
  },
  moderate: {
    text: 'Risiko Sedang',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  low: {
    text: 'Sesuai Usia',
    className: 'bg-teal-surface text-teal-brand border-teal-brand/30',
  },
};

export function TeacherDashboard({
  store,
  onSelectStudent,
  onCreateStudent,
  onToggleAccommodation,
  onResetDemoData,
  onOpenAdaptiveReaderForStudent,
}: TeacherDashboardProps) {
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(8);
  const [newGrade, setNewGrade] = useState<GradeLevel>(2);
  const [newNotes, setNewNotes] = useState('');

  const kpi = useMemo(() => {
    const total = store.students.length;
    const high = store.students.filter(
      (s) => s.assessment.overallRisk === 'high'
    ).length;
    const moderate = store.students.filter(
      (s) => s.assessment.overallRisk === 'moderate'
    ).length;
    const low = store.students.filter(
      (s) => s.assessment.overallRisk === 'low'
    ).length;
    return { total, high, moderate, low };
  }, [store.students]);

  const filteredStudents = useMemo(() => {
    if (riskFilter === 'all') return store.students;
    return store.students.filter((s) => s.assessment.overallRisk === riskFilter);
  }, [store.students, riskFilter]);

  const selectedRecord =
    store.students.find((s) => s.profile.id === store.selectedStudentId) ??
    store.students[0];

  function handleSubmitNewStudent(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateStudent({
      name: newName,
      age: newAge,
      grade: newGrade,
      schoolName: store.classroomName,
      teacherNotes: newNotes,
    });
    setNewName('');
    setNewNotes('');
    setShowAddForm(false);
  }

  return (
    <div className="space-y-6">
      {/* Header Dasbor & Ringkasan Kelas (Disembunyikan saat mode cetak PDF individual) */}
      <section className="no-print rounded-2xl border border-cream-border bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-white shadow-chunky-sm bg-grape-deep text-white"
              aria-hidden="true"
            >
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-brand">
                Tahap 4 dari 4 &bull; {store.classroomName}
              </span>
              <h1 className="mt-1 font-lexend text-2xl font-bold text-charcoal">
                4. Dasbor Guru &amp; Orang Tua
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-charcoal-muted">
                Pemetaan profil risiko belajar kelas secara non-klinis serta pemantauan
                akomodasi mengajar berdasarkan Permendikbudristek No. 48 Tahun 2023.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-hover"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>+ Tambah Siswa</span>
            </button>

            <button
              type="button"
              onClick={onResetDemoData}
              title="Kembalikan data contoh awal Kelas 2B SDN Harapan Nusantara"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-semibold text-charcoal hover:bg-cream-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Form Tambah Siswa Baru */}
        {showAddForm && (
          <form
            onSubmit={handleSubmitNewStudent}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-teal-brand/30 bg-teal-surface/40 p-4 sm:grid-cols-12"
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="new-student-name"
                className="block text-xs font-semibold text-charcoal"
              >
                Nama Lengkap Siswa
              </label>
              <input
                id="new-student-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Misal: Alya Zahra"
                className="mt-1 w-full rounded-lg border border-cream-border bg-white px-3 py-1.5 text-sm text-charcoal"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-student-age"
                className="block text-xs font-semibold text-charcoal"
              >
                Usia
              </label>
              <input
                id="new-student-age"
                type="number"
                min={6}
                max={12}
                value={newAge}
                onChange={(e) => setNewAge(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-cream-border bg-white px-3 py-1.5 text-sm text-charcoal"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-student-grade"
                className="block text-xs font-semibold text-charcoal"
              >
                Kelas SD
              </label>
              <select
                id="new-student-grade"
                value={newGrade}
                onChange={(e) => setNewGrade(Number(e.target.value) as GradeLevel)}
                className="mt-1 w-full rounded-lg border border-cream-border bg-white px-3 py-1.5 text-sm text-charcoal"
              >
                <option value={1}>Kelas 1</option>
                <option value={2}>Kelas 2</option>
                <option value={3}>Kelas 3</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="new-student-notes"
                className="block text-xs font-semibold text-charcoal"
              >
                Catatan Awal Guru
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="new-student-notes"
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Opsional..."
                  className="w-full rounded-lg border border-cream-border bg-white px-3 py-1.5 text-sm text-charcoal"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-teal-brand px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-hover"
                >
                  Simpan
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 4 Kartu KPI Kelas */}
        <div
          aria-label="Ringkasan KPI kelas"
          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div
            data-testid="kpi-total"
            className="rounded-xl border border-cream-border bg-cream p-4"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-muted">
              <Users className="h-3.5 w-3.5 text-teal-brand" aria-hidden="true" />
              Total Siswa Diskrining
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-charcoal">
              {kpi.total}{' '}
              <span className="text-sm font-medium text-charcoal-muted">siswa</span>
            </p>
          </div>

          <div
            data-testid="kpi-high"
            className="rounded-xl border border-terracotta-brand/30 bg-terracotta-surface p-4"
          >
            <span className="text-xs font-semibold text-terracotta-brand">
              Perlu Observasi Lanjut (Tinggi)
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-terracotta-brand">
              {kpi.high}{' '}
              <span className="text-sm font-medium">siswa</span>
            </p>
          </div>

          <div
            data-testid="kpi-moderate"
            className="rounded-xl border border-amber-300 bg-amber-50/70 p-4"
          >
            <span className="text-xs font-semibold text-amber-900">
              Perlu Akomodasi Ringan/Sedang
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-amber-900">
              {kpi.moderate}{' '}
              <span className="text-sm font-medium">siswa</span>
            </p>
          </div>

          <div
            data-testid="kpi-low"
            className="rounded-xl border border-teal-brand/30 bg-teal-surface p-4"
          >
            <span className="text-xs font-semibold text-teal-brand">
              Perkembangan Sesuai Usia
            </span>
            <p className="mt-1 font-lexend text-2xl font-bold text-teal-brand">
              {kpi.low}{' '}
              <span className="text-sm font-medium">siswa</span>
            </p>
          </div>
        </div>

        {/* Filter & Tabel Daftar Siswa */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-lexend text-base font-bold text-charcoal">
              Daftar Siswa Kelas ({filteredStudents.length})
            </h2>

            <div
              role="group"
              aria-label="Filter tingkat risiko siswa"
              className="flex flex-wrap gap-1.5"
            >
              {(
                [
                  { id: 'all', label: `Semua (${kpi.total})` },
                  { id: 'high', label: `Risiko Tinggi (${kpi.high})` },
                  { id: 'moderate', label: `Risiko Sedang (${kpi.moderate})` },
                  { id: 'low', label: `Sesuai Usia (${kpi.low})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={riskFilter === tab.id}
                  onClick={() => setRiskFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    riskFilter === tab.id
                      ? 'bg-charcoal text-white'
                      : 'border border-cream-border bg-cream text-charcoal hover:bg-cream-soft'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 overflow-x-auto rounded-xl border border-cream-border">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-cream-soft text-xs uppercase text-charcoal-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Siswa</th>
                  <th className="px-4 py-3 font-semibold">Disgrafia (Tulis)</th>
                  <th className="px-4 py-3 font-semibold">Disleksia (Suara)</th>
                  <th className="px-4 py-3 font-semibold">Prioritas Gabungan</th>
                  <th className="px-4 py-3 font-semibold">Akomodasi</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border bg-white">
                {filteredStudents.map((record) => {
                  const isCurrent =
                    selectedRecord?.profile.id === record.profile.id;
                  const pill = RISK_PILL[record.assessment.overallRisk];
                  return (
                    <tr
                      key={record.profile.id}
                      className={isCurrent ? 'bg-teal-surface/40' : 'hover:bg-cream/60'}
                    >
                      <td className="px-4 py-3">
                        <p className="font-lexend font-bold text-charcoal">
                          {record.profile.name}
                        </p>
                        <p className="text-xs text-charcoal-muted">
                          Kelas {record.profile.grade} SD &bull; {record.profile.age} thn
                        </p>
                      </td>
                      <td className="px-4 py-3 font-lexend font-semibold text-charcoal">
                        {record.assessment.dysgraphiaScore}/100
                      </td>
                      <td className="px-4 py-3 font-lexend font-semibold text-charcoal">
                        {record.assessment.dyslexiaScore}/100
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${pill.className}`}
                        >
                          {pill.text}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-charcoal-muted">
                        {record.completedAccommodationIds.length}/
                        {record.assessment.accommodations.length} diterapkan
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectStudent(record.profile.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            isCurrent
                              ? 'bg-teal-brand text-white'
                              : 'border border-cream-border bg-cream text-charcoal hover:bg-cream-soft'
                          }`}
                        >
                          {isCurrent ? 'Sedang Ditampilkan' : 'Pilih Siswa'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Detail Laporan & Matriks Akomodasi Siswa Terpilih */}
      {selectedRecord && (
        <StudentReportDetail
          record={selectedRecord}
          classroomName={store.classroomName}
          onToggleAccommodation={(accId) =>
            onToggleAccommodation(selectedRecord.profile.id, accId)
          }
          onOpenAdaptivePractice={() =>
            onOpenAdaptiveReaderForStudent(selectedRecord.profile.id)
          }
        />
      )}
    </div>
  );
}
