import Papa from 'papaparse';
import * as XLSX from 'xlsx';

const HEADER_ALIASES = {
  review_id: ['review_id', 'id', 'reviewid', 'review id'],
  product_name: ['product_name', 'product', 'product name', 'product_title', 'title', 'productname'],
  review_text: ['review_text', 'review', 'text', 'review text', 'content', 'body', 'comment', 'reviewtext'],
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
  const keys = Object.keys(row || {});
  const normalizedKeys = keys.map((k) => ({ raw: k, norm: normalizeHeader(k) }));

  for (const [target, aliases] of Object.entries(HEADER_ALIASES)) {
    const found = normalizedKeys.find((k) => aliases.includes(k.norm));
    if (found) mapped[target] = row[found.raw];
  }
  return mapped;
}

function normalizeMappedRows(rawRows) {
  const mapped = rawRows.map((row, idx) => {
    const m = mapRow(row);
    return {
      _row: idx + 2,
      review_id: m.review_id ? String(m.review_id).trim() : '',
      product_name: m.product_name ? String(m.product_name).trim() : '',
      review_text: m.review_text ? String(m.review_text).trim() : '',
      rating: m.rating !== undefined && m.rating !== '' && m.rating !== null ? Number(m.rating) : '',
      reviewer_id: m.reviewer_id ? String(m.reviewer_id).trim() : '',
      review_date: m.review_date ? String(m.review_date).trim() : '',
      reviewer_review_count:
        m.reviewer_review_count !== undefined && m.reviewer_review_count !== '' && m.reviewer_review_count !== null
          ? Number(m.reviewer_review_count)
          : '',
    };
  });

  const errors = [];
  const valid = [];
  const seenIds = new Set();

  mapped.forEach((r) => {
    const rowErrors = [];
    if (!r.review_text || r.review_text.trim().length < 3) rowErrors.push('Review text is missing or too short.');
    if (r.rating !== '' && (Number.isNaN(Number(r.rating)) || Number(r.rating) < 1 || Number(r.rating) > 5)) rowErrors.push('Rating must be a number between 1 and 5.');
    if (r.reviewer_review_count !== '' && (Number.isNaN(Number(r.reviewer_review_count)) || Number(r.reviewer_review_count) < 0)) rowErrors.push('Reviewer review count must be a non-negative number.');
    if (r.review_id) {
      if (seenIds.has(r.review_id)) rowErrors.push(`Duplicate review_id "${r.review_id}" in file.`);
      seenIds.add(r.review_id);
    }
    if (rowErrors.length > 0) errors.push(`Row ${r._row}: ${rowErrors.join(' ')}`);
    else valid.push(r);
  });

  return { rows: mapped, validRows: valid, errors, meta: { total: mapped.length, valid: valid.length, invalid: mapped.length - valid.length } };
}

export function parseCSVFile(file) {
  return new Promise((resolve) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const base = normalizeMappedRows(results.data || []);
        const headers = (results.meta?.fields || []).map(normalizeHeader);
        const hasReviewText = headers.some((h) => HEADER_ALIASES.review_text.includes(h));
        if (!hasReviewText) base.errors.unshift('Missing required column: review_text (or review/text/content).');
        resolve({ ...base, meta: { ...base.meta, headers: results.meta?.fields || [] } });
      },
      error: (err) => {
        resolve({ rows: [], validRows: [], errors: [`Failed to parse CSV: ${err.message}`], meta: { total: 0, valid: 0, invalid: 0, headers: [] } });
      },
    });
  });
}

export async function parseExcelFile(file) {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return { rows: [], validRows: [], errors: ['Excel file has no sheets.'], meta: { total: 0, valid: 0, invalid: 0, headers: [] } };
  const sheet = wb.Sheets[firstSheet];
  const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const base = normalizeMappedRows(json);
  const headers = json.length > 0 ? Object.keys(json[0]) : [];
  const hasReviewText = headers.map(normalizeHeader).some((h) => HEADER_ALIASES.review_text.includes(h));
  if (!hasReviewText) base.errors.unshift('Missing required column: review_text (or review/text/content).');
  return { ...base, meta: { ...base.meta, headers } };
}

function rowsFromPlainText(text, defaultProductName = '') {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  return lines.map((line, i) => ({
    _row: i + 2,
    review_id: `TXT-${i + 1}`,
    product_name: defaultProductName || 'Uploaded review',
    review_text: line,
    rating: '',
    reviewer_id: '',
    review_date: '',
    reviewer_review_count: '',
  }));
}

