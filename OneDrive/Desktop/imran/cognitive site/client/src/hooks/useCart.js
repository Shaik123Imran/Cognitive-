import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

/**
 * Fetch cart count (and optionally full cart) for the current user.
 */
export function useCart() {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(!!user);

  useEffect(() => {
    if (!user) {
      setCart(null);
      setLoading(false);
      return;
    }
    api
      .get('/cart')
      .then((res) => setCart(res.data))
      .catch(() => setCart({ items: [] }))
      .finally(() => setLoading(false));
  }, [user]);

  const count = cart?.items?.reduce((sum, i) => sum + (i.qty || 0), 0) ?? 0;

  const refreshCart = () => {
    if (!user) return;
    api.get('/cart').then((res) => setCart(res.data)).catch(() => setCart({ items: [] }));
  };

  return { cart, count, loading, refreshCart };
}
