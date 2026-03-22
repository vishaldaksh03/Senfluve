import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('senfluve_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [coupon, setCoupon] = useState({ code: '', discount: 0 });

  useEffect(() => {
    localStorage.setItem('senfluve_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, size, qty = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id && item.size === size);
      if (existing) {
        return prev.map(item => 
          item.id === product.id && item.size === size 
            ? { ...item, qty: item.qty + qty } 
            : item
        );
      }
      return [...prev, { ...product, size, qty, selectedPrice: product.price[size] }];
    });
  };

  const removeFromCart = (id, size) => {
    setCart(prev => prev.filter(item => !(item.id === id && item.size === size)));
  };

  const updateQuantity = (id, size, qty) => {
    if (qty < 1) return;
    setCart(prev => prev.map(item => 
      item.id === id && item.size === size ? { ...item, qty } : item
    ));
  };
  
  const applyCoupon = (code) => {
    const validCoupons = {
      'SENFLUVE10': 0.1,
      'FIRST15': 0.15,
      'LUXURY20': 0.2
    };
    
    if (validCoupons[code.toUpperCase()]) {
      setCoupon({ code: code.toUpperCase(), discount: validCoupons[code.toUpperCase()] });
      return true;
    }
    setCoupon({ code: '', discount: 0 });
    return false;
  };

  const clearCart = () => {
    setCart([]);
    setCoupon({ code: '', discount: 0 });
  };

  const subtotal = cart.reduce((total, item) => total + (item.selectedPrice * item.qty), 0);
  const discountAmount = subtotal * coupon.discount;
  const delivery = subtotal > 999 || subtotal === 0 ? 0 : 150;
  const gst = (subtotal - discountAmount) * 0.18; // Assuming 18% GST
  const total = subtotal - discountAmount + delivery + gst;

  return (
    <CartContext.Provider value={{ 
      cart, addToCart, removeFromCart, updateQuantity, clearCart, 
      applyCoupon, coupon, subtotal, discountAmount, delivery, gst, total 
    }}>
      {children}
    </CartContext.Provider>
  );
};
