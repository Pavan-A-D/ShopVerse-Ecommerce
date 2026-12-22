import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }) =>
  `text-sm transition-colors duration-150 ${
    isActive
      ? 'text-ink-primary font-medium'
      : 'text-ink-secondary hover:text-ink-primary'
  }`;

const BrandMark = () => (
  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ink-primary text-bg">
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <rect x="2.5" y="4.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 4.5V3.5a2.5 2.5 0 0 1 5 0v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  </span>
);

const Navbar = () => {
  const { cartCount } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-hairline bg-bg-deep/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: brand + primary nav */}
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 text-ink-primary">
            <BrandMark />
            <span className="text-[16px] font-medium tracking-[-0.01em]">ShopVerse</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Products
            </NavLink>
            {user && (
              <NavLink to="/orders" className={navLinkClass}>
                Orders
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        {/* Right: cart + account */}
        <div className="hidden items-center gap-4 md:flex">
          <Link
            to="/cart"
            className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
            aria-label={`Cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.5} />
            <span className="font-mono text-[12px] tabular-nums text-ink-primary">
              {cartCount}
            </span>
          </Link>

          <div className="h-4 w-px bg-hairline" aria-hidden="true" />

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-ink-secondary">{user.name.split(' ')[0]}</span>
              <button
                onClick={handleLogout}
                className="h-9 cursor-pointer rounded-lg border border-hairline px-3 text-sm text-ink-secondary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised hover:text-ink-primary"
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex h-9 items-center rounded-lg bg-ink-primary px-4 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
            aria-label={`Cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
            <span className="font-mono text-[12px] tabular-nums text-ink-primary">
              {cartCount}
            </span>
          </Link>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
            ) : (
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-b border-hairline bg-bg-deep px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            <NavLink
              to="/"
              end
              onClick={() => setMenuOpen(false)}
              className="flex h-10 items-center rounded-lg px-3 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
            >
              Home
            </NavLink>
            <NavLink
              to="/products"
              onClick={() => setMenuOpen(false)}
              className="flex h-10 items-center rounded-lg px-3 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
            >
              Products
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to="/orders"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 items-center rounded-lg px-3 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
                >
                  Orders
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-10 items-center rounded-lg px-3 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
                  >
                    Admin
                  </NavLink>
                )}
                <div className="my-2 border-t border-hairline" />
                <div className="flex items-center justify-between px-3 py-1">
                  <span className="text-sm text-ink-muted">{user.name.split(' ')[0]}</span>
                  <button
                    onClick={handleLogout}
                    className="cursor-pointer text-sm text-negative transition-colors duration-150 hover:opacity-80"
                  >
                    Log out
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="my-2 border-t border-hairline" />
                <NavLink
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 items-center rounded-lg px-3 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
                >
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex h-10 items-center justify-center rounded-lg bg-ink-primary px-3 text-sm font-medium text-bg"
                >
                  Sign up
                </NavLink>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
