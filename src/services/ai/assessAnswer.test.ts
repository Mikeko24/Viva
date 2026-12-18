import { describe, expect, it } from 'vitest';
import type { Paper } from '../../domain/types';
import { assessAnswer } from './assessAnswer';

const paper: Paper = { id: 'p', title: 'Study', version: 'Draft 1', pageCount: 1, addedAt: '0', pages: ['The researchers surveyed students about their preferred quiet study spaces.'] };
const feedback = { accuracy: { score: 4, reason: 'The answer names the survey.' }, completeness: { score: 3, reason: 'It omits the sample size.' }, clarity: { score: 4, reason: 'The response is clear.' }, answerQuotes: ['We surveyed students'], strengths: ['Names the survey'], gaps: ['Add the sample size'], improvement: 'Describe the sample.', evidenceIds: [1], unsupported: [] };

describe('panel assessment orchestration', () => {
  it('retries an overcredited assessment and accepts a grounded correction', async () => {
    const prompts: string[] = [];
    const result = await assessAnswer(paper, 'What method was used?', 'We surveyed students', 'Why?', 'To learn about study spaces', async prompt => {
      prompts.push(prompt);
      return JSON.stringify(prompts.length === 1 ? { ...feedback, answerQuotes: ['The paper surveyed students'] } : feedback);
    });
    expect(prompts).toHaveLength(2);
    expect(result.accuracy.score).toBe(4);
    expect(result.answerQuotes).toEqual(['We surveyed students']);
  });

  it('does not save an unverifiable high score after the retry', async () => {
    await expect(assessAnswer(paper, 'What method was used?', 'No idea', 'Why?', 'Still no idea', async () => JSON.stringify(feedback)))
      .rejects.toThrow(/could not be verified/);
  });
});
