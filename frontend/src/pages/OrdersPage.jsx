import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, Package } from 'lucide-react';
import { fetchOrders, cancelOrderAPI } from '../services/api';
import Loader from '../components/Loader';
import { formatINR, getImageUrl } from '../utils/format';

const STEPS = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];

const STATUS_STYLE = {
  Delivered: 'border-positive/25 bg-positive-soft text-positive',
  Shipped: 'border-info/25 bg-info-soft text-info',
  Confirmed: 'border-accent/30 bg-accent-soft text-accent',
  Cancelled: 'border-negative/25 bg-negative-soft text-negative',
  Pending: 'border-warning/25 bg-warning-soft text-warning',
};

const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const OrdersPage = () => {
  const location = useLocation();
  const orderPlaced = location.state?.orderPlaced;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchOrders()
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    setError(null);
    try {
      const { data } = await cancelOrderAPI(orderId);
      setOrders((prev) =>
        prev.map((o) => {
          const oid = (o.id || o._id)?.toString();
          const did = (data.id || data._id)?.toString();
          return oid === did ? data : o;
        })
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="page-enter mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink-primary">
          Orders
        </h1>
        <p className="mt-1 font-mono text-xs tabular-nums text-ink-muted">
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </p>
      </div>

      {orderPlaced && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-positive/25 bg-positive-soft px-4 py-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-positive" strokeWidth={1.5} />
          <div>
            <h2 className="text-sm font-medium text-positive">Order confirmed</h2>
            <p className="mt-0.5 text-sm text-ink-secondary">
              Your order has been recorded and will be prepared for shipping
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-negative/30 bg-negative-soft px-4 py-3 text-sm text-negative">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-card px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-raised text-ink-muted">
            <Package className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <h2 className="text-base font-medium text-ink-primary">
            {orderPlaced ? 'Order details will appear shortly' : 'No orders yet'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {orderPlaced
              ? 'Refresh this page in a moment to view tracking'
              : 'Orders placed in checkout will show up here'}
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderId = order.id || order._id;
            const canCancel = ['Pending', 'Confirmed'].includes(order.status);
            const isCancelling = cancellingId === orderId;
            const badgeClass = STATUS_STYLE[order.status] || STATUS_STYLE.Pending;
            const currentStep = STEPS.indexOf(order.status);
            const isExpanded = expandedId === orderId;
            const history = order.statusHistory || [];

            return (
              <article
                key={orderId}
                className="overflow-hidden rounded-xl border border-hairline bg-card"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline px-5 py-4">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <p className="text-xs text-ink-muted">Order ID</p>
                      <p className="mt-0.5 font-mono text-sm tabular-nums text-ink-primary">
                        #{orderId.toString().slice(-8).toUpperCase()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Date</p>
                      <p className="mt-0.5 font-mono text-sm tabular-nums text-ink-secondary">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Total</p>
                      <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink-primary">
                        {formatINR(order.totalAmount)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-medium ${badgeClass}`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Progress stepper */}
                {order.status !== 'Cancelled' && (
                  <div className="border-b border-hairline px-5 py-4">
                    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
                      {STEPS.map((step, idx) => {
                        const completed = currentStep > idx;
                        const active = currentStep === idx;
                        return (
                          <li key={step} className="flex flex-col gap-2">
                            <div
                              className={`h-1 rounded-sm transition-colors duration-150 ${
                                completed
                                  ? 'bg-ink-primary'
                                  : active
                                    ? 'bg-accent'
                                    : 'bg-raised-hover'
                              }`}
                            />
                            <span
                              className={`text-xs ${
                                active
                                  ? 'font-medium text-ink-primary'
                                  : completed
                                    ? 'text-ink-secondary'
                                    : 'text-ink-muted'
                              }`}
                            >
                              {step}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}

                {/* Items */}
                <div className="space-y-3 px-5 py-4">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <img
                        src={getImageUrl(item.image || item.productId?.image || '')}
                        alt={item.name || item.productId?.name || 'Product'}
                        className="h-10 w-10 shrink-0 rounded-lg border border-hairline bg-raised object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm text-ink-primary">
                          {item.name || item.productId?.name}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-ink-muted">
                          Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono text-sm tabular-nums text-ink-secondary">
                        {formatINR((item.price || item.productId?.price || 0) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Expandable status history */}
                {isExpanded && history.length > 0 && (
                  <div className="border-t border-hairline bg-bg/60 px-5 py-4">
                    <h3 className="mb-3 text-xs font-medium text-ink-muted">
                      Status history
                    </h3>
                    <ol className="space-y-2.5">
                      {[...history].reverse().map((entry, idx) => (
                        <li
                          key={idx}
                          className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-medium text-ink-primary">
                              {entry.status}
                            </span>
                            {entry.note && (
                              <span className="text-ink-secondary">{entry.note}</span>
                            )}
                          </div>
                          <span className="font-mono tabular-nums text-ink-muted">
                            {formatDateTime(entry.changedAt)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Footer actions */}
                {(canCancel || history.length > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3">
                    {history.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : orderId)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                            Hide history
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                            Status history ({history.length})
                          </>
                        )}
                      </button>
                    ) : (
                      <span />
                    )}

                    {canCancel && (
                      <button
                        id={`cancel-order-${orderId}`}
                        onClick={() => handleCancelOrder(orderId)}
                        disabled={isCancelling}
                        className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-hairline px-3 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:border-negative/40 hover:bg-negative-soft hover:text-negative disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isCancelling ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                            Cancelling…
                          </>
                        ) : (
                          'Cancel order'
                        )}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
