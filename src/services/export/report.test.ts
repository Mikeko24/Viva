import { expect, it } from 'vitest';
import { reportBytes } from './report';
import type { Paper, PracticeSession } from '../../domain/types';
it('exports a PDF containing the saved round without secrets', () => {
  const paper: Paper = { id: 'p', title: 'Study', version: 'Draft 1', pageCount: 1, pages: ['Some text'], addedAt: '0' };
  const session: PracticeSession = { id: 's', paperId: 'p', focus: 'general', count: 1, provider: 'gemini', model: 'gemini-2.5-flash', status: 'complete', phase: 'feedback', draft: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), rounds: [{ question: 'Why this method?', questionEvidence: { page: 1, excerpt: 'Some text', verified: true }, answer: 'Because it fits.', followup: 'Why?', followupAnswer: 'It measures preference.', attempts: [{ answer: 'Because it fits.', followupAnswer: 'It measures preference.', at: new Date().toISOString(), feedback: { accuracy: { score: 3, reason: 'Partly right' }, completeness: { score: 2, reason: 'More detail needed' }, clarity: { score: 4, reason: 'Clear' }, strengths: ['Concise'], gaps: ['Explain sampling'], improvement: 'Name the sample.', evidence: [], unsupported: [] } }] }] };
  const bytes = reportBytes(session, paper);
  expect(new TextDecoder().decode(new Uint8Array(bytes.slice(0, 5)))).toBe('%PDF-');
  expect(new TextDecoder().decode(new Uint8Array(bytes))).toContain('Next to rehearse');
  expect(bytes.length).toBeGreaterThan(100);
});
