import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { fetchProductById } from '../services/api';
import { useCart } from '../context/CartContext';
import Loader from '../components/Loader';
import { formatINR, formatRating, getImageUrl } from '../utils/format';

const ProductDetailsPage = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetchProductById(id)
      .then(({ data }) => setProduct(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  if (loading) return <Loader />;
  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="text-xl font-medium text-ink-primary">Product not found</h1>
        <Link
          to="/products"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to products
        </Link>
      </div>
    );
  }

  const imageUrl = getImageUrl(product.image);
  const filledStars = Math.round(Number(product.rating) || 0);

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted"
      >
        <Link to="/" className="transition-colors duration-150 hover:text-ink-primary">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        <Link to="/products" className="transition-colors duration-150 hover:text-ink-primary">
          Products
        </Link>
        <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span className="truncate text-ink-secondary">{product.name}</span>
      </nav>

      <div className="grid items-start gap-10 md:grid-cols-2 lg:gap-12">
        {/* Image frame */}
        <div className="aspect-[4/3] overflow-hidden rounded-xl border border-hairline bg-card">
          <img
            src={imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Details */}
        <div className="flex flex-col gap-5">
          <div>
            <span className="inline-flex rounded-md border border-hairline bg-raised px-2 py-0.5 text-xs text-ink-secondary">
              {product.category}
            </span>
            <h1 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-ink-primary">
              {product.name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-4 w-4 ${
                    n <= filledStars
                      ? 'fill-accent text-accent'
                      : 'text-raised-hover'
                  }`}
                  strokeWidth={1.5}
                />
              ))}
            </div>
            <span className="font-mono text-sm tabular-nums text-ink-secondary">
              {formatRating(product.rating)} / 5.0
            </span>
          </div>

          <p className="max-w-lg text-[15px] leading-relaxed text-ink-secondary">
            {product.description}
          </p>

          <p className="font-mono text-3xl font-medium tabular-nums text-ink-primary">
            {formatINR(product.price)}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={added}
              className={`inline-flex h-11 min-w-[180px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] ${
                added
                  ? 'border border-positive/30 bg-positive-soft text-positive'
                  : 'bg-ink-primary text-bg hover:bg-white'
              }`}
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.75} />
                  Added to cart
                </>
              ) : (
                'Add to cart'
              )}
            </button>
            <Link
              to="/cart"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-hairline bg-card px-5 text-sm font-medium text-ink-primary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised"
            >
              View cart
            </Link>
          </div>

          <ul className="mt-2 grid gap-3 border-t border-hairline pt-6 text-sm text-ink-secondary sm:grid-cols-3">
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>Free shipping</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>1-year warranty</span>
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>Easy returns</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsPage;
