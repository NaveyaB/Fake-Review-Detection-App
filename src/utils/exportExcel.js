import * as XLSX from 'xlsx';

export function exportReviewsToExcel(reviews, filename = 'reviewguard-analysis.xlsx') {
  const rows = reviews.map((r) => ({
    review_id: r.review_id || '',
    product_name: r.product_name || 'Unknown product',
    review_text: r.review_text || '',
    rating: r.rating ?? '',
    reviewer_id: r.reviewer_id || '',
    review_date: r.review_date || '',
    reviewer_review_count: r.reviewer_review_count ?? '',
    risk_score: r.score ?? 0,
    classification: r.classification || '',
    reasons: (r.signals || []).map((s) => s.label).join(' | '),
    suggested_action: r.suggestedAction || '',
    analyzed_at: r.analyzed_at || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Analysis');
  XLSX.writeFile(wb, filename);
}
