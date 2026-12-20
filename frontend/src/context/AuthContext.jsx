import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const token = localStorage.getItem('eventra_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setUnreadCount(data.unreadNotifications || 0);
    } catch {
      localStorage.removeItem('eventra_token');
      setUser(null);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('eventra_token', data.token);
    setUser(data.user);
    await hydrate();
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) {
      localStorage.setItem('eventra_token', data.token);
      setUser(data.user);
      setUnreadCount(1);
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('eventra_token');
    setUser(null);
    setUnreadCount(0);
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'admin') return '/admin';
    if (role === 'organizer') return '/organizer';
    if (role === 'attendee') return '/attendee';
    return '/auth';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        setUnreadCount,
        login,
        register,
        logout,
        refreshAuth: hydrate,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
