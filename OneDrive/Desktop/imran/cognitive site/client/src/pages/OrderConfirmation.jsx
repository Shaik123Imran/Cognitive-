import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import styles from './OrderConfirmation.module.css';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    api.get('/orders/' + orderId).then((res) => setOrder(res.data)).catch(() => setOrder(null)).finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <p className={styles.loading}>Loading…</p>;
  if (!order) return <p className={styles.loading}>Order not found.</p>;

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Order confirmed</h1>
      <p className={styles.id}>Order ID: <strong>{order._id}</strong></p>
      <p className={styles.thanks}>Thank you. This is a simulated checkout.</p>
      <div className={styles.actions}>
        <Link to="/products" className={styles.primary}>Continue shopping</Link>
        <Link to="/orders" className={styles.secondary}>View my orders</Link>
      </div>
    </div>
  );
}
