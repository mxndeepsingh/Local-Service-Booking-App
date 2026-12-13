import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('servicehub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('servicehub_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('servicehub_token')));

  const refreshMe = useCallback(async () => {
    const activeToken = localStorage.getItem('servicehub_token');
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      localStorage.setItem('servicehub_user', JSON.stringify(data.user));
    } catch {
      localStorage.removeItem('servicehub_token');
      localStorage.removeItem('servicehub_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('servicehub:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('servicehub:unauthorized', handleUnauthorized);
  }, [refreshMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.user.role === 'customer') {
      throw new Error('Customer accounts use the ServiceHub mobile app. Please sign in as Admin or Service Boy.');
    }
    localStorage.setItem('servicehub_token', data.token);
    localStorage.setItem('servicehub_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('servicehub_token');
    localStorage.removeItem('servicehub_user');
    setToken(null);
    setUser(null);
  };

  const updateLocalUser = (nextUser) => {
    setUser(nextUser);
    localStorage.setItem('servicehub_user', JSON.stringify(nextUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        logout,
        refreshMe,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
