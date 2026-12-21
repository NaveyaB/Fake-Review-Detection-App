import { DETECTION_CONFIG } from './detectionConfig.js';

/**
 * Analyze reviewer metadata. Missing metadata is NOT treated as suspicious.
 */
export function analyzeReviewer(review, allReviews = []) {
  const signals = [];
  let score = 0;
  const reviewerId = review.reviewer_id ? String(review.reviewer_id).trim() : '';
  const declaredCount = toNumberOrNull(review.reviewer_review_count);

  // Only evaluate if we have some metadata
  const hasReviewerId = reviewerId.length > 0;
  const hasCount = declaredCount !== null;

  if (!hasReviewerId && !hasCount) {
    return { score: 0, signals, meta: { hasMetadata: false } };
  }

  // High declared volume (a weak/medium indicator - active reviewers exist, but extreme volume can be suspicious)
  if (hasCount && declaredCount >= DETECTION_CONFIG.reviewerHighVolumeThreshold) {
    const over = declaredCount - DETECTION_CONFIG.reviewerHighVolumeThreshold;
    const sev = Math.min(1, 0.4 + over / 60);
    const pts = 8 * sev;
    score += pts;
    signals.push({
      id: 'high_volume_reviewer',
      label: 'High review volume',
      severity: sev,
      points: +pts.toFixed(2),
      evidence: `Reviewer is reported to have ${declaredCount} total reviews. High volume can be normal for active shoppers, but is also a common pattern in coordinated review activity.`,
      uncertain: true,
    });
  }

  // Look at this reviewer's activity within the provided corpus (observed evidence)
  if (hasReviewerId && allReviews.length > 0) {
    const own = allReviews.filter((r) => String(r.reviewer_id || '').trim() === reviewerId);
    if (own.length >= 3) {
      // Many reviews in corpus from same reviewer
      const sev = Math.min(1, own.length / 6);
      const pts = 6 * sev;
      score += pts;
      signals.push({
        id: 'frequent_in_corpus',
        label: 'Multiple reviews from same reviewer in dataset',
        severity: sev,
        points: +pts.toFixed(2),
        evidence: `Reviewer "${reviewerId}" appears ${own.length} times in the analyzed dataset. Repeated posting can be legitimate, but is worth checking.`,
        uncertain: true,
      });

      // Burst: many reviews on same day
      const dateCounts = {};
      for (const r of own) {
        const d = normalizeDate(r.review_date);
        if (d) dateCounts[d] = (dateCounts[d] || 0) + 1;
      }
      const maxBurst = Math.max(0, ...Object.values(dateCounts));
      if (maxBurst >= 3) {
        const bsev = Math.min(1, maxBurst / 5);
        const bpts = 8 * bsev;
        score += bpts;
        signals.push({
          id: 'review_burst',
          label: 'Burst posting pattern',
          severity: bsev,
          points: +bpts.toFixed(2),
          evidence: `Reviewer "${reviewerId}" posted ${maxBurst} reviews on the same day (within this dataset), which is a burst-like pattern.`,
        });
      }

      // Same reviewer posting identical/very similar ratings+generic text across products
      const productSpread = new Set(own.map((r) => (r.product_name || '').toLowerCase().trim()).filter(Boolean));
      if (productSpread.size >= 3 && own.length >= 3) {
        const sev = Math.min(1, productSpread.size / 6);
        const pts = 4 * sev;
        score += pts;
        signals.push({
          id: 'wide_product_spread',
          label: 'Reviews spread across many products',
          severity: sev,
          points: +pts.toFixed(2),
          evidence: `Reviewer "${reviewerId}" reviewed ${productSpread.size} different products in this dataset. This can be normal, but combined with other signals may indicate non-organic activity.`,
          uncertain: true,
        });
      }
    }
  }

  // Implausible declared count
  if (hasCount && declaredCount < 0) {
    // ignore invalid
  }

  const capped = Math.min(score, DETECTION_CONFIG.weights.reviewerAnomaly);
  return { score: +capped.toFixed(2), signals, meta: { hasMetadata: true, reviewerId, declaredCount } };
}

function toNumberOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeDate(d) {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}
