import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../hooks/useCart';
import SearchBar from './SearchBar';
import styles from './Header.module.css';

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className={styles.header} role="banner">
      <div className={styles.inner}>
        <Link to="/" className={styles.logo} aria-label="Cognitive Shop home">
          Cognitive Shop
        </Link>

        <div className={styles.searchWrap}>
          <SearchBar />
        </div>

        <nav
          className={`${styles.nav} ${menuOpen ? styles.mobileOpen : ''}`}
          aria-label="Main navigation"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMenuOpen(false);
          }}
        >
          <Link to="/products" className={styles.navLink} onClick={() => setMenuOpen(false)}>Products</Link>
          <Link to="/cart" className={styles.navLink} onClick={() => setMenuOpen(false)}>
            Cart {count > 0 && <span className={styles.badge} aria-label={`${count} items`}>{count}</span>}
          </Link>
          {user ? (
            <div className={styles.userWrap}>
              <button
                type="button"
                className={styles.userButton}
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="true"
              >
                {user.name}
              </button>
              {menuOpen && (
                <div className={styles.dropdown} role="menu">
                  <Link to="/orders" role="menuitem" onClick={() => setMenuOpen(false)}>My Orders</Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" role="menuitem" onClick={() => setMenuOpen(false)}>Admin</Link>
                  )}
                  <button type="button" role="menuitem" onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className={styles.navLink} onClick={() => setMenuOpen(false)}>Login</Link>
              <Link to="/register" className={styles.cta} onClick={() => setMenuOpen(false)}>Sign up</Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className={styles.mobileMenuBtn}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className={styles.hamburger} />
          <span className={styles.hamburger} />
          <span className={styles.hamburger} />
        </button>
      </div>
      {menuOpen && (
        <button
          type="button"
          className={styles.mobileOverlay}
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
    </header>
  );
}
