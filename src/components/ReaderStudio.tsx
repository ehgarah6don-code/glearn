import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Highlighter,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
  StickyNote,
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
  record?: PassageRecord;
  isBookmarked: boolean;
  settings: ReaderSettings;
  hasPrev: boolean;
  hasNext: boolean;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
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
  record,
  isBookmarked,
  settings,
  hasPrev,
  hasNext,
  onBack,
  onPrev,
  onNext,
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
  const [elapsed, setElapsed] = useState<number>(record?.readingSeconds ?? 0);
  const [timerRunning, setTimerRunning] = useState<boolean>(
    !record?.submitted,
  );
  const [evidenceIdx, setEvidenceIdx] = useState<number | null>(null);
  const [memoDraft, setMemoDraft] = useState<string>(record?.memo ?? '');

  const paraRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Reset local state when switching passages
  useEffect(() => {
    setAnswers(record?.answers ?? [null, null, null]);
    setSubmitted(Boolean(record?.submitted));
    setRevealedQuestions(
      record?.submitted ? [true, true, true] : [false, false, false],
    );
    setElapsed(record?.readingSeconds ?? 0);
    setTimerRunning(!record?.submitted);
    setEvidenceIdx(null);
    setMemoDraft(record?.memo ?? '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [passage.id]);

  // Reading timer
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const highlightedParagraphs = record?.highlightedParagraphs ?? [];
  const charCount = getPassageCharCount(passage);

  const handleSelectChoice = (qIdx: number, choiceIdx: number) => {
    if (submitted) return;
    if (settings.instantFeedback && revealedQuestions[qIdx]) return;

    const next = [...answers];
    next[qIdx] = choiceIdx;
    setAnswers(next);

    if (settings.instantFeedback) {
      const nextRevealed = [...revealedQuestions];
      nextRevealed[qIdx] = true;
      setRevealedQuestions(nextRevealed);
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
    const el = paraRefs.current[safeIdx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setEvidenceIdx((curr) => (curr === safeIdx ? null : curr));
    }, 3200);
  };

  const score = passage.questions.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.answerIndex ? 1 : 0),
    0,
  );
  const allAnswered = answers.every((a) => a !== null);
  const readingCpm =
    elapsed >= 10 ? Math.round((charCount / elapsed) * 60) : null;

  return (
    <div className="container">
      {/* Top Navigation & Timer */}
      <div className="studio-topbar">
        <div className="studio-topbar-left">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBack}
          >
            <ArrowLeft size={15} />
            <span>목록으로</span>
          </button>
          <span
            style={{
              fontSize: '0.86rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
            }}
          >
            {passage.code} / 100
          </span>
        </div>

        <div className="studio-topbar-right">
          <div className="timer-chip" title="집중 독서 타이머">
            <Clock size={14} />
            <span>{formatSeconds(elapsed)}</span>
            <button
              type="button"
              style={{
                border: 'none',
                background: 'transparent',
                padding: 2,
                display: 'inline-flex',
                color: 'var(--brand)',
              }}
              aria-label={timerRunning ? '타이머 일시정지' : '타이머 재개'}
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? <Pause size={14} /> : <Play size={14} />}
            </button>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${
              isBookmarked ? 'btn-accent' : 'btn-secondary'
            }`}
            onClick={onToggleBookmark}
          >
            <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? '북마크됨' : '북마크'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!hasPrev}
            onClick={onPrev}
          >
            <ArrowLeft size={14} />
            <span>이전 지문</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!hasNext}
            onClick={onNext}
          >
            <span>다음 지문</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Reader Customization Bar */}
      <div className="reader-toolbar" aria-label="독서 환경 설정">
        <div className="toolbar-group">
          <span className="toolbar-label">배경</span>
          {(
            [
              ['paper', '종이'],
              ['sepia', '미색'],
              ['dark', '야간'],
            ] as [ReaderTheme, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`tool-chip ${settings.theme === val ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, theme: val })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">서체</span>
          {(
            [
              ['serif', '명조'],
              ['sans', '고딕'],
            ] as [ReaderFont, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`tool-chip ${settings.font === val ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, font: val })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">글자 크기</span>
          {[15, 17, 19, 21].map((sz) => (
            <button
              key={sz}
              type="button"
              className={`tool-chip ${settings.fontSize === sz ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, fontSize: sz })}
            >
              {sz === 15 ? '작게' : sz === 17 ? '보통' : sz === 19 ? '크게' : '아주 크게'}
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className={`tool-chip ${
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
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="studio-grid">
        {/* Left: Reading Canvas */}
        <article
          className={`reader-pane theme-${settings.theme} font-${settings.font}`}
        >
          <header className="passage-header">
            <div className="card-badges">
              <span
                className={`badge ${
                  DIFFICULTY_META[passage.difficulty].badgeClass
                }`}
              >
                {DIFFICULTY_META[passage.difficulty].label}
              </span>
              <span
                className={`badge ${
                  passage.category === '문학' ? 'badge-lit' : 'badge-nonlit'
                }`}
              >
                {passage.category}
              </span>
              <span className="badge badge-genre">{passage.genre}</span>
              <span className="badge badge-genre">#{passage.topicTag}</span>
            </div>
            <h1 className="passage-title">{passage.title}</h1>
            <div className="passage-meta-line">
              <span>권장 독서 시간 약 {passage.estimatedMinutes}분</span>
              <span>·</span>
              <span>공백 제외 {charCount}자</span>
              <span>·</span>
              <span>
                {passage.isVerse
                  ? `총 ${passage.paragraphs.length}연`
                  : `총 ${passage.paragraphs.length}문단`}
              </span>
            </div>
          </header>

          <div className="author-note-box">
            <strong>읽기 길잡이</strong>
            {passage.authorNote}
          </div>

          <div
            className="passage-body"
            style={{ fontSize: `${settings.fontSize}px` }}
          >
            {passage.paragraphs.map((para, idx) => {
              const isHighlighted = highlightedParagraphs.includes(idx);
              const isEvidence = evidenceIdx === idx;
              return (
                <p
                  key={idx}
                  ref={(el) => {
                    paraRefs.current[idx] = el;
                  }}
                  className={`passage-para ${
                    passage.isVerse ? 'verse-stanza' : ''
                  } ${isHighlighted ? 'user-highlighted' : ''} ${
                    isEvidence ? 'evidence-pulse' : ''
                  }`}
                  onClick={() => handleToggleHighlight(idx)}
                  title="클릭하여 문단 형광펜 표시/해제"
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

          <div className="highlight-hint">
            <Highlighter size={14} />
            <span>
              중요한 문단을 클릭하면 형광펜으로 표시되어 자동 저장됩니다.
            </span>
          </div>

          {/* Vocabulary Section */}
          {passage.vocabulary.length > 0 && (
            <section className="vocab-section">
              <h2 className="vocab-heading">
                <BookOpen size={16} />
                <span>핵심 어휘 사전</span>
              </h2>
              <div className="vocab-grid">
                {passage.vocabulary.map((v) => (
                  <div key={v.term} className="vocab-card">
                    <span className="vocab-term">{v.term}</span>
                    <span>{v.meaning}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Personal Reading Memo */}
          <section className="memo-section">
            <h2 className="vocab-heading">
              <StickyNote size={16} />
              <span>나의 한 줄 생각 메모</span>
            </h2>
            <textarea
              className="memo-textarea"
              placeholder="지문을 읽고 떠오른 생각이나 핵심 요약을 자유롭게 남겨 보세요. (자동 저장)"
              value={memoDraft}
              onChange={(e) => {
                setMemoDraft(e.target.value);
                onSaveMemo(e.target.value);
              }}
            />
          </section>
        </article>

        {/* Right: 3-Tier Quiz Pane */}
        <aside className="quiz-pane" aria-label="문해력 문제 풀이">
          <div className="quiz-header-card">
            <div className="quiz-mode-row">
              <h2 className="quiz-title">
                <Sparkles size={17} color="var(--brand)" />
                <span>3단계 문해력 문제</span>
              </h2>
              <button
                type="button"
                className={`tool-chip ${
                  settings.instantFeedback ? 'active' : ''
                }`}
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    instantFeedback: !settings.instantFeedback,
                  })
                }
                title="선택 즉시 정답과 해설을 확인할지 설정합니다"
              >
                {settings.instantFeedback ? '즉시 채점 ON' : '한 번에 채점'}
              </button>
            </div>

            <div className="step-pills">
              {passage.questions.map((q, idx) => {
                const isRev = submitted || revealedQuestions[idx];
                const isAns = answers[idx] !== null;
                let cls = '';
                if (isRev && isAns) {
                  cls = answers[idx] === q.answerIndex ? 'correct' : 'wrong';
                } else if (isAns) {
                  cls = 'answered';
                }
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`step-pill ${cls}`}
                    onClick={() =>
                      questionRefs.current[idx]?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      })
                    }
                  >
                    {idx + 1}. {q.level}
                    <div
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 500,
                        opacity: 0.85,
                      }}
                    >
                      {LEVEL_META[q.level].subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {submitted && (
            <div className={`score-banner ${score < 3 ? 'partial' : ''}`}>
              <div>
                <div className="score-big">
                  {score} / 3 정답{' '}
                  {score === 3
                    ? '— 완벽한 독해!'
                    : score === 2
                      ? '— 아주 잘 읽었어요!'
                      : '— 해설과 근거 문단을 확인해 보세요'}
                </div>
                <div className="score-sub">
                  소요 시간 {formatSeconds(elapsed)}
                  {readingCpm ? ` · 정독 속도 약 분당 ${readingCpm}자` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-hero-light btn-sm"
                onClick={handleRetry}
              >
                <RotateCcw size={14} />
                다시 풀기
              </button>
            </div>
          )}

          {passage.questions.map((q, qIdx) => {
            const selected = answers[qIdx];
            const isRevealed = submitted || revealedQuestions[qIdx];
            const isCorrect = selected === q.answerIndex;

            return (
              <div
                key={q.id}
                ref={(el) => {
                  questionRefs.current[qIdx] = el;
                }}
                className={`question-card ${
                  isRevealed
                    ? isCorrect
                      ? 'graded-correct'
                      : 'graded-wrong'
                    : ''
                }`}
              >
                <div className="question-top">
                  <span className={`badge ${LEVEL_META[q.level].badgeClass}`}>
                    {qIdx + 1}단계 · {q.level} ({LEVEL_META[q.level].subtitle})
                  </span>
                  <span
                    style={{
                      fontSize: '0.74rem',
                      color: 'var(--ink-muted)',
                      fontWeight: 600,
                    }}
                  >
                    {q.id}
                  </span>
                </div>

                <p className="question-prompt">{q.prompt}</p>

                {q.contextBox && (
                  <div className="context-box">
                    <div className="context-box-label">보기</div>
                    <div style={{ whiteSpace: 'pre-line' }}>
                      {formatContextBox(q.contextBox)}
                    </div>
                  </div>
                )}

                <div className="choices-list">
                  {q.choices.map((choice, cIdx) => {
                    const isSelected = selected === cIdx;
                    let cls = '';
                    if (isRevealed) {
                      if (cIdx === q.answerIndex) {
                        cls = 'is-correct';
                      } else if (isSelected && cIdx !== q.answerIndex) {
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
                        onClick={() => handleSelectChoice(qIdx, cIdx)}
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
                        className={`explanation-status ${
                          isCorrect ? 'ok' : 'no'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 size={15} /> 정답입니다! (
                            {CHOICE_MARKERS[q.answerIndex]})
                          </>
                        ) : (
                          <>
                            <XCircle size={15} /> 오답 · 정답은{' '}
                            {CHOICE_MARKERS[q.answerIndex]}
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        className="evidence-btn"
                        onClick={() =>
                          handleJumpToEvidence(q.evidenceParagraph)
                        }
                      >
                        <Lightbulb size={13} />
                        <span>
                          근거 {passage.isVerse ? '연' : '문단'} [
                          {q.evidenceParagraph + 1}] 보기
                        </span>
                      </button>
                    </div>
                    <div>{q.explanation}</div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="quiz-submit-bar">
            {!submitted ? (
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!allAnswered}
                onClick={handleSubmitAll}
              >
                <CheckCircle2 size={17} />
                <span>
                  {allAnswered
                    ? '3문제 모두 채점하기'
                    : `남은 문제 ${
                        answers.filter((a) => a === null).length
                      }개를 선택하세요`}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={handleRetry}
                >
                  <RotateCcw size={16} />
                  <span>다시 풀기</span>
                </button>
                {hasNext && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={onNext}
                  >
                    <span>다음 지문 읽기</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
