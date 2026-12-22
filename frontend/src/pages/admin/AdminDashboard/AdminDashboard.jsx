import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCheck,
  Users,
  CalendarDays,
  Activity,
  ShieldCheck,
  Ban,
  CheckCircle2,
  XCircle,
  Search,
  Send,
} from 'lucide-react';
import SidebarLayout from '../../../components/common/SidebarLayout/SidebarLayout';
import StatCard from '../../../components/common/StatCard/StatCard';
import StatusBadge from '../../../components/common/StatusBadge/StatusBadge';
import LoadingSpinner from '../../../components/common/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../../components/common/EmptyState/EmptyState';
import ConfirmDialog from '../../../components/common/ConfirmDialog/ConfirmDialog';
import api from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatDateTime } from '../../../utils/formatters';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [eventSearch, setEventSearch] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState('all');

  const [confirmState, setConfirmState] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, eventsRes, actRes] = await Promise.all([
        api.get('/dashboard/admin'),
        api.get('/admin/users', {
          params: {
            role: userRoleFilter,
            search: userSearch.trim() || undefined,
          },
        }),
        api.get('/admin/events', {
          params: {
            status: eventStatusFilter,
            search: eventSearch.trim() || undefined,
          },
        }),
        api.get('/admin/activity'),
      ]);
      setDashboard(dashRes.data);
      setUsers(usersRes.data.users);
      setEvents(eventsRes.data.events);
      setActivities(actRes.data.activities);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [userRoleFilter, userSearch, eventStatusFilter, eventSearch, toast]);

  useEffect(() => {
    const t = setTimeout(loadData, 180);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleApproveOrganizer = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u.id}/approve`);
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to approve organizer.');
    }
  };

  const handleRejectOrganizer = async () => {
    if (!confirmState) return;
    setBusy(true);
    try {
      const { data } = await api.patch(`/admin/users/${confirmState.target.id}/reject`);
      toast.success(data.message);
      setConfirmState(null);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to reject organizer.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u.id}/status`, { is_active: !u.is_active });
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to update user status.');
    }
  };

  const handleEventModeration = async (ev, action) => {
    try {
      const { data } = await api.patch(`/events/${ev.id}/${action}`);
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Event moderation failed.');
    }
  };

  const pendingOrgs = dashboard?.pendingOrganizers || [];
  const stats = dashboard?.stats || { users: {}, events: {}, registrations: {} };
  const categoryDist = dashboard?.categoryDistribution || [];
  const maxCatCount = Math.max(...categoryDist.map((c) => c.event_count), 1);

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'approvals',
      label: 'Approvals',
      icon: UserCheck,
      badge: pendingOrgs.length,
    },
    { key: 'users', label: 'User Directory', icon: Users },
    { key: 'events', label: 'Event Monitor', icon: CalendarDays },
    { key: 'activity', label: 'Audit Timeline', icon: Activity },
  ];

  const titles = {
    overview: 'Command Ledger',
    approvals: 'Organizer Approvals',
    users: 'User Directory',
    events: 'Platform Event Monitor',
    activity: 'System Audit Log',
  };

  return (
    <SidebarLayout
      title={titles[activeTab]}
      subtitle="Approve organizer credentials, govern accounts, and oversee live platform operations."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Loading command ledger..." />
      ) : (
        <div className="space-y-8">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Total Users"
                  value={stats.users.total_users || 0}
                  subtitle={`${stats.users.attendee_count || 0} ATTENDEES · ${stats.users.active_organizers || 0} ORG`}
                  icon={Users}
                  accent="indigo"
                />
                <StatCard
                  label="Pending Review"
                  value={pendingOrgs.length}
                  subtitle="ORGANIZER REQUESTS"
                  icon={ShieldCheck}
                  accent="amber"
                />
                <StatCard
                  label="Programmes"
                  value={stats.events.total_events || 0}
                  subtitle={`${stats.events.published_events || 0} LIVE · ${stats.events.cancelled_events || 0} VOID`}
                  icon={CalendarDays}
                  accent="slate"
                />
                <StatCard
                  label="Total Passes"
                  value={stats.registrations.total_registrations || 0}
                  subtitle={`${stats.registrations.total_checked_in || 0} CHECKED IN`}
                  icon={CheckCircle2}
                  accent="emerald"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Category Distribution Chart */}
                <div className="admin-ledger-panel p-6">
                  <div className="pb-3 mb-4 border-b border-[#141311]/15">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#D9381E]">
                      Distribution
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#141311] mt-0.5">
                      Programmes by Category
                    </h2>
                  </div>
                  <div className="space-y-3.5">
                    {categoryDist.map((cat) => (
                      <div key={cat.id} className="admin-chart-row">
                        <div className="flex items-center justify-between font-mono text-[11px] font-semibold mb-1.5">
                          <span className="text-[#141311] uppercase tracking-wider">{cat.name}</span>
                          <span className="text-[#4A4741] tabular-nums font-bold">
                            {String(cat.event_count).padStart(2, '0')}
                          </span>
                        </div>
                        <div className="admin-chart-track">
                          <div
                            className="admin-chart-bar"
                            style={{ width: `${Math.round((cat.event_count / maxCatCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pending Organizer Queue */}
                <div className="admin-ledger-panel p-6">
                  <div className="flex items-end justify-between pb-3 mb-4 border-b border-[#141311]/15">
                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#D9381E]">
                        Action Queue
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#141311] mt-0.5">
                        Organizer Applications
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveTab('approvals')}
                      className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141311] hover:text-[#D9381E]"
                    >
                      All →
                    </button>
                  </div>
                  {pendingOrgs.length === 0 ? (
                    <p className="font-mono text-xs text-[#78736A] py-10 text-center uppercase tracking-wider">
                      Queue clear — no pending requests.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingOrgs.slice(0, 4).map((org) => (
                        <div
                          key={org.id}
                          className="flex items-center justify-between gap-3 p-3.5 border border-[#141311]/25 bg-[#EFECE6]/70"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#141311] truncate">{org.name}</p>
                            <p className="font-mono text-[10px] text-[#4A4741] truncate">{org.email}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleApproveOrganizer(org)}
                              className="px-3 py-1.5 bg-[#174E3C] text-[#FAF9F6] hover:bg-[#141311] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setConfirmState({ type: 'reject', target: org })}
                              className="px-2.5 py-1.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* APPROVALS */}
          {activeTab === 'approvals' && (
            pendingOrgs.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="All applications reviewed"
                description="New organizer sign-ups will queue here for credential approval."
              />
            ) : (
              <div className="space-y-4">
                {pendingOrgs.map((org) => (
                  <div
                    key={org.id}
                    className="admin-ledger-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-display text-xl font-bold text-[#141311]">{org.name}</h3>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="font-mono text-xs text-[#4A4741] mt-1">{org.email}</p>
                      <p className="font-mono text-[10px] text-[#78736A] mt-1 tabular-nums">
                        FILED · {formatDateTime(org.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleApproveOrganizer(org)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#174E3C] text-[#FAF9F6] hover:bg-[#141311] font-mono text-[11px] font-bold uppercase tracking-wider transition-colors"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => setConfirmState({ type: 'reject', target: org })}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[11px] font-bold uppercase tracking-wider transition-colors"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* USERS DIRECTORY */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="bg-[#FAF9F6] border border-[#141311] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#141311]/15">
                <div className="sm:col-span-2 relative flex items-center">
                  <Search className="h-3.5 w-3.5 text-[#D9381E] absolute left-3.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search directory by name or email..."
                    className="w-full pl-10 pr-3 py-3 bg-transparent text-sm focus:outline-none focus:bg-white"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-4 py-3 bg-transparent font-mono text-xs font-semibold uppercase tracking-wider focus:outline-none focus:bg-white"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admins</option>
                  <option value="organizer">Organizers</option>
                  <option value="attendee">Attendees</option>
                </select>
              </div>

              <div className="admin-ledger-panel">
                <div className="admin-ledger-scroll">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#EFECE6] border-b border-[#141311] font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A4741]">
                        <th className="py-3.5 px-5">User</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">State</th>
                        <th className="py-3.5 px-4">Records</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141311]/10 text-sm">
                      {users.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#EFECE6]/70 transition-colors">
                            <td className="py-3.5 px-5">
                              <p className="font-bold text-[#141311]">{u.name}</p>
                              <p className="font-mono text-[10px] text-[#78736A]">{u.email}</p>
                            </td>
                            <td className="py-3.5 px-4"><StatusBadge status={u.role} /></td>
                            <td className="py-3.5 px-4"><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-[#4A4741] tabular-nums">
                              {u.role === 'organizer'
                                ? `${u.events_created} events`
                                : `${u.active_registrations} passes`}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {!isSelf && (
                                <button
                                  onClick={() => handleToggleUserActive(u)}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                                    u.is_active
                                      ? 'border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6]'
                                      : 'bg-[#174E3C] border-[#174E3C] text-[#FAF9F6] hover:bg-[#141311]'
                                  }`}
                                >
                                  {u.is_active ? (
                                    <><Ban className="h-3 w-3" /> Block</>
                                  ) : (
                                    <><CheckCircle2 className="h-3 w-3" /> Activate</>
                                  )}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ALL EVENTS MONITOR */}
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="bg-[#FAF9F6] border border-[#141311] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#141311]/15">
                <div className="sm:col-span-2 relative flex items-center">
                  <Search className="h-3.5 w-3.5 text-[#D9381E] absolute left-3.5" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Filter events by title, venue, or curator..."
                    className="w-full pl-10 pr-3 py-3 bg-transparent text-sm focus:outline-none focus:bg-white"
                  />
                </div>
                <select
                  value={eventStatusFilter}
                  onChange={(e) => setEventStatusFilter(e.target.value)}
                  className="px-4 py-3 bg-transparent font-mono text-xs font-semibold uppercase tracking-wider focus:outline-none focus:bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="admin-ledger-panel">
                <div className="admin-ledger-scroll">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#EFECE6] border-b border-[#141311] font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A4741]">
                        <th className="py-3.5 px-5">Programme</th>
                        <th className="py-3.5 px-4">Curator</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Seats / In</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141311]/10 text-sm">
                      {events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[#EFECE6]/70 transition-colors">
                          <td className="py-3.5 px-5">
                            <Link to={`/events/${ev.id}`} className="font-bold text-[#141311] hover:text-[#D9381E]">
                              {ev.title}
                            </Link>
                            <p className="font-mono text-[10px] text-[#78736A]">{ev.category_name} · {ev.location}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#4A4741] font-medium">{ev.organizer_name}</td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-[#4A4741] whitespace-nowrap tabular-nums">
                            {formatDate(ev.event_date)}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] font-bold tabular-nums">
                            <span className="text-[#141311]">{ev.registered_count}/{ev.capacity}</span>
                            <span className="block text-[10px] text-[#174E3C]">{ev.checked_in_count} IN</span>
                          </td>
                          <td className="py-3.5 px-4"><StatusBadge status={ev.status} /></td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                to={`/organizer/events/${ev.id}/attendees`}
                                className="ev-btn-ghost px-2.5 py-1.5 text-[10px]"
                              >
                                Gate
                              </Link>
                              {ev.status === 'draft' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'publish')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#174E3C] text-[#FAF9F6] hover:bg-[#141311] font-mono text-[10px] font-bold uppercase tracking-wider"
                                >
                                  <Send className="h-3 w-3" /> Publish
                                </button>
                              )}
                              {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'cancel')}
                                  className="px-2.5 py-1.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* AUDIT TIMELINE */}
          {activeTab === 'activity' && (
            <div className="admin-ledger-panel p-6 sm:p-8">
              <div className="pb-3 mb-6 border-b border-[#141311]/15">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#D9381E]">
                  Chronological Log
                </p>
                <h2 className="font-display text-xl font-bold text-[#141311] mt-0.5">
                  Platform Activity Feed
                </h2>
              </div>
              {activities.length === 0 ? (
                <p className="font-mono text-xs text-[#78736A] text-center py-10">No activity recorded yet.</p>
              ) : (
                <div className="admin-timeline-rail space-y-5">
                  {activities.map((item, idx) => (
                    <div
                      key={`${item.type}-${item.ref_id}-${idx}`}
                      className="admin-timeline-node flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#141311]/10"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#141311]">{item.description}</p>
                        <p className="font-mono text-[10px] text-[#78736A] mt-0.5 tabular-nums">
                          {formatDateTime(item.occurred_at)}
                        </p>
                      </div>
                      <StatusBadge status={item.meta} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleRejectOrganizer}
        title="Reject Organizer Request?"
        message={`Reject the application from ${confirmState?.target?.name} (${confirmState?.target?.email})?`}
        confirmText="Reject Application"
        loading={busy}
      />
    </SidebarLayout>
  );
}
