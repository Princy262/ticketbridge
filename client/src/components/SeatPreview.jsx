// Small colour-coded picture of the seating layout, shown while an organizer fills the form.
// sections: [{ name, rows, seatsPerRow }]
const colors = ['bg-primary', 'bg-accent', 'bg-secondary', 'bg-success', 'bg-warning', 'bg-info'];

export default function SeatPreview({ sections }) {
  const valid = sections
    .map((s, i) => ({ ...s, i }))
    .filter((s) => s.rows > 0 && s.seatsPerRow > 0);

  return (
    <div className="rounded-box bg-base-200 p-4">
      <div className="mx-auto mb-4 w-3/4 rounded-full bg-base-300 py-1 text-center text-xs font-semibold tracking-widest">
        STAGE
      </div>

      {valid.length === 0 && <p className="text-center text-sm opacity-60">Add rows and seats to see the layout.</p>}

      <div className="space-y-3 overflow-x-auto">
        {valid.map((s) => (
          <div key={s.i} className="mx-auto w-fit">
            <p className="mb-1 text-xs opacity-70">{s.name || 'Section'}</p>
            <div className="space-y-1">
              {Array.from({ length: Math.min(s.rows, 30) }, (_, r) => (
                <div key={r} className="flex gap-1">
                  {Array.from({ length: Math.min(s.seatsPerRow, 50) }, (_, n) => (
                    <span key={n} className={`h-2.5 w-2.5 rounded-sm ${colors[s.i % colors.length]}`} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}