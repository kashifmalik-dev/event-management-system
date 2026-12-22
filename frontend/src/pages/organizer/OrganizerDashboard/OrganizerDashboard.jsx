import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  CalendarDays,
  Users,
  CheckCircle2,
  Send,
  Pencil,
  Ban,
  Trash2,
  UserCheck,
  BarChart3,
  Clock,
  MapPin,
  Ticket,
} from 'lucide-react';
import SidebarLayout from '../../../components/common/SidebarLayout/SidebarLayout';
import StatCard from '../../../components/common/StatCard/StatCard';
import StatusBadge from '../../../components/common/StatusBadge/StatusBadge';
import LoadingSpinner from '../../../components/common/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../../components/common/EmptyState/EmptyState';
import ConfirmDialog from '../../../components/common/ConfirmDialog/ConfirmDialog';
import EventFormModal from '../../../components/events/EventFormModal/EventFormModal';
import TicketCheckInDesk from '../../../components/events/TicketCheckInDesk/TicketCheckInDesk';
import api from '../../../api/client';
import { useToast } from '../../../context/ToastContext';
import { formatDate, formatTime, formatDateTime } from '../../../utils/formatters';
import './OrganizerDashboard.css';

export default function OrganizerDashboard() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, eventsRes, catRes] = await Promise.all([
        api.get('/dashboard/organizer'),
        api.get('/events/mine', { params: { status: statusFilter } }),
        api.get('/categories'),
      ]);
      setDashboard(dashRes.data);
      setEvents(eventsRes.data.events);
      setCategories(catRes.data.categories);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load organizer dashboard.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSubmitting(true);
    try {
      if (editingEvent) {
        const { data } = await api.put(`/events/${editingEvent.id}`, payload);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/events', payload);
        toast.success(data.message);
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublish = async (event) => {
    try {
      const { data } = await api.patch(`/events/${event.id}/publish`);
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Could not publish event.');
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.type === 'cancel') {
        const { data } = await api.patch(`/events/${confirmState.event.id}/cancel`);
        toast.success(data.message);
      } else {
        const { data } = await api.delete(`/events/${confirmState.event.id}`);
        toast.success(data.message);
      }
      setConfirmState(null);
      await loadData();
    } catch (err) {
      toast.error(err.userMessage || 'Action failed.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const stats = dashboard?.stats || {};
  const breakdown = dashboard?.eventsBreakdown || [];
  const recentRegs = dashboard?.recentRegistrations || [];

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'checkin', label: 'Check-In Desk', icon: Ticket },
    { key: 'events', label: 'My Events', icon: CalendarDays, badge: stats.total_events || 0 },
    { key: 'registrations', label: 'Recent Bookings', icon: Users },
  ];

  return (
    <SidebarLayout
      title={
        activeTab === 'overview'
          ? 'Organizer Dashboard'
          : activeTab === 'checkin'
          ? 'Check-In Desk'
          : activeTab === 'events'
          ? 'My Events'
          : 'Recent Bookings'
      }
      subtitle="Create and publish events, upgrade seat limits, and verify Ticket IDs."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <button onClick={handleOpenCreate} className="btn-accent px-4 py-2.5">
          <CalendarPlus className="h-4 w-4" />
          Create Event
        </button>
      }
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Loading organizer analytics..." />
      ) : (
        <div className="space-y-8">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Total Events"
                  value={stats.total_events || 0}
                  subtitle={`${stats.published_events || 0} published · ${stats.draft_events || 0} draft`}
                  icon={CalendarDays}
                  accent="indigo"
                />
                <StatCard
                  label="Registrations"
                  value={stats.total_registrations || 0}
                  subtitle={`Out of ${stats.total_capacity || 0} total seats`}
                  icon={Users}
                  accent="amber"
                />
                <StatCard
                  label="Capacity Fill"
                  value={`${stats.fill_rate || 0}%`}
                  subtitle="Across all events"
                  icon={BarChart3}
                  accent="slate"
                />
                <StatCard
                  label="Check-In Rate"
                  value={`${stats.check_in_rate || 0}%`}
                  subtitle={`${stats.total_checked_in || 0} checked in`}
                  icon={CheckCircle2}
                  accent="emerald"
                />
              </div>

              <div className="surface-card p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1C1B18]">
                      Registration & Check-In Progress
                    </h2>
                    <p className="text-xs text-[#8C877E] mt-0.5">
                      Live seat bookings and attendance per event
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('events')}
                    className="text-xs font-semibold text-[#B84A32] hover:text-[#9C3B26]"
                  >
                    Manage All →
                  </button>
                </div>

                {breakdown.length === 0 ? (
                  <EmptyState
                    title="No events created yet"
                    description="Create your first event to start tracking registrations and check-ins."
                    action={
                      <button onClick={handleOpenCreate} className="btn-accent px-4 py-2">
                        Create First Event
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {breakdown.map((ev) => {
                      const pct = ev.capacity > 0 ? Math.min(Math.round((ev.registered_count / ev.capacity) * 100), 100) : 0;
                      const checkPct = ev.capacity > 0 ? Math.min(Math.round((ev.checked_in_count / ev.capacity) * 100), 100) : 0;
                      return (
                        <div key={ev.id} className="p-4 rounded-xl bg-[#F9F8F6] border border-[#E6E2DC]">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <Link
                                to={`/organizer/events/${ev.id}/attendees`}
                                className="font-semibold text-sm text-[#1C1B18] hover:text-[#B84A32] transition-colors"
                              >
                                {ev.title}
                              </Link>
                              <StatusBadge status={ev.status} />
                            </div>
                            <div className="flex items-center gap-4 text-xs font-semibold tabular-nums">
                              <span className="text-[#5C5852]">
                                {ev.registered_count} / {ev.capacity} registered ({pct}%)
                              </span>
                              <span className="text-[#1F6E52]">
                                {ev.checked_in_count} checked in
                              </span>
                            </div>
                          </div>
                          <div className="organizer-progress-track">
                            <div className="organizer-progress-registered" style={{ width: `${pct}%` }} />
                            <div className="organizer-progress-checkedin" style={{ width: `${checkPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex items-center gap-5 text-xs text-[#5C5852] pt-1">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#E2A391]" /> Registered
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#1F6E52]" /> Checked In
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* CHECK-IN DESK */}
          {activeTab === 'checkin' && (
            <div className="space-y-6">
              <TicketCheckInDesk
                events={events}
                onCheckedIn={loadData}
                onSeatsUpdated={loadData}
              />
              <div className="surface-card p-5">
                <h3 className="font-display text-sm font-bold text-[#1C1B18] mb-3.5">
                  Open an Event’s Full Attendee List
                </h3>
                {events.length === 0 ? (
                  <p className="text-sm text-[#8C877E]">Create an event first to manage attendees.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/organizer/events/${ev.id}/attendees`}
                        className="p-4 rounded-xl border border-[#E6E2DC] bg-[#F9F8F6] hover:border-[#B84A32] hover:bg-[#FBF1EE]/50 transition flex flex-col gap-1"
                      >
                        <span className="text-sm font-bold text-[#1C1B18] truncate">{ev.title}</span>
                        <span className="text-xs text-[#5C5852] tabular-nums">
                          {ev.registered_count}/{ev.capacity} registered ·{' '}
                          <span className="text-[#1F6E52] font-semibold">
                            {ev.checked_in_count} checked in
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MY EVENTS CRUD */}
          {activeTab === 'events' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'published', 'draft', 'cancelled', 'completed'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`organizer-status-pill ${statusFilter === st ? 'organizer-status-pill--active' : ''}`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {events.length === 0 ? (
                <EmptyState
                  title="No events match this filter"
                  description="Create a new event or switch status filter to see your events."
                />
              ) : (
                <div className="space-y-4">
                  {events.map((ev) => (
                    <div key={ev.id} className="organizer-event-card">
                      <div className="md:w-52 h-40 md:h-auto bg-[#1C1B18] relative shrink-0">
                        <img
                          src={ev.image_url || '/images/event-technology.jpg'}
                          alt={ev.title}
                          onError={(e) => {
                            e.currentTarget.src = '/images/event-technology.jpg';
                          }}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#1C1B18]/75 backdrop-blur-sm text-white text-[11px] font-medium">
                          {ev.category_name}
                        </span>
                      </div>

                      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <StatusBadge status={ev.status} />
                            <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                              <span className="text-[#5C5852]">{ev.registered_count}/{ev.capacity} registered</span>
                              <span className="text-[#1F6E52]">{ev.checked_in_count} checked in</span>
                            </div>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#1C1B18]">{ev.title}</h3>
                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5C5852] font-medium">
                            <span className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-[#B84A32]" />
                              {formatDate(ev.event_date)} · {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-[#B84A32]" />
                              {ev.location}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F2EFEA]">
                          <Link
                            to={`/organizer/events/${ev.id}/attendees`}
                            className="btn-primary px-3 py-1.5 text-xs rounded-lg"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Attendees & Check-In
                          </Link>
                          <button
                            onClick={() => handleOpenEdit(ev)}
                            className="btn-secondary px-3 py-1.5 text-xs rounded-lg"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {ev.status === 'draft' && (
                            <button
                              onClick={() => handlePublish(ev)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F6E52] hover:bg-[#195942] text-white text-xs font-semibold transition"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Publish
                            </button>
                          )}
                          {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                            <button
                              onClick={() => setConfirmState({ type: 'cancel', event: ev })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FBF4E6] hover:bg-[#F5E8CE] text-[#8F5A12] border border-[#EDD9B3] text-xs font-semibold transition"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Cancel Event
                            </button>
                          )}
                          <button
                            onClick={() => setConfirmState({ type: 'delete', event: ev })}
                            className="btn-danger-outline px-3 py-1.5 text-xs rounded-lg ml-auto"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RECENT REGISTRATIONS */}
          {activeTab === 'registrations' && (
            <div className="surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E6E2DC]">
                <h2 className="font-display text-base font-bold text-[#1C1B18]">
                  Latest Attendee Activity
                </h2>
              </div>
              {recentRegs.length === 0 ? (
                <p className="text-sm text-[#8C877E] text-center py-12">No registrations yet.</p>
              ) : (
                <div className="divide-y divide-[#F2EFEA]">
                  {recentRegs.map((r) => (
                    <div
                      key={r.registration_id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FBFBF9] transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C1B18]">
                          {r.attendee_name}{' '}
                          <span className="font-normal text-[#5C5852]">registered for</span>{' '}
                          <Link
                            to={`/organizer/events/${r.event_id}/attendees`}
                            className="text-[#B84A32] hover:underline"
                          >
                            {r.event_title}
                          </Link>
                        </p>
                        <p className="text-xs text-[#8C877E] mt-0.5 tabular-nums">
                          {r.attendee_email} · {formatDateTime(r.registration_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status} />
                        {r.checked_in && <StatusBadge status="checked_in" />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <EventFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        categories={categories}
        initialEvent={editingEvent}
        onSubmit={handleSaveEvent}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={handleConfirmAction}
        title={confirmState?.type === 'cancel' ? 'Cancel Event?' : 'Delete Event?'}
        message={
          confirmState?.type === 'cancel'
            ? `Cancelling "${confirmState?.event?.title}" will notify all confirmed attendees and close registrations.`
            : `Permanently delete "${confirmState?.event?.title}"? Events with existing registration history must be cancelled instead.`
        }
        confirmText={confirmState?.type === 'cancel' ? 'Yes, Cancel Event' : 'Yes, Delete'}
        loading={confirmBusy}
      />
    </SidebarLayout>
  );
}
