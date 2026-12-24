import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loginRequest, meRequest, registerRequest } from '../api/auth';
import { clearToken, getToken, saveToken } from '../utils/token';
import { errorMessage } from '../utils/errorMessage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "loading" while a saved token is being checked.
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'ready'));
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!getToken()) return undefined;
    let cancelled = false;

    meRequest()
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 401) {
          clearToken();
          setStatus('ready');
        } else {
          // The server may just be down, so keep the token and offer a retry.
          setError(errorMessage(err));
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const login = useCallback(async (details) => {
    const data = await loginRequest(details);
    saveToken(data.token);
    setUser(data.user);
  }, []);

  // Registering does not return a token, so log in straight afterwards.
  const register = useCallback(
    async (details) => {
      await registerRequest(details);
      await login({ email: details.email, password: details.password });
    },
    [login]
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus('ready');
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, error, retry, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
