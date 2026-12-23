import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';

const AuthContext = createContext(null);
const ADMIN_HINT_KEY = 'climantra_admin_hint';

function hasAdminHint() {
  try {
    return window.localStorage.getItem(ADMIN_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setAdminHint(val) {
  try {
    if (val) window.localStorage.setItem(ADMIN_HINT_KEY, '1');
    else window.localStorage.removeItem(ADMIN_HINT_KEY);
  } catch {
    // ignore storage restrictions
  }
}

export function AuthProvider({ children }) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isPreviewQuery = location.search.includes('preview=1');
  const shouldCheck = isAdminRoute || isPreviewQuery || hasAdminHint();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(shouldCheck);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setAdminHint(true);
    } catch {
      setUser(null);
      setAdminHint(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (shouldCheck && !user) {
      checkSession();
    } else if (!shouldCheck) {
      setLoading(false);
    }
  }, [shouldCheck, user, checkSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    setUser(res.data.user);
    setAdminHint(true);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setUser(null);
    setAdminHint(false);
  };

  const hasPermission = (perm) => {
    if (!user) return false;
    if (user.roles?.includes('SUPER_ADMIN')) return true;
    return user.permissions?.includes(perm);
  };

  const hasRole = (role) => {
    if (!user) return false;
    return user.roles?.includes(role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkSession, setUser, hasPermission, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
