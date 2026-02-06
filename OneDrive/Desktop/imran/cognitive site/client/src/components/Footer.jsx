import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer} role="contentinfo">
      <div className={styles.inner}>
        <div className={styles.links}>
          <Link to="/products">Products</Link>
          <Link to="/cart">Cart</Link>
          <Link to="/privacy">Privacy</Link>
          <a href="#main">Back to top</a>
        </div>
        <p className={styles.copy}>
          Cognitive Shop – E-commerce prototype for cognitive load research. Not a real store.
        </p>
      </div>
    </footer>
  );
}
