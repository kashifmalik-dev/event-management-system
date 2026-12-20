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
      label: 'Organizer Approvals',
      icon: UserCheck,
      badge: pendingOrgs.length,
    },
    { key: 'users', label: 'Manage Users', icon: Users },
    { key: 'events', label: 'All Events', icon: CalendarDays },
    { key: 'activity', label: 'Activity Log', icon: Activity },
  ];

  const titles = {
    overview: 'Admin Control Center',
    approvals: 'Organizer Approvals',
    users: 'Manage Users',
    events: 'Monitor All Events',
    activity: 'Platform Activity',
  };

  return (
    <SidebarLayout
      title={titles[activeTab]}
      subtitle="Approve organizers, manage accounts, and monitor platform-wide events and activity."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Loading platform telemetry..." />
      ) : (
        <div className="space-y-8">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Total Users"
                  value={stats.users.total_users || 0}
                  subtitle={`${stats.users.attendee_count || 0} attendees · ${stats.users.active_organizers || 0} organizers`}
                  icon={Users}
                  accent="indigo"
                />
                <StatCard
                  label="Pending Approvals"
                  value={pendingOrgs.length}
                  subtitle="Organizer accounts awaiting review"
                  icon={ShieldCheck}
                  accent="amber"
                />
                <StatCard
                  label="Total Events"
                  value={stats.events.total_events || 0}
                  subtitle={`${stats.events.published_events || 0} published · ${stats.events.cancelled_events || 0} cancelled`}
                  icon={CalendarDays}
                  accent="slate"
                />
                <StatCard
                  label="Registrations"
                  value={stats.registrations.total_registrations || 0}
                  subtitle={`${stats.registrations.total_checked_in || 0} checked in`}
                  icon={CheckCircle2}
                  accent="emerald"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Category Distribution Chart */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm">
                  <h2 className="text-base font-bold font-display text-slate-900 mb-4">
                    Events by Category
                  </h2>
                  <div className="space-y-3">
                    {categoryDist.map((cat) => (
                      <div key={cat.id}>
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="text-slate-700">{cat.name}</span>
                          <span className="text-slate-500">{cat.event_count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="admin-chart-bar h-full rounded-full bg-[#0B1120] transition-all duration-500"
                            style={{ width: `${Math.round((cat.event_count / maxCatCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Approvals Preview */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold font-display text-slate-900">
                      Pending Organizer Requests
                    </h2>
                    <button
                      onClick={() => setActiveTab('approvals')}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      View All →
                    </button>
                  </div>
                  {pendingOrgs.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      All organizer applications are up to date.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingOrgs.slice(0, 4).map((org) => (
                        <div
                          key={org.id}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{org.name}</p>
                            <p className="text-xs text-slate-500 truncate">{org.email}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleApproveOrganizer(org)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setConfirmState({ type: 'reject', target: org })}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-semibold transition"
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

          {/* APPROVALS QUEUE */}
          {activeTab === 'approvals' && (
            pendingOrgs.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No pending organizer approvals"
                description="New organizer sign-ups will appear here for your review before they can access the platform."
              />
            ) : (
              <div className="space-y-4">
                {pendingOrgs.map((org) => (
                  <div
                    key={org.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{org.name}</h3>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">{org.email}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Requested on {formatDateTime(org.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleApproveOrganizer(org)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => setConfirmState({ type: 'reject', target: org })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold transition"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* MANAGE USERS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admins</option>
                  <option value="organizer">Organizers</option>
                  <option value="attendee">Attendees</option>
                </select>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="admin-table-wrapper overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">User</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Activity</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {users.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusBadge status={u.role} />
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-500">
                              {u.role === 'organizer'
                                ? `${u.events_created} events created`
                                : `${u.active_registrations} bookings`}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {!isSelf && (
                                <button
                                  onClick={() => handleToggleUserActive(u)}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                    u.is_active
                                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  }`}
                                >
                                  {u.is_active ? (
                                    <>
                                      <Ban className="h-3.5 w-3.5" /> Block
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="h-3.5 w-3.5" /> Activate
                                    </>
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
              <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Search events by title, venue, or organizer..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <select
                  value={eventStatusFilter}
                  onChange={(e) => setEventStatusFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="admin-table-wrapper overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Event</th>
                        <th className="py-3.5 px-4">Organizer</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Attendance</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5">
                            <Link to={`/events/${ev.id}`} className="font-semibold text-slate-900 hover:text-indigo-700">
                              {ev.title}
                            </Link>
                            <p className="text-xs text-slate-500">{ev.category_name} · {ev.location}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">{ev.organizer_name}</td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">{formatDate(ev.event_date)}</td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                            {ev.registered_count}/{ev.capacity}
                            <span className="block text-[11px] text-emerald-700 font-medium">
                              {ev.checked_in_count} checked in
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={ev.status} />
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                to={`/organizer/events/${ev.id}/attendees`}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                              >
                                Attendees
                              </Link>
                              {ev.status === 'draft' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'publish')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                >
                                  <Send className="h-3 w-3" /> Publish
                                </button>
                              )}
                              {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'cancel')}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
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

          {/* PLATFORM ACTIVITY */}
          {activeTab === 'activity' && (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-100">
                <h2 className="text-base font-bold font-display text-slate-900">Recent Platform Activity</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {activities.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-12">No activity logged yet.</p>
                ) : (
                  activities.map((item, idx) => (
                    <div key={`${item.type}-${item.ref_id}-${idx}`} className="px-6 py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 font-medium">{item.description}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(item.occurred_at)}</p>
                      </div>
                      <StatusBadge status={item.meta} />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleRejectOrganizer}
        title="Reject Organizer Request?"
        message={`Reject the organizer application from ${confirmState?.target?.name} (${confirmState?.target?.email})?`}
        confirmText="Reject Request"
        loading={busy}
      />
    </SidebarLayout>
  );
}
