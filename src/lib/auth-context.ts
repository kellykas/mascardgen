import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';

export interface AuthState {
  user: User | null;
  authReady: boolean;
}

export const AuthContext = createContext<AuthState>({ user: null, authReady: false });

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
