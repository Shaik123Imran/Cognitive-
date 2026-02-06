import React from 'react';
import { Link } from 'react-router-dom';
import { useAnalytics } from '../context/AnalyticsContext';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }) {
  const { trackClick } = useAnalytics();
  const img = product.images?.[0];

  return (
    <article className={styles.card}>
      <Link
        to={`/products/${product._id}`}
        className={styles.link}
        onClick={() => trackClick({ target: 'product_card', productId: product._id, name: product.name })}
      >
        <div className={styles.imgWrap}>
          {img ? (
            <img src={img} alt="" className={styles.img} loading="lazy" decoding="async" />
          ) : (
            <div className={styles.placeholder}>No image</div>
          )}
        </div>
        <h3 className={styles.name}>{product.name}</h3>
        <p className={styles.price}>₹{product.price}</p>
        {product.rating > 0 && (
          <p className={styles.rating} aria-label={`Rating ${product.rating} out of 5`}>
            ★ {product.rating.toFixed(1)}
          </p>
        )}
      </Link>
    </article>
  );
}
