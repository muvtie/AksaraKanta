import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_STUDENTS } from '../../data/initialData';
import { AdaptiveReader } from '../AdaptiveReader';

describe('AdaptiveReader — Ruang Baca Suku Kata KBBI, Before/After, & Tap-to-Hear TTS', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('menampilkan perbandingan Before vs After, penanda kata sulit, reading ruler, tema kertas, dan eja suara 0.7x id-ID', () => {
    vi.useFakeTimers();

    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: speakMock,
        cancel: cancelMock,
        getVoices: () => [],
      },
    });

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: unknown = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: MockUtterance,
    });

    const onNavigate = vi.fn();
    render(
      <AdaptiveReader
        activeStudent={INITIAL_STUDENTS[1]} // Kelas 2 SD
        difficultWords={['kelapa', 'pasar']}
        reversedPairs={['b/d', 'p/q']}
        onNavigate={onNavigate}
      />
    );

    // Pastikan pita kata sulit dari Skrining Suara muncul dan drawer terbuka pada kata sulit pertama ('kelapa')
    expect(screen.getByTestId('difficult-words-banner')).toHaveTextContent('kelapa');
    const drawer = screen.getByTestId('phonetic-word-drawer');
    expect(within(drawer).getByRole('button', { name: 'ke' })).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'la' })).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'pa' })).toBeInTheDocument();

    // Klik "Dengar Pelan per Suku Kata (0.7x)" -> memanggil speechSynthesis.speak dengan rate 0.7 & id-ID
    fireEvent.click(
      within(drawer).getByRole('button', {
        name: /Dengar Pelan per Suku Kata/i,
      })
    );
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(speakMock).toHaveBeenCalled();
    const firstUtterance = speakMock.mock.calls[0][0] as {
      text: string;
      lang: string;
      rate: number;
    };
    expect(firstUtterance.text).toBe('ke');
    expect(firstUtterance.lang).toBe('id-ID');
    expect(firstUtterance.rate).toBe(0.7);

    // Uji mode perbandingan berdampingan (Before vs After)
    fireEvent.click(
      screen.getByRole('button', { name: /Berdampingan \(Before vs After\)/i })
    );
    expect(screen.getByTestId('before-standard-pane')).toBeInTheDocument();
    expect(screen.getByTestId('after-adaptive-pane')).toBeInTheDocument();
    expect(screen.getByTestId('interactive-reading-ruler')).toBeInTheDocument();

    // Uji ganti tema kertas anti-silau ke Kuning Pastel & tempel teks pelajaran bebas
    fireEvent.click(screen.getByRole('button', { name: 'Kuning Pastel' }));
    expect(screen.getByTestId('after-adaptive-pane')).toHaveStyle({
      backgroundColor: '#FDF8E1',
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Tempel Teks Pelajaran Bebas/i })
    );
    const textarea = screen.getByLabelText(
      /Tempel atau ketik materi buku pelajaran SD/i
    );
    fireEvent.change(textarea, {
      target: { value: 'Budi belajar membaca buku.' },
    });
    expect(
      within(screen.getByTestId('after-adaptive-pane')).getByRole('button', {
        name: 'belajar',
      })
    ).toBeInTheDocument();
  });
});
