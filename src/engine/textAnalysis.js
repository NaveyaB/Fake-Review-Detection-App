import { DETECTION_CONFIG, PROMOTIONAL_PHRASES, GENERIC_POSITIVE_PHRASES, NEGATIVE_WORDS, POSITIVE_WORDS } from './detectionConfig.js';

export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text = '') {
  const n = normalizeText(text);
  if (!n) return [];
  return n.split(' ').filter((t) => t.length > 1);
}

export function wordFrequency(tokens) {
  const freq = {};
  for (const t of tokens) freq[t] = (freq[t] || 0) + 1;
  return freq;
}

export function countSentences(text = '') {
  const parts = String(text)
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length || (String(text).trim() ? 1 : 0);
}

export function splitSentences(text = '') {
  return String(text)
    .split(/[.!?]+/)
    .map((s) => normalizeText(s))
    .filter(Boolean);
}

/** Analyze repetitive words/characters and sentence structure. */
export function analyzeTextPatterns(reviewText) {
  const raw = String(reviewText || '');
  const tokens = tokenize(raw);
  const signals = [];
  let score = 0;

  // Repeated characters (e.g. "soooo goooood", "!!!!!")
  const repeatedCharMatch = raw.match(/(.)\1{3,}/g);
  if (repeatedCharMatch && repeatedCharMatch.length > 0) {
    const sev = Math.min(1, repeatedCharMatch.length / 3);
    score += 8 * sev;
    signals.push({
      id: 'repeated_chars',
      label: 'Repeated characters',
      severity: sev,
      points: +(8 * sev).toFixed(1),
      evidence: `Found repeated character runs (${repeatedCharMatch.slice(0, 3).map((m) => `"${m}"`).join(', ')}).`,
    });
  }

  // Excessive punctuation
  const punct = (raw.match(/[!?*#]/g) || []).length;
  const letters = (raw.match(/[a-zA-Z]/g) || []).length || 1;
  const punctRatio = punct / letters;
  if (punct >= 5 && punctRatio > DETECTION_CONFIG.maxPunctuationRatio) {
    const sev = Math.min(1, punctRatio / 0.2);
    score += 6 * sev;
    signals.push({
      id: 'excessive_punctuation',
      label: 'Excessive punctuation',
      severity: sev,
      points: +(6 * sev).toFixed(1),
      evidence: `High punctuation density (${punct} emphatic marks across ${letters} letters).`,
    });
  }

  // Word repetition
  if (tokens.length >= 6) {
    const freq = wordFrequency(tokens);
    const entries = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    const top = entries[0];
    const topRatio = top ? top[1] / tokens.length : 0;
    const uniqueRatio = entries.length / tokens.length;
    if (top && top[1] >= 4 && topRatio > 0.2) {
      const sev = Math.min(1, topRatio / 0.4);
      score += 8 * sev;
      signals.push({
        id: 'word_repetition',
        label: 'Repetitive wording',
        severity: sev,
        points: +(8 * sev).toFixed(1),
        evidence: `The word "${top[0]}" appears ${top[1]} times (${Math.round(topRatio * 100)}% of the review).`,
      });
    } else if (tokens.length >= 12 && uniqueRatio < 0.45) {
      const sev = Math.min(1, (0.45 - uniqueRatio) / 0.25);
      score += 6 * sev;
      signals.push({
        id: 'low_variety',
        label: 'Low word variety',
        severity: sev,
        points: +(6 * sev).toFixed(1),
        evidence: `Only ${entries.length} unique words out of ${tokens.length} (${Math.round(uniqueRatio * 100)}% variety), which can indicate templated text.`,
      });
    }
  }

  // Repetitive sentence structures
  const sentences = splitSentences(raw);
  if (sentences.length >= 2) {
    let repeatedSentencePairs = 0;
    for (let i = 0; i < sentences.length; i++) {
      for (let j = i + 1; j < sentences.length; j++) {
        if (sentences[i] === sentences[j] || similarity(sentences[i], sentences[j]) > 0.9) {
          repeatedSentencePairs++;
        }
      }
    }
    if (repeatedSentencePairs > 0) {
      const sev = Math.min(1, repeatedSentencePairs / 2);
      score += 6 * sev;
      signals.push({
        id: 'repeated_sentences',
        label: 'Repeated sentence patterns',
        severity: sev,
        points: +(6 * sev).toFixed(1),
        evidence: `Detected ${repeatedSentencePairs} repeated or near-identical sentence(s) within the review.`,
      });
    }
  }

  // Very short / meaningless
  const trimmed = raw.trim();
  if (trimmed.length > 0 && tokens.length <= 3 && trimmed.length < DETECTION_CONFIG.veryShortReviewLength) {
    score += 4;
    signals.push({
      id: 'very_short',
      label: 'Very short / low-information review',
      severity: 0.5,
      points: 4,
      evidence: `Review is extremely short (${tokens.length} meaningful word${tokens.length === 1 ? '' : 's'}). Short reviews are not automatically fake, but provide little verifiable detail.`,
      uncertain: true,
    });
  } else if (tokens.length > 0 && tokens.length < 6 && trimmed.length < DETECTION_CONFIG.shortReviewLength) {
    score += 2;
    signals.push({
      id: 'short_review',
      label: 'Limited detail',
      severity: 0.3,
      points: 2,
      evidence: `Review contains limited detail (${tokens.length} meaningful words). This alone is not suspicious, but reduces confidence.`,
      uncertain: true,
    });
  }

  // ALL CAPS shouting (meaningful length)
  const alpha = raw.replace(/[^a-zA-Z]/g, '');
  if (alpha.length > 20) {
    const upperRatio = (alpha.match(/[A-Z]/g) || []).length / alpha.length;
    if (upperRatio > 0.6) {
      const sev = Math.min(1, (upperRatio - 0.6) / 0.3);
      score += 4 * sev;
      signals.push({
        id: 'all_caps',
        label: 'Excessive capitalization',
        severity: sev,
        points: +(4 * sev).toFixed(1),
        evidence: `Large portion of the review is capitalized (${Math.round(upperRatio * 100)}%), which is a common spam/bot styling pattern.`,
      });
    }
  }

  const capped = Math.min(score, DETECTION_CONFIG.weights.repetitiveContent);
  return { score: +capped.toFixed(2), signals, rawScore: +score.toFixed(2) };
}

/** Detect promotional / generic suspicious phrases. */
export function analyzePromotionalLanguage(reviewText) {
  const raw = String(reviewText || '');
  const lower = raw.toLowerCase();
  const tokens = tokenize(raw);
  const signals = [];
  let score = 0;

  const matchedPromo = PROMOTIONAL_PHRASES.filter((p) => lower.includes(p));
  if (matchedPromo.length > 0) {
    const sev = Math.min(1, matchedPromo.length / 3);
    score += 12 * sev;
    signals.push({
      id: 'promo_phrases',
      label: 'Promotional language',
      severity: sev,
      points: +(12 * sev).toFixed(1),
      evidence: `Contains promotional/call-to-action phrases: ${matchedPromo.slice(0, 4).map((p) => `"${p}"`).join(', ')}.`,
    });
  }

  // Generic praise with no specifics (no numbers, no product-like concrete nouns hint)
  const matchedGeneric = GENERIC_POSITIVE_PHRASES.filter((p) => lower.includes(p));
  const hasSpecifics = /\b\d+\b/.test(raw) || /\b(month|week|day|year|hour|minute|size|color|battery|screen|fit|material|quality|broke|delivered|packaging|price|inch|gb|mb|kg|lb)\b/i.test(raw);
  if (matchedGeneric.length >= 2 && !hasSpecifics && tokens.length < 40) {
    const sev = Math.min(1, matchedGeneric.length / 4);
    score += 6 * sev;
    signals.push({
      id: 'generic_praise',
      label: 'Generic praise without specifics',
      severity: sev,
      points: +(6 * sev).toFixed(1),
      evidence: `Uses generic praise (${matchedGeneric.slice(0, 3).map((p) => `"${p}"`).join(', ')}) with little concrete product detail.`,
      uncertain: true,
    });
  }

  // Contact / link / off-platform solicitation
  const hasUrl = /https?:\/\/|www\.|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(raw);
  const hasContact = /\b(whatsapp|telegram|dm me|contact me|call me)\b/i.test(raw);
  if (hasUrl || hasContact) {
    score += 8;
    signals.push({
      id: 'solicitation',
      label: 'External link or contact solicitation',
      severity: 1,
      points: 8,
      evidence: hasUrl ? 'Review contains a URL or email address.' : 'Review asks readers to contact off-platform.',
    });
  }

  const capped = Math.min(score, DETECTION_CONFIG.weights.promotionalLanguage);
  return { score: +capped.toFixed(2), signals, rawScore: +score.toFixed(2) };
}

/** Simple sentiment/consistency indicator based on word lists. */
export function analyzeRatingConsistency(reviewText, rating) {
  const raw = String(reviewText || '').toLowerCase();
  const signals = [];
  let score = 0;
  const ratingNum = Number(rating);

  if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
    return { score: 0, signals, rawScore: 0, sentiment: 'unknown' };
  }

  let pos = 0;
  let neg = 0;
  for (const w of POSITIVE_WORDS) { if (raw.includes(w)) pos++; }
  for (const w of NEGATIVE_WORDS) { if (raw.includes(w)) neg++; }

  let sentiment = 'neutral';
  if (pos >= neg + 2) sentiment = 'positive';
  else if (neg >= pos + 2) sentiment = 'negative';
  else if (pos > 0 && neg > 0) sentiment = 'mixed';

  // High rating but clearly negative text
  if (ratingNum >= 4 && sentiment === 'negative' && neg >= 2) {
    score += 10;
    signals.push({
      id: 'rating_mismatch_negative',
      label: 'Rating/text mismatch',
      severity: 1,
      points: 10,
      evidence: `Rating is ${ratingNum}/5 but the text contains clearly negative language (${neg} negative cues).`,
    });
  }
  // Low rating but clearly positive text
  else if (ratingNum <= 2 && sentiment === 'positive' && pos >= 2) {
    score += 10;
    signals.push({
      id: 'rating_mismatch_positive',
      label: 'Rating/text mismatch',
      severity: 1,
      points: 10,
      evidence: `Rating is ${ratingNum}/5 but the text reads strongly positive (${pos} positive cues).`,
    });
  }
  // Extreme rating with generic/empty text (mild indicator)
  else if ((ratingNum === 5 || ratingNum === 1) && tokenize(raw).length < 6 && tokenize(raw).length > 0) {
    score += 3;
    signals.push({
      id: 'extreme_rating_short',
      label: 'Extreme rating with little explanation',
      severity: 0.3,
      points: 3,
      evidence: `An extreme rating (${ratingNum}/5) with very little explanation can sometimes be low-signal; this is only a weak indicator.`,
      uncertain: true,
    });
  }

  const capped = Math.min(score, DETECTION_CONFIG.weights.ratingInconsistency);
  return { score: +capped.toFixed(2), signals, rawScore: +score.toFixed(2), sentiment };
}

/** Lightweight token-overlap similarity (Dice on bigrams) for near-duplicate detection. */
export function similarity(a, b) {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const bigrams = (s) => {
    const padded = ` ${s} `;
    const set = new Map();
    for (let i = 0; i < padded.length - 1; i++) {
      const g = padded.slice(i, i + 2);
      set.set(g, (set.get(g) || 0) + 1);
    }
    return set;
  };
  const A = bigrams(na);
  const B = bigrams(nb);
  let inter = 0;
  let totalA = 0;
  let totalB = 0;
  for (const v of A.values()) totalA += v;
  for (const v of B.values()) totalB += v;
  for (const [g, countA] of A.entries()) {
    const countB = B.get(g) || 0;
    inter += Math.min(countA, countB);
  }
  if (totalA + totalB === 0) return 0;
  return (2 * inter) / (totalA + totalB);
}

/** Bot-like pattern heuristics: template-y text, excessive repetition of same phrase, emoji spam. */
export function analyzeBotPatterns(reviewText) {
  const raw = String(reviewText || '');
  const signals = [];
  let score = 0;

  // Emoji / symbol spam
  const emojiLike = (raw.match(/[\u{1F300}-\u{1FAFF}]/gu) || []).length;
  if (emojiLike >= 6) {
    const sev = Math.min(1, emojiLike / 12);
    score += 5 * sev;
    signals.push({
      id: 'emoji_spam',
      label: 'Excessive emoji/symbol use',
      severity: sev,
      points: +(5 * sev).toFixed(1),
      evidence: `Contains ${emojiLike} emoji characters, which can be a spam styling pattern.`,
      uncertain: true,
    });
  }

  // Same 2-3 word phrase repeated many times
  const tokens = tokenize(raw);
  if (tokens.length >= 8) {
    const grams = {};
    for (let i = 0; i < tokens.length - 2; i++) {
      const g = `${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`;
      grams[g] = (grams[g] || 0) + 1;
    }
    const top = Object.entries(grams).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 3) {
      const sev = Math.min(1, top[1] / 5);
      score += 6 * sev;
      signals.push({
        id: 'repeated_phrase',
        label: 'Repeated phrase pattern',
        severity: sev,
        points: +(6 * sev).toFixed(1),
        evidence: `The phrase "${top[0]}" repeats ${top[1]} times, which can indicate templated/bot-like text.`,
      });
    }
  }

  // Overly uniform sentence lengths (template-like) for longer reviews
  const sentences = String(raw).split(/[.!?]+/).map((s) => tokenize(s).length).filter((n) => n > 2);
  if (sentences.length >= 4) {
    const mean = sentences.reduce((a, b) => a + b, 0) / sentences.length;
    const variance = sentences.reduce((a, b) => a + (b - mean) ** 2, 0) / sentences.length;
    if (variance < 1.5 && mean > 3 && mean < 12) {
      score += 4;
      signals.push({
        id: 'uniform_sentences',
        label: 'Uniform sentence structure',
        severity: 0.5,
        points: 4,
        evidence: `Sentences are unusually uniform in length, which can indicate templated generation (weak indicator).`,
        uncertain: true,
      });
    }
  }

  const capped = Math.min(score, DETECTION_CONFIG.weights.botPattern);
  return { score: +capped.toFixed(2), signals, rawScore: +score.toFixed(2) };
}
