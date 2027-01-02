import { formatPrice } from '../lib/format';

const seatStyles = {
  available: 'cursor-pointer bg-[#A3B88C] text-[#243019] hover:bg-[#8fa676]',
  selected: 'cursor-pointer bg-primary text-primary-content ring-2 ring-primary/40',
  mine: 'bg-primary text-primary-content',
  held: 'cursor-not-allowed bg-warning/70 text-warning-content',
  sold: 'cursor-not-allowed bg-base-300 text-base-content/40',
};

// The seat grid, grouped by section and row.
// selected: array of seat ids the user has picked. locked: no clicking at all.
export default function SeatMap({ sections, seats, selected, onToggle, locked }) {
  // { Gold: { A: [seat, seat...], B: [...] }, Silver: {...} }
  const grouped = {};
  for (const seat of seats) {
    ((grouped[seat.section] ??= {})[seat.rowLabel] ??= []).push(seat);
  }

  return (
    <div>
      <p className="mb-2 text-xs opacity-60 sm:hidden">Swipe sideways to see the whole row.</p>

      {/* This box scrolls sideways on small screens, so the page itself never does */}
      <div className="overflow-x-auto pb-2">
        {/* At least as wide as the box, and as wide as the widest row */}
        <div className="w-max min-w-full space-y-6">
          <div className="mx-auto w-3/4 rounded-full bg-base-300 py-1.5 text-center text-xs font-semibold tracking-widest">
            STAGE
          </div>

          {sections.map((section) => (
            <div key={section.name} className="mx-auto w-fit space-y-1.5">
              <div className="flex items-baseline justify-between gap-6">
                <h3 className="text-lg">{section.name}</h3>
                <span className="text-sm opacity-70">{formatPrice(section.pricePaise)}</span>
              </div>

              {Object.entries(grouped[section.name] ?? {}).map(([row, rowSeats]) => (
                <div key={row} className="flex items-center gap-1">
                  <span className="w-6 shrink-0 text-xs opacity-60">{row}</span>
                  {rowSeats.map((seat) => {
                    const isSelected = selected.includes(seat._id);
                    const look = isSelected ? 'selected' : seat.state;
                    const disabled = locked || seat.state === 'held' || seat.state === 'sold' || seat.state === 'mine';
                    const label = `${seat.section} row ${seat.rowLabel} seat ${seat.seatNumber}, ${isSelected ? 'selected' : seat.state}`;
                    return (
                      <button
                        key={seat._id}
                        type="button"
                        disabled={disabled}
                        onClick={() => onToggle(seat)}
                        aria-label={label}
                        title={`${seat.rowLabel}${seat.seatNumber} · ${formatPrice(seat.pricePaise)}`}
                        className={`h-7 w-7 shrink-0 rounded-md text-[10px] font-medium transition-colors ${seatStyles[look]} ${
                          locked && seat.state === 'available' ? 'opacity-50' : ''
                        }`}
                      >
                        {seat.seatNumber}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}