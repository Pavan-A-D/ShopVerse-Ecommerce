import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { fetchProducts } from '../services/api';
import { formatINR, getImageUrl } from '../utils/format';

const CartPage = () => {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    syncCartProducts,
    clearCart,
    totalPrice,
  } = useCart();

  // Keep stock & prices fresh against the backend catalog
  useEffect(() => {
    if (cartItems.length === 0) return;
    let active = true;
    fetchProducts()
      .then(({ data }) => {
        if (active) syncCartProducts(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cartItems.length, syncCartProducts]);

  if (cartItems.length === 0) {
    return (
      <div className="page-enter mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-card text-ink-muted">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <h1 className="text-xl font-medium text-ink-primary">Your cart is empty</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Add items from the catalog to check out
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
          >
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  const hasStockIssue = cartItems.some((item) => {
    if (item.stock === undefined || item.stock === null) return false;
    const stock = Number(item.stock);
    return stock <= 0 || item.quantity > stock;
  });

  const itemCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const tax = Math.round(totalPrice * 0.18);
  const grandTotal = totalPrice + tax;

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink-primary">
            Cart
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-muted">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>
        <button
          onClick={clearCart}
          className="cursor-pointer text-sm text-ink-muted transition-colors duration-150 hover:text-negative"
        >
          Clear cart
        </button>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-3">
        {/* Line items */}
        <div className="overflow-hidden rounded-xl border border-hairline bg-card lg:col-span-2">
          {cartItems.map((item, idx) => {
            const hasStock = item.stock !== undefined && item.stock !== null;
            const stock = hasStock ? Number(item.stock) : null;
            const threshold = Number(item.lowStockThreshold ?? 5);
            const outOfStock = stock !== null && stock <= 0;
            const overStock = stock !== null && stock > 0 && item.quantity > stock;
            const atMax = stock !== null && item.quantity >= stock;
            const lowStock = stock !== null && stock > 0 && stock <= threshold;

            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap ${
                  idx > 0 ? 'border-t border-hairline' : ''
                }`}
              >
                <Link
                  to={`/products/${item.id}`}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-hairline bg-raised"
                >
                  <img
                    src={getImageUrl(item.image)}
                    alt={item.name}
                    className={`h-full w-full object-cover ${outOfStock ? 'opacity-60' : ''}`}
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${item.id}`}
                    className="line-clamp-1 text-[15px] font-medium text-ink-primary transition-colors duration-150 hover:text-white"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">{item.category}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm tabular-nums text-ink-secondary">
                      {formatINR(item.price)}
                    </span>
                    {outOfStock ? (
                      <span className="text-xs text-negative">Out of stock</span>
                    ) : overStock ? (
                      <span className="font-mono text-xs tabular-nums text-negative">
                        Only {stock} available
                      </span>
                    ) : lowStock ? (
                      <span className="font-mono text-xs tabular-nums text-warning">
                        Only {stock} left
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-hairline bg-raised p-1">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-secondary transition-colors duration-150 hover:bg-raised-hover hover:text-ink-primary"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <span className="w-7 text-center font-mono text-sm tabular-nums text-ink-primary">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    disabled={atMax}
                    aria-label={`Increase quantity of ${item.name}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-150 ${
                      atMax
                        ? 'cursor-not-allowed text-ink-muted/50'
                        : 'cursor-pointer text-ink-secondary hover:bg-raised-hover hover:text-ink-primary'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                <p className="hidden w-24 text-right font-mono text-sm font-medium tabular-nums text-ink-primary sm:block">
                  {formatINR(item.price * item.quantity)}
                </p>

                <button
                  onClick={() => removeFromCart(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-negative-soft hover:text-negative"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Receipt summary */}
        <aside className="rounded-xl border border-hairline bg-card p-6 lg:sticky lg:top-24">
          <h2 className="text-base font-medium text-ink-primary">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between text-ink-secondary">
              <dt>Subtotal ({itemCount})</dt>
              <dd className="font-mono tabular-nums text-ink-primary">
                {formatINR(totalPrice)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-ink-secondary">
              <dt>Shipping</dt>
              <dd className="font-mono text-positive">Free</dd>
            </div>
            <div className="flex items-center justify-between text-ink-secondary">
              <dt>GST (18%)</dt>
              <dd className="font-mono tabular-nums text-ink-primary">
                {formatINR(tax)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-hairline pt-3 text-[15px] font-medium text-ink-primary">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatINR(grandTotal)}</dd>
            </div>
          </dl>

          {hasStockIssue ? (
            <>
              <button
                type="button"
                disabled
                className="mt-6 inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-lg border border-hairline bg-raised px-5 text-sm font-medium text-ink-muted"
              >
                Adjust stock to continue
              </button>
              <p className="mt-2.5 text-center text-xs text-negative">
                Remove out-of-stock items or lower quantities to check out
              </p>
            </>
          ) : (
            <Link
              to="/checkout"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
            >
              Proceed to checkout
            </Link>
          )}

          <Link
            to="/products"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-sm text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default CartPage;
