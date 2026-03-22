import React, { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext();

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load from local storage on mount
  useEffect(() => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      setUser(JSON.parse(userInfo));
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Login failed');

      // Initialize missing UI properties
      const formattedUser = {
        ...data,
        loyaltyPoints: 0,
        orders: [],
        addresses: []
      };

      setUser(formattedUser);
      localStorage.setItem('userInfo', JSON.stringify(formattedUser));
      setLoading(false);
      return true;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return false;
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Registration failed');

      const formattedUser = {
        ...data,
        loyaltyPoints: 0,
        orders: [],
        addresses: []
      };

      setUser(formattedUser);
      localStorage.setItem('userInfo', JSON.stringify(formattedUser));
      setLoading(false);
      return true;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userInfo');
  };

  const addAddress = (address) => {
    if (!user) return;
    setUser(prev => ({
      ...prev,
      addresses: [...prev.addresses, { ...address, id: Date.now() }]
    }));
  };

  return (
    <UserContext.Provider value={{ user, login, register, logout, addAddress, loading, error }}>
      {children}
    </UserContext.Provider>
  );
};
