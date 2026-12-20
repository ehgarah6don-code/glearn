import { useMemo, useState } from 'react';
import { ArrowRight, StickyNote } from 'lucide-react';
import {
  CHOICE_MARKERS,
  DIFFICULTY_META,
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
    <div className="container-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">복습함</h1>
          <p className="page-subtitle">
            틀린 문항과 저장해 둔 지문·메모를 한곳에서 다시 확인하세요.
          </p>
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            className={`seg-btn ${tab === 'wrong' ? 'active' : ''}`}
            onClick={() => setTab('wrong')}
          >
            오답노트 <span className="seg-count">{wrongItems.length}</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'bookmarks' ? 'active' : ''}`}
            onClick={() => setTab('bookmarks')}
          >
            북마크·메모 <span className="seg-count">{savedPassages.length}</span>
          </button>
        </div>
      </div>

      {tab === 'wrong' ? (
        <>
          <div className="text-toggle-group" style={{ marginBottom: 16 }}>
            {(['all', '기초', '핵심', '심화'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                className={`text-toggle ${levelFilter === lv ? 'active' : ''}`}
                onClick={() => setLevelFilter(lv)}
              >
                {lv === 'all' ? '전체 단계' : lv}
              </button>
            ))}
          </div>

          {filteredWrong.length === 0 ? (
            <div className="empty-state">
              <h3>
                {wrongItems.length === 0
                  ? '오답노트가 비어 있습니다'
                  : '해당 단계에 오답이 없습니다'}
              </h3>
              <p>지문 풀이에서 틀린 문항이 생기면 자동으로 이곳에 정리됩니다.</p>
            </div>
          ) : (
            <div className="review-list">
              {filteredWrong.map(({ passage, question, userAnswer }) => (
                <article key={question.id} className="review-card">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {DIFFICULTY_META[passage.difficulty].label} ·{' '}
                      {question.level} · {passage.title}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectPassage(passage.id)}
                    >
                      <span>다시 풀기</span>
                      <ArrowRight size={13} />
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
                      fontSize: '0.84rem',
                      color: 'var(--danger)',
                      marginBottom: 4,
                    }}
                  >
                    내 답: {CHOICE_MARKERS[userAnswer]}{' '}
                    {question.choices[userAnswer]}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--ok)',
                      fontWeight: 600,
                      marginBottom: 12,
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
          )}
        </>
      ) : savedPassages.length === 0 ? (
        <div className="empty-state">
          <h3>저장된 북마크나 메모가 없습니다</h3>
          <p>지문을 읽으며 북마크, 형광펜, 한 줄 메모를 남겨 보세요.</p>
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
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}
                  >
                    {DIFFICULTY_META[p.difficulty].label} · {p.category} ·{' '}
                    {p.genre}
                    {rec?.highlightedParagraphs?.length
                      ? ` · 형광펜 ${rec.highlightedParagraphs.length}문단`
                      : ''}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {isBm && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onToggleBookmark(p.id)}
                      >
                        해제
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectPassage(p.id)}
                    >
                      <span>열기</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>

                <h3 className="card-title">{p.title}</h3>

                {rec?.memo?.trim() && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 9,
                      background: 'var(--bg)',
                      fontSize: '0.85rem',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'flex-start',
                    }}
                  >
                    <StickyNote
                      size={14}
                      style={{
                        flexShrink: 0,
                        marginTop: 3,
                        color: 'var(--brand)',
                      }}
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
