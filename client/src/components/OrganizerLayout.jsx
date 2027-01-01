import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ListIcon, PlusIcon, LogoutIcon } from './icons';

const links = [
  { to: '/organizer', label: 'My events', Icon: ListIcon, end: true },
  { to: '/organizer/events/new', label: 'Create event', Icon: PlusIcon },
];

const MenuIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-6 w-6" aria-hidden="true">
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-6 w-6" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

// Green sidebar for every organizer page.
// Large screens: always visible. Phones and tablets: hidden behind a menu button and slides in as a drawer.
export default function OrganizerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  return (
    <div className="drawer bg-base-100 text-base-content lg:drawer-open">
      <input
        id="organizer-drawer"
        type="checkbox"
        className="drawer-toggle"
        checked={open}
        onChange={(e) => setOpen(e.target.checked)}
      />

      {/* Page content */}
      <div className="drawer-content min-w-0">
        {/* Top bar with the menu button: phones and tablets only */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-base-300 bg-base-100 px-4 py-2 lg:hidden">
          <label htmlFor="organizer-drawer" aria-label="Open menu" className="btn btn-ghost btn-square">
            <MenuIcon />
          </label>
          <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-10 w-auto" />
        </header>

        <main className="p-4 sm:p-8">
          <Outlet />
        </main>
      </div>

      {/* The sidebar itself */}
      <div className="drawer-side z-20">
        <label htmlFor="organizer-drawer" aria-label="Close menu" className="drawer-overlay" />

        <aside className="flex min-h-full w-64 flex-col gap-4 bg-primary p-5 text-primary-content">
          <div className="flex items-start justify-between">
            <NavLink to="/organizer" onClick={close} className="inline-block rounded-box bg-base-100 px-3 py-1.5">
              <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-10 w-auto" />
            </NavLink>
            <button onClick={close} aria-label="Close menu" className="btn btn-ghost btn-square btn-sm lg:hidden">
              <CloseIcon />
            </button>
          </div>
          <span className="badge badge-accent w-fit">Organizer</span>

          <nav className="flex flex-1 flex-col gap-2">
            {links.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={close}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-box px-3 py-2 transition-colors ${
                    isActive ? 'bg-primary-content/20 font-semibold' : 'hover:bg-primary-content/10'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="px-3 text-sm opacity-80">{user?.name}</div>
          <button onClick={handleLogout} className="flex items-center gap-3 rounded-box px-3 py-2 text-left hover:bg-primary-content/10">
            <LogoutIcon className="h-5 w-5" />
            Log out
          </button>
        </aside>
      </div>
    </div>
  );
}
