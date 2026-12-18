import { describe, expect, it } from 'vitest';
import type { Paper } from '../../domain/types';
import { followupPrompt, questionPrompt } from './prompts';
import { validateCitation, validateQuestion } from './validateResponse';

const paper: Paper = {
  id: 'paper', title: 'Study', version: 'Draft 1', pageCount: 2, addedAt: '0',
  pages: [
    'The research surveyed forty students in Cebu City about their study habits and preferred quiet spaces.',
    'Participants reported that quiet spaces helped them concentrate during afternoon study sessions.',
  ],
};

describe('question grounding', () => {
  it('supplies verifiable evidence even when the model omits a citation', () => {
    const request = questionPrompt(paper, 'general', []);
    expect(request.prompt).toContain('PASSAGE [PAGE');
    expect(validateCitation(request.evidence, paper).verified).toBe(true);
    const result = validateQuestion('{"question":"Why did the researchers survey students in Cebu City?"}', paper, request.evidence);
    expect(result.evidence.verified).toBe(true);
  });

  it('frames All focus as varied critical-thinking practice', () => {
    const request = questionPrompt(paper, 'all', []);
    expect(request.prompt).toContain('critical-thinking lens');
    expect(request.prompt).toContain('counterfactual');
  });

  it('allows the AI to skip an unnecessary follow-up', () => {
    const prompt = followupPrompt(paper, 'What did the study find?', 'The study found a preference for quiet spaces.');
    expect(prompt).toContain('{"followup":"..."} or {"followup":null}');
  });
});
