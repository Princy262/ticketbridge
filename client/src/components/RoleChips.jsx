import { TicketIcon, CalendarIcon, ScanIcon } from './icons';

const items = [
  { role: 'attendee', title: 'Attendee', sub: 'Book & Enjoy', Icon: TicketIcon },
  { role: 'organizer', title: 'Organizer', sub: 'Host & Manage', Icon: CalendarIcon },
  { role: 'gate_staff', title: 'Gate Staff', sub: 'Scan & Verify', Icon: ScanIcon },
];

// Without onSelect: a static info strip (login page).
// With onSelect: clickable role picker (sign-up page).
export default function RoleChips({ selected, onSelect }) {
  const interactive = typeof onSelect === 'function';

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map(({ role, title, sub, Icon }) => {
        const active = interactive && selected === role;
        const classes = [
          'flex flex-col items-center gap-1 rounded-box border p-3 text-center transition-colors duration-300',
          active ? 'border-primary bg-primary text-primary-content' : 'border-base-300 bg-base-200',
          interactive && !active ? 'cursor-pointer hover:border-primary' : '',
        ].join(' ');

        const content = (
          <>
            <Icon className="h-6 w-6" />
            <span className="text-sm font-semibold leading-tight">{title}</span>
            <span className="text-xs leading-tight opacity-70">{sub}</span>
          </>
        );

        return interactive ? (
          <button type="button" key={role} onClick={() => onSelect(role)} className={classes} aria-pressed={active}>
            {content}
          </button>
        ) : (
          <div key={role} className={classes}>
            {content}
          </div>
        );
      })}
    </div>
  );
}