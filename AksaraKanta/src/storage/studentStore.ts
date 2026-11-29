import { HANDWRITING_SAMPLES } from '../data/handwritingSamples';
import { READING_PASSAGES } from '../data/readingPassages';
import { analyzeReading } from '../engine/readingAnalyzer';
import { computeRiskAssessment } from '../engine/riskEngine';
import { buildCuratedFallbackResult } from '../services/visionService';
import type {
  GradeLevel,
  HandwritingAnalysisResult,
  ReadingAnalysisResult,
  RiskAssessment,
  StudentProfile,
} from '../types';

export const STUDENT_STORE_KEY = 'aksarakanta_classroom_store_v1';
export const DEFAULT_CLASSROOM_NAME = 'Kelas 2B — SDN Harapan Nusantara';

export interface StudentRecord {
  profile: StudentProfile;
  handwritingResult?: HandwritingAnalysisResult;
  readingResult?: ReadingAnalysisResult;
  assessment: RiskAssessment;
  completedAccommodationIds: string[];
}

export interface ClassroomStoreState {
  version: number;
  classroomName: string;
  selectedStudentId: string;
  students: StudentRecord[];
}

export interface CreateStudentInput {
  name: string;
  age: number;
  grade: GradeLevel;
  schoolName?: string;
  teacherNotes?: string;
}

function makeCleanHandwriting(
  studentId: string,
  extractedText: string,
  driftDeg: number,
  spacingIndex: number
): HandwritingAnalysisResult {
  const provisional: HandwritingAnalysisResult = {
    id: `hw-seed-${studentId}`,
    studentId,
    analyzedAt: '2026-11-29T08:00:00.000Z',
    mode: 'simulation',
    sourceBadge: 'Mode Simulasi Terkurasi',
    imageDataUrl: HANDWRITING_SAMPLES[2].imageDataUrl,
    extractedText,
    expectedText: extractedText,
    mirrorReversalCount: 0,
    reversedPairs: [],
    baselineDriftDeg: driftDeg,
    spacingIrregularityIndex: spacingIndex,
    dysgraphiaScore: 0,
    riskLevel: 'low',
    findings: [],
    pedagogicalSummary:
      'Tulisan sejajar pada garis dasar dengan jarak antarkata yang konsisten sesuai usia.',
  };
  const evalRisk = computeRiskAssessment(provisional);
  return {
    ...provisional,
    dysgraphiaScore: evalRisk.dysgraphiaScore,
    riskLevel: evalRisk.dysgraphiaRisk,
  };
}

/**
 * Membangun data awal realistis Kelas 2B SDN Harapan Nusantara (6 siswa):
 * - 1 Risiko Tinggi (Budi Santoso)
 * - 2 Risiko Sedang (Siti Rahmawati, Daffa Nugraha)
 * - 3 Perkembangan Sesuai Usia (Raka Pratama, Nadira Putri, Bima Aditya)
 */
