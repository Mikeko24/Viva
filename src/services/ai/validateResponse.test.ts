import { describe, expect, it } from 'vitest';
import { UnverifiableFeedbackError, validateCitation, validateFeedback, validateFollowup, validatePanelFeedback, validateQuestion } from './validateResponse';
import type { Paper } from '../../domain/types';
const paper: Paper = { id: 'p', title: 'Sample', version: 'Draft 1', pageCount: 1, addedAt: '0', pages: ['This study surveyed forty students about their study habits and reported a clear preference for quiet spaces.'] };
describe('provider response boundary', () => {
  it('accepts an explicit decision to skip the follow-up', () => {
    expect(validateFollowup('{"followup":null}')).toBeNull();
    expect(validateFollowup('{"followup":"Explain the sample."}')).toBe('Explain the sample.');
  });
  it('accepts a citation only on its actual page', () => {
    expect(validateCitation({ page: 1, excerpt: 'surveyed forty students about their study habits' }, paper).verified).toBe(true);
    expect(validateCitation({ page: 2, excerpt: 'surveyed forty students about their study habits' }, paper).verified).toBe(false);
  });
  it('rejects a question with fabricated evidence', () => {
    expect(() => validateQuestion(JSON.stringify({ question: 'Why?', evidence: { page: 1, excerpt: 'A completely invented result about students' } }), paper)).toThrow(/verified paper passage/);
  });
  it('uses a passage supplied by retrieval instead of a model-invented citation', () => {
    const raw = JSON.stringify({ question: 'Why were forty students surveyed?', evidence: { page: 99, excerpt: 'Invented passage' } });
    const supplied = { page: 1, excerpt: 'This study surveyed forty students about their study habits', verified: false };
    expect(validateQuestion(raw, paper, supplied).evidence).toEqual({ ...supplied, verified: true });
  });
  it('turns unverified feedback citations into evidence not found state', () => {
    const raw = JSON.stringify({ accuracy: { score: 3, reason: 'Partly supported' }, completeness: { score: 2, reason: 'Missing method' }, clarity: { score: 4, reason: 'Clear wording' }, improvement: 'State the method', evidence: [{ page: 9, excerpt: 'An invented result with many words' }] });
    expect(validateFeedback(raw, paper).evidence[0].verified).toBe(false);
  });
  it('accepts a scored answer only with words the student wrote and a verified passage', () => {
    const raw = JSON.stringify({ accuracy: { score: 4, reason: 'The student named the survey method.' }, completeness: { score: 3, reason: 'The answer covers the method but not the sample.' }, clarity: { score: 4, reason: 'The response is clear.' }, answerQuotes: ['We surveyed students'], strengths: ['Names the survey method'], gaps: ['Explain the sample'], improvement: 'Describe the sample.', evidenceIds: [1], unsupported: [] });
    const result = validatePanelFeedback(raw, paper, 'We surveyed students', 'I would explain the sample next.', [{ page: 1, excerpt: paper.pages[0] }]);
    expect(result.answerQuotes).toEqual(['We surveyed students']);
    expect(result.evidence[0].verified).toBe(true);
  });
  it('rejects high scores based on invented student words or non-answers', () => {
    const value = { accuracy: { score: 5, reason: 'Correct' }, completeness: { score: 4, reason: 'Complete' }, clarity: { score: 5, reason: 'Clear' }, answerQuotes: ['We surveyed students'], strengths: ['Names the method'], gaps: [], improvement: 'Keep practicing.', evidenceIds: [1], unsupported: [] };
    const passages = [{ page: 1, excerpt: paper.pages[0] }];
    expect(() => validatePanelFeedback(JSON.stringify(value), paper, 'I have no idea', 'No idea still HAHAHA', passages)).toThrow(UnverifiableFeedbackError);
    expect(() => validatePanelFeedback(JSON.stringify(value), paper, 'We used interviews', 'To ask students', passages)).toThrow(/quote/);
  });
  it('accepts a local-model improvement list while retaining the panel score reasons', () => {
    const raw = JSON.stringify({ accuracy: { score: 0, reason: 'The student did not identify a method.' }, completeness: { score: 0, reason: 'Neither question was answered.' }, clarity: { score: 0, reason: 'No explanation was given.' }, answerQuotes: ['I have no idea'], strengths: [], gaps: ['No method was named'], improvement: ['Review the method section.'], evidenceIds: [], unsupported: ['No paper supports not knowing'] });
    const result = validatePanelFeedback(raw, paper, 'I have no idea', 'No idea still HAHAHA', [{ page: 1, excerpt: paper.pages[0] }]);
    expect(result.improvement).toBe('Review the method section.');
    expect(result.unsupported).toEqual([]);
    expect(result.accuracy.score).toBe(0);
  });
});
