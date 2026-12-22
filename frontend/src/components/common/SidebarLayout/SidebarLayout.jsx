import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import Navbar from '../Navbar/Navbar';
import { useAuth } from '../../../context/AuthContext';
import './SidebarLayout.css';

export default function SidebarLayout({ title, subtitle, navItems, activeKey, onSelect, headerAction, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const renderNav = (onItemClick) => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6 border-b border-[#141311] bg-[#EFECE6]">
        <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#D9381E]">
          {user?.role} · Portal
        </p>
        <p className="font-display text-lg font-bold text-[#141311] mt-1.5 truncate">{user?.name}</p>
        <p className="font-mono text-[10px] text-[#4A4741] truncate mt-0.5">{user?.email}</p>
      </div>

      <nav className="flex-1 py-2">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = activeKey === item.key;
          const indexNum = String(idx + 1).padStart(2, '0');

          if (item.to) {
            return (
              <Link
                key={item.key}
                to={item.to}
                onClick={onItemClick}
                className="rail-nav-btn"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[10px] text-[#78736A] tabular-nums">{indexNum}</span>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-xs font-semibold uppercase tracking-wider truncate">{item.label}</span>
                </span>
              </Link>
            );
          }

          return (
            <button
              key={item.key}
              onClick={() => {
                onSelect(item.key);
                onItemClick?.();
              }}
              className={`rail-nav-btn ${active ? 'rail-nav-btn--active' : ''}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-[#D9381E]' : 'text-[#78736A]'
                  }`}
                >
                  {indexNum}
                </span>
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="text-xs font-semibold uppercase tracking-wider truncate">
                  {item.label}
                </span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`font-mono px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-[#D9381E] text-[#FAF9F6]'
                      : 'bg-[#141311] text-[#FAF9F6]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#141311]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="rail-sidebar hidden lg:block w-64 shrink-0">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">{renderNav()}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#141311]/70" onClick={() => setSidebarOpen(false)} />
            <aside className="rail-drawer relative w-72 max-w-[85vw] bg-[#FAF9F6] h-full flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#141311] bg-[#141311] text-[#FAF9F6]">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
                  Navigation
                </span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 text-[#FAF9F6]/70 hover:text-[#D9381E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderNav(() => setSidebarOpen(false))}</div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b-2 border-[#141311]">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D9381E] mb-1.5">
                {user?.role} // Workspace
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141311] leading-none">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-[#4A4741] mt-2">{subtitle}</p>
              )}
            </div>
            {headerAction}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
