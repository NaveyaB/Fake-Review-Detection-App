import { useState } from 'react';
import { Eraser, Sparkles, Info, ImagePlus, Loader2 } from 'lucide-react';
import ReviewResult from '../components/ReviewResult.jsx';
import { parseImageFile } from '../utils/fileParser.js';

const EMPTY = {
  product_name: '',
  review_text: '',
  rating: 5,
  reviewer_id: '',
  review_date: '',
  reviewer_review_count: '',
};

const EXAMPLES = [
  {
    label: 'Genuine review',
    data: {
      product_name: 'Aurora Wireless Headphones',
      review_text: 'I have used these headphones for about three weeks during my daily commute. The noise cancellation is solid for the price, and the ear cushions are comfortable. Battery lasts around 18 hours for me. The app is a bit basic, but overall I am satisfied.',
      rating: 4,
      reviewer_id: 'U-204',
      review_date: '2026-04-02',
      reviewer_review_count: 6,
    },
  },
  {
    label: 'Promotional / spammy',
    data: {
      product_name: 'Aurora Wireless Headphones',
      review_text: 'BEST PRODUCT EVER!!! BUY NOW!!! AMAZING AMAZING AMAZING!!! You wont regret this, everyone needs this, life changing!!! 5 stars!!!',
      rating: 5,
      reviewer_id: 'U-991',
      review_date: '2026-04-10',
      reviewer_review_count: 47,
    },
  },
  {
    label: 'Rating mismatch',
    data: {
      product_name: 'ZenFit Yoga Mat',
      review_text: 'Terrible quality. It started peeling after one week and the surface was slippery. I asked for a refund because it was a waste of money.',
      rating: 5,
      reviewer_id: 'U-550',
      review_date: '2026-04-09',
      reviewer_review_count: 2,
    },
  },
];

