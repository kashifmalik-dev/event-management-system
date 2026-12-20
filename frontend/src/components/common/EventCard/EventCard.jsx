import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, ArrowRight } from 'lucide-react';
import { formatShortDate, formatTime } from '../../../utils/formatters';
import StatusBadge from '../StatusBadge/StatusBadge';
import './EventCard.css';

export default function EventCard({ event }) {
  const { month, day } = formatShortDate(event.event_date);
  const registered = Number(event.registered_count || 0);
  const capacity = Number(event.capacity || 1);
  const fillPct = Math.min(Math.round((registered / capacity) * 100), 100);
  const seatsLeft = Math.max(capacity - registered, 0);
  const isFull = seatsLeft === 0;
  const isRegistered = event.my_registration_status === 'confirmed';

  return (
    <Link
      to={`/events/${event.id}`}
      className="event-card group flex flex-col rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      {/* Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="event-card-image h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-black/20" />

        {/* Date pill */}
        <div className="absolute top-3 left-3 rounded-xl bg-white/95 backdrop-blur-sm px-2.5 py-1.5 text-center shadow-md leading-none">
          <p className="text-[10px] font-bold tracking-wider text-amber-700">{month}</p>
          <p className="text-lg font-extrabold font-display text-slate-900 mt-0.5">{day}</p>
        </div>

        {/* Category + Registered */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {isRegistered && <StatusBadge status="confirmed" label="Booked" />}
          <span className="px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-sm text-white text-xs font-semibold border border-white/15">
            {event.category_name}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white/90 text-xs font-medium">
          <span className="flex items-center gap-1 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            {formatTime(event.start_time)}
          </span>
          <span className="truncate opacity-85">by {event.organizer_name}</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col p-5">
        <h3 className="text-lg font-bold font-display text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-1">
          {event.title}
        </h3>
        <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 leading-relaxed flex-1">
          {event.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-600 font-medium">
          <MapPin className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          <span className="truncate">{event.location}</span>
        </div>

        {/* Capacity Meter */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1 text-slate-600 font-medium">
              <Users className="h-3.5 w-3.5" />
              {registered} / {capacity} registered
            </span>
            <span className={`font-semibold ${isFull ? 'text-rose-600' : 'text-emerald-700'}`}>
              {isFull ? 'Full' : `${seatsLeft} left`}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`event-card-progress h-full rounded-full transition-all duration-500 ${
                isFull ? 'bg-rose-500' : fillPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>

          <div className="mt-3.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              {event.status === 'published' ? 'Open for registration' : event.status}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
              View Details
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
