import { Trash2, RotateCcw, Database, Info, Shield, SlidersHorizontal } from 'lucide-react';
import { DETECTION_CONFIG } from '../engine/detectionConfig.js';

export default function SettingsPage({ reviews, onResetDemo, onClearAll, onLoadSamples, settings, setSettings }) {
  const weights = DETECTION_CONFIG.weights;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white border border-line rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-600 mt-1">Manage demo data, review detection configuration, and workspace preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Data management */}
        <div className="bg-white border border-line rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database size={18} className="text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">Data management</h3>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            ReviewGuard AI stores analyzed reviews in your browser's localStorage for this demo. No data is sent to a server.
          </p>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Stored review records</span>
              <span className="font-semibold text-slate-900">{reviews.length}</span>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={onLoadSamples}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
            >
              <Database size={16} />
              Load sample reviews
            </button>
            <button
              onClick={() => { if (confirm('Reset all data and reload the demo dataset?')) onResetDemo(); }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
            >
              <RotateCcw size={16} />
              Reset demo data
            </button>
            <button
              onClick={() => { if (confirm('Clear all analyzed reviews from this workspace? This cannot be undone.')) onClearAll(); }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-sm font-medium rounded-lg"
            >
              <Trash2 size={16} />
              Clear all reviews
            </button>
          </div>
        </div>

        {/* Detection config */}
        <div className="bg-white border border-line rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <SlidersHorizontal size={18} className="text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">Detection scoring weights</h3>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            The detection engine uses a transparent, rule-based weighted score (max 100). These weights are configured in code for consistency during the demo.
          </p>

          <div className="space-y-3">
            {[
              { label: 'Repetitive content', value: weights.repetitiveContent, desc: 'Repeated words/chars, low variety, excessive punctuation.' },
              { label: 'Promotional language', value: weights.promotionalLanguage, desc: 'Calls-to-action, promo phrases, solicitation links.' },
              { label: 'Duplicate content', value: weights.duplicateContent, desc: 'Exact or near-duplicate review text across records.' },
              { label: 'Reviewer activity anomalies', value: weights.reviewerAnomaly, desc: 'High volume/burst patterns when metadata is provided.' },
              { label: 'Rating/text inconsistency', value: weights.ratingInconsistency, desc: 'Mismatch between star rating and sentiment.' },
              { label: 'Bot-like patterns', value: weights.botPattern, desc: 'Templated phrases, uniform structure, emoji spam.' },
            ].map((item) => (
              <div key={item.label} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-800">{item.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 bg-white border border-slate-200 rounded-md px-2.5 py-1 min-w-[52px] text-center">
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-800 flex gap-2">
            <Info size={14} className="mt-0.5 flex-shrink-0" />
            <p>Weights are intentionally capped per category and the final score is clamped to 0–100. Missing metadata is not penalized.</p>
          </div>
        </div>
      </div>

      {/* Policy / disclaimer */}
      <div className="bg-white border border-line rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={18} className="text-teal-700" />
          <h3 className="text-sm font-semibold text-slate-900">Responsible use &amp; limitations</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h4 className="font-medium text-slate-800 mb-2">What this tool does</h4>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>Flags observable patterns commonly associated with spam or low-trust reviews.</li>
              <li>Provides a transparent score breakdown and human-readable reasons.</li>
              <li>Helps prioritize reviews for manual moderation.</li>
            </ul>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h4 className="font-medium text-slate-800 mb-2">What this tool does not do</h4>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>It does <span className="font-medium text-slate-800">not</span> prove a review is fake, paid, or bot-generated.</li>
              <li>It does not verify purchases, identities, or real-world intent.</li>
              <li>It should be used as a decision-support signal, not an automated verdict.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-white border border-line rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-2">Workspace preference</h3>
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={settings.showDemoBanner !== false}
            onChange={(e) => setSettings((s) => ({ ...s, showDemoBanner: e.target.checked }))}
            className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-500"
          />
          Show demo context hints in the interface
        </label>
      </div>
    </div>
  );
}
