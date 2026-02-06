import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAnalytics } from '../context/AnalyticsContext';
import ProductCard from '../components/ProductCard';
import styles from './Home.module.css';

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const { trackPageView } = useAnalytics();

  useEffect(() => {
    trackPageView('/');
    Promise.all([
      api.get('/products/categories'),
      api.get('/products/featured'),
    ]).then(([catRes, featRes]) => {
      setCategories(catRes.data || []);
      setFeatured(featRes.data || []);
    }).catch(() => {});
  }, [trackPageView]);

  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-label="Welcome">
        <h1 className={styles.heroTitle}>Cognitive Shop</h1>
        <p className={styles.heroSub}>Browse with less mental load. Research-backed e-commerce.</p>
        <Link to="/products" className={styles.heroCta}>Browse products</Link>
      </section>

      {categories.length > 0 && (
        <section className={styles.section} aria-label="Categories">
          <h2 className={styles.sectionTitle}>Categories</h2>
          <div className={styles.catGrid}>
            {categories.map((cat) => (
              <Link key={cat} to={`/products?category=${encodeURIComponent(cat)}`} className={styles.catCard}>
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={styles.section} aria-label="Featured products">
        <h2 className={styles.sectionTitle}>Featured</h2>
        <div className={styles.productGrid}>
          {featured.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
        {featured.length === 0 && (
          <p className={styles.empty}>No products yet. Check back later or use Admin to add products.</p>
        )}
      </section>
    </div>
  );
}
