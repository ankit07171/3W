import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then((d) => setUser(d.user))
      .catch((err) => {
        if (err.status === 401) logout();
      })
      .finally(() => setReady(true));
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      toast('Your session expired. Please log in again.', 'error');
    });
  }, [logout, toast]);

  const authenticate = useCallback(async (call, payload) => {
    const data = await call(payload);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      login: (p) => authenticate(api.login, p),
      signup: (p) => authenticate(api.signup, p),
      logout,
    }),
    [user, ready, authenticate, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
