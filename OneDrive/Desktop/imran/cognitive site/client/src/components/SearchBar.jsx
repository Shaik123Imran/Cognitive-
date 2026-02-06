import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAnalytics } from '../context/AnalyticsContext';
import styles from './SearchBar.module.css';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { trackSearch } = useAnalytics();
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setLoading(true);
      api
        .get('/products/search', { params: { q: query } })
        .then((res) => {
          setSuggestions(res.data.products || []);
          setOpen(true);
        })
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    trackSearch(q);
    setOpen(false);
    navigate(`/products?q=${encodeURIComponent(q)}`);
  };

  const handleSelect = (product) => {
    setOpen(false);
    setQuery('');
    trackSearch(query, 1);
    navigate(`/products/${product._id}`);
  };

  return (
    <form ref={wrapperRef} className={styles.wrap} role="search" onSubmit={handleSubmit}>
      <label htmlFor="search-input" className="visually-hidden">Search products</label>
      <input
        id="search-input"
        type="search"
        className={styles.input}
        placeholder="Search products…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="search-suggestions"
      />
      <button type="submit" className={styles.btn} aria-label="Search">Search</button>
      {open && suggestions.length > 0 && (
        <ul id="search-suggestions" className={styles.suggestions} role="listbox">
          {suggestions.slice(0, 8).map((p) => (
            <li key={p._id} role="option">
              <button type="button" onClick={() => handleSelect(p)} className={styles.suggestionItem}>
                {p.images?.[0] && <img src={p.images[0]} alt="" width="40" height="40" loading="lazy" decoding="async" />}
                <span>{p.name}</span>
                <span className={styles.price}>₹{p.price}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {loading && <span className={styles.loading} aria-live="polite">Searching…</span>}
    </form>
  );
}
