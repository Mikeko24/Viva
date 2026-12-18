import type { Feedback, Paper } from '../../domain/types';
import { feedbackPrompt } from './prompts';
import { validatePanelFeedback } from './validateResponse';

export async function assessAnswer(
  paper: Paper, question: string, answer: string, followup: string, followupAnswer: string,
  request: (prompt: string) => Promise<string>,
): Promise<Feedback> {
  const { prompt, passages } = feedbackPrompt(paper, question, answer, followup, followupAnswer);
  for (let attempt = 0; attempt < 2; attempt++) {
    const correction = attempt ? '\nYour previous assessment could not be verified. Check that answerQuotes are exact words from the student, evidenceIds refer to numbered paper passages, and scores reward only the student answers. Return a corrected full JSON assessment.' : '';
    const raw = await request(prompt + correction);
    try { return validatePanelFeedback(raw, paper, answer, followupAnswer, passages); }
    catch { /* One correction attempt is allowed for invalid model output. */ }
  }
  throw new Error('AI feedback could not be verified against your answers and paper. Retry this round.');
}
