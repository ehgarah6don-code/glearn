import { useMemo, useState } from 'react';
import { PASSAGES, PASSAGE_MAP } from './data';
import { useLocalStorage } from './hooks/useLocalStorage';
import { Header } from './components/Header';
import { LibraryView } from './components/LibraryView';
import { ReaderStudio } from './components/ReaderStudio';
import { AnalyticsView } from './components/AnalyticsView';
import { ReviewView } from './components/ReviewView';
import {
  calculateStreak,
  getTodayKey,
  type AppView,
  type Difficulty,
  type ReaderSettings,
  type UserState,
} from './types';

const INITIAL_USER_STATE: UserState = {
  records: {},
  bookmarks: [],
  studyDates: [],
};

const INITIAL_READER_SETTINGS: ReaderSettings = {
  theme: 'paper',
  font: 'serif',
  fontSize: 17,
  showParagraphNumbers: true,
  instantFeedback: false,
};

export function App() {
  const [view, setView] = useState<AppView>('library');
  const [selectedPassageId, setSelectedPassageId] = useState<number>(1);
  const [userState, setUserState] = useLocalStorage<UserState>(
    'glearn_user_state_v1',
    INITIAL_USER_STATE,
  );
  const [readerSettings, setReaderSettings] = useLocalStorage<ReaderSettings>(
    'glearn_reader_settings_v1',
    INITIAL_READER_SETTINGS,
  );

  const completedCount = useMemo(
    () =>
      Object.values(userState.records).filter((r) => r.submitted).length,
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
    setSelectedPassageId(passageId);
    setView('reader');
  };

  const handleStartRandom = (difficulty?: Difficulty) => {
    const pool = PASSAGES.filter(
      (p) => !difficulty || p.difficulty === difficulty,
    );
    const unsolved = pool.filter((p) => !userState.records[p.id]?.submitted);
    const candidates = unsolved.length > 0 ? unsolved : pool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) {
      handleOpenPassage(pick.id);
    }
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

  const currentPassage = PASSAGE_MAP.get(selectedPassageId) ?? PASSAGES[0];
  const currentIndex = PASSAGES.findIndex((p) => p.id === currentPassage.id);

  return (
    <div className="app-shell">
      <Header
        currentView={view}
        onNavigate={setView}
        onStartRandom={() => handleStartRandom()}
        completedCount={completedCount}
        totalCount={PASSAGES.length}
        streak={streak}
        wrongCount={wrongCount}
      />

      <main className="main-content">
        {view === 'library' && (
          <LibraryView
            passages={PASSAGES}
            userState={userState}
            onSelectPassage={handleOpenPassage}
            onToggleBookmark={handleToggleBookmark}
            onStartRandom={handleStartRandom}
          />
        )}

        {view === 'reader' && currentPassage && (
          <ReaderStudio
            passage={currentPassage}
            record={userState.records[currentPassage.id]}
            isBookmarked={userState.bookmarks.includes(currentPassage.id)}
            settings={readerSettings}
            hasPrev={currentIndex > 0}
            hasNext={currentIndex < PASSAGES.length - 1}
            onBack={() => setView('library')}
            onPrev={() => {
              if (currentIndex > 0) {
                setSelectedPassageId(PASSAGES[currentIndex - 1].id);
              }
            }}
            onNext={() => {
              if (currentIndex < PASSAGES.length - 1) {
                setSelectedPassageId(PASSAGES[currentIndex + 1].id);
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
          <div>
            <strong>글Learn</strong> — 책맹 시대를 건너는 디지털 문해력 훈련
            플랫폼
          </div>
          <div>
            창작 지문 100편 (초등 이하 33 · 중등 33 · 고등~성인 34) · 3단계
            문해력 300문항
          </div>
        </div>
      </footer>
    </div>
  );
}
