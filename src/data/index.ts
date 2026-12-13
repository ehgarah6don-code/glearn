import type { Difficulty, Passage } from '../types';
import batch01 from './passages/batch_01.json';
import batch02 from './passages/batch_02.json';
import batch03 from './passages/batch_03.json';
import batch04 from './passages/batch_04.json';
import batch05 from './passages/batch_05.json';
import batch06 from './passages/batch_06.json';
import batch07 from './passages/batch_07.json';
import batch08 from './passages/batch_08.json';
import batch09 from './passages/batch_09.json';
import batch10 from './passages/batch_10.json';

const rawPassages = [
  ...batch01,
  ...batch02,
  ...batch03,
  ...batch04,
  ...batch05,
  ...batch06,
  ...batch07,
  ...batch08,
  ...batch09,
  ...batch10,
] as Passage[];

export const PASSAGES: Passage[] = rawPassages.sort((a, b) => a.id - b.id);

export const PASSAGE_MAP: Map<number, Passage> = new Map(
  PASSAGES.map((p) => [p.id, p]),
);

export const ALL_GENRES: string[] = Array.from(
  new Set(PASSAGES.map((p) => p.genre)),
).sort((a, b) => a.localeCompare(b, 'ko'));

export const DIFFICULTY_COUNTS: Record<Difficulty, number> = {
  elementary: PASSAGES.filter((p) => p.difficulty === 'elementary').length,
  middle: PASSAGES.filter((p) => p.difficulty === 'middle').length,
  high_adult: PASSAGES.filter((p) => p.difficulty === 'high_adult').length,
};

export const CATEGORY_COUNTS = {
  문학: PASSAGES.filter((p) => p.category === '문학').length,
  비문학: PASSAGES.filter((p) => p.category === '비문학').length,
};

export function getDailyFeaturedPassage(): Passage {
  const now = new Date();
  const daySeed =
    now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const idx = daySeed % PASSAGES.length;
  return PASSAGES[idx];
}
