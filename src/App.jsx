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
  LogOut,
  ChevronDown,
} from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import ReviewAnalyzer from './pages/ReviewAnalyzer.jsx';
import BulkAnalysis from './pages/BulkAnalysis.jsx';
import ReviewMonitoring from './pages/ReviewMonitoring.jsx';
import DetectionReports from './pages/DetectionReports.jsx';
import SettingsPage from './pages/Settings.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import { sampleReviews } from './data/sampleReviews.js';
import { analyzeReview, analyzeReviews } from './engine/analyzeReview.js';
import { loadReviews, saveReviews, resetAll, loadSettings, saveSettings } from './utils/storage.js';
import { getSession, logout as logoutSession } from './utils/auth.js';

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
  const analyzed = analyzeReviews(sampleReviews);
  saveReviews(analyzed);
  return analyzed;
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

export default function App() {
  const [user, setUser] = useState(() => getSession());
  const [authView, setAuthView] = useState('login');
  const [page, setPage] = useState('dashboard');
  const [reviews, setReviews] = useState(() => buildInitialData());
  const [settings, setSettings] = useState(() => ({ showDemoBanner: true, ...loadSettings() }));
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => { saveReviews(reviews); }, [reviews]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => {
    if (!notice) return undefined;
    const t = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(t);
  }, [notice]);

  const notify = (msg, type = 'success') => setNotice({ msg, type });

  const handleLogin = (sessionUser) => {
    setUser(sessionUser);
    setPage('dashboard');
    setAuthView('login');
    notify(`Welcome back, ${sessionUser.name.split(' ')[0]}.`);
  };

  const handleSignup = () => {
    setAuthView('login');
    notify('Account created successfully. Please sign in.', 'success');
  };

  const handleLogout = () => {
    logoutSession();
    setUser(null);
    setProfileOpen(false);
    setMobileNavOpen(false);
    setPage('dashboard');
    setSearchQuery('');
  };

  const handleAnalyzeOne = (input) => {
    const result = analyzeReview(input, reviews);
    setReviews((prev) => [result, ...prev]);
    notify('Review analyzed and saved.');
    return result;
  };

  const handleAnalyzeBulk = (rows) => {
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
      if (fresh.length === 0) { notify('Sample reviews are already loaded.', 'info'); return prev; }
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

  // Protected route: require login
  if (!user) {
    return (
      <div>
        {notice && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(560px,calc(100vw-2rem))]">
            <div className={`rounded-lg px-4 py-3 text-sm border shadow-lg ${notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
              {notice.msg}
            </div>
          </div>
        )}
        {authView === 'signup'
          ? <SignupPage onSignup={handleSignup} onGoLogin={() => setAuthView('login')} />
          : <LoginPage onLogin={handleLogin} onGoSignup={() => setAuthView('signup')} />}
      </div>
    );
  }

  const pageProps = {
    reviews, stats,
    onAnalyze: handleAnalyzeOne,
    onAnalyzeBulk: handleAnalyzeBulk,
    onDelete: handleDeleteReview,
    onNavigate: setPage,
    onResetDemo: handleResetDemo,
    onClearAll: handleClearAll,
    onLoadSamples: handleLoadSamples,
    settings, setSettings, notify, searchQuery,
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
      {mobileNavOpen && <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileNavOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-[280px] bg-[#0b1220] text-slate-200 flex flex-col border-r border-white/5 transform transition-transform duration-200 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-6 py-6 flex items-center justify-between border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/20 to-cyan-500/10 border border-teal-400/20 flex items-center justify-center text-teal-400 shadow-inner">
              <Shield size={22} />
            </div>
            <div>
              <div className="text-white font-semibold tracking-tight leading-tight">ReviewGuard AI</div>
              <div className="text-[11px] text-slate-400 tracking-wide uppercase">Trust & Safety</div>
            </div>
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">Workspace</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setPage(item.id); setMobileNavOpen(false); setProfileOpen(false); }}
                className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${active ? 'bg-teal-500/12 text-teal-200 border border-teal-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]' : 'text-slate-300 hover:bg-white/[0.04] hover:text-white border border-transparent'}`}
              >
                <Icon size={18} className={active ? 'text-teal-400' : 'text-slate-400 group-hover:text-slate-300'} />
                <span>{item.label}</span>
                {item.id === 'monitoring' && stats.highRisk > 0 && (
                  <span className="ml-auto text-[10px] font-semibold bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded-full border border-rose-400/10">{stats.highRisk}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.06] space-y-3">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4">
            <div className="text-xs text-slate-400 mb-1">Detection mode</div>
            <div className="text-sm text-slate-200 font-medium flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Rule-based risk scoring
            </div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">Risk indicators only — not proof of fraud.</p>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center text-sm font-semibold flex-shrink-0">
                {getInitials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-100 truncate">{user.name}</div>
                <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
              </div>
            </div>
            <button onClick={handleLogout} className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-white/[0.06] border border-white/[0.06] transition-colors">
              <LogOut size={15} />
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-line px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100" onClick={() => setMobileNavOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                  <span>ReviewGuard AI</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-slate-700">{currentNav?.label}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight truncate">{currentNav?.label}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 w-64 lg:w-80 focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-500/10 transition-all">
                <Search size={16} className="text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); if (e.target.value.trim()) setPage('monitoring'); }}
                  placeholder="Search reviews, products, reviewers..."
                  className="bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 w-full"
                />
              </div>
              <button onClick={() => setPage('monitoring')} className="relative p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-colors" aria-label="Notifications" title="View flagged reviews">
                <Bell size={18} />
                {stats.highRisk > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center shadow-sm">{stats.highRisk}</span>}
              </button>

              <div className="relative">
                <button onClick={() => setProfileOpen((v) => !v)} className="flex items-center gap-2 pl-2 ml-1 border-l border-slate-200 hover:opacity-90">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-600 to-cyan-700 text-white flex items-center justify-center text-sm font-semibold shadow-sm">
                    {getInitials(user.name)}
                  </div>
                  <div className="hidden lg:block text-left">
                    <div className="text-sm font-medium text-slate-800 leading-tight max-w-[140px] truncate">{user.name}</div>
                    <div className="text-[11px] text-slate-500">Signed in</div>
                  </div>
                  <ChevronDown size={14} className="hidden lg:block text-slate-400" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-lg shadow-slate-200/50 p-2 z-20">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <div className="text-sm font-medium text-slate-900 truncate">{user.name}</div>
                      <div className="text-xs text-slate-500 truncate">{user.email}</div>
                    </div>
                    <button onClick={() => { setPage('settings'); setProfileOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">
                      <SettingsIcon size={15} className="text-slate-400" /> Settings
                    </button>
                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg">
                      <LogOut size={15} /> Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="md:hidden mt-3 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
            <Search size={16} className="text-slate-400 flex-shrink-0" />
            <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); if (e.target.value.trim()) setPage('monitoring'); }} placeholder="Search reviews..." className="bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 w-full" />
          </div>
        </header>

        {notice && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div className={`rounded-xl px-4 py-3 text-sm border shadow-sm ${notice.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : notice.type === 'info' ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
              {notice.msg}
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6" onClick={() => { if (profileOpen) setProfileOpen(false); }}>
          <div className="fade-slide-in" key={page}>{renderPage()}</div>
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-line text-xs text-slate-500 flex flex-col sm:flex-row gap-2 justify-between bg-white/50">
          <span>ReviewGuard AI - pattern-based risk indicators, not proof of fraud.</span>
          <span>Signed in as <span className="font-medium text-slate-700">{user.name}</span></span>
        </footer>
      </div>
    </div>
  );
}





