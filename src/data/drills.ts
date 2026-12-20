import type {
  Difficulty,
  DrillItem,
  DrillSkill,
  Passage,
  QuestionLevel,
} from '../types';
import drillsElementary from './drills/drills_elementary.json';
import drillsMiddle from './drills/drills_middle.json';
import drillsHigh from './drills/drills_high.json';

export const SHORT_DRILLS: DrillItem[] = [
  ...(drillsElementary as DrillItem[]),
  ...(drillsMiddle as DrillItem[]),
  ...(drillsHigh as DrillItem[]),
];

export interface ActiveDrillQuestion {
  id: string;
  difficulty: Difficulty;
  tag: string;
  prompt: string;
  snippet?: string;
  contextBox?: string;
  passageContext?: {
    id: number;
    code: string;
    title: string;
    paragraphs: string[];
    isVerse?: boolean;
    evidenceParagraph: number;
  };
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractContextSentence(passage: Passage, term: string): string {
  for (const para of passage.paragraphs) {
    if (para.includes(term)) {
      if (passage.isVerse) {
        return para;
      }
      const sentences = para.split(/(?<=[.?!])\s+/);
      const found = sentences.find((s) => s.includes(term));
      if (found) return found.trim();
      return para;
    }
  }
  return passage.paragraphs[0] ?? '';
}

export function buildShortDrillSet(
  difficulty: 'all' | Difficulty,
  skill: 'all' | DrillSkill,
  count: number,
): ActiveDrillQuestion[] {
  const pool = SHORT_DRILLS.filter((item) => {
    if (difficulty !== 'all' && item.difficulty !== difficulty) return false;
    if (skill !== 'all' && item.skill !== skill) return false;
    return true;
  });

  return shuffle(pool)
    .slice(0, count)
    .map((item) => ({
      id: item.id,
      difficulty: item.difficulty,
      tag: item.skill,
      prompt: item.prompt,
      snippet: item.snippet,
      choices: item.choices,
      answerIndex: item.answerIndex,
      explanation: item.explanation,
    }));
}

export function buildVocabDrillSet(
  passages: Passage[],
  difficulty: 'all' | Difficulty,
  count: number,
): ActiveDrillQuestion[] {
  const filteredPassages = passages.filter(
    (p) => difficulty === 'all' || p.difficulty === difficulty,
  );

  const allVocab = filteredPassages.flatMap((p) =>
    p.vocabulary.map((v) => ({
      term: v.term,
      meaning: v.meaning,
      passage: p,
    })),
  );

  // Also keep a fallback pool across all passages in case distractors are needed
  const globalMeanings = passages.flatMap((p) =>
    p.vocabulary.map((v) => ({ term: v.term, meaning: v.meaning })),
  );

  const selected = shuffle(allVocab).slice(0, count);

  return selected.map((entry, idx) => {
    const distractorPool = shuffle(
      allVocab.filter(
        (v) => v.term !== entry.term && v.meaning !== entry.meaning,
      ),
    );
    const distractors: string[] = [];
    for (const d of distractorPool) {
      if (!distractors.includes(d.meaning) && distractors.length < 3) {
        distractors.push(d.meaning);
      }
    }
    if (distractors.length < 3) {
      for (const g of shuffle(globalMeanings)) {
        if (
          g.meaning !== entry.meaning &&
          !distractors.includes(g.meaning) &&
          distractors.length < 3
        ) {
          distractors.push(g.meaning);
        }
      }
    }

    const combined = shuffle([entry.meaning, ...distractors.slice(0, 3)]) as [
      string,
      string,
      string,
      string,
    ];
    const answerIndex = combined.indexOf(entry.meaning) as 0 | 1 | 2 | 3;
    const contextSentence = extractContextSentence(entry.passage, entry.term);

    return {
      id: `VOCAB-${entry.passage.code}-${idx + 1}`,
      difficulty: entry.passage.difficulty,
      tag: `어휘 · ${entry.passage.genre}`,
      prompt: `다음 문장에 쓰인 ‘${entry.term}’의 뜻으로 가장 알맞은 것은?`,
      snippet: contextSentence,
      choices: combined,
      answerIndex,
      explanation: `‘${entry.term}’은(는) “${entry.meaning}”라는 뜻입니다. (${entry.passage.code} 「${entry.passage.title}」 수록 어휘)`,
    };
  });
}

export function buildPassageTierDrillSet(
  passages: Passage[],
  difficulty: 'all' | Difficulty,
  level: 'all' | QuestionLevel,
  count: number,
): ActiveDrillQuestion[] {
  const pool: ActiveDrillQuestion[] = [];

  for (const p of passages) {
    if (difficulty !== 'all' && p.difficulty !== difficulty) continue;
    for (const q of p.questions) {
      if (level !== 'all' && q.level !== level) continue;
      pool.push({
        id: q.id,
        difficulty: p.difficulty,
        tag: `${q.level} · ${p.category}`,
        prompt: q.prompt,
        contextBox: q.contextBox,
        passageContext: {
          id: p.id,
          code: p.code,
          title: p.title,
          paragraphs: p.paragraphs,
          isVerse: p.isVerse,
          evidenceParagraph: q.evidenceParagraph,
        },
        choices: q.choices,
        answerIndex: q.answerIndex,
        explanation: q.explanation,
      });
    }
  }

  return shuffle(pool).slice(0, count);
}
