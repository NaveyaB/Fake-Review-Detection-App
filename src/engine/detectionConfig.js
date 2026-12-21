export const DETECTION_CONFIG = {
  weights: {
    repetitiveContent: 20,
    promotionalLanguage: 15,
    duplicateContent: 25,
    reviewerAnomaly: 20,
    ratingInconsistency: 10,
    botPattern: 10,
  },
  // thresholds
  minReviewLength: 15,
  shortReviewLength: 35,
  veryShortReviewLength: 10,
  duplicateExactThreshold: 1.0,
  duplicateNearThreshold: 0.86,
  reviewerHighVolumeThreshold: 20,
  reviewerBurstThreshold: 8, // many reviews in a short window (count proxy)
  maxPunctuationRatio: 0.08,
  maxRepeatedCharRun: 3,
  maxWordRepeatRatio: 0.35,
};

export const PROMOTIONAL_PHRASES = [
  'buy now',
  'best product ever',
  'life changing',
  'must buy',
  'highly recommended to everyone',
  'amazing product everyone should buy',
  "don't miss",
  'dont miss',
  'limited offer',
  'click here',
  'check out my',
  'use my code',
  'promo code',
  'discount code',
  'five stars',
  '5 stars',
  '100% recommended',
  'worth every penny',
  'best ever',
  'you wont regret',
  "you won't regret",
  'game changer',
  'miracle',
  'perfect in every way',
  'everyone needs this',
  'changed my life',
];

export const GENERIC_POSITIVE_PHRASES = [
  'great product',
  'very good',
  'nice product',
  'excellent',
  'amazing',
  'awesome',
  'love it',
  'loved it',
  'fantastic',
  'superb',
  'perfect',
  'wonderful',
  'best',
];

export const NEGATIVE_WORDS = [
  'bad','terrible','awful','poor','broken','waste','disappointed','disappointing',
  'horrible','useless','worst','hate','refund','return','defective','cheaply',
  'damaged','scam','never','not working','does not work',"doesn't work",'issue','problem',
];

export const POSITIVE_WORDS = [
  'good','great','excellent','amazing','awesome','love','perfect','fantastic',
  'wonderful','best','superb','happy','satisfied','recommend','works well','nice',
];
