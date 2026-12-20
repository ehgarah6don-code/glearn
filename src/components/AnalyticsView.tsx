import { useMemo } from 'react';
import { Download, Trash2 } from 'lucide-react';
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
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="gauge-item">
      <svg className="gauge-svg" viewBox="0 0 74 74">
        <circle
          cx="37"
          cy="37"
          r={radius}
          fill="none"
          stroke="#d4e0d7"
          strokeWidth="6.5"
        />
        <circle
          cx="37"
          cy="37"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 37 37)"
        />
        <text
          x="37"
          y="41"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="#191d21"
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
  const drillHistory = userState.drillHistory ?? [];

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

    for (const p of passages) {
      byDifficulty[p.difficulty].total++;
      byCategory[p.category].total++;

      const rec = userState.records[p.id];
      if (rec?.submitted) {
        completed++;
        byDifficulty[p.difficulty].done++;
        byCategory[p.category].done++;
        totalChars += getPassageCharCount(p);
        totalSeconds += rec.readingSeconds || 0;

        p.questions.forEach((q, idx) => {
          const ans = rec.answers[idx];
          if (ans !== null && ans !== undefined) {
            totalAnswered++;
            byDifficulty[p.difficulty].answered++;
            byCategory[p.category].answered++;
            byLevel[q.level].answered++;
            if (ans === q.answerIndex) {
              totalCorrect++;
              byDifficulty[p.difficulty].correct++;
              byCategory[p.category].correct++;
              byLevel[q.level].correct++;
            }
          }
        });
      }
    }

    const avgAccuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const avgCpm =
      totalSeconds >= 10 ? Math.round((totalChars / totalSeconds) * 60) : 0;

    const drillAnswered = drillHistory.reduce((s, d) => s + d.total, 0);
    const drillCorrect = drillHistory.reduce((s, d) => s + d.correct, 0);
    const drillAcc =
      drillAnswered > 0 ? Math.round((drillCorrect / drillAnswered) * 100) : 0;

    return {
      completed,
      avgAccuracy,
      totalChars,
      avgCpm,
      byDifficulty,
      byLevel,
      byCategory,
      drillSessions: drillHistory.length,
      drillAnswered,
      drillAcc,
    };
  }, [passages, userState.records, drillHistory]);

  const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

  const basicAcc = pct(
    stats.byLevel['기초'].correct,
    stats.byLevel['기초'].answered,
  );
  const coreAcc = pct(
    stats.byLevel['핵심'].correct,
    stats.byLevel['핵심'].answered,
  );
  const advAcc = pct(
    stats.byLevel['심화'].correct,
    stats.byLevel['심화'].answered,
  );

  const advice = useMemo(() => {
    if (stats.completed === 0) {
      return '지문 1편을 완료하거나 드릴을 1회 진행하면 문해력 진단 리포트가 채워집니다.';
    }
    const entries: [QuestionLevel, number][] = [
      ['기초', basicAcc],
      ['핵심', coreAcc],
      ['심화', advAcc],
    ];
    entries.sort((a, b) => a[1] - b[1]);
    if (entries[0][1] >= 85) {
      return '기초·핵심·심화 모두 균형 있게 높은 독해력을 보이고 있습니다. 한 단계 높은 난이도나 낯선 분야에 도전해 보세요.';
    }
    if (entries[0][0] === '기초') {
      return '사실 확인을 묻는 [기초] 문항을 보완해 보세요. 핵심 어휘와 세부 조건이 나온 문단을 클릭해 형광펜으로 표시하며 읽으면 도움이 됩니다.';
    }
    if (entries[0][0] === '핵심') {
      return '글의 구조와 인과관계를 파악하는 [핵심] 문항을 집중 훈련해 보세요. 단문 드릴의 ‘핵심·요약’ 유형을 병행하면 효과적입니다.';
    }
    return '<보기> 적용과 비판적 추론을 요구하는 [심화] 문항에서 성장 여지가 큽니다. 드릴 메뉴에서 ‘심화 문항’만 집중 풀이해 보세요.';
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
      .slice(0, 5);
  }, [userState.records]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">문해력 리포트</h1>
          <p className="page-subtitle">
            지문 독해 성취도와 드릴 훈련 기록을 간결하게 확인하세요.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExport}
          >
            <Download size={14} />
            <span>기록 백업</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            onClick={() => {
              if (
                window.confirm(
                  '모든 풀이 기록, 드릴 기록, 북마크, 메모를 초기화할까요?',
                )
              ) {
                onResetProgress();
              }
            }}
          >
            <Trash2 size={14} />
            <span>초기화</span>
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">지문 완료</div>
          <div className="kpi-value">
            {stats.completed}
            <span className="kpi-sub">/ {passages.length}편</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">지문 정답률</div>
          <div className="kpi-value">
            {stats.completed > 0 ? `${stats.avgAccuracy}%` : '-'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">드릴 훈련</div>
          <div className="kpi-value">
            {stats.drillSessions}회
            <span className="kpi-sub">
              {stats.drillAnswered > 0 ? `정답률 ${stats.drillAcc}%` : '0문항'}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">누적 정독량</div>
          <div className="kpi-value">
            {stats.totalChars.toLocaleString()}
            <span className="kpi-sub">
              자{stats.avgCpm > 0 ? ` · ${stats.avgCpm}자/분` : ''}
            </span>
          </div>
        </div>
      </div>

      <div className="analytics-grid">
        <section className="panel-card">
          <h2 className="panel-title">3단계 사고력 진단</h2>
          <div className="gauges-row">
            <CircularGauge
              percent={basicAcc}
              color="#1f5b43"
              title="기초"
              sub={`${LEVEL_META['기초'].subtitle} (${stats.byLevel['기초'].correct}/${stats.byLevel['기초'].answered})`}
            />
            <CircularGauge
              percent={coreAcc}
              color="#2f6690"
              title="핵심"
              sub={`${LEVEL_META['핵심'].subtitle} (${stats.byLevel['핵심'].correct}/${stats.byLevel['핵심'].answered})`}
            />
            <CircularGauge
              percent={advAcc}
              color="#9b5a3c"
              title="심화"
              sub={`${LEVEL_META['심화'].subtitle} (${stats.byLevel['심화'].correct}/${stats.byLevel['심화'].answered})`}
            />
          </div>
          <div className="advice-box">{advice}</div>
        </section>

        <section className="panel-card">
          <h2 className="panel-title">난이도 및 영역별 진도</h2>
          {(['elementary', 'middle', 'high_adult'] as Difficulty[]).map((d) => {
            const s = stats.byDifficulty[d];
            return (
              <div key={d} className="progress-row">
                <div className="progress-row-head">
                  <span>
                    {DIFFICULTY_META[d].label} ({s.done}/{s.total})
                  </span>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {s.answered > 0
                      ? `정답률 ${pct(s.correct, s.answered)}%`
                      : '-'}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${pct(s.done, s.total)}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
            }}
          >
            {(['문학', '비문학'] as const).map((cat) => {
              const s = stats.byCategory[cat];
              return (
                <div key={cat} className="progress-row">
                  <div className="progress-row-head">
                    <span>
                      {cat} ({s.done}/{s.total})
                    </span>
                    <span style={{ color: 'var(--ink-muted)' }}>
                      {s.answered > 0
                        ? `정답률 ${pct(s.correct, s.answered)}%`
                        : '-'}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${pct(s.done, s.total)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel-card">
          <h2 className="panel-title">최근 완료한 지문</h2>
          {recentCompleted.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: 0 }}>
              아직 완료한 지문이 없습니다.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                      padding: '10px 12px',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        {DIFFICULTY_META[p.difficulty].label} · {p.genre}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {p.title}
                      </div>
                    </div>
                    <span
                      className={`tag ${
                        rec.lastScore === 3 ? 'tag-ok' : 'tag-brand'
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

        <section className="panel-card">
          <h2 className="panel-title">최근 드릴 기록</h2>
          {drillHistory.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: 0 }}>
              아직 완료한 드릴 세션이 없습니다.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {drillHistory.slice(0, 5).map((rec) => {
                const acc = Math.round((rec.correct / rec.total) * 100);
                return (
                  <div
                    key={rec.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{rec.label}</div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        최대 {rec.maxCombo}연속 정답
                      </div>
                    </div>
                    <span
                      className={`tag ${acc >= 80 ? 'tag-ok' : 'tag-brand'}`}
                    >
                      {rec.correct}/{rec.total} ({acc}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
