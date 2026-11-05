import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearCredentials, hasCredentials, setCredentials, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasCredentials());

  const logout = useCallback(() => {
    clearCredentials();
    setUser(null);
  }, []);

  // Restore the session after a page refresh.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!hasCredentials()) return;
    api
      .me()
      .then(setUser)
      .catch(clearCredentials)
      .finally(() => setLoading(false));
  }, [logout]);

  async function login(email, password) {
    setCredentials(email.trim().toLowerCase(), password);
    try {
      const me = await api.me();
      setUser(me);
      return me;
    } catch (err) {
      clearCredentials();
      throw err;
    }
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
