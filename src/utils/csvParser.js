import Papa from 'papaparse';

const HEADER_ALIASES = {
  review_id: ['review_id', 'id', 'reviewid', 'review id'],
  product_name: ['product_name', 'product', 'product name', 'product_title', 'title'],
  review_text: ['review_text', 'review', 'text', 'review text', 'content', 'body', 'comment'],
  rating: ['rating', 'stars', 'star_rating', 'score', 'review_rating'],
  reviewer_id: ['reviewer_id', 'user_id', 'customer_id', 'reviewer', 'author_id', 'user'],
  review_date: ['review_date', 'date', 'created_at', 'timestamp', 'time'],
  reviewer_review_count: ['reviewer_review_count', 'review_count', 'user_review_count', 'reviews_count', 'total_reviews'],
};

function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function mapRow(row) {
  const mapped = {};
  const keys = Object.keys(row);
  const normalizedKeys = keys.map((k) => ({ raw: k, norm: normalizeHeader(k) }));

  for (const [target, aliases] of Object.entries(HEADER_ALIASES)) {
    const found = normalizedKeys.find((k) => aliases.includes(k.norm));
    if (found) mapped[target] = row[found.raw];
  }
  return mapped;
}

export function parseCSVFile(file) {
  return new Promise((resolve) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const rawRows = results.data || [];
        const mapped = rawRows.map((row, idx) => {
          const m = mapRow(row);
          return {
            _row: idx + 2, // header is row 1
            review_id: m.review_id ? String(m.review_id).trim() : '',
            product_name: m.product_name ? String(m.product_name).trim() : '',
            review_text: m.review_text ? String(m.review_text).trim() : '',
            rating: m.rating !== undefined && m.rating !== '' ? Number(m.rating) : '',
            reviewer_id: m.reviewer_id ? String(m.reviewer_id).trim() : '',
            review_date: m.review_date ? String(m.review_date).trim() : '',
            reviewer_review_count:
              m.reviewer_review_count !== undefined && m.reviewer_review_count !== ''
                ? Number(m.reviewer_review_count)
                : '',
          };
        });

        const errors = [];
        const valid = [];
        const seenIds = new Set();

        // Check headers
        const headers = (results.meta?.fields || []).map(normalizeHeader);
        const hasReviewText = headers.some((h) => HEADER_ALIASES.review_text.includes(h));
        if (!hasReviewText) {
          errors.push('Missing required column: review_text (or review/text/content).');
        }

        mapped.forEach((r) => {
          const rowErrors = [];
          if (!r.review_text || r.review_text.trim().length < 3) {
            rowErrors.push('Review text is missing or too short.');
          }
          if (r.rating !== '' && (Number.isNaN(Number(r.rating)) || Number(r.rating) < 1 || Number(r.rating) > 5)) {
            rowErrors.push('Rating must be a number between 1 and 5.');
          }
          if (r.reviewer_review_count !== '' && (Number.isNaN(Number(r.reviewer_review_count)) || Number(r.reviewer_review_count) < 0)) {
            rowErrors.push('Reviewer review count must be a non-negative number.');
          }
          if (r.review_id) {
            if (seenIds.has(r.review_id)) rowErrors.push(`Duplicate review_id "${r.review_id}" in file.`);
            seenIds.add(r.review_id);
          }
          if (rowErrors.length > 0) {
            errors.push(`Row ${r._row}: ${rowErrors.join(' ')}`);
          } else {
            valid.push(r);
          }
        });

        resolve({
          rows: mapped,
          validRows: valid,
          errors,
          meta: {
            total: mapped.length,
            valid: valid.length,
            invalid: mapped.length - valid.length,
            headers: results.meta?.fields || [],
          },
        });
      },
      error: (err) => {
        resolve({
          rows: [],
          validRows: [],
          errors: [`Failed to parse CSV: ${err.message}`],
          meta: { total: 0, valid: 0, invalid: 0, headers: [] },
        });
      },
    });
  });
}
