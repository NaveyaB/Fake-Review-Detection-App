import { scoreTone } from '../utils/format.js';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export default function ReviewResult({ result }) {
  if (!result) return null;
  const tone = scoreTone(result.score);

  return (
    <div className="bg-white rounded-xl border border-line shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="px-6 py-5 border-b border-line flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <h3 className="text-lg font-semibold text-slate-900">Analysis Result</h3>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${tone.bg} ${tone.text} ${tone.border}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
              {result.classification}
            </span>
          </div>
          <p className="text-sm text-slate-800 mb-1"><span className="text-slate-500">Product:</span> <span className="font-medium">{result.product_name || 'Unspecified product'}</span></p>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">{result.explanation}</p>
        </div>
        <div className="flex items-center gap-4 sm:text-right">
          <div>
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Risk score</div>
            <div className={`text-3xl font-semibold ${tone.text}`}>{result.score}<span className="text-base text-slate-400 font-normal">/100</span></div>
          </div>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-3">Detection signals</h4>
          {result.signals.length === 0 ? (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800">
              <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium">No strong risk indicators detected</div>
                <p className="text-xs text-emerald-700 mt-1">The review did not match common spam, duplication, or bot-like patterns in our rule-based checks.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {result.signals.map((s) => (
                <div key={s.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle size={14} className={s.uncertain ? 'text-amber-500' : 'text-rose-500'} />
                      <span className="text-sm font-medium text-slate-800">{s.label}</span>
                      {s.uncertain && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">weak signal</span>}
                    </div>
                    <span className="text-xs font-mono text-slate-500">+{s.points}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed pl-6">{s.evidence}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Score breakdown</h4>
            <div className="space-y-3">
              {result.breakdown.map((b) => (
                <div key={b.key}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600">{b.label}</span>
                    <span className="text-slate-700 font-medium">{b.points} <span className="text-slate-400 font-normal">/ {b.max}</span></span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${b.points >= b.max * 0.7 ? 'bg-rose-500' : b.points > 0 ? 'bg-amber-500' : 'bg-slate-200'}`}
                      style={{ width: `${Math.min(100, (b.points / b.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-start gap-2">
              <Info size={16} className="text-teal-700 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-800">Suggested action</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{result.suggestedAction}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
