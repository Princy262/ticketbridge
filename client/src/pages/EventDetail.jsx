import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { formatDate, formatPrice, formatTime } from '../lib/format';
import { CalendarIcon, ClockIcon, MapPinIcon, TicketIcon } from '../components/icons';

// Public page for one event
export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data.event))
      .catch((err) => setError(err.response?.status === 404 ? 'We could not find this event.' : errorMessage(err)));
  }, [id]);

  if (error) {
    return (
      <div className="space-y-3 p-16 text-center">
        <h1 className="text-2xl">{error}</h1>
        <Link to="/" className="btn btn-primary btn-sm">Back to events</Link>
      </div>
    );
  }
  if (!event) {
    return (
      <div className="flex justify-center p-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-8">
      <Link to="/" className="link text-sm">&larr; All events</Link>

      {event.status !== 'published' && event.isOwner && (
        <div role="alert" className="alert alert-warning alert-soft flex flex-wrap justify-between">
          <span>This event is a draft. Only you can see it.</span>
          <Link to={`/organizer/events/${event._id}/edit`} className="btn btn-sm">Edit event</Link>
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative h-72 overflow-hidden rounded-box bg-linear-to-br from-primary to-secondary md:h-96">
          {event.coverImage ? (
            <img src={event.coverImage} alt={event.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-primary-content/60">
              <TicketIcon className="h-24 w-24" />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <span className="badge badge-accent">{event.category}</span>
          <h1 className="text-4xl leading-tight">{event.title}</h1>

          <ul className="space-y-2">
            <li className="flex items-center gap-2"><CalendarIcon className="h-5 w-5 opacity-70" />{formatDate(event.startsAt)}</li>
            <li className="flex items-center gap-2"><ClockIcon className="h-5 w-5 opacity-70" />{formatTime(event.startsAt)}</li>
            <li className="flex items-center gap-2"><MapPinIcon className="h-5 w-5 opacity-70" />{event.venue}, {event.city}</li>
          </ul>

          <p className="text-3xl font-bold text-primary">From {formatPrice(event.minPricePaise)}</p>

          <button className="btn btn-primary btn-lg" disabled>Book tickets</button>
          <p className="text-sm opacity-70">Seat selection and booking arrive in the next update.</p>
        </div>
      </div>

      {event.description && (
        <section className="space-y-2">
          <h2 className="text-2xl">About the event</h2>
          <p className="whitespace-pre-line opacity-90">{event.description}</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-2xl">Seating and prices</h2>
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Section</th>
                <th>Rows</th>
                <th>Seats</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {event.sections.map((s) => (
                <tr key={s.name}>
                  <td className="font-semibold">{s.name}</td>
                  <td>{s.firstRow === s.lastRow ? s.firstRow : `${s.firstRow} to ${s.lastRow}`}</td>
                  <td>{s.rows * s.seatsPerRow}</td>
                  <td>{formatPrice(s.pricePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm opacity-70">Hosted by {event.organizer?.name}</p>
      </section>
    </div>
  );
}