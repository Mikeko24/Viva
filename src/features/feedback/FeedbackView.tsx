import { useEffect, useState } from 'react';
import type { Feedback, RubricScore } from '../../domain/types';
import { hasNoSubstantiveAnswer } from '../../domain/scoreAnswer';
import { AlertCircle, BookOpenText as LucideBookOpenText, CheckCircle as LucideCheckCircle, Quote as LucideQuotes, Sparkles as LucideSparkle, Target, Text, TrendingUp, type LucideProps } from 'lucide-react';

type IconProps = LucideProps & { weight?: string };
const CheckCircle = (props: IconProps) => <LucideCheckCircle {...props as LucideProps} />;
const Quotes = (props: IconProps) => <LucideQuotes {...props as LucideProps} />;
const TrendUp = (props: IconProps) => <TrendingUp {...props as LucideProps} />;
const WarningCircle = (props: IconProps) => <AlertCircle {...props as LucideProps} />;
const BookOpenText = (props: IconProps) => <LucideBookOpenText {...props as LucideProps} />;
const Sparkle = (props: IconProps) => <LucideSparkle {...props as LucideProps} />;

const criteria = ['accuracy', 'completeness', 'clarity'] as const;
const revealDuration = 900;

function ScoreCard({ label, result, animate }: { label: string; result: RubricScore; animate: boolean }) {
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [display, setDisplay] = useState(() => animate && !reduceMotion() ? Math.floor(Math.random() * 6) : result.score);
  const [revealing, setRevealing] = useState(() => animate && !reduceMotion());

  useEffect(() => {
    if (!revealing) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => { setDisplay(result.score); setRevealing(false); };
    const onMotionChange = () => { if (motion.matches) finish(); };
    motion.addEventListener('change', onMotionChange);
    const ticker = window.setInterval(() => setDisplay(Math.floor(Math.random() * 6)), 60);
    const timer = window.setTimeout(finish, revealDuration);
    return () => { window.clearInterval(ticker); window.clearTimeout(timer); motion.removeEventListener('change', onMotionChange); };
  }, [result.score, revealing]);

  const icon = label === 'accuracy' ? <Target size={19} /> : label === 'completeness' ? <CheckCircle size={19} /> : <Text size={19} />;
  return <div className={`score ${animate ? 'score-animated' : ''} ${revealing ? 'score-revealing' : 'score-settled'}`} role="group" aria-label={`${label}: ${result.score} out of 5. ${result.reason}`}>
    <div className="score-heading"><span className="score-icon" aria-hidden="true">{icon}</span><span className="score-label" aria-hidden="true">{label}</span></div>
    <div className="score-value" aria-hidden="true"><strong>{display}</strong><span>/5</span></div>
    <div className="score-track" aria-hidden="true"><span style={{ width: `${result.score * 20}%` }} /></div>
    <p aria-hidden="true">{result.reason}</p>
  </div>;
}

export function FeedbackView({ feedback, answer, followupAnswer, animateScores = false }: { feedback?: Feedback; answer: string; followupAnswer: string; animateScores?: boolean }) {
  if (!feedback) return <p>Feedback is being prepared.</p>;
  const nonAnswer = hasNoSubstantiveAnswer(answer, followupAnswer);
  const average = Math.round((feedback.accuracy.score + feedback.completeness.score + feedback.clarity.score) / 3 * 10) / 10;
  const verifiedEvidence = feedback.evidence.filter(e => e.verified);
  return <>
    <div className="feedback-summary"><div className="summary-icon" aria-hidden="true"><Sparkle size={22} weight="duotone" /></div><div><p className="summary-kicker">Coaching snapshot</p><h3>{nonAnswer ? 'Start by giving the panel something to assess' : 'Here is how your answer landed'}</h3><p className="sub">Average across the three coaching criteria: <strong>{average}/5</strong>. Use the notes below to shape your next response.</p></div></div>
    <div className="score-grid">{criteria.map(key => <ScoreCard key={key} label={key} result={feedback[key]} animate={animateScores} />)}</div>
    <p className="sub score-disclaimer"><WarningCircle size={16} aria-hidden="true" />AI coaching estimates, not a prediction of a real panel grade. Scores reward what you actually wrote.</p>
    <div className="feedback-columns"><div className="feedback-section answer-section"><div className="section-title"><Quotes size={19} weight="duotone" aria-hidden="true" /><h3>Your answer</h3></div><blockquote>{answer || 'No answer provided.'}</blockquote>{followupAnswer && <blockquote>{followupAnswer}</blockquote>}{feedback.answerQuotes && <div className="quote-callout"><Quotes size={16} aria-hidden="true" /><div><strong>Words credited</strong>{feedback.answerQuotes.length ? <p>{feedback.answerQuotes.map((quote, i) => <span key={i}>“{quote}” </span>)}</p> : <p>No answer words were identified for assessment.</p>}</div></div>}</div>
      <div className="feedback-section action-section"><div className="section-title"><TrendUp size={19} weight="duotone" aria-hidden="true" /><h3>Make your next answer stronger</h3></div><div className="feedback-block success"><CheckCircle size={18} weight="duotone" aria-hidden="true" /><div><strong>What worked</strong>{feedback.strengths.length ? <ul>{feedback.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p>No strengths identified yet.</p>}</div></div><div className="feedback-block warning"><WarningCircle size={18} weight="duotone" aria-hidden="true" /><div><strong>Needs more support</strong><ul>{feedback.gaps.map((x, i) => <li key={i}>{x}</li>)}</ul></div></div><div className="next-step"><strong>Try this structure</strong><p>{feedback.improvement}</p></div></div></div>
    <div className="feedback-section evidence-section"><div className="section-title"><BookOpenText size={19} weight="duotone" aria-hidden="true" /><h3>Paper support</h3><span className="section-status">{verifiedEvidence.length ? `${verifiedEvidence.length} verified passage${verifiedEvidence.length === 1 ? '' : 's'}` : 'No verified passage'}</span></div>{verifiedEvidence.length ? verifiedEvidence.map((e, i) => <div className="evidence" key={i}><strong>Page {e.page}</strong><p>{e.excerpt}</p></div>) : <p className="empty-support">{nonAnswer ? 'No answer claim to check.' : 'Evidence not found.'}</p>}{feedback.unsupported.length > 0 && <div className="unsupported"><strong><WarningCircle size={16} aria-hidden="true" /> Unsupported claims</strong><ul>{feedback.unsupported.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}</div>
  </>;
}
