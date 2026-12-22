import { Link } from 'react-router-dom';
import { MapPin, Clock, ArrowRight } from 'lucide-react';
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
    <Link to={`/events/${event.id}`} className="event-card group">
      {/* Photo Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#132A24]">
        <img
          src={event.image_url || '/images/event-technology.jpg'}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.src = '/images/event-technology.jpg';
          }}
          className="event-card-image h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#132A24]/60 via-transparent to-transparent" />

        {/* Date Pill */}
        <div className="event-card-date absolute top-3 left-3 px-2.5 py-1.5 text-center leading-none min-w-[48px]">
          <p className="text-[10px] font-bold tracking-wider text-[#145A4A]">{month}</p>
          <p className="font-display text-lg font-bold text-[#132A24] mt-0.5 tabular-nums">{day}</p>
        </div>

        {/* Category + Booked */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {isRegistered && <StatusBadge status="confirmed" label="Booked" />}
          <span className="px-2.5 py-1 rounded-full bg-[#132A24]/75 backdrop-blur-sm text-white text-[11px] font-medium">
            {event.category_name}
          </span>
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white/95 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-white/85" />
            {formatTime(event.start_time)}
          </span>
          <span className="truncate text-white/80">by {event.organizer_name}</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col p-5">
        <h3 className="font-display text-[17px] font-bold text-[#132A24] leading-snug group-hover:text-[#145A4A] transition-colors line-clamp-1">
          {event.title}
        </h3>
        <p className="text-sm text-[#4A635C] mt-1.5 line-clamp-2 leading-relaxed flex-1">
          {event.description}
        </p>

        <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#4A635C]">
          <MapPin className="h-3.5 w-3.5 text-[#145A4A] shrink-0" />
          <span className="truncate">{event.location}</span>
        </div>

        {/* Capacity Footer */}
        <div className="mt-4 pt-3.5 border-t border-[#E9EFEA]">
          <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
            <span className="text-[#4A635C] font-medium">
              {registered} of {capacity} seats booked
            </span>
            <span className={`font-semibold ${isFull ? 'text-[#9B2C3B]' : 'text-[#145A4A]'}`}>
              {isFull ? 'Full' : `${seatsLeft} left`}
            </span>
          </div>
          <div className="event-card-meter">
            <div
              className="event-card-meter-fill"
              style={{
                width: `${fillPct}%`,
                backgroundColor: isFull ? '#9B2C3B' : fillPct >= 75 ? '#145A4A' : '#145A4A',
              }}
            />
          </div>

          <div className="mt-3.5 flex items-center justify-between text-xs">
            <span className="text-[#6D827B] font-medium">
              {event.status === 'published' ? 'Open for registration' : event.status}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#132A24] group-hover:text-[#145A4A] transition-colors">
              View Details
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
