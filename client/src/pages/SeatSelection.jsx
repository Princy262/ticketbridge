import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { socket } from '../lib/socket';
import { formatDate, formatPrice, formatTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import SeatMap from '../components/SeatMap';
import { CalendarIcon, MapPinIcon } from '../components/icons';

const MAX_SEATS = 6;

const legend = [
  { label: 'Available', className: 'bg-[#A3B88C]' },
  { label: 'Selected', className: 'bg-primary' },
  { label: 'Held by someone', className: 'bg-warning/70' },
  { label: 'Sold', className: 'bg-base-300' },
];

// Live seat map: pick seats, then hold them and go to checkout
export default function SeatSelection() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null); // { event, seats, myOrder }
  const [selected, setSelected] = useState([]); // seat ids picked but not yet held
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedRef = useRef(selected); // lets the socket handler see the latest selection
  selectedRef.current = selected;

  const load = useCallback(async () => {
    const res = await api.get(`/events/${id}/seats`);
    setData(res.data);
    // Drop picked seats that are no longer free
    const free = new Set(res.data.seats.filter((s) => s.state === 'available').map((s) => s._id));
    setSelected((sel) => sel.filter((sid) => free.has(sid)));
  }, [id]);

  // Load the map, then keep it live
  useEffect(() => {
    load().catch((err) =>
      setError(err.response?.status === 404 ? 'We could not find this event.' : errorMessage(err))
    );

    const onConnect = () => {
      socket.emit('event:join', id);
      load().catch(() => {}); // after a reconnect, catch up on anything we missed
    };
    const onUpdate = ({ seatIds, state }) => {
      setData((d) =>
        d && {
          ...d,
          seats: d.seats.map((s) => {
            if (!seatIds.includes(s._id)) return s;
            if (s.state === 'mine' && state === 'held') return s; // our own hold
            return { ...s, state };
          }),
        }
      );
      if (state !== 'available' && selectedRef.current.some((sid) => seatIds.includes(sid))) {
        setSelected((sel) => sel.filter((sid) => !seatIds.includes(sid)));
        setNotice('Someone just took a seat you picked. It was removed from your selection.');
      }
    };

    socket.on('connect', onConnect);
    socket.on('seats:update', onUpdate);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('seats:update', onUpdate);
      socket.emit('event:leave', id);
      socket.disconnect();
    };
  }, [id, load]);

  const toggle = (seat) => {
    setNotice('');
    setSelected((sel) => {
      if (sel.includes(seat._id)) return sel.filter((x) => x !== seat._id);
      if (sel.length >= MAX_SEATS) {
        setNotice(`You can pick up to ${MAX_SEATS} seats.`);
        return sel;
      }
      return [...sel, seat._id];
    });
  };

  const hold = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { data: res } = await api.post('/orders/hold', { eventId: id, seatIds: selected });
      navigate(`/checkout/${res.orderId}`);
    } catch (err) {
      setError(errorMessage(err));
      setSelected([]);
      await load().catch(() => {});
      setBusy(false);
    }
  };

  if (error && !data) {
    return (
      <div className="space-y-3 p-16 text-center">
        <h1 className="text-2xl">{error}</h1>
        <Link to="/" className="btn btn-primary btn-sm">Back to events</Link>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex justify-center p-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  const { event, seats, myOrder } = data;
  const selectedSeats = seats.filter((s) => selected.includes(s._id));
  const total = selectedSeats.reduce((n, s) => n + s.pricePaise, 0);

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 px-4 py-8 sm:px-6 lg:px-10">
      <div>
        <Link to={`/events/${event._id}`} className="link text-sm">&larr; Back to event</Link>
        <h1 className="mt-1 text-3xl">{event.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-80">
          <span className="flex items-center gap-1"><CalendarIcon className="h-4 w-4" />{formatDate(event.startsAt)}, {formatTime(event.startsAt)}</span>
          <span className="flex items-center gap-1"><MapPinIcon className="h-4 w-4" />{event.venue}, {event.city}</span>
        </p>
      </div>

      {myOrder && (
        <div role="alert" className="alert alert-warning alert-soft flex flex-wrap justify-between">
          <span>You already have seats on hold for this event.</span>
          <Link to={`/checkout/${myOrder._id}`} className="btn btn-sm btn-primary">Continue to checkout</Link>
        </div>
      )}
      {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}
      {notice && <div role="alert" className="alert alert-info alert-soft">{notice}</div>}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Seat map */}
        <section className="min-w-0 rounded-box border border-base-300 bg-base-200 p-5">
          <h2 className="mb-4 text-xl">Select your seats</h2>
          <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {legend.map((item) => (
              <span key={item.label} className="flex items-center gap-2">
                <span className={`h-4 w-4 rounded ${item.className}`} />
                {item.label}
              </span>
            ))}
          </div>
          <SeatMap
            sections={event.sections}
            seats={seats}
            selected={selected}
            onToggle={toggle}
            locked={!!myOrder || user?.role !== 'attendee'}
          />
        </section>

        {/* Summary */}
        <aside className="h-fit space-y-4 rounded-box border border-base-300 bg-base-100 p-5 lg:sticky lg:top-28">
          <h2 className="text-xl">Your selection</h2>

          {selectedSeats.length === 0 ? (
            <p className="text-sm opacity-70">Pick up to {MAX_SEATS} seats on the map.</p>
          ) : (
            <ul className="space-y-2">
              {selectedSeats.map((s) => (
                <li key={s._id} className="flex justify-between text-sm">
                  <span>{s.section}, row {s.rowLabel}, seat {s.seatNumber}</span>
                  <span className="font-semibold">{formatPrice(s.pricePaise)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-between border-t border-base-300 pt-3 text-lg font-bold">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>

          {!user ? (
            <Link to="/login" className="btn btn-primary w-full">Log in to book</Link>
          ) : user.role !== 'attendee' ? (
            <p className="text-sm opacity-70">Only attendee accounts can book tickets.</p>
          ) : (
            <>
              <button className="btn btn-primary w-full" disabled={busy || selected.length === 0 || !!myOrder} onClick={hold}>
                {busy ? <span className="loading loading-spinner" /> : 'Hold seats and continue'}
              </button>
              <p className="text-xs opacity-70">Your seats are held for 5 minutes while you pay.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}