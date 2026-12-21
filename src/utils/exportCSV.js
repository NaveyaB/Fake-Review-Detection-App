export function exportReviewsToCSV(reviews, filename = 'reviewguard-analysis.csv') {
  const headers = [
    'review_id',
    'product_name',
    'review_text',
    'rating',
    'reviewer_id',
    'review_date',
    'reviewer_review_count',
    'risk_score',
    'classification',
    'reasons',
    'suggested_action',
    'analyzed_at',
  ];

  const escape = (val) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const lines = [headers.join(',')];
  for (const r of reviews) {
    const reasons = (r.signals || []).map((s) => s.label).join(' | ');
    const row = [
      r.review_id,
      (r.product_name || 'Unspecified product'),
      r.review_text,
      r.rating,
      r.reviewer_id,
      r.review_date,
      r.reviewer_review_count,
      r.score,
      r.classification,
      reasons,
      r.suggestedAction,
      r.analyzed_at,
    ].map(escape);
    lines.push(row.join(','));
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

