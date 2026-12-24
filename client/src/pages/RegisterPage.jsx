import { useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage';
import FormField from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../utils/errorMessage';

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="card">
      <h1>Create account</h1>
      <p className="hint">For students. Manager accounts are set up separately.</p>
      <form onSubmit={handleSubmit}>
        <FormField
          label="Name"
          autoComplete="name"
          value={form.name}
          onChange={update('name')}
          maxLength={100}
          required
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update('email')}
          required
        />
        <FormField
          label="Password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update('password')}
          minLength={8}
          required
        />
        <ErrorMessage message={error} />
        <button type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Register'}
        </button>
      </form>
      <p className="hint">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}
