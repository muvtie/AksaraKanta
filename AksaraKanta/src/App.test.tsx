import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { ETHICAL_DISCLAIMER_TEXT } from './data/initialData';

describe('AksaraKanta End-to-End App Shell & Mode Demo Juri', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('menampilkan Beranda, alur 4 langkah, navigasi 5 tampilan, dan catatan etis', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        name: /Kenali Hambatan Baca-Tulis Lebih Dini/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByText(ETHICAL_DISCLAIMER_TEXT)).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: /Navigasi utama/i });
    expect(within(nav).getByRole('button', { name: 'Beranda' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(
      within(nav).getByRole('button', { name: '1. Skrining Tulisan' })
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole('button', { name: '2. Skrining Suara' })
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole('button', { name: '3. Pembaca Adaptif' })
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole('button', { name: '4. Dasbor Guru' })
    ).toBeInTheDocument();
  });

  it('berpindah antar tampilan melalui tombol mulai cepat dan tab navigasi', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', { name: /Mulai Cepat Skrining Siswa/i })
    );
    expect(
      screen.getByRole('heading', { name: '1. Skrining Tulisan Tangan' })
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: /Navigasi utama/i });
    fireEvent.click(within(nav).getByRole('button', { name: '2. Skrining Suara' }));
    expect(
      screen.getByRole('heading', { name: /2\. Skrining Suara & Kefasihan Baca/i })
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: '3. Pembaca Adaptif' }));
    expect(
      screen.getByRole('heading', { name: '3. Pembaca Adaptif Ramah Disleksia' })
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: '4. Dasbor Guru' }));
    expect(
      screen.getByRole('heading', { name: /4\. Dasbor Guru & Orang Tua/i })
    ).toBeInTheDocument();
  });

  it('menjalankan Mode Demo Juri 1-klik untuk alur Kasus Budi Kelas 2 SD (Langkah 1-4 & Reset)', () => {
    render(<App />);

    // Buka Mode Demo Juri -> Langkah 3 langsung membuka perbandingan Before vs After Budi
    fireEvent.click(screen.getByRole('button', { name: /Mode Demo Juri/i }));
    const demoPanel = screen.getByTestId('judge-demo-panel');

    fireEvent.click(
      within(demoPanel).getByRole('button', {
        name: /Langkah 3: Transformasi Teks Pelajaran Budi/i,
      })
    );
    expect(screen.getByTestId('before-standard-pane')).toBeInTheDocument();
    expect(screen.getByTestId('after-adaptive-pane')).toBeInTheDocument();

    // Buka kembali Mode Demo Juri -> Langkah 4 menuju Dasbor Guru Budi
    fireEvent.click(screen.getByRole('button', { name: /Mode Demo Juri/i }));
    fireEvent.click(
      within(screen.getByTestId('judge-demo-panel')).getByRole('button', {
        name: /Langkah 4: Profil & Akomodasi Kelas Budi/i,
      })
    );
    expect(screen.getByTestId('student-report-detail')).toHaveTextContent(
      'Profil Belajar: Budi Santoso'
    );
  });
});
