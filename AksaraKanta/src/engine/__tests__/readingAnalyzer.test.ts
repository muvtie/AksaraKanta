import { describe, expect, it } from 'vitest';
import { analyzeReading, HESITATION_THRESHOLD_MS } from '../readingAnalyzer';

describe('readingAnalyzer — Penganalisis Kelancaran Baca Nyaring Deterministik', () => {
  it('menghitung WPM dan akurasi 100% pada bacaan lancar tanpa jeda >600ms', () => {
    const result = analyzeReading(
      'Dodi membawa bola biru ke halaman',
      'Dodi membawa bola biru ke halaman',
      6,
      [150, 220, 180, 300, 250, 190]
    );

    expect(HESITATION_THRESHOLD_MS).toBe(600);
    expect(result.wpm).toBe(60);
    expect(result.accuracyPercent).toBe(100);
    expect(result.hesitationCount).toBe(0);
    expect(result.averagePauseMs).toBe(215);
    expect(result.difficultWords).toEqual([]);
    expect(result.wordDiagnoses.every((w) => w.status === 'correct')).toBe(true);
  });

  it('mendeteksi status transposed pada pembalikan suku kata (kelapa -> kepala) dan huruf cermin (buku -> duku)', () => {
    const result = analyzeReading(
      'Dodi membaca buku di bawah pohon kelapa',
      'Dodi membaca duku di bawah pohon kepala',
      14,
      [120, 200, 720, 150, 180, 210, 840]
    );

    const bukuDiag = result.wordDiagnoses.find((d) => d.targetWord === 'buku');
    const kelapaDiag = result.wordDiagnoses.find((d) => d.targetWord === 'kelapa');

    expect(bukuDiag?.status).toBe('transposed');
    expect(bukuDiag?.spokenWord).toBe('duku');
    expect(kelapaDiag?.status).toBe('transposed');
    expect(kelapaDiag?.spokenWord).toBe('kepala');

    expect(result.transposedCount).toBe(2);
    expect(result.hesitationCount).toBe(2);
    expect(result.difficultWords).toContain('buku');
    expect(result.difficultWords).toContain('kelapa');
  });

  it('mendeteksi kata terlewat (omitted), tertukar (substituted), dan pengulangan gagap (repeated)', () => {
    const result = analyzeReading(
      'Bibi duduk di bangku dekat pohon',
      'Bibi du- duduk bangku lihat pohon',
      12,
      [150, 680, 200, 240, 650, 190]
    );

    const byTarget = Object.fromEntries(
      result.wordDiagnoses.map((d) => [d.targetWord.toLowerCase(), d.status])
    );

    expect(byTarget['bibi']).toBe('correct');
    expect(byTarget['duduk']).toBe('repeated');
    expect(byTarget['di']).toBe('omitted');
    expect(byTarget['bangku']).toBe('correct');
    expect(byTarget['dekat']).toBe('substituted');
    expect(byTarget['pohon']).toBe('correct');

    expect(result.omittedCount).toBe(1);
    expect(result.substitutedCount).toBe(1);
    expect(result.repetitionCount).toBe(1);
    expect(result.hesitationCount).toBe(2);
    expect(result.difficultWords).toEqual(
      expect.arrayContaining(['duduk', 'di', 'dekat'])
    );
  });

  it('memasukkan kata yang benar namun didahului jeda >600ms ke dalam difficultWords', () => {
    const result = analyzeReading(
      'Bola menggelinding cepat',
      'Bola menggelinding cepat',
      6,
      [120, 950, 180]
    );

    expect(result.accuracyPercent).toBe(100);
    expect(result.hesitationCount).toBe(1);
    expect(result.difficultWords).toEqual(['menggelinding']);
  });

  it('aman terhadap input kosong dan durasi nol tanpa NaN atau pembagian nol', () => {
    const emptyResult = analyzeReading('', '', 0, []);
    expect(emptyResult.wpm).toBe(0);
    expect(emptyResult.accuracyPercent).toBe(0);
    expect(emptyResult.averagePauseMs).toBe(0);
    expect(Number.isNaN(emptyResult.wpm)).toBe(false);
  });
});
