import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { INITIAL_STUDENTS } from '../../data/initialData';
import { HandwritingScreener } from '../HandwritingScreener';

describe('HandwritingScreener — Antarmuka Skrining Disgrafia & Overlay SVG', () => {
  it('merender Sampel A (Kasus Budi), overlay kotak SVG, detail temuan interaktif, dan tombol simpan & lanjut', async () => {
    const onSaveAndContinue = vi.fn();

    render(
      <HandwritingScreener
        activeStudent={INITIAL_STUDENTS[0]}
        onSaveAndContinue={onSaveAndContinue}
      />
    );

    expect(screen.getByTestId('vision-mode-badge')).toHaveTextContent(
      'Mode Simulasi Terkurasi'
    );
    expect(
      screen.getByText(/idu perqi ke dasap membeli duku daru/i)
    ).toBeInTheDocument();

    // Klik kotak SVG pada temuan kata 'duku' dan pastikan rincian aktif berubah
    const dukuBox = screen.getByTestId('bbox-budi-rev-4');
    fireEvent.click(dukuBox);
    expect(
      screen.getAllByText(/Pembalikan huruf cermin b → d pada kata 'duku'/i).length
    ).toBeGreaterThan(0);

    // Pindah ke Sampel C (Kasus Raka — Kontrol Negatif)
    fireEvent.click(screen.getByRole('button', { name: /Sampel C/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Indikasi Rendah \(Sesuai Usia\)/i)
      ).toBeInTheDocument();
    });

    // Klik tombol Simpan ke Profil Siswa & Lanjut ke Skrining Suara ->
    fireEvent.click(
      screen.getByRole('button', {
        name: /Simpan ke Profil Siswa & Lanjut ke Skrining Suara/i,
      })
    );
    expect(onSaveAndContinue).toHaveBeenCalledTimes(1);
    expect(onSaveAndContinue.mock.calls[0][0].riskLevel).toBe('low');
  });
});
