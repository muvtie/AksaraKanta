import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { INITIAL_STUDENTS } from '../../data/initialData';
import { ReadingScreener } from '../ReadingScreener';

describe('ReadingScreener — Antarmuka Skrining Suara, Heatmap Kata, & Grafik Jeda 600ms', () => {
  it('menampilkan pilihan level SD, heatmap warna per kata, inspektor Target vs Terucap, grafik 600ms, dan tombol aksi ganda', () => {
    const onPractice = vi.fn();
    const onDashboard = vi.fn();

    render(
      <ReadingScreener
        activeStudent={INITIAL_STUDENTS[1]} // Kelas 2 SD
        onPracticeDifficultWords={onPractice}
        onOpenTeacherDashboard={onDashboard}
      />
    );

    expect(
      screen.getByTestId('target-reading-passage')
    ).toHaveTextContent(/Kelapa Muda di Pasar Pagi|Pagi hari Siti pergi ke pasar/i);

    expect(screen.getByTestId('hesitation-bar-chart')).toHaveTextContent(
      /Batas 600 ms/i
    );

    // Klik kata 'kelapa' pada heatmap dan periksa kartu perbandingan Target vs Terucap ('kepala')
    const heatmapGroup = screen.getByRole('group', {
      name: /Heatmap diagnostik kata bacaan/i,
    });
    const kelapaBtn = within(heatmapGroup).getByRole('button', { name: /kelapa/i });
    expect(kelapaBtn).toHaveAttribute('data-band', 'red');
    fireEvent.click(kelapaBtn);

    const inspector = screen.getByTestId('word-comparison-card');
    expect(inspector).toHaveTextContent('ke-la-pa');
    expect(inspector).toHaveTextContent('kepala');

    // Uji kedua tombol aksi ganda
    fireEvent.click(
      screen.getByRole('button', {
        name: /Latih Kata Sulit di Pembaca Adaptif/i,
      })
    );
    expect(onPractice).toHaveBeenCalledTimes(1);
    expect(onPractice.mock.calls[0][0].difficultWords).toContain('kelapa');

    fireEvent.click(
      screen.getByRole('button', {
        name: /Lihat Laporan Lengkap di Dasbor Guru/i,
      })
    );
    expect(onDashboard).toHaveBeenCalledTimes(1);
  });
});
