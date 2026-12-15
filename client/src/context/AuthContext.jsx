import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the app opens, check if a saved token is still valid
  useEffect(() => {
    const token = localStorage.getItem('alertme_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('alertme_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('alertme_token', res.data.token);
    setUser(res.data.user);
  };

  // Registering no longer logs the user in: they must confirm their email first
  const register = async (name, email, password) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await api.post('/auth/register', { name, email, password, timezone });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('alertme_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);