import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Plus, Star, X } from 'lucide-react';
import {
  fetchProducts,
  fetchLowStockProducts,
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

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [stockFilter, setStockFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const loadProducts = useCallback(async () => {
    try {
      const [allRes, lowRes] = await Promise.all([
        fetchProducts(),
        fetchLowStockProducts(),
      ]);
      setProducts(allRes.data);
      setLowStockItems(lowRes.data);
    } catch {
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProducts(), fetchLowStockProducts()])
      .then(([allRes, lowRes]) => {
        if (!active) return;
        setProducts(allRes.data);
        setLowStockItems(lowRes.data);
      })
      .catch(() => {
        if (active) setError('Failed to load products');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && user.role !== 'admin') navigate('/');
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
      loadProducts();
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
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this product?')) {
      try {
        setError(null);
        await deleteProduct(id);
        setSuccess('Product deleted');
        loadProducts();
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

  if (loading) return <Loader />;

  const inputClass =
    'h-10 w-full rounded-lg border border-hairline bg-raised px-3 text-sm text-ink-primary placeholder-ink-muted transition-colors duration-150 focus:border-hairline-strong focus:outline-none';

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] text-ink-primary">
            Catalog
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-muted">
            {products.length} {products.length === 1 ? 'product' : 'products'}
          </p>
        </div>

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
      </div>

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

      {/* Filter tabs */}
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
    </div>
  );
};

export default AdminDashboard;
