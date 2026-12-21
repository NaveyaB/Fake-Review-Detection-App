import { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  ScanSearch,
  Upload,
  ShieldCheck,
  FileBarChart2,
  Settings as SettingsIcon,
  Bell,
  Search,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import ReviewAnalyzer from './pages/ReviewAnalyzer.jsx';
import BulkAnalysis from './pages/BulkAnalysis.jsx';
import ReviewMonitoring from './pages/ReviewMonitoring.jsx';
import DetectionReports from './pages/DetectionReports.jsx';
import SettingsPage from './pages/Settings.jsx';
import { sampleReviews } from './data/sampleReviews.js';
import { analyzeReview, analyzeReviews } from './engine/analyzeReview.js';
import { loadReviews, saveReviews, resetAll, loadSettings, saveSettings } from './utils/storage.js';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Review Analyzer', icon: ScanSearch },
  { id: 'bulk', label: 'Bulk Analysis', icon: Upload },
  { id: 'monitoring', label: 'Review Monitoring', icon: ShieldCheck },
  { id: 'reports', label: 'Detection Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function buildInitialData() {
  const stored = loadReviews();
  if (stored && stored.length > 0) return stored;
  // Pre-analyze sample reviews so the app has realistic demo data
  const analyzed = analyzeReviews(sampleReviews);
  saveReviews(analyzed);
  return analyzed;
}

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [reviews, setReviews] = useState(() => buildInitialData());
  const [settings, setSettings] = useState(() => ({ showDemoBanner: true, ...loadSettings() }));
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    saveReviews(reviews);
  }, [reviews]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const notify = (msg, type = 'success') => {
    setNotice({ msg, type });
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setNotice(null), 2800);
  };

  const handleAnalyzeOne = (input) => {
    const result = analyzeReview(input, reviews);
    setReviews((prev) => [result, ...prev]);
    notify('Review analyzed and saved.');
    return result;
  };

  const handleAnalyzeBulk = (rows) => {
    // Analyze against the uploaded batch plus existing workspace reviews so duplicates/reviewer patterns can be detected.
    const combined = [...rows, ...reviews];
    const analyzed = rows.map((r) => analyzeReview(r, combined));
    setReviews((prev) => [...analyzed, ...prev]);
    notify(`${analyzed.length} review${analyzed.length === 1 ? '' : 's'} analyzed.`);
    return analyzed;
  };

  const handleDeleteReview = (id) => {
    setReviews((prev) => prev.filter((r) => r.review_id !== id));
    notify('Review removed.');
  };

  const handleResetDemo = () => {
    resetAll();
    const analyzed = analyzeReviews(sampleReviews);
    setReviews(analyzed);
    setSettings({ showDemoBanner: true });
    setPage('dashboard');
    notify('Demo data reset.');
  };

  const handleClearAll = () => {
    setReviews([]);
    saveReviews([]);
    notify('All reviews cleared.');
  };

  const handleLoadSamples = () => {
    const analyzed = analyzeReviews(sampleReviews);
    setReviews((prev) => {
      const existingIds = new Set(prev.map((r) => r.review_id));
      const fresh = analyzed.filter((r) => !existingIds.has(r.review_id));
      if (fresh.length === 0) {
        notify('Sample reviews are already loaded.', 'info');
        return prev;
      }
      notify(`${fresh.length} sample reviews added.`);
      return [...fresh, ...prev];
    });
  };

  const stats = useMemo(() => {
    const total = reviews.length;
    const genuine = reviews.filter((r) => r.classificationKey === 'genuine').length;
    const needsReview = reviews.filter((r) => r.classificationKey === 'review').length;
    const highRisk = reviews.filter((r) => r.classificationKey === 'high').length;
    const suspicious = needsReview + highRisk;
    const suspiciousPct = total ? Math.round((suspicious / total) * 100) : 0;
    const avgScore = total ? Math.round(reviews.reduce((a, r) => a + (r.score || 0), 0) / total) : 0;
    return { total, genuine, needsReview, highRisk, suspicious, suspiciousPct, avgScore };
  }, [reviews]);

  const pageProps = {
    reviews,
    stats,
    onAnalyze: handleAnalyzeOne,
    onAnalyzeBulk: handleAnalyzeBulk,
    onDelete: handleDeleteReview,
    onNavigate: setPage,
    onResetDemo: handleResetDemo,
    onClearAll: handleClearAll,
    onLoadSamples: handleLoadSamples,
    settings,
    setSettings,
    notify,
    searchQuery,
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <Dashboard {...pageProps} />;
      case 'analyzer': return <ReviewAnalyzer {...pageProps} />;
      case 'bulk': return <BulkAnalysis {...pageProps} />;
      case 'monitoring': return <ReviewMonitoring {...pageProps} />;
      case 'reports': return <DetectionReports {...pageProps} />;
      case 'settings': return <SettingsPage {...pageProps} />;
      default: return <Dashboard {...pageProps} />;
    }
  };

  const currentNav = NAV.find((n) => n.id === page);

  return (
    <div className="min-h-screen bg-surface text-ink flex">
      {/* Mobile overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileNavOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-navy-950 text-slate-200 flex flex-col border-r border-navy-800 transform transition-transform duration-200 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-6 py-6 flex items-center justify-between border-b border-navy-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Shield size={22} />
            </div>
            <div>
              <div className="text-white font-semibold tracking-tight leading-tight">ReviewGuard AI</div>
              <div className="text-[11px] text-slate-400 tracking-wide uppercase">Review trust signals</div>
            </div>
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">Workspace</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setPage(item.id); setMobileNavOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-teal-600/15 text-teal-300 border border-teal-500/20'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white border border-transparent'
                }`}
              >
                <Icon size={18} className={active ? 'text-teal-400' : 'text-slate-400'} />
                <span>{item.label}</span>
                {item.id === 'monitoring' && stats.highRisk > 0 && (
                  <span className="ml-auto text-[10px] font-semibold bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded-full">
                    {stats.highRisk}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-navy-800">
          <div className="rounded-xl bg-navy-900 border border-navy-700 p-4">
            <div className="text-xs text-slate-400 mb-1">Detection mode</div>
            <div className="text-sm text-slate-200 font-medium">Rule-based risk scoring</div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              Flags suspicious patterns. Results are risk indicators, not proof of fraud.
            </p>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
                <Menu size={22} />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                  <span>ReviewGuard AI</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-slate-700">{currentNav?.label}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight truncate">
                  {currentNav?.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-line rounded-lg px-3 py-2 w-64 lg:w-80">
                <Search size={16} className="text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim()) setPage('monitoring');
                  }}
                  placeholder="Search reviews, products, reviewers..."
                  className="bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 w-full"
                />
              </div>
              <button
                onClick={() => setPage('monitoring')}
                className="relative p-2.5 rounded-lg border border-line bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                aria-label="Notifications"
                title="View flagged reviews"
              >
                <Bell size={18} />
                {stats.highRisk > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                    {stats.highRisk}
                  </span>
                )}
              </button>
              <div className="hidden sm:flex items-center gap-3 pl-2 ml-1 border-l border-line">
                <div className="w-9 h-9 rounded-full bg-teal-700 text-white flex items-center justify-center text-sm font-semibold">
                  A
                </div>
                <div className="hidden lg:block">
                  <div className="text-sm font-medium text-slate-800 leading-tight">Analyst</div>
                  <div className="text-[11px] text-slate-500">Trust &amp; Safety</div>
                </div>
              </div>
            </div>
          </div>
          {/* mobile search */}
          <div className="md:hidden mt-3 flex items-center gap-2 bg-slate-50 border border-line rounded-lg px-3 py-2">
            <Search size={16} className="text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) setPage('monitoring');
              }}
              placeholder="Search reviews..."
              className="bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 w-full"
            />
          </div>
        </header>

        {/* Notice */}
        {notice && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div className={`rounded-lg px-4 py-3 text-sm border ${notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : notice.type === 'info' ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
              {notice.msg}
            </div>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="fade-slide-in" key={page}>
            {renderPage()}
          </div>
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-line text-xs text-slate-500 flex flex-col sm:flex-row gap-2 justify-between">
          <span>ReviewGuard AI — pattern-based risk indicators, not proof of fraud.</span>
          <span>Data stored locally in your browser.</span>
        </footer>
      </div>
    </div>
  );
}
