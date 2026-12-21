export function formatDate(isoOrDate) {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function truncate(str, n = 90) {
  const s = String(str || '');
  if (s.length <= n) return s;
  return s.slice(0, n).trim() + '…';
}

export function scoreTone(score) {
  if (score >= 60) return { label: 'High Risk', key: 'high', text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', dot: 'bg-rose-500', bar: 'bg-rose-500' };
  if (score >= 30) return { label: 'Needs Review', key: 'review', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500', bar: 'bg-amber-500' };
  return { label: 'Likely Genuine', key: 'genuine', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500', bar: 'bg-emerald-500' };
}

export function percent(n, total) {
  if (!total) return 0;
  return Math.round((n / total) * 100);
}
