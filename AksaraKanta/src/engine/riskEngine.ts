import { ETHICAL_DISCLAIMER_TEXT } from '../data/initialData';
import type {
  AccommodationItem,
  HandwritingAnalysisResult,
  ReadingAnalysisResult,
  RiskAssessment,
  RiskLevel,
} from '../types';
import { HESITATION_THRESHOLD_MS } from './readingAnalyzer';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 65) return 'high';
  if (score >= 35) return 'moderate';
  return 'low';
}

function maxRiskLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  const rank: Record<RiskLevel, number> = { low: 0, moderate: 1, high: 2 };
  return rank[a] >= rank[b] ? a : b;
}

interface DomainEvaluation {
  score: number;
  risk: RiskLevel;
  reasons: string[];
  strengths: string[];
}

function evaluateDysgraphiaDomain(
  handwriting?: HandwritingAnalysisResult
): DomainEvaluation {
  if (!handwriting) {
    return {
      score: 0,
      risk: 'low',
      reasons: ['Skrining Tulisan belum dilakukan; skor disgrafia ditetapkan 0 (data belum tersedia).'],
      strengths: [],
    };
  }

  const reasons: string[] = [];
  const strengths: string[] = [];

  const reversalPoints = Math.min(45, Math.max(0, handwriting.mirrorReversalCount) * 15);
  const absDrift = Math.abs(handwriting.baselineDriftDeg);
  const driftPoints = Math.min(30, Math.round(Math.max(0, absDrift - 2) * 3));
  const spacingClamped = clamp(handwriting.spacingIrregularityIndex, 0, 100);
  const spacingPoints = Math.min(25, Math.round(spacingClamped * 0.25));

  if (handwriting.mirrorReversalCount > 0) {
    const pairInfo =
      handwriting.reversedPairs.length > 0
        ? ` (${handwriting.reversedPairs.join(', ')})`
        : '';
    reasons.push(
      `Disgrafia: Terdeteksi ${handwriting.mirrorReversalCount} indikasi pembalikan huruf cermin/letter reversal${pairInfo} (+${reversalPoints} poin).`
    );
  } else {
    strengths.push('Orientasi huruf cermin (b/d, p/q) pada tulisan tangan sudah konsisten.');
  }

  if (driftPoints >= 6) {
    reasons.push(
      `Disgrafia: Kemiringan baris tulisan (baseline drift) sebesar ${absDrift.toFixed(1)}° melampaui batas toleransi 2° (+${driftPoints} poin).`
    );
  } else {
    strengths.push('Kestabilan garis dasar (baseline) tulisan terjaga dengan baik.');
  }

  if (spacingPoints >= 8) {
    reasons.push(
      `Disgrafia: Anomali kerapatan spasi antarkata sebesar ${spacingClamped}/100 (+${spacingPoints} poin).`
    );
  }

  const score = clamp(reversalPoints + driftPoints + spacingPoints, 0, 100);
  const risk = scoreToRiskLevel(score);

  if (reasons.length === 0) {
    reasons.push(
      `Disgrafia: Pola keterbacaan visual-motorik berada pada rentang wajar (skor ${score}/100).`
    );
  }

  return { score, risk, reasons, strengths };
}

