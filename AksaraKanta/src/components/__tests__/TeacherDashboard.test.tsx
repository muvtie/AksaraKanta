import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialClassroomStore } from '../../storage/studentStore';
import { TeacherDashboard } from '../TeacherDashboard';

describe('TeacherDashboard — Ringkasan KPI Kelas, Peta Risiko Multimodal, Akomodasi, & Cetak PDF', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menampilkan 4 kartu KPI, filter daftar siswa, matriks akomodasi, pintasan Pembaca Adaptif, dan cetak PDF', () => {
    const printMock = vi.fn();
    Object.defineProperty(window, 'print', {
      configurable: true,
      value: printMock,
    });

    const store = createInitialClassroomStore();
    const onSelectStudent = vi.fn();
    const onCreateStudent = vi.fn();
    const onToggleAccommodation = vi.fn();
    const onReset = vi.fn();
    const onOpenReader = vi.fn();

    render(
      <TeacherDashboard
        store={store}
        onSelectStudent={onSelectStudent}
        onCreateStudent={onCreateStudent}
        onToggleAccommodation={onToggleAccommodation}
        onResetDemoData={onReset}
        onOpenAdaptiveReaderForStudent={onOpenReader}
      />
    );

    expect(screen.getByTestId('kpi-total')).toHaveTextContent('6');
    expect(screen.getByTestId('kpi-high')).toHaveTextContent('1');
    expect(screen.getByTestId('kpi-moderate')).toHaveTextContent('2');
    expect(screen.getByTestId('kpi-low')).toHaveTextContent('3');

    // Filter ke Risiko Sedang (2 siswa: Siti & Daffa)
    fireEvent.click(screen.getByRole('button', { name: /Risiko Sedang \(2\)/i }));
    expect(screen.getByText('Siti Rahmawati')).toBeInTheDocument();
    expect(screen.getByText('Daffa Nugraha')).toBeInTheDocument();

    // Periksa detail siswa terpilih (Budi Santoso)
    const report = screen.getByTestId('student-report-detail');
    expect(report).toHaveTextContent('Profil Belajar: Budi Santoso');
    expect(report).toHaveTextContent(/Batas Etis Penggunaan: Skrining Pedagogis Awal/i);

    // Uji klik pintasan Pembaca Adaptif
    fireEvent.click(
      within(report).getByRole('button', {
        name: /Buka Latihan Khusus Siswa Ini di Pembaca Adaptif/i,
      })
    );
    expect(onOpenReader).toHaveBeenCalledWith('hn-2b-budi');

    // Uji klik checkbox akomodasi
    const checkboxes = within(report).getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThanOrEqual(4);
    fireEvent.click(checkboxes[1]);
    expect(onToggleAccommodation).toHaveBeenCalledTimes(1);

    // Uji tombol Cetak / Simpan PDF Laporan Orang Tua & Psikolog
    fireEvent.click(
      within(report).getByRole('button', {
        name: /Cetak \/ Simpan PDF Laporan Orang Tua & Psikolog/i,
      })
    );
    expect(printMock).toHaveBeenCalledTimes(1);
  });
});
