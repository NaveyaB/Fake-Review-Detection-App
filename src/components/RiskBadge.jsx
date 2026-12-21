import { scoreTone } from '../utils/format.js';

export default function RiskBadge({ score, classification, size = 'md' }) {
  const tone = scoreTone(score);
  const label = classification || tone.label;
  const sizeCls = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium border ${tone.bg} ${tone.text} ${tone.border} ${sizeCls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
      {label}
    </span>
  );
}
