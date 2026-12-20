import type { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  completedCount: number;
  totalCount: number;
  streak: number;
  wrongCount: number;
}

export function Header({
  currentView,
  onNavigate,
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
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="20" height="20" fill="none">
              <path
                d="M3.5 7.2C6.8 6.3 10.8 7 14 10V22.2C10.8 19.6 6.8 19 3.5 19.8V7.2Z"
                fill="#ffffff"
              />
              <path
                d="M24.5 7.2C21.2 6.3 17.2 7 14 10V22.2C17.2 19.6 21.2 19 24.5 19.8V7.2Z"
                fill="#dceee5"
              />
              <path
                d="M14 10V22.2"
                stroke="#1f5b43"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M6.2 11.2C8 11 9.8 11.3 11.4 12.2M6.2 14.8C8 14.6 9.8 14.9 11.4 15.8M21.8 11.2C20 11 18.2 11.3 16.6 12.2M21.8 14.8C20 14.6 18.2 14.9 16.6 15.8"
                stroke="#5f9c7f"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="brand-name">
            글<span>Learn</span>
          </span>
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
            라이브러리
          </button>
          <button
            type="button"
            className={`nav-tab ${currentView === 'drill' ? 'active' : ''}`}
            onClick={() => onNavigate('drill')}
          >
            드릴
          </button>
          <button
            type="button"
            className={`nav-tab ${currentView === 'analytics' ? 'active' : ''}`}
            onClick={() => onNavigate('analytics')}
          >
            리포트
          </button>
          <button
            type="button"
            className={`nav-tab ${currentView === 'review' ? 'active' : ''}`}
            onClick={() => onNavigate('review')}
          >
            복습함
            {wrongCount > 0 && (
              <span className="nav-dot-count">{wrongCount}</span>
            )}
          </button>
        </nav>

        <div className="header-meta">
          <span>
            <strong>{completedCount}</strong> / {totalCount}
          </span>
          {streak > 0 && <span>· {streak}일 연속</span>}
        </div>
      </div>
    </header>
  );
}
