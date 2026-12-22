import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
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
      className="auth-page-bg flex items-center justify-center p-4 sm:p-6 relative overflow-hidden"
      style={{ backgroundImage: "url('/images/auth-bg.jpg')" }}
    >
      {/* Subtle twilight scrim so the venue photography glows while the card reads razor-sharp */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#141311]/35 via-[#141311]/45 to-[#141311]/70 pointer-events-none" />

      {/* ONLY the centered Login / Register Glass Box */}
      <div className="auth-glass-card relative z-10 w-full max-w-[420px] p-7 sm:p-9 text-[#FAF9F6]">
        <span className="auth-crop auth-crop--tl" aria-hidden="true" />
        <span className="auth-crop auth-crop--tr" aria-hidden="true" />
        <span className="auth-crop auth-crop--bl" aria-hidden="true" />
        <span className="auth-crop auth-crop--br" aria-hidden="true" />

        {/* Wordmark */}
        <Link to="/" className="flex flex-col items-center mb-7 group">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.26em] text-[#D9381E] mb-1">
            Issue 08 // Box Office
          </span>
          <span className="font-display italic text-4xl font-bold tracking-tight text-[#FAF9F6] group-hover:text-[#D9381E] transition-colors">
            Eventra
          </span>
        </Link>

        {/* One-Click Login / Register Toggle */}
        <div className="auth-toggle-track mb-6">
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

        {/* Inline Feedback */}
        {error && (
          <div className="mb-4 flex items-start gap-2.5 border-l-2 border-[#D9381E] bg-[#D9381E]/20 px-3.5 py-2.5 text-xs text-[#FAF9F6] leading-relaxed">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D9381E]" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-4 flex items-start gap-2.5 border-l-2 border-emerald-400 bg-emerald-500/20 px-3.5 py-2.5 text-xs text-emerald-100 leading-relaxed">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-300" />
            <span>{notice}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F6]/75 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your full name"
                className="auth-field-input"
              />
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F6]/75 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="name@example.com"
              className="auth-field-input"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F6]/75 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 6 : 1}
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                className="auth-field-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#FAF9F6]/50 hover:text-[#D9381E] transition"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F6]/75 mb-1.5">
                Account Role
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {['attendee', 'organizer'].map((role) => {
                  const selected = form.role === role;
                  return (
                    <button
                      type="button"
                      key={role}
                      onClick={() => setForm((prev) => ({ ...prev, role }))}
                      className={`py-2.5 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.1em] border transition ${
                        selected
                          ? 'bg-[#FAF9F6] border-[#FAF9F6] text-[#141311]'
                          : 'bg-transparent border-[#FAF9F6]/25 text-[#FAF9F6]/70 hover:border-[#FAF9F6]'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
              {form.role === 'organizer' && (
                <p className="font-mono text-[10px] text-[#D9381E] mt-2 tracking-wide">
                  * Admin approval required before first login.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="auth-submit-btn mt-3 flex items-center justify-center gap-2 disabled:opacity-55"
          >
            {submitting
              ? mode === 'login'
                ? 'Authenticating...'
                : 'Creating Account...'
              : mode === 'login'
              ? 'Enter Platform'
              : 'Create Account'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* One-Click Switch Link */}
        <p className="mt-6 pt-5 border-t border-[#FAF9F6]/15 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[#FAF9F6]/65">
          {mode === 'login' ? (
            <>
              No account yet?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-bold text-[#D9381E] hover:text-[#FAF9F6] underline underline-offset-4 transition"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-bold text-[#D9381E] hover:text-[#FAF9F6] underline underline-offset-4 transition"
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
