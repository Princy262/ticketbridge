import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Placeholder: the event list will replace this later
export default function Home() {
  const { user } = useAuth();

  return (
    <div className="hero py-20">
      <div className="hero-content text-center flex-col gap-4">
        <h1 className="text-4xl font-bold">Pick your seat. Watch it update live.</h1>
        <p className="max-w-md">
          Choose exact seats, hold them while you pay, and get a QR ticket straight to your inbox.
        </p>
        {!user && <Link to="/register" className="btn btn-primary">Get started</Link>}
        <p className="text-sm opacity-70">Events will be listed here soon.</p>
      </div>
    </div>
  );
}