import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, LogOut, Menu, X, CheckCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../api/client';
import { formatDateTime } from '../../../utils/formatters';
import './Navbar.css';

export default function Navbar({ onMenuClick }) {
  const { user, unreadCount, setUnreadCount, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore silently
    }
  };

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) await loadNotifications();
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(c - 1, 0));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="masthead-bar sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 border border-[#141311]/25 bg-[#FAF9F6] text-[#141311] hover:bg-[#141311] hover:text-[#FAF9F6] transition-colors"
              aria-label="Toggle dashboard menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <Link to="/" className="masthead-brand flex items-center gap-3">
            <div className="masthead-mark">
              <span className="font-display italic font-bold text-lg leading-none">E</span>
              <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#D9381E]" />
            </div>
            <div className="leading-none">
              <span className="font-display text-xl font-bold tracking-tight text-[#141311] block">
                Eventra
              </span>
              <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.22em] text-[#78736A] block mt-0.5">
                Issue 08 · Registry
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-2">
          <Link
            to="/"
            className={`masthead-link ${isActive('/') ? 'masthead-link--active' : ''}`}
          >
            Index / Events
          </Link>
          {user && (
            <Link
              to={getDashboardPath()}
              className={`masthead-link ${
                location.pathname.startsWith(getDashboardPath()) ? 'masthead-link--active' : ''
              }`}
            >
              {user.role} Console
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              {/* Notifications Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleNotifications}
                  className="relative w-9 h-9 border border-[#141311]/25 bg-[#FAF9F6] text-[#141311] hover:border-[#141311] hover:bg-[#141311] hover:text-[#FAF9F6] flex items-center justify-center transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#D9381E] text-[#FAF9F6] font-mono text-[9px] font-bold flex items-center justify-center border border-[#141311]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="masthead-notif-panel absolute right-0 mt-2.5 w-80 sm:w-96 overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#EFECE6] border-b border-[#141311]/20">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#141311]">
                        Dispatches ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D9381E] hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#141311]/12">
                      {notifications.length === 0 ? (
                        <p className="font-mono text-xs text-[#78736A] text-center py-9">
                          No dispatches recorded.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => !n.is_read && markRead(n.id)}
                            className={`w-full text-left px-4 py-3.5 hover:bg-[#EFECE6]/70 transition-colors ${
                              !n.is_read ? 'border-l-2 border-l-[#D9381E] bg-[#D9381E]/[0.03]' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-mono text-[11px] font-bold text-[#141311] uppercase tracking-wide">
                                {n.title}
                              </p>
                              {!n.is_read && <span className="h-1.5 w-1.5 bg-[#D9381E] shrink-0 mt-1" />}
                            </div>
                            <p className="text-xs text-[#4A4741] mt-1 leading-relaxed">{n.message}</p>
                            <p className="font-mono text-[10px] text-[#78736A] mt-1.5 tabular-nums">
                              {formatDateTime(n.created_at)}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#141311]/20">
                <div className="w-9 h-9 bg-[#141311] text-[#FAF9F6] font-display italic text-base font-bold flex items-center justify-center uppercase">
                  {user.name?.charAt(0) || 'U'}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-xs font-bold text-[#141311] truncate max-w-[130px]">{user.name}</p>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#D9381E]">
                    {user.role}
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 border border-[#141311]/25 bg-[#FAF9F6] text-[#4A4741] hover:border-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] transition-colors"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link to="/auth" className="ev-btn-primary px-4 py-2.5">
              Sign In →
            </Link>
          )}

          {!onMenuClick && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 border border-[#141311]/25 bg-[#FAF9F6] text-[#141311]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && !onMenuClick && (
        <div className="md:hidden border-t border-[#141311] bg-[#FAF9F6] px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#141311] border-b border-[#141311]/12"
          >
            Index / Events
          </Link>
          {user ? (
            <>
              <Link
                to={getDashboardPath()}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#141311] border-b border-[#141311]/12"
              >
                {user.role} Console
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#8B1E2E]"
              >
                Sign Out →
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="ev-btn-primary block text-center py-2.5 mt-2"
            >
              Sign In / Register
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
