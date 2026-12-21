import { DETECTION_CONFIG } from './detectionConfig.js';

export function clampScore(n) {
  if (Number.isNaN(n) || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function classifyScore(score) {
  if (score >= 60) return { label: 'High Risk', key: 'high', tone: 'red' };
  if (score >= 30) return { label: 'Needs Review', key: 'review', tone: 'amber' };
  return { label: 'Likely Genuine', key: 'genuine', tone: 'green' };
}

export function suggestedAction(classificationKey) {
  switch (classificationKey) {
    case 'high':
      return 'Hold for manual moderation. Do not treat as proof of fraud; verify against order history or other trusted signals before taking action.';
    case 'review':
      return 'Queue for a quick human check. Look for supporting evidence (verified purchase, detailed product specifics) before publishing prominently.';
    default:
      return 'No strong risk indicators detected. Allow normally, while continuing routine monitoring.';
  }
}

export function buildExplanation({ score, classification, signals }) {
  if (!signals || signals.length === 0) {
    return `This review received a risk score of ${score}/100 (${classification.label}). No notable risk indicators were detected by the rule-based checks. This does not guarantee authenticity; it simply means the review did not match common suspicious patterns.`;
  }

  const top = [...signals]
    .sort((a, b) => (b.points || 0) - (a.points || 0))
    .slice(0, 3)
    .map((s) => s.label.toLowerCase());

  const parts = [];
  parts.push(`This review received a risk score of ${score}/100 (${classification.label}).`);
  parts.push(`The score was driven mainly by ${top.join(', ')}.`);

  const uncertain = signals.filter((s) => s.uncertain);
  if (uncertain.length > 0) {
    parts.push('Some indicators are weak/uncertain and should be treated as context, not proof.');
  }

  parts.push('These signals indicate risk patterns, not definitive proof that the review is fake, paid, or bot-generated.');
  return parts.join(' ');
}

export function summarizeCategoryScores(categoryScores) {
  // ensure all categories present
  const map = {
    repetitiveContent: 'Repetitive content',
    promotionalLanguage: 'Promotional language',
    duplicateContent: 'Duplicate content',
    reviewerAnomaly: 'Reviewer activity anomalies',
    ratingInconsistency: 'Rating/text inconsistency',
    botPattern: 'Bot-like patterns',
  };
  return Object.entries(map).map(([key, label]) => {
    const max = DETECTION_CONFIG.weights[key] || 0;
    const points = +(categoryScores[key] || 0);
    return {
      key,
      label,
      points,
      max,
      percent: max > 0 ? Math.round((points / max) * 100) : 0,
    };
  });
}
