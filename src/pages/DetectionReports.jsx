import { useMemo, useState } from 'react';
import { FileBarChart2, ChevronDown, ChevronUp, Download, Search } from 'lucide-react';
import RiskBadge from '../components/RiskBadge.jsx';
import { scoreTone, formatDate, truncate } from '../utils/format.js';
import { exportReviewsToCSV } from '../utils/exportCSV.js';

function ReportRow({ r, isOpen, onToggle }) {
  const tone = scoreTone(r.score);
  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full text-left px-5 py-4 flex items-center gap-4 hover:bg-slate-50/70 transition-colors"
      >
        <div className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 font-semibold ${tone.bg} ${tone.text} ${tone.border}`}>
          {r.score}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-sm font-medium text-slate-900 truncate">{r.product_name || 'Unspecified product'}</span>
            <RiskBadge score={r.score} classification={r.classification} size="sm" />
            <span className="text-xs text-slate-400 font-mono">{r.review_id}</span>
          </div>
          <p className="text-sm text-slate-600 truncate">{truncate(r.review_text, 140)}</p>
        </div>
        <div className="hidden sm:block text-right mr-2">
          <div className="text-xs text-slate-500">Signals</div>
          <div className="text-sm font-medium text-slate-800">{r.signals?.length || 0}</div>
        </div>
        <div className="text-slate-400">
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {isOpen && (
        <div className="px-5 pb-5 pt-1 border-t border-slate-100 bg-slate-50/30">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
            <div className="lg:col-span-2 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Review</div>
                <p className="text-sm text-slate-700 leading-relaxed bg-white border border-slate-200 rounded-lg p-4 whitespace-pre-wrap">{r.review_text}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Why this score was assigned</div>
                <p className="text-sm text-slate-700 leading-relaxed">{r.explanation}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Detected signals</div>
                {(!r.signals || r.signals.length === 0) ? (
                  <div className="text-sm text-slate-500 bg-white border border-slate-200 rounded-lg p-4">No strong risk indicators were detected for this review.</div>
                ) : (
                  <div className="space-y-2">
                    {r.signals.map((s) => (
                      <div key={s.id} className="bg-white border border-slate-200 rounded-lg p-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${s.uncertain ? 'bg-amber-400' : 'bg-rose-400'}`} />
                            <span className="text-sm font-medium text-slate-800">{s.label}</span>
                            {s.uncertain && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">weak/uncertain</span>}
                          </div>
                          <span className="text-xs font-mono text-slate-500">+{s.points} pts</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 pl-4 leading-relaxed">{s.evidence}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Score contribution</div>
                <div className="space-y-3">
                  {(r.breakdown || []).map((b) => (
                    <div key={b.key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-600">{b.label}</span>
                        <span className="text-slate-700 font-medium">{b.points}/{b.max}</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${b.points >= b.max * 0.7 ? 'bg-rose-500' : b.points > 0 ? 'bg-amber-500' : 'bg-slate-200'}`}
                          style={{ width: `${Math.min(100, (b.points / b.max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Total risk score</span>
                  <span className={`text-lg font-semibold ${tone.text}`}>{r.score}/100</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Metadata</div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Reviewer</dt><dd className="text-slate-800 font-medium">{r.reviewer_id || '—'}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Review count</dt><dd className="text-slate-800 font-medium">{r.reviewer_review_count !== '' && r.reviewer_review_count !== undefined ? r.reviewer_review_count : '—'}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Rating</dt><dd className="text-slate-800 font-medium">{r.rating ? `${r.rating}/5` : '—'}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Date</dt><dd className="text-slate-800 font-medium">{formatDate(r.review_date)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Sentiment</dt><dd className="text-slate-800 font-medium capitalize">{r.meta?.sentiment || 'unknown'}</dd></div>
                </dl>
              </div>

              <div className="bg-teal-50 border border-teal-100 rounded-lg p-4">
                <div className="text-xs font-semibold text-teal-800 uppercase tracking-wider mb-1">Suggested action</div>
                <p className="text-sm text-teal-900 leading-relaxed">{r.suggestedAction}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DetectionReports({ reviews }) {
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);

  const filtered = useMemo(() => {
    let rows = [...reviews].sort((a, b) => b.score - a.score || new Date(b.analyzed_at) - new Date(a.analyzed_at));
    if (filter !== 'all') rows = rows.filter((r) => r.classificationKey === filter);
    if (q.trim()) {
      const s = q.toLowerCase();
      rows = rows.filter((r) => (r.review_text || '').toLowerCase().includes(s) || (r.product_name || '').toLowerCase().includes(s) || (r.review_id || '').toLowerCase().includes(s));
    }
    return rows;
  }, [reviews, filter, q]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-line rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Detection reports</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Detailed explanation for each review's risk score. Expand a record to see which signals fired and how much each category contributed.
          </p>
        </div>
        <button
          onClick={() => exportReviewsToCSV(filtered, `reviewguard-report-${new Date().toISOString().slice(0, 10)}.csv`)}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg self-start"
        >
          <Download size={16} />
          Export report
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 min-w-[260px]">
          <Search size={16} className="text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports..." className="bg-transparent outline-none text-sm w-full" />
        </div>
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All' },
            { id: 'high', label: 'High Risk' },
            { id: 'review', label: 'Needs Review' },
            { id: 'genuine', label: 'Likely Genuine' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${filter === t.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-line rounded-xl p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
            <FileBarChart2 size={26} />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No reports to show</h3>
          <p className="text-sm text-slate-600 mt-2">Analyze some reviews first, or clear the current filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <ReportRow
              key={r.review_id}
              r={r}
              isOpen={openId === r.review_id}
              onToggle={() => setOpenId((id) => (id === r.review_id ? null : r.review_id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

