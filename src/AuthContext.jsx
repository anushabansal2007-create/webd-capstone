import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('se_token'));

  // Restore the session after a page refresh by asking the server who the token belongs to.
  useEffect(() => {
    if (!localStorage.getItem('se_token')) return;
    api.get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem('se_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = (token, u) => { localStorage.setItem('se_token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('se_token'); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>{children}</AuthContext.Provider>;
}
