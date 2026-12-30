import { themeForRole } from '../lib/roles';
import { CalendarIcon, UsersIcon, ShieldCheckIcon } from './icons';

const features = [
  { Icon: CalendarIcon, text: 'Discover Events' },
  { Icon: UsersIcon, text: 'Book Seats' },
  { Icon: ShieldCheckIcon, text: 'Enjoy the Experience' },
];

// Split-screen layout for login and sign-up.
// Large screens: photo panel (left) + form (right). Small screens: form only.
// "role" picks the colour theme, so the whole page can recolour live.
export default function AuthLayout({ role = 'attendee', children }) {
  return (
    <div
      data-theme={themeForRole[role]}
      className="flex min-h-screen bg-base-100 text-base-content transition-colors duration-500"
    >
      {/* LEFT: photo panel, large screens only */}
      <aside className="relative isolate hidden w-1/2 flex-col justify-between overflow-hidden bg-secondary p-10 text-base-100 lg:flex xl:p-14">
        {/* 1. The photo. Save it in client/public as auth-bg.png or auth-bg.jpg (either name works).
               To move the picture inside the panel, change the first number of backgroundPosition:
               lower = show more of the left side, higher = show more of the right side. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/auth-bg.jpg'), url('/auth-bg.png')",
            backgroundSize: 'cover',
            backgroundPosition: '50% 50%',
            backgroundRepeat: 'no-repeat',
          }}
        />

        {/* 2. Green themes: recolour the photo with the theme colour while keeping its light and dark areas.
               Attendee keeps the original burgundy photo (opacity 0). */}
        <div
          className="absolute inset-0 bg-primary transition-[opacity,background-color] duration-500"
          style={{ mixBlendMode: 'color', opacity: role === 'attendee' ? 0 : 1 }}
        />

        {/* 3. Soft darkening so the white text stays readable.
               Make the numbers smaller for a brighter photo, bigger for a darker one. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.4) 45%, rgba(0,0,0,0.5) 100%)',
          }}
        />

        <div className="relative z-10">
          {/* Cream pill so the dark logo text stays readable on the photo */}
          <div className="inline-block rounded-box bg-base-100 px-4 py-2 shadow-lg">
            <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-14 w-auto" />
          </div>
        </div>

        <div className="relative z-10">
          <h1 className="text-4xl leading-tight text-base-100 drop-shadow-lg xl:text-5xl">
            Every event begins with a <span className="text-base-300">connection.</span>
          </h1>
          <p className="mt-4 text-lg opacity-95 drop-shadow-md">Your events. Your seats. Your experiences.</p>

          {/* Decorative ticket */}
          <div className="relative mt-10 w-80 -rotate-6 rounded-2xl bg-base-100 p-5 text-base-content shadow-2xl">
            <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-secondary" />
            <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-secondary" />
            <div className="flex items-center gap-4">
              <div className="flex-1 text-center">
                <img src="/TicketBridge-Logo.png" alt="" className="mx-auto h-14 w-auto" />
                <p className="mt-1 text-xs italic opacity-80">Bringing Events and People Together.</p>
              </div>
              <div
                className="h-16 w-12 shrink-0"
                style={{ background: 'repeating-linear-gradient(90deg, var(--color-base-content) 0 2px, transparent 2px 5px)' }}
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6">
          {features.map(({ Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-base-100/50">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm leading-tight">{text}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT: the form (always visible), clean with no decoration */}
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}