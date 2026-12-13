import { useMemo } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Download,
  Gauge,
  Layers,
  Target,
  Trash2,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  LEVEL_META,
  getPassageCharCount,
  type Difficulty,
  type Passage,
  type QuestionLevel,
  type UserState,
} from '../types';

interface AnalyticsViewProps {
  passages: Passage[];
  userState: UserState;
  onResetProgress: () => void;
  onSelectPassage: (passageId: number) => void;
}

function CircularGauge({
  percent,
  color,
  title,
  sub,
}: {
  percent: number;
  color: string;
  title: string;
  sub: string;
}) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="gauge-item">
      <svg className="gauge-svg" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#e8e2d6"
          strokeWidth="8"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 40 40)"
        />
        <text
          x="40"
          y="44"
          textAnchor="middle"
          fontSize="15"
          fontWeight="800"
          fill="#1e242b"
        >
          {percent}%
        </text>
      </svg>
      <div className="gauge-title">{title}</div>
      <div className="gauge-sub">{sub}</div>
    </div>
  );
}

export function AnalyticsView({
  passages,
  userState,
  onResetProgress,
  onSelectPassage,
}: AnalyticsViewProps) {
  const stats = useMemo(() => {
    let completed = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    let totalChars = 0;
    let totalSeconds = 0;

    const byDifficulty: Record<
      Difficulty,
      { total: number; done: number; correct: number; answered: number }
    > = {
      elementary: { total: 0, done: 0, correct: 0, answered: 0 },
      middle: { total: 0, done: 0, correct: 0, answered: 0 },
      high_adult: { total: 0, done: 0, correct: 0, answered: 0 },
    };

    const byLevel: Record<
      QuestionLevel,
      { correct: number; answered: number }
    > = {
      기초: { correct: 0, answered: 0 },
      핵심: { correct: 0, answered: 0 },
      심화: { correct: 0, answered: 0 },
    };

    const byCategory = {
      문학: { total: 0, done: 0, correct: 0, answered: 0 },
      비문학: { total: 0, done: 0, correct: 0, answered: 0 },
    };

    const genreMap = new Map<
      string,
      { total: number; done: number; correct: number; answered: number }
    >();

    for (const p of passages) {
      byDifficulty[p.difficulty].total++;
      byCategory[p.category].total++;
      const gStat = genreMap.get(p.genre) ?? {
        total: 0,
        done: 0,
        correct: 0,
        answered: 0,
      };
      gStat.total++;

      const rec = userState.records[p.id];
      if (rec?.submitted) {
        completed++;
        byDifficulty[p.difficulty].done++;
        byCategory[p.category].done++;
        gStat.done++;

        totalChars += getPassageCharCount(p);
        totalSeconds += rec.readingSeconds || 0;

        p.questions.forEach((q, idx) => {
          const ans = rec.answers[idx];
          if (ans !== null && ans !== undefined) {
            totalAnswered++;
            byDifficulty[p.difficulty].answered++;
            byCategory[p.category].answered++;
            byLevel[q.level].answered++;
            gStat.answered++;

            if (ans === q.answerIndex) {
              totalCorrect++;
              byDifficulty[p.difficulty].correct++;
              byCategory[p.category].correct++;
              byLevel[q.level].correct++;
              gStat.correct++;
            }
          }
        });
      }

      genreMap.set(p.genre, gStat);
    }

    const avgAccuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const avgCpm =
      totalSeconds >= 10 ? Math.round((totalChars / totalSeconds) * 60) : 0;

    const topGenres = Array.from(genreMap.entries())
      .filter(([, s]) => s.done > 0)
      .sort((a, b) => b[1].done - a[1].done)
      .slice(0, 8);

    return {
      completed,
      avgAccuracy,
      totalChars,
      avgCpm,
      byDifficulty,
      byLevel,
      byCategory,
      topGenres,
    };
  }, [passages, userState.records]);

  const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

  const basicAcc = pct(stats.byLevel['기초'].correct, stats.byLevel['기초'].answered);
  const coreAcc = pct(stats.byLevel['핵심'].correct, stats.byLevel['핵심'].answered);
  const advAcc = pct(stats.byLevel['심화'].correct, stats.byLevel['심화'].answered);

  const literacyAdvice = useMemo(() => {
    if (stats.completed === 0) {
      return '아직 완료한 지문이 없습니다. 관심 있는 주제의 지문 1편부터 천천히 정독하며 문해력 진단을 시작해 보세요!';
    }
    const entries: [QuestionLevel, number][] = [
      ['기초', basicAcc],
      ['핵심', coreAcc],
      ['심화', advAcc],
    ];
    entries.sort((a, b) => a[1] - b[1]);
    const weakest = entries[0][0];
    if (entries[0][1] >= 85) {
      return '기초·핵심·심화 모든 영역에서 뛰어난 독해력을 보이고 있습니다! 한 단계 높은 난이도나 평소에 잘 읽지 않던 낯선 분야의 지문에 도전해 보세요.';
    }
    if (weakest === '기초') {
      return '세부 정보와 어휘를 확인하는 [기초] 문항의 정답률을 높여 보세요. 지문을 읽을 때 핵심 개념이 나오는 문단을 클릭해 형광펜으로 표시하는 습관이 큰 도움이 됩니다.';
    }
    if (weakest === '핵심') {
      return '글의 구조와 인과관계를 파악하는 [핵심] 문항을 집중 보완해 보세요. 각 문단의 중심 문장을 한 줄 메모에 요약해 보는 연습이 효과적입니다.';
    }
    return '<보기> 상황 적용과 비판적 사고를 요구하는 [심화] 문항에서 도약할 여지가 있습니다. 오답노트에서 근거 문단과 해설을 비교하며 원리를 새로운 사례에 적용해 보세요.';
  }, [stats.completed, basicAcc, coreAcc, advAcc]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glearn-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recentCompleted = useMemo(() => {
    return Object.values(userState.records)
      .filter((r) => r.submitted)
      .sort((a, b) =>
        (b.completedAt ?? '').localeCompare(a.completedAt ?? ''),
      )
      .slice(0, 6);
  }, [userState.records]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">나의 문해력 리포트</h1>
          <p className="page-subtitle">
            난이도별 성취도와 기초·핵심·심화 사고력 균형을 한눈에 점검해 보세요.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExport}
          >
            <Download size={15} />
            학습 기록 내보내기
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            onClick={() => {
              if (
                window.confirm(
                  '모든 풀이 기록, 북마크, 메모를 초기화할까요? 이 작업은 되돌릴 수 없습니다.',
                )
              ) {
                onResetProgress();
              }
            }}
          >
            <Trash2 size={15} />
            기록 초기화
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="stats-strip">
        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
            <Award size={21} />
          </div>
          <div>
            <div className="stat-label">전체 진도율</div>
            <div className="stat-value">
              {pct(stats.completed, passages.length)}%
              <span className="stat-sub">
                ({stats.completed}/{passages.length})
              </span>
            </div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--indigo-soft)', color: 'var(--indigo)' }}>
            <Target size={21} />
          </div>
          <div>
            <div className="stat-label">전체 정답률</div>
            <div className="stat-value">{stats.avgAccuracy}%</div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <BookOpen size={21} />
          </div>
          <div>
            <div className="stat-label">누적 정독 글자 수</div>
            <div className="stat-value">
              {stats.totalChars.toLocaleString()}
              <span className="stat-sub">자</span>
            </div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            <Gauge size={21} />
          </div>
          <div>
            <div className="stat-label">평균 정독 속도</div>
            <div className="stat-value">
              {stats.avgCpm > 0 ? `${stats.avgCpm}` : '-'}
              <span className="stat-sub">자/분</span>
            </div>
          </div>
        </div>
      </div>

      <div className="analytics-grid">
        {/* 3-Tier Cognitive Diagnosis */}
        <section className="panel-card">
          <h2 className="panel-title">
            <Layers size={18} color="var(--brand)" />
            <span>3단계 사고력 진단 (기초 · 핵심 · 심화)</span>
          </h2>
          <div className="gauges-row">
            <CircularGauge
              percent={basicAcc}
              color="#25804b"
              title="기초"
              sub={`${LEVEL_META['기초'].subtitle} (${stats.byLevel['기초'].correct}/${stats.byLevel['기초'].answered})`}
            />
            <CircularGauge
              percent={coreAcc}
              color="#2c63b8"
              title="핵심"
              sub={`${LEVEL_META['핵심'].subtitle} (${stats.byLevel['핵심'].correct}/${stats.byLevel['핵심'].answered})`}
            />
            <CircularGauge
              percent={advAcc}
              color="#c8533b"
              title="심화"
              sub={`${LEVEL_META['심화'].subtitle} (${stats.byLevel['심화'].correct}/${stats.byLevel['심화'].answered})`}
            />
          </div>
          <div className="advice-box">
            <strong>맞춤 문해력 코멘트:</strong> {literacyAdvice}
          </div>
        </section>

        {/* Difficulty Breakdown */}
        <section className="panel-card">
          <h2 className="panel-title">
            <BarChart3 size={18} color="var(--brand)" />
            <span>난이도별 진도 및 정답률</span>
          </h2>
          {(['elementary', 'middle', 'high_adult'] as Difficulty[]).map((d) => {
            const s = stats.byDifficulty[d];
            const progressPct = pct(s.done, s.total);
            const acc = pct(s.correct, s.answered);
            return (
              <div key={d} className="progress-row">
                <div className="progress-row-head">
                  <span>
                    <span
                      className={`badge ${DIFFICULTY_META[d].badgeClass}`}
                      style={{ marginRight: 8 }}
                    >
                      {DIFFICULTY_META[d].label}
                    </span>
                    {s.done} / {s.total}편 완료
                  </span>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    정답률 {s.answered > 0 ? `${acc}%` : '-'}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border)',
            }}
          >
            <h3
              style={{
                margin: '0 0 12px',
                fontSize: '0.92rem',
                fontWeight: 800,
              }}
            >
              문학 vs 비문학 균형
            </h3>
            {(['문학', '비문학'] as const).map((cat) => {
              const s = stats.byCategory[cat];
              const progressPct = pct(s.done, s.total);
              const acc = pct(s.correct, s.answered);
              return (
                <div key={cat} className="progress-row">
                  <div className="progress-row-head">
                    <span>
                      {cat} ({s.done}/{s.total}편)
                    </span>
                    <span style={{ color: 'var(--ink-muted)' }}>
                      정답률 {s.answered > 0 ? `${acc}%` : '-'}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${progressPct}%`,
                        background:
                          cat === '문학' ? 'var(--accent)' : 'var(--brand)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Genre Mastery */}
        <section className="panel-card">
          <h2 className="panel-title">
            <BookOpen size={18} color="var(--brand)" />
            <span>분야별 학습 현황</span>
          </h2>
          {stats.topGenres.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              지문을 1편 이상 풀면 분야별 정답률이 이곳에 기록됩니다.
            </p>
          ) : (
            stats.topGenres.map(([g, s]) => (
              <div key={g} className="progress-row">
                <div className="progress-row-head">
                  <span>
                    {g} ({s.done}/{s.total}편)
                  </span>
                  <span>정답률 {pct(s.correct, s.answered)}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${pct(s.correct, s.answered)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </section>

        {/* Recent Activity */}
        <section className="panel-card">
          <h2 className="panel-title">
            <Award size={18} color="var(--brand)" />
            <span>최근 완료한 지문</span>
          </h2>
          {recentCompleted.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              최근 완료 기록이 아직 없습니다.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentCompleted.map((rec) => {
                const p = passages.find((item) => item.id === rec.passageId);
                if (!p) return null;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPassage(p.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--ink-muted)',
                          fontWeight: 600,
                        }}
                      >
                        {p.code} · {DIFFICULTY_META[p.difficulty].label} ·{' '}
                        {p.genre}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {p.title}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        rec.lastScore === 3 ? 'level-basic' : 'badge-lit'
                      }`}
                    >
                      {rec.lastScore} / 3
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
