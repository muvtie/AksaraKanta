import type {
  AccommodationItem,
  ReaderSettings,
  StudentProfile,
} from '../types';

export const ETHICAL_DISCLAIMER_TEXT =
  'Instrumen Skrining Awal Pedagogis & Akomodasi Belajar — Bukan Diagnosis Medis Pengganti Psikolog/Dokter.';

export const INITIAL_STUDENTS: StudentProfile[] = [
  {
    id: 'siswa-1-naufal',
    name: 'Naufal Pratama',
    age: 7,
    grade: 1,
    schoolName: 'SDN Sukamaju 01 Bandung',
    teacherNotes: 'Sering tertukar huruf b dan d saat menyalin dari papan tulis.',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'siswa-2-kirana',
    name: 'Kirana Putri Maharani',
    age: 8,
    grade: 2,
    schoolName: 'SDN Sukamaju 01 Bandung',
    teacherNotes: 'Lancar bercerita lisan, namun ragu saat mengeja kata berimbuhan.',
    createdAt: '2026-11-18T08:30:00.000Z',
  },
  {
    id: 'siswa-3-bima',
    name: 'Bima Saputra',
    age: 9,
    grade: 3,
    schoolName: 'SDN Cibiru 04 Bandung',
    teacherNotes: 'Baris tulisan cenderung menurun di buku polos tanpa garis bantu.',
    createdAt: '2026-11-20T09:15:00.000Z',
  },
];

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontFamily: 'lexend',
  fontSizePx: 22,
  lineHeight: 1.9,
  letterSpacingEm: 0.06,
  wordSpacingEm: 0.16,
  syllableColoring: true,
  mirrorLetterHighlight: true,
  readingRulerEnabled: true,
  rulerHeightPx: 48,
  paperTheme: 'cream',
  ttsRate: 0.7,
};

export const PERMENDIKBUD_ACCOMMODATIONS: AccommodationItem[] = [
  {
    id: 'akomodasi-materi-suku-kata',
    domain: 'dyslexia',
    category: 'Penyajian Materi',
    priority: 'moderate',
    title: 'Lembar Baca Suku Kata Berwarna & Penanda Baris',
    description:
      'Sajikan teks pelajaran dalam potongan suku kata berpola KBBI dengan kertas krem redup silau serta penggaris pemandu baris.',
    classroomSteps: [
      'Gunakan font nir-kait ramah baca (Lexend/OpenDyslexic) ukuran minimal 16–20pt.',
      'Berikan jendela baca (reading ruler) untuk mencegah lompatan baris vertikal.',
      'Tandai pasangan huruf cermin (b/d, p/q) dengan petunjuk warna konsisten.',
    ],
    regulationRef:
      'Permendikbudristek No. 48 Tahun 2023 Pasal 5 & Pasal 8 (Penyediaan Media Pembelajaran Adaptif)',
  },
  {
    id: 'akomodasi-kelas-buku-bergaris',
    domain: 'dysgraphia',
    category: 'Pendampingan Kelas',
    priority: 'moderate',
    title: 'Kertas Garis Tiga Warna & Pengurangan Beban Salin Papan',
    description:
      'Bantu orientasi spasial tulisan tangan melalui garis dasar tebal dan hindari tugas menyalin teks panjang secara terburu-buru.',
    classroomSteps: [
      'Gunakan buku bergaris batas atas-tengah-bawah yang tegas (baseline anchor).',
      'Bagikan ringkasan materi cetak agar siswa fokus memahami isi, bukan mengejar salinan.',
      'Sediakan grip pensil ergonomis segitiga untuk mengurangi kelelahan motorik halus.',
    ],
    regulationRef:
      'Permendikbudristek No. 48 Tahun 2023 Pasal 7 (Fleksibilitas Proses Pembelajaran)',
  },
  {
    id: 'akomodasi-ujian-lisan',
    domain: 'multimodal',
    category: 'Evaluasi/Ujian',
    priority: 'high',
    title: 'Tambahan Waktu 50% & Opsi Respons Lisan/Audio',
    description:
      'Pastikan asesmen mengukur penguasaan konsep siswa, bukan menghukum hambatan mekanis mengeja atau menulis.',
    classroomSteps: [
      'Berikan perpanjangan waktu pengerjaan soal dan bacakan instruksi soal secara lisan.',
      'Izinkan siswa menjawab pertanyaan uraian secara lisan atau rekaman suara.',
      'Jangan mengurangi nilai mata pelajaran non-bahasa akibat salah eja huruf terbalik.',
    ],
    regulationRef:
      'Permendikbudristek No. 48 Tahun 2023 Pasal 9 (Penyesuaian Tata Cara Penilaian)',
  },
  {
    id: 'akomodasi-rumah-membaca-berpasangan',
    domain: 'multimodal',
    category: 'Latihan di Rumah',
    priority: 'low',
    title: 'Rutinitas Membaca Berpasangan 10 Menit Tanpa Tekanan',
    description:
      'Libatkan orang tua dalam sesi membaca nyaring bergantian yang hangat untuk membangun kepercayaan diri anak.',
    classroomSteps: [
      'Terapkan teknik echo reading: orang tua membaca satu kalimat, anak menirukan sambil menunjuk suku kata.',
      'Beri apresiasi atas usaha anak sebelum mengoreksi salah ucap secara lembut.',
      'Konsultasikan ke psikolog pendidikan/tumbuh kembang bila hambatan menetap > 6 bulan.',
    ],
    regulationRef:
      'Permendikbudristek No. 48 Tahun 2023 Pasal 12 (Kemitraan Satuan Pendidikan & Keluarga)',
  },
];