export function createInitialClassroomStore(): ClassroomStoreState {
  const k2Passage = READING_PASSAGES[1]; // Kelas 2 SD: Kelapa Muda di Pasar Pagi
  const [sampleBudi, sampleSiti, sampleRaka] = HANDWRITING_SAMPLES;

  // 1. Budi Santoso — Risiko Tinggi (Disgrafia + Disleksia Fonologis)
  const budiProfile: StudentProfile = {
    id: 'hn-2b-budi',
    name: 'Budi Santoso',
    age: 8,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes:
      'Sering tertukar huruf b/d & p/q saat dikte serta terbata-bata pada kata tiga suku kata.',
    createdAt: '2026-11-20T07:30:00.000Z',
  };
  const budiHw = buildCuratedFallbackResult({
    studentId: budiProfile.id,
    sampleId: sampleBudi.id,
    imageDataUrl: sampleBudi.imageDataUrl,
    expectedText: sampleBudi.targetText,
  });
  const budiRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      k2Passage.simulations.struggling.spokenTranscript,
      k2Passage.simulations.struggling.durationSec,
      k2Passage.simulations.struggling.pauseTimestampsMs,
      { studentId: budiProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const budiAssessment = computeRiskAssessment(budiHw, budiRd);

  // 2. Siti Rahmawati — Risiko Sedang (Spasi tulisan rapat & keraguan fonologis sedang)
  const sitiProfile: StudentProfile = {
    id: 'hn-2b-siti',
    name: 'Siti Rahmawati',
    age: 8,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes:
      ' Antusias bercerita lisan, namun spasi tulisan kadang menyatu saat menulis cepat.',
    createdAt: '2026-11-20T07:35:00.000Z',
  };
  const sitiHw = buildCuratedFallbackResult({
    studentId: sitiProfile.id,
    sampleId: sampleSiti.id,
    imageDataUrl: sampleSiti.imageDataUrl,
    expectedText: sampleSiti.targetText,
  });
  const sitiRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      'Pagi hari Siti pergi ke pasar dekat pagar sekolah Ibu membeli buah kepala muda dan pepaya manis Pedagang menyapa ramah dengan senyum hangat',
      25,
      [
        160, 180, 190, 680, 170, 220, 210, 740, 240, 175, 210, 200, 820, 195,
        160, 220, 185, 650, 230, 190, 180, 200, 195,
      ],
      { studentId: sitiProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const sitiAssessment = computeRiskAssessment(sitiHw, sitiRd);

  // 3. Daffa Nugraha — Risiko Sedang (Tulisan rapi, namun jeda dekode fonologis >600ms & transposisi)
  const daffaProfile: StudentProfile = {
    id: 'hn-2b-daffa',
    name: 'Daffa Nugraha',
    age: 8,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes:
      'Tulisan tangan rapi di garis, tetapi sering berhenti >600ms sebelum kata berdigraf ng/ny.',
    createdAt: '2026-11-20T07:40:00.000Z',
  };
  const daffaHw = makeCleanHandwriting(
    daffaProfile.id,
    sampleRaka.targetText,
    1.8,
    14
  );
  const daffaRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      'Pagi hari Siti pergi ke pasar dekat pagar sekolah Ibu membeli duah kelapa muda dan pepaya manis Pedagang me- menyapa ramah dengan senyum hangat',
      27,
      [
        150, 175, 185, 200, 160, 210, 195, 690, 220, 170, 200, 760, 640, 190,
        165, 215, 180, 810, 730, 205, 190, 215, 200,
      ],
      { studentId: daffaProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const daffaAssessment = computeRiskAssessment(daffaHw, daffaRd);

  // 4. Raka Pratama — Sesuai Usia (Kontrol)
  const rakaProfile: StudentProfile = {
    id: 'hn-2b-raka',
    name: 'Raka Pratama',
    age: 8,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes: 'Membaca nyaring dengan intonasi jelas dan tulisan stabil.',
    createdAt: '2026-11-20T07:45:00.000Z',
  };
  const rakaHw = buildCuratedFallbackResult({
    studentId: rakaProfile.id,
    sampleId: sampleRaka.id,
    imageDataUrl: sampleRaka.imageDataUrl,
    expectedText: sampleRaka.targetText,
  });
  const rakaRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      k2Passage.simulations.fluent.spokenTranscript,
      k2Passage.simulations.fluent.durationSec,
      k2Passage.simulations.fluent.pauseTimestampsMs,
      { studentId: rakaProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const rakaAssessment = computeRiskAssessment(rakaHw, rakaRd);

  // 5. Nadira Putri — Sesuai Usia
  const nadiraProfile: StudentProfile = {
    id: 'hn-2b-nadira',
    name: 'Nadira Putri',
    age: 7,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes: 'Konsisten membedakan bunyi konsonan rangkap dan menulis rapi.',
    createdAt: '2026-11-20T07:50:00.000Z',
  };
  const nadiraHw = makeCleanHandwriting(
    nadiraProfile.id,
    'nadira gemar membaca buku cerita di taman',
    1.4,
    12
  );
  const nadiraRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      k2Passage.simulations.fluent.spokenTranscript,
      21,
      k2Passage.simulations.fluent.pauseTimestampsMs,
      { studentId: nadiraProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const nadiraAssessment = computeRiskAssessment(nadiraHw, nadiraRd);

  // 6. Bima Aditya — Sesuai Usia
  const bimaProfile: StudentProfile = {
    id: 'hn-2b-bima',
    name: 'Bima Aditya',
    age: 8,
    grade: 2,
    schoolName: DEFAULT_CLASSROOM_NAME,
    teacherNotes: 'Lancar membaca teks cerita maupun instruksi soal.',
    createdAt: '2026-11-20T07:55:00.000Z',
  };
  const bimaHw = makeCleanHandwriting(
    bimaProfile.id,
    'bima merawat tanaman hijau bersama teman',
    1.6,
    15
  );
  const bimaRd: ReadingAnalysisResult = {
    ...analyzeReading(
      k2Passage.text,
      k2Passage.simulations.fluent.spokenTranscript,
      19,
      k2Passage.simulations.fluent.pauseTimestampsMs,
      { studentId: bimaProfile.id, passageId: k2Passage.id }
    ),
    mode: 'simulation',
  };
  const bimaAssessment = computeRiskAssessment(bimaHw, bimaRd);

  const students: StudentRecord[] = [
    {
      profile: budiProfile,
      handwritingResult: budiHw,
      readingResult: budiRd,
      assessment: budiAssessment,
      completedAccommodationIds: [budiAssessment.accommodations[0]?.id].filter(
        Boolean
      ),
    },
    {
      profile: sitiProfile,
      handwritingResult: sitiHw,
      readingResult: sitiRd,
      assessment: sitiAssessment,
      completedAccommodationIds: [],
    },
    {
      profile: daffaProfile,
      handwritingResult: daffaHw,
      readingResult: daffaRd,
      assessment: daffaAssessment,
      completedAccommodationIds: [],
    },
    {
      profile: rakaProfile,
      handwritingResult: rakaHw,
      readingResult: rakaRd,
      assessment: rakaAssessment,
      completedAccommodationIds: [],
    },
    {
      profile: nadiraProfile,
      handwritingResult: nadiraHw,
      readingResult: nadiraRd,
      assessment: nadiraAssessment,
      completedAccommodationIds: [],
    },
    {
      profile: bimaProfile,
      handwritingResult: bimaHw,
      readingResult: bimaRd,
      assessment: bimaAssessment,
      completedAccommodationIds: [],
    },
  ];

  return {
    version: 1,
    classroomName: DEFAULT_CLASSROOM_NAME,
    selectedStudentId: budiProfile.id,
    students,
  };
}

function persistClassroomStore(state: ClassroomStoreState): ClassroomStoreState {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STUDENT_STORE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan bila kuota localStorage penuh pada mode privat ketat
    }
  }
  return state;
}

function isValidClassroomStore(value: unknown): value is ClassroomStoreState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.classroomName === 'string' &&
    typeof candidate.selectedStudentId === 'string' &&
    Array.isArray(candidate.students) &&
    candidate.students.length > 0 &&
    candidate.students.every(
      (s) =>
        s &&
        typeof s === 'object' &&
        'profile' in s &&
        'assessment' in s &&
        Array.isArray((s as StudentRecord).completedAccommodationIds)
    )
  );
}

export function loadClassroomStore(): ClassroomStoreState {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STUDENT_STORE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidClassroomStore(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Jatuh ke seed awal bila JSON rusak
    }
  }

  const seeded = createInitialClassroomStore();
  return persistClassroomStore(seeded);
}

export function selectActiveStudent(
  state: ClassroomStoreState,
  studentId: string
): ClassroomStoreState {
  const exists = state.students.some((s) => s.profile.id === studentId);
  if (!exists) return state;
  return persistClassroomStore({
    ...state,
    selectedStudentId: studentId,
  });
}

export function saveHandwritingToStore(
  state: ClassroomStoreState,
  studentId: string,
  handwritingResult: HandwritingAnalysisResult
): ClassroomStoreState {
  const nextStudents = state.students.map((record) => {
    if (record.profile.id !== studentId) return record;
    const normalizedHw = { ...handwritingResult, studentId };
    const nextAssessment = computeRiskAssessment(
      normalizedHw,
      record.readingResult
    );
    return {
      ...record,
      handwritingResult: normalizedHw,
      assessment: nextAssessment,
    };
  });

  return persistClassroomStore({
    ...state,
    selectedStudentId: studentId,
    students: nextStudents,
  });
}

export function saveReadingToStore(
  state: ClassroomStoreState,
  studentId: string,
  readingResult: ReadingAnalysisResult
): ClassroomStoreState {
  const nextStudents = state.students.map((record) => {
    if (record.profile.id !== studentId) return record;
    const normalizedRd = { ...readingResult, studentId };
    const nextAssessment = computeRiskAssessment(
      record.handwritingResult,
      normalizedRd
    );
    return {
      ...record,
      readingResult: normalizedRd,
      assessment: nextAssessment,
    };
  });

  return persistClassroomStore({
    ...state,
    selectedStudentId: studentId,
    students: nextStudents,
  });
}

export function createAndSelectStudent(
  state: ClassroomStoreState,
  input: CreateStudentInput
): ClassroomStoreState {
  const cleanName = input.name.trim();
  if (!cleanName) return state;

  const id = `siswa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const profile: StudentProfile = {
    id,
    name: cleanName,
    age: Math.max(5, Math.min(14, Math.round(input.age || 8))),
    grade: input.grade,
    schoolName: input.schoolName?.trim() || state.classroomName,
    teacherNotes: input.teacherNotes?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  const assessment = computeRiskAssessment(undefined, undefined);
  const newRecord: StudentRecord = {
    profile,
    assessment: { ...assessment, studentId: id },
    completedAccommodationIds: [],
  };

  return persistClassroomStore({
    ...state,
    selectedStudentId: id,
    students: [newRecord, ...state.students],
  });
}

export function toggleStudentAccommodation(
  state: ClassroomStoreState,
  studentId: string,
  accommodationId: string
): ClassroomStoreState {
  const nextStudents = state.students.map((record) => {
    if (record.profile.id !== studentId) return record;
    const exists = record.completedAccommodationIds.includes(accommodationId);
    const completedAccommodationIds = exists
      ? record.completedAccommodationIds.filter((id) => id !== accommodationId)
      : [...record.completedAccommodationIds, accommodationId];
    return {
      ...record,
      completedAccommodationIds,
    };
  });

  return persistClassroomStore({
    ...state,
    students: nextStudents,
  });
}

export function resetClassroomStore(): ClassroomStoreState {
  const fresh = createInitialClassroomStore();
  return persistClassroomStore(fresh);
}
