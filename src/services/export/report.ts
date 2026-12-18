import { jsPDF } from 'jspdf';
import type { Paper, PracticeSession } from '../../domain/types';
import { priorities } from '../../domain/practicePriorities';
import { hasNoSubstantiveAnswer } from '../../domain/scoreAnswer';

export function reportBytes(session: PracticeSession, paper: Paper): number[] {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48, maxWidth = 500;
  let y = 52;
  const line = (text: string, size = 10, bold = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(size);
    const wrapped = pdf.splitTextToSize(text || '—', maxWidth) as string[];
    for (const part of wrapped) { if (y > 785) { pdf.addPage(); y = 48; } pdf.text(part, margin, y); y += size * 1.45; }
    y += 7;
  };
  line('Viva · Practice report', 18, true);
  line(`${paper.title} · ${paper.version} · ${session.focus} · ${new Date(session.createdAt).toLocaleString()}`);
  line(`AI source: ${session.source === 'local' ? 'Local AI' : `API provider (${session.provider})`} · Model: ${session.model}`);
  line('Scores are AI coaching estimates, not predictions of a real panel grade.', 9);
  const next = priorities(session);
  if (next.length) {
    line('Next to rehearse', 12, true);
    next.forEach((item, index) => line(`${index + 1}. ${item}`));
  }
  session.rounds.forEach((round, i) => {
    line(`Round ${i + 1}: ${round.question}`, 12, true);
    line(`Your answer: ${round.answer}`); line(`Follow-up: ${round.followup}`); line(`Your follow-up answer: ${round.followupAnswer}`);
    round.attempts.forEach((attempt, j) => {
      if (j > 0) { line(`Retry ${j}: ${attempt.answer}`); line(`Follow-up response: ${attempt.followupAnswer}`); }
      const f = attempt.feedback;
      line(`Accuracy ${f.accuracy.score}/5 — ${f.accuracy.reason}`);
      line(`Completeness ${f.completeness.score}/5 — ${f.completeness.reason}`);
      line(`Clarity ${f.clarity.score}/5 — ${f.clarity.reason}`);
      if (f.answerQuotes) line(`Words considered from your answers: ${f.answerQuotes.join('; ') || 'None'}`);
      line(`Strengths: ${f.strengths.join('; ') || 'None identified'}`);
      line(`Gaps: ${f.gaps.join('; ') || 'None identified'}`);
      line(`Next step: ${f.improvement}`);
      line(`Evidence: ${f.evidence.filter(e => e.verified).map(e => `p. ${e.page}: ${e.excerpt}`).join('; ') || (hasNoSubstantiveAnswer(attempt.answer, attempt.followupAnswer) ? 'No answer claim to check' : 'Evidence not found')}`);
      if (f.unsupported.length) line(`Unsupported claims: ${f.unsupported.join('; ')}`);
    });
  });
  return Array.from(new Uint8Array(pdf.output('arraybuffer')));
}
