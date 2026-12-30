import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';
import { homeForRole, roleBlurb } from '../lib/roles';
import AuthLayout from '../components/AuthLayout';
import PasswordInput from '../components/PasswordInput';
import RoleChips from '../components/RoleChips';
import { MailIcon, UserIcon } from '../components/icons';

export default function Register() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'attendee' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeForRole[user.role]} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const setRole = (role) => setForm((f) => ({ ...f, role }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    // The selected role recolours the whole page: burgundy, forest green or sage green
    <AuthLayout role={form.role}>
      <div className="space-y-6">
        <div className="flex justify-center">
          <img src="/TicketBridge-Logo.png" alt="TicketBridge" className="h-20 w-auto" />
        </div>

        <div className="text-center">
          <h1 className="text-4xl">Create your account</h1>
          <p className="mt-1 opacity-70">{roleBlurb[form.role]}</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {error && <div role="alert" className="alert alert-error alert-soft">{error}</div>}

          <RoleChips selected={form.role} onSelect={setRole} />

          <label className="input h-12 w-full">
            <UserIcon className="h-5 w-5 opacity-60" />
            <input
              name="name"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Full name"
              value={form.name}
              onChange={onChange}
            />
          </label>

          <label className="input h-12 w-full">
            <MailIcon className="h-5 w-5 opacity-60" />
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="Email address"
              value={form.email}
              onChange={onChange}
            />
          </label>

          <PasswordInput
            value={form.password}
            onChange={onChange}
            minLength={8}
            autoComplete="new-password"
            placeholder="Password (at least 8 characters)"
          />

          <button className="btn btn-primary btn-lg w-full" disabled={busy}>
            {busy ? <span className="loading loading-spinner" /> : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm">
          Already have an account?{' '}
          <Link to="/login" className="link link-primary font-semibold">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}