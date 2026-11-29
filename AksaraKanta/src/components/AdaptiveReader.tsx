import {
  ArrowRight,
  BookOpen,
  Check,
  Columns2,
  Eye,
  FileText,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_READER_SETTINGS } from '../data/initialData';
import { READER_LESSON_PRESETS } from '../data/readingPassages';
import type {
  AppView,
  ReaderFontFamily,
  ReaderPaperTheme,
  ReaderSettings,
  StudentProfile,
} from '../types';
import {
  AdaptiveTextCanvas,
  PAPER_THEME_STYLES,
  type ComparisonViewMode,
} from './AdaptiveTextCanvas';
import { PhoneticWordDrawer } from './PhoneticWordDrawer';
import { readLocalJson, writeLocalJson } from '../utils/speak';
import { InfoBlock, PageShell, StepNav, StepPanel, type StepTab } from './ui/PageShell';

type ReaderTab = 'baca' | 'atur' | 'bahan';

interface AdaptiveReaderProps {
  activeStudent: StudentProfile;
  initialPassageId?: string;
  difficultWords?: string[];
  reversedPairs?: string[];
  forcedComparisonMode?: { mode: ComparisonViewMode; nonce: number };
  onNavigate: (view: AppView) => void;
}

const FONT_OPTIONS: Array<{ id: ReaderFontFamily; label: string }> = [
  { id: 'lexend', label: 'Lexend (Ramah Baca)' },
  { id: 'opendyslexic', label: 'OpenDyslexic' },
  { id: 'standard', label: 'Standar Serif/Arial' },
];

