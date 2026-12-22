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
      <div className="px-5 py-5 border-b border-[#D7E0D8]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#145A4A]">
          {user?.role} Portal
        </p>
        <p className="text-sm font-bold text-[#132A24] mt-1 truncate">{user?.name}</p>
        <p className="text-xs text-[#6D827B] truncate mt-0.5">{user?.email}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeKey === item.key;

          if (item.to) {
            return (
              <Link
                key={item.key}
                to={item.to}
                onClick={onItemClick}
                className="sidebar-nav-item"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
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
              className={`sidebar-nav-item ${active ? 'sidebar-nav-item--active' : ''}`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    active ? 'bg-[#145A4A] text-white' : 'bg-[#E9EFEA] text-[#4A635C]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#D7E0D8]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#9B2C3B] hover:bg-[#FAEEF0] transition-colors"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F5]">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="sidebar-rail hidden lg:block w-64 shrink-0">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">{renderNav()}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#132A24]/45 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
            <aside className="sidebar-drawer relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D7E0D8]">
                <span className="font-display font-bold text-[#132A24]">Menu</span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-lg text-[#4A635C] hover:bg-[#E9EFEA]"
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
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#132A24] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-[#4A635C] mt-1">{subtitle}</p>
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
