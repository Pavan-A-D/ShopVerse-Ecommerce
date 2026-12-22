import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register, error, clearError } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Minimum 6 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    if (!validate()) return;
    setLoading(true);
    const ok = await register({ name: form.name, email: form.email, password: form.password });
    setLoading(false);
    if (ok) navigate('/');
  };

  const inputClass = (field) =>
    `h-10 w-full rounded-lg border bg-raised px-3 text-sm text-ink-primary transition-colors duration-150 focus:outline-none ${
      errors[field] ? 'border-negative' : 'border-hairline focus:border-hairline-strong'
    }`;

  return (
    <div className="page-enter flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-hairline bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
          Create account
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Track orders and check out faster
        </p>

        {error && (
          <div className="mt-5 rounded-lg border border-negative/30 bg-negative-soft px-3 py-2.5 text-sm text-negative">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass('name')}
            />
            {errors.name && <p className="mt-1 text-xs text-negative">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass('email')}
            />
            {errors.email && <p className="mt-1 text-xs text-negative">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={inputClass('password')}
            />
            {errors.password && <p className="mt-1 text-xs text-negative">{errors.password}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className={inputClass('confirmPassword')}
            />
            {errors.confirmPassword && <p className="mt-1 text-xs text-negative">{errors.confirmPassword}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full cursor-pointer rounded-lg bg-ink-primary px-4 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink-primary hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
