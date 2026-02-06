import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import styles from './AdminLayout.module.css';

export default function AdminLayout() {
  return (
    <div className={styles.wrap}>
      <aside className={styles.sidebar}>
        <h2 className={styles.sidebarTitle}>Admin</h2>
        <nav className={styles.nav} aria-label="Admin navigation">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? styles.active : '')}>Dashboard</NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? styles.active : '')}>Products</NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? styles.active : '')}>Orders</NavLink>
          <NavLink to="/admin/analytics" className={({ isActive }) => (isActive ? styles.active : '')}>Analytics</NavLink>
        </nav>
      </aside>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
