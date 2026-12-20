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

/**
 * Deterministic balanced learning sequence per difficulty level:
 * alternates 문학 and 비문학 so sequential study stays engaging and well-rounded.
 */
function buildInterleavedCourse(difficulty: Difficulty): Passage[] {
  const inLevel = PASSAGES.filter((p) => p.difficulty === difficulty);
  const lit = inLevel.filter((p) => p.category === '문학');
  const nonlit = inLevel.filter((p) => p.category === '비문학');

  const ordered: Passage[] = [];
  const maxLen = Math.max(lit.length, nonlit.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < lit.length) ordered.push(lit[i]);
    if (i < nonlit.length) ordered.push(nonlit[i]);
  }
  return ordered;
}

export const COURSE_SEQUENCES: Record<Difficulty, Passage[]> = {
  elementary: buildInterleavedCourse('elementary'),
  middle: buildInterleavedCourse('middle'),
  high_adult: buildInterleavedCourse('high_adult'),
};

export const DIFFICULTY_COUNTS: Record<Difficulty, number> = {
  elementary: COURSE_SEQUENCES.elementary.length,
  middle: COURSE_SEQUENCES.middle.length,
  high_adult: COURSE_SEQUENCES.high_adult.length,
};

export const NEXT_DIFFICULTY: Record<Difficulty, Difficulty | null> = {
  elementary: 'middle',
  middle: 'high_adult',
  high_adult: null,
};
