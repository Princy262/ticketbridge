import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { formatDate, formatPrice, formatTime } from '../lib/format';
import { CalendarIcon, ClockIcon, MapPinIcon } from '../components/icons';

const pad = (n) => String(n).padStart(2, '0');

// Checkout: shows the held seats and a countdown. Payment arrives in the next step.
export default function Checkout() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [offset, setOffset] = useState(0); // server clock minus this computer's clock
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/orders/${orderId}`)
      .then(({ data }) => {
        setOrder(data.order);
        setOffset(new Date(data.serverNow).getTime() - Date.now());
      })
      .catch((err) => setError(err.response?.status === 404 ? 'We could not find this booking.' : errorMessage(err)));
  }, [orderId]);

  // Tick every second
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post(`/orders/${orderId}/cancel`);
      navigate(`/events/${order.event._id}/seats`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (error && !order) {
    return (
      <div className="space-y-3 p-16 text-center">
        <h1 className="text-2xl">{error}</h1>
        <Link to="/" className="btn btn-primary btn-sm">Back to events</Link>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="flex justify-center p-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  // The countdown uses the SERVER's clock, so changing your computer's time changes nothing
  const msLeft = new Date(order.holdExpiresAt).getTime() - (now + offset);
  const secondsLeft = Math.max(0, Math.floor(msLeft / 1000));
  const active = order.status === 'PENDING_PAYMENT' && msLeft > 0;
  const { event } = order;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="text-3xl">Checkout</h1>
      {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

      <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
        {/* Order summary */}
        <section className="space-y-4 rounded-box border border-base-300 bg-base-200 p-5">
          <div>
            <h2 className="text-2xl">{event.title}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm opacity-80"><CalendarIcon className="h-4 w-4" />{formatDate(event.startsAt)}, {formatTime(event.startsAt)}</p>
            <p className="flex items-center gap-1 text-sm opacity-80"><MapPinIcon className="h-4 w-4" />{event.venue}, {event.city}</p>
          </div>

          <ul className="divide-y divide-base-300">
            {order.seats.map((s) => (
              <li key={s._id} className="flex justify-between py-2 text-sm">
                <span>{s.section}, row {s.rowLabel}, seat {s.seatNumber}</span>
                <span className="font-semibold">{formatPrice(s.pricePaise)}</span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between border-t border-base-300 pt-3 text-xl font-bold">
            <span>Total</span>
            <span>{formatPrice(order.totalPaise)}</span>
          </div>
        </section>

        {/* Timer and actions */}
        <aside className="h-fit space-y-4 rounded-box border border-base-300 bg-base-100 p-5 text-center">
          {active ? (
            <>
              <p className="flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary">
                <ClockIcon className="h-4 w-4" /> Seats held for
              </p>
              <p className={`font-mono text-5xl font-bold ${secondsLeft <= 60 ? 'text-error' : 'text-primary'}`}>
                {pad(Math.floor(secondsLeft / 60))}:{pad(secondsLeft % 60)}
              </p>
              <button className="btn btn-primary w-full" disabled>Pay now (coming next)</button>
              <button className="btn btn-outline w-full" onClick={cancel} disabled={busy}>
                {busy ? <span className="loading loading-spinner" /> : 'Cancel and release seats'}
              </button>
            </>
          ) : order.status === 'PENDING_PAYMENT' || order.status === 'EXPIRED' ? (
            <>
              <h2 className="text-xl">Your hold has expired</h2>
              <p className="text-sm opacity-80">The seats were released so others can book them.</p>
              <Link to={`/events/${event._id}/seats`} className="btn btn-primary w-full">Choose seats again</Link>
            </>
          ) : (
            <>
              <h2 className="text-xl">This booking is {order.status.toLowerCase()}</h2>
              <Link to="/" className="btn btn-primary w-full">Back to events</Link>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}