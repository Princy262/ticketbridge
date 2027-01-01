import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../../lib/api';
import { CATEGORIES, toLocalInput } from '../../lib/format';
import SeatPreview from '../../components/SeatPreview';
import { PlusIcon } from '../../components/icons';

const emptyForm = { title: '', category: 'Music', startsAt: '', venue: '', city: '', description: '', coverImage: '' };
const newSection = (n) => ({ name: n === 0 ? 'General' : `Section ${n + 1}`, rows: '5', seatsPerRow: '10', price: '499' });

// Used for both "Create event" and "Edit event"
export default function EventForm() {
  const { id } = useParams(); // present only when editing
  const navigate = useNavigate();
  const intent = useRef('draft'); // which button was pressed: 'draft' or 'publish'

  const [form, setForm] = useState(emptyForm);
  const [sections, setSections] = useState([newSection(0)]);
  const [status, setStatus] = useState('draft');
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Editing: load the existing event into the form
  useEffect(() => {
    if (!id) return;
    api
      .get(`/events/${id}`)
      .then(({ data }) => {
        const e = data.event;
        if (!e.isOwner) {
          setError('You can only edit your own events.');
          return;
        }
        setForm({
          title: e.title,
          category: e.category,
          startsAt: toLocalInput(e.startsAt),
          venue: e.venue,
          city: e.city,
          description: e.description || '',
          coverImage: e.coverImage || '',
        });
        setSections(
          e.sections.map((s) => ({
            name: s.name,
            rows: String(s.rows),
            seatsPerRow: String(s.seatsPerRow),
            price: String(s.pricePaise / 100),
          }))
        );
        setStatus(e.status);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const layoutLocked = status !== 'draft'; // the server also enforces this
  const totalSeats = sections.reduce((n, s) => n + (Number(s.rows) || 0) * (Number(s.seatsPerRow) || 0), 0);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const setSection = (i, key, value) =>
    setSections((list) => list.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)));
  const addSection = () => setSections((list) => [...list, newSection(list.length)]);
  const removeSection = (i) => setSections((list) => list.filter((_, idx) => idx !== i));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        sections: sections.map((s) => ({
          name: s.name,
          rows: Number(s.rows),
          seatsPerRow: Number(s.seatsPerRow),
          price: Number(s.price),
        })),
      };
      const { data } = id ? await api.put(`/events/${id}`, body) : await api.post('/events', body);
      if (intent.current === 'publish' && data.event.status === 'draft') {
        await api.post(`/events/${data.event._id}/publish`);
      }
      navigate('/organizer');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }
  if (id && error && !form.title) {
    return (
      <div className="space-y-3 py-16 text-center">
        <p>{error}</p>
        <Link to="/organizer" className="btn btn-primary btn-sm">Back to my events</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link to="/organizer" className="link text-sm">&larr; My events</Link>
        <h1 className="mt-1 text-3xl">{id ? 'Edit event' : 'Create event'}</h1>
        <p className="opacity-70">Fill in the details and design your seating plan.</p>
      </div>

      {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Event details */}
          <section className="space-y-4 rounded-box border border-base-300 bg-base-200 p-5">
            <h2 className="text-xl">Event information</h2>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">Event title</legend>
              <input name="title" required minLength={3} maxLength={200} className="input w-full" value={form.title} onChange={onChange} />
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Category</legend>
                <select name="category" className="select w-full" value={form.category} onChange={onChange}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </fieldset>
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Date and time</legend>
                <input name="startsAt" type="datetime-local" required className="input w-full" value={form.startsAt} onChange={onChange} />
              </fieldset>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Venue</legend>
                <input name="venue" required minLength={2} className="input w-full" value={form.venue} onChange={onChange} />
              </fieldset>
              <fieldset className="fieldset">
                <legend className="fieldset-legend">City</legend>
                <input name="city" required minLength={2} className="input w-full" value={form.city} onChange={onChange} />
              </fieldset>
            </div>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">Description</legend>
              <textarea name="description" rows={4} maxLength={2000} className="textarea w-full" value={form.description} onChange={onChange} />
              <p className="label">{form.description.length} / 2000</p>
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">Cover image link (optional)</legend>
              <input name="coverImage" type="url" placeholder="https://..." className="input w-full" value={form.coverImage} onChange={onChange} />
              {form.coverImage && (
                <img src={form.coverImage} alt="Cover preview" className="mt-2 h-32 w-full rounded-box object-cover" />
              )}
            </fieldset>
          </section>

          {/* Seating */}
          <section className="space-y-4 rounded-box border border-base-300 bg-base-200 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl">Seating and prices</h2>
              <button type="button" className="btn btn-sm btn-outline" onClick={addSection} disabled={layoutLocked || sections.length >= 6}>
                <PlusIcon className="h-4 w-4" /> Add section
              </button>
            </div>

            {layoutLocked && (
              <div role="alert" className="alert alert-info alert-soft">
                Seating and prices are locked because this event is published. Unpublish it to change them.
              </div>
            )}

            <div className="space-y-3">
              {sections.map((s, i) => (
                <div key={i} className="grid grid-cols-2 gap-3 rounded-box border border-base-300 bg-base-100 p-3 sm:grid-cols-5">
                  <fieldset className="fieldset col-span-2 sm:col-span-2">
                    <legend className="fieldset-legend">Section name</legend>
                    <input required maxLength={30} className="input input-sm w-full" disabled={layoutLocked} value={s.name} onChange={(e) => setSection(i, 'name', e.target.value)} />
                  </fieldset>
                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">Rows</legend>
                    <input type="number" required min={1} max={30} className="input input-sm w-full" disabled={layoutLocked} value={s.rows} onChange={(e) => setSection(i, 'rows', e.target.value)} />
                  </fieldset>
                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">Seats per row</legend>
                    <input type="number" required min={1} max={50} className="input input-sm w-full" disabled={layoutLocked} value={s.seatsPerRow} onChange={(e) => setSection(i, 'seatsPerRow', e.target.value)} />
                  </fieldset>
                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">Price (&#8377;)</legend>
                    <input type="number" required min={0} max={100000} className="input input-sm w-full" disabled={layoutLocked} value={s.price} onChange={(e) => setSection(i, 'price', e.target.value)} />
                  </fieldset>
                  {sections.length > 1 && !layoutLocked && (
                    <button type="button" className="btn btn-xs btn-error btn-outline col-span-2 sm:col-span-5" onClick={() => removeSection(i)}>
                      Remove section
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p className="text-right font-semibold">Total capacity: {totalSeats} seats</p>

            <SeatPreview
              sections={sections.map((s) => ({
                name: s.name,
                rows: Number(s.rows) || 0,
                seatsPerRow: Number(s.seatsPerRow) || 0,
              }))}
            />
          </section>
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <Link to="/organizer" className="btn btn-ghost">Cancel</Link>
          {status === 'draft' ? (
            <>
              <button className="btn btn-outline" disabled={busy} onClick={() => (intent.current = 'draft')}>
                Save draft
              </button>
              <button className="btn btn-primary" disabled={busy} onClick={() => (intent.current = 'publish')}>
                {busy ? <span className="loading loading-spinner" /> : 'Save and publish'}
              </button>
            </>
          ) : (
            <button className="btn btn-primary" disabled={busy} onClick={() => (intent.current = 'draft')}>
              {busy ? <span className="loading loading-spinner" /> : 'Save changes'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}