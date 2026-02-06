import React, { useEffect, useState } from 'react';
import api from '../../api/client';
import styles from './Admin.module.css';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', countInStock: '', images: '' });

  const load = () => {
    api.get('/products', { params: { limit: 100 } }).then((r) => setProducts(r.data.products || [])).catch(() => []).finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  const handleEdit = (p) => {
    setEditing(p._id);
    setForm({
      name: p.name,
      description: p.description || '',
      price: String(p.price ?? ''),
      category: p.category || '',
      countInStock: String(p.countInStock ?? ''),
      images: (p.images || []).join('\n'),
    });
  };

  const handleCreate = () => {
    setEditing('new');
    setForm({ name: '', description: '', price: '', category: '', countInStock: '', images: '' });
  };

  const handleSave = async () => {
    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price) || 0,
      category: form.category,
      countInStock: Number(form.countInStock) || 0,
      images: form.images ? form.images.split('\n').map((s) => s.trim()).filter(Boolean) : [],
    };
    try {
      if (editing === 'new') await api.post('/products', payload);
      else await api.put('/products/' + editing, payload);
      setEditing(null);
      load();
    } catch (e) {
      alert(e.response?.data?.message || 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete('/products/' + id);
      load();
    } catch (e) {
      alert(e.response?.data?.message || 'Delete failed');
    }
  };

  if (loading) return <p>Loading…</p>;

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Products</h1>
      <button type="button" className={styles.btnPrimary} onClick={handleCreate}>Add product</button>
      {(editing === 'new' || editing) && (
        <div className={styles.modal}>
          <h3>{editing === 'new' ? 'New product' : 'Edit product'}</h3>
          <label>Name <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
          <label>Description <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} /></label>
          <label>Price <input type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} /></label>
          <label>Category <input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} /></label>
          <label>Stock <input type="number" value={form.countInStock} onChange={(e) => setForm((f) => ({ ...f, countInStock: e.target.value }))} /></label>
          <label>Image URLs (one per line) <textarea value={form.images} onChange={(e) => setForm((f) => ({ ...f, images: e.target.value }))} rows={2} placeholder="https://..." /></label>
          <div className={styles.modalActions}>
            <button type="button" onClick={() => setEditing(null)}>Cancel</button>
            <button type="button" className={styles.btnPrimary} onClick={handleSave}>Save</button>
          </div>
        </div>
      )}
      <table className={styles.table}>
        <thead>
          <tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p._id}>
              <td>{p.name}</td>
              <td>{p.category}</td>
              <td>₹{p.price}</td>
              <td>{p.countInStock}</td>
              <td>
                <button type="button" onClick={() => handleEdit(p)}>Edit</button>
                <button type="button" onClick={() => handleDelete(p._id)} className={styles.btnDanger}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
