import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { authApi, setAuthToken } from '../services/api';
import type { User, UserAddress } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  adminConfigured: boolean;
  adminStatusLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  setupInitialAdmin: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
  updateProfile: (payload: {
    name?: string;
    address?: Partial<UserAddress>;
  }) => Promise<User>;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // JWT stays strictly in React memory — never persisted in localStorage/sessionStorage
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminStatusLoading, setAdminStatusLoading] = useState(true);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await authApi.getAdminStatus();
      setAdminConfigured(status.adminConfigured);
    } catch {
      setAdminConfigured(true);
    } finally {
      setAdminStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAdminStatus();
  }, [refreshAdminStatus]);

  const applySession = useCallback((nextToken: string, nextUser: User) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const res = await authApi.login({ email, password });
      applySession(res.token, res.user);
      return res.user;
    },
    [applySession]
  );

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const res = await authApi.register({ name, email, password });
      applySession(res.token, res.user);
      return res.user;
    },
    [applySession]
  );

  const setupInitialAdmin = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const res = await authApi.setupInitialAdmin({ name, email, password });
      applySession(res.token, res.user);
      setAdminConfigured(true);
      return res.user;
    },
    [applySession]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: { name?: string; address?: Partial<UserAddress> }): Promise<User> => {
      const res = await authApi.updateProfile(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        adminConfigured,
        adminStatusLoading,
        login,
        register,
        setupInitialAdmin,
        logout,
        updateProfile,
        refreshAdminStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
