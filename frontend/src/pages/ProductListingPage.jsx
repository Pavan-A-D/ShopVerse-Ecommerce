import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { fetchProducts } from '../services/api';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import { formatINR } from '../utils/format';

const useDebounce = (value, delay) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

const ProductListingPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const category = searchParams.get('category') || '';
  const [maxPrice, setMaxPrice] = useState(null);
  const [sortBy, setSortBy] = useState('');

  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    fetchProducts()
      .then(({ data }) => setProducts(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const catalogMaxPrice = useMemo(() => {
    if (products.length === 0) return 20000;
    const highest = Math.max(...products.map((p) => Number(p.price) || 0));
    return Math.max(10000, Math.ceil(highest / 1000) * 1000);
  }, [products]);

  const activeMaxPrice = maxPrice ?? catalogMaxPrice;

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))],
    [products]
  );

  const filtered = useMemo(() => {
    let result = [...products];
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (category) result = result.filter((p) => p.category === category);
    result = result.filter((p) => p.price <= activeMaxPrice);
    if (sortBy === 'price-low') result.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-high') result.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') result.sort((a, b) => b.rating - a.rating);
    return result;
  }, [products, debouncedSearch, category, activeMaxPrice, sortBy]);

  const hasFilters = Boolean(search || category || sortBy || activeMaxPrice < catalogMaxPrice);

  const clearFilters = () => {
    setSearch('');
    setMaxPrice(null);
    setSortBy('');
    setSearchParams({});
  };

  if (loading) return <Loader />;

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header + search */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink-primary">
            Products
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-muted">
            {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
            className="h-10 w-full rounded-lg border border-hairline bg-card pl-9 pr-9 text-sm text-ink-primary placeholder-ink-muted transition-colors duration-150 focus:border-hairline-strong focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-ink-muted transition-colors duration-150 hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Single unified filter rail */}
        <aside className="shrink-0 lg:w-60">
          <div className="rounded-xl border border-hairline bg-card p-4 lg:sticky lg:top-24">
            {/* Categories */}
            <div>
              <h2 className="mb-2 px-2 text-xs font-medium text-ink-muted">
                Category
              </h2>
              <div className="space-y-0.5">
                <button
                  onClick={() => setSearchParams({})}
                  className={`flex h-9 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 text-sm transition-colors duration-150 ${
                    !category
                      ? 'border border-hairline-strong bg-raised font-medium text-ink-primary'
                      : 'border border-transparent text-ink-secondary hover:bg-raised/60 hover:text-ink-primary'
                  }`}
                >
                  <span>All</span>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {products.length}
                  </span>
                </button>
                {categories.map((cat) => {
                  const count = products.filter((p) => p.category === cat).length;
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSearchParams({ category: cat })}
                      className={`flex h-9 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 text-sm transition-colors duration-150 ${
                        active
                          ? 'border border-hairline-strong bg-raised font-medium text-ink-primary'
                          : 'border border-transparent text-ink-secondary hover:bg-raised/60 hover:text-ink-primary'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      <span className="font-mono text-xs tabular-nums text-ink-muted">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="my-5 border-t border-hairline" />

            {/* Max price */}
            <div className="px-2">
              <div className="mb-3 flex items-center justify-between text-xs">
                <label htmlFor="max-price" className="font-medium text-ink-muted">
                  Max price
                </label>
                <span className="font-mono tabular-nums text-ink-primary">
                  {formatINR(activeMaxPrice)}
                </span>
              </div>
              <input
                id="max-price"
                type="range"
                min="500"
                max={catalogMaxPrice}
                step="500"
                value={activeMaxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="graphite-range"
              />
              <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-ink-muted">
                <span>₹500</span>
                <span>{formatINR(catalogMaxPrice)}</span>
              </div>
            </div>

            <div className="my-5 border-t border-hairline" />

            {/* Sort */}
            <div className="px-2">
              <label htmlFor="sort-by" className="mb-2 block text-xs font-medium text-ink-muted">
                Sort by
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 w-full rounded-lg border border-hairline bg-raised px-2.5 text-sm text-ink-primary transition-colors duration-150 focus:border-hairline-strong focus:outline-none"
              >
                <option value="">Default</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Highest rated</option>
              </select>
            </div>

            {hasFilters && (
              <>
                <div className="my-5 border-t border-hairline" />
                <button
                  onClick={clearFilters}
                  className="h-9 w-full cursor-pointer rounded-lg border border-hairline px-3 text-sm text-ink-secondary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised hover:text-ink-primary"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        </aside>

        {/* Product grid */}
        <div className="min-w-0 flex-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-card px-6 py-20 text-center">
              <p className="text-base font-medium text-ink-primary">No matching products</p>
              <p className="mt-1 text-sm text-ink-muted">
                Adjust the search term or filters to see more items
              </p>
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-5 inline-flex h-9 cursor-pointer items-center rounded-lg border border-hairline bg-raised px-4 text-sm font-medium text-ink-primary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised-hover"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductListingPage;
