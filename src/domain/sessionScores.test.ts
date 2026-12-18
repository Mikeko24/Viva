import { expect, it } from 'vitest';
import { sessionScores } from './sessionScores';
import type { PracticeSession } from './types';

it('uses the latest retry for each reviewed round and skips unanswered rounds', () => {
  const feedback = (score: number) => ({ accuracy: { score, reason: 'a' }, completeness: { score, reason: 'b' }, clarity: { score, reason: 'c' }, strengths: [], gaps: [], improvement: 'Next', evidence: [], unsupported: [] });
  const round = (scores: number[]) => ({ question: 'Question', questionEvidence: { page: 1, excerpt: 'A verified excerpt', verified: true }, answer: 'Answer', followup: 'Follow-up', followupAnswer: 'Response', attempts: scores.map(score => ({ answer: 'Answer', followupAnswer: 'Response', feedback: feedback(score), at: '2026-01-01' })) });
  const session: PracticeSession = { id: 's', paperId: 'p', focus: 'general', count: 3, provider: 'gemini', model: 'test', status: 'complete', phase: 'feedback', draft: '', createdAt: '2026-01-01', updatedAt: '2026-01-01', rounds: [round([1, 5]), round([3]), round([])] };
  expect(sessionScores(session)).toEqual({ accuracy: 4, completeness: 4, clarity: 4 });
});
