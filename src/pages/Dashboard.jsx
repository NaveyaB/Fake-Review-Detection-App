import { AlertTriangle, ShieldAlert, ShieldCheck, BarChart3, ArrowRight, Clock } from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import RiskBadge from '../components/RiskBadge.jsx';
import { RiskDistributionChart, ScoreHistogram, CategoryBarChart } from '../components/RiskChart.jsx';
import { formatDate, truncate, scoreTone } from '../utils/format.js';

export default function Dashboard({ reviews, stats, onNavigate }) {
  const recentSuspicious = [...reviews]
    .filter((r) => r.score >= 30)
    .sort((a, b) => new Date(b.analyzed_at) - new Date(a.analyzed_at))
    .slice(0, 6);

  const recentAll = [...reviews]
    .sort((a, b) => new Date(b.analyzed_at) - new Date(a.analyzed_at))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Intro banner */}
      <div className="bg-white border border-line rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Review risk overview</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Scores are based on observable patterns (duplicates, promotional language, repetition, reviewer anomalies, rating/text mismatch).
            They are <span className="font-medium text-slate-800">risk indicators</span>, not proof that a review is fake or paid.
          </p>
        </div>
        <button
          onClick={() => onNavigate('analyzer')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium rounded-lg transition-colors self-start"
        >
          Analyze a review
          <ArrowRight size={16} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total reviews analyzed"
          value={stats.total}
          subtitle="All records in this workspace"
          icon={BarChart3}
          tone="slate"
        />
        <StatCard
          title="Likely genuine"
          value={stats.genuine}
          subtitle={`${stats.total ? Math.round((stats.genuine / stats.total) * 100) : 0}% of analyzed reviews`}
          icon={ShieldCheck}
          tone="emerald"
        />
        <StatCard
          title="Needs review"
          value={stats.needsReview}
          subtitle="Medium-risk signals detected"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          title="High risk"
          value={stats.highRisk}
          subtitle={`${stats.suspiciousPct}% flagged as suspicious overall`}
          icon={ShieldAlert}
          tone="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-line p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Risk distribution</h3>
            <p className="text-xs text-slate-500 mt-1">How reviews are classified by score.</p>
          </div>
          <RiskDistributionChart reviews={reviews} />
        </div>
        <div className="bg-white rounded-xl border border-line p-5 xl:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Risk score distribution</h3>
              <p className="text-xs text-slate-500 mt-1">Number of reviews by score range (0–100).</p>
            </div>
            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
              Avg score: <span className="font-semibold text-slate-700">{stats.avgScore}</span>
            </div>
          </div>
          <ScoreHistogram reviews={reviews} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Category chart */}
        <div className="bg-white rounded-xl border border-line p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Flagged signal categories</h3>
            <p className="text-xs text-slate-500 mt-1">How many reviews triggered each detection category.</p>
          </div>
          <CategoryBarChart reviews={reviews} />
        </div>

        {/* Recent suspicious */}
        <div className="bg-white rounded-xl border border-line p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent suspicious reviews</h3>
              <p className="text-xs text-slate-500 mt-1">Reviews scoring 30+ that may need attention.</p>
            </div>
            <button onClick={() => onNavigate('monitoring')} className="text-sm text-teal-700 hover:text-teal-800 font-medium">
              View all
            </button>
          </div>
          {recentSuspicious.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No suspicious reviews yet. Analyze a review to see results here.
            </div>
          ) : (
            <div className="space-y-3">
              {recentSuspicious.map((r) => {
                const tone = scoreTone(r.score);
                return (
                  <button
                    key={r.review_id}
                    onClick={() => onNavigate('reports')}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-slate-800 truncate">{r.product_name || 'Unspecified product'}</span>
                          <RiskBadge score={r.score} classification={r.classification} size="sm" />
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{truncate(r.review_text, 120)}</p>
                      </div>
                      <div className={`text-sm font-semibold ${tone.text} flex-shrink-0`}>{r.score}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-xl border border-line p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Recent analysis activity</h3>
            <p className="text-xs text-slate-500 mt-1">Latest reviews processed by the detection engine.</p>
          </div>
          <span className="text-xs text-slate-500">{reviews.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                <th className="py-2.5 pr-4 font-medium">Review</th>
                <th className="py-2.5 pr-4 font-medium">Product</th>
                <th className="py-2.5 pr-4 font-medium">Rating</th>
                <th className="py-2.5 pr-4 font-medium">Score</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Analyzed</th>
              </tr>
            </thead>
            <tbody>
              {recentAll.map((r) => (
                <tr key={r.review_id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4 text-slate-700 max-w-[280px]">
                    <div className="truncate">{truncate(r.review_text, 70)}</div>
                  </td>
                  <td className="py-3 pr-4 text-slate-600 whitespace-nowrap">{truncate(r.product_name, 28)}</td>
                  <td className="py-3 pr-4 text-slate-600">{r.rating ? `${r.rating}/5` : '—'}</td>
                  <td className="py-3 pr-4">
                    <span className={`font-semibold ${scoreTone(r.score).text}`}>{r.score}</span>
                  </td>
                  <td className="py-3 pr-4"><RiskBadge score={r.score} classification={r.classification} size="sm" /></td>
                  <td className="py-3 text-slate-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5"><Clock size={13} />{formatDate(r.analyzed_at)}</span>
                  </td>
                </tr>
              ))}
              {recentAll.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-slate-500">No reviews analyzed yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

