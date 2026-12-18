import { describe, expect, it } from 'vitest';
import { correctSavedScores, scoreAnswer } from './scoreAnswer';
import type { Feedback, PracticeSession } from './types';

const overcredited: Feedback = {
  accuracy: { score: 5, reason: 'The text explicitly states the method.' },
  completeness: { score: 4, reason: 'The text mentions bracketing.' },
  clarity: { score: 5, reason: 'The text clearly explains the method.' },
  strengths: ['Explicitly mentions bracketing.'], gaps: [], improvement: 'Add detail.', evidence: [], unsupported: [],
};

describe('answer scoring guard', () => {
  it('does not credit the paper when both answers say no idea', () => {
    const result = scoreAnswer(overcredited, 'I have no idea', 'No idea still HAHAHA');
    expect([result.accuracy.score, result.completeness.score, result.clarity.score]).toEqual([0, 0, 1]);
    expect(result.strengths).toEqual([]);
    expect(result.accuracy.reason).toMatch(/Neither response/);
  });

  it('does not erase a substantive answer that begins with uncertainty', () => {
    expect(scoreAnswer(overcredited, 'I do not know why, but researchers used reflexive notes to bracket their views.', 'They documented their assumptions.')).toBe(overcredited);
  });

  it('leaves new model-scored feedback unchanged during historical repair', () => {
    const assessed = { ...overcredited, answerQuotes: [] };
    expect(scoreAnswer(assessed, 'I have no idea', 'No idea still HAHAHA')).toBe(assessed);
  });

  it('repairs a saved round and leaves later reads unchanged', () => {
    const session: PracticeSession = {
      id: 's', paperId: 'p', focus: 'general', count: 1, source: 'local', provider: 'gemini', model: 'model.gguf', status: 'complete', phase: 'feedback', draft: '', createdAt: '0', updatedAt: '1',
      rounds: [{ question: 'What method?', questionEvidence: { page: 1, excerpt: 'The researchers used reflexive notes.', verified: true }, answer: 'I have no idea', followup: 'Can you elaborate?', followupAnswer: 'No idea still HAHAHA', attempts: [{ answer: 'I have no idea', followupAnswer: 'No idea still HAHAHA', feedback: overcredited, at: '1' }] }],
    };
    const repaired = correctSavedScores(session);
    expect(repaired.rounds[0].attempts[0].feedback.accuracy.score).toBe(0);
    expect(correctSavedScores(repaired)).toBe(repaired);
  });
});
