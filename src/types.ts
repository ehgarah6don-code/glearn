export type Difficulty = 'elementary' | 'middle' | 'high_adult';
export type Category = '문학' | '비문학';
export type QuestionLevel = '기초' | '핵심' | '심화';

export type DrillSkill =
  | '어휘·문맥'
  | '접속·연결'
  | '핵심·요약'
  | '논리·추론';

export type DrillMode = 'short' | 'vocab' | 'passage';

export interface VocabularyItem {
  term: string;
  meaning: string;
}

export interface Question {
  id: string;
  level: QuestionLevel;
  prompt: string;
  contextBox?: string;
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  evidenceParagraph: number;
}

export interface Passage {
  id: number;
  code: string;
  title: string;
  category: Category;
  genre: string;
  topicTag: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  authorNote: string;
  isVerse?: boolean;
  paragraphs: string[];
  vocabulary: VocabularyItem[];
  questions: [Question, Question, Question];
}

export interface DrillItem {
  id: string;
  difficulty: Difficulty;
  skill: DrillSkill;
  prompt: string;
  snippet: string;
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DrillSessionRecord {
  id: string;
  mode: DrillMode;
  difficulty: 'all' | Difficulty;
  label: string;
  total: number;
  correct: number;
  maxCombo: number;
  seconds: number;
  completedAt: string;
}

export interface PassageRecord {
  passageId: number;
  answers: (number | null)[];
  submitted: boolean;
  bestScore: number;
  lastScore: number;
  attempts: number;
  readingSeconds: number;
  completedAt?: string;
  highlightedParagraphs: number[];
  memo: string;
}

export interface UserState {
  records: Record<number, PassageRecord>;
  bookmarks: number[];
  studyDates: string[];
  drillHistory?: DrillSessionRecord[];
}

export type ReaderTheme = 'paper' | 'sepia' | 'dark';
export type ReaderFont = 'serif' | 'sans';

export interface ReaderSettings {
  theme: ReaderTheme;
  font: ReaderFont;
  fontSize: number; // 15 | 17 | 19 | 21
  showParagraphNumbers: boolean;
  instantFeedback: boolean;
}

export type AppView = 'library' | 'reader' | 'drill' | 'analytics' | 'review';

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  elementary: {
    label: '초등 이하',
    shortLabel: '초등 이하',
    description: '쉽고 따뜻한 이야기로 읽기 습관을 기르는 단계',
    badgeClass: 'badge-elementary',
  },
  middle: {
    label: '중등',
    shortLabel: '중등',
    description: '인과관계와 관점을 파악하며 사고력을 넓히는 단계',
    badgeClass: 'badge-middle',
  },
  high_adult: {
    label: '고등~성인',
    shortLabel: '고등~성인',
    description: '수능·교양 수준의 심층 텍스트를 비판적으로 읽는 단계',
    badgeClass: 'badge-high',
  },
};

export const LEVEL_META: Record<
  QuestionLevel,
  { subtitle: string; badgeClass: string; order: number }
> = {
  기초: {
    subtitle: '사실적 독해',
    badgeClass: 'level-basic',
    order: 1,
  },
  핵심: {
    subtitle: '추론·구조',
    badgeClass: 'level-core',
    order: 2,
  },
  심화: {
    subtitle: '비판·적용',
    badgeClass: 'level-advanced',
    order: 3,
  },
};

export const DRILL_SKILLS: DrillSkill[] = [
  '어휘·문맥',
  '접속·연결',
  '핵심·요약',
  '논리·추론',
];

export const CHOICE_MARKERS = ['①', '②', '③', '④'] as const;

export function getPassageCharCount(passage: Passage): number {
  return passage.paragraphs.reduce(
    (sum, p) => sum + p.replace(/\s+/g, '').length,
    0,
  );
}

export function formatContextBox(raw: string): string {
  return raw.replace(/^\s*<보기>\s*/u, '').trim();
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const unique = Array.from(new Set(dates)).sort().reverse();
  const today = getTodayKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(
    yesterdayDate.getMonth() + 1,
  ).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  if (unique[0] !== today && unique[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  let current = new Date(unique[0] + 'T00:00:00');
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(current);
    prev.setDate(prev.getDate() - 1);
    const expected = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(prev.getDate()).padStart(2, '0')}`;
    if (unique[i] === expected) {
      streak++;
      current = prev;
    } else {
      break;
    }
  }
  return streak;
}