export default function ReviewAnalyzer({ onAnalyze }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrError, setOcrError] = useState('');

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.product_name.trim()) e.product_name = 'Product name is required (enter manually if not detected).';
    if (!form.review_text.trim()) e.review_text = 'Review text is required.';
    else if (form.review_text.trim().length < 5) e.review_text = 'Review text is too short to analyze meaningfully.';
    const r = Number(form.rating);
    if (!r || r < 1 || r > 5) e.rating = 'Rating must be between 1 and 5.';
    if (form.reviewer_review_count !== '' && (Number(form.reviewer_review_count) < 0 || Number.isNaN(Number(form.reviewer_review_count)))) {
      e.reviewer_review_count = 'Must be a non-negative number.';
    }
    if (form.review_date && Number.isNaN(new Date(form.review_date).getTime())) {
      e.review_date = 'Enter a valid date.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      const res = onAnalyze({
        ...form,
        product_name: form.product_name.trim(),
        rating: Number(form.rating),
        reviewer_review_count: form.reviewer_review_count === '' ? '' : Number(form.reviewer_review_count),
      });
      setResult(res);
      setIsAnalyzing(false);
    }, 150);
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const ext = file.name.toLowerCase().split('.').pop();
    if (!allowed.includes(file.type) && !['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      setOcrError('Unsupported image format. Please upload PNG, JPG, JPEG, or WEBP.');
      return;
    }
    setOcrError('');
    setOcrStatus('Extracting text from screenshot...');
    setImagePreview(URL.createObjectURL(file));
    try {
      const parsed = await parseImageFile(file, form.product_name.trim());
      if (parsed.imagePreview) setImagePreview(parsed.imagePreview);
      if (parsed.extractedText) {
        set('review_text', parsed.extractedText);
        setOcrStatus('Text extracted. Review/edit it, ensure product name is set, then click Analyze.');
      } else {
        setOcrStatus('');
        setOcrError(parsed.errors?.[0] || 'No text could be extracted. Please paste the review text manually.');
      }
    } catch {
      setOcrStatus('');
      setOcrError('Image text extraction failed. Please paste the review text manually.');
    }
  };

  const loadExample = (ex) => {
    setForm(ex.data);
    setErrors({});
    setResult(null);
  };

  const clear = () => {
    setForm(EMPTY);
    setErrors({});
    setResult(null);
    setImagePreview('');
    setOcrStatus('');
    setOcrError('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-line rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Analyze a single review</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Enter review details or upload a screenshot. Extracted text is sent to the same risk detection engine and you’ll get a risk score with suspicious indicators.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex.label} type="button" onClick={() => loadExample(ex)} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100">
                {ex.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white border border-line rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Product name <span className="text-rose-500">*</span></label>
              <input
                type="text"
                value={form.product_name}
                onChange={(e) => set('product_name', e.target.value)}
                placeholder="e.g. Aurora Wireless Headphones"
                className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors ${errors.product_name ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10'}`}
              />
              {errors.product_name && <p className="mt-1 text-xs text-rose-600">{errors.product_name}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Screenshot upload (optional)</label>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <ImagePlus size={16} className="text-teal-700" />
                  <span>Upload screenshot</span>
                  <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                </label>
                {ocrStatus && <span className="text-xs text-teal-700 inline-flex items-center gap-1"><Loader2 size={13} className="animate-spin" />{ocrStatus}</span>}
              </div>
              {ocrError && <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-2">{ocrError}</p>}
              {imagePreview && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500 mb-1.5">Image preview</p>
                  <img src={imagePreview} alt="Review screenshot preview" className="max-h-44 rounded-lg border border-slate-200 object-contain bg-slate-50" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Review text <span className="text-rose-500">*</span></label>
              <textarea
                value={form.review_text}
                onChange={(e) => set('review_text', e.target.value)}
                placeholder="Paste or type the review content, or upload a screenshot to extract text..."
                rows={7}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors resize-y ${errors.review_text ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10'}`}
              />
              <div className="flex justify-between mt-1">
                {errors.review_text ? <p className="text-xs text-rose-600">{errors.review_text}</p> : <span />}
                <span className="text-xs text-slate-400">{form.review_text.length} chars</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Star rating <span className="text-rose-500">*</span></label>
                <select value={form.rating} onChange={(e) => set('rating', e.target.value)} className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none bg-white ${errors.rating ? 'border-rose-300' : 'border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10'}`}>
                  {[5, 4, 3, 2, 1].map((n) => (<option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Review date <span className="text-slate-400 font-normal">(optional)</span></label>
                <input type="date" value={form.review_date} onChange={(e) => set('review_date', e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Reviewer ID <span className="text-slate-400 font-normal">(optional)</span></label>
                <input type="text" value={form.reviewer_id} onChange={(e) => set('reviewer_id', e.target.value)} placeholder="e.g. U-204" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Reviewer's total reviews <span className="text-slate-400 font-normal">(optional)</span></label>
                <input type="number" min="0" value={form.reviewer_review_count} onChange={(e) => set('reviewer_review_count', e.target.value)} placeholder="e.g. 12" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
                {errors.reviewer_review_count && <p className="mt-1 text-xs text-rose-600">{errors.reviewer_review_count}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={isAnalyzing} className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
                <Sparkles size={16} />
                {isAnalyzing ? 'Analyzing...' : 'Analyze Review'}
              </button>
              <button type="button" onClick={clear} className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors">
                <Eraser size={16} />
                Clear
              </button>
            </div>

            <div className="flex items-start gap-2 pt-2 text-xs text-slate-500">
              <Info size={14} className="mt-0.5 flex-shrink-0 text-slate-400" />
              <p>Product name is required for every analysis. Missing reviewer metadata is not treated as suspicious.</p>
            </div>
          </form>
        </div>

        <div className="xl:col-span-3">
          {result ? (
            <ReviewResult result={result} />
          ) : (
            <div className="bg-white border border-line rounded-xl p-10 h-full min-h-[320px] flex items-center justify-center text-center">
              <div className="max-w-sm">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
                  <Sparkles size={26} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">No analysis yet</h3>
                <p className="text-sm text-slate-600 mt-2">Enter review details (or upload a screenshot), then click <span className="font-medium text-slate-800">Analyze Review</span> to see risk score and suspicious indicators.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
