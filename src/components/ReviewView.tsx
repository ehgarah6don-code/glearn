import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  StickyNote,
  XCircle,
} from 'lucide-react';
import {
  CHOICE_MARKERS,
  DIFFICULTY_META,
  LEVEL_META,
  formatContextBox,
  type Passage,
  type Question,
  type QuestionLevel,
  type UserState,
} from '../types';

interface ReviewViewProps {
  passages: Passage[];
  userState: UserState;
  onSelectPassage: (passageId: number) => void;
  onToggleBookmark: (passageId: number) => void;
}

interface WrongItem {
  passage: Passage;
  question: Question;
  userAnswer: number;
}

export function ReviewView({
  passages,
  userState,
  onSelectPassage,
  onToggleBookmark,
}: ReviewViewProps) {
  const [tab, setTab] = useState<'wrong' | 'bookmarks'>('wrong');
  const [levelFilter, setLevelFilter] = useState<'all' | QuestionLevel>('all');

  const wrongItems = useMemo<WrongItem[]>(() => {
    const list: WrongItem[] = [];
    for (const p of passages) {
      const rec = userState.records[p.id];
      if (!rec?.submitted) continue;
      p.questions.forEach((q, idx) => {
        const ans = rec.answers[idx];
        if (ans !== null && ans !== undefined && ans !== q.answerIndex) {
          list.push({ passage: p, question: q, userAnswer: ans });
        }
      });
    }
    return list;
  }, [passages, userState.records]);

  const filteredWrong = useMemo(() => {
    if (levelFilter === 'all') return wrongItems;
    return wrongItems.filter((item) => item.question.level === levelFilter);
  }, [wrongItems, levelFilter]);

  const savedPassages = useMemo(() => {
    return passages.filter((p) => {
      const isBm = userState.bookmarks.includes(p.id);
      const rec = userState.records[p.id];
      const hasMemo = Boolean(rec?.memo?.trim());
      const hasHighlight = (rec?.highlightedParagraphs?.length ?? 0) > 0;
      return isBm || hasMemo || hasHighlight;
    });
  }, [passages, userState]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">오답노트 & 북마크 복습함</h1>
          <p className="page-subtitle">
            틀렸던 문항의 해설을 다시 읽고, 표시해 둔 지문과 생각 메모를
            복습하세요.
          </p>
        </div>
      </div>

      <div className="review-tabs" role="tablist">
        <button
          type="button"
          className={`nav-tab ${tab === 'wrong' ? 'active' : ''}`}
          onClick={() => setTab('wrong')}
        >
          <XCircle size={16} />
          <span>오답노트 ({wrongItems.length})</span>
        </button>
        <button
          type="button"
          className={`nav-tab ${tab === 'bookmarks' ? 'active' : ''}`}
          onClick={() => setTab('bookmarks')}
        >
          <Bookmark size={16} />
          <span>북마크 · 메모 ({savedPassages.length})</span>
        </button>
      </div>

      {tab === 'wrong' ? (
        <>
          <div className="pill-group" style={{ marginBottom: 16 }}>
            {(['all', '기초', '핵심', '심화'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                className={`filter-pill ${levelFilter === lv ? 'active' : ''}`}
                onClick={() => setLevelFilter(lv)}
              >
                {lv === 'all' ? '전체 단계' : `${lv} 문항`}
              </button>
            ))}
          </div>

          {filteredWrong.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={38} color="var(--brand)" strokeWidth={1.6} />
              <h3>
                {wrongItems.length === 0
                  ? '현재 오답노트가 비어 있습니다!'
                  : '선택한 단계에 오답이 없습니다.'}
              </h3>
              <p>
                문제를 풀다 틀린 문항이 생기면 자동으로 이곳에 모여 집중 복습할
                수 있습니다.
              </p>
            </div>
          ) : (
            <div className="review-list">
              {filteredWrong.map(({ passage, question, userAnswer }) => (
                <article key={question.id} className="review-card">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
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
                          LEVEL_META[question.level].badgeClass
                        }`}
                      >
                        {question.level} · {LEVEL_META[question.level].subtitle}
                      </span>
                      <span className="badge badge-genre">
                        {passage.code} {passage.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onSelectPassage(passage.id)}
                    >
                      <span>지문으로 가서 다시 풀기</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  <p className="question-prompt">{question.prompt}</p>

                  {question.contextBox && (
                    <div className="context-box">
                      <div className="context-box-label">보기</div>
                      <div style={{ whiteSpace: 'pre-line' }}>
                        {formatContextBox(question.contextBox)}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'grid',
                      gap: 8,
                      fontSize: '0.86rem',
                      marginBottom: 12,
                    }}
                  >
                    <div
                      style={{
                        padding: '9px 12px',
                        borderRadius: 8,
                        background: 'var(--danger-soft)',
                        color: '#9e2626',
                      }}
                    >
                      <strong>내가 고른 답:</strong>{' '}
                      {CHOICE_MARKERS[userAnswer]}{' '}
                      {question.choices[userAnswer]}
                    </div>
                    <div
                      style={{
                        padding: '9px 12px',
                        borderRadius: 8,
                        background: '#e6f4ea',
                        color: '#14522d',
                      }}
                    >
                      <strong>정답:</strong>{' '}
                      {CHOICE_MARKERS[question.answerIndex]}{' '}
                      {question.choices[question.answerIndex]}
                    </div>
                  </div>

                  <div className="explanation-box" style={{ marginTop: 0 }}>
                    <strong>해설:</strong> {question.explanation}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : savedPassages.length === 0 ? (
        <div className="empty-state">
          <Bookmark size={38} strokeWidth={1.6} />
          <h3>저장된 북마크나 메모가 없습니다</h3>
          <p>
            마음에 드는 지문을 북마크하거나, 읽으면서 형광펜과 한 줄 메모를
            남겨 보세요.
          </p>
        </div>
      ) : (
        <div className="review-list">
          {savedPassages.map((p) => {
            const rec = userState.records[p.id];
            const isBm = userState.bookmarks.includes(p.id);
            return (
              <article key={p.id} className="review-card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 8,
                  }}
                >
                  <div className="card-badges">
                    <span
                      className={`badge ${
                        DIFFICULTY_META[p.difficulty].badgeClass
                      }`}
                    >
                      {DIFFICULTY_META[p.difficulty].label}
                    </span>
                    <span
                      className={`badge ${
                        p.category === '문학' ? 'badge-lit' : 'badge-nonlit'
                      }`}
                    >
                      {p.category}
                    </span>
                    <span className="badge badge-genre">{p.genre}</span>
                    {rec?.highlightedParagraphs?.length ? (
                      <span className="badge" style={{ background: 'var(--amber-soft)', color: '#8f600b' }}>
                        형광펜 {rec.highlightedParagraphs.length}문단
                      </span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {isBm && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggleBookmark(p.id)}
                      >
                        북마크 해제
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onSelectPassage(p.id)}
                    >
                      <span>지문 열기</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <h3 className="card-title" style={{ marginBottom: 6 }}>
                  {p.code}. {p.title}
                </h3>

                {rec?.memo?.trim() && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      fontSize: '0.86rem',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'flex-start',
                    }}
                  >
                    <StickyNote
                      size={15}
                      style={{ flexShrink: 0, marginTop: 3, color: 'var(--brand)' }}
                    />
                    <span>{rec.memo}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
