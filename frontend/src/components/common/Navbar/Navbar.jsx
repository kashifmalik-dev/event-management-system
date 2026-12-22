import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, Calendar, LogOut, Menu, X, CheckCheck } from 'lucide-react';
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
    <header className="navbar sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-lg text-[#4A635C] hover:bg-[#E9EFEA] hover:text-[#132A24] transition-colors"
              aria-label="Toggle dashboard menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="navbar-brand flex items-center gap-2.5">
            <div className="navbar-brand-mark">
              <Calendar className="h-4 w-4" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-[#132A24]">
              Eventra
            </span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/"
            className={`navbar-link ${isActive('/') ? 'navbar-link--active' : ''}`}
          >
            Browse Events
          </Link>
          {user && (
            <Link
              to={getDashboardPath()}
              className={`navbar-link ${
                location.pathname.startsWith(getDashboardPath()) ? 'navbar-link--active' : ''
              }`}
            >
              Dashboard
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  onClick={toggleNotifications}
                  className="relative h-9 w-9 rounded-lg flex items-center justify-center text-[#4A635C] hover:text-[#132A24] hover:bg-[#E9EFEA] transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#145A4A] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F5F7F5]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="navbar-notif-dropdown absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#D7E0D8]">
                      <span className="text-sm font-bold text-[#132A24]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs font-semibold text-[#145A4A] hover:text-[#0E4639] flex items-center gap-1"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#E9EFEA]">
                      {notifications.length === 0 ? (
                        <p className="text-sm text-[#6D827B] text-center py-9">
                          You’re all caught up.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => !n.is_read && markRead(n.id)}
                            className={`w-full text-left px-4 py-3.5 hover:bg-[#F5F7F5] transition-colors ${
                              !n.is_read ? 'bg-[#E7F3EF]/60' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#132A24]">{n.title}</p>
                              {!n.is_read && (
                                <span className="h-2 w-2 rounded-full bg-[#145A4A] shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-xs text-[#4A635C] mt-1 leading-relaxed">{n.message}</p>
                            <p className="text-[11px] text-[#6D827B] mt-1">{formatDateTime(n.created_at)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#D7E0D8]">
                <div className="h-9 w-9 rounded-full bg-[#132A24] text-white text-xs font-bold flex items-center justify-center uppercase">
                  {user.name?.charAt(0) || 'U'}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#132A24] truncate max-w-[130px]">{user.name}</p>
                  <p className="text-[11px] font-medium text-[#145A4A] capitalize">{user.role}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg text-[#4A635C] hover:text-[#9B2C3B] hover:bg-[#FAEEF0] transition-colors"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary px-4 py-2">
              Sign In
            </Link>
          )}

          {!onMenuClick && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg text-[#4A635C] hover:bg-[#E9EFEA]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && !onMenuClick && (
        <div className="md:hidden border-t border-[#D7E0D8] bg-white px-4 py-3 space-y-1">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#132A24] hover:bg-[#E9EFEA]"
          >
            Browse Events
          </Link>
          {user ? (
            <>
              <Link
                to={getDashboardPath()}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#132A24] hover:bg-[#E9EFEA]"
              >
                Dashboard ({user.role})
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#9B2C3B] hover:bg-[#FAEEF0]"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="btn-primary w-full py-2.5 mt-1"
            >
              Sign In / Register
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
