import { useState } from 'react';
import { Shield, Mail, Lock, Eye, EyeOff, User, ArrowRight } from 'lucide-react';
import { signUp } from '../utils/auth.js';

export default function SignupPage({ onSignup, onGoLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Full name is required.');
    if (!email.trim()) return setError('Email is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Password is required.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    setTimeout(() => {
      const res = signUp({ name, email, password });
      setLoading(false);
      if (!res.ok) return setError(res.error);
      onSignup();
    }, 250);
  };

  return (
    <div className="min-h-screen bg-[#0b1220] flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative">
        <div className="hidden lg:block text-white px-4">
          <div className="inline-flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-400/20 flex items-center justify-center text-teal-400">
              <Shield size={26} />
            </div>
            <div>
              <div className="text-2xl font-semibold tracking-tight">ReviewGuard AI</div>
              <div className="text-sm text-slate-400">Fake review detection platform</div>
            </div>
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight mb-4">
            Create your <span className="text-teal-400">analyst workspace</span>.
          </h1>
          <p className="text-slate-300 text-lg leading-relaxed max-w-lg mb-8">
            Sign up to analyze reviews, detect suspicious patterns, and generate risk reports in one dashboard.
          </p>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            {['Review Analyzer', 'Bulk Uploads', 'Risk Reports', 'CSV/Excel Export'].map((t) => (
              <div key={t} className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-slate-200">{t}</div>
            ))}
          </div>
          <p className="mt-10 text-xs text-slate-500">Demo account storage is local to this browser (not production auth).</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 border border-slate-200/60 p-8 sm:p-10">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-teal-600/10 border border-teal-600/20 flex items-center justify-center text-teal-700">
              <Shield size={22} />
            </div>
            <span className="text-xl font-semibold text-slate-900">ReviewGuard AI</span>
          </div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Create account</h2>
          <p className="text-slate-500 mt-1 mb-6">Get started with your demo ReviewGuard workspace.</p>

          {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" className="w-full rounded-lg border border-slate-200 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">At least 6 characters.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type={showPassword ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm your password" className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors shadow-sm">
              {loading ? 'Creating account...' : 'Create account'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 text-center">
            Already have an account?{' '}
            <button onClick={onGoLogin} className="text-teal-700 font-medium hover:text-teal-800">Sign in</button>
          </p>
        </div>
      </div>
    </div>
  );
}
