import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Type,
  XCircle,
} from 'lucide-react';
import {
  CHOICE_MARKERS,
  DIFFICULTY_META,
  LEVEL_META,
  formatContextBox,
  getPassageCharCount,
  type Passage,
  type PassageRecord,
  type ReaderFont,
  type ReaderSettings,
  type ReaderTheme,
} from '../types';

interface ReaderStudioProps {
  passage: Passage;
  stepNumber: number;
  totalInLevel: number;
  record?: PassageRecord;
  isBookmarked: boolean;
  settings: ReaderSettings;
  hasPrev: boolean;
  hasNext: boolean;
  nextLevelLabel?: string | null;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onGoNextLevel?: () => void;
  onToggleBookmark: () => void;
  onUpdateSettings: (next: ReaderSettings) => void;
  onSubmitQuiz: (answers: (number | null)[], readingSeconds: number) => void;
  onSaveHighlight: (paragraphs: number[]) => void;
  onSaveMemo: (memo: string) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ReaderStudio({
  passage,
  stepNumber,
  totalInLevel,
  record,
  isBookmarked,
  settings,
  hasPrev,
  hasNext,
  nextLevelLabel,
  onBack,
  onPrev,
  onNext,
  onGoNextLevel,
  onToggleBookmark,
  onUpdateSettings,
  onSubmitQuiz,
  onSaveHighlight,
  onSaveMemo,
}: ReaderStudioProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(
    record?.answers ?? [null, null, null],
  );
  const [submitted, setSubmitted] = useState<boolean>(
    Boolean(record?.submitted),
  );
  const [revealedQuestions, setRevealedQuestions] = useState<boolean[]>(
    record?.submitted ? [true, true, true] : [false, false, false],
  );
  const [activeQ, setActiveQ] = useState<number>(0);
  const [elapsed, setElapsed] = useState<number>(record?.readingSeconds ?? 0);
  const [timerRunning, setTimerRunning] = useState<boolean>(!record?.submitted);
  const [evidenceIdx, setEvidenceIdx] = useState<number | null>(null);
  const [memoDraft, setMemoDraft] = useState<string>(record?.memo ?? '');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'vocab' | 'memo'>('vocab');

  const paraRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAnswers(record?.answers ?? [null, null, null]);
    setSubmitted(Boolean(record?.submitted));
    setRevealedQuestions(
      record?.submitted ? [true, true, true] : [false, false, false],
    );
    setActiveQ(0);
    setElapsed(record?.readingSeconds ?? 0);
    setTimerRunning(!record?.submitted);
    setEvidenceIdx(null);
    setMemoDraft(record?.memo ?? '');
    setSettingsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [passage.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Close settings popover on outside click
  useEffect(() => {
    if (!settingsOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [settingsOpen]);

  const highlightedParagraphs = record?.highlightedParagraphs ?? [];
  const charCount = getPassageCharCount(passage);

  const handleSelectChoice = (qIdx: number, choiceIdx: number) => {
    if (submitted) return;
    if (settings.instantFeedback && revealedQuestions[qIdx]) return;

    const next = [...answers];
    next[qIdx] = choiceIdx;
    setAnswers(next);

    if (settings.instantFeedback) {
      const nextRev = [...revealedQuestions];
      nextRev[qIdx] = true;
      setRevealedQuestions(nextRev);
      if (next.every((a) => a !== null)) {
        setSubmitted(true);
        setTimerRunning(false);
        onSubmitQuiz(next, elapsed);
      }
    }
  };

  const handleSubmitAll = () => {
    setSubmitted(true);
    setRevealedQuestions([true, true, true]);
    setTimerRunning(false);
    onSubmitQuiz(answers, elapsed);
  };

  const handleRetry = () => {
    setAnswers([null, null, null]);
    setSubmitted(false);
    setRevealedQuestions([false, false, false]);
    setActiveQ(0);
    setEvidenceIdx(null);
    setElapsed(0);
    setTimerRunning(true);
  };

  const handleToggleHighlight = (paraIndex: number) => {
    const exists = highlightedParagraphs.includes(paraIndex);
    const next = exists
      ? highlightedParagraphs.filter((i) => i !== paraIndex)
      : [...highlightedParagraphs, paraIndex].sort((a, b) => a - b);
    onSaveHighlight(next);
  };

  const handleJumpToEvidence = (paraIndex: number) => {
    const safeIdx = Math.max(
      0,
      Math.min(paraIndex, passage.paragraphs.length - 1),
    );
    setEvidenceIdx(safeIdx);
    paraRefs.current[safeIdx]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    window.setTimeout(() => {
      setEvidenceIdx((curr) => (curr === safeIdx ? null : curr));
    }, 3000);
  };

  const score = passage.questions.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.answerIndex ? 1 : 0),
    0,
  );
  const allAnswered = answers.every((a) => a !== null);
  const currentQ = passage.questions[activeQ];
  const selected = answers[activeQ];
  const isRevealed = submitted || revealedQuestions[activeQ];
  const isCorrect = selected === currentQ.answerIndex;

  return (
    <div className="container">
      {/* Single Clean Studio Bar */}
      <div className="studio-bar">
        <div className="studio-bar-left">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onBack}
          >
            <ArrowLeft size={15} />
            <span>학습 홈</span>
          </button>
          <span className="studio-crumb">
            {DIFFICULTY_META[passage.difficulty].label} · {stepNumber} /{' '}
            {totalInLevel}번째
          </span>
        </div>

        <div className="studio-bar-right">
          <div className="timer-minimal">
            <Clock size={13} />
            <span>{formatSeconds(elapsed)}</span>
            <button
              type="button"
              style={{
                border: 'none',
                background: 'transparent',
                padding: 0,
                display: 'inline-flex',
                color: 'var(--brand)',
              }}
              aria-label={timerRunning ? '타이머 정지' : '타이머 재개'}
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
          </div>

          {/* Aa Settings Popover */}
          <div className="popover-wrap" ref={popoverRef}>
            <button
              type="button"
              className={`btn-icon ${settingsOpen ? 'active' : ''}`}
              aria-label="보기 설정"
              title="보기 설정 (배경·서체·크기)"
              onClick={() => setSettingsOpen((o) => !o)}
            >
              <Type size={15} />
            </button>

            {settingsOpen && (
              <div className="settings-popover" role="dialog" aria-label="읽기 보기 설정">
                <div className="popover-row">
                  <span className="popover-label">배경 테마</span>
                  <div className="popover-options">
                    {(
                      [
                        ['paper', '세이지'],
                        ['sepia', '미색'],
                        ['dark', '야간'],
                      ] as [ReaderTheme, string][]
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={`pop-opt ${
                          settings.theme === val ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateSettings({ ...settings, theme: val })
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="popover-row">
                  <span className="popover-label">서체</span>
                  <div className="popover-options cols-2">
                    {(
                      [
                        ['serif', '명조체'],
                        ['sans', '고딕체'],
                      ] as [ReaderFont, string][]
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={`pop-opt ${
                          settings.font === val ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateSettings({ ...settings, font: val })
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="popover-row">
                  <span className="popover-label">글자 크기</span>
                  <div className="popover-options cols-4">
                    {[15, 17, 19, 21].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`pop-opt ${
                          settings.fontSize === sz ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateSettings({ ...settings, fontSize: sz })
                        }
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="popover-row">
                  <span className="popover-label">표시 옵션</span>
                  <div className="popover-options cols-2">
                    <button
                      type="button"
                      className={`pop-opt ${
                        settings.showParagraphNumbers ? 'active' : ''
                      }`}
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          showParagraphNumbers: !settings.showParagraphNumbers,
                        })
                      }
                    >
                      문단 번호
                    </button>
                    <button
                      type="button"
                      className={`pop-opt ${
                        settings.instantFeedback ? 'active' : ''
                      }`}
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          instantFeedback: !settings.instantFeedback,
                        })
                      }
                    >
                      즉시 채점
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`btn-icon ${isBookmarked ? 'active' : ''}`}
            aria-label={isBookmarked ? '북마크 해제' : '북마크'}
            title="북마크"
            onClick={onToggleBookmark}
          >
            <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className="btn-icon"
            disabled={!hasPrev}
            aria-label="이전 완료 지문"
            title="이전 순서 지문"
            onClick={onPrev}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            disabled={!hasNext || !submitted}
            aria-label="다음 순서 지문"
            title={
              submitted
                ? '다음 순서 지문으로'
                : '현재 지문을 완료하면 다음 순서로 이동합니다'
            }
            onClick={onNext}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Split Studio */}
      <div className="studio-grid">
        {/* Left: Calm Book Canvas */}
        <article
          className={`reader-pane theme-${settings.theme} font-${settings.font}`}
        >
          <header className="passage-header">
            <div className="passage-kicker">
              {DIFFICULTY_META[passage.difficulty].label} · {passage.category} ·{' '}
              {passage.genre} · 약 {passage.estimatedMinutes}분 ({charCount}자)
            </div>
            <h1 className="passage-title">{passage.title}</h1>
            <p className="passage-guide">{passage.authorNote}</p>
          </header>

          <div
            className="passage-body"
            style={{ fontSize: `${settings.fontSize}px` }}
          >
            {passage.paragraphs.map((para, idx) => {
              const isHl = highlightedParagraphs.includes(idx);
              const isEv = evidenceIdx === idx;
              return (
                <p
                  key={idx}
                  ref={(el) => {
                    paraRefs.current[idx] = el;
                  }}
                  className={`passage-para ${
                    passage.isVerse ? 'verse-stanza' : ''
                  } ${isHl ? 'user-highlighted' : ''} ${
                    isEv ? 'evidence-pulse' : ''
                  }`}
                  onClick={() => handleToggleHighlight(idx)}
                  title="문단을 클릭해 형광펜 표시"
                >
                  {settings.showParagraphNumbers && (
                    <span className="para-num">
                      {passage.isVerse ? `${idx + 1}연` : `${idx + 1}`}
                    </span>
                  )}
                  {para}
                </p>
              );
            })}
          </div>

          {/* Quiet Tabbed Bottom Drawer */}
          <section className="reader-drawer">
            <div className="drawer-tabs">
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`drawer-tab-btn ${
                    drawerTab === 'vocab' ? 'active' : ''
                  }`}
                  onClick={() => setDrawerTab('vocab')}
                >
                  핵심 어휘 ({passage.vocabulary.length})
                </button>
                <button
                  type="button"
                  className={`drawer-tab-btn ${
                    drawerTab === 'memo' ? 'active' : ''
                  }`}
                  onClick={() => setDrawerTab('memo')}
                >
                  한 줄 메모
                </button>
              </div>
              <span
                style={{ fontSize: '0.74rem', color: 'var(--reader-muted)' }}
              >
                문단 클릭 시 형광펜 저장
              </span>
            </div>

            {drawerTab === 'vocab' ? (
              <div className="vocab-list">
                {passage.vocabulary.map((v) => (
                  <div key={v.term} className="vocab-row">
                    <span className="vocab-term">{v.term}</span>
                    <span>{v.meaning}</span>
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                className="memo-textarea"
                placeholder="읽으며 떠오른 생각이나 핵심 요약을 남겨 보세요. (자동 저장)"
                value={memoDraft}
                onChange={(e) => {
                  setMemoDraft(e.target.value);
                  onSaveMemo(e.target.value);
                }}
              />
            )}
          </section>
        </article>

        {/* Right: Focused Step-by-Step Quiz Card */}
        <aside className="quiz-pane" aria-label="문해력 문제 풀이">
          {submitted && (
            <div className="score-summary-card">
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
                  {score} / 3 정답{' '}
                  <span style={{ color: 'var(--brand)', fontWeight: 700 }}>
                    {score === 3
                      ? '· 완벽 이해'
                      : score === 2
                        ? '· 우수'
                        : '· 복습 추천'}
                  </span>
                </div>
                <div
                  style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}
                >
                  풀이 시간 {formatSeconds(elapsed)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRetry}
                >
                  <RotateCcw size={13} />
                  <span>다시 풀기</span>
                </button>
                {hasNext ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onNext}
                  >
                    <span>다음 순서 ({stepNumber + 1}/{totalInLevel})</span>
                    <ChevronRight size={14} />
                  </button>
                ) : nextLevelLabel && onGoNextLevel ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onGoNextLevel}
                  >
                    <span>{nextLevelLabel} 시작</span>
                    <ChevronRight size={14} />
                  </button>
                ) : null}
              </div>
            </div>
          )}

          <div className="quiz-card">
            <div className="quiz-step-bar" role="tablist">
              {passage.questions.map((q, idx) => {
                const rev = submitted || revealedQuestions[idx];
                const ans = answers[idx];
                let stateCls = '';
                if (rev && ans !== null) {
                  stateCls = ans === q.answerIndex ? 'correct' : 'wrong';
                } else if (ans !== null) {
                  stateCls = 'answered';
                }
                return (
                  <button
                    key={q.id}
                    type="button"
                    role="tab"
                    aria-selected={activeQ === idx}
                    className={`quiz-step-btn ${
                      activeQ === idx ? 'current' : ''
                    } ${stateCls}`}
                    onClick={() => setActiveQ(idx)}
                  >
                    <span>
                      {idx + 1}. {q.level}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="question-meta">
              <span>
                {activeQ + 1}단계 · {currentQ.level} (
                {LEVEL_META[currentQ.level].subtitle})
              </span>
              <span>
                {answers.filter((a) => a !== null).length} / 3 선택됨
              </span>
            </div>

            <p className="question-prompt">{currentQ.prompt}</p>

            {currentQ.contextBox && (
              <div className="context-box">
                <div className="context-box-label">보기</div>
                <div style={{ whiteSpace: 'pre-line' }}>
                  {formatContextBox(currentQ.contextBox)}
                </div>
              </div>
            )}

            <div className="choices-list">
              {currentQ.choices.map((choice, cIdx) => {
                const isSelected = selected === cIdx;
                let cls = '';
                if (isRevealed) {
                  if (cIdx === currentQ.answerIndex) {
                    cls = 'is-correct';
                  } else if (isSelected && cIdx !== currentQ.answerIndex) {
                    cls = 'is-wrong';
                  }
                } else if (isSelected) {
                  cls = 'selected';
                }

                return (
                  <button
                    key={cIdx}
                    type="button"
                    disabled={isRevealed}
                    className={`choice-btn ${cls}`}
                    onClick={() => handleSelectChoice(activeQ, cIdx)}
                  >
                    <span className="choice-marker">
                      {CHOICE_MARKERS[cIdx]}
                    </span>
                    <span>{choice}</span>
                  </button>
                );
              })}
            </div>

            {isRevealed && (
              <div className="explanation-box">
                <div className="explanation-header">
                  <span
                    className={`explanation-status ${isCorrect ? 'ok' : 'no'}`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 size={14} /> 정답입니다 (
                        {CHOICE_MARKERS[currentQ.answerIndex]})
                      </>
                    ) : (
                      <>
                        <XCircle size={14} /> 오답 · 정답{' '}
                        {CHOICE_MARKERS[currentQ.answerIndex]}
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    className="evidence-btn"
                    onClick={() =>
                      handleJumpToEvidence(currentQ.evidenceParagraph)
                    }
                  >
                    <Lightbulb size={12} />
                    <span>
                      근거 {passage.isVerse ? '연' : '문단'} [
                      {currentQ.evidenceParagraph + 1}]
                    </span>
                  </button>
                </div>
                <div>{currentQ.explanation}</div>
              </div>
            )}

            <div className="quiz-footer-row">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={activeQ === 0}
                onClick={() => setActiveQ((q) => Math.max(0, q - 1))}
              >
                <ChevronLeft size={15} />
                <span>이전 문항</span>
              </button>

              {activeQ < 2 ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveQ((q) => Math.min(2, q + 1))}
                >
                  <span>다음 문항</span>
                  <ChevronRight size={15} />
                </button>
              ) : !submitted ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!allAnswered}
                  onClick={handleSubmitAll}
                >
                  <span>
                    {allAnswered ? '채점하기' : '3문항 모두 선택하세요'}
                  </span>
                </button>
              ) : hasNext ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onNext}
                >
                  <span>다음 지문</span>
                  <ChevronRight size={15} />
                </button>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
