import { useMemo, useState } from 'react';
import {
  BookMarked,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  Shuffle,
  Sparkles,
  Target,
  TrendingUp,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_GENRES,
  CATEGORY_COUNTS,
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
}

type StatusFilter = 'all' | 'todo' | 'done' | 'bookmarked' | 'wrong';

const PAGE_SIZE = 18;

export function LibraryView({
  passages,
  userState,
  onSelectPassage,
  onToggleBookmark,
  onStartRandom,
}: LibraryViewProps) {
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [genre, setGenre] = useState<string>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const dailyPassage = useMemo(() => getDailyFeaturedPassage(), []);

  // Aggregate metrics
  const metrics = useMemo(() => {
    let completed = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    let totalChars = 0;
    let perfectCount = 0;

    for (const p of passages) {
      const rec = userState.records[p.id];
      if (rec?.submitted) {
        completed++;
        totalChars += getPassageCharCount(p);
        let score = 0;
        p.questions.forEach((q, idx) => {
          if (rec.answers[idx] !== null) {
            totalAnswered++;
            if (rec.answers[idx] === q.answerIndex) {
              totalCorrect++;
              score++;
            }
          }
        });
        if (score === 3) perfectCount++;
      }
    }

    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    return { completed, accuracy, totalChars, perfectCount };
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
            rec?.answers[idx] !== null && rec?.answers[idx] !== item.answerIndex,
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
          p.authorNote,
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

  const resetFilters = () => {
    setDifficulty('all');
    setCategory('all');
    setGenre('all');
    setStatus('all');
    setQuery('');
    setPage(1);
  };

  const hasActiveFilters =
    difficulty !== 'all' ||
    category !== 'all' ||
    genre !== 'all' ||
    status !== 'all' ||
    query.trim() !== '';

  return (
    <div className="container">
      {/* Hero + Today's Featured */}
      <section className="hero-grid">
        <div className="hero-card">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} />
              <span>창작 지문 100편 · 3단계 문해력 300문항</span>
            </div>
            <h1 className="hero-title">
              짧은 스크롤을 넘어,
              <br />
              깊이 읽는 힘을 기르는 글Learn
            </h1>
            <p className="hero-desc">
              초등 이하부터 중등, 고등~성인까지 난이도별로 설계된 문학 45편과
              비문학 55편을 읽고 <strong>기초 · 핵심 · 심화</strong> 3단계
              문제로 문해력을 훈련해 보세요.
            </p>
          </div>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-hero-light"
              onClick={() => onStartRandom(difficulty === 'all' ? undefined : difficulty)}
            >
              <Shuffle size={16} />
              <span>
                {difficulty === 'all'
                  ? '안 푼 지문 바로 시작'
                  : `${DIFFICULTY_META[difficulty].label} 랜덤 도전`}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-hero-outline"
              onClick={() => {
                setDifficulty('elementary');
                setPage(1);
              }}
            >
              초등 이하 ({DIFFICULTY_COUNTS.elementary})
            </button>
            <button
              type="button"
              className="btn btn-hero-outline"
              onClick={() => {
                setDifficulty('middle');
                setPage(1);
              }}
            >
              중등 ({DIFFICULTY_COUNTS.middle})
            </button>
            <button
              type="button"
              className="btn btn-hero-outline"
              onClick={() => {
                setDifficulty('high_adult');
                setPage(1);
              }}
            >
              고등~성인 ({DIFFICULTY_COUNTS.high_adult})
            </button>
          </div>
        </div>

        <div className="daily-card">
          <div>
            <div className="daily-label">
              <BookMarked size={15} />
              <span>오늘의 추천 지문</span>
            </div>
            <div className="card-badges">
              <span
                className={`badge ${
                  DIFFICULTY_META[dailyPassage.difficulty].badgeClass
                }`}
              >
                {DIFFICULTY_META[dailyPassage.difficulty].label}
              </span>
              <span
                className={`badge ${
                  dailyPassage.category === '문학' ? 'badge-lit' : 'badge-nonlit'
                }`}
              >
                {dailyPassage.category}
              </span>
              <span className="badge badge-genre">{dailyPassage.genre}</span>
            </div>
            <h2 className="daily-title">{dailyPassage.title}</h2>
            <p className="daily-excerpt">{dailyPassage.paragraphs[0]}</p>
          </div>
          <div className="daily-footer">
            <span className="card-meta-item" style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              <Clock size={14} /> 약 {dailyPassage.estimatedMinutes}분 · #{dailyPassage.topicTag}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onSelectPassage(dailyPassage.id)}
            >
              <span>지금 읽기</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* Progress Strip */}
      <section className="stats-strip" aria-label="학습 현황 요약">
        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
            <CheckCircle2 size={21} />
          </div>
          <div>
            <div className="stat-label">완료한 지문</div>
            <div className="stat-value">
              {metrics.completed}
              <span className="stat-sub">/ {passages.length}편</span>
            </div>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--indigo-soft)', color: 'var(--indigo)' }}>
            <Target size={21} />
          </div>
          <div>
            <div className="stat-label">누적 정답률</div>
            <div className="stat-value">
              {metrics.accuracy}%
              <span className="stat-sub">만점 {metrics.perfectCount}편</span>
            </div>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <FileText size={21} />
          </div>
          <div>
            <div className="stat-label">누적 정독 글자</div>
            <div className="stat-value">
              {metrics.totalChars.toLocaleString()}
              <span className="stat-sub">자</span>
            </div>
          </div>
        </div>

        <div className="stat-tile">
          <div className="stat-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            <TrendingUp size={21} />
          </div>
          <div>
            <div className="stat-label">수록 콘텐츠</div>
            <div className="stat-value">
              {CATEGORY_COUNTS.문학 + CATEGORY_COUNTS.비문학}편
              <span className="stat-sub">
                문학 {CATEGORY_COUNTS.문학} · 비문학 {CATEGORY_COUNTS.비문학}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="filter-panel" aria-label="지문 필터 및 검색">
        <div className="filter-top-row">
          <div className="pill-group" role="group" aria-label="난이도 선택">
            <button
              type="button"
              className={`filter-pill ${difficulty === 'all' ? 'active' : ''}`}
              onClick={() => {
                setDifficulty('all');
                setPage(1);
              }}
            >
              전체 난이도 <span className="pill-count">{passages.length}</span>
            </button>
            {(['elementary', 'middle', 'high_adult'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                className={`filter-pill ${difficulty === d ? 'active' : ''}`}
                onClick={() => {
                  setDifficulty(d);
                  setPage(1);
                }}
              >
                {DIFFICULTY_META[d].label}{' '}
                <span className="pill-count">{DIFFICULTY_COUNTS[d]}</span>
              </button>
            ))}
          </div>

          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="search-input"
              placeholder="제목, 주제, 어휘, 본문 키워드 검색..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="filter-bottom-row">
          <div className="pill-group" role="group" aria-label="영역 선택">
            {(['all', '문학', '비문학'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
              >
                {cat === 'all' ? '문학·비문학 전체' : cat}
              </button>
            ))}
          </div>

          <select
            className="filter-select"
            aria-label="세부 장르 선택"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">세부 분야 전체 ({ALL_GENRES.length})</option>
            {ALL_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="학습 상태 필터"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              setPage(1);
            }}
          >
            <option value="all">풀이 상태 전체</option>
            <option value="todo">안 푼 지문만</option>
            <option value="done">완료한 지문만</option>
            <option value="bookmarked">북마크한 지문</option>
            <option value="wrong">오답 있는 지문</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetFilters}
            >
              <RotateCcw size={14} />
              초기화
            </button>
          )}

          <div className="filter-result-meta">
            검색 결과 <strong>{filtered.length}</strong>편
          </div>
        </div>
      </section>

      {/* Passage Grid */}
      {visiblePassages.length === 0 ? (
        <div className="empty-state">
          <Search size={36} strokeWidth={1.6} />
          <h3>조건에 맞는 지문이 없습니다</h3>
          <p>필터나 검색어를 조정해 다른 주제의 지문을 탐색해 보세요.</p>
          <button
            type="button"
            className="btn btn-secondary"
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
                  <div className="card-top">
                    <div className="card-badges">
                      <span
                        className={`badge ${
                          DIFFICULTY_META[p.difficulty].badgeClass
                        }`}
                      >
                        {DIFFICULTY_META[p.difficulty].shortLabel}
                      </span>
                      <span
                        className={`badge ${
                          p.category === '문학' ? 'badge-lit' : 'badge-nonlit'
                        }`}
                      >
                        {p.category}
                      </span>
                      <span className="badge badge-genre">{p.genre}</span>
                    </div>
                    <button
                      type="button"
                      className={`bookmark-icon-btn ${
                        isBookmarked ? 'bookmarked' : ''
                      }`}
                      aria-label={isBookmarked ? '북마크 해제' : '북마크 추가'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark(p.id);
                      }}
                    >
                      <Bookmark
                        size={17}
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <div>
                    <div className="card-code">
                      {p.code} · #{p.topicTag}
                    </div>
                    <h3 className="card-title">{p.title}</h3>
                  </div>

                  <p className="card-excerpt">
                    {p.paragraphs[0].replace(/\n/g, ' ')}
                  </p>

                  <div className="card-footer">
                    <div className="card-meta-left">
                      <span className="card-meta-item">
                        <Clock size={13} /> {p.estimatedMinutes}분
                      </span>
                      <span className="card-meta-item">{chars}자</span>
                    </div>

                    <div
                      className="tier-dots"
                      title="기초 · 핵심 · 심화 풀이 상태"
                    >
                      {p.questions.map((q, idx) => {
                        const ans = rec?.answers[idx];
                        let cls = '';
                        if (isDone && ans !== null && ans !== undefined) {
                          cls = ans === q.answerIndex ? 'correct' : 'wrong';
                        }
                        const label =
                          q.level === '기초'
                            ? '기'
                            : q.level === '핵심'
                              ? '핵'
                              : '심';
                        return (
                          <span key={q.id} className={`tier-dot ${cls}`}>
                            {label}
                          </span>
                        );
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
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
              ))}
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
