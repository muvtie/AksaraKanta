import type {
  HandwritingFinding,
  NormalizedBox2D,
  RiskLevel,
} from '../types';

export type HandwritingSampleId =
  | 'sample-a-budi'
  | 'sample-b-siti'
  | 'sample-c-raka';

export interface WordPlacement {
  text: string;
  x: number;
  y: number;
  rotateDeg?: number;
  fontSize?: number;
  letterSpacing?: number;
}

export interface HandwritingSamplePreset {
  id: HandwritingSampleId;
  code: 'Sampel A' | 'Sampel B' | 'Sampel C';
  studentCaseName: string;
  badgeLabel: string;
  expectedRisk: RiskLevel;
  description: string;
  targetText: string;
  writtenText: string;
  imageDataUrl: string;
  curatedMetrics: {
    mirrorReversalCount: number;
    reversedPairs: string[];
    baselineDriftDeg: number;
    spacingIrregularityIndex: number;
  };
  curatedFindings: HandwritingFinding[];
  curatedSummary: string;
}

const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 600;

function normBox(
  xPx: number,
  yTopPx: number,
  widthPx: number,
  heightPx: number
): NormalizedBox2D {
  const ymin = Math.round((yTopPx / CANVAS_HEIGHT) * 1000);
  const xmin = Math.round((xPx / CANVAS_WIDTH) * 1000);
  const ymax = Math.round(((yTopPx + heightPx) / CANVAS_HEIGHT) * 1000);
  const xmax = Math.round(((xPx + widthPx) / CANVAS_WIDTH) * 1000);
  return [
    Math.max(0, Math.min(1000, ymin)),
    Math.max(0, Math.min(1000, xmin)),
    Math.max(0, Math.min(1000, ymax)),
    Math.max(0, Math.min(1000, xmax)),
  ];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Menghasilkan gambar lembar buku tulis bergaris SD (data URL SVG) bergaya goresan pensil grafit 2B.
 */
export function generateNotebookSampleDataUrl(options: {
  headerLabel: string;
  dateLabel: string;
  words: WordPlacement[];
  driftGuideLine?: { x1: number; y1: number; x2: number; y2: number };
}): string {
  const ruledLinesY = [160, 240, 320, 400, 480, 540];

  const ruledLinesSvg = ruledLinesY
    .map(
      (y) =>
        `<line x1="0" y1="${y}" x2="${CANVAS_WIDTH}" y2="${y}" stroke="#BFD6EA" stroke-width="1.6" />`
    )
    .join('\n');

  const wordsSvg = options.words
    .map((w) => {
      const size = w.fontSize ?? 40;
      const rotate = w.rotateDeg
        ? ` transform="rotate(${w.rotateDeg} ${w.x} ${w.y})"`
        : '';
      const spacing =
        w.letterSpacing !== undefined
          ? ` letter-spacing="${w.letterSpacing}"`
          : ' letter-spacing="1.2"';
      return `<text x="${w.x}" y="${w.y}" font-family="'Comic Sans MS', 'Lexend', cursive, sans-serif" font-size="${size}" font-weight="500" fill="#2E3A4D" opacity="0.91"${spacing}${rotate}>${escapeXml(
        w.text
      )}</text>`;
    })
    .join('\n');

  const driftSvg = options.driftGuideLine
    ? `<line x1="${options.driftGuideLine.x1}" y1="${options.driftGuideLine.y1}" x2="${options.driftGuideLine.x2}" y2="${options.driftGuideLine.y2}" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="6 6" opacity="0.55" />`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" viewBox="0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}">
  <defs>
    <filter id="pencil-stroke" x="-2%" y="-5%" width="104%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <linearGradient id="paper-shade" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FCF9F2" />
      <stop offset="100%" stop-color="#F5EFE2" />
    </linearGradient>
  </defs>

  <rect width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" fill="url(#paper-shade)" />
  <rect x="0" y="0" width="28" height="${CANVAS_HEIGHT}" fill="#EAE2D0" opacity="0.7" />
  <circle cx="14" cy="120" r="5.5" fill="#FDFBF7" stroke="#CBD5E1" stroke-width="1" />
  <circle cx="14" cy="300" r="5.5" fill="#FDFBF7" stroke="#CBD5E1" stroke-width="1" />
  <circle cx="14" cy="480" r="5.5" fill="#FDFBF7" stroke="#CBD5E1" stroke-width="1" />

  <line x1="0" y1="96" x2="${CANVAS_WIDTH}" y2="96" stroke="#E08E9B" stroke-width="2.2" />
  <line x1="0" y1="101" x2="${CANVAS_WIDTH}" y2="101" stroke="#E08E9B" stroke-width="1" />
  ${ruledLinesSvg}

  <line x1="92" y1="0" x2="92" y2="${CANVAS_HEIGHT}" stroke="#E08E9B" stroke-width="1.8" />
  <line x1="97" y1="0" x2="97" y2="${CANVAS_HEIGHT}" stroke="#E08E9B" stroke-width="1" />

  <text x="122" y="64" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" fill="#64748B" font-weight="600">${escapeXml(
    options.headerLabel
  )}</text>
  <rect x="720" y="34" width="242" height="44" rx="6" fill="none" stroke="#E08E9B" stroke-width="1.2" />
  <text x="734" y="61" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" fill="#64748B">${escapeXml(
    options.dateLabel
  )}</text>

  ${driftSvg}
  <g filter="url(#pencil-stroke)">
    ${wordsSvg}
  </g>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DICTATION_PRESETS: Array<{
  id: string;
  gradeLabel: string;
  sentence: string;
}> = [
  {
    id: 'preset-budi',
    gradeLabel: 'Kelas 2 SD (Fokus b/d & p/q)',
    sentence: 'ibu pergi ke pasar membeli buku baru',
  },
  {
    id: 'preset-siti',
    gradeLabel: 'Kelas 2 SD (Fokus Spasi & Vokal)',
    sentence: 'siti suka makan buah pepaya manis',
  },
  {
    id: 'preset-dodi',
    gradeLabel: 'Kelas 1 SD (Kalimat Pendek)',
    sentence: 'dodi bawa bola biru di dada',
  },
  {
    id: 'preset-bima',
    gradeLabel: 'Kelas 3 SD (Kluster & Digraf)',
    sentence: 'putri menyiram bunga segar di kebun praktik',
  },
];

export const HANDWRITING_SAMPLES: HandwritingSamplePreset[] = [
  {
    id: 'sample-a-budi',
    code: 'Sampel A',
    studentCaseName: 'Kasus Budi (Kelas 2 SD)',
    badgeLabel: 'Risiko Tinggi',
    expectedRisk: 'high',
    description:
      'Pembalikan huruf cermin b↔d dan p↔q berulang, garis dasar miring menurun (baseline drift), serta spasi acak.',
    targetText: 'ibu pergi ke pasar membeli buku baru',
    writtenText: 'idu perqi ke dasap membeli duku daru',
    imageDataUrl: generateNotebookSampleDataUrl({
      headerLabel: 'Latihan Dikte — Budi (Kelas 2A)',
      dateLabel: 'Tgl: 29 Nov • Hal. 04',
      driftGuideLine: { x1: 120, y1: 234, x2: 675, y2: 276 },
      words: [
        { text: 'idu', x: 125, y: 234, rotateDeg: 2 },
        { text: 'perqi', x: 234, y: 245, rotateDeg: 3.5 },
        { text: 'ke', x: 468, y: 258, rotateDeg: 4 },
        { text: 'dasap', x: 528, y: 274, rotateDeg: 5 },
        { text: 'membeli', x: 128, y: 396, rotateDeg: 2.5 },
        { text: 'duku', x: 326, y: 414, rotateDeg: 4 },
        { text: 'daru', x: 530, y: 432, rotateDeg: 5 },
      ],
    }),
    curatedMetrics: {
      mirrorReversalCount: 5,
      reversedPairs: ['b/d', 'p/q'],
      baselineDriftDeg: 10.5,
      spacingIrregularityIndex: 74,
    },
    curatedFindings: [
      {
        id: 'budi-rev-1',
        type: 'letter_reversal',
        label: "Huruf b → d ('idu')",
        detail:
          "Pembalikan huruf b → d pada kata 'idu' (target: 'ibu'). Arah lengkung perut huruf berbalik ke kiri.",
        severity: 'high',
        confidence: 0.96,
        box2d: normBox(118, 190, 86, 58),
        targetToken: 'ibu',
        writtenToken: 'idu',
      },
      {
        id: 'budi-rev-2',
        type: 'letter_reversal',
        label: "Huruf g/p → q ('perqi')",
        detail:
          "Pertukaran orientasi ekor huruf ke bentuk cermin 'q' pada kata 'perqi' (target: 'pergi').",
        severity: 'high',
        confidence: 0.93,
        box2d: normBox(226, 202, 134, 62),
        targetToken: 'pergi',
        writtenToken: 'perqi',
      },
      {
        id: 'budi-space-1',
        type: 'spacing_anomaly',
        label: "Spasi Renggang–Rapat ('perqi   ke dasap')",
        detail:
          "Jarak antarkata melebar berlebihan setelah 'perqi' lalu menyempit drastis sebelum 'dasap'.",
        severity: 'moderate',
        confidence: 0.9,
        box2d: normBox(356, 212, 174, 64),
      },
      {
        id: 'budi-rev-3',
        type: 'letter_reversal',
        label: "Pembalikan p → d ('dasap')",
        detail:
          "Pembalikan konsonan awal p → d dan penutupan konsonan akhir pada kata 'dasap' (target: 'pasar').",
        severity: 'high',
        confidence: 0.92,
        box2d: normBox(520, 228, 152, 62),
        targetToken: 'pasar',
        writtenToken: 'dasap',
      },
      {
        id: 'budi-drift-1',
        type: 'baseline_drift',
        label: 'Kemiringan Baris +10.5° (Baseline Drift)',
        detail:
          'Baris tulisan menurun konsisten menjauhi garis biru buku tulis dari kiri ke kanan sebesar ~10.5°.',
        severity: 'high',
        confidence: 0.94,
        box2d: normBox(114, 192, 566, 102),
      },
      {
        id: 'budi-rev-4',
        type: 'letter_reversal',
        label: "Huruf b → d ('duku')",
        detail:
          "Pembalikan huruf cermin b → d pada kata 'duku' (target: 'buku'), berdekatan terlalu rapat dengan kata sebelumnya.",
        severity: 'high',
        confidence: 0.95,
        box2d: normBox(318, 368, 122, 60),
        targetToken: 'buku',
        writtenToken: 'duku',
      },
      {
        id: 'budi-rev-5',
        type: 'letter_reversal',
        label: "Huruf b → d ('daru')",
        detail:
          "Pembalikan huruf cermin b → d berulang pada kata 'daru' (target: 'baru') disertai jeda spasi lebar.",
        severity: 'high',
        confidence: 0.95,
        box2d: normBox(522, 388, 122, 60),
        targetToken: 'baru',
        writtenToken: 'daru',
      },
    ],
    curatedSummary:
      'Terdeteksi pola kuat indikasi disgrafia visual-spasial: 5 pembalikan huruf cermin (b↔d, p↔q), kemiringan garis dasar 10.5°, dan ketidakteraturan spasi antarkata. Disarankan penggunaan buku bergaris tiga warna serta kartu jangkar arah huruf b-d.',
  },
  {
    id: 'sample-b-siti',
    code: 'Sampel B',
    studentCaseName: 'Kasus Siti (Kelas 2 SD)',
    badgeLabel: 'Risiko Sedang',
    expectedRisk: 'moderate',
    description:
      'Penggabungan spasi antarkata (word crowding), ukuran tinggi huruf naik-turun, dan 1 vokal terlewat.',
    targetText: 'siti suka makan buah pepaya manis',
    writtenText: 'siti sukamakan buah pepya manis',
    imageDataUrl: generateNotebookSampleDataUrl({
      headerLabel: 'Latihan Dikte — Siti (Kelas 2A)',
      dateLabel: 'Tgl: 29 Nov • Hal. 05',
      words: [
        { text: 'siti', x: 125, y: 238, fontSize: 37 },
        { text: 'suka', x: 222, y: 241, fontSize: 45, letterSpacing: 0.4 },
        { text: 'makan', x: 332, y: 244, fontSize: 34, letterSpacing: 0.6 },
        { text: 'buah', x: 512, y: 256, fontSize: 42, rotateDeg: 3 },
        { text: 'pepya', x: 128, y: 402, fontSize: 38 },
        { text: 'ma', x: 306, y: 398, fontSize: 47 },
        { text: 'nis', x: 382, y: 401, fontSize: 33 },
      ],
    }),
    curatedMetrics: {
      mirrorReversalCount: 0,
      reversedPairs: [],
      baselineDriftDeg: 7.5,
      spacingIrregularityIndex: 76,
    },
    curatedFindings: [
      {
        id: 'siti-space-1',
        type: 'spacing_anomaly',
        label: "Penggabungan Kata ('sukamakan')",
        detail:
          "Word crowding: tidak ada batas spasi yang jelas antara kata 'suka' dan 'makan' sehingga menyatu.",
        severity: 'moderate',
        confidence: 0.94,
        box2d: normBox(214, 194, 256, 62),
        targetToken: 'suka makan',
        writtenToken: 'sukamakan',
      },
      {
        id: 'siti-drift-1',
        type: 'baseline_drift',
        label: "Pergeseran Garis Dasar ('buah')",
        detail:
          "Kata 'buah' turun ~7.5° melewati garis dasar buku tulis saat tangan bergerak ke sisi kanan halaman.",
        severity: 'moderate',
        confidence: 0.87,
        box2d: normBox(502, 212, 126, 58),
        targetToken: 'buah',
        writtenToken: 'buah',
      },
      {
        id: 'siti-omit-1',
        type: 'letter_omission',
        label: "Huruf Terlewat ('pepya')",
        detail:
          "Penghilangan vokal tengah 'a' pada kata 'pepya' (target: 'pepaya') saat menyalin cepat.",
        severity: 'moderate',
        confidence: 0.91,
        box2d: normBox(120, 358, 144, 62),
        targetToken: 'pepaya',
        writtenToken: 'pepya',
      },
      {
        id: 'siti-size-1',
        type: 'inconsistent_size',
        label: "Ukuran Huruf Tidak Seragam ('manis')",
        detail:
          "Proporsi tinggi suku kata awal 'ma' jauh lebih besar dibandingkan akhiran 'nis' pada satu kata yang sama.",
        severity: 'low',
        confidence: 0.86,
        box2d: normBox(298, 350, 152, 62),
        targetToken: 'manis',
        writtenToken: 'manis',
      },
    ],
    curatedSummary:
      'Orientasi huruf cermin sudah tepat (0 reversal), namun terlihat penggabungan spasi antarkata (word crowding), ukuran huruf fluktuatif, dan 1 vokal terlewat. Disarankan latihan penanda jarak satu jari antarkata.',
  },
  {
    id: 'sample-c-raka',
    code: 'Sampel C',
    studentCaseName: 'Kasus Raka (Kelas 2 SD)',
    badgeLabel: 'Sesuai Usia',
    expectedRisk: 'low',
    description:
      'Tulisan rapi di atas garis buku, jarak antarkata konsisten, dan orientasi huruf b/d serta p/g akurat (kontrol negatif).',
    targetText: 'ibu pergi ke pasar membeli buku baru',
    writtenText: 'ibu pergi ke pasar membeli buku baru',
    imageDataUrl: generateNotebookSampleDataUrl({
      headerLabel: 'Latihan Dikte — Raka (Kelas 2A)',
      dateLabel: 'Tgl: 29 Nov • Hal. 06',
      words: [
        { text: 'ibu', x: 126, y: 238, fontSize: 39 },
        { text: 'pergi', x: 228, y: 238, fontSize: 39 },
        { text: 'ke', x: 374, y: 238, fontSize: 39 },
        { text: 'pasar', x: 454, y: 239, fontSize: 39 },
        { text: 'membeli', x: 126, y: 398, fontSize: 39 },
        { text: 'buku', x: 334, y: 398, fontSize: 39 },
        { text: 'baru', x: 472, y: 399, fontSize: 39 },
      ],
    }),
    curatedMetrics: {
      mirrorReversalCount: 0,
      reversedPairs: [],
      baselineDriftDeg: 1.2,
      spacingIrregularityIndex: 10,
    },
    curatedFindings: [],
    curatedSummary:
      'Perkembangan motorik halus tulisan sesuai tahapan usia Kelas 2 SD: posisi huruf stabil di garis dasar, spasi antarkata teratur, dan tidak ditemukan pembalikan huruf cermin.',
  },
];

export function getHandwritingSampleById(
  sampleId?: string
): HandwritingSamplePreset | undefined {
  if (!sampleId) return undefined;
  return HANDWRITING_SAMPLES.find((sample) => sample.id === sampleId);
}
