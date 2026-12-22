import { Link } from 'react-router-dom';
import { MapPin, Clock, ArrowUpRight } from 'lucide-react';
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
    <Link to={`/events/${event.id}`} className="poster-card group">
      {/* Exhibition Image Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141311] border-b border-[#141311]">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="poster-card-img h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141311]/75 via-transparent to-transparent" />

        {/* Corner Date Stub */}
        <div className="poster-date-stub transition-colors">
          <p className="font-mono text-[9px] font-bold tracking-[0.18em] opacity-85">{month}</p>
          <p className="font-display text-2xl font-bold mt-0.5 tabular-nums">{day}</p>
        </div>

        {/* Category Tag */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {isRegistered && <StatusBadge status="confirmed" label="Booked" />}
          <span className="px-2 py-1 bg-[#FAF9F6] text-[#141311] border border-[#141311] font-mono text-[9px] font-bold uppercase tracking-[0.12em]">
            {event.category_name}
          </span>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[#FAF9F6] font-mono text-[10px]">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-[#D9381E]" />
            {formatTime(event.start_time)}
          </span>
          <span className="truncate opacity-80 uppercase tracking-wider">
            {event.organizer_name}
          </span>
        </div>
      </div>

      {/* Editorial Body */}
      <div className="flex-1 flex flex-col p-5">
        <h3 className="font-display text-xl font-bold text-[#141311] leading-snug group-hover:text-[#D9381E] transition-colors line-clamp-2">
          {event.title}
        </h3>
        <p className="text-xs text-[#4A4741] mt-2 line-clamp-2 leading-relaxed flex-1">
          {event.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5 font-mono text-[11px] text-[#4A4741]">
          <MapPin className="h-3.5 w-3.5 text-[#D9381E] shrink-0" />
          <span className="truncate">{event.location}</span>
        </div>

        {/* Perforated Stub Footer */}
        <div className="poster-perforation mt-4 pt-3.5">
          <div className="flex items-center justify-between font-mono text-[10px] mb-1.5 tabular-nums">
            <span className="text-[#4A4741] font-semibold">
              {registered}/{capacity} SEATS
            </span>
            <span className={`font-bold uppercase tracking-wider ${isFull ? 'text-[#8B1E2E]' : 'text-[#174E3C]'}`}>
              {isFull ? 'SOLD OUT' : `${seatsLeft} OPEN`}
            </span>
          </div>
          <div className="poster-meter-track">
            <div
              className="poster-meter-fill"
              style={{
                width: `${fillPct}%`,
                backgroundColor: isFull ? '#8B1E2E' : fillPct >= 75 ? '#D9381E' : '#174E3C',
              }}
            />
          </div>

          <div className="mt-3.5 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#78736A]">
              {event.status === 'published' ? '● Live Booking' : event.status}
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#141311] group-hover:text-[#D9381E] inline-flex items-center gap-1 transition-colors">
              View Dossier
              <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
