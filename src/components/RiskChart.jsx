import { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';

const COLORS = { genuine: '#10b981', review: '#f59e0b', high: '#f43f5e' };

export function RiskDistributionChart({ reviews }) {
  const data = useMemo(() => {
    const genuine = reviews.filter((r) => r.classificationKey === 'genuine').length;
    const review = reviews.filter((r) => r.classificationKey === 'review').length;
    const high = reviews.filter((r) => r.classificationKey === 'high').length;
    return [
      { name: 'Likely Genuine', value: genuine, key: 'genuine' },
      { name: 'Needs Review', value: review, key: 'review' },
      { name: 'High Risk', value: high, key: 'high' },
    ];
  }, [reviews]);

  const total = data.reduce((a, b) => a + b.value, 0);

  if (total === 0) {
    return <div className="h-64 flex items-center justify-center text-sm text-slate-500">No data to display yet.</div>;
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} strokeWidth={0}>
            {data.map((entry) => (
              <Cell key={entry.key} fill={COLORS[entry.key]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${value} review${value === 1 ? '' : 's'}`, name]}
            contentStyle={{ borderRadius: 10, border: '1px solid #e6e9ee', boxShadow: '0 4px 12px rgba(15,23,42,0.06)' }}
          />
          <Legend verticalAlign="bottom" height={36} iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreHistogram({ reviews }) {
  const data = useMemo(() => {
    const buckets = [
      { name: '0-9', min: 0, max: 9, count: 0 },
      { name: '10-19', min: 10, max: 19, count: 0 },
      { name: '20-29', min: 20, max: 29, count: 0 },
      { name: '30-39', min: 30, max: 39, count: 0 },
      { name: '40-49', min: 40, max: 49, count: 0 },
      { name: '50-59', min: 50, max: 59, count: 0 },
      { name: '60-69', min: 60, max: 69, count: 0 },
      { name: '70-79', min: 70, max: 79, count: 0 },
      { name: '80-100', min: 80, max: 100, count: 0 },
    ];
    reviews.forEach((r) => {
      const s = Number(r.score) || 0;
      const b = buckets.find((bk) => s >= bk.min && s <= bk.max);
      if (b) b.count++;
    });
    return buckets;
  }, [reviews]);

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f3" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: '#f8fafc' }}
            formatter={(value) => [`${value} review${value === 1 ? '' : 's'}`, 'Count']}
            contentStyle={{ borderRadius: 10, border: '1px solid #e6e9ee', boxShadow: '0 4px 12px rgba(15,23,42,0.06)' }}
          />
          <Bar dataKey="count" radius={[5, 5, 0, 0]} fill="#0f766e" maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({ reviews }) {
  const data = useMemo(() => {
    const cats = [
      { key: 'repetitiveContent', label: 'Repetitive' },
      { key: 'promotionalLanguage', label: 'Promotional' },
      { key: 'duplicateContent', label: 'Duplicate' },
      { key: 'reviewerAnomaly', label: 'Reviewer anomaly' },
      { key: 'ratingInconsistency', label: 'Rating mismatch' },
      { key: 'botPattern', label: 'Bot-like' },
    ];
    return cats.map((c) => {
      const flagged = reviews.filter((r) => (r.breakdown || []).some((b) => b.key === c.key && b.points > 0)).length;
      return { name: c.label, flagged };
    }).sort((a, b) => b.flagged - a.flagged);
  }, [reviews]);

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f3" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} width={100} />
          <Tooltip
            cursor={{ fill: '#f8fafc' }}
            formatter={(value) => [`${value} review${value === 1 ? '' : 's'}`, 'Flagged']}
            contentStyle={{ borderRadius: 10, border: '1px solid #e6e9ee', boxShadow: '0 4px 12px rgba(15,23,42,0.06)' }}
          />
          <Bar dataKey="flagged" radius={[0, 5, 5, 0]} fill="#0d9488" maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
