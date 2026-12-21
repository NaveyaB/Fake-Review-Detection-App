import { useMemo, useState } from 'react';
import { Download, Play, AlertCircle, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import FileUploader from '../components/FileUploader.jsx';
import RiskBadge from '../components/RiskBadge.jsx';
import { parseUploadedFile } from '../utils/fileParser.js';
import { exportReviewsToCSV } from '../utils/exportCSV.js';
import { exportReviewsToExcel } from '../utils/exportExcel.js';
import { scoreTone, truncate } from '../utils/format.js';

function SortBtn({ k, sort, onSort, children }) {
  return (
    <button onClick={() => onSort(k)} className="inline-flex items-center gap-1 hover:text-slate-900">
      {children}
      <span className={`text-[10px] ${sort.key === k ? 'text-teal-700' : 'text-slate-300'}`}>
        {sort.key === k ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
      </span>
    </button>
  );
}

export default function BulkAnalysis({ onAnalyzeBulk }) {
  const [fileName, setFileName] = useState('');
  const [parseResult, setParseResult] = useState(null);
  const [analyzed, setAnalyzed] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sort, setSort] = useState({ key: 'score', dir: 'desc' });
  const [filter, setFilter] = useState('all');
  const [defaultProduct, setDefaultProduct] = useState('');

  const handleFile = async (file) => {
    setAnalyzed([]);
    if (!file) {
      setParseResult(null);
      setFileName('');
      return;
    }
    setFileName(file.name);
    const result = await parseUploadedFile(file, defaultProduct.trim());
    setParseResult(result);
  };

  const runAnalysis = () => {
    if (!parseResult || parseResult.validRows.length === 0) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      const rows = parseResult.validRows.map((r, i) => ({
        ...r,
        review_id: r.review_id || `bulk_${Date.now().toString(36)}_${i + 1}`,
        product_name: (r.product_name && String(r.product_name).trim()) || defaultProduct.trim() || 'Uploaded product',
      }));
      const results = onAnalyzeBulk(rows);
      setAnalyzed(results);
      setIsAnalyzing(false);
    }, 200);
  };

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  };

  const displayRows = useMemo(() => {
    let rows = [...analyzed];
    if (filter !== 'all') rows = rows.filter((r) => r.classificationKey === filter);
    rows.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1;
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av || '').localeCompare(String(bv || '')) * dir;
    });
    return rows;
  }, [analyzed, sort, filter]);

  const summary = useMemo(() => {
    const total = analyzed.length;
    const low = analyzed.filter((r) => r.classificationKey === 'genuine').length; // 0-29
    const medium = analyzed.filter((r) => r.classificationKey === 'review').length; // 30-59
    const high = analyzed.filter((r) => r.classificationKey === 'high').length; // 60-100
    const duplicates = analyzed.filter((r) => (r.meta?.duplicateMatches || []).length > 0).length;
    const avg = total ? Math.round(analyzed.reduce((a, r) => a + r.score, 0) / total) : 0;
    return { total, low, medium, high, duplicates, avg };
  }, [analyzed]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-line rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900">Bulk review analysis</h2>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Upload a file to analyze many reviews at once. Supports CSV, Excel, TXT, PDF, and review screenshots/images. Extracted reviews are scored by the same detection engine.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 space-y-4">
          <div className="bg-white border border-line rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">1. Upload file</h3>
            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Default product name (used when file has no product column)</label>
              <input
                value={defaultProduct}
                onChange={(e) => setDefaultProduct(e.target.value)}
                placeholder="e.g. Product from uploaded file"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <FileUploader onFile={handleFile} />
            <div className="mt-4 text-xs text-slate-500 space-y-1.5">
              <p className="font-medium text-slate-600">Supported formats</p>
              <p>CSV, XLSX/XLS, TXT, PDF, PNG/JPG/JPEG/WEBP. For table files, include a <code className="bg-slate-100 px-1 py-0.5 rounded">review_text</code> column (flexible names supported). For PDF/images, readable text is extracted automatically when possible.</p>
            </div>
          </div>

          <div className="bg-white border border-line rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">2. Validate &amp; run</h3>
            {!parseResult ? (
              <p className="text-sm text-slate-500">Upload a file to see validation results.</p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-xs text-slate-500">Rows</div>
                    <div className="text-xl font-semibold text-slate-900">{parseResult.meta.total}</div>
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-3">
                    <div className="text-xs text-emerald-700">Valid</div>
                    <div className="text-xl font-semibold text-emerald-800">{parseResult.meta.valid}</div>
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-100 p-3">
                    <div className="text-xs text-rose-700">Invalid</div>
                    <div className="text-xl font-semibold text-rose-800">{parseResult.meta.invalid}</div>
                  </div>
                </div>

                {parseResult.imagePreview && (
                  <div className="rounded-lg border border-slate-200 p-2 bg-slate-50">
                    <p className="text-xs text-slate-500 mb-2">Image preview</p>
                    <img src={parseResult.imagePreview} alt="Uploaded review screenshot preview" className="max-h-40 rounded border border-slate-200 object-contain bg-white" />
                  </div>
                )}
                {parseResult.extractedText && (
                  <div className="rounded-lg border border-slate-200 p-3 bg-slate-50">
                    <p className="text-xs text-slate-500 mb-1">Extracted text preview</p>
                    <p className="text-xs text-slate-700 line-clamp-4">{parseResult.extractedText}</p>
                  </div>
                )}

                {parseResult.errors.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-amber-800 mb-2">
                      <AlertCircle size={16} />
                      Validation / extraction issues
                    </div>
                    <ul className="text-xs text-amber-800 space-y-1 max-h-40 overflow-auto">
                      {parseResult.errors.slice(0, 8).map((err, i) => (
                        <li key={i} className="leading-relaxed">• {err}</li>
                      ))}
                      {parseResult.errors.length > 8 && <li>…and {parseResult.errors.length - 8} more.</li>}
                    </ul>
                  </div>
                )}

                {parseResult.meta.valid > 0 && parseResult.errors.length === 0 && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 flex items-center gap-2 text-sm text-emerald-800">
                    <CheckCircle2 size={16} />
                    File looks good. Ready to analyze.
                  </div>
                )}

                <button
                  onClick={runAnalysis}
                  disabled={isAnalyzing || parseResult.validRows.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <Play size={16} />
                  {isAnalyzing ? 'Analyzing...' : `Analyze ${parseResult.validRows.length} valid review${parseResult.validRows.length === 1 ? '' : 's'}`}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white border border-line rounded-xl p-5">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">File preview</h3>
                <p className="text-xs text-slate-500 mt-1">Showing extracted/parsed rows before analysis.</p>
              </div>
              {fileName && <span className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-2 py-1 rounded">{fileName}</span>}
            </div>
            {!parseResult || parseResult.rows.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No file loaded. Upload a supported file to preview its contents.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                      <th className="py-2 pr-3 font-medium">Row</th>
                      <th className="py-2 pr-3 font-medium">Product</th>
                      <th className="py-2 pr-3 font-medium">Review</th>
                      <th className="py-2 pr-3 font-medium">Rating</th>
                      <th className="py-2 pr-3 font-medium">Reviewer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parseResult.rows.slice(0, 6).map((r) => (
                      <tr key={r._row} className="border-b border-slate-100 last:border-0">
                        <td className="py-2.5 pr-3 text-slate-500">{r._row}</td>
                        <td className="py-2.5 pr-3 text-slate-700 whitespace-nowrap">{truncate(r.product_name || defaultProduct || 'Unspecified product', 28)}</td>
                        <td className="py-2.5 pr-3 text-slate-600 max-w-[280px]"><div className="truncate">{truncate(r.review_text, 80)}</div></td>
                        <td className="py-2.5 pr-3 text-slate-600">{r.rating === '' ? '—' : r.rating}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{r.reviewer_id || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parseResult.rows.length > 6 && <p className="text-xs text-slate-500 mt-2">Showing 6 of {parseResult.rows.length} rows.</p>}
              </div>
            )}
          </div>

          {analyzed.length > 0 && (
            <div className="bg-white border border-line rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Bulk analysis summary</h3>
                  <p className="text-xs text-slate-500 mt-1">Results from the uploaded batch (also saved to your workspace).</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => exportReviewsToCSV(analyzed, `reviewguard-bulk-${new Date().toISOString().slice(0, 10)}.csv`)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
                  >
                    <Download size={16} /> CSV
                  </button>
                  <button
                    onClick={() => exportReviewsToExcel(analyzed, `reviewguard-bulk-${new Date().toISOString().slice(0, 10)}.xlsx`)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
                  >
                    <FileSpreadsheet size={16} /> Excel
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Total reviews', value: summary.total, tone: 'text-slate-900' },
                  { label: 'Low risk (0-29)', value: summary.low, tone: 'text-emerald-700' },
                  { label: 'Medium risk (30-59)', value: summary.medium, tone: 'text-amber-700' },
                  { label: 'High risk (60-100)', value: summary.high, tone: 'text-rose-700' },
                  { label: 'Duplicates flagged', value: summary.duplicates, tone: 'text-slate-900' },
                  { label: 'Avg. score', value: summary.avg, tone: 'text-slate-900' },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[11px] text-slate-500 uppercase tracking-wide">{s.label}</div>
                    <div className={`text-xl font-semibold mt-1 ${s.tone}`}>{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {analyzed.length > 0 && (
        <div className="bg-white border border-line rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Analyzed reviews</h3>
              <p className="text-xs text-slate-500 mt-1">Includes product name and risk score for every result.</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">Filter</label>
              <select value={filter} onChange={(e) => setFilter(e.target.value)} className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-teal-500">
                <option value="all">All results</option>
                <option value="genuine">Low Risk (Likely Genuine)</option>
                <option value="review">Medium Risk (Needs Review)</option>
                <option value="high">High Risk</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2.5 pr-3 font-medium"><SortBtn k="review_id" sort={sort} onSort={toggleSort}>ID</SortBtn></th>
                  <th className="py-2.5 pr-3 font-medium"><SortBtn k="product_name" sort={sort} onSort={toggleSort}>Product Name</SortBtn></th>
                  <th className="py-2.5 pr-3 font-medium">Review</th>
                  <th className="py-2.5 pr-3 font-medium"><SortBtn k="rating" sort={sort} onSort={toggleSort}>Rating</SortBtn></th>
                  <th className="py-2.5 pr-3 font-medium"><SortBtn k="score" sort={sort} onSort={toggleSort}>Risk Score</SortBtn></th>
                  <th className="py-2.5 pr-3 font-medium"><SortBtn k="classification" sort={sort} onSort={toggleSort}>Classification</SortBtn></th>
                  <th className="py-2.5 font-medium">Top reasons</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((r) => (
                  <tr key={r.review_id} className="border-b border-slate-100 last:border-0 align-top">
                    <td className="py-3 pr-3 text-slate-500 whitespace-nowrap font-mono text-xs">{r.review_id}</td>
                    <td className="py-3 pr-3 text-slate-800 whitespace-nowrap font-medium">{truncate(r.product_name || 'Unspecified product', 28)}</td>
                    <td className="py-3 pr-3 text-slate-600 max-w-[320px]">
                      <div className="line-clamp-2">{truncate(r.review_text, 120)}</div>
                      {(r.meta?.duplicateMatches || []).length > 0 && (
                        <div className="mt-1 text-[11px] text-amber-700">
                          Duplicate match: {(r.meta.duplicateMatches[0].similarity * 100).toFixed(0)}% similar to {r.meta.duplicateMatches[0].otherId}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">{r.rating ? `${r.rating}/5` : '—'}</td>
                    <td className="py-3 pr-3"><span className={`font-semibold ${scoreTone(r.score).text}`}>{r.score}</span></td>
                    <td className="py-3 pr-3"><RiskBadge score={r.score} classification={r.classification} size="sm" /></td>
                    <td className="py-3 text-slate-600 text-xs">{(r.signals || []).length === 0 ? <span className="text-slate-400">No strong signals</span> : (r.signals.slice(0, 2).map((s) => s.label).join('; '))}</td>
                  </tr>
                ))}
                {displayRows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No results match this filter.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
