import { exportReviewsToCSV } from './exportCSV.js';

export function exportReviewsToCSVFile(reviews, filename = 'reviewguard-analysis.csv') {
  return exportReviewsToCSV(reviews, filename);
}
