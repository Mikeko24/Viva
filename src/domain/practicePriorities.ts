import type { Feedback, PracticeSession } from './types';

export function priorities(session: PracticeSession): string[] {
  const feedback: Feedback[] = session.rounds.flatMap(r => r.attempts.slice(-1).map(a => a.feedback));
  return [...new Set(feedback.flatMap(f => [...f.gaps, f.improvement, `Review accuracy: ${f.accuracy.reason}`, `Review completeness: ${f.completeness.reason}`]).filter(Boolean))].slice(0, 3);
}
