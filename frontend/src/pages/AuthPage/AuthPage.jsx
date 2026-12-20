import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, Calendar, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './AuthPage.css';

export default function AuthPage({ defaultMode = 'login' }) {
  const [mode, setMode] = useState(defaultMode); // 'login' | 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'attendee',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const { user, login, register, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (user) {
      const target = location.state?.from?.pathname || getDashboardPath(user.role);
      navigate(target, { replace: true });
    }
  }, [user, navigate, location.state, getDashboardPath]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const data = await login(form.email, form.password);
        const target = location.state?.from?.pathname || getDashboardPath(data.user.role);
        navigate(target, { replace: true });
      } else {
        const data = await register({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
        });
        if (data.pendingApproval) {
          setNotice(data.message);
          setMode('login');
          setForm((prev) => ({ ...prev, password: '' }));
        } else {
          navigate(getDashboardPath(data.user.role), { replace: true });
        }
      }
    } catch (err) {
      setError(err.userMessage || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="auth-page-bg min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-cover bg-center bg-no-repeat relative overflow-hidden"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      {/* Subtle cinematic vignette to keep the twilight lights luminous while ensuring crisp text contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/45 to-slate-950/65 pointer-events-none" />

      {/* ONLY the centered Login / Register Glass Box */}
      <div className="relative z-10 w-full max-w-[420px] auth-glass-card rounded-3xl p-7 sm:p-8 text-white">
        {/* Compact Brand Mark */}
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6 group">
          <div className="h-9 w-9 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-2xl font-extrabold font-display tracking-tight text-white">
            Eventra
          </span>
        </Link>

        {/* One-Click Login / Register Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/10 border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              mode === 'login'
                ? 'bg-white text-slate-950 shadow-lg'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              mode === 'register'
                ? 'bg-white text-slate-950 shadow-lg'
                : 'text-white/75 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {/* Inline Feedback */}
        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 px-3.5 py-2.5 text-xs text-rose-100 leading-relaxed">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-2.5 text-xs text-emerald-100 leading-relaxed">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
            <span>{notice}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-white/80 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your full name"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/40 text-sm focus:outline-none focus:bg-white/15 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/25 transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-white/80 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="name@example.com"
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/40 text-sm focus:outline-none focus:bg-white/15 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/25 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-white/80 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 6 : 1}
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                className="w-full pl-4 pr-11 py-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/40 text-sm focus:outline-none focus:bg-white/15 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/25 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/55 hover:text-white transition"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-white/80 mb-1.5">Account Type</label>
              <div className="grid grid-cols-2 gap-2.5">
                {['attendee', 'organizer'].map((role) => {
                  const selected = form.role === role;
                  return (
                    <button
                      type="button"
                      key={role}
                      onClick={() => setForm((prev) => ({ ...prev, role }))}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize border transition ${
                        selected
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-white/5 border-white/15 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
              {form.role === 'organizer' && (
                <p className="text-[11px] text-amber-200/90 mt-1.5">
                  Organizer accounts require admin approval before first sign-in.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-950/40 transition-all disabled:opacity-60"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* Subtle one-click switch line */}
        <p className="mt-6 text-center text-xs text-white/70">
          {mode === 'login' ? (
            <>
              New to Eventra?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition"
              >
                Login
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
