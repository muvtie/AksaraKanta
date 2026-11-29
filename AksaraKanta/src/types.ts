export type AppView =
  | 'home'
  | 'handwriting'
  | 'reading'
  | 'reader'
  | 'dashboard';

export type GradeLevel = 1 | 2 | 3;

export type RiskLevel = 'low' | 'moderate' | 'high';

export interface StudentProfile {
  id: string;
  name: string;
  age: number;
  grade: GradeLevel;
  schoolName: string;
  teacherNotes?: string;
  createdAt: string;
}

/** Koordinat bounding box ternormalisasi [ymin, xmin, ymax, xmax] pada skala 0–1000. */
export type NormalizedBox2D = [number, number, number, number];

export type HandwritingAnomalyType =
  | 'letter_reversal'
  | 'baseline_drift'
  | 'spacing_anomaly'
  | 'letter_omission'
  | 'inconsistent_size';

export type VisionModeBadge =
  | 'Mode Live Gemini Vision AI'
  | 'Mode Simulasi Terkurasi';

export interface HandwritingFinding {
  id: string;
  type: HandwritingAnomalyType;
  label: string;
  detail: string;
  severity: RiskLevel;
  confidence: number;
  box2d: NormalizedBox2D;
  targetToken?: string;
  writtenToken?: string;
  examples?: string[];
}

export interface HandwritingAnalysisResult {
  id: string;
  studentId: string;
  sampleId?: string;
  analyzedAt: string;
  mode: 'vision_ai' | 'simulation';
  sourceBadge: VisionModeBadge;
  imageDataUrl?: string;
  extractedText: string;
  expectedText?: string;
  mirrorReversalCount: number;
  reversedPairs: string[];
  baselineDriftDeg: number;
  spacingIrregularityIndex: number;
  dysgraphiaScore: number;
  riskLevel: RiskLevel;
  findings: HandwritingFinding[];
  pedagogicalSummary: string;
}

export type ReadingWordStatus =
  | 'correct'
  | 'omitted'
  | 'substituted'
  | 'transposed'
  | 'repeated';

export interface ReadingWordDiagnosis {
  wordIndex: number;
  targetWord: string;
  spokenWord: string;
  pauseBeforeMs: number;
  isHesitant: boolean;
  status: ReadingWordStatus;
  note?: string;
}

export interface ReadingAnalysisResult {
  id: string;
  studentId: string;
  passageId: string;
  analyzedAt: string;
  mode: 'audio_ai' | 'simulation' | 'deterministic';
  durationSeconds: number;
  wpm: number;
  wordsPerMinute: number;
  accuracyPercent: number;
  /** Jumlah jeda keraguan > 600ms */
  hesitationCount: number;
  averagePauseMs: number;
  longestPauseMs: number;
  repetitionCount: number;
  transposedCount: number;
  omittedCount: number;
  substitutedCount: number;
  verbatimErrorCount: number;
  difficultWords: string[];
  phonologicalScore: number;
  riskLevel: RiskLevel;
  wordDiagnoses: ReadingWordDiagnosis[];
  verbatimTranscript: string;
  pedagogicalSummary: string;
}

export type AccommodationCategory =
  | 'Penyajian Materi'
  | 'Evaluasi/Ujian'
  | 'Pendampingan Kelas'
  | 'Latihan di Rumah';

export interface AccommodationItem {
  id: string;
  domain: 'dyslexia' | 'dysgraphia' | 'multimodal';
  category: AccommodationCategory;
  priority: RiskLevel;
  title: string;
  description: string;
  classroomSteps: string[];
  regulationRef: string;
}

export interface RiskAssessment {
  studentId: string;
  evaluatedAt: string;
  dysgraphiaRisk: RiskLevel;
  dysgraphiaScore: number;
  dyslexiaRisk: RiskLevel;
  dyslexiaScore: number;
  overallRisk: RiskLevel;
  combinedPriority: RiskLevel;
  compositeScore: number;
  rationale: string[];
  keyObservations: string[];
  studentStrengths: string[];
  accommodations: AccommodationItem[];
  specialistReferralSuggested: boolean;
  ethicalDisclaimer: string;
}

export type ReaderFontFamily = 'standard' | 'lexend' | 'opendyslexic';

export type ReaderPaperTheme =
  | 'cream'
  | 'pastel_yellow'
  | 'soft_mint'
  | 'standard_white';

export interface ReaderSettings {
  fontFamily: ReaderFontFamily;
  fontSizePx: number;
  lineHeight: number;
  letterSpacingEm: number;
  wordSpacingEm: number;
  syllableColoring: boolean;
  mirrorLetterHighlight: boolean;
  readingRulerEnabled: boolean;
  rulerHeightPx: number;
  paperTheme: ReaderPaperTheme;
  ttsRate: number;
}

export interface CurriculumPassage {
  id: string;
  grade: GradeLevel;
  phase: 'Fase A' | 'Fase B';
  title: string;
  topic: string;
  phoneticFocus: string[];
  targetWpmRange: [number, number];
  text: string;
}
