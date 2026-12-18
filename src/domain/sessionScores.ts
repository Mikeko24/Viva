import type { PracticeSession } from './types';

export function sessionScores(session: PracticeSession): { accuracy: number; completeness: number; clarity: number } | null {
  const feedback = session.rounds.flatMap(round => round.attempts.slice(-1).map(attempt => attempt.feedback));
  if (!feedback.length) return null;
  const average = (key: 'accuracy' | 'completeness' | 'clarity') =>
    Math.round(feedback.reduce((sum, item) => sum + item[key].score, 0) / feedback.length);
  return { accuracy: average('accuracy'), completeness: average('completeness'), clarity: average('clarity') };
}
