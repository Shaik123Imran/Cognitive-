import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import styles from './Admin.module.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ products: 0, orders: 0 });

  useEffect(() => {
    Promise.all([
      api.get('/products').then((r) => r.data.total ?? 0),
      api.get('/orders/admin/all').then((r) => (r.data?.length ?? 0)),
    ]).then(([products, orders]) => setStats({ products, orders })).catch(() => {});
  }, []);

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Dashboard</h1>
      <div className={styles.cards}>
        <div className={styles.card}>
          <h3>Products</h3>
          <p className={styles.number}>{stats.products}</p>
          <Link to="/admin/products">Manage</Link>
        </div>
        <div className={styles.card}>
          <h3>Orders</h3>
          <p className={styles.number}>{stats.orders}</p>
          <Link to="/admin/orders">View</Link>
        </div>
        <div className={styles.card}>
          <h3>Cognitive load</h3>
          <p className={styles.number}>—</p>
          <Link to="/admin/analytics">Analytics</Link>
        </div>
      </div>
    </div>
  );
}
