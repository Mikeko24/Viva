import type { Citation, Feedback, Paper, RubricScore } from '../../domain/types';
import type { Passage } from '../retrieval/findPassages';
import { hasNoSubstantiveAnswer } from '../../domain/scoreAnswer';

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const string = (v: unknown, label: string): string => { if (typeof v !== 'string' || !v.trim()) throw new Error(`The AI model returned an invalid ${label}. Retry the request.`); return v.trim().slice(0, 4000); };
const strings = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map(x => x.trim()).filter(Boolean).slice(0, 5) : [];
const instruction = (v: unknown): string => typeof v === 'string' ? string(v, 'improvement') : string(strings(v).join(' '), 'improvement');
export function parseJson(raw: string): unknown {
  const clean = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(clean); } catch { throw new Error('The AI model response was not valid JSON. Retry the request.'); }
}
export function validateCitation(value: unknown, paper: Paper): Citation {
  if (!object(value) || !Number.isInteger(value.page) || typeof value.excerpt !== 'string') return { page: 0, excerpt: '', verified: false };
  const page = Number(value.page);
  const excerpt = value.excerpt.trim();
  const normalize = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  const verified = page >= 1 && page <= paper.pages.length && excerpt.length >= 18 && normalize(paper.pages[page - 1]).includes(normalize(excerpt));
  return verified ? { page, excerpt, verified: true } : { page: 0, excerpt: '', verified: false };
}
export function validateQuestion(raw: string, paper: Paper, suppliedEvidence?: Citation): { question: string; evidence: Citation } {
  const value = parseJson(raw);
  if (!object(value)) throw new Error('The AI model returned an invalid question. Retry.');
  const evidence = validateCitation(suppliedEvidence || value.evidence, paper);
  if (!evidence.verified) throw new Error('The question could not be tied to a verified paper passage. Retry.');
  return { question: string(value.question, 'question'), evidence };
}
export function validateFollowup(raw: string): string | null {
  const value = parseJson(raw);
  if (!object(value)) throw new Error('The AI model returned an invalid follow-up. Retry.');
  if (value.followup === null) return null;
  return string(value.followup, 'follow-up');
}
function rubric(value: unknown, label: string): RubricScore {
  if (!object(value) || !Number.isInteger(value.score) || Number(value.score) < 0 || Number(value.score) > 5) throw new Error(`The AI model returned an invalid ${label} score. Retry.`);
  return { score: Number(value.score), reason: string(value.reason, `${label} reason`) };
}
export function validateFeedback(raw: string, paper: Paper): Feedback {
  const value = parseJson(raw);
  if (!object(value)) throw new Error('The AI model returned invalid feedback. Retry.');
  return {
    accuracy: rubric(value.accuracy, 'accuracy'), completeness: rubric(value.completeness, 'completeness'), clarity: rubric(value.clarity, 'clarity'),
    strengths: strings(value.strengths), gaps: strings(value.gaps), improvement: instruction(value.improvement),
    evidence: Array.isArray(value.evidence) ? value.evidence.map(v => validateCitation(v, paper)) : [], unsupported: strings(value.unsupported),
  };
}

export class UnverifiableFeedbackError extends Error {}

export function validatePanelFeedback(raw: string, paper: Paper, answer: string, followupAnswer: string, passages: Passage[]): Feedback {
  const value = parseJson(raw);
  if (!object(value)) throw new UnverifiableFeedbackError('The assessment is not an object.');
  const feedback = validateFeedback(raw, paper);
  const quotes = strings(value.answerQuotes);
  const studentText = `${answer}\n${followupAnswer}`.replace(/\s+/g, ' ').toLowerCase();
  if (quotes.some(quote => quote.length < 3 || !studentText.includes(quote.replace(/\s+/g, ' ').toLowerCase()))) {
    throw new UnverifiableFeedbackError('A credited answer quote was not written by the student.');
  }
  const highScore = [feedback.accuracy.score, feedback.completeness.score, feedback.clarity.score].some(score => score >= 3);
  if ((highScore || feedback.strengths.length > 0) && quotes.length === 0) {
    throw new UnverifiableFeedbackError('Positive feedback has no exact quote from the student answers.');
  }
  if (hasNoSubstantiveAnswer(answer, followupAnswer) && (feedback.accuracy.score > 1 || feedback.completeness.score > 1 || feedback.clarity.score > 2 || feedback.strengths.length > 0)) {
    throw new UnverifiableFeedbackError('The scores credit answers that provide no substantive response.');
  }
  const ids = Array.isArray(value.evidenceIds) ? value.evidenceIds : [];
  if (ids.some(id => !Number.isInteger(id) || Number(id) < 1 || Number(id) > passages.length)) {
    throw new UnverifiableFeedbackError('A paper passage number was not supplied to the model.');
  }
  const evidence = [...new Set(ids as number[])].map(id => validateCitation({ page: passages[id - 1].page, excerpt: passages[id - 1].excerpt }, paper));
  if (feedback.accuracy.score >= 3 && !evidence.some(item => item.verified)) {
    throw new UnverifiableFeedbackError('A high accuracy score has no verified paper passage.');
  }
  return { ...feedback, answerQuotes: quotes, evidence, unsupported: hasNoSubstantiveAnswer(answer, followupAnswer) ? [] : feedback.unsupported };
}
