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
      <div className="px-4 py-5 border-b border-slate-100">
        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
          {user?.role} Portal
        </p>
        <p className="text-sm font-bold text-slate-900 mt-1 truncate">{user?.name}</p>
        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeKey === item.key;

          if (item.to) {
            return (
              <Link
                key={item.key}
                to={item.to}
                onClick={onItemClick}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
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
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#0B1120] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    active ? 'bg-amber-500 text-slate-950' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 bg-white">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">{renderNav()}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
            <aside className="sidebar-drawer relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="font-display font-bold text-slate-900">Menu</span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderNav(() => setSidebarOpen(false))}</div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-slate-900">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
            </div>
            {headerAction}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
