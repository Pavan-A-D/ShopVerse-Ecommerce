import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, formatRating, getImageUrl } from '../utils/format';

const ProductCard = ({ product }) => {
  const { cartItems, addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const imageUrl = getImageUrl(product.image);

  const stock = Number(product.stock ?? 0);
  const threshold = Number(product.lowStockThreshold ?? 5);
  const cartQty = cartItems.find((item) => item.id === product.id)?.quantity || 0;
  const outOfStock = stock <= 0;
  const lowStock = !outOfStock && stock <= threshold;
  const atMax = !outOfStock && cartQty >= stock;
  const disabled = outOfStock || atMax;

  const handleAdd = () => {
    if (disabled) return;
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-hairline bg-card transition-colors duration-150 hover:border-hairline-strong">
      <Link
        to={`/products/${product.id}`}
        className="block aspect-[4/3] overflow-hidden border-b border-hairline bg-raised"
      >
        <img
          src={imageUrl}
          alt={product.name}
          className={`h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            outOfStock ? 'opacity-60' : 'group-hover:scale-[1.02]'
          }`}
          loading="lazy"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-ink-muted">{product.category}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums text-ink-secondary">
            <Star className="h-3 w-3 fill-accent text-accent" strokeWidth={1.5} />
            {formatRating(product.rating)}
          </span>
        </div>

        <div>
          <Link to={`/products/${product.id}`}>
            <h3 className="line-clamp-1 text-[15px] font-medium leading-snug text-ink-primary transition-colors duration-150 group-hover:text-white">
              {product.name}
            </h3>
          </Link>
          {outOfStock ? (
            <p className="mt-1 text-xs text-negative">Out of stock</p>
          ) : lowStock ? (
            <p className="mt-1 font-mono text-xs tabular-nums text-warning">
              Only {stock} left
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-hairline pt-3">
          <span className="font-mono text-[15px] font-medium tabular-nums text-ink-primary">
            {formatINR(product.price)}
          </span>
          <button
            onClick={handleAdd}
            disabled={disabled}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-[background-color,border-color,color,transform] duration-150 ${
              outOfStock
                ? 'cursor-not-allowed border-hairline bg-bg text-ink-muted'
                : added
                  ? 'cursor-pointer border-positive/30 bg-positive-soft text-positive'
                  : atMax
                    ? 'cursor-not-allowed border-hairline bg-raised/60 text-ink-muted'
                    : 'cursor-pointer border-hairline bg-raised text-ink-primary hover:border-hairline-strong hover:bg-raised-hover active:scale-[0.98]'
            }`}
          >
            {outOfStock ? (
              'Out of stock'
            ) : added ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                Added
              </>
            ) : atMax ? (
              'Max in cart'
            ) : (
              'Add to cart'
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
