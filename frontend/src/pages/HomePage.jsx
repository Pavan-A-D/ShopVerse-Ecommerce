import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Backpack,
  Cpu,
  Dumbbell,
  Footprints,
  Home,
  Shirt,
  Tag,
} from 'lucide-react';
import { fetchProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import { formatINR, getImageUrl } from '../utils/format';

const CATEGORY_ICONS = {
  Sports: Dumbbell,
  Electronics: Cpu,
  Clothing: Shirt,
  Accessories: Backpack,
  Footwear: Footprints,
  Home: Home,
};

const HomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts()
      .then(({ data }) => setProducts(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const featured = [...products].sort((a, b) => b.rating - a.rating).slice(0, 4);
  const categories = [...new Set(products.map((p) => p.category))];

  if (loading) return <Loader />;

  return (
    <div className="page-enter">
      {/* Hero — asymmetric split with real product photography */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h1 className="text-[40px] font-medium leading-[1.06] tracking-[-0.03em] text-ink-primary sm:text-[52px]">
              Everyday goods, priced plainly
            </h1>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-secondary">
              Electronics, clothing, footwear, sports gear, accessories, and home essentials. Every order ships free with a 1-year warranty and easy returns.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
              >
                Browse products
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <a
                href="#categories"
                className="inline-flex h-11 items-center rounded-lg border border-hairline bg-card px-5 text-sm font-medium text-ink-primary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised"
              >
                Categories
              </a>
            </div>
            <dl className="mt-10 grid max-w-sm grid-cols-3 gap-4 border-t border-hairline pt-6">
              <div>
                <dt className="text-xs text-ink-muted">Catalog</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-ink-primary">
                  {products.length} items
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Categories</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-ink-primary">
                  {categories.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Shipping</dt>
                <dd className="mt-1 font-mono text-sm text-ink-primary">Free</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {featured.map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${item.id}`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-hairline bg-card transition-colors duration-150 hover:border-hairline-strong"
                >
                  <img
                    src={getImageUrl(item.image)}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 sm:p-4">
                    <div className="flex items-end justify-between gap-2">
                      <span className="truncate text-sm font-medium text-white">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-white/90">
                        {formatINR(item.price)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="mx-auto max-w-7xl border-t border-hairline px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
            Shop by category
          </h2>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {categories.length} groups
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] || Tag;
            const count = products.filter((p) => p.category === cat).length;
            return (
              <Link
                to={`/products?category=${encodeURIComponent(cat)}`}
                key={cat}
                className="group flex flex-col gap-4 rounded-xl border border-hairline bg-card p-4 transition-colors duration-150 hover:border-hairline-strong hover:bg-raised"
              >
                <Icon
                  className="h-[18px] w-[18px] text-ink-secondary transition-colors duration-150 group-hover:text-ink-primary"
                  strokeWidth={1.5}
                />
                <div>
                  <h3 className="text-sm font-medium text-ink-primary">{cat}</h3>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-ink-muted">
                    {count} {count === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl border-t border-hairline px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
            Highest rated
          </h2>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
          >
            View all
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-8 border-t border-hairline bg-bg-deep">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-primary text-bg">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                <rect x="2.5" y="4.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5.5 4.5V3.5a2.5 2.5 0 0 1 5 0v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-sm font-medium text-ink-primary">ShopVerse</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-ink-muted">
            <Link to="/products" className="transition-colors duration-150 hover:text-ink-primary">
              Products
            </Link>
            <Link to="/cart" className="transition-colors duration-150 hover:text-ink-primary">
              Cart
            </Link>
            <Link to="/orders" className="transition-colors duration-150 hover:text-ink-primary">
              Orders
            </Link>
            <span className="font-mono text-xs">© 2026 ShopVerse</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
