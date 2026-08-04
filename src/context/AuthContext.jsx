import React, { createContext, useState, useEffect, useContext } from 'react';
import { UserService } from '../services/api';

const AuthContext = createContext(null);

// Native lightweight utility to decode JWT claims without external packages
const parseJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLinkedProfile = async (decoded) => {
    const baseUser = { username: decoded.sub, roles: decoded.roles || [] };
    setUser(baseUser);
    try {
      const profile = await UserService.getProfile();
      setUser({
        ...baseUser,
        ...profile,
        roles: baseUser.roles.length ? baseUser.roles : profile.roles || [],
      });
    } catch {
      // Keep token claims available if profile hydration temporarily fails.
    }
  };

  // Checks for active passport tokens on cold application boot up
  useEffect(() => {
    const initializeAuth = () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        const decoded = parseJwt(storedToken);
        // Verify token expiration signature state
        if (decoded && decoded.exp * 1000 > Date.now()) {
          loadLinkedProfile(decoded);
        } else {
          localStorage.removeItem('token'); // Kill dead or expired tokens
        }
      }
      setLoading(false);
    };
    initializeAuth();
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => setUser(null);
    window.addEventListener('auth:expired', handleExpiredSession);
    return () => window.removeEventListener('auth:expired', handleExpiredSession);
  }, []);

  const login = (token) => {
    localStorage.setItem('token', token);
    const decoded = parseJwt(token);
    if (decoded) {
      loadLinkedProfile(decoded);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
