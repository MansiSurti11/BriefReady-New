import type { BriefField } from '../types/point';
import { TBC } from '../engine/generateBrief';

interface Props {
  brief: BriefField[];
  openQuestionsCount: number;
}

export function ReadinessBar({ brief, openQuestionsCount }: Props) {
  const confirmed = brief.filter((f) => f.value.trim() !== '' && f.value !== TBC).length;
  const unclear = brief.filter(
    (f) => (f.value.trim() === '' || f.value === TBC) && f.unclearQuotes.length > 0,
  ).length;
  const missing = brief.length - confirmed - unclear;
  const totalFields = brief.length;
  const totalMeter = Math.max(1, totalFields);
  const pct = totalFields > 0 ? Math.round((confirmed / totalFields) * 100) : 0;

  return (
    <section className="readiness-card" aria-label="Brief readiness summary">
      <div className="readiness-top">
        <div>
          <span className="eyebrow">Brief Readiness</span>
          <div className="readiness-headline">
            <strong>{confirmed}</strong> of <strong>{totalFields}</strong> brief fields confirmed{' '}
            <span className="muted">({pct}%)</span>
          </div>
        </div>
        <div className="readiness-metrics">
          <span className="metric ok">
            <span className="dot ok" aria-hidden="true" />
            {confirmed} Confirmed
          </span>
          <span className="metric warn">
            <span className="dot warn" aria-hidden="true" />
            {unclear} Unclear
          </span>
          <span className="metric bad">
            <span className="dot bad" aria-hidden="true" />
            {missing} Missing
          </span>
          <span className="metric neutral">
            {openQuestionsCount} Open {openQuestionsCount === 1 ? 'question' : 'questions'}
          </span>
        </div>
      </div>

      <div className="meter" role="img" aria-label={`${confirmed} confirmed, ${unclear} unclear, ${missing} missing`}>
        <span className="meter-seg ok" style={{ width: `${(confirmed / totalMeter) * 100}%` }} />
        <span className="meter-seg warn" style={{ width: `${(unclear / totalMeter) * 100}%` }} />
        <span className="meter-seg bad" style={{ width: `${(missing / totalMeter) * 100}%` }} />
      </div>
    </section>
  );
}
