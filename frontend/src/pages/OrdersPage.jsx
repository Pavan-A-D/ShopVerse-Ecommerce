import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Loader2, Package } from 'lucide-react';
import { fetchOrders, cancelOrderAPI } from '../services/api';
import Loader from '../components/Loader';
import { formatINR, getImageUrl } from '../utils/format';

const STATUS_STYLE = {
  Delivered: 'border-positive/25 bg-positive-soft text-positive',
  Shipped: 'border-info/25 bg-info-soft text-info',
  Cancelled: 'border-negative/25 bg-negative-soft text-negative',
  Pending: 'border-warning/25 bg-warning-soft text-warning',
  Processing: 'border-warning/25 bg-warning-soft text-warning',
};

const OrdersPage = () => {
  const location = useLocation();
  const orderPlaced = location.state?.orderPlaced;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    fetchOrders()
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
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
            {orderPlaced ? 'Refresh this page in a moment to view tracking' : 'Orders placed in checkout will show up here'}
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
            const canCancel = ['Pending', 'Processing'].includes(order.status);
            const isCancelling = cancellingId === orderId;
            const badgeClass = STATUS_STYLE[order.status] || STATUS_STYLE.Pending;

            return (
              <article
                key={orderId}
                className="overflow-hidden rounded-xl border border-hairline bg-card"
              >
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

                {canCancel && (
                  <div className="flex justify-end border-t border-hairline px-5 py-3">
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
