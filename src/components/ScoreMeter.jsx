import { scoreTone } from '../utils/format.js';

export default function ScoreMeter({ score, size = 'lg' }) {
  const tone = scoreTone(score);
  const radius = size === 'lg' ? 54 : 38;
  const stroke = size === 'lg' ? 10 : 8;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;
  const dim = radius * 2;
  const color = score >= 60 ? '#e11d48' : score >= 30 ? '#d97706' : '#059669';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="transform -rotate-90">
          <circle
            stroke="#e7eaee"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-semibold text-slate-900 ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>{score}</span>
          <span className="text-[10px] uppercase tracking-wider text-slate-500">/ 100</span>
        </div>
      </div>
      <div className={`mt-3 text-sm font-medium ${tone.text}`}>{tone.label}</div>
    </div>
  );
}
