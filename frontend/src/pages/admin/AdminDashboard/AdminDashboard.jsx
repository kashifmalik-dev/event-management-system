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
    overview: 'Admin Console',
    approvals: 'Organizer Approvals',
    users: 'Manage Users',
    events: 'All Events',
    activity: 'Platform Activity',
  };

  return (
    <SidebarLayout
      title={titles[activeTab]}
      subtitle="Approve organizer accounts, manage users, and monitor platform-wide events."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Loading admin console..." />
      ) : (
        <div className="space-y-8">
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
                  subtitle="Awaiting review"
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
                <div className="surface-card p-6">
                  <h2 className="font-display text-base font-bold text-[#132A24] mb-4">
                    Events by Category
                  </h2>
                  <div className="space-y-3.5">
                    {categoryDist.map((cat) => (
                      <div key={cat.id}>
                        <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                          <span className="text-[#132A24]">{cat.name}</span>
                          <span className="text-[#6D827B] tabular-nums">{cat.event_count}</span>
                        </div>
                        <div className="admin-chart-track">
                          <div
                            className="admin-chart-fill"
                            style={{ width: `${Math.round((cat.event_count / maxCatCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="surface-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-bold text-[#132A24]">
                      Pending Organizer Requests
                    </h2>
                    <button
                      onClick={() => setActiveTab('approvals')}
                      className="text-xs font-semibold text-[#145A4A] hover:text-[#0E4639]"
                    >
                      View All →
                    </button>
                  </div>
                  {pendingOrgs.length === 0 ? (
                    <p className="text-sm text-[#6D827B] py-10 text-center">
                      All organizer applications have been reviewed.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingOrgs.slice(0, 4).map((org) => (
                        <div
                          key={org.id}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FBF4E6]/70 border border-[#EDD9B3]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#132A24] truncate">{org.name}</p>
                            <p className="text-xs text-[#4A635C] truncate">{org.email}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleApproveOrganizer(org)}
                              className="px-3 py-1.5 rounded-lg bg-[#145A4A] hover:bg-[#0E4639] text-white text-xs font-semibold transition"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setConfirmState({ type: 'reject', target: org })}
                              className="btn-danger-outline px-2.5 py-1.5 text-xs rounded-lg"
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

          {activeTab === 'approvals' && (
            pendingOrgs.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No pending organizer approvals"
                description="New organizer sign-ups will appear here for review before they can sign in."
              />
            ) : (
              <div className="space-y-4">
                {pendingOrgs.map((org) => (
                  <div
                    key={org.id}
                    className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-display text-base font-bold text-[#132A24]">{org.name}</h3>
                        <StatusBadge status="pending" />
                      </div>
                      <p className="text-sm text-[#4A635C] mt-0.5">{org.email}</p>
                      <p className="text-xs text-[#6D827B] mt-1">
                        Requested on {formatDateTime(org.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleApproveOrganizer(org)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#145A4A] hover:bg-[#0E4639] text-white text-sm font-semibold transition"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => setConfirmState({ type: 'reject', target: org })}
                        className="btn-danger-outline px-4 py-2 text-sm rounded-lg"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="admin-filter-bar flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#6D827B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="field-input w-full pl-10 pr-3 py-2.5"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="field-input px-3.5 py-2.5"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admins</option>
                  <option value="organizer">Organizers</option>
                  <option value="attendee">Attendees</option>
                </select>
              </div>

              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F7F5] border-b border-[#D7E0D8] text-xs font-semibold text-[#4A635C]">
                        <th className="py-3.5 px-5">User</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Activity</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E9EFEA] text-sm">
                      {users.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#F9FBF9] transition-colors">
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-[#132A24]">{u.name}</p>
                              <p className="text-xs text-[#6D827B]">{u.email}</p>
                            </td>
                            <td className="py-3.5 px-4"><StatusBadge status={u.role} /></td>
                            <td className="py-3.5 px-4"><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                            <td className="py-3.5 px-4 text-xs text-[#4A635C] tabular-nums">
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
                                      ? 'btn-danger-outline'
                                      : 'bg-[#145A4A] hover:bg-[#0E4639] text-white'
                                  }`}
                                >
                                  {u.is_active ? (
                                    <><Ban className="h-3.5 w-3.5" /> Block</>
                                  ) : (
                                    <><CheckCircle2 className="h-3.5 w-3.5" /> Activate</>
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

          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="admin-filter-bar flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#6D827B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Search events by title, venue, or organizer..."
                    className="field-input w-full pl-10 pr-3 py-2.5"
                  />
                </div>
                <select
                  value={eventStatusFilter}
                  onChange={(e) => setEventStatusFilter(e.target.value)}
                  className="field-input px-3.5 py-2.5"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="admin-table-card">
                <div className="admin-table-scroll">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F7F5] border-b border-[#D7E0D8] text-xs font-semibold text-[#4A635C]">
                        <th className="py-3.5 px-5">Event</th>
                        <th className="py-3.5 px-4">Organizer</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Attendance</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E9EFEA] text-sm">
                      {events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[#F9FBF9] transition-colors">
                          <td className="py-3.5 px-5">
                            <Link to={`/events/${ev.id}`} className="font-semibold text-[#132A24] hover:text-[#145A4A]">
                              {ev.title}
                            </Link>
                            <p className="text-xs text-[#6D827B]">{ev.category_name} · {ev.location}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#4A635C]">{ev.organizer_name}</td>
                          <td className="py-3.5 px-4 text-xs text-[#4A635C] whitespace-nowrap">{formatDate(ev.event_date)}</td>
                          <td className="py-3.5 px-4 text-xs font-semibold tabular-nums">
                            <span className="text-[#132A24]">{ev.registered_count}/{ev.capacity}</span>
                            <span className="block text-[11px] text-[#145A4A] font-medium">
                              {ev.checked_in_count} checked in
                            </span>
                          </td>
                          <td className="py-3.5 px-4"><StatusBadge status={ev.status} /></td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                to={`/organizer/events/${ev.id}/attendees`}
                                className="btn-secondary px-2.5 py-1.5 text-xs rounded-lg"
                              >
                                Attendees
                              </Link>
                              {ev.status === 'draft' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'publish')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#145A4A] hover:bg-[#0E4639] text-white text-xs font-semibold"
                                >
                                  <Send className="h-3 w-3" /> Publish
                                </button>
                              )}
                              {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                                <button
                                  onClick={() => handleEventModeration(ev, 'cancel')}
                                  className="btn-danger-outline px-2.5 py-1.5 text-xs rounded-lg"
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

          {activeTab === 'activity' && (
            <div className="surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[#D7E0D8]">
                <h2 className="font-display text-base font-bold text-[#132A24]">Recent Platform Activity</h2>
              </div>
              <div className="divide-y divide-[#E9EFEA]">
                {activities.length === 0 ? (
                  <p className="text-sm text-[#6D827B] text-center py-12">No activity logged yet.</p>
                ) : (
                  activities.map((item, idx) => (
                    <div key={`${item.type}-${item.ref_id}-${idx}`} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F9FBF9]">
                      <div className="min-w-0">
                        <p className="text-sm text-[#132A24] font-medium">{item.description}</p>
                        <p className="text-xs text-[#6D827B] mt-0.5">{formatDateTime(item.occurred_at)}</p>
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
