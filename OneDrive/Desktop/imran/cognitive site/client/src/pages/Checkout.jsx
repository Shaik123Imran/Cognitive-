import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../hooks/useCart';
import { useAnalytics } from '../context/AnalyticsContext';
import TLXModal from '../components/TLXModal';
import { usePageSnapshot } from '../hooks/usePageSnapshot';
import { useConsent } from '../context/ConsentContext';
import styles from './Checkout.module.css';

const TASK_CHECKOUT = 'checkout';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, loading: cartLoading, refreshCart } = useCart();
  const { trackTaskStart, trackTaskComplete, trackFormError } = useAnalytics();
  // Reduced fields: country is fixed for prototype; keep in payload but not shown to user.
  const [form, setForm] = useState({ fullName: '', address: '', city: '', state: '', postalCode: '', country: 'India' });
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [showTLX, setShowTLX] = useState(false);
  const [tlxOrderId, setTlxOrderId] = useState(null);
  const { captureAndSend } = usePageSnapshot();
  const { consent } = useConsent();

  useEffect(() => {
    trackTaskStart(TASK_CHECKOUT, 'Complete checkout');
    return () => trackTaskComplete(TASK_CHECKOUT, 'Complete checkout');
  }, [trackTaskStart, trackTaskComplete]);

  const validate = () => {
    const e = {};
    if (!form.fullName?.trim()) e.fullName = 'Name required';
    if (!form.address?.trim()) e.address = 'Address required';
    if (!form.city?.trim()) e.city = 'City required';
    if (!form.state?.trim()) e.state = 'State required';
    if (!form.postalCode?.trim()) e.postalCode = 'Postal code required';
    if (!form.country?.trim()) e.country = 'Country required';
    setErrors(e);
    Object.keys(e).forEach((k) => trackFormError(k, e[k]));
    return Object.keys(e).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validate()) return;
    setPlacing(true);
    try {
      const res = await api.post('/orders', { shippingAddress: form, paymentMethod: 'simulated' });
      refreshCart();
      // Capture checkout screenshot for overlay
      captureAndSend({ page: window.location.pathname, taskId: 'checkout' }).catch(() => {});
      if (consent?.analytics && consent?.nasaTlx) setShowTLX(true);
      setTlxOrderId(res.data._id);
    } catch (err) {
      setErrors({ submit: err.response?.data?.message || 'Order failed' });
    } finally {
      setPlacing(false);
    }
  };

  const handleTLXDone = () => {
    setShowTLX(false);
    if (tlxOrderId) navigate('/order-confirmation/' + tlxOrderId);
  };

  if (cartLoading) return <p className={styles.loading}>Loading…</p>;
  const items = cart?.items || [];
  if (items.length === 0 && !tlxOrderId) {
    navigate('/cart');
    return null;
  }

  const subtotal = items.reduce((s, i) => s + i.price * (i.qty || 0), 0);
  const shipping = subtotal > 500 ? 0 : 40;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + shipping + tax;

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Checkout</h1>
      <div className={styles.layout}>
        <div className={styles.formSection}>
          <section className={styles.block} aria-label="Shipping address">
            <h2>Shipping address</h2>
            <div className={styles.grid}>
              <label>Full name *<input value={form.fullName} autoComplete="name" onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} aria-invalid={!!errors.fullName} />{errors.fullName && <span className={styles.error}>{errors.fullName}</span>}</label>
              <label>Address *<input value={form.address} autoComplete="street-address" onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />{errors.address && <span className={styles.error}>{errors.address}</span>}</label>
              <label>City *<input value={form.city} autoComplete="address-level2" onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />{errors.city && <span className={styles.error}>{errors.city}</span>}</label>
              <label>State *<input value={form.state} autoComplete="address-level1" onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} />{errors.state && <span className={styles.error}>{errors.state}</span>}</label>
              <label>Postal code *<input value={form.postalCode} inputMode="numeric" autoComplete="postal-code" onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))} />{errors.postalCode && <span className={styles.error}>{errors.postalCode}</span>}</label>
            </div>
          </section>
          {errors.submit && <div className={styles.errorBlock} role="alert">{errors.submit}</div>}
          <button type="button" className={styles.placeBtn} disabled={placing} onClick={handlePlaceOrder}>{placing ? 'Placing order…' : 'Place order (simulated payment)'}</button>
        </div>
        <aside className={styles.summary}>
          <h2>Order summary</h2>
          <ul className={styles.orderList}>{items.map((i) => <li key={i.product?._id || i.product}>{i.name} × {i.qty} — ₹{(i.price * (i.qty || 0)).toFixed(0)}</li>)}</ul>
          <p>Subtotal: ₹{subtotal.toFixed(0)}</p>
          <p>Shipping: ₹{shipping}</p>
          <p>Tax: ₹{tax}</p>
          <p className={styles.total}>Total: ₹{total.toFixed(0)}</p>
        </aside>
      </div>
      {showTLX && <TLXModal taskId={TASK_CHECKOUT} taskName="Checkout" onClose={handleTLXDone} onSubmit={handleTLXDone} />}
    </div>
  );
}
