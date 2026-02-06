import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAnalytics } from '../context/AnalyticsContext';
import styles from './MyOrders.module.css';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { trackPageView } = useAnalytics();

  useEffect(() => {
    trackPageView('/orders');
    api.get('/orders').then((res) => setOrders(res.data || [])).catch(() => []).finally(() => setLoading(false));
  }, [trackPageView]);

  if (loading) return <p className={styles.loading}>Loading orders…</p>;

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>My orders</h1>
      {orders.length === 0 ? (
        <p className={styles.empty}>No orders yet. <Link to="/products">Browse products</Link>.</p>
      ) : (
        <ul className={styles.list}>
          {orders.map((order) => (
            <li key={order._id} className={styles.card}>
              <Link to={`/order-confirmation/${order._id}`} className={styles.link}>
                <span className={styles.id}>{order._id}</span>
                <span className={styles.date}>
                  {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}
                </span>
                <span className={styles.total}>₹{order.totalPrice?.toFixed(0)}</span>
                <span className={styles.status}>{order.status || 'Confirmed'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