function evaluateDyslexiaDomain(reading?: ReadingAnalysisResult): DomainEvaluation {
  if (!reading) {
    return {
      score: 0,
      risk: 'low',
      reasons: ['Skrining Suara belum dilakukan; skor disleksia fonologis ditetapkan 0 (data belum tersedia).'],
      strengths: [],
    };
  }

  const reasons: string[] = [];
  const strengths: string[] = [];

  const accuracyDeficit = clamp(100 - reading.accuracyPercent, 0, 100);
  const accuracyPoints = Math.min(40, Math.round(accuracyDeficit * 0.9));
  const hesitationPoints = Math.min(25, Math.max(0, reading.hesitationCount) * 7);
  const transposedCount =
    reading.transposedCount ??
    reading.wordDiagnoses.filter((w) => w.status === 'transposed').length;
  const transpositionPoints = Math.min(25, transposedCount * 12);
  const repetitionPoints = Math.min(10, Math.max(0, reading.repetitionCount) * 5);

  if (accuracyPoints >= 8) {
    reasons.push(
      `Disleksia Fonologis: Akurasi baca nyaring ${reading.accuracyPercent}% (selisih ${accuracyDeficit.toFixed(1)}% dari target) (+${accuracyPoints} poin).`
    );
  } else {
    strengths.push(`Ketepatan dekode kata bacaan nyaring tinggi (${reading.accuracyPercent}%).`);
  }

  if (reading.hesitationCount > 0) {
    reasons.push(
      `Disleksia Fonologis: Ditemukan ${reading.hesitationCount} jeda keraguan >${HESITATION_THRESHOLD_MS}ms saat mengenali kata (+${hesitationPoints} poin).`
    );
  } else {
    strengths.push(`Irama membaca lancar tanpa jeda keraguan di atas ${HESITATION_THRESHOLD_MS}ms.`);
  }

  if (transposedCount > 0) {
    reasons.push(
      `Disleksia Fonologis: Terdeteksi ${transposedCount} transposisi fonem/suku kata atau huruf cermin (+${transpositionPoints} poin).`
    );
  }

  if (reading.repetitionCount > 0) {
    reasons.push(
      `Disleksia Fonologis: Terdapat ${reading.repetitionCount} pengulangan suku kata/kata (+${repetitionPoints} poin).`
    );
  }

  const score = clamp(
    accuracyPoints + hesitationPoints + transpositionPoints + repetitionPoints,
    0,
    100
  );
  const risk = scoreToRiskLevel(score);

  if (reasons.length === 0) {
    reasons.push(
      `Disleksia Fonologis: Kelancaran dan kesadaran fonologis sesuai tahapan kelas (skor ${score}/100).`
    );
  }

  return { score, risk, reasons, strengths };
}

type AssessmentSummaryInput = Pick<
  RiskAssessment,
  'dysgraphiaRisk' | 'dyslexiaRisk' | 'overallRisk' | 'dysgraphiaScore' | 'dyslexiaScore'
>;

