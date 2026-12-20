import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  RotateCcw,
  Search,
  Shuffle,
  Zap,
} from 'lucide-react';
import {
  ALL_GENRES,
  DIFFICULTY_COUNTS,
  getDailyFeaturedPassage,
} from '../data';
import {
  DIFFICULTY_META,
  getPassageCharCount,
  type Category,
  type Difficulty,
  type Passage,
  type UserState,
} from '../types';

interface LibraryViewProps {
  passages: Passage[];
  userState: UserState;
  onSelectPassage: (passageId: number) => void;
  onToggleBookmark: (passageId: number) => void;
  onStartRandom: (difficulty?: Difficulty) => void;
  onGoDrill: () => void;
}

type StatusFilter = 'all' | 'todo' | 'done' | 'bookmarked' | 'wrong';

const PAGE_SIZE = 18;

export function LibraryView({
  passages,
  userState,
  onSelectPassage,
  onToggleBookmark,
  onStartRandom,
  onGoDrill,
}: LibraryViewProps) {
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [genre, setGenre] = useState<string>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const dailyPassage = useMemo(() => getDailyFeaturedPassage(), []);

  const summary = useMemo(() => {
    let completed = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    for (const p of passages) {
      const rec = userState.records[p.id];
      if (rec?.submitted) {
        completed++;
        p.questions.forEach((q, idx) => {
          if (rec.answers[idx] !== null) {
            totalAnswered++;
            if (rec.answers[idx] === q.answerIndex) totalCorrect++;
          }
        });
      }
    }
    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    return { completed, accuracy };
  }, [passages, userState.records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return passages.filter((p) => {
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (genre !== 'all' && p.genre !== genre) return false;

      const rec = userState.records[p.id];
      const isDone = Boolean(rec?.submitted);
      const isBookmarked = userState.bookmarks.includes(p.id);
      const hasWrong =
        isDone &&
        p.questions.some(
          (item, idx) =>
            rec?.answers[idx] !== null &&
            rec?.answers[idx] !== item.answerIndex,
        );

      if (status === 'todo' && isDone) return false;
      if (status === 'done' && !isDone) return false;
      if (status === 'bookmarked' && !isBookmarked) return false;
      if (status === 'wrong' && !hasWrong) return false;

      if (q) {
        const haystack = [
          p.code,
          p.title,
          p.genre,
          p.topicTag,
          ...p.paragraphs,
          ...p.vocabulary.map((v) => v.term),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [passages, difficulty, category, genre, status, query, userState]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visiblePassages = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasFilters =
    difficulty !== 'all' ||
    category !== 'all' ||
    genre !== 'all' ||
    status !== 'all' ||
    query.trim() !== '';

  const resetFilters = () => {
    setDifficulty('all');
    setCategory('all');
    setGenre('all');
    setStatus('all');
    setQuery('');
    setPage(1);
  };

  return (
    <div className="container">
      {/* Calm Editorial Top Header */}
      <section className="library-head">
        <div>
          <h1 className="library-title">깊이 읽는 문해력 라이브러리</h1>
          <p className="library-sub">
            문학·비문학 100편과 기초·핵심·심화 300문항 · 완료{' '}
            {summary.completed}편
            {summary.completed > 0 ? ` · 정답률 ${summary.accuracy}%` : ''}
          </p>
        </div>
        <div className="library-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              onStartRandom(difficulty === 'all' ? undefined : difficulty)
            }
          >
            <Shuffle size={14} />
            <span>랜덤 지문</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onGoDrill}
          >
            <Zap size={14} />
            <span>문해력 드릴</span>
          </button>
        </div>
      </section>

      {/* Subtle 1-line Daily Featured Strip */}
      <div
        className="featured-strip"
        role="button"
        tabIndex={0}
        onClick={() => onSelectPassage(dailyPassage.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectPassage(dailyPassage.id);
          }
        }}
      >
        <div className="featured-strip-left">
          <span className="tag tag-brand">오늘의 지문</span>
          <span className="featured-strip-title">{dailyPassage.title}</span>
          <span className="featured-strip-meta">
            {DIFFICULTY_META[dailyPassage.difficulty].label} ·{' '}
            {dailyPassage.genre} · 약 {dailyPassage.estimatedMinutes}분
          </span>
        </div>
        <ArrowRight size={16} color="var(--ink-muted)" />
      </div>

      {/* Streamlined Filter Bar */}
      <section className="filter-bar" aria-label="지문 탐색 필터">
        <div className="filter-primary-row">
          <div className="segmented" role="tablist" aria-label="난이도">
            <button
              type="button"
              className={`seg-btn ${difficulty === 'all' ? 'active' : ''}`}
              onClick={() => {
                setDifficulty('all');
                setPage(1);
              }}
            >
              전체 <span className="seg-count">{passages.length}</span>
            </button>
            {(['elementary', 'middle', 'high_adult'] as Difficulty[]).map(
              (d) => (
                <button
                  key={d}
                  type="button"
                  className={`seg-btn ${difficulty === d ? 'active' : ''}`}
                  onClick={() => {
                    setDifficulty(d);
                    setPage(1);
                  }}
                >
                  {DIFFICULTY_META[d].label}
                  <span className="seg-count">{DIFFICULTY_COUNTS[d]}</span>
                </button>
              ),
            )}
          </div>

          <div className="search-box">
            <Search size={15} />
            <input
              type="search"
              className="search-input"
              placeholder="제목, 주제, 어휘 검색..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="filter-secondary-row">
          <div className="text-toggle-group" role="group" aria-label="영역">
            {(['all', '문학', '비문학'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`text-toggle ${category === cat ? 'active' : ''}`}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
              >
                {cat === 'all' ? '전체 영역' : cat}
              </button>
            ))}
          </div>

          <select
            className="minimal-select"
            aria-label="세부 분야"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">분야 전체</option>
            {ALL_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            className="minimal-select"
            aria-label="풀이 상태"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              setPage(1);
            }}
          >
            <option value="all">상태 전체</option>
            <option value="todo">안 푼 지문</option>
            <option value="done">완료한 지문</option>
            <option value="bookmarked">북마크</option>
            <option value="wrong">오답 있음</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetFilters}
            >
              <RotateCcw size={13} />
              <span>초기화</span>
            </button>
          )}

          <span className="result-count">{filtered.length}편</span>
        </div>
      </section>

      {/* Passage Grid */}
      {visiblePassages.length === 0 ? (
        <div className="empty-state">
          <h3>조건에 맞는 지문이 없습니다</h3>
          <p>검색어나 필터를 조정해 다른 지문을 찾아보세요.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={resetFilters}
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <>
          <div className="passage-grid">
            {visiblePassages.map((p) => {
              const rec = userState.records[p.id];
              const isDone = Boolean(rec?.submitted);
              const isBookmarked = userState.bookmarks.includes(p.id);
              const chars = getPassageCharCount(p);

              return (
                <article
                  key={p.id}
                  className={`passage-card ${isDone ? 'completed' : ''}`}
                  onClick={() => onSelectPassage(p.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPassage(p.id);
                    }
                  }}
                >
                  <div className="card-meta-row">
                    <span className="card-meta-text">
                      {DIFFICULTY_META[p.difficulty].shortLabel} · {p.category} ·{' '}
                      {p.genre}
                    </span>
                    <button
                      type="button"
                      className={`bookmark-btn-quiet ${
                        isBookmarked ? 'active' : ''
                      }`}
                      aria-label={isBookmarked ? '북마크 해제' : '북마크 추가'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(p.id);
                      }}
                    >
                      <Bookmark
                        size={15}
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <h2 className="card-title">{p.title}</h2>

                  <p className="card-excerpt">
                    {p.paragraphs[0].replace(/\n/g, ' ')}
                  </p>

                  <div className="card-footer">
                    <span>
                      약 {p.estimatedMinutes}분 · {chars}자
                    </span>
                    <div
                      className="dot-row"
                      title="기초 · 핵심 · 심화 풀이 상태"
                    >
                      {p.questions.map((q, idx) => {
                        const ans = rec?.answers[idx];
                        let cls = '';
                        if (isDone && ans !== null && ans !== undefined) {
                          cls = ans === q.answerIndex ? 'ok' : 'no';
                        }
                        return <span key={q.id} className={`status-dot ${cls}`} />;
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="pagination-bar" aria-label="페이지 이동">
              <button
                type="button"
                className="page-btn"
                disabled={safePage === 1}
                onClick={() => {
                  setPage(safePage - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                이전
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (num) => (
                  <button
                    key={num}
                    type="button"
                    className={`page-btn ${safePage === num ? 'active' : ''}`}
                    onClick={() => {
                      setPage(num);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {num}
                  </button>
                ),
              )}
              <button
                type="button"
                className="page-btn"
                disabled={safePage === totalPages}
                onClick={() => {
                  setPage(safePage + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                다음
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
