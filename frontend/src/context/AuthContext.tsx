import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  loginApi,
  registerApi,
  guestAccessApi,
  forgotPasswordApi,
  resetPasswordApi,
  getMeApi,
  logoutApi,
} from '@/services/authApi';
import { useLiveAnnouncer } from '@/components/common/LiveAnnouncer';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const TOKEN_KEY = 'visionretail_auth_token';
const USER_KEY = 'visionretail_auth_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY);
  });
  const [loading, setLoading] = useState(true);
  const { announce } = useLiveAnnouncer();

  // Validate session on boot
  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        try {
          const freshUser = await getMeApi(storedToken);
          setUser(freshUser);
          localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
        } catch {
          // Token expired or invalid
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    verifySession();
  }, []);

  const handleAuthSuccess = (res: { access_token: string; user: User }) => {
    setToken(res.access_token);
    setUser(res.user);
    localStorage.setItem(TOKEN_KEY, res.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  };

  const login = async (email: string, password: string) => {
    const res = await loginApi({ email, password });
    handleAuthSuccess(res);
    announce(`Welcome back, ${res.user.full_name}. You are logged in.`, 'assertive');
  };

  const register = async (email: string, password: string, fullName: string) => {
    const res = await registerApi({ email, password, full_name: fullName });
    handleAuthSuccess(res);
    announce(`Registration successful! Welcome to VisionRetail, ${fullName}.`, 'assertive');
  };

  const loginAsGuest = async () => {
    const res = await guestAccessApi();
    handleAuthSuccess(res);
    announce('Guest shopping mode activated. Camera and audio tools are ready.', 'assertive');
  };

  const logout = async () => {
    if (token) {
      try {
        await logoutApi(token);
      } catch {
        // Ignore logout network errors
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    announce('You have been logged out of VisionRetail.', 'polite');
  };

  const forgotPassword = async (email: string): Promise<string> => {
    const res = await forgotPasswordApi(email);
    announce('Password reset instructions generated.', 'polite');
    return res.reset_token || '';
  };

  const resetPassword = async (resetToken: string, newPassword: string) => {
    await resetPasswordApi({ token: resetToken, new_password: newPassword });
    announce('Your password has been reset successfully. Please log in.', 'assertive');
  };

  const isAuthenticated = Boolean(token && user);
  const isGuest = Boolean(user && user.role === 'guest');
  const isAdmin = Boolean(user && user.role === 'admin');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isGuest,
        isAdmin,
        loading,
        login,
        register,
        loginAsGuest,
        logout,
        forgotPassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
