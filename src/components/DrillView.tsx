import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  SHORT_DRILLS,
  buildPassageTierDrillSet,
  buildShortDrillSet,
  buildVocabDrillSet,
  type ActiveDrillQuestion,
} from '../data/drills';
import {
  CHOICE_MARKERS,
  DIFFICULTY_META,
  DRILL_SKILLS,
  formatContextBox,
  type Difficulty,
  type DrillMode,
  type DrillSessionRecord,
  type DrillSkill,
  type Passage,
  type QuestionLevel,
} from '../types';

interface DrillViewProps {
  passages: Passage[];
  defaultDifficulty?: Difficulty;
  drillHistory: DrillSessionRecord[];
  onCompleteDrill: (record: DrillSessionRecord) => void;
  onOpenPassage: (passageId: number) => void;
}

type Phase = 'setup' | 'running' | 'result';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DrillView({
  passages,
  defaultDifficulty,
  drillHistory,
  onCompleteDrill,
  onOpenPassage,
}: DrillViewProps) {
  // Setup options
  const [mode, setMode] = useState<DrillMode>('short');
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>(
    defaultDifficulty ?? 'all',
  );
  const [skill, setSkill] = useState<'all' | DrillSkill>('all');
  const [level, setLevel] = useState<'all' | QuestionLevel>('all');
  const [count, setCount] = useState<number>(10);

  // Active session state
  const [phase, setPhase] = useState<Phase>('setup');
  const [sessionLabel, setSessionLabel] = useState<string>('');
  const [questions, setQuestions] = useState<ActiveDrillQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [results, setResults] = useState<
    { question: ActiveDrillQuestion; chosen: number; correct: boolean }[]
  >([]);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [elapsed, setElapsed] = useState<number>(0);
  const [passageOpen, setPassageOpen] = useState<boolean>(false);

  const availablePoolSize = useMemo(() => {
    if (mode === 'short') {
      return SHORT_DRILLS.filter(
        (d) =>
          (difficulty === 'all' || d.difficulty === difficulty) &&
          (skill === 'all' || d.skill === skill),
      ).length;
    }
    if (mode === 'vocab') {
      return passages
        .filter((p) => difficulty === 'all' || p.difficulty === difficulty)
        .reduce((sum, p) => sum + p.vocabulary.length, 0);
    }
    return passages
      .filter((p) => difficulty === 'all' || p.difficulty === difficulty)
      .reduce(
        (sum, p) =>
          sum +
          p.questions.filter((q) => level === 'all' || q.level === level)
            .length,
        0,
      );
  }, [mode, difficulty, skill, level, passages]);

  const effectiveCount = Math.min(count, availablePoolSize);

  // Timer during running phase
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const startSession = (customQuestions?: ActiveDrillQuestion[], label?: string) => {
    let qs = customQuestions;
    let lbl = label;

    if (!qs) {
      if (mode === 'short') {
        qs = buildShortDrillSet(difficulty, skill, effectiveCount);
        lbl = `단문 드릴 · ${skill === 'all' ? '전체 유형' : skill}`;
      } else if (mode === 'vocab') {
        qs = buildVocabDrillSet(passages, difficulty, effectiveCount);
        lbl = '어휘 스피드 드릴';
      } else {
        qs = buildPassageTierDrillSet(passages, difficulty, level, effectiveCount);
        lbl = `지문 단계 드릴 · ${level === 'all' ? '전체 단계' : level}`;
      }
    }

    if (!qs || qs.length === 0) return;

    setQuestions(qs);
    setSessionLabel(lbl ?? '문해력 드릴');
    setCurrentIdx(0);
    setSelected(null);
    setResults([]);
    setCombo(0);
    setMaxCombo(0);
    setElapsed(0);
    setPassageOpen(mode === 'passage');
    setPhase('running');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChoose = (choiceIdx: number) => {
    if (selected !== null) return;
    const q = questions[currentIdx];
    const isCorrect = choiceIdx === q.answerIndex;

    setSelected(choiceIdx);
    const nextCombo = isCorrect ? combo + 1 : 0;
    setCombo(nextCombo);
    if (nextCombo > maxCombo) setMaxCombo(nextCombo);

    setResults((prev) => [
      ...prev,
      { question: q, chosen: choiceIdx, correct: isCorrect },
    ]);
  };

  const handleNext = () => {
    if (selected === null) return;
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelected(null);
      setPassageOpen(mode === 'passage');
    } else {
      const correctCount = results.filter((r) => r.correct).length;
      const diffText =
        difficulty === 'all' ? '전체 난이도' : DIFFICULTY_META[difficulty].label;
      onCompleteDrill({
        id: `drill-${Date.now()}`,
        mode,
        difficulty,
        label: `${sessionLabel} (${diffText})`,
        total: questions.length,
        correct: correctCount,
        maxCombo,
        seconds: elapsed,
        completedAt: new Date().toISOString(),
      });
      setPhase('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard shortcuts during running phase (1-4 to pick, Enter for next)
  useEffect(() => {
    if (phase !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (selected === null && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleChoose(Number(e.key) - 1);
      } else if (selected !== null && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // ===== SETUP PHASE =====
  if (phase === 'setup') {
    return (
      <div className="container-narrow">
        <div className="page-header">
          <div>
            <h1 className="page-title">문해력 드릴</h1>
            <p className="page-subtitle">
              짧고 집중적인 문제 풀이로 어휘·문장 연결·요약·논리 감각을 빠르게
              단련하세요.
            </p>
          </div>
        </div>

        <div className="drill-setup-card">
          <div className="drill-option-row">
            <span className="drill-option-label">1. 훈련 모드</span>
            <div className="drill-mode-grid">
              <button
                type="button"
                className={`drill-mode-card ${mode === 'short' ? 'active' : ''}`}
                onClick={() => setMode('short')}
              >
                <span className="drill-mode-name">단문 집중 드릴</span>
                <span className="drill-mode-desc">
                  2~4문장 핵심 문단으로 어휘·접속어·요약·논리 훈련 (60문항)
                </span>
              </button>

              <button
                type="button"
                className={`drill-mode-card ${mode === 'vocab' ? 'active' : ''}`}
                onClick={() => setMode('vocab')}
              >
                <span className="drill-mode-name">어휘 스피드 드릴</span>
                <span className="drill-mode-desc">
                  100개 지문 속 핵심 어휘 300개를 실제 예문으로 빠르게 복습
                </span>
              </button>

              <button
                type="button"
                className={`drill-mode-card ${mode === 'passage' ? 'active' : ''}`}
                onClick={() => setMode('passage')}
              >
                <span className="drill-mode-name">지문 단계 드릴</span>
                <span className="drill-mode-desc">
                  기초·핵심·심화 300문항 중 원하는 단계만 골라 집중 풀이
                </span>
              </button>
            </div>
          </div>

          <div className="drill-option-row">
            <span className="drill-option-label">2. 난이도</span>
            <div className="chip-row">
              {(
                [
                  ['all', '전체 난이도'],
                  ['elementary', '초등 이하'],
                  ['middle', '중등'],
                  ['high_adult', '고등~성인'],
                ] as ['all' | Difficulty, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`option-chip ${difficulty === val ? 'active' : ''}`}
                  onClick={() => setDifficulty(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'short' && (
            <div className="drill-option-row">
              <span className="drill-option-label">3. 집중 영역</span>
              <div className="chip-row">
                <button
                  type="button"
                  className={`option-chip ${skill === 'all' ? 'active' : ''}`}
                  onClick={() => setSkill('all')}
                >
                  전체 유형
                </button>
                {DRILL_SKILLS.map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    className={`option-chip ${skill === sk ? 'active' : ''}`}
                    onClick={() => setSkill(sk)}
                  >
                    {sk}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'passage' && (
            <div className="drill-option-row">
              <span className="drill-option-label">3. 문제 단계</span>
              <div className="chip-row">
                {(['all', '기초', '핵심', '심화'] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={`option-chip ${level === lv ? 'active' : ''}`}
                    onClick={() => setLevel(lv)}
                  >
                    {lv === 'all' ? '전체 단계' : `${lv} 문항`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="drill-option-row">
            <span className="drill-option-label">문항 수</span>
            <div className="chip-row">
              {[5, 10, 15].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`option-chip ${count === n ? 'active' : ''}`}
                  onClick={() => setCount(n)}
                >
                  {n}문항
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              출제 가능 풀 {availablePoolSize}문항 중{' '}
              <strong>{effectiveCount}문항</strong> 랜덤 출제 · 키보드 1~4, Enter
              지원
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={effectiveCount === 0}
              onClick={() => startSession()}
            >
              <Play size={15} />
              <span>드릴 시작 ({effectiveCount}문항)</span>
            </button>
          </div>
        </div>

        {drillHistory.length > 0 && (
          <section style={{ marginTop: 28 }}>
            <h2
              style={{
                fontSize: '0.92rem',
                fontWeight: 700,
                color: 'var(--ink-secondary)',
                margin: '0 0 10px',
              }}
            >
              최근 드릴 기록
            </h2>
            <div className="drill-history-list" style={{ marginTop: 0 }}>
              {drillHistory.slice(0, 5).map((rec) => {
                const pct = Math.round((rec.correct / rec.total) * 100);
                return (
                  <div key={rec.id} className="drill-history-item">
                    <div>
                      <div style={{ fontWeight: 700 }}>{rec.label}</div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        {formatSec(rec.seconds)} · 최대 {rec.maxCombo}연속 정답
                      </div>
                    </div>
                    <span
                      className={`tag ${pct >= 80 ? 'tag-ok' : 'tag-brand'}`}
                    >
                      {rec.correct}/{rec.total} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ===== RUNNING PHASE =====
  if (phase === 'running' && questions[currentIdx]) {
    const q = questions[currentIdx];
    const progressPct = ((currentIdx + (selected !== null ? 1 : 0)) / questions.length) * 100;
    const isAnswered = selected !== null;
    const isCorrect = selected === q.answerIndex;

    return (
      <div className="container-narrow">
        <div className="drill-runner-top">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setPhase('setup')}
          >
            <ArrowLeft size={15} />
            <span>종료</span>
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              fontSize: '0.84rem',
              color: 'var(--ink-secondary)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span>
              <strong>{currentIdx + 1}</strong> / {questions.length}
            </span>
            {combo >= 2 && (
              <span
                className="tag tag-brand"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
              >
                <Flame size={12} /> {combo}연속
              </span>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={13} /> {formatSec(elapsed)}
            </span>
          </div>
        </div>

        <div className="drill-progress-track">
          <div
            className="drill-progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <article className="drill-question-card">
          <div className="question-meta">
            <span>
              {DIFFICULTY_META[q.difficulty].label} · {q.tag}
            </span>
            {q.passageContext && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                onClick={() => onOpenPassage(q.passageContext!.id)}
              >
                <BookOpen size={12} />
                <span>원문 지문 열기</span>
              </button>
            )}
          </div>

          <p className="question-prompt">{q.prompt}</p>

          {q.snippet && <div className="drill-snippet">{q.snippet}</div>}

          {q.passageContext && (
            <div className="drill-passage-toggle">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPassageOpen((o) => !o)}
              >
                <BookOpen size={14} />
                <span>
                  {q.passageContext.code} 「{q.passageContext.title}」 지문{' '}
                  {passageOpen ? '접기' : '펼쳐보기'}
                </span>
                {passageOpen ? (
                  <ChevronUp size={14} />
                ) : (
                  <ChevronDown size={14} />
                )}
              </button>

              {passageOpen && (
                <div className="drill-passage-drawer">
                  {q.passageContext.paragraphs.map((para, idx) => {
                    const isEvidence =
                      isAnswered && idx === q.passageContext!.evidenceParagraph;
                    return (
                      <p
                        key={idx}
                        style={{
                          margin: 0,
                          padding: isEvidence ? '8px 10px' : '0',
                          borderRadius: 8,
                          background: isEvidence ? '#fde9a2' : 'transparent',
                          whiteSpace: q.passageContext!.isVerse
                            ? 'pre-line'
                            : 'normal',
                        }}
                      >
                        <span className="para-num">{idx + 1}</span>
                        {para}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          )}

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
              let cls = '';
              if (isAnswered) {
                if (cIdx === q.answerIndex) {
                  cls = 'is-correct';
                } else if (cIdx === selected && cIdx !== q.answerIndex) {
                  cls = 'is-wrong';
                }
              }

              return (
                <button
                  key={cIdx}
                  type="button"
                  disabled={isAnswered}
                  className={`choice-btn ${cls}`}
                  onClick={() => handleChoose(cIdx)}
                >
                  <span className="choice-marker">{CHOICE_MARKERS[cIdx]}</span>
                  <span>{choice}</span>
                  {!isAnswered && <span className="kbd-hint">{cIdx + 1}</span>}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <>
              <div className="explanation-box">
                <div className="explanation-header">
                  <span
                    className={`explanation-status ${isCorrect ? 'ok' : 'no'}`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 size={14} /> 정답입니다!
                      </>
                    ) : (
                      <>
                        <XCircle size={14} /> 오답 · 정답은{' '}
                        {CHOICE_MARKERS[q.answerIndex]}
                      </>
                    )}
                  </span>
                </div>
                <div>{q.explanation}</div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginTop: 16,
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNext}
                >
                  <span>
                    {currentIdx + 1 < questions.length
                      ? '다음 문제'
                      : '결과 보기'}
                  </span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}
        </article>
      </div>
    );
  }

  // ===== RESULT PHASE =====
  const correctTotal = results.filter((r) => r.correct).length;
  const accuracy =
    results.length > 0 ? Math.round((correctTotal / results.length) * 100) : 0;
  const missedQuestions = results
    .filter((r) => !r.correct)
    .map((r) => r.question);

  return (
    <div className="container-narrow">
      <div className="drill-result-card">
        <span className="tag tag-brand">{sessionLabel} 완료</span>
        <div className="drill-score-big">
          {correctTotal} / {results.length}
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          정답률 {accuracy}%{' '}
          {accuracy >= 90
            ? '— 뛰어난 문해력 감각입니다!'
            : accuracy >= 70
              ? '— 안정적으로 잘 풀어냈어요.'
              : '— 오답 문제를 다시 풀며 핵심을 익혀 보세요.'}
        </div>

        <div className="drill-stat-row">
          <div className="drill-stat-box">
            <div className="kpi-label">소요 시간</div>
            <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>
              {formatSec(elapsed)}
            </div>
          </div>
          <div className="drill-stat-box">
            <div className="kpi-label">최대 연속 정답</div>
            <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>
              {maxCombo}연속
            </div>
          </div>
          <div className="drill-stat-box">
            <div className="kpi-label">오답 문항</div>
            <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>
              {missedQuestions.length}개
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          {missedQuestions.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                startSession(missedQuestions, `${sessionLabel} · 오답 재도전`)
              }
            >
              <RotateCcw size={15} />
              <span>틀린 {missedQuestions.length}문제 다시 풀기</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPhase('setup')}
          >
            <span>새 드릴 설정</span>
          </button>
        </div>
      </div>

      {missedQuestions.length > 0 && (
        <section style={{ marginTop: 22 }}>
          <h2
            style={{
              fontSize: '0.94rem',
              fontWeight: 700,
              margin: '0 0 12px',
              color: 'var(--ink-secondary)',
            }}
          >
            이번 세션 오답 정리
          </h2>
          <div className="review-list">
            {results
              .filter((r) => !r.correct)
              .map(({ question, chosen }) => (
                <article key={question.id} className="review-card">
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--ink-muted)',
                      marginBottom: 6,
                    }}
                  >
                    {DIFFICULTY_META[question.difficulty].label} · {question.tag}
                  </div>
                  <p
                    className="question-prompt"
                    style={{ marginBottom: 10, fontSize: '0.94rem' }}
                  >
                    {question.prompt}
                  </p>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--danger)',
                      marginBottom: 4,
                    }}
                  >
                    내 답: {CHOICE_MARKERS[chosen]} {question.choices[chosen]}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--ok)',
                      fontWeight: 600,
                      marginBottom: 10,
                    }}
                  >
                    정답: {CHOICE_MARKERS[question.answerIndex]}{' '}
                    {question.choices[question.answerIndex]}
                  </div>
                  <div className="explanation-box" style={{ marginTop: 0 }}>
                    {question.explanation}
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
