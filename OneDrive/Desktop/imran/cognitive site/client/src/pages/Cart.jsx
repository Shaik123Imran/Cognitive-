import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useCart } from '../hooks/useCart';
import { useAnalytics } from '../context/AnalyticsContext';
import styles from './Cart.module.css';

export default function Cart() {
  const { cart, loading, refreshCart } = useCart();
  const { trackPageView, trackClick } = useAnalytics();
  const [updating, setUpdating] = React.useState(null);

  useEffect(() => {
    trackPageView('/cart');
  }, [trackPageView]);

  const updateQty = async (productId, qty) => {
    if (qty < 1) return;
    setUpdating(productId);
    try {
      await api.put(`/cart/item/${productId}`, { qty });
      refreshCart();
    } finally {
      setUpdating(null);
    }
  };

  const removeItem = async (productId) => {
    setUpdating(productId);
    try {
      await api.delete(`/cart/item/${productId}`);
      refreshCart();
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return <p className={styles.loading}>Loading cart…</p>;

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, i) => sum + i.price * (i.qty || 0), 0);

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <h1>Your cart is empty</h1>
        <Link to="/products">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Shopping cart</h1>
      <div className={styles.layout}>
        <div className={styles.list}>
          {items.map((item) => (
            <div key={item.product?._id || item.product} className={styles.item}>
              <div className={styles.itemImg}>
                {item.image ? (
                  <img src={item.image} alt="" />
                ) : (
                  <div className={styles.noImg}>No image</div>
                )}
              </div>
              <div className={styles.itemInfo}>
                <Link to={`/products/${item.product?._id || item.product}`}>{item.name}</Link>
                <p className={styles.itemPrice}>₹{item.price} each</p>
                <div className={styles.itemActions}>
                  <label className={styles.qtyLabel}>
                    Qty
                    <select
                      value={item.qty}
                      onChange={(e) => updateQty(item.product?._id || item.product, Number(e.target.value))}
                      disabled={updating === (item.product?._id || item.product)}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => removeItem(item.product?._id || item.product)}
                    disabled={updating === (item.product?._id || item.product)}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className={styles.itemTotal}>
                ₹{(item.price * (item.qty || 0)).toFixed(0)}
              </div>
            </div>
          ))}
        </div>
        <aside className={styles.summary}>
          <h2>Summary</h2>
          <p>Subtotal: ₹{subtotal.toFixed(0)}</p>
          <Link to="/checkout" className={styles.checkoutBtn} onClick={() => trackClick({ target: 'proceed_checkout' })}>
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
