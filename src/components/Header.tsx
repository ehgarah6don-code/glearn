import {
  BookOpen,
  BarChart3,
  BookmarkCheck,
  Flame,
  Shuffle,
  Library,
} from 'lucide-react';
import type { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onStartRandom: () => void;
  completedCount: number;
  totalCount: number;
  streak: number;
  wrongCount: number;
}

export function Header({
  currentView,
  onNavigate,
  onStartRandom,
  completedCount,
  totalCount,
  streak,
  wrongCount,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('library')}
        >
          <div className="brand-mark">
            <BookOpen size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="brand-name">
              글<span>Learn</span>
            </div>
            <span className="brand-tagline">책맹 시대, 깊이 읽는 디지털 문해력</span>
          </div>
        </button>

        <nav className="header-nav" aria-label="주 메뉴">
          <button
            type="button"
            className={`nav-tab ${
              currentView === 'library' || currentView === 'reader'
                ? 'active'
                : ''
            }`}
            onClick={() => onNavigate('library')}
          >
            <Library size={16} />
            <span>지문 라이브러리</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${currentView === 'analytics' ? 'active' : ''}`}
            onClick={() => onNavigate('analytics')}
          >
            <BarChart3 size={16} />
            <span>문해력 리포트</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${currentView === 'review' ? 'active' : ''}`}
            onClick={() => onNavigate('review')}
          >
            <BookmarkCheck size={16} />
            <span>오답·북마크</span>
            {wrongCount > 0 && <span className="nav-badge">{wrongCount}</span>}
          </button>
        </nav>

        <div className="header-actions">
          <div className="streak-pill" title="완료 지문 및 연속 학습일">
            <Flame size={15} color="#c86d3b" />
            <span>
              <strong>{completedCount}</strong>/{totalCount}
              {streak > 0 ? ` · ${streak}일 연속` : ''}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onStartRandom}
          >
            <Shuffle size={15} />
            <span>랜덤 도전</span>
          </button>
        </div>
      </div>
    </header>
  );
}