export function generateAccommodations(
  assessment: AssessmentSummaryInput
): AccommodationItem[] {
  const hasDyslexiaNeed = assessment.dyslexiaRisk !== 'low';
  const hasDysgraphiaNeed = assessment.dysgraphiaRisk !== 'low';
  const isHighOverall = assessment.overallRisk === 'high';

  const items: AccommodationItem[] = [];

  // 1. Kategori: Penyajian Materi
  if (hasDyslexiaNeed) {
    items.push({
      id: 'materi-suku-kata-kbbi',
      domain: 'dyslexia',
      category: 'Penyajian Materi',
      priority: assessment.dyslexiaRisk,
      title: 'Teks Suku Kata Berwarna KBBI & Tipografi Nir-Kait',
      description:
        'Sajikan bahan bacaan dengan pemenggalan suku kata berwarna bergantian, spasi renggang, dan latar krem lembut untuk mencegah kepadatan visual.',
      classroomSteps: [
        'Aktifkan mode suku kata berwarna dan font Lexend/OpenDyslexic ukuran 18–22px pada Pembaca Adaptif.',
        'Gunakan bilah pemandu baca (reading ruler) agar fokus mata siswa tidak melompat antarbaris.',
        'Perkenalkan kosakata sulit terlebih dahulu secara lisan sebelum siswa membaca mandiri.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 5 & Pasal 8 (Akomodasi Penyajian Materi & Media Pembelajaran)',
    });
  }

  if (hasDysgraphiaNeed) {
    items.push({
      id: 'materi-bebas-salin-papan',
      domain: 'dysgraphia',
      category: 'Penyajian Materi',
      priority: assessment.dysgraphiaRisk,
      title: 'Kartu Jangkar Huruf Cermin (b/d, p/q) & Lembar Cetak Ringkas',
      description:
        'Kurangi beban menyalin teks panjang dari papan tulis dan pasang petunjuk visual arah perut huruf b/d serta p/q di sudut meja siswa.',
      classroomSteps: [
        'Berikan salinan materi cetak berjarak renggang sehingga siswa cukup menandai kata kunci.',
        'Tempelkan kartu mnemonik visual arah huruf b-d ("bibir-dada" atau ilustrasi ibu jari) di meja belajar.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 8 (Penyediaan Media Pembelajaran yang Aksesibel)',
    });
  }

  if (!hasDyslexiaNeed && !hasDysgraphiaNeed) {
    items.push({
      id: 'materi-universal-ramah-mata',
      domain: 'multimodal',
      category: 'Penyajian Materi',
      priority: 'low',
      title: 'Penyajian Bacaan Bertahap Sesuai Fase Kurikulum Merdeka',
      description:
        'Pertahankan tata letak bacaan rata kiri yang bersih dengan ilustrasi kontekstual agar minat baca tetap tumbuh.',
      classroomSteps: [
        'Gunakan teks kalimat pendek-menengah dengan kontras lembut ramah mata.',
        'Kaitkan teks bacaan dengan pengalaman konkret keseharian siswa.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 5 (Prinsip Desain Pembelajaran Inklusif)',
    });
  }

  // 2. Kategori: Evaluasi/Ujian
  if (hasDyslexiaNeed || hasDysgraphiaNeed) {
    items.push({
      id: 'ujian-waktu-dan-lisan',
      domain: hasDyslexiaNeed && hasDysgraphiaNeed ? 'multimodal' : hasDyslexiaNeed ? 'dyslexia' : 'dysgraphia',
      category: 'Evaluasi/Ujian',
      priority: isHighOverall ? 'high' : 'moderate',
      title: isHighOverall
        ? 'Perpanjangan Waktu Ujian 50%, Pembacaan Soal, & Respons Lisan'
        : 'Tambahan Waktu 25% & Toleransi Ejaan Non-Substansi',
      description:
        'Sesuaikan tata cara penilaian agar mengukur pemahaman konsep, bukan menghukum hambatan mekanis mengeja atau menulis tangan.',
      classroomSteps: [
        'Bacakan instruksi soal secara jelas sebelum siswa mulai mengerjakan.',
        'Izinkan siswa menjawab soal uraian secara lisan/rekaman suara bila kelelahan menulis.',
        'Hindari pengurangan nilai akibat huruf terbalik (b/d, p/q) pada mata pelajaran IPAS/Matematika.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 9 (Penyesuaian Waktu & Cara Evaluasi Hasil Belajar)',
    });
  } else {
    items.push({
      id: 'ujian-instruksi-bertahap',
      domain: 'multimodal',
      category: 'Evaluasi/Ujian',
      priority: 'low',
      title: 'Format Soal Ringkas Satu Instruksi per Butir',
      description:
        'Pastikan lembar evaluasi kelas awal SD menggunakan kalimat perintah tunggal yang lugas.',
      classroomSteps: [
        'Cetak lembar soal dengan jarak antarbaris minimal 1,5 spasi.',
        'Kombinasikan penilaian tertulis singkat dengan unjuk kerja lisan.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 9 (Fleksibilitas Penilaian Sesuai Kebutuhan Peserta Didik)',
    });
  }

  // 3. Kategori: Pendampingan Kelas
  if (hasDysgraphiaNeed) {
    items.push({
      id: 'kelas-buku-garis-tiga-warna',
      domain: 'dysgraphia',
      category: 'Pendampingan Kelas',
      priority: assessment.dysgraphiaRisk,
      title: 'Buku Garis Dasar Tebal (Baseline Anchor) & Ergonomi Pensil',
      description:
        'Stabilkan orientasi spasial baris dan kurangi ketegangan motorik halus tangan saat latihan menulis di kelas.',
      classroomSteps: [
        'Sediakan kertas bergaris tiga zona (langit-rumput-tanah) untuk menahan baseline drift.',
        'Gunakan penyangga genggaman pensil (pencil grip segitiga) dan beri jeda peregangan jari tiap 10 menit.',
        'Tempatkan tempat duduk siswa menghadap langsung ke papan tulis tanpa sudut miring.',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 7 (Pendampingan Proses & Penataan Lingkungan Kelas)',
    });
  }

  if (hasDyslexiaNeed || !hasDysgraphiaNeed) {
    items.push({
      id: 'kelas-multisensori-fonem',
      domain: hasDyslexiaNeed ? 'dyslexia' : 'multimodal',
      category: 'Pendampingan Kelas',
      priority: hasDyslexiaNeed ? assessment.dyslexiaRisk : 'low',
      title: hasDyslexiaNeed
        ? 'Pendampingan Multisensori VAKT (Visual-Auditori-Kinestetik-Taktil)'
        : 'Pendampingan Membaca Nyaring Kelompok Kecil yang Suportif',
      description:
        'Bangun hubungan bunyi-huruf secara konkret tanpa mempermalukan siswa dengan meminta membaca mendadak di depan kelas.',
      classroomSteps: [
        'Hindari menunjuk siswa membaca keras secara tiba-tiba tanpa waktu pratinjau teks.',
        'Latih penggabungan suku kata sambil mengetuk meja per ketukan suku kata (clapping syllables).',
      ],
      regulationRef:
        'Permendikbudristek No. 48 Tahun 2023 Pasal 7 (Dukungan Pedagogis Individual di Kelas)',
    });
  }

  // 4. Kategori: Latihan di Rumah
  items.push({
    id: 'rumah-echo-reading-multisensori',
    domain: 'multimodal',
    category: 'Latihan di Rumah',
    priority: isHighOverall ? 'high' : hasDyslexiaNeed || hasDysgraphiaNeed ? 'moderate' : 'low',
    title:
      hasDyslexiaNeed || hasDysgraphiaNeed
        ? 'Echo Reading 10 Menit & Menulis Taktil Tanpa Tekanan'
        : 'Kebiasaan Membaca Bersama Keluarga 10 Menit Setiap Hari',
    description:
      'Selaraskan dukungan orang tua di rumah melalui aktivitas literasi pendek yang hangat, terstruktur, dan bebas kritik keras.',
    classroomSteps: [
      'Terapkan teknik baca bergantian (orang tua membaca satu kalimat sambil menunjuk suku kata, anak menirukan).',
      'Latih bentuk huruf b/d dan p/q secara taktil (menulis dengan jari di atas nampan pasir/tepung atau plastisin).',
      ...(isHighOverall
        ? [
            'Diskusikan hasil observasi ini bersama Unit Layanan Disabilitas (ULD) atau psikolog tumbuh kembang anak.',
          ]
        : ['Beri pujian spesifik atas ketekunan anak, bukan semata kecepatan membaca.']),
    ],
    regulationRef:
      'Permendikbudristek No. 48 Tahun 2023 Pasal 12 (Kolaborasi Satuan Pendidikan, Orang Tua, & Layanan Ahli)',
  });

  const priorityRank: Record<RiskLevel, number> = { high: 3, moderate: 2, low: 1 };
  return items.sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);
}

export function computeRiskAssessment(
  handwriting?: HandwritingAnalysisResult,
  reading?: ReadingAnalysisResult
): RiskAssessment {
  const studentId = handwriting?.studentId ?? reading?.studentId ?? 'anonymous';
  const dysgraphia = evaluateDysgraphiaDomain(handwriting);
  const dyslexia = evaluateDyslexiaDomain(reading);

  let compositeScore: number;
  if (handwriting && reading) {
    const peak = Math.max(dysgraphia.score, dyslexia.score);
    const secondary = Math.min(dysgraphia.score, dyslexia.score);
    compositeScore = clamp(Math.round(peak * 0.75 + secondary * 0.25), 0, 100);
  } else if (handwriting) {
    compositeScore = dysgraphia.score;
  } else if (reading) {
    compositeScore = dyslexia.score;
  } else {
    compositeScore = 0;
  }

  const overallRisk = maxRiskLevel(
    maxRiskLevel(dysgraphia.risk, dyslexia.risk),
    scoreToRiskLevel(compositeScore)
  );

  const rationale = [...dysgraphia.reasons, ...dyslexia.reasons];
  const studentStrengths =
    dysgraphia.strengths.length + dyslexia.strengths.length > 0
      ? [...dysgraphia.strengths, ...dyslexia.strengths]
      : ['Siswa siap mengikuti eksplorasi baca-tulis bertahap yang suportif.'];

  const accommodations = generateAccommodations({
    dysgraphiaRisk: dysgraphia.risk,
    dyslexiaRisk: dyslexia.risk,
    overallRisk,
    dysgraphiaScore: dysgraphia.score,
    dyslexiaScore: dyslexia.score,
  });

  return {
    studentId,
    evaluatedAt: new Date().toISOString(),
    dysgraphiaRisk: dysgraphia.risk,
    dysgraphiaScore: dysgraphia.score,
    dyslexiaRisk: dyslexia.risk,
    dyslexiaScore: dyslexia.score,
    overallRisk,
    combinedPriority: overallRisk,
    compositeScore,
    rationale,
    keyObservations: rationale,
    studentStrengths,
    accommodations,
    specialistReferralSuggested: overallRisk === 'high',
    ethicalDisclaimer: ETHICAL_DISCLAIMER_TEXT,
  };
}
