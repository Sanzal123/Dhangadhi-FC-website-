import { createContext, useContext, useEffect, useState } from 'react';
import { getSession } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ready: false, user: null, error: '' });

  useEffect(() => {
    let active = true;
    getSession()
      .then(({ user }) => active && setState({ ready: true, user, error: '' }))
      .catch((error) => active && setState({ ready: true, user: null, error: error.message }));
    return () => { active = false; };
  }, []);

  function setUser(user) {
    setState((current) => ({ ...current, user, error: '' }));
  }

  return <AuthContext.Provider value={{ ...state, setUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthProvider.');
  return auth;
}
