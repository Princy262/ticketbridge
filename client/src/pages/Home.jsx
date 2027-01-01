import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { CATEGORIES } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';
import {
  SearchIcon, MapPinIcon, CalendarIcon, ArrowRightIcon, TicketIcon, ScanIcon,
  GridIcon, MusicIcon, CapIcon, LayersIcon, FilmIcon, PaletteIcon, TrophyIcon, SparklesIcon,
} from '../components/icons';

// Page width and side padding, shared by every section so all edges line up
const CONTAINER = 'mx-auto w-full max-w-[100rem] px-4 sm:px-6 lg:px-10';

const emptyFilters = { q: '', city: '', date: '' };

const categoryIcons = {
  '': GridIcon,
  Music: MusicIcon,
  'College Fest': CapIcon,
  Workshop: LayersIcon,
  Screening: FilmIcon,
  'Arts & Culture': PaletteIcon,
  Sports: TrophyIcon,
  Other: SparklesIcon,
};

const steps = [
  { Icon: SearchIcon, title: 'Find an event', text: 'Search by name, city, date or category.' },
  { Icon: TicketIcon, title: 'Pick your exact seats', text: 'See what is free and hold your seats while you pay.' },
  { Icon: ScanIcon, title: 'Scan and walk in', text: 'Your QR ticket arrives by email and works once at the gate.' },
];

