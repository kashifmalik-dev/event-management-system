import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, Calendar, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './AuthPage.css';

export default function AuthPage({ defaultMode = 'login' }) {
  const [mode, setMode] = useState(defaultMode);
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

  const getSafeRedirect = useCallback(
    (role) => {
      const fromPath = location.state?.from?.pathname;
      if (fromPath && fromPath.startsWith('/events/')) {
        return fromPath;
      }
      return getDashboardPath(role);
    },
    [location.state, getDashboardPath]
  );

  useEffect(() => {
    if (user) {
      navigate(getSafeRedirect(user.role), { replace: true });
    }
  }, [user, navigate, getSafeRedirect]);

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
        navigate(getSafeRedirect(data.user.role), { replace: true });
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
      className="auth-page-bg flex items-center justify-center p-4 sm:p-6 relative overflow-hidden"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E241E]/30 via-[#0E241E]/40 to-[#0E241E]/62 pointer-events-none" />

      {/* Centered Login / Register Glass Box ONLY */}
      <div className="auth-glass-card relative z-10 w-full max-w-[420px] p-7 sm:p-8 text-white">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6 group">
          <div className="h-9 w-9 rounded-xl bg-[#145A4A] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight text-white">
            Eventra
          </span>
        </Link>

        {/* One-Click Login / Register Toggle */}
        <div className="auth-toggle mb-6">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`auth-toggle-btn ${mode === 'login' ? 'auth-toggle-btn--active' : ''}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`auth-toggle-btn ${mode === 'register' ? 'auth-toggle-btn--active' : ''}`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-[#9B2C3B]/25 border border-rose-300/35 px-3.5 py-2.5 text-xs text-rose-100 leading-relaxed">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-200" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-[#145A4A]/30 border border-emerald-300/35 px-3.5 py-2.5 text-xs text-emerald-100 leading-relaxed">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-200" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-white/85 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your full name"
                className="auth-input"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-white/85 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="name@example.com"
              className="auth-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-white/85 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 6 : 1}
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                className="auth-input pr-11"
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
              <label className="block text-xs font-medium text-white/85 mb-1.5">Account Type</label>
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
                          ? 'bg-white text-[#132A24] border-white'
                          : 'bg-white/5 border-white/20 text-white/75 hover:bg-white/12'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
              {form.role === 'organizer' && (
                <p className="text-[11px] text-white/75 mt-1.5">
                  Organizer accounts require admin approval before first sign-in.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="auth-submit mt-2 flex items-center justify-center gap-2"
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

        <p className="mt-6 text-center text-xs text-white/70">
          {mode === 'login' ? (
            <>
              New to Eventra?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-white underline underline-offset-4 hover:text-[#8ECBB9] transition"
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
                className="font-semibold text-white underline underline-offset-4 hover:text-[#8ECBB9] transition"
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
