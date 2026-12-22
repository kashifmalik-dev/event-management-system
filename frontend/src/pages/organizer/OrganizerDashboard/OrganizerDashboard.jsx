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
    { key: 'overview', label: 'Production Stats', icon: LayoutDashboard },
    { key: 'checkin', label: 'Check-In Desk', icon: Ticket },
    { key: 'events', label: 'My Programmes', icon: CalendarDays, badge: stats.total_events || 0 },
    { key: 'registrations', label: 'Booking Feed', icon: Users },
  ];

  return (
    <SidebarLayout
      title={
        activeTab === 'overview'
          ? 'Production Console'
          : activeTab === 'checkin'
          ? 'Gate Check-In Desk'
          : activeTab === 'events'
          ? 'Manage Programmes'
          : 'Recent Bookings'
      }
      subtitle="Orchestrate schedules, monitor capacity telemetry, and admit attendees by Ticket ID."
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      headerAction={
        <button
          onClick={handleOpenCreate}
          className="ev-btn-accent px-4 py-2.5 inline-flex items-center justify-center gap-2"
        >
          <CalendarPlus className="h-4 w-4" />
          New Event
        </button>
      }
    >
      {loading && !dashboard ? (
        <LoadingSpinner label="Syncing studio metrics..." />
      ) : (
        <div className="space-y-8">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Programmes"
                  value={stats.total_events || 0}
                  subtitle={`${stats.published_events || 0} LIVE · ${stats.draft_events || 0} DRAFT`}
                  icon={CalendarDays}
                  accent="indigo"
                />
                <StatCard
                  label="Registrations"
                  value={stats.total_registrations || 0}
                  subtitle={`OF ${stats.total_capacity || 0} SEATS`}
                  icon={Users}
                  accent="amber"
                />
                <StatCard
                  label="Fill Rate"
                  value={`${stats.fill_rate || 0}%`}
                  subtitle="PORTFOLIO CAPACITY"
                  icon={BarChart3}
                  accent="slate"
                />
                <StatCard
                  label="Check-In Rate"
                  value={`${stats.check_in_rate || 0}%`}
                  subtitle={`${stats.total_checked_in || 0} ADMITTED`}
                  icon={CheckCircle2}
                  accent="emerald"
                />
              </div>

              {/* Dual-Track Hatched Telemetry Board */}
              <div className="bg-[#FAF9F6] border border-[#141311] border-t-4 border-t-[#141311] shadow-[4px_4px_0_rgba(20,19,17,0.14)] p-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 mb-5 border-b border-[#141311]/15">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D9381E]">
                      Live Telemetry
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#141311] mt-0.5">
                      Capacity & Gate Attendance
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveTab('events')}
                    className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#141311] hover:text-[#D9381E] transition"
                  >
                    Manage All →
                  </button>
                </div>

                {breakdown.length === 0 ? (
                  <EmptyState
                    title="No programmes created yet"
                    description="Launch your first event sheet to track live seat fills and gate check-ins."
                    action={
                      <button onClick={handleOpenCreate} className="ev-btn-primary px-5 py-2.5">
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
                        <div key={ev.id} className="p-4 border border-[#141311]/18 bg-[#EFECE6]/55">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <Link
                                to={`/organizer/events/${ev.id}/attendees`}
                                className="font-display text-base font-bold text-[#141311] hover:text-[#D9381E] transition"
                              >
                                {ev.title}
                              </Link>
                              <StatusBadge status={ev.status} />
                            </div>
                            <div className="flex items-center gap-4 font-mono text-[11px] font-bold tabular-nums">
                              <span className="text-[#D9381E]">
                                {ev.registered_count}/{ev.capacity} BOOKED ({pct}%)
                              </span>
                              <span className="text-[#174E3C]">
                                {ev.checked_in_count} IN
                              </span>
                            </div>
                          </div>
                          <div className="telemetry-track">
                            <div className="telemetry-fill-registered" style={{ width: `${pct}%` }} />
                            <div className="telemetry-fill-checkedin" style={{ width: `${checkPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex flex-wrap items-center gap-6 font-mono text-[10px] font-bold uppercase tracking-wider text-[#4A4741] pt-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-3 w-5 border border-[#141311] inline-block"
                          style={{
                            background: 'repeating-linear-gradient(-45deg, #D9381E, #D9381E 3px, #B52A13 3px, #B52A13 6px)',
                          }}
                        />
                        Registered
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-5 bg-[#174E3C] border border-[#141311] inline-block" />
                        Checked In
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TICKET ID CHECK-IN DESK */}
          {activeTab === 'checkin' && (
            <div className="space-y-6">
              <TicketCheckInDesk
                events={events}
                onCheckedIn={loadData}
                onSeatsUpdated={loadData}
              />
              <div className="bg-[#FAF9F6] border border-[#141311] p-5">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#4A4741] mb-4">
                  Direct Access // Event Attendee Ledgers
                </h3>
                {events.length === 0 ? (
                  <p className="font-mono text-xs text-[#78736A]">Create an event first to manage attendees.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/organizer/events/${ev.id}/attendees`}
                        className="p-4 border border-[#141311]/25 bg-[#EFECE6]/50 hover:border-[#141311] hover:bg-[#141311] hover:text-[#FAF9F6] transition-colors flex flex-col gap-1 group"
                      >
                        <span className="font-display text-base font-bold truncate">{ev.title}</span>
                        <span className="font-mono text-[10px] opacity-75 tabular-nums">
                          {ev.registered_count}/{ev.capacity} BOOKED · {ev.checked_in_count} IN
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
                    className={`prod-filter-tab ${statusFilter === st ? 'prod-filter-tab--active' : ''}`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {events.length === 0 ? (
                <EmptyState
                  title="No programmes match this status"
                  description="Create a new event sheet or select another release status tab."
                />
              ) : (
                <div className="space-y-5">
                  {events.map((ev) => (
                    <div key={ev.id} className="prod-event-strip flex flex-col md:flex-row overflow-hidden">
                      <div className="md:w-52 h-40 md:h-auto bg-[#141311] relative shrink-0 border-b md:border-b-0 md:border-r border-[#141311]">
                        <img
                          src={ev.image_url || '/images/event-technology.jpg'}
                          alt={ev.title}
                          onError={(e) => {
                            e.currentTarget.src = '/images/event-technology.jpg';
                          }}
                          className="w-full h-full object-cover opacity-90"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#FAF9F6] text-[#141311] border border-[#141311] font-mono text-[9px] font-bold uppercase tracking-wider">
                          {ev.category_name}
                        </span>
                      </div>

                      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <StatusBadge status={ev.status} />
                            <div className="flex items-center gap-4 font-mono text-[11px] font-bold tabular-nums">
                              <span className="text-[#141311]">{ev.registered_count}/{ev.capacity} SEATS</span>
                              <span className="text-[#174E3C]">{ev.checked_in_count} IN</span>
                            </div>
                          </div>
                          <h3 className="font-display text-xl font-bold text-[#141311]">{ev.title}</h3>
                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[#4A4741]">
                            <span className="flex items-center gap-1.5 tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-[#D9381E]" />
                              {formatDate(ev.event_date)} · {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-[#D9381E]" />
                              {ev.location}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#141311]/12">
                          <Link
                            to={`/organizer/events/${ev.id}/attendees`}
                            className="ev-btn-primary px-3 py-1.5 text-[10px] inline-flex items-center gap-1.5"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Attendees & Gate
                          </Link>
                          <button
                            onClick={() => handleOpenEdit(ev)}
                            className="ev-btn-ghost px-3 py-1.5 text-[10px] inline-flex items-center gap-1.5"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {ev.status === 'draft' && (
                            <button
                              onClick={() => handlePublish(ev)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#174E3C] text-[#FAF9F6] border border-[#174E3C] hover:bg-[#141311] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Publish
                            </button>
                          )}
                          {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                            <button
                              onClick={() => setConfirmState({ type: 'cancel', event: ev })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A97014] text-[#8C5B0B] hover:bg-[#A97014] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                          <button
                            onClick={() => setConfirmState({ type: 'delete', event: ev })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#8B1E2E] text-[#8B1E2E] hover:bg-[#8B1E2E] hover:text-[#FAF9F6] font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ml-auto"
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
            <div className="bg-[#FAF9F6] border border-[#141311] border-t-4 border-t-[#141311] overflow-hidden">
              <div className="px-6 py-3.5 bg-[#EFECE6] border-b border-[#141311]">
                <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#141311]">
                  Live Attendee Booking Log
                </h2>
              </div>
              {recentRegs.length === 0 ? (
                <p className="font-mono text-xs text-[#78736A] text-center py-12">No registrations logged yet.</p>
              ) : (
                <div className="divide-y divide-[#141311]/12">
                  {recentRegs.map((r) => (
                    <div
                      key={r.registration_id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#EFECE6]/70 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#141311]">
                          {r.attendee_name}{' '}
                          <span className="font-normal text-[#4A4741]">booked</span>{' '}
                          <Link
                            to={`/organizer/events/${r.event_id}/attendees`}
                            className="underline decoration-[#D9381E] underline-offset-4 hover:text-[#D9381E]"
                          >
                            {r.event_title}
                          </Link>
                        </p>
                        <p className="font-mono text-[10px] text-[#78736A] mt-1 tabular-nums">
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
        title={confirmState?.type === 'cancel' ? 'Cancel Programme?' : 'Delete Programme?'}
        message={
          confirmState?.type === 'cancel'
            ? `Cancelling "${confirmState?.event?.title}" notifies all confirmed attendees and closes registration.`
            : `Permanently delete "${confirmState?.event?.title}"? Events with registration records must be cancelled instead.`
        }
        confirmText={confirmState?.type === 'cancel' ? 'Cancel Event' : 'Delete Permanently'}
        loading={confirmBusy}
      />
    </SidebarLayout>
  );
}
