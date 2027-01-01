import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../lib/api';
import { formatDate, formatPrice, formatTime } from '../../lib/format';
import { PlusIcon, TicketIcon } from '../../components/icons';

const statusBadge = { draft: 'badge-ghost', published: 'badge-success', cancelled: 'badge-error' };

// The organizer's own events, with publish / unpublish / edit / delete
export default function MyEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [tick, setTick] = useState(0); // change it to reload the list

  useEffect(() => {
    api
      .get('/events/mine')
      .then((res) => setEvents(res.data.events))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [tick]);

  const run = async (id, request) => {
    setBusyId(id);
    setError('');
    try {
      await request();
      setTick((t) => t + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const publish = (id) => run(id, () => api.post(`/events/${id}/publish`));
  const unpublish = (id) => run(id, () => api.post(`/events/${id}/unpublish`));
  const remove = (ev) => {
    if (window.confirm(`Delete "${ev.title}"? This cannot be undone.`)) {
      run(ev._id, () => api.delete(`/events/${ev._id}`));
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">My events</h1>
          <p className="opacity-70">Create, publish and manage your events.</p>
        </div>
        <Link to="/organizer/events/new" className="btn btn-primary">
          <PlusIcon className="h-5 w-5" /> Create event
        </Link>
      </div>

      {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-16">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      ) : events.length === 0 ? (
        <div className="space-y-3 rounded-box border border-dashed border-base-300 p-12 text-center">
          <p className="opacity-70">You have not created any events yet.</p>
          <Link to="/organizer/events/new" className="btn btn-primary btn-sm">Create your first event</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div key={ev._id} className="flex flex-col gap-4 rounded-box border border-base-300 bg-base-200 p-4 sm:flex-row sm:items-center">
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-box bg-linear-to-br from-primary to-secondary sm:w-32">
                {ev.coverImage ? (
                  <img src={ev.coverImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-primary-content/60">
                    <TicketIcon className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl">{ev.title}</h3>
                  <span className={`badge ${statusBadge[ev.status]}`}>{ev.status}</span>
                </div>
                <p className="text-sm opacity-70">
                  {formatDate(ev.startsAt)}, {formatTime(ev.startsAt)} &middot; {ev.venue}, {ev.city}
                </p>
                <p className="text-sm opacity-70">
                  {ev.totalSeats} seats &middot; from {formatPrice(ev.minPricePaise)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/events/${ev._id}`} className="btn btn-sm btn-outline">View</Link>
                <Link to={`/organizer/events/${ev._id}/edit`} className="btn btn-sm btn-outline">Edit</Link>
                {ev.status === 'draft' && (
                  <>
                    <button className="btn btn-sm btn-primary" disabled={busyId === ev._id} onClick={() => publish(ev._id)}>Publish</button>
                    <button className="btn btn-sm btn-error btn-outline" disabled={busyId === ev._id} onClick={() => remove(ev)}>Delete</button>
                  </>
                )}
                {ev.status === 'published' && (
                  <button className="btn btn-sm" disabled={busyId === ev._id} onClick={() => unpublish(ev._id)}>Unpublish</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}