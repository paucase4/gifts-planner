import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, useContext, useEffect, useState } from 'react';

import { queryClient } from '@/lib/query-client';
import { auth } from '@/lib/firebase';

type AuthSession = { user: { id: string; email: string | null } };
type AuthContextValue = {
  session: AuthSession | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function toSession(user: User | null): AuthSession | null {
  return user ? { user: { id: user.uid, email: user.email } } : null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      if (!user) queryClient.clear();
      setSession(toSession(user));
      setIsLoading(false);
    });
  }, []);

  return (
    <AuthContext.Provider value={{ session, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth s’ha de fer servir dins d’AuthProvider.');
  }
  return value;
}
