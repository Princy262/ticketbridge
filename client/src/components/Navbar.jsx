import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeForRole, roleLabel } from '../lib/roles';

// Links change with the role of the logged-in user
function linksFor(user) {
  const items = [{ to: '/', label: 'Explore events' }];
  if (user?.role === 'attendee') items.push({ to: '/bookings', label: 'My bookings' });
  if (user?.role === 'organizer') items.push({ to: '/organizer', label: 'Dashboard' });
  if (user?.role === 'gate_staff') items.push({ to: '/gate', label: 'Gate check-in' });
  return items;
}

function NavItems({ items, className = '' }) {
  return (
    <nav className={`items-center gap-6 ${className}`}>
      {items.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `border-b-2 py-1 text-sm font-medium transition-colors ${
              isActive ? 'border-primary text-primary' : 'border-transparent hover:text-primary'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = linksFor(user);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100">
      <div className="mx-auto flex max-w-[100rem] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-10">
        <div className="flex items-center gap-8">
          <Link to={user ? homeForRole[user.role] : '/'}>
            {/* The logo file has empty space around it, so it is drawn bigger than it looks.
                If you trim the empty edges of the PNG, change "sm:h-20 sm:-my-3" to "sm:h-12". */}
            <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-11 w-auto sm:-my-3 sm:h-20" />
          </Link>
          <NavItems items={items} className="hidden md:flex" />
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden items-center gap-2 text-sm sm:flex">
                {user.name}
                <span className="badge badge-accent badge-sm">{roleLabel[user.role]}</span>
              </span>
              <button className="btn btn-primary btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>
      </div>

      {/* Phones: links move to a second row */}
      <NavItems items={items} className="flex border-t border-base-300 px-4 py-2 md:hidden" />
    </header>
  );
}