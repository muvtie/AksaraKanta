import type { CurriculumPassage, GradeLevel } from '../types';

export interface SimulatedReadingScenario {
  id: 'struggling' | 'fluent';
  label: string;
  badge: string;
  spokenTranscript: string;
  durationSec: number;
  pauseTimestampsMs: number[];
}

export interface PhonologicalPassage extends CurriculumPassage {
  simulations: {
    struggling: SimulatedReadingScenario;
    fluent: SimulatedReadingScenario;
  };
}

export const READING_PASSAGES: PhonologicalPassage[] = [
  {
    id: 'km-k1-buku-duku',
    grade: 1,
    phase: 'Fase A',
    title: 'Buku Baru di Dekat Pohon Duku',
    topic: 'Aku Bisa! — Pasangan Huruf Cermin & Digraf Dasar',
    phoneticFocus: [
      'Pasangan mirip buku/duku & biru/baru',
      'Digraf sengau ng dan ny (burung, nyaring)',
      'Suku kata terbuka KV-KV',
    ],
    targetWpmRange: [35, 60],
    text: 'Ibu membawa buku biru baru ke dekat pohon duku. Dodi duduk gembira membaca buku cerita bersama burung nyaring di taman.',
    simulations: {
      struggling: {
        id: 'struggling',
        label: 'Bacaan Terbata-bata (Risiko Tinggi)',
        badge: 'Indikasi Tinggi',
        spokenTranscript:
          'Ibu mem- membawa duku biru daru dekat pohon buku Dodi du- duduk gembira membaca duku cerita bersama burung nyaring taman',
        durationSec: 36,
        pauseTimestampsMs: [
          160, 740, 880, 240, 710, 220, 310, 260, 920, 210, 790, 320, 280, 850,
          250, 230, 680, 760, 210, 240,
        ],
      },
      fluent: {
        id: 'fluent',
        label: 'Bacaan Lancar (Kontrol Sesuai Usia)',
        badge: 'Kontrol Lancar',
        spokenTranscript:
          'Ibu membawa buku biru baru ke dekat pohon duku Dodi duduk gembira membaca buku cerita bersama burung nyaring di taman',
        durationSec: 24,
        pauseTimestampsMs: [
          140, 190, 175, 160, 180, 150, 195, 170, 210, 185, 165, 200, 190, 175,
          180, 195, 210, 220, 150, 165,
        ],
      },
    },
  },
  {
    id: 'km-k2-kelapa-pasar',
    grade: 2,
    phase: 'Fase A',
    title: 'Kelapa Muda di Pasar Pagi',
    topic: 'Keluargaku Unik — Transposisi Suku Kata & Kontras Kata Mirip',
    phoneticFocus: [
      'Transposisi suku kata kelapa/kepala',
      'Pasangan kata mirip pasar/pagar',
      'Digraf ng dan ny (pedagang, menyapa, senyum, hangat)',
    ],
    targetWpmRange: [55, 85],
    text: 'Pagi hari Siti pergi ke pasar dekat pagar sekolah. Ibu membeli buah kelapa muda dan pepaya manis. Pedagang menyapa ramah dengan senyum hangat.',
    simulations: {
      struggling: {
        id: 'struggling',
        label: 'Bacaan Terbata-bata (Risiko Tinggi)',
        badge: 'Indikasi Tinggi',
        spokenTranscript:
          'Pagi hari Siti per- pergi pasar dekat pasar sekolah Ibu membeli duah kepala muda pepaya manis Pedagang me- menyapa ramah dengan senyum hangat',
        durationSec: 34,
        pauseTimestampsMs: [
          150, 180, 210, 690, 200, 730, 250, 820, 290, 180, 260, 770, 940, 230,
          190, 660, 220, 710, 860, 240, 210, 640, 250,
        ],
      },
      fluent: {
        id: 'fluent',
        label: 'Bacaan Lancar (Kontrol Sesuai Usia)',
        badge: 'Kontrol Lancar',
        spokenTranscript:
          'Pagi hari Siti pergi ke pasar dekat pagar sekolah Ibu membeli buah kelapa muda dan pepaya manis Pedagang menyapa ramah dengan senyum hangat',
        durationSec: 20,
        pauseTimestampsMs: [
          130, 165, 170, 190, 140, 185, 175, 210, 220, 160, 195, 180, 225, 170,
          145, 205, 190, 230, 215, 175, 180, 200, 185,
        ],
      },
    },
  },
  {
    id: 'km-k3-praktik-kebun',
    grade: 3,
    phase: 'Fase B',
    title: 'Praktik Kebun Bunga Sekolah',
    topic: 'Kawan Seiring — Gugus Konsonan & Kata Berimbuhan',
    phoneticFocus: [
      'Gugus konsonan pr-, gr-, str- (program, praktik, anggrek, struktur)',
      'Digraf ng/ny (mengikuti, bunga, ungu, menyiram, sedangkan)',
      'Uji transposisi kelapa/kepala pada kalimat panjang',
    ],
    targetWpmRange: [75, 105],
    text: 'Siswa kelas tiga mengikuti program praktik menanam bunga anggrek ungu di halaman perpustakaan. Putri menyiram tanah kering sedangkan Bima mencatat struktur daun kelapa secara teliti.',
    simulations: {
      struggling: {
        id: 'struggling',
        label: 'Bacaan Terbata-bata (Risiko Tinggi)',
        badge: 'Indikasi Tinggi',
        spokenTranscript:
          'Siswa kelas tiga meng- mengikuti pogram patik menanam bunga angek ungu halaman pustakaan Putri me- menyiram tanah kering sedangkan Bima mencatat suktur daun kepala secara teliti',
        durationSec: 38,
        pauseTimestampsMs: [
          160, 190, 175, 780, 840, 790, 260, 220, 890, 230, 200, 310, 950, 240,
          720, 210, 230, 670, 190, 280, 910, 220, 860, 250, 240,
        ],
      },
      fluent: {
        id: 'fluent',
        label: 'Bacaan Lancar (Kontrol Sesuai Usia)',
        badge: 'Kontrol Lancar',
        spokenTranscript:
          'Siswa kelas tiga mengikuti program praktik menanam bunga anggrek ungu di halaman perpustakaan Putri menyiram tanah kering sedangkan Bima mencatat struktur daun kelapa secara teliti',
        durationSec: 18,
        pauseTimestampsMs: [
          135, 155, 145, 210, 225, 215, 180, 170, 230, 165, 140, 195, 260, 175,
          205, 165, 180, 210, 155, 190, 240, 160, 205, 175, 185,
        ],
      },
    },
  },
];

export function getReadingPassagesByGrade(grade?: GradeLevel): PhonologicalPassage[] {
  if (!grade) return READING_PASSAGES;
  return READING_PASSAGES.filter((passage) => passage.grade === grade);
}

export function getReadingPassageById(id: string): PhonologicalPassage {
  return READING_PASSAGES.find((passage) => passage.id === id) ?? READING_PASSAGES[0];
}

export interface ReaderLessonPreset {
  id: string;
  subject: 'Bahasa Indonesia' | 'IPA / Sains SD';
  gradeLabel: string;
  title: string;
  text: string;
}

export const READER_LESSON_PRESETS: ReaderLessonPreset[] = [
  ...READING_PASSAGES.map((p) => ({
    id: p.id,
    subject: 'Bahasa Indonesia' as const,
    gradeLabel: `Kelas ${p.grade} SD`,
    title: p.title,
    text: p.text,
  })),
  {
    id: 'ipa-k2-daur-kupu',
    subject: 'IPA / Sains SD',
    gradeLabel: 'Kelas 2 SD',
    title: 'Daur Hidup Kupu-Kupu di Taman Bunga',
    text: 'Kupu-kupu berkembang biak mulai dari telur kecil yang menempel di bawah daun jeruk. Telur menetas menjadi ulat hijau yang gemar memakan pucuk daun segar setiap pagi. Setelah tumbuh besar, ulat berubah menjadi kepompong yang menggantung diam di dahan pohon. Beberapa hari kemudian, keluarlah kupu-kupu bersayap indah yang terbang menghisap nektar bunga.',
  },
  {
    id: 'ipa-k3-wujud-benda',
    subject: 'IPA / Sains SD',
    gradeLabel: 'Kelas 3 SD',
    title: 'Perubahan Wujud Benda di Sekitar Kita',
    text: 'Benda di lingkungan sekitar terbagi menjadi benda padat, benda cair, dan benda gas. Batu, buku tulis, dan penggaris kayu termasuk benda padat karena bentuknya selalu tetap. Air minum di dalam botol termasuk benda cair yang mengikuti bentuk wadahnya. Ketika ibu memasak air hingga mendidih, air berubah menjadi uap hangat yang bergerak bebas di udara.',
  },
];
