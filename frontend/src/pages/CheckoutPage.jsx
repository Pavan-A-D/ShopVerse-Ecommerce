import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, Smartphone } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { placeOrderAPI } from '../services/api';
import { formatINR, getImageUrl } from '../utils/format';

const Field = ({ label, name, type = 'text', value, onChange, error }) => (
  <div>
    <label htmlFor={name} className="mb-1.5 block text-xs font-medium text-ink-secondary">
      {label}
    </label>
    <input
      id={name}
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      className={`h-10 w-full rounded-lg border bg-raised px-3 text-sm text-ink-primary transition-colors duration-150 focus:outline-none ${
        error
          ? 'border-negative'
          : 'border-hairline focus:border-hairline-strong'
      }`}
    />
    {error && <p className="mt-1 text-xs text-negative">{error}</p>}
  </div>
);

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI', Icon: Smartphone },
  { id: 'card', label: 'Card', Icon: CreditCard },
  { id: 'cod', label: 'Cash on delivery', Icon: Banknote },
];

const CheckoutPage = () => {
  const { cartItems, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
  });
  const [payment, setPayment] = useState('upi');
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [apiError, setApiError] = useState(null);

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Required';
    if (!form.email.trim()) e.email = 'Required';
    if (!form.address.trim()) e.address = 'Required';
    if (!form.city.trim()) e.city = 'Required';
    if (!form.state.trim()) e.state = 'Required';
    if (!form.pincode.trim()) e.pincode = 'Required';
    if (!form.phone.trim()) e.phone = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setPlacing(true);
    setApiError(null);
    try {
      const orderData = {
        items: cartItems.map((item) => ({
          productId: item.id || item._id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        totalAmount: totalPrice,
        address: {
          fullName: form.fullName,
          phone: form.phone,
          street: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
      };
      await placeOrderAPI(orderData);
      clearCart();
      navigate('/orders', { state: { orderPlaced: true } });
    } catch (err) {
      setApiError(err.response?.data?.message || 'Failed to place order. Try again.');
    } finally {
      setPlacing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="text-xl font-medium text-ink-primary">No items to check out</h1>
        <button
          onClick={() => navigate('/products')}
          className="mt-4 cursor-pointer text-sm text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
        >
          Browse products
        </button>
      </div>
    );
  }

  const tax = Math.round(totalPrice * 0.18);
  const grandTotal = totalPrice + tax;

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-medium tracking-[-0.02em] text-ink-primary">
        Checkout
      </h1>

      {apiError && (
        <div className="mb-6 rounded-xl border border-negative/30 bg-negative-soft px-4 py-3 text-sm text-negative">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid items-start gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Shipping address */}
            <section className="rounded-xl border border-hairline bg-card p-6">
              <h2 className="mb-5 text-base font-medium text-ink-primary">
                Shipping address
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} />
                <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
                <div className="sm:col-span-2">
                  <Field label="Address" name="address" value={form.address} onChange={handleChange} error={errors.address} />
                </div>
                <Field label="City" name="city" value={form.city} onChange={handleChange} error={errors.city} />
                <Field label="State" name="state" value={form.state} onChange={handleChange} error={errors.state} />
                <Field label="PIN code" name="pincode" value={form.pincode} onChange={handleChange} error={errors.pincode} />
                <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
              </div>
            </section>

            {/* Payment method */}
            <section className="rounded-xl border border-hairline bg-card p-6">
              <h2 className="mb-5 text-base font-medium text-ink-primary">
                Payment method
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PAYMENT_OPTIONS.map(({ id, label, Icon }) => {
                  const active = payment === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPayment(id)}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors duration-150 ${
                        active
                          ? 'border-ink-primary/40 bg-raised text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'border-hairline bg-bg text-ink-secondary hover:border-hairline-strong hover:text-ink-primary'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span className="text-sm font-medium">{label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="rounded-xl border border-hairline bg-card p-6 lg:sticky lg:top-24">
            <h2 className="text-base font-medium text-ink-primary">Order summary</h2>
            <div className="mt-4 max-h-56 space-y-3 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.id || item._id} className="flex items-center gap-3">
                  <img
                    src={getImageUrl(item.image)}
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-hairline bg-raised object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm text-ink-primary">{item.name}</p>
                    <p className="font-mono text-xs tabular-nums text-ink-muted">
                      Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-sm tabular-nums text-ink-primary">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-hairline pt-4 text-sm">
              <div className="flex items-center justify-between text-ink-secondary">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums text-ink-primary">{formatINR(totalPrice)}</dd>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <dt>Shipping</dt>
                <dd className="font-mono text-positive">Free</dd>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <dt>GST (18%)</dt>
                <dd className="font-mono tabular-nums text-ink-primary">{formatINR(tax)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-3 text-[15px] font-medium text-ink-primary">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">{formatINR(grandTotal)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={placing}
              className="mt-6 h-11 w-full cursor-pointer rounded-lg bg-ink-primary px-5 text-sm font-medium text-bg transition-colors duration-150 hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {placing ? 'Placing order…' : 'Place order'}
            </button>
          </aside>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
