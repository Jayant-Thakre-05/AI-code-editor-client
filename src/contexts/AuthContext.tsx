import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import authService, {
  type User,
  type RegisterData,
} from '../services/authService';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;

  login: (
    email: string,
    password: string
  ) => Promise<void>;

  register: (
    data: RegisterData
  ) => Promise<void>;

  logout: () => Promise<void>;

  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);

export const AuthProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [user, setUser] =
    useState<User | null>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      // Load user from localStorage immediately for instant display
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          localStorage.removeItem("user");
        }
      }

      // Then validate with API if token exists
      const hasToken = authService.getToken();
      if (!hasToken) {
        if (!savedUser) {
          setUser(null);
        }
        setLoading(false);
        return;
      }

      const response =
        await authService.getCurrentUser();

      setUser(response.data.user);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    } catch {
      // Keep localStorage user if API fails
      const savedUser = localStorage.getItem("user");
      if (!savedUser) {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (
    email: string,
    password: string
  ) => {
    const response =
      await authService.login({
        email,
        password,
      });

    setUser(response.data.user);
    localStorage.setItem("user", JSON.stringify(response.data.user));
  };

  const register = async (
    data: RegisterData
  ) => {
    const response =
      await authService.register(data);

    setUser(response.data.user);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      localStorage.removeItem("user");
    }
  };

  const refreshUser = async () => {
    try {
      const response =
        await authService.getCurrentUser();

      setUser(response.data.user);
    } catch {
      setUser(null);
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return context;
};