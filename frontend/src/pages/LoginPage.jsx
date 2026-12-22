import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Minimum 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    if (!validate()) return;
    setLoading(true);
    const ok = await login(form);
    setLoading(false);
    if (ok) navigate(from, { replace: true });
  };

  return (
    <div className="page-enter flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-hairline bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
          Log in
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Use your ShopVerse account to continue
        </p>

        {error && (
          <div className="mt-5 rounded-lg border border-negative/30 bg-negative-soft px-3 py-2.5 text-sm text-negative">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={`h-10 w-full rounded-lg border bg-raised px-3 text-sm text-ink-primary transition-colors duration-150 focus:outline-none ${
                errors.email ? 'border-negative' : 'border-hairline focus:border-hairline-strong'
              }`}
            />
            {errors.email && <p className="mt-1 text-xs text-negative">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`h-10 w-full rounded-lg border bg-raised px-3 text-sm text-ink-primary transition-colors duration-150 focus:outline-none ${
                errors.password ? 'border-negative' : 'border-hairline focus:border-hairline-strong'
              }`}
            />
            {errors.password && <p className="mt-1 text-xs text-negative">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full cursor-pointer rounded-lg bg-ink-primary px-4 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          No account yet?{' '}
          <Link to="/register" className="font-medium text-ink-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
