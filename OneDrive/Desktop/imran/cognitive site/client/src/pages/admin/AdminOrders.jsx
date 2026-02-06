import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import styles from './Admin.module.css';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/admin/all').then((r) => setOrders(r.data || [])).catch(() => []).finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch('/orders/' + id + '/status', { status });
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, status } : o)));
    } catch (e) {
      alert(e.response?.data?.message || 'Update failed');
    }
  };

  if (loading) return <p>Loading…</p>;

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Orders</h1>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr><th>ID</th><th>User</th><th>Total</th><th>Status</th><th>Date</th><th>Action</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td className={styles.mono}>{String(o._id).slice(-8)}</td>
                <td>{o.user?.name || o.user?.email || '—'}</td>
                <td>₹{Number(o.totalPrice).toFixed(0)}</td>
                <td>{o.status}</td>
                <td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : ''}</td>
                <td>
                  <select value={o.status} onChange={(e) => updateStatus(o._id, e.target.value)}>
                    <option value="confirmed">Confirmed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
