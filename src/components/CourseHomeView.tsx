import { useMemo } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Lock,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { COURSE_SEQUENCES, NEXT_DIFFICULTY } from '../data';
import {
  DIFFICULTY_META,
  getPassageCharCount,
  type Difficulty,
  type UserState,
} from '../types';

interface CourseHomeViewProps {
  selectedDifficulty: Difficulty;
  userState: UserState;
  onSelectDifficulty: (d: Difficulty) => void;
  onStartPassage: (passageId: number) => void;
  onGoDrill: (difficulty: Difficulty) => void;
}

const LEVELS: Difficulty[] = ['elementary', 'middle', 'high_adult'];

export function CourseHomeView({
  selectedDifficulty,
  userState,
  onSelectDifficulty,
  onStartPassage,
  onGoDrill,
}: CourseHomeViewProps) {
  const levelProgress = useMemo(() => {
    const result = {} as Record<
      Difficulty,
      { total: number; done: number; nextIndex: number }
    >;

    for (const d of LEVELS) {
      const seq = COURSE_SEQUENCES[d];
      let done = 0;
      let nextIndex = -1;
      seq.forEach((p, idx) => {
        const isDone = Boolean(userState.records[p.id]?.submitted);
        if (isDone) {
          done++;
        } else if (nextIndex === -1) {
          nextIndex = idx;
        }
      });
      result[d] = {
        total: seq.length,
        done,
        nextIndex,
      };
    }
    return result;
  }, [userState.records]);

  const sequence = COURSE_SEQUENCES[selectedDifficulty];
  const progress = levelProgress[selectedDifficulty];
  const isCourseFinished = progress.nextIndex === -1;
  const currentPassage = isCourseFinished
    ? sequence[0]
    : sequence[progress.nextIndex];
  const nextLevel = NEXT_DIFFICULTY[selectedDifficulty];
  const progressPct = Math.round((progress.done / progress.total) * 100);

  return (
    <div className="container-narrow">
      {/* Header */}
      <section className="course-intro">
        <h1 className="course-intro-title">수준을 고르면 순서대로 학습합니다</h1>
        <p className="course-intro-sub">
          지문을 고르느라 망설이지 마세요. 문학과 비문학이 번갈아 이어지는
          맞춤 커리큘럼을 한 편씩 차분하게 읽어 나갑니다.
        </p>
      </section>

      {/* Step 1: Level Selector (3 calm cards) */}
      <section className="level-selector-grid" role="radiogroup" aria-label="학습 수준 선택">
        {LEVELS.map((d) => {
          const stat = levelProgress[d];
          const pct = Math.round((stat.done / stat.total) * 100);
          const isActive = selectedDifficulty === d;
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={isActive}
              className={`level-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectDifficulty(d)}
            >
              <div className="level-card-top">
                <span className="level-card-name">
                  {DIFFICULTY_META[d].label}
                </span>
                <span className="level-card-count">
                  {stat.done} / {stat.total}
                </span>
              </div>
              <p className="level-card-desc">
                {DIFFICULTY_META[d].description}
              </p>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </section>

      {/* Step 2: Current Next Lesson Card */}
      <section className="next-lesson-card">
        <div className="next-lesson-top">
          <span className="tag tag-brand">
            {DIFFICULTY_META[selectedDifficulty].label} 코스 ·{' '}
            {isCourseFinished
              ? '전 과정 완료!'
              : `${progress.nextIndex + 1} / ${progress.total}번째 순서`}
          </span>
          <span className="next-lesson-pct">진도 {progressPct}%</span>
        </div>

        {isCourseFinished ? (
          <>
            <h2 className="next-lesson-title">
              {DIFFICULTY_META[selectedDifficulty].label} 코스 {progress.total}편을
              모두 완주했습니다!
            </h2>
            <p className="next-lesson-guide">
              꾸준한 정독으로 한 단계의 문해력 과정을 모두 마쳤습니다.
              {nextLevel
                ? ` 이제 ${DIFFICULTY_META[nextLevel].label} 코스로 이어가거나 완료한 지문을 다시 복습해 보세요.`
                : ' 100편의 지문을 끝까지 완주하셨습니다. 드릴과 오답노트로 실력을 다져 보세요.'}
            </p>
            <div className="next-lesson-actions">
              {nextLevel && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onSelectDifficulty(nextLevel)}
                >
                  <span>{DIFFICULTY_META[nextLevel].label} 코스로 이동</span>
                  <ArrowRight size={16} />
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onStartPassage(sequence[0].id)}
              >
                <RotateCcw size={15} />
                <span>1번째부터 다시 복습</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onGoDrill(selectedDifficulty)}
              >
                <Zap size={15} />
                <span>이 수준 드릴 풀기</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="next-lesson-meta">
              <span>
                {currentPassage.category} · {currentPassage.genre}
              </span>
              <span>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={13} /> 약 {currentPassage.estimatedMinutes}분 (
                {getPassageCharCount(currentPassage)}자)
              </span>
              <span>·</span>
              <span>기초 · 핵심 · 심화 3문항</span>
            </div>

            <h2 className="next-lesson-title">{currentPassage.title}</h2>
            <p className="next-lesson-guide">{currentPassage.authorNote}</p>

            <div className="next-lesson-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onStartPassage(currentPassage.id)}
              >
                <Play size={15} />
                <span>
                  {progress.nextIndex === 0
                    ? '1번째 학습 시작하기'
                    : `${progress.nextIndex + 1}번째 학습 이어하기`}
                </span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onGoDrill(selectedDifficulty)}
              >
                <Zap size={15} />
                <span>5분 드릴 풀기</span>
              </button>
            </div>
          </>
        )}
      </section>

      {/* Step 3: Calm Sequential Roadmap */}
      <section className="roadmap-card" aria-label="순서별 학습 진도">
        <div className="roadmap-head">
          <div>
            <h3 className="roadmap-title">
              {DIFFICULTY_META[selectedDifficulty].label} 순서별 학습 진도
            </h3>
            <p className="roadmap-sub">
              완료한 지문은 언제든 눌러 복습할 수 있고, 다음 지문은 순서대로
              자동 열립니다.
            </p>
          </div>
          <span className="roadmap-legend">
            완료 {progress.done} · 남은 순서 {progress.total - progress.done}
          </span>
        </div>

        <div className="step-grid">
          {sequence.map((p, idx) => {
            const rec = userState.records[p.id];
            const isDone = Boolean(rec?.submitted);
            const isCurrent = idx === progress.nextIndex;
            const isLocked = !isDone && !isCurrent;

            return (
              <button
                key={p.id}
                type="button"
                disabled={isLocked}
                className={`step-cell ${isDone ? 'done' : ''} ${
                  isCurrent ? 'current' : ''
                } ${isLocked ? 'locked' : ''}`}
                title={
                  isDone
                    ? `${idx + 1}번째 완료 · ${p.title} (${rec?.lastScore ?? 0}/3) — 클릭해 복습`
                    : isCurrent
                      ? `${idx + 1}번째 현재 순서 · ${p.title}`
                      : `${idx + 1}번째 · 이전 학습을 완료하면 열립니다`
                }
                onClick={() => {
                  if (!isLocked) onStartPassage(p.id);
                }}
              >
                <span className="step-cell-num">{idx + 1}</span>
                <span className="step-cell-icon">
                  {isDone ? (
                    <Check size={12} strokeWidth={2.8} />
                  ) : isCurrent ? (
                    <Play size={10} fill="currentColor" />
                  ) : (
                    <Lock size={10} />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
