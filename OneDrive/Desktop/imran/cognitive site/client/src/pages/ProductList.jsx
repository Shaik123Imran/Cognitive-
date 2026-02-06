import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAnalytics } from '../context/AnalyticsContext';
import { useAdaptiveUX } from '../context/AdaptiveUXContext';
import { useOverloadDetection } from '../hooks/useOverloadDetection';
import { useConsent } from '../context/ConsentContext';
import ProductCard from '../components/ProductCard';
import styles from './ProductList.module.css';

export default function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const { simplifiedMode } = useAdaptiveUX();
  const { consent } = useConsent();
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    sort: searchParams.get('sort') || 'newest',
  });
  const { trackPageView, trackFilterChange } = useAnalytics();
  const { recordFilterChange } = useOverloadDetection({ enabled: true });

  // Keep filters.category in sync with the URL (?category=...) so that
  // clicking category links from other pages correctly updates the list.
  const urlCategory = searchParams.get('category') || '';

  useEffect(() => {
    trackPageView('/products');
  }, [trackPageView]);

  useEffect(() => {
    api.get('/products/categories').then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setFilters((f) => (f.category === urlCategory ? f : { ...f, category: urlCategory }));
    setPage(1);
  }, [urlCategory]);

  useEffect(() => {
    setLoading(true);
    const q = {
      page,
      limit: simplifiedMode ? 6 : 12,
      sort: filters.sort,
    };
    if (filters.category) q.category = filters.category;
    // In simplified mode, keep only the highest-value filters by default.
    if (!simplifiedMode) {
      if (filters.minPrice) q.minPrice = filters.minPrice;
      if (filters.maxPrice) q.maxPrice = filters.maxPrice;
      if (filters.minRating) q.minRating = filters.minRating;
    }
    const query = searchParams.get('q');
    if (query) {
      api
        .get('/products/search', { params: { q: query } })
        .then((res) => {
          let list = res.data.products || [];
          // When user selects a category, still respect it even on the search view.
          if (filters.category) {
            const cat = filters.category.toLowerCase();
            list = list.filter((p) => p.category && p.category.toLowerCase().includes(cat));
          }
          setProducts(simplifiedMode ? list.slice(0, 6) : list);
          setTotal(list.length);
          setPages(1);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
      return;
    }
    api.get('/products', { params: q })
      .then((res) => {
        setProducts(res.data.products || []);
        setTotal(res.data.total || 0);
        setPages(res.data.pages || 1);
        trackFilterChange(q);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filters, searchParams.get('q'), trackFilterChange, simplifiedMode]);

  useEffect(() => {
    // Recommendations are used to reduce choice overload in simplified mode.
    if (!simplifiedMode) return;
    if (!consent?.analytics || !consent?.personalization) return;
    api
      .get('/recommendations', { params: { limit: 6, sessionId: sessionStorage.getItem('analytics_session_id') } })
      .then((r) => setRecommendations(r.data.recommendations || []))
      .catch(() => setRecommendations([]));
  }, [simplifiedMode, consent]);

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    // If user changes category manually, clear any search text so filters behave as expected.
    if (key === 'category') {
      next.delete('q');
    }
    setSearchParams(next);
    recordFilterChange();
  };

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Products</h1>
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Filters">
          <label>
            Category
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          {!simplifiedMode && (
            <>
              <label>
                Min price
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                />
              </label>
              <label>
                Max price
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                />
              </label>
              <label>
                Min rating
                <select
                  value={filters.minRating}
                  onChange={(e) => updateFilter('minRating', e.target.value)}
                >
                  <option value="">Any</option>
                  <option value="4">4+</option>
                  <option value="3">3+</option>
                </select>
              </label>
            </>
          )}
          <label>
            Sort
            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="rating">Rating</option>
            </select>
          </label>
        </aside>
        <div className={styles.main}>
          {loading ? (
            <p className={styles.loading}>Loading…</p>
          ) : (
            <>
              {simplifiedMode && recommendations.length > 0 && (
                <section style={{ marginBottom: '1rem' }} aria-label="Recommended products">
                  <p className={styles.meta} style={{ marginBottom: '0.5rem' }}>
                    Recommended to reduce choice overload
                  </p>
                  <div className={styles.grid}>
                    {recommendations.map((p) => (
                      <ProductCard key={p._id} product={p} />
                    ))}
                  </div>
                </section>
              )}
              <p className={styles.meta}>{total} product{total !== 1 ? 's' : ''}</p>
              <div className={styles.grid}>
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
              {pages > 1 && (
                <div className={styles.pagination}>
                  <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                  <span>Page {page} of {pages}</span>
                  <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
