import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('interviq_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('interviq_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('interviq_token')));

  const persistSession = (newToken, newUser) => {
    localStorage.setItem('interviq_token', newToken);
    localStorage.setItem('interviq_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const clearSession = useCallback(() => {
    localStorage.removeItem('interviq_token');
    localStorage.removeItem('interviq_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('interviq:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('interviq:unauthorized', handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authService.getMe();
        if (active && res.user) {
          setUser(res.user);
          localStorage.setItem('interviq_user', JSON.stringify(res.user));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    persistSession(res.token, res.user);
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    persistSession(res.token, res.user);
    return res;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore network errors on logout
    } finally {
      clearSession();
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('interviq_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