export async function parseTextFile(file, defaultProductName = '') {
  const text = await file.text();
  const rows = rowsFromPlainText(text, defaultProductName);
  const errors = [];
  const valid = [];
  rows.forEach((r) => {
    if (!r.review_text || r.review_text.trim().length < 3) errors.push(`Row ${r._row}: Review text is missing or too short.`);
    else valid.push(r);
  });
  return { rows, validRows: valid, errors, meta: { total: rows.length, valid: valid.length, invalid: rows.length - valid.length, headers: ['review_text'] } };
}

async function extractPdfText(file) {
  // Simple fallback: pull readable strings from PDF bytes (works for many text-based PDFs).
  const buf = new Uint8Array(await file.arrayBuffer());
  const latin = Array.from(buf).map((b) => (b >= 32 && b <= 126) ? String.fromCharCode(b) : ' ').join('');
  const matches = [...latin.matchAll(/\(([^()]{3,})\)/g)].map((m) => m[1].replace(/\\n/g, ' ').trim()).filter((s) => /[a-zA-Z]{3}/.test(s));
  let text = matches.join(' ');
  if (text.length < 30) {
    text = latin.replace(/\s{2,}/g, ' ').match(/[A-Za-z0-9 ,.'"!?:;-]{20,}/g)?.join(' ') || '';
  }
  return text.replace(/\s+/g, ' ').trim();
}

export async function parsePdfFile(file, defaultProductName = '') {
  const text = await extractPdfText(file);
  if (!text || text.length < 10) {
    return { rows: [], validRows: [], errors: ['Could not extract readable text from this PDF. Try a text-based PDF or paste the review text manually.'], meta: { total: 0, valid: 0, invalid: 0, headers: [] }, extractedText: '' };
  }
  const result = await parseTextFile(new File([text], 'extracted.txt', { type: 'text/plain' }), defaultProductName || file.name.replace(/\.pdf$/i, ''));
  return { ...result, extractedText: text };
}

export async function parseImageFile(file, defaultProductName = '') {
  const dataUrl = await fileToDataUrl(file);
  let text = '';
  try {
    text = await runTesseractOCR(dataUrl);
  } catch {
    return {
      rows: [],
      validRows: [],
      errors: ['Could not extract text from the image automatically (OCR unavailable). Please paste the review text manually.'],
      meta: { total: 0, valid: 0, invalid: 0, headers: [] },
      extractedText: '',
      imagePreview: dataUrl,
    };
  }
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length < 5) {
    return { rows: [], validRows: [], errors: ['No readable review text was found in the image. Please paste the review text manually.'], meta: { total: 0, valid: 0, invalid: 0, headers: [] }, extractedText: '', imagePreview: dataUrl };
  }
  const rows = [{ review_id: `IMG-1`, product_name: defaultProductName || 'Uploaded review', review_text: cleaned, rating: '', reviewer_id: '', review_date: '', reviewer_review_count: '' }];
  return { rows: rows.map((r, i) => ({ ...r, _row: i + 2 })), validRows: rows, errors: [], meta: { total: 1, valid: 1, invalid: 0, headers: ['review_text'] }, extractedText: cleaned, imagePreview: dataUrl };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function runTesseractOCR(imageSrc) {
  if (!window.Tesseract) {
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
  }
  if (!window.Tesseract) throw new Error('Tesseract not available');
  const result = await window.Tesseract.recognize(imageSrc, 'eng', { logger: () => {} });
  return result?.data?.text || '';
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.Tesseract) { resolve(); return; }
      existing.addEventListener('load', () => resolve());
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Failed to load OCR library'));
    document.body.appendChild(s);
  });
}

export function getFileKind(fileName = '') {
  const ext = String(fileName).toLowerCase().split('.').pop();
  if (ext === 'csv') return 'csv';
  if (ext === 'xlsx' || ext === 'xls') return 'excel';
  if (ext === 'txt') return 'text';
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return 'image';
  return 'unsupported';
}

export async function parseUploadedFile(file, defaultProductName = '') {
  const kind = getFileKind(file.name);
  switch (kind) {
    case 'csv': return { kind, ...(await parseCSVFile(file)) };
    case 'excel': return { kind, ...(await parseExcelFile(file)) };
    case 'text': return { kind, ...(await parseTextFile(file, defaultProductName)) };
    case 'pdf': return { kind, ...(await parsePdfFile(file, defaultProductName)) };
    case 'image': return { kind, ...(await parseImageFile(file, defaultProductName)) };
    default:
      return { kind, rows: [], validRows: [], errors: [`Unsupported file format ".${String(file.name).split('.').pop() || ''}". Please upload CSV, Excel, TXT, PDF, or an image (PNG/JPG/JPEG/WEBP).`], meta: { total: 0, valid: 0, invalid: 0, headers: [] } };
  }
}
