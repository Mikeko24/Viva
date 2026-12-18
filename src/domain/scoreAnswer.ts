import type { Feedback, PracticeSession } from './types';

const nonAnswerPattern = /^(?:(?:i|we)\s+)?(?:(?:have\s+)?no\s+idea|(?:do\s+not|dont)\s+know|(?:am|are)\s+not\s+sure|cannot\s+answer|cant\s+answer|idk|unsure|not\s+sure|no\s+answer)(?:\s+(?:still|sorry|haha|hahaha|lol|really|at\s+all))*$/;

function isNonAnswer(answer: string): boolean {
  const normalized = answer.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  return !normalized || nonAnswerPattern.test(normalized);
}

const noAnswerFeedback: Feedback = {
  accuracy: { score: 0, reason: 'Neither response makes a claim that can be checked against the paper.' },
  completeness: { score: 0, reason: 'The question and follow-up were not answered.' },
  clarity: { score: 1, reason: 'The uncertainty is clear, but no explanation was given.' },
  strengths: [],
  gaps: ['No substantive answer was given to the question or follow-up.'],
  improvement: 'Review the relevant paper passage, then name the method or finding and explain how it answers the question.',
  evidence: [],
  unsupported: [],
};

export function scoreAnswer(feedback: Feedback, answer: string, followupAnswer: string): Feedback {
  if (feedback.answerQuotes !== undefined) return feedback;
  if (!hasNoSubstantiveAnswer(answer, followupAnswer)) return feedback;
  return JSON.stringify(feedback) === JSON.stringify(noAnswerFeedback) ? feedback : structuredClone(noAnswerFeedback);
}

export function hasNoSubstantiveAnswer(answer: string, followupAnswer: string): boolean {
  return isNonAnswer(answer) && isNonAnswer(followupAnswer);
}

export function correctSavedScores(session: PracticeSession): PracticeSession {
  let changed = false;
  const rounds = session.rounds.map(round => ({
    ...round,
    attempts: round.attempts.map(attempt => {
      const feedback = scoreAnswer(attempt.feedback, attempt.answer, attempt.followupAnswer);
      if (feedback !== attempt.feedback) changed = true;
      return feedback === attempt.feedback ? attempt : { ...attempt, feedback };
    }),
  }));
  return changed ? { ...session, rounds } : session;
}
