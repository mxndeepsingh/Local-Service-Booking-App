import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const bootstrapAuth = useCallback(async () => {
    try {
      const savedToken = await AsyncStorage.getItem('servicehub_token');
      if (!savedToken) {
        setInitializing(false);
        return;
      }
      setToken(savedToken);
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      await AsyncStorage.setItem('servicehub_user', JSON.stringify(data.user));
    } catch {
      await AsyncStorage.multiRemove(['servicehub_token', 'servicehub_user']);
      setToken(null);
      setUser(null);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    bootstrapAuth();
  }, [bootstrapAuth]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    await AsyncStorage.setItem('servicehub_token', data.token);
    await AsyncStorage.setItem('servicehub_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async ({ name, email, password, phone }) => {
    const { data } = await api.post('/auth/register', { name, email, password, phone });
    await AsyncStorage.setItem('servicehub_token', data.token);
    await AsyncStorage.setItem('servicehub_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const updateUserState = async (nextUser) => {
    setUser(nextUser);
    await AsyncStorage.setItem('servicehub_user', JSON.stringify(nextUser));
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['servicehub_token', 'servicehub_user']);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        updateUserState,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
