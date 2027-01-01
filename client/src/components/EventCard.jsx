import { Link } from 'react-router-dom';
import { formatPrice, monthDay } from '../lib/format';
import { MapPinIcon, TicketIcon } from './icons';

// One event in the public list: photo on top, date block + details below
export default function EventCard({ event }) {
  const { month, day } = monthDay(event.startsAt);

  return (
    <Link
      to={`/events/${event._id}`}
      className="group card overflow-hidden border border-base-300 bg-base-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative h-48 overflow-hidden bg-linear-to-br from-primary to-secondary">
        {event.coverImage ? (
          <img
            src={event.coverImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-primary-content/50">
            <TicketIcon className="h-16 w-16" />
          </div>
        )}
        <span className="badge badge-accent absolute left-3 top-3">{event.category}</span>
      </div>

      <div className="flex gap-4 p-4">
        <div className="shrink-0 text-center leading-none text-primary">
          <div className="text-xs font-bold uppercase tracking-wider">{month}</div>
          <div className="mt-1 text-3xl font-bold">{day}</div>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="line-clamp-2 text-xl leading-snug">{event.title}</h3>
          <p className="flex items-center gap-1 text-sm opacity-70">
            <MapPinIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">{event.venue}, {event.city}</span>
          </p>
          <p className="font-semibold">From {formatPrice(event.minPricePaise)}</p>
        </div>
      </div>
    </Link>
  );
}