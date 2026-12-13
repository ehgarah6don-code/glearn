import {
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
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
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
                stroke="#255f47"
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
