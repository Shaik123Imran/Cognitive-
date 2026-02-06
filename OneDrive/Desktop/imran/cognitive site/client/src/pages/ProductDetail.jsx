import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../hooks/useCart';
import { useAnalytics } from '../context/AnalyticsContext';
import TLXModal from '../components/TLXModal';
import { usePageSnapshot } from '../hooks/usePageSnapshot';
import { useConsent } from '../context/ConsentContext';
import styles from './ProductDetail.module.css';

const TASK_VIEW_PRODUCT = 'view_product';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const { trackPageView, trackTaskStart, trackTaskComplete, trackClick, trackScroll, track } = useAnalytics();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [showTLX, setShowTLX] = useState(false);
  const [tlxTaskId, setTlxTaskId] = useState('');
  const [tlxTaskName, setTlxTaskName] = useState('');
  const [mainImg, setMainImg] = useState('');
  const scrollTrackedRef = useRef({ 25: false, 50: false, 75: false, 100: false });
  const { captureAndSend } = usePageSnapshot();
  const { consent } = useConsent();

  useEffect(() => {
    trackPageView(`/products/${id}`);
    trackTaskStart(TASK_VIEW_PRODUCT, 'View product detail');
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data;
        setProduct(p);
        if (p?.images?.length) setMainImg(p.images[0]);
        // Preference signal: product view
        track('page_view', { taskId: TASK_VIEW_PRODUCT, productId: p?._id, productCategory: p?.category, productName: p?.name });
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
    return () => {
      trackTaskComplete(TASK_VIEW_PRODUCT, 'View product detail');
    };
  }, [id, trackPageView, trackTaskStart, trackTaskComplete]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop;
      const scrollHeight = doc.scrollHeight - doc.clientHeight;
      if (scrollHeight <= 0) return;
      const pct = Math.round((scrollTop / scrollHeight) * 100);
      [25, 50, 75, 100].forEach((d) => {
        if (pct >= d && !scrollTrackedRef.current[d]) {
          scrollTrackedRef.current[d] = true;
          trackScroll(d, window.location.pathname);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [trackScroll]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setAdding(true);
    try {
      await api.post('/cart', { productId: id, qty });
      refreshCart();
      // Preference signal: add-to-cart
      track('add_to_cart', { taskId: 'add_to_cart', productId: id, qty });
      // Capture a screenshot for admin heatmap overlay (prototype)
      captureAndSend({ page: window.location.pathname, taskId: 'add_to_cart' }).catch(() => {});
      setTlxTaskId('add_to_cart');
      setTlxTaskName('Add to cart');
      if (consent?.analytics && consent?.nasaTlx) setShowTLX(true);
    } catch (err) {
      // ignore
    } finally {
      setAdding(false);
    }
  };

  const handleTLXSubmit = () => {
    setShowTLX(false);
  };

  if (loading) return <p className={styles.loading}>Loading…</p>;
  if (!product) return <p className={styles.loading}>Product not found.</p>;

  const images = product.images?.length ? product.images : [];

  return (
    <div className={styles.wrap}>
      <div className={styles.gallery}>
        <div className={styles.mainImg}>
          {(mainImg || images[0]) ? (
            <img src={mainImg || images[0]} alt="" loading="lazy" decoding="async" />
          ) : (
            <div className={styles.noImg}>No image</div>
          )}
        </div>
        {images.length > 1 && (
          <div className={styles.thumbs}>
            {images.map((src, i) => (
              <button
                key={i}
                type="button"
                className={styles.thumb}
                onClick={() => { setMainImg(src); trackClick({ target: 'thumbnail', index: i }); }}
              >
                <img src={src} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={styles.info}>
        <h1 className={styles.name}>{product.name}</h1>
        <p className={styles.price}>₹{product.price}</p>
        {product.rating > 0 && (
          <p className={styles.rating}>★ {product.rating.toFixed(1)} ({product.numReviews} reviews)</p>
        )}
        <p className={styles.desc}>{product.description}</p>
        <div className={styles.qtyRow}>
          <label htmlFor="qty">Quantity</label>
          <input
            id="qty"
            type="number"
            min="1"
            max={product.countInStock || 99}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value) || 1)}
          />
        </div>
        <button
          type="button"
          className={styles.addBtn}
          disabled={adding || (product.countInStock || 0) < 1}
          onClick={handleAddToCart}
        >
          {adding ? 'Adding…' : 'Add to cart'}
        </button>

        {product.reviews?.length > 0 && (
          <section className={styles.reviews} aria-label="Reviews">
            <h2>Reviews</h2>
            {product.reviews.map((r, i) => (
              <div key={i} className={styles.review}>
                <strong>{r.name}</strong> ★ {r.rating}
                {r.comment && <p>{r.comment}</p>}
              </div>
            ))}
          </section>
        )}
      </div>

      {showTLX && (
        <TLXModal
          taskId={tlxTaskId}
          taskName={tlxTaskName}
          onClose={() => setShowTLX(false)}
          onSubmit={handleTLXSubmit}
        />
      )}
    </div>
  );
}
