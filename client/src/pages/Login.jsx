import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';
import { homeForRole } from '../lib/roles';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';
import { MailIcon } from '../components/icons';

export default function Login() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already logged in? Go to your own home. This also runs right after a successful login.
  if (user) return <Navigate to={homeForRole[user.role]} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout role="attendee">
      <div className="space-y-6">
        <div className="flex justify-center">
          <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-20 w-auto" />
        </div>

        <div className="text-center">
          <h1 className="text-4xl">Welcome back!</h1>
          <p className="mt-1 opacity-70">Sign in to continue to TicketBridge.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

          <label className="input h-12 w-full">
            <MailIcon className="h-5 w-5 opacity-60" />
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email address"
              value={form.email}
              onChange={onChange}
            />
          </label>

          <PasswordInput
            value={form.password}
            onChange={onChange}
            autoComplete="current-password"
            placeholder="Enter your password"
          />

          <button className="btn btn-primary btn-lg w-full" disabled={busy}>
            {busy ? <span className="loading loading-spinner" /> : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm">
          New to TicketBridge?{' '}
          <Link to="/register" className="link link-primary font-semibold">Create an account</Link>
        </p>

      </div>
    </AuthLayout>
  );
}