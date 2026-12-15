import { createContext, useContext, useEffect, useState } from 'react';
import { getSession } from './api.js';

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    getSession().then((s) => setCount(s.cartCount)).catch(() => {}).finally(() => setReady(true));
  }, []);
  return <CartContext.Provider value={{ count, setCount }}>{ready && children}</CartContext.Provider>;
}
