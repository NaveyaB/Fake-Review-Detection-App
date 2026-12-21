import { analyzeTextPatterns, analyzePromotionalLanguage, analyzeRatingConsistency, analyzeBotPatterns } from './textAnalysis.js';
import { analyzeDuplicates } from './duplicateDetection.js';
import { analyzeReviewer } from './reviewerAnalysis.js';
import { clampScore, classifyScore, suggestedAction, buildExplanation, summarizeCategoryScores } from './riskScoring.js';

function makeId() {
  return `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Analyze a single review against an optional corpus.
 * @param {object} review - { review_id?, product_name, review_text, rating, reviewer_id?, review_date?, reviewer_review_count? }
 * @param {Array} allReviews - corpus for duplicate/reviewer-context checks (may include the review itself)
 */
export function analyzeReview(review, allReviews = []) {
  const reviewText = String(review.review_text || '').trim();
  const rating = review.rating === '' || review.rating === null || review.rating === undefined ? null : Number(review.rating);

  const text = analyzeTextPatterns(reviewText);
  const promo = analyzePromotionalLanguage(reviewText);
  const dup = analyzeDuplicates(review, allReviews);
  const reviewer = analyzeReviewer(review, allReviews);
  const ratingCheck = analyzeRatingConsistency(reviewText, rating);
  const bot = analyzeBotPatterns(reviewText);

  const categoryScores = {
    repetitiveContent: text.score,
    promotionalLanguage: promo.score,
    duplicateContent: dup.score,
    reviewerAnomaly: reviewer.score,
    ratingInconsistency: ratingCheck.score,
    botPattern: bot.score,
  };

  let rawTotal =
    categoryScores.repetitiveContent +
    categoryScores.promotionalLanguage +
    categoryScores.duplicateContent +
    categoryScores.reviewerAnomaly +
    categoryScores.ratingInconsistency +
    categoryScores.botPattern;

  const allSignals = [
    ...text.signals,
    ...promo.signals,
    ...dup.signals,
    ...reviewer.signals,
    ...ratingCheck.signals,
    ...bot.signals,
  ];
  // Soft cap: if no hard evidence and only uncertain flags, limit to 35.
  const hasHardEvidence = allSignals.some((s) => !s.uncertain && (s.points || 0) >= 6);
  const onlyUncertain = allSignals.length > 0 && allSignals.every((s) => s.uncertain);
  if (!hasHardEvidence && onlyUncertain) {
    rawTotal = Math.min(rawTotal, 35);
  }

  const score = clampScore(rawTotal);
  const classification = classifyScore(score);

  // Deduplicate signals by id (keep highest points)
  const byId = new Map();
  for (const s of allSignals) {
    const prev = byId.get(s.id);
    if (!prev || (s.points || 0) > (prev.points || 0)) byId.set(s.id, s);
  }
  const signals = Array.from(byId.values()).sort((a, b) => (b.points || 0) - (a.points || 0));

  const breakdown = summarizeCategoryScores(categoryScores);
  const explanation = buildExplanation({ score, classification, signals });

  return {
    review_id: review.review_id || review.id || makeId(),
    product_name: (review.product_name && String(review.product_name).trim()) || 'Unspecified product',
    review_text: reviewText,
    rating: rating ?? '',
    reviewer_id: review.reviewer_id ? String(review.reviewer_id) : '',
    review_date: review.review_date || '',
    reviewer_review_count:
      review.reviewer_review_count === '' || review.reviewer_review_count === null || review.reviewer_review_count === undefined
        ? ''
        : Number(review.reviewer_review_count),
    analyzed_at: new Date().toISOString(),
    score,
    classification: classification.label,
    classificationKey: classification.key,
    tone: classification.tone,
    signals,
    breakdown,
    explanation,
    suggestedAction: suggestedAction(classification.key),
    meta: {
      hasMetadata:
        Boolean(review.reviewer_id) ||
        (review.reviewer_review_count !== '' && review.reviewer_review_count !== null && review.reviewer_review_count !== undefined),
      duplicateMatches: dup.matches || [],
      sentiment: ratingCheck.sentiment || 'unknown',
      configVersion: '1.0',
    },
  };
}

export function analyzeReviews(reviews = []) {
  // Use the full list as corpus so duplicate/reviewer patterns are detected within the batch.
  return reviews.map((r) => analyzeReview(r, reviews));
}

