import { useMemo, useState } from 'react';
import {
  COURSE_SEQUENCES,
  NEXT_DIFFICULTY,
  PASSAGES,
  PASSAGE_MAP,
} from './data';
import { useLocalStorage } from './hooks/useLocalStorage';
import { Header } from './components/Header';
import { CourseHomeView } from './components/CourseHomeView';
import { ReaderStudio } from './components/ReaderStudio';
import { DrillView } from './components/DrillView';
import { AnalyticsView } from './components/AnalyticsView';
import { ReviewView } from './components/ReviewView';
import {
  DIFFICULTY_META,
  calculateStreak,
  getTodayKey,
  type AppView,
  type Difficulty,
  type DrillSessionRecord,
  type ReaderSettings,
  type UserState,
} from './types';

const INITIAL_USER_STATE: UserState = {
  records: {},
  bookmarks: [],
  studyDates: [],
  drillHistory: [],
};

const INITIAL_READER_SETTINGS: ReaderSettings = {
  theme: 'paper',
  font: 'serif',
  fontSize: 17,
  showParagraphNumbers: true,
  instantFeedback: false,
};

export function App() {
  const [view, setView] = useState<AppView>('home');
  const [selectedDifficulty, setSelectedDifficulty] =
    useLocalStorage<Difficulty>('glearn_selected_level_v1', 'middle');
  const [selectedPassageId, setSelectedPassageId] = useState<number>(
    COURSE_SEQUENCES.middle[0].id,
  );
  const [userState, setUserState] = useLocalStorage<UserState>(
    'glearn_user_state_v1',
    INITIAL_USER_STATE,
  );
  const [readerSettings, setReaderSettings] = useLocalStorage<ReaderSettings>(
    'glearn_reader_settings_v1',
    INITIAL_READER_SETTINGS,
  );

  const completedCount = useMemo(
    () => Object.values(userState.records).filter((r) => r.submitted).length,
    [userState.records],
  );

  const wrongCount = useMemo(() => {
    let count = 0;
    for (const p of PASSAGES) {
      const rec = userState.records[p.id];
      if (!rec?.submitted) continue;
      p.questions.forEach((q, idx) => {
        const ans = rec.answers[idx];
        if (ans !== null && ans !== undefined && ans !== q.answerIndex) {
          count++;
        }
      });
    }
    return count;
  }, [userState.records]);

  const streak = useMemo(
    () => calculateStreak(userState.studyDates),
    [userState.studyDates],
  );

  const handleOpenPassage = (passageId: number) => {
    const p = PASSAGE_MAP.get(passageId);
    if (p) {
      setSelectedDifficulty(p.difficulty);
    }
    setSelectedPassageId(passageId);
    setView('reader');
  };

  const handleToggleBookmark = (passageId: number) => {
    setUserState((prev) => {
      const exists = prev.bookmarks.includes(passageId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== passageId)
          : [...prev.bookmarks, passageId],
      };
    });
  };

  const handleSubmitQuiz = (
    passageId: number,
    answers: (number | null)[],
    readingSeconds: number,
  ) => {
    const passage = PASSAGE_MAP.get(passageId);
    if (!passage) return;

    const score = passage.questions.reduce(
      (sum, q, idx) => sum + (answers[idx] === q.answerIndex ? 1 : 0),
      0,
    );
    const today = getTodayKey();

    setUserState((prev) => {
      const existing = prev.records[passageId];
      const studyDates = prev.studyDates.includes(today)
        ? prev.studyDates
        : [...prev.studyDates, today];

      return {
        ...prev,
        studyDates,
        records: {
          ...prev.records,
          [passageId]: {
            passageId,
            answers,
            submitted: true,
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            lastScore: score,
            attempts: (existing?.attempts ?? 0) + 1,
            readingSeconds,
            completedAt: new Date().toISOString(),
            highlightedParagraphs: existing?.highlightedParagraphs ?? [],
            memo: existing?.memo ?? '',
          },
        },
      };
    });
  };

  const handleCompleteDrill = (record: DrillSessionRecord) => {
    const today = getTodayKey();
    setUserState((prev) => ({
      ...prev,
      studyDates: prev.studyDates.includes(today)
        ? prev.studyDates
        : [...prev.studyDates, today],
      drillHistory: [record, ...(prev.drillHistory ?? [])].slice(0, 30),
    }));
  };

  const handleSaveHighlight = (passageId: number, paragraphs: number[]) => {
    setUserState((prev) => {
      const existing = prev.records[passageId];
      return {
        ...prev,
        records: {
          ...prev.records,
          [passageId]: {
            passageId,
            answers: existing?.answers ?? [null, null, null],
            submitted: existing?.submitted ?? false,
            bestScore: existing?.bestScore ?? 0,
            lastScore: existing?.lastScore ?? 0,
            attempts: existing?.attempts ?? 0,
            readingSeconds: existing?.readingSeconds ?? 0,
            completedAt: existing?.completedAt,
            highlightedParagraphs: paragraphs,
            memo: existing?.memo ?? '',
          },
        },
      };
    });
  };

  const handleSaveMemo = (passageId: number, memo: string) => {
    setUserState((prev) => {
      const existing = prev.records[passageId];
      return {
        ...prev,
        records: {
          ...prev.records,
          [passageId]: {
            passageId,
            answers: existing?.answers ?? [null, null, null],
            submitted: existing?.submitted ?? false,
            bestScore: existing?.bestScore ?? 0,
            lastScore: existing?.lastScore ?? 0,
            attempts: existing?.attempts ?? 0,
            readingSeconds: existing?.readingSeconds ?? 0,
            completedAt: existing?.completedAt,
            highlightedParagraphs: existing?.highlightedParagraphs ?? [],
            memo,
          },
        },
      };
    });
  };

  const currentPassage =
    PASSAGE_MAP.get(selectedPassageId) ?? COURSE_SEQUENCES[selectedDifficulty][0];
  const levelSequence = COURSE_SEQUENCES[currentPassage.difficulty];
  const stepIndex = Math.max(
    0,
    levelSequence.findIndex((p) => p.id === currentPassage.id),
  );
  const nextDifficulty = NEXT_DIFFICULTY[currentPassage.difficulty];

  return (
    <div className="app-shell">
      <Header
        currentView={view}
        onNavigate={setView}
        completedCount={completedCount}
        totalCount={PASSAGES.length}
        streak={streak}
        wrongCount={wrongCount}
      />

      <main className="main-content">
        {view === 'home' && (
          <CourseHomeView
            selectedDifficulty={selectedDifficulty}
            userState={userState}
            onSelectDifficulty={setSelectedDifficulty}
            onStartPassage={handleOpenPassage}
            onGoDrill={(d) => {
              setSelectedDifficulty(d);
              setView('drill');
            }}
          />
        )}

        {view === 'reader' && currentPassage && (
          <ReaderStudio
            passage={currentPassage}
            stepNumber={stepIndex + 1}
            totalInLevel={levelSequence.length}
            record={userState.records[currentPassage.id]}
            isBookmarked={userState.bookmarks.includes(currentPassage.id)}
            settings={readerSettings}
            hasPrev={stepIndex > 0}
            hasNext={stepIndex < levelSequence.length - 1}
            nextLevelLabel={
              nextDifficulty ? `${DIFFICULTY_META[nextDifficulty].label} 코스` : null
            }
            onBack={() => setView('home')}
            onPrev={() => {
              if (stepIndex > 0) {
                setSelectedPassageId(levelSequence[stepIndex - 1].id);
              }
            }}
            onNext={() => {
              if (stepIndex < levelSequence.length - 1) {
                setSelectedPassageId(levelSequence[stepIndex + 1].id);
              }
            }}
            onGoNextLevel={() => {
              if (nextDifficulty) {
                setSelectedDifficulty(nextDifficulty);
                const nextSeq = COURSE_SEQUENCES[nextDifficulty];
                const firstUnsolved =
                  nextSeq.find((p) => !userState.records[p.id]?.submitted) ??
                  nextSeq[0];
                setSelectedPassageId(firstUnsolved.id);
              }
            }}
            onToggleBookmark={() => handleToggleBookmark(currentPassage.id)}
            onUpdateSettings={setReaderSettings}
            onSubmitQuiz={(ans, secs) =>
              handleSubmitQuiz(currentPassage.id, ans, secs)
            }
            onSaveHighlight={(paras) =>
              handleSaveHighlight(currentPassage.id, paras)
            }
            onSaveMemo={(memo) => handleSaveMemo(currentPassage.id, memo)}
          />
        )}

        {view === 'drill' && (
          <DrillView
            key={selectedDifficulty}
            passages={PASSAGES}
            defaultDifficulty={selectedDifficulty}
            drillHistory={userState.drillHistory ?? []}
            onCompleteDrill={handleCompleteDrill}
            onOpenPassage={handleOpenPassage}
          />
        )}

        {view === 'analytics' && (
          <AnalyticsView
            passages={PASSAGES}
            userState={userState}
            onResetProgress={() => setUserState(INITIAL_USER_STATE)}
            onSelectPassage={handleOpenPassage}
          />
        )}

        {view === 'review' && (
          <ReviewView
            passages={PASSAGES}
            userState={userState}
            onSelectPassage={handleOpenPassage}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            <strong>글Learn</strong> · 수준별 순차 문해력 학습
          </span>
          <span>초등 이하 33 · 중등 33 · 고등~성인 34 · 단문 드릴 60</span>
        </div>
      </footer>
    </div>
  );
}
