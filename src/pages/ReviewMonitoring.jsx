import { useMemo, useState } from 'react';
import { Search, Filter, ArrowUpDown, Eye, Trash2, X, Calendar, User, Star, Package } from 'lucide-react';
import RiskBadge from '../components/RiskBadge.jsx';
import { scoreTone, formatDate, formatDateTime, truncate } from '../utils/format.js';

function SortHead({ k, sort, onSort, children, className = '' }) {
  return (
    <th className={`py-3 pr-4 font-medium ${className}`}>
      <button onClick={() => onSort(k)} className="inline-flex items-center gap-1 hover:text-slate-900">
        {children}
        <ArrowUpDown size={12} className={sort.key === k ? 'text-teal-700' : 'text-slate-300'} />
      </button>
    </th>
  );
}

export default function ReviewMonitoring({ reviews, onDelete, searchQuery: externalQuery }) {
  const [localQuery, setLocalQuery] = useState(externalQuery || '');
  const [classification, setClassification] = useState('all');
  const [sort, setSort] = useState({ key: 'analyzed_at', dir: 'desc' });
  const [selected, setSelected] = useState(null);
  const [minScore, setMinScore] = useState(0);

  const q = localQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    let rows = [...reviews];
    if (q) {
      rows = rows.filter((r) =>
        (r.review_text || '').toLowerCase().includes(q) ||
        (r.product_name || '').toLowerCase().includes(q) ||
        (r.reviewer_id || '').toLowerCase().includes(q) ||
        (r.review_id || '').toLowerCase().includes(q)
      );
    }
    if (classification !== 'all') rows = rows.filter((r) => r.classificationKey === classification);
    if (minScore > 0) rows = rows.filter((r) => r.score >= minScore);

    rows.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1;
      if (sort.key === 'analyzed_at' || sort.key === 'review_date') {
        return (new Date(a[sort.key] || 0) - new Date(b[sort.key] || 0)) * dir;
      }
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av || '').localeCompare(String(bv || '')) * dir;
    });
    return rows;
  }, [reviews, q, classification, sort, minScore]);

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'score' ? 'desc' : 'asc' }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-line rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Review monitoring</h2>
            <p className="text-sm text-slate-600 mt-1">Browse all analyzed reviews, filter by risk, and inspect detection reasons.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 min-w-[240px]">
              <Search size={16} className="text-slate-400" />
              <input
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Search text, product, reviewer..."
                className="bg-transparent outline-none text-sm w-full"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-slate-400" />
              <select value={classification} onChange={(e) => setClassification(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-teal-500">
                <option value="all">All classifications</option>
                <option value="genuine">Likely Genuine (0-29)</option>
                <option value="review">Needs Review (30-59)</option>
                <option value="high">High Risk (60-100)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500 whitespace-nowrap">Min score</label>
              <input
                type="number"
                min="0"
                max="100"
                value={minScore}
                onChange={(e) => setMinScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-20 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-teal-500"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of {reviews.length} reviews
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200 bg-slate-50/70">
                <SortHead k="score" sort={sort} onSort={toggleSort}>Score</SortHead>
                <SortHead k="classification" sort={sort} onSort={toggleSort}>Classification</SortHead>
                <th className="py-3 pr-4 font-medium">Review</th>
                <SortHead k="product_name" sort={sort} onSort={toggleSort}>Product</SortHead>
                <SortHead k="rating" sort={sort} onSort={toggleSort}>Rating</SortHead>
                <SortHead k="review_date" sort={sort} onSort={toggleSort}>Date</SortHead>
                <th className="py-3 pr-4 font-medium">Reasons</th>
                <th className="py-3 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.review_id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 align-top">
                  <td className="py-3 px-5 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${scoreTone(r.score).bar}`} style={{ width: `${r.score}%` }} />
                      </div>
                      <span className={`font-semibold ${scoreTone(r.score).text}`}>{r.score}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4"><RiskBadge score={r.score} classification={r.classification} size="sm" /></td>
                  <td className="py-3 pr-4 max-w-[320px]">
                    <p className="text-slate-700 line-clamp-2">{truncate(r.review_text, 120)}</p>
                    <p className="text-[11px] text-slate-400 mt-1 font-mono">{r.review_id}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{truncate(r.product_name || 'Unspecified product', 26)}</td>
                  <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{r.rating ? `${r.rating}/5` : '—'}</td>
                  <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">{formatDate(r.review_date) || '—'}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600 max-w-[220px]">
                    {(r.signals || []).length === 0 ? <span className="text-slate-400">None</span> : r.signals.slice(0, 2).map((s) => s.label).join('; ')}
                  </td>
                  <td className="py-3 pr-5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setSelected(r)}
                        className="p-2 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg"
                        title="View details"
                        aria-label="View details"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => { if (confirm('Delete this review record?')) onDelete(r.review_id); }}
                        className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                        title="Delete"
                        aria-label="Delete review"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="text-slate-500 text-sm">No reviews match the current filters.</div>
                    <p className="text-xs text-slate-400 mt-1">Try clearing the search or lowering the minimum score.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-2xl border border-slate-200 shadow-xl max-w-3xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b border-line px-6 py-4 flex items-start justify-between gap-4 rounded-t-2xl">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold text-slate-900">Review details</h3>
                  <RiskBadge score={selected.score} classification={selected.classification} />
                </div>
                <p className="text-sm text-slate-500 font-mono">{selected.review_id}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-1">Risk score</div>
                  <div className={`text-2xl font-semibold ${scoreTone(selected.score).text}`}>{selected.score}<span className="text-sm text-slate-400 font-normal">/100</span></div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-1">Rating</div>
                  <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5"><Star size={14} className="text-amber-500" />{selected.rating ? `${selected.rating} / 5` : '—'}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-1">Reviewer</div>
                  <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5"><User size={14} className="text-slate-400" />{selected.reviewer_id || 'Not provided'}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 uppercase tracking-wide mb-1">Review date</div>
                  <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5"><Calendar size={14} className="text-slate-400" />{formatDate(selected.review_date)}</div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-2"><Package size={13} /> Product</div>
                <p className="text-sm font-medium text-slate-900">{selected.product_name || 'Unspecified product'}</p>
              </div>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-2">Review text</div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selected.review_text}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-2">Explanation</div>
                <p className="text-sm text-slate-700 leading-relaxed">{selected.explanation}</p>
              </div>

              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-3">Detection signals</div>
                {selected.signals.length === 0 ? (
                  <p className="text-sm text-slate-500">No strong risk indicators detected.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.signals.map((s) => (
                      <div key={s.id} className="flex items-start justify-between gap-4 p-3 rounded-lg border border-slate-200">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-800">{s.label}</span>
                            {s.uncertain && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">weak signal</span>}
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{s.evidence}</p>
                        </div>
                        <span className="text-xs font-mono text-slate-500 flex-shrink-0">+{s.points}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-lg bg-teal-50 border border-teal-100">
                <div className="text-sm font-medium text-teal-900">Suggested action</div>
                <p className="text-sm text-teal-800 mt-1 leading-relaxed">{selected.suggestedAction}</p>
              </div>

              <div className="text-xs text-slate-400 pt-2 border-t border-slate-100">
                Analyzed: {formatDateTime(selected.analyzed_at)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