// Our own city dropdown: solid background, always opens below the field
function CityPicker({ value, cities, onChange }) {
  const pick = (city) => {
    onChange(city);
    document.activeElement?.blur(); // closes the dropdown
  };

  return (
    <div className="dropdown dropdown-bottom w-full md:w-52">
      <div tabIndex={0} role="button" className="input input-ghost flex w-full cursor-pointer items-center gap-2">
        <MapPinIcon className="h-5 w-5 shrink-0 opacity-60" />
        <span className="flex-1 truncate text-left">{value || 'All cities'}</span>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      <ul
        tabIndex={0}
        className="dropdown-content menu z-50 mt-2 max-h-64 w-full flex-nowrap overflow-y-auto rounded-box border border-base-300 bg-base-100 p-2 shadow-lg"
      >
        {['', ...cities].map((c) => (
          <li key={c || 'all'}>
            <button type="button" className={value === c ? 'menu-active' : ''} onClick={() => pick(c)}>
              {c || 'All cities'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Public home page for attendees: hero, search, categories and upcoming events
export default function Home() {
  const { user } = useAuth();
  const [form, setForm] = useState(emptyFilters); // what is typed in the search bar
  const [applied, setApplied] = useState(emptyFilters); // what was actually searched
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [cities, setCities] = useState([]);
  const [data, setData] = useState({ events: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/events/meta/filters').then((res) => setCities(res.data.cities)).catch(() => {});
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    const params = { page, limit: 12 };
    if (applied.q) params.q = applied.q;
    if (applied.city) params.city = applied.city;
    if (category) params.category = category;
    if (applied.date) {
      params.from = new Date(`${applied.date}T00:00:00`).toISOString();
      params.to = new Date(`${applied.date}T23:59:59.999`).toISOString();
    }

    api
      .get('/events', { params })
      .then((res) => !ignore && setData(res.data))
      .catch((err) => !ignore && setError(errorMessage(err)))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [applied, category, page]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const onSearch = (e) => {
    e.preventDefault();
    setApplied(form);
    setPage(1);
  };
  const pickCategory = (c) => {
    setCategory(c);
    setPage(1);
  };

  const showHostBanner = !user || user.role === 'organizer';

  return (
    <div>
      {/* HERO + SEARCH */}
      <div className={`${CONTAINER} pt-6`}>
        <section className="relative overflow-hidden rounded-box bg-base-200">
          {/* Text */}
          <div className="relative z-10 px-6 py-10 lg:max-w-120 lg:py-16 lg:pl-10 lg:pr-0 xl:max-w-xl xl:pl-14">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Experience something new</p>
            <h1 className="mt-3 text-4xl leading-tight lg:text-5xl">The best moments happen together.</h1>
            <p className="mt-4 max-w-md opacity-80">Discover local events, pick your favourite seats and make memories that last.</p>
            <a href="#events" className="btn btn-primary mt-6">
              Explore events <ArrowRightIcon className="h-4 w-4" />
            </a>
          </div>

          {/* Photo. To use your own, save it in client/public as hero.jpg (falls back to auth-bg.png).
              Side by side on large screens, stacked under the text on smaller ones. */}
          <div
            className="relative h-56 sm:h-72 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2"
            style={{ backgroundImage: "url('/hero.jpg'), url('/auth-bg.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
          >
            {/* Curved edge between the pink area and the photo (large screens only) */}
            <svg
              className="absolute inset-y-0 -left-px hidden h-full w-40 text-base-200 lg:block"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 0H72C40 30 104 62 26 100H0Z" fill="currentColor" />
            </svg>
          </div>
        </section>

        {/* Search bar: its own row under the hero, same width so the edges line up */}
        <form
          onSubmit={onSearch}
          className="mt-4 flex flex-col gap-2 rounded-box border border-base-300 bg-base-100 p-3 shadow-sm md:flex-row md:items-center"
        >
          <label className="input input-ghost w-full md:flex-1">
            <SearchIcon className="h-5 w-5 opacity-60" />
            <input name="q" placeholder="Search events or venues" value={form.q} onChange={onChange} />
          </label>
          <div className="md:border-l md:border-base-300 md:pl-2">
            <CityPicker
              value={form.city}
              cities={cities}
              onChange={(city) => setForm((f) => ({ ...f, city }))}
            />
          </div>
          <div className="md:border-l md:border-base-300 md:pl-2">
            <label className="input input-ghost w-full md:w-48">
              <CalendarIcon className="h-5 w-5 opacity-60" />
              <input name="date" type="date" value={form.date} onChange={onChange} />
            </label>
          </div>
          <button className="btn btn-primary md:px-8">Search</button>
        </form>
      </div>

      {/* CATEGORIES + EVENTS */}
      <section id="events" className={`${CONTAINER} scroll-mt-24 space-y-6 pt-8`}>
        <div className="flex flex-wrap gap-2">
          {['', ...CATEGORIES].map((c) => {
            const Icon = categoryIcons[c];
            return (
              <button
                key={c || 'all'}
                onClick={() => pickCategory(c)}
                className={`btn rounded-full ${category === c ? 'btn-primary' : ''}`}
              >
                <Icon className="h-4 w-4" />
                {c || 'All events'}
              </button>
            );
          })}
        </div>

        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl">Discover upcoming events</h2>
          {!loading && <span className="text-sm opacity-70">{data.total} {data.total === 1 ? 'event' : 'events'}</span>}
        </div>

        {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-80 rounded-box" />
            ))}
          </div>
        ) : data.events.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-box bg-base-200 p-12 text-center">
            <TicketIcon className="h-12 w-12 text-primary" />
            <p className="text-lg font-semibold">No events found</p>
            <p className="opacity-70">Try a different search, city or category.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.events.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        )}

        {data.pages > 1 && (
          <div className="join flex justify-center">
            <button className="btn join-item" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="btn join-item pointer-events-none">Page {page} of {data.pages}</span>
            <button className="btn join-item" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>

      {/* HOW IT WORKS: full-width burgundy band */}
      <section className="mt-14 bg-primary py-12 text-primary-content">
        <div className={CONTAINER}>
          <h2 className="text-3xl text-primary-content">How TicketBridge works</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map(({ Icon, title, text }, i) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-content/15">
                  <Icon className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Step {i + 1}</p>
                  <h3 className="text-xl text-primary-content">{title}</h3>
                  <p className="opacity-85">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOST BANNER: brand green */}
      {showHostBanner && (
        <section className={`${CONTAINER} py-12`}>
          <div className="flex flex-col items-center justify-between gap-4 rounded-box bg-[#23402F] p-6 text-[#F5F8F1] sm:flex-row sm:p-8">
            <div>
              <h2 className="text-2xl text-[#F5F8F1]">Hosting an event?</h2>
              <p className="opacity-90">Create, manage and grow your event with TicketBridge.</p>
            </div>
            <Link to={user ? '/organizer/events/new' : '/register'} className="btn border-0 bg-[#F5F8F1] text-[#23402F] hover:bg-white">
              Create an event <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}