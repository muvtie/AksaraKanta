import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdaptiveReader } from './components/AdaptiveReader';
import { CelebrationToast, type CelebrationMessage } from './components/CelebrationToast';
import type { ComparisonViewMode } from './components/AdaptiveTextCanvas';
import { EthicalFooter } from './components/EthicalFooter';
import { HandwritingScreener } from './components/HandwritingScreener';
import { HomeView } from './components/HomeView';
import { KantaGuide } from './components/KantaGuide';
import { applyStoredTextScale } from './components/TextSizeControl';
import type { JudgeDemoStep } from './components/JudgeDemoBar';
import { Navbar } from './components/Navbar';
import { ReadingScreener } from './components/ReadingScreener';
import { TeacherDashboard } from './components/TeacherDashboard';
import { HANDWRITING_SAMPLES } from './data/handwritingSamples';
import { READING_PASSAGES } from './data/readingPassages';
import { analyzeReading } from './engine/readingAnalyzer';
import { buildCuratedFallbackResult } from './services/visionService';
import {
  createAndSelectStudent,
  loadClassroomStore,
  resetClassroomStore,
  saveHandwritingToStore,
  saveReadingToStore,
  selectActiveStudent,
  toggleStudentAccommodation,
  type ClassroomStoreState,
  type CreateStudentInput,
} from './storage/studentStore';
import type {
  AppView,
  HandwritingAnalysisResult,
  ReadingAnalysisResult,
} from './types';
import { readLocalJson, writeLocalJson } from './utils/speak';

const BUDI_STUDENT_ID = 'hn-2b-budi';
const JOURNEY_KEY = 'aksarakanta_journey_v1';
const SHOW_GUIDE_KEY = 'aksarakanta_show_guide_v1';

type JourneyVisits = Record<string, AppView[]>;

export function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [store, setStore] = useState<ClassroomStoreState>(() =>
    loadClassroomStore()
  );
  const [forcedComparisonMode, setForcedComparisonMode] = useState<
    { mode: ComparisonViewMode; nonce: number } | undefined
  >(undefined);

  const [journeyVisits, setJourneyVisits] = useState<JourneyVisits>(() =>
    readLocalJson<JourneyVisits>(JOURNEY_KEY, {})
  );
  const [showGuide, setShowGuide] = useState<boolean>(() =>
    readLocalJson<boolean>(SHOW_GUIDE_KEY, true)
  );
  const [celebration, setCelebration] = useState<CelebrationMessage | null>(null);
  const dismissCelebration = useCallback(() => setCelebration(null), []);

  const activeRecord =
    store.students.find((s) => s.profile.id === store.selectedStudentId) ??
    store.students[0];
  const activeStudent = activeRecord.profile;

  // Catat halaman latihan & dasbor yang sudah dikunjungi tiap siswa (untuk pelacak progres)
  useEffect(() => {
    if (activeView !== 'reader' && activeView !== 'dashboard') return;
    setJourneyVisits((prev) => {
      const visited = prev[activeStudent.id] ?? [];
      if (visited.includes(activeView)) return prev;
      const next = { ...prev, [activeStudent.id]: [...visited, activeView] };
      writeLocalJson(JOURNEY_KEY, next);
      return next;
    });
  }, [activeView, activeStudent.id]);

  useEffect(() => {
    applyStoredTextScale();
  }, []);

  function toggleGuide() {
    setShowGuide((prev) => {
      writeLocalJson(SHOW_GUIDE_KEY, !prev);
      return !prev;
    });
  }

  // Kembali ke atas halaman setiap pindah langkah
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      // lingkungan tanpa scrollTo
    }
  }, [activeView]);

  const completedViews = useMemo<AppView[]>(() => {
    const done: AppView[] = [];
    if (activeRecord.handwritingResult) done.push('handwriting');
    if (activeRecord.readingResult) done.push('reading');
    for (const v of journeyVisits[activeStudent.id] ?? []) {
      if (!done.includes(v)) done.push(v);
    }
    return done;
  }, [activeRecord.handwritingResult, activeRecord.readingResult, journeyVisits, activeStudent.id]);

  function celebrate(title: string, body: string) {
    setCelebration({ title, body, nonce: Date.now() });
  }

  function handleSelectStudent(studentId: string) {
    setStore((prev) => selectActiveStudent(prev, studentId));
  }

  function handleSaveHandwritingAndContinue(result: HandwritingAnalysisResult) {
    setStore((prev) =>
      saveHandwritingToStore(prev, activeStudent.id, result)
    );
    celebrate(
      'Hebat! Langkah 1 selesai',
      `Tulisan ${activeStudent.name} tersimpan. Sekarang ayo membaca nyaring!`
    );
    setActiveView('reading');
  }

  function handlePracticeDifficultWords(result: ReadingAnalysisResult) {
    setStore((prev) => saveReadingToStore(prev, activeStudent.id, result));
    celebrate(
      'Keren! Langkah 2 selesai',
      `Bacaan ${activeStudent.name} tersimpan. Yuk latihan kata-kata sulitnya.`
    );
    setActiveView('reader');
  }

  function handleOpenTeacherDashboardFromReading(result: ReadingAnalysisResult) {
    setStore((prev) => saveReadingToStore(prev, activeStudent.id, result));
    celebrate(
      'Keren! Langkah 2 selesai',
      `Bacaan ${activeStudent.name} tersimpan di laporan guru.`
    );
    setActiveView('dashboard');
  }

  function handleCreateStudent(input: CreateStudentInput) {
    setStore((prev) => createAndSelectStudent(prev, input));
  }

  function handleToggleAccommodation(studentId: string, accommodationId: string) {
    setStore((prev) =>
      toggleStudentAccommodation(prev, studentId, accommodationId)
    );
  }

  function handleOpenAdaptiveReaderForStudent(studentId: string) {
    setStore((prev) => selectActiveStudent(prev, studentId));
    setActiveView('reader');
  }

  function handleResetDemoData() {
    setStore(resetClassroomStore());
    setForcedComparisonMode(undefined);
    setJourneyVisits({});
    writeLocalJson(JOURNEY_KEY, {});
    try {
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('aksarakanta_practiced_words_')) {
          window.localStorage.removeItem(key);
        }
      }
    } catch {
      // abaikan
    }
  }

  function ensureBudiDemoState(current: ClassroomStoreState): ClassroomStoreState {
    const hasBudi = current.students.some((s) => s.profile.id === BUDI_STUDENT_ID);
    const base = hasBudi ? current : resetClassroomStore();
    const sampleA = HANDWRITING_SAMPLES[0];
    const k2Passage = READING_PASSAGES[1];

    const budiHw = buildCuratedFallbackResult({
      studentId: BUDI_STUDENT_ID,
      sampleId: sampleA.id,
      imageDataUrl: sampleA.imageDataUrl,
      expectedText: sampleA.targetText,
    });
    const budiRd: ReadingAnalysisResult = {
      ...analyzeReading(
        k2Passage.text,
        k2Passage.simulations.struggling.spokenTranscript,
        k2Passage.simulations.struggling.durationSec,
        k2Passage.simulations.struggling.pauseTimestampsMs,
        { studentId: BUDI_STUDENT_ID, passageId: k2Passage.id }
      ),
      mode: 'simulation',
    };

    const withHw = saveHandwritingToStore(base, BUDI_STUDENT_ID, budiHw);
    return saveReadingToStore(withHw, BUDI_STUDENT_ID, budiRd);
  }

  function handleSelectDemoStep(step: JudgeDemoStep) {
    setStore((prev) => ensureBudiDemoState(prev));

    if (step === 1) {
      setActiveView('handwriting');
    } else if (step === 2) {
      setActiveView('reading');
    } else if (step === 3) {
      setForcedComparisonMode({ mode: 'split', nonce: Date.now() });
      setActiveView('reader');
    } else {
      setActiveView('dashboard');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-charcoal">
      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        students={store.students.map((s) => s.profile)}
        selectedStudentId={activeStudent.id}
        onSelectStudent={handleSelectStudent}
        onSelectDemoStep={handleSelectDemoStep}
        onResetDemoData={handleResetDemoData}
        completedViews={completedViews}
        showGuide={showGuide}
        onToggleGuide={toggleGuide}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {showGuide && (
          <KantaGuide view={activeView} student={activeStudent} onHide={toggleGuide} />
        )}

        {activeView === 'home' && (
          <HomeView
            activeStudent={activeStudent}
            onNavigate={setActiveView}
            completedViews={completedViews}
          />
        )}
        {activeView === 'handwriting' && (
          <HandwritingScreener
            activeStudent={activeStudent}
            savedResult={activeRecord.handwritingResult}
            onSaveAndContinue={handleSaveHandwritingAndContinue}
          />
        )}
        {activeView === 'reading' && (
          <ReadingScreener
            activeStudent={activeStudent}
            savedResult={activeRecord.readingResult}
            onPracticeDifficultWords={handlePracticeDifficultWords}
            onOpenTeacherDashboard={handleOpenTeacherDashboardFromReading}
          />
        )}
        {activeView === 'reader' && (
          <AdaptiveReader
            activeStudent={activeStudent}
            initialPassageId={activeRecord.readingResult?.passageId}
            difficultWords={activeRecord.readingResult?.difficultWords}
            reversedPairs={activeRecord.handwritingResult?.reversedPairs}
            forcedComparisonMode={forcedComparisonMode}
            onNavigate={setActiveView}
          />
        )}
        {activeView === 'dashboard' && (
          <TeacherDashboard
            store={store}
            onSelectStudent={handleSelectStudent}
            onCreateStudent={handleCreateStudent}
            onToggleAccommodation={handleToggleAccommodation}
            onResetDemoData={handleResetDemoData}
            onOpenAdaptiveReaderForStudent={handleOpenAdaptiveReaderForStudent}
          />
        )}
      </main>

      <EthicalFooter />

      <CelebrationToast message={celebration} onDismiss={dismissCelebration} />
    </div>
  );
}

export default App;