export function AdaptiveReader({
  activeStudent,
  initialPassageId,
  difficultWords = [],
  reversedPairs = [],
  forcedComparisonMode,
  onNavigate,
}: AdaptiveReaderProps) {
  const defaultPreset =
    READER_LESSON_PRESETS.find((p) => p.id === initialPassageId) ??
    READER_LESSON_PRESETS.find(
      (p) => p.gradeLabel === `Kelas ${activeStudent.grade} SD`
    ) ??
    READER_LESSON_PRESETS[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultPreset.id
  );
  const [lessonText, setLessonText] = useState<string>(defaultPreset.text);
  const [showCustomEditor, setShowCustomEditor] = useState(false);
  const [tab, setTab] = useState<ReaderTab>('baca');
  const [comparisonMode, setComparisonMode] =
    useState<ComparisonViewMode>('after');
  const [settings, setSettings] = useState<ReaderSettings>(
    DEFAULT_READER_SETTINGS
  );
  const [selectedWord, setSelectedWord] = useState<string | null>(
    () => difficultWords[0] ?? null
  );
  const practicedKey = `aksarakanta_practiced_words_${activeStudent.id}`;
  const [practicedWords, setPracticedWords] = useState<string[]>(() =>
    readLocalJson<string[]>(practicedKey, [])
  );

  useEffect(() => {
    setPracticedWords(readLocalJson<string[]>(practicedKey, []));
  }, [practicedKey]);

  // Tandai kata sulit yang sudah dibuka/dilatih anak (fitur pelacak latihan)
  useEffect(() => {
    if (!selectedWord) return;
    const lower = selectedWord.toLowerCase();
    if (!difficultWords.some((w) => w.toLowerCase() === lower)) return;
    setPracticedWords((prev) => {
      if (prev.includes(lower)) return prev;
      const next = [...prev, lower];
      writeLocalJson(practicedKey, next);
      return next;
    });
  }, [selectedWord, difficultWords, practicedKey]);

  const practicedCount = difficultWords.filter((w) =>
    practicedWords.includes(w.toLowerCase())
  ).length;

  useEffect(() => {
    if (initialPassageId) {
      const matched = READER_LESSON_PRESETS.find((p) => p.id === initialPassageId);
      if (matched) {
        setSelectedPresetId(matched.id);
        setLessonText(matched.text);
      }
    }
  }, [initialPassageId]);

  useEffect(() => {
    if (difficultWords.length > 0) {
      setSelectedWord(difficultWords[0]);
    }
  }, [difficultWords]);

  useEffect(() => {
    if (forcedComparisonMode) {
      setComparisonMode(forcedComparisonMode.mode);
    }
  }, [forcedComparisonMode]);

  const difficultWordsSet = useMemo(
    () => new Set(difficultWords.map((w) => w.toLowerCase())),
    [difficultWords]
  );

  const mirrorTargetChars = useMemo(() => {
    if (reversedPairs.length === 0) {
      return new Set(['b', 'd', 'p', 'q']);
    }
    const chars = new Set<string>();
    for (const pair of reversedPairs) {
      for (const ch of pair.toLowerCase()) {
        if (/[bdpqmwun]/.test(ch)) chars.add(ch);
      }
    }
    return chars.size > 0 ? chars : new Set(['b', 'd', 'p', 'q']);
  }, [reversedPairs]);

  function handleSelectPreset(presetId: string) {
    const found = READER_LESSON_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setLessonText(found.text);
    setSelectedWord(null);
  }

  function updateSetting<K extends keyof ReaderSettings>(
    key: K,
    value: ReaderSettings[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  const tabs: StepTab[] = [
    { id: 'baca', label: 'Baca', icon: BookOpen },
    { id: 'atur', label: 'Atur Tampilan', icon: SlidersHorizontal },
    { id: 'bahan', label: 'Ganti Bacaan', icon: FileText },
  ];

  return (
    <PageShell
      tone="mint"
      icon={BookOpen}
      mood="read"
      eyebrow="Langkah 3 dari 4"
      title="3. Pembaca Adaptif Ramah Disleksia"
      kidLine="Ketuk kata untuk mendengar cara membacanya."
      infoTitle="Tentang Pembaca Adaptif"
      speakText="Langkah tiga. Suku kata diberi warna berbeda supaya mudah dieja. Ketuk kata mana saja untuk mendengar cara membacanya pelan-pelan. Atur huruf, jarak, dan warna kertas sampai paling enak dibaca."
      info={
        <>
          <InfoBlock heading="Tahap 3 dari 4 • Ruang Baca Multisensori Ramah Disleksia">
            <p>
              Mengubah teks buku pelajaran biasa menjadi suku kata berwarna berpola KBBI, lengkap
              dengan penanda huruf cermin, bilah fokus baris, dan suara ejaan untuk{' '}
              <strong>{activeStudent.name}</strong>.
            </p>
          </InfoBlock>
          <InfoBlock heading="Mode Buku Biasa, Adaptif, dan Berdampingan">
            <p>Mode Buku Biasa (Before) menampilkan teks seperti di buku. Mode AksaraKanta Adaptif (After) memberi warna suku kata, penanda huruf b/d/p/q, dan bilah pemandu baris. Berdampingan (Before vs After) menampilkan keduanya untuk dibandingkan.</p>
          </InfoBlock>
          <InfoBlock heading="Tips Kanta">
            <p>Ketuk kata mana saja untuk mendengar cara membacanya pelan-pelan per suku kata (0.7x).</p>
            <p>Atur huruf, jarak, dan warna kertas di menu Atur Tampilan sampai paling enak dibaca.</p>
            <p>Ganti Bacaan untuk memilih materi pelajaran atau menempel teks pelajaran sendiri.</p>
          </InfoBlock>
        </>
      }
      tabs={tabs}
      activeTab={tab}
      onTabChange={(id) => setTab(id as ReaderTab)}
    >
      {/* ===== Baca ===== */}
      <StepPanel active={tab === 'baca'} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Sakelar Mode Buku Biasa (Before) vs Mode AksaraKanta Adaptif (After) */}
          <div
            role="group"
            aria-label="Mode perbandingan tampilan baca"
            className="inline-flex flex-wrap gap-1.5 rounded-xl border border-cream-border bg-cream p-1.5"
          >
            <button
              type="button"
              onClick={() => setComparisonMode('before')}
              aria-pressed={comparisonMode === 'before'}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                comparisonMode === 'before'
                  ? 'bg-charcoal text-white'
                  : 'text-charcoal hover:bg-cream-soft'
              }`}
            >
              Mode Buku Biasa (Before)
            </button>
            <button
              type="button"
              onClick={() => setComparisonMode('after')}
              aria-pressed={comparisonMode === 'after'}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                comparisonMode === 'after'
                  ? 'bg-teal-brand text-white'
                  : 'text-charcoal hover:bg-cream-soft'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mode AksaraKanta Adaptif (After)</span>
            </button>
            <button
              type="button"
              onClick={() => setComparisonMode('split')}
              aria-pressed={comparisonMode === 'split'}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                comparisonMode === 'split'
                  ? 'bg-terracotta-brand text-white'
                  : 'text-charcoal hover:bg-cream-soft'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Berdampingan (Before vs After)</span>
            </button>
          </div>
        </div>

      {/* Area Baca Utama (Before / After / Berdampingan) */}
      <AdaptiveTextCanvas
        text={lessonText}
        settings={settings}
        comparisonMode={comparisonMode}
        difficultWordsSet={difficultWordsSet}
        activeWord={selectedWord}
        mirrorTargetChars={mirrorTargetChars}
        onSelectWord={setSelectedWord}
      />

      {/* Drawer Eja & Suara Multisensori Saat Kata Diklik */}
      <PhoneticWordDrawer
        word={selectedWord}
        isDifficultWord={
          selectedWord ? difficultWordsSet.has(selectedWord.toLowerCase()) : false
        }
        onClose={() => setSelectedWord(null)}
      />

        {/* Pita Kata Sulit Prioritas dari Skrining Suara (Bila Ada) */}
        {difficultWords.length > 0 && (
          <div
            data-testid="difficult-words-banner"
            className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-terracotta-brand/30 bg-terracotta-surface px-4 py-3"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-terracotta-brand">
                Prioritas Kata Sulit Skrining Suara ({difficultWords.length}):
              </span>
              <span
                data-testid="practice-progress"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-charcoal"
              >
                <Star className="h-4 w-4 fill-sun text-sun-deep" aria-hidden="true" />
                {practicedCount === difficultWords.length
                  ? `Hebat! Semua ${difficultWords.length} kata sudah dilatih`
                  : `${practicedCount}/${difficultWords.length} kata sudah dilatih`}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2.5 w-full overflow-hidden rounded-full bg-white"
            >
              <div
                className="h-full rounded-full bg-sun transition-all duration-500"
                style={{
                  width: `${Math.round((practicedCount / difficultWords.length) * 100)}%`,
                }}
              />
            </div>
            {difficultWords.map((word) => {
              const isPracticed = practicedWords.includes(word.toLowerCase());
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => setSelectedWord(word)}
                  className={`inline-flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 font-lexend text-sm font-bold text-charcoal transition-transform hover:-translate-y-0.5 ${
                    isPracticed
                      ? 'border-mint/60 bg-mint-soft'
                      : 'border-terracotta-brand/30 bg-white hover:bg-terracotta-soft'
                  }`}
                >
                  {isPracticed && (
                    <Check className="h-3.5 w-3.5 text-mint-deep" aria-hidden="true" />
                  )}
                  {word}
                </button>
              );
            })}
          </div>
        )}

      {/* Navigasi Lanjut ke Dasbor Guru */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-hover"
        >
          <span>Lanjut ke 4. Dasbor Guru &amp; Orang Tua</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      </StepPanel>

      {/* ===== Atur Tampilan ===== */}
      <StepPanel active={tab === 'atur'} className="space-y-5">
      {/* Panel Kontrol Akomodasi Visual Real-Time */}
      <section
        aria-label="Kontrol akomodasi visual pembaca adaptif"
        className="rounded-2xl border border-cream-border bg-white p-5"
      >
        <div className="flex items-center gap-2 border-b border-cream-border pb-3">
          <SlidersHorizontal className="h-4 w-4 text-teal-brand" aria-hidden="true" />
          <h2 className="font-lexend text-sm font-bold text-charcoal">
            Pengaturan Akomodasi Visual Real-Time
          </h2>
        </div>

        {/* Baris 1: Toggle Suku Kata, Huruf Cermin, Reading Ruler, & Pilihan Font */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-wrap gap-2 lg:col-span-7">
            <button
              type="button"
              aria-pressed={settings.syllableColoring}
              onClick={() =>
                updateSetting('syllableColoring', !settings.syllableColoring)
              }
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                settings.syllableColoring
                  ? 'border-teal-brand bg-teal-brand text-white'
                  : 'border-cream-border bg-cream text-charcoal'
              }`}
            >
              Suku Kata Berwarna: {settings.syllableColoring ? 'Aktif' : 'Nonaktif'}
            </button>

            <button
              type="button"
              aria-pressed={settings.mirrorLetterHighlight}
              onClick={() =>
                updateSetting(
                  'mirrorLetterHighlight',
                  !settings.mirrorLetterHighlight
                )
              }
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                settings.mirrorLetterHighlight
                  ? 'border-terracotta-brand bg-terracotta-brand text-white'
                  : 'border-cream-border bg-cream text-charcoal'
              }`}
            >
              Penanda Huruf b/d/p/q:{' '}
              {settings.mirrorLetterHighlight ? 'Aktif' : 'Nonaktif'}
            </button>

            <button
              type="button"
              aria-pressed={settings.readingRulerEnabled}
              onClick={() =>
                updateSetting(
                  'readingRulerEnabled',
                  !settings.readingRulerEnabled
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                settings.readingRulerEnabled
                  ? 'border-teal-brand bg-teal-surface text-teal-brand'
                  : 'border-cream-border bg-cream text-charcoal'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Reading Ruler: {settings.readingRulerEnabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 lg:col-span-5 lg:justify-end">
            {FONT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.fontFamily === opt.id}
                onClick={() => updateSetting('fontFamily', opt.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                  settings.fontFamily === opt.id
                    ? 'border-charcoal bg-charcoal text-white'
                    : 'border-cream-border bg-cream text-charcoal hover:bg-cream-soft'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Baris 2: Slider Ukuran Huruf, Spasi Huruf, Spasi Baris, & 4 Tema Kertas */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-cream-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="slider-font-size"
              className="flex justify-between text-xs font-semibold text-charcoal"
            >
              <span>Ukuran Huruf</span>
              <span className="text-teal-brand">{settings.fontSizePx}px</span>
            </label>
            <input
              id="slider-font-size"
              type="range"
              min={16}
              max={32}
              step={2}
              value={settings.fontSizePx}
              onChange={(e) =>
                updateSetting('fontSizePx', Number(e.target.value))
              }
              className="mt-1.5 w-full accent-teal-brand"
            />
          </div>

          <div>
            <label
              htmlFor="slider-letter-spacing"
              className="flex justify-between text-xs font-semibold text-charcoal"
            >
              <span>Jarak Antar-Huruf</span>
              <span className="text-teal-brand">
                {settings.letterSpacingEm.toFixed(2)}em
              </span>
            </label>
            <input
              id="slider-letter-spacing"
              type="range"
              min={0}
              max={0.18}
              step={0.02}
              value={settings.letterSpacingEm}
              onChange={(e) =>
                updateSetting('letterSpacingEm', Number(e.target.value))
              }
              className="mt-1.5 w-full accent-teal-brand"
            />
          </div>

          <div>
            <label
              htmlFor="slider-line-height"
              className="flex justify-between text-xs font-semibold text-charcoal"
            >
              <span>Jarak Antar-Baris</span>
              <span className="text-teal-brand">
                {settings.lineHeight.toFixed(1)}x
              </span>
            </label>
            <input
              id="slider-line-height"
              type="range"
              min={1.4}
              max={2.4}
              step={0.1}
              value={settings.lineHeight}
              onChange={(e) =>
                updateSetting('lineHeight', Number(e.target.value))
              }
              className="mt-1.5 w-full accent-teal-brand"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-charcoal">
              Tema Kertas Anti-Silau
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(Object.keys(PAPER_THEME_STYLES) as ReaderPaperTheme[]).map(
                (themeKey) => {
                  const theme = PAPER_THEME_STYLES[themeKey];
                  const isActive = settings.paperTheme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => updateSetting('paperTheme', themeKey)}
                      style={{ backgroundColor: theme.bgHex }}
                      className={`rounded-md border px-2 py-1 text-[11px] font-semibold text-charcoal ${
                        isActive
                          ? 'border-teal-brand ring-2 ring-teal-brand/40'
                          : 'border-cream-border'
                      }`}
                    >
                      {theme.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </section>
        <StepNav nextLabel="Kembali Membaca" onNext={() => setTab('baca')} />
      </StepPanel>

      {/* ===== Ganti Bacaan ===== */}
      <StepPanel active={tab === 'bahan'} className="space-y-5">
        <section className="rounded-2xl border border-cream-border bg-white p-5 sm:p-6">
        {/* Pilih Materi Pelajaran IPA / Bahasa Indonesia atau Tempel Teks Bebas */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-charcoal-muted">
                Materi Pelajaran:
              </span>
              {READER_LESSON_PRESETS.map((preset) => {
                const isSelected =
                  !showCustomEditor && selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setShowCustomEditor(false);
                      handleSelectPreset(preset.id);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-teal-brand bg-teal-surface text-teal-brand'
                        : 'border-cream-border bg-white text-charcoal hover:bg-cream-soft'
                    }`}
                  >
                    {preset.subject} &bull; {preset.gradeLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomEditor((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cream-border bg-white px-3 py-1.5 text-xs font-semibold text-charcoal hover:bg-cream-soft"
            >
              <FileText className="h-3.5 w-3.5 text-terracotta-brand" aria-hidden="true" />
              <span>
                {showCustomEditor ? 'Tutup Kolom Teks Bebas' : 'Tempel Teks Pelajaran Bebas'}
              </span>
            </button>
          </div>

          {showCustomEditor && (
            <div className="mt-3">
              <label
                htmlFor="custom-lesson-textarea"
                className="block text-xs font-semibold text-charcoal"
              >
                Tempel atau ketik materi buku pelajaran SD di bawah ini:
              </label>
              <textarea
                id="custom-lesson-textarea"
                rows={3}
                value={lessonText}
                onChange={(e) => setLessonText(e.target.value)}
                placeholder="Tempel paragraf bacaan IPA atau Bahasa Indonesia di sini..."
                className="mt-1.5 w-full rounded-xl border border-cream-border bg-white p-3 font-lexend text-sm text-charcoal focus:border-teal-brand focus:outline-none"
              />
            </div>
          )}
        </div>

        </section>
        <StepNav nextLabel="Baca Sekarang" onNext={() => setTab('baca')} />
      </StepPanel>
    </PageShell>
  );
}
