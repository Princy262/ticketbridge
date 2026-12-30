import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeForRole, roleLabel } from '../lib/roles';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="navbar min-h-20 bg-base-100 border-b border-base-300 px-4 sm:px-8">
      <div className="flex-1">
        <Link to={user ? homeForRole[user.role] : '/'}>
          <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-14 w-auto" />
        </Link>
      </div>
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <span className="hidden sm:flex items-center gap-2 text-sm">
              {user.name}
              <span className="badge badge-accent badge-sm">{roleLabel[user.role]}</span>
            </span>
            <button className="btn btn-primary btn-sm" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
          </>
        )}
      </div>
    </div>
  );
}