import type { Paper } from '../../domain/types';

export type Passage = { page: number; excerpt: string };
const stop = new Set('about after again also been could from have into more other paper study that their there these this those using were what when which with your'.split(' '));
export function findPassages(paper: Paper, query: string, limit = 4): Passage[] {
  const words = [...new Set((query.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []).filter(w => !stop.has(w)))];
  const passages: { passage: Passage; rank: number }[] = [];
  paper.pages.forEach((page, index) => {
    const blocks = page.replace(/\s+/g, ' ').match(/.{1,750}(?:[.!?]\s|$)/g) || [page];
    blocks.forEach(block => {
      const lower = block.toLowerCase();
      const rank = words.reduce((sum, word) => sum + (lower.includes(word) ? 1 : 0), 0);
      passages.push({ passage: { page: index + 1, excerpt: block.trim().slice(0, 900) }, rank });
    });
  });
  return passages.sort((a, b) => b.rank - a.rank).slice(0, limit).map(p => p.passage);
}
