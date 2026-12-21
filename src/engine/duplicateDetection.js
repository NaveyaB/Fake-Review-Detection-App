import { DETECTION_CONFIG } from './detectionConfig.js';
import { normalizeText, similarity } from './textAnalysis.js';

/**
 * Compare a review against a corpus.
 * Returns duplicate/near-duplicate signals. Does NOT self-match by review_id.
 */
export function analyzeDuplicates(review, allReviews = []) {
  const signals = [];
  let score = 0;
  const text = String(review.review_text || '').trim();
  if (!text || text.length < 10) return { score: 0, signals, matches: [] };

  const norm = normalizeText(text);
  const currentId = review.review_id ?? review.id ?? null;
  const matches = [];

  for (const other of allReviews) {
    const otherId = other.review_id ?? other.id ?? null;
    if (currentId != null && otherId != null && String(currentId) === String(otherId)) continue;
    const otherText = String(other.review_text || '').trim();
    if (!otherText) continue;
    const otherNorm = normalizeText(otherText);
    if (!otherNorm) continue;

    if (norm === otherNorm) {
      matches.push({
        type: 'exact',
        similarity: 1,
        otherId: otherId ?? '(no id)',
        otherReviewer: other.reviewer_id || 'unknown',
        sameReviewer: Boolean(review.reviewer_id && other.reviewer_id && String(review.reviewer_id) === String(other.reviewer_id)),
      });
    } else {
      const sim = similarity(norm, otherNorm);
      if (sim >= DETECTION_CONFIG.duplicateNearThreshold) {
        matches.push({
          type: 'near',
          similarity: +sim.toFixed(3),
          otherId: otherId ?? '(no id)',
          otherReviewer: other.reviewer_id || 'unknown',
          sameReviewer: Boolean(review.reviewer_id && other.reviewer_id && String(review.reviewer_id) === String(other.reviewer_id)),
        });
      }
    }
  }

  if (matches.length === 0) return { score: 0, signals, matches };

  // Pick the strongest match
  matches.sort((a, b) => b.similarity - a.similarity || (a.type === 'exact' ? -1 : 1));
  const best = matches[0];
  const exactCount = matches.filter((m) => m.type === 'exact').length;
  const nearCount = matches.filter((m) => m.type === 'near').length;

  if (exactCount > 0) {
    // Exact duplicate is a strong signal; scale a bit with count but cap at weight.
    const sev = Math.min(1, 0.7 + exactCount * 0.15);
    score = DETECTION_CONFIG.weights.duplicateContent * sev;
    const others = matches.slice(0, 3).map((m) => `#${m.otherId}${m.sameReviewer ? ' (same reviewer)' : ''}`).join(', ');
    signals.push({
      id: 'exact_duplicate',
      label: 'Exact duplicate review text',
      severity: sev,
      points: +score.toFixed(2),
      evidence: `Identical text found in ${exactCount} other review(s) (${others}). Duplicate content can indicate copy-paste or coordinated posting.`,
    });
  } else if (nearCount > 0) {
    const sev = Math.min(1, (best.similarity - DETECTION_CONFIG.duplicateNearThreshold) / (1 - DETECTION_CONFIG.duplicateNearThreshold) * 0.6 + 0.4);
    score = DETECTION_CONFIG.weights.duplicateContent * 0.75 * sev;
    const others = matches.slice(0, 3).map((m) => `#${m.otherId} (${Math.round(m.similarity * 100)}% similar)`).join(', ');
    signals.push({
      id: 'near_duplicate',
      label: 'Near-duplicate review text',
      severity: sev,
      points: +score.toFixed(2),
      evidence: `Very similar to ${nearCount} other review(s): ${others}. May indicate templated or coordinated content.`,
      uncertain: best.similarity < 0.93,
    });
  }

  return { score: +Math.min(score, DETECTION_CONFIG.weights.duplicateContent).toFixed(2), signals, matches };
}
