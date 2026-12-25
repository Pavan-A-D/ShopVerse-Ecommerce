import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ChevronDown, ChevronUp, Plus, Star, X } from 'lucide-react';
import {
  fetchProducts,
  fetchLowStockProducts,
  fetchAllOrders,
  updateOrderStatusAPI,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import { formatINR, formatRating, getImageUrl } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  price: '',
  category: '',
  rating: '',
  stock: '0',
  lowStockThreshold: '5',
  description: '',
  image: null,
};

const NEXT_STATUS_ACTIONS = {
  Pending: [
    { status: 'Confirmed', label: 'Confirm', primary: true },
    { status: 'Cancelled', label: 'Cancel', primary: false },
  ],
  Confirmed: [
    { status: 'Shipped', label: 'Mark shipped', primary: true },
    { status: 'Cancelled', label: 'Cancel', primary: false },
  ],
  Shipped: [{ status: 'Delivered', label: 'Mark delivered', primary: true }],
  Delivered: [],
  Cancelled: [],
};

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

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stockFilter, setStockFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    try {
      const [allRes, lowRes, ordersRes] = await Promise.all([
        fetchProducts(),
        fetchLowStockProducts(),
        fetchAllOrders(),
      ]);
      setProducts(allRes.data);
      setLowStockItems(lowRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'admin') {
      navigate('/');
      return;
    }
    let active = true;
    Promise.all([fetchProducts(), fetchLowStockProducts(), fetchAllOrders()])
      .then(([allRes, lowRes, ordersRes]) => {
        if (!active) return;
        setProducts(allRes.data);
        setLowStockItems(lowRes.data);
        setOrders(ordersRes.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load admin data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, navigate]);

  const filteredProducts = useMemo(() => {
    if (stockFilter === 'out') {
      return products.filter((p) => Number(p.stock ?? 0) <= 0);
    }
    if (stockFilter === 'low') {
      return products.filter((p) => {
        const stock = Number(p.stock ?? 0);
        const threshold = Number(p.lowStockThreshold ?? 5);
        return stock <= threshold;
      });
    }
    return products;
  }, [products, stockFilter]);

  const outCount = useMemo(
    () => products.filter((p) => Number(p.stock ?? 0) <= 0).length,
    [products]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const handleInputChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleImageChange = (e) =>
    setFormData({ ...formData, image: e.target.files[0] });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      setSuccess(null);
      const data = new FormData();
      data.append('name', formData.name);
      data.append('price', formData.price);
      data.append('category', formData.category);
      data.append('rating', formData.rating);
      data.append('stock', formData.stock);
      data.append('lowStockThreshold', formData.lowStockThreshold);
      data.append('description', formData.description);
      if (formData.image) data.append('image', formData.image);

      if (editingId) {
        await updateProduct(editingId, data);
        setSuccess('Product updated');
      } else {
        await createProduct(data);
        setSuccess('Product added');
      }
      setFormData(EMPTY_FORM);
      setShowForm(false);
      setEditingId(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      price: product.price,
      category: product.category,
      rating: product.rating,
      stock: String(product.stock ?? 0),
      lowStockThreshold: String(product.lowStockThreshold ?? 5),
      description: product.description,
      image: null,
    });
    setEditingId(product.id);
    setShowForm(true);
    setSection('catalog');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this product?')) {
      try {
        setError(null);
        await deleteProduct(id);
        setSuccess('Product deleted');
        loadData();
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete product');
      }
    }
  };

  const handleCancel = () => {
    setFormData(EMPTY_FORM);
    setShowForm(false);
    setEditingId(null);
    setError(null);
  };

  const handleStatusUpdate = async (orderId, nextStatus) => {
    setUpdatingOrderId(orderId);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await updateOrderStatusAPI(
        orderId,
        nextStatus,
        nextStatus === 'Cancelled' ? 'Cancelled by admin' : `Marked ${nextStatus.toLowerCase()}`
      );
      setOrders((prev) =>
        prev.map((o) => ((o.id || o._id) === (data.id || data._id) ? data : o))
      );
      setSuccess(`Order #${orderId.toString().slice(-8).toUpperCase()} moved to ${nextStatus}`);
      if (nextStatus === 'Cancelled') {
        // Refresh catalog stock after admin cancellation restores inventory
        const [allRes, lowRes] = await Promise.all([
          fetchProducts(),
          fetchLowStockProducts(),
        ]);
        setProducts(allRes.data);
        setLowStockItems(lowRes.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (loading) return <Loader />;

  const inputClass =
    'h-10 w-full rounded-lg border border-hairline bg-raised px-3 text-sm text-ink-primary placeholder-ink-muted transition-colors duration-150 focus:border-hairline-strong focus:outline-none';

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header + primary section switch */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink-primary">
            Admin
          </h1>
          <div className="mt-4 inline-flex rounded-lg border border-hairline bg-card p-1">
            {[
              { id: 'catalog', label: 'Catalog', count: products.length },
              { id: 'orders', label: 'Orders', count: orders.length },
            ].map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSection(tab.id)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-raised text-ink-primary'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {section === 'catalog' && (
          <button
            onClick={() => {
              if (showForm) handleCancel();
              else setShowForm(true);
            }}
            className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150 active:scale-[0.98] ${
              showForm
                ? 'border border-hairline bg-card text-ink-secondary hover:border-hairline-strong hover:text-ink-primary'
                : 'bg-ink-primary text-bg hover:bg-white'
            }`}
          >
            {showForm ? (
              <>
                <X className="h-4 w-4" strokeWidth={1.5} />
                Cancel
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                Add product
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-negative/30 bg-negative-soft px-4 py-3 text-sm text-negative">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 rounded-xl border border-positive/25 bg-positive-soft px-4 py-3 text-sm text-positive">
          {success}
        </div>
      )}

      {section === 'catalog' ? (
        <>
          {/* Low-stock alert strip */}
          {lowStockItems.length > 0 && (
            <section className="mb-6 rounded-xl border border-warning/25 bg-warning-soft px-4 py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" strokeWidth={1.5} />
                  <div>
                    <p className="text-sm font-medium text-ink-primary">
                      {lowStockItems.length}{' '}
                      {lowStockItems.length === 1 ? 'product needs' : 'products need'} restocking
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {lowStockItems
                        .slice(0, 5)
                        .map((item) => `${item.name} (${item.stock})`)
                        .join(' · ')}
                      {lowStockItems.length > 5 ? ` · +${lowStockItems.length - 5} more` : ''}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
                  className="h-8 cursor-pointer rounded-lg border border-warning/30 bg-card px-3 text-xs font-medium text-ink-primary transition-colors duration-150 hover:bg-raised"
                >
                  {stockFilter === 'low' ? 'Show all' : 'Filter low stock'}
                </button>
              </div>
            </section>
          )}

          {showForm && (
            <section className="mb-8 rounded-xl border border-hairline bg-card p-6">
              <h2 className="mb-5 text-base font-medium text-ink-primary">
                {editingId ? 'Edit product' : 'New product'}
              </h2>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="p-name" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Name
                  </label>
                  <input id="p-name" type="text" name="name" value={formData.name} onChange={handleInputChange} required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="p-price" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Price (INR)
                  </label>
                  <input id="p-price" type="number" name="price" min="0" value={formData.price} onChange={handleInputChange} required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="p-category" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Category
                  </label>
                  <input id="p-category" type="text" name="category" value={formData.category} onChange={handleInputChange} required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="p-rating" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Rating (0–5)
                  </label>
                  <input id="p-rating" type="number" name="rating" value={formData.rating} onChange={handleInputChange} min="0" max="5" step="0.1" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="p-stock" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Stock
                  </label>
                  <input id="p-stock" type="number" name="stock" min="0" step="1" value={formData.stock} onChange={handleInputChange} required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="p-threshold" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Low-stock warning threshold
                  </label>
                  <input id="p-threshold" type="number" name="lowStockThreshold" min="0" step="1" value={formData.lowStockThreshold} onChange={handleInputChange} className={inputClass} />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="p-image" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Image
                  </label>
                  <input
                    id="p-image"
                    type="file"
                    name="image"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="w-full rounded-lg border border-hairline bg-raised px-3 py-2 text-sm text-ink-secondary file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-hairline file:bg-card file:px-3 file:py-1 file:text-xs file:font-medium file:text-ink-primary hover:file:bg-raised-hover"
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="p-desc" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Description
                  </label>
                  <textarea
                    id="p-desc"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="3"
                    className="w-full rounded-lg border border-hairline bg-raised px-3 py-2 text-sm text-ink-primary transition-colors duration-150 focus:border-hairline-strong focus:outline-none"
                  />
                </div>
                <div className="flex gap-3 pt-1 md:col-span-2">
                  <button
                    type="submit"
                    className="h-10 cursor-pointer rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98]"
                  >
                    {editingId ? 'Save changes' : 'Add product'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="h-10 cursor-pointer rounded-lg border border-hairline px-5 text-sm text-ink-secondary transition-colors duration-150 hover:border-hairline-strong hover:bg-raised hover:text-ink-primary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Stock filter tabs */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All', count: products.length },
              { id: 'low', label: 'Low stock', count: lowStockItems.length },
              { id: 'out', label: 'Out of stock', count: outCount },
            ].map((tab) => {
              const active = stockFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStockFilter(tab.id)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'border-hairline-strong bg-raised text-ink-primary'
                      : 'border-hairline bg-card text-ink-secondary hover:bg-raised/60 hover:text-ink-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-ink-muted">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto rounded-xl border border-hairline bg-card">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="border-b border-hairline text-xs font-medium text-ink-muted">
                  <th className="px-5 py-3 text-left">Product</th>
                  <th className="px-5 py-3 text-left">Category</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">Stock</th>
                  <th className="px-5 py-3 text-right">Rating</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-12 text-center text-sm text-ink-muted">
                      No products match this filter
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const stock = Number(product.stock ?? 0);
                    const threshold = Number(product.lowStockThreshold ?? 5);
                    const isOut = stock <= 0;
                    const isLow = !isOut && stock <= threshold;

                    return (
                      <tr
                        key={product.id}
                        className="border-t border-hairline transition-colors duration-150 first:border-t-0 hover:bg-raised/40"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={getImageUrl(product.image)}
                              alt={product.name}
                              className="h-9 w-9 shrink-0 rounded-md border border-hairline bg-raised object-cover"
                            />
                            <span className="text-sm font-medium text-ink-primary">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm text-ink-secondary">
                          {product.category}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-sm tabular-nums text-ink-primary">
                          {formatINR(product.price)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="inline-flex items-center justify-end gap-2">
                            {isOut ? (
                              <span className="rounded-md border border-negative/25 bg-negative-soft px-2 py-0.5 text-[11px] font-medium text-negative">
                                Out
                              </span>
                            ) : isLow ? (
                              <span className="rounded-md border border-warning/25 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                                Low
                              </span>
                            ) : null}
                            <span
                              className={`font-mono text-sm tabular-nums ${
                                isOut
                                  ? 'text-negative'
                                  : isLow
                                    ? 'text-warning'
                                    : 'text-ink-primary'
                              }`}
                            >
                              {stock}
                            </span>
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="inline-flex items-center justify-end gap-1 font-mono text-sm tabular-nums text-ink-secondary">
                            <Star className="h-3 w-3 fill-accent text-accent" strokeWidth={1.5} />
                            {formatRating(product.rating)}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleEdit(product)}
                              className="h-8 cursor-pointer rounded-md px-2.5 text-sm text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(product.id)}
                              className="h-8 cursor-pointer rounded-md px-2.5 text-sm text-ink-muted transition-colors duration-150 hover:bg-negative-soft hover:text-negative"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          {/* Order status filter tabs */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {['all', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map(
              (status) => {
                const count =
                  status === 'all'
                    ? orders.length
                    : orders.filter((o) => o.status === status).length;
                const active = orderFilter === status;
                return (
                  <button
                    key={status}
                    onClick={() => setOrderFilter(status)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'border-hairline-strong bg-raised text-ink-primary'
                        : 'border-hairline bg-card text-ink-secondary hover:bg-raised/60 hover:text-ink-primary'
                    }`}
                  >
                    <span>{status === 'all' ? 'All' : status}</span>
                    <span className="font-mono tabular-nums text-ink-muted">{count}</span>
                  </button>
                );
              }
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-card px-6 py-12 text-center text-sm text-ink-muted">
              No orders match this status
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const orderId = order.id || order._id;
                const badgeClass = STATUS_STYLE[order.status] || STATUS_STYLE.Pending;
                const actions = NEXT_STATUS_ACTIONS[order.status] || [];
                const isUpdating = updatingOrderId === orderId;
                const isExpanded = expandedOrderId === orderId;
                const history = order.statusHistory || [];

                return (
                  <article
                    key={orderId}
                    className="overflow-hidden rounded-xl border border-hairline bg-card"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div className="flex flex-wrap items-center gap-6">
                        <div>
                          <p className="text-xs text-ink-muted">Order</p>
                          <p className="mt-0.5 font-mono text-sm tabular-nums text-ink-primary">
                            #{orderId.toString().slice(-8).toUpperCase()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Customer</p>
                          <p className="mt-0.5 text-sm text-ink-primary">
                            {order.userId?.name || order.address?.fullName || 'Unknown'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Items</p>
                          <p className="mt-0.5 font-mono text-sm tabular-nums text-ink-secondary">
                            {order.items.reduce((s, i) => s + i.quantity, 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Total</p>
                          <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink-primary">
                            {formatINR(order.totalAmount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-ink-muted">Status</p>
                          <span
                            className={`mt-0.5 inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${badgeClass}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {actions.map((action) => (
                          <button
                            key={action.status}
                            disabled={isUpdating}
                            onClick={() => handleStatusUpdate(orderId, action.status)}
                            className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
                              action.primary
                                ? 'bg-ink-primary text-bg hover:bg-white'
                                : 'border border-hairline text-ink-secondary hover:border-negative/40 hover:bg-negative-soft hover:text-negative'
                            }`}
                          >
                            {action.label}
                          </button>
                        ))}
                        {history.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : orderId)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-hairline px-2.5 text-xs text-ink-secondary transition-colors duration-150 hover:bg-raised hover:text-ink-primary"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                                Hide
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                                History
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && history.length > 0 && (
                      <div className="border-t border-hairline bg-bg/60 px-5 py-4">
                        <ol className="space-y-2">
                          {[...history].reverse().map((entry, idx) => (
                            <li
                              key={idx}
                              className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                            >
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="font-medium text-ink-primary">
                                  {entry.status}
                                </span>
                                {entry.changedBy?.name && (
                                  <span className="text-ink-muted">
                                    by {entry.changedBy.name}
                                  </span>
                                )}
                                {entry.note && (
                                  <span className="text-ink-secondary">
                                    — {entry.note}
                                  </span>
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
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
