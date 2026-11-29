import { describe, expect, it } from 'vitest';
import type { HandwritingAnalysisResult, ReadingAnalysisResult } from '../../types';
import { analyzeReading } from '../readingAnalyzer';
import { computeRiskAssessment, generateAccommodations } from '../riskEngine';

function makeHandwriting(
  overrides: Partial<HandwritingAnalysisResult> = {}
): HandwritingAnalysisResult {
  return {
    id: 'hw-test',
    studentId: 'siswa-1',
    analyzedAt: '2026-11-29T10:00:00.000Z',
    mode: 'simulation',
    sourceBadge: 'Mode Simulasi Terkurasi',
    extractedText: 'bola biru dodi',
    mirrorReversalCount: 0,
    reversedPairs: [],
    baselineDriftDeg: 1.5,
    spacingIrregularityIndex: 12,
    dysgraphiaScore: 0,
    riskLevel: 'low',
    findings: [],
    pedagogicalSummary: '',
    ...overrides,
  };
}

describe('riskEngine — Mesin Skor Risiko Pedagogis & Matriks Akomodasi Permendikbudristek 48/2023', () => {
  it('menghasilkan risiko low pada tulisan rapi dan bacaan lancar', () => {
    const hw = makeHandwriting({
      mirrorReversalCount: 0,
      baselineDriftDeg: 1,
      spacingIrregularityIndex: 10,
    });
    const reading = analyzeReading(
      'Pagi itu udara terasa segar di halaman rumah',
      'Pagi itu udara terasa segar di halaman rumah',
      8,
      [150, 180, 200, 160, 190, 140, 210, 170]
    );

    const assessment = computeRiskAssessment(hw, reading);
    expect(assessment.dysgraphiaRisk).toBe('low');
    expect(assessment.dyslexiaRisk).toBe('low');
    expect(assessment.overallRisk).toBe('low');
    expect(assessment.compositeScore).toBeLessThan(35);
    expect(assessment.specialistReferralSuggested).toBe(false);
  });

  it('menghasilkan risiko high disgrafia dan low disleksia ketika hanya tulisan yang memiliki banyak reversal & drift', () => {
    const hw = makeHandwriting({
      mirrorReversalCount: 4,
      reversedPairs: ['b/d', 'p/q'],
      baselineDriftDeg: 11,
      spacingIrregularityIndex: 72,
    });
    const reading = analyzeReading(
      'Ibu membeli sayur bayam hijau',
      'Ibu membeli sayur bayam hijau',
      5,
      [140, 180, 200, 190, 160]
    );

    const assessment = computeRiskAssessment(hw, reading);
    expect(assessment.dysgraphiaRisk).toBe('high');
    expect(assessment.dysgraphiaScore).toBeGreaterThanOrEqual(65);
    expect(assessment.dyslexiaRisk).toBe('low');
    expect(assessment.overallRisk).toBe('high');
    expect(assessment.rationale.some((r) => /huruf cermin|reversal/i.test(r))).toBe(true);
    expect(assessment.specialistReferralSuggested).toBe(true);
  });

  it('menghasilkan risiko moderate dan high disleksia sesuai tingkat jeda >600ms, akurasi, dan transposisi', () => {
    const moderateReading: ReadingAnalysisResult = analyzeReading(
      'Rani pergi ke pasar bersama ibu membeli kelapa muda dan pepaya',
      'Rani pergi ke pasar bersama ibu membeli kepala muda dan pepaya',
      15,
      [180, 210, 190, 680, 220, 190, 740, 810, 200, 150, 220]
    );
    const modAssessment = computeRiskAssessment(undefined, moderateReading);
    expect(modAssessment.dyslexiaRisk).toBe('moderate');
    expect(modAssessment.dyslexiaScore).toBeGreaterThanOrEqual(35);
    expect(modAssessment.dyslexiaScore).toBeLessThan(65);

    const highReading: ReadingAnalysisResult = analyzeReading(
      'Dodi membawa bola biru ke balik batu dekat pohon kelapa',
      'Dodi membawa dola duku balik tabu lihat pohon kepala',
      24,
      [200, 720, 850, 910, 300, 790, 680, 250, 940, 880]
    );
    const highAssessment = computeRiskAssessment(undefined, highReading);
    expect(highAssessment.dyslexiaRisk).toBe('high');
    expect(highAssessment.dyslexiaScore).toBeGreaterThanOrEqual(65);
  });

  it('mengelompokkan panduan akomodasi ke 4 kategori Permendikbudristek No. 48 Tahun 2023', () => {
    const hw = makeHandwriting({
      mirrorReversalCount: 3,
      baselineDriftDeg: 9,
      spacingIrregularityIndex: 60,
    });
    const reading = analyzeReading(
      'Dodi membaca buku cerita tentang kelapa di pantai',
      'Dodi membaca duku cerita tentang kepala pantai',
      18,
      [200, 750, 820, 300, 690, 900, 250, 710]
    );

    const assessment = computeRiskAssessment(hw, reading);
    const items = generateAccommodations(assessment);

    const categories = new Set(items.map((item) => item.category));
    expect(categories.has('Penyajian Materi')).toBe(true);
    expect(categories.has('Evaluasi/Ujian')).toBe(true);
    expect(categories.has('Pendampingan Kelas')).toBe(true);
    expect(categories.has('Latihan di Rumah')).toBe(true);

    expect(
      items.every((item) => /Permendikbudristek No\. 48/i.test(item.regulationRef))
    ).toBe(true);
  });
});
