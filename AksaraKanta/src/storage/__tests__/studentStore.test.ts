import { beforeEach, describe, expect, it } from 'vitest';
import { HANDWRITING_SAMPLES } from '../../data/handwritingSamples';
import { analyzeReading } from '../../engine/readingAnalyzer';
import { buildCuratedFallbackResult } from '../../services/visionService';
import {
  createAndSelectStudent,
  loadClassroomStore,
  saveHandwritingToStore,
  saveReadingToStore,
  STUDENT_STORE_KEY,
  toggleStudentAccommodation,
} from '../studentStore';

describe('studentStore — Persistensi localStorage & Seed Kelas 2B SDN Harapan Nusantara', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('menginisialisasi Kelas 2B SDN Harapan Nusantara dengan 6 siswa (1 high, 2 moderate, 3 low)', () => {
    const store = loadClassroomStore();
    expect(store.classroomName).toMatch(/Kelas 2B — SDN Harapan Nusantara/i);
    expect(store.students).toHaveLength(6);

    const high = store.students.filter((s) => s.assessment.overallRisk === 'high');
    const moderate = store.students.filter(
      (s) => s.assessment.overallRisk === 'moderate'
    );
    const low = store.students.filter((s) => s.assessment.overallRisk === 'low');

    expect(high).toHaveLength(1);
    expect(moderate).toHaveLength(2);
    expect(low).toHaveLength(3);
  });

  it('membuat profil siswa baru, memicu ulang computeRiskAssessment saat skrining disimpan, dan menyimpan checkbox ke localStorage', () => {
    let store = loadClassroomStore();
    store = createAndSelectStudent(store, {
      name: 'Alya Zahra',
      age: 7,
      grade: 1,
    });

    const alyaId = store.selectedStudentId;
    expect(store.students[0].profile.name).toBe('Alya Zahra');
    expect(store.students[0].assessment.overallRisk).toBe('low');

    // Simpan hasil Skrining Tulisan Risiko Tinggi -> memicu ulang computeRiskAssessment
    const sampleA = HANDWRITING_SAMPLES[0];
    const hwHigh = buildCuratedFallbackResult({
      studentId: alyaId,
      sampleId: sampleA.id,
      imageDataUrl: sampleA.imageDataUrl,
      expectedText: sampleA.targetText,
    });
    store = saveHandwritingToStore(store, alyaId, hwHigh);
    expect(store.students[0].assessment.dysgraphiaRisk).toBe('high');
    expect(store.students[0].assessment.overallRisk).toBe('high');

    // Simpan hasil Skrining Suara
    const readingRes = analyzeReading(
      'Ibu membeli kelapa muda',
      'Ibu membeli kepala muda',
      8,
      [150, 200, 820, 190],
      { studentId: alyaId }
    );
    store = saveReadingToStore(store, alyaId, readingRes);
    expect(store.students[0].readingResult?.difficultWords).toContain('kelapa');

    // Toggle checkbox akomodasi & verifikasi tersimpan di localStorage
    const firstAccId = store.students[0].assessment.accommodations[0].id;
    store = toggleStudentAccommodation(store, alyaId, firstAccId);

    const reloaded = loadClassroomStore();
    const persistedAlya = reloaded.students.find((s) => s.profile.id === alyaId);
    expect(persistedAlya?.completedAccommodationIds).toContain(firstAccId);
  });

  it('pulih dengan aman bila isi localStorage rusak', () => {
    window.localStorage.setItem(STUDENT_STORE_KEY, '{invalid-json');
    const recovered = loadClassroomStore();
    expect(recovered.students).toHaveLength(6);
  });
});
