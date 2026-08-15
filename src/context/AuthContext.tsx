import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, UserSettings } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  settings: UserSettings | null;
  theme: 'light' | 'dark';
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  activeLoansCount: number;
  activeReservationsCount: number;
  favoritesCount: number;
  unreadNotificationsCount: number;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (fullName: string, email: string, password: string, phone?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (data: { fullName?: string; phone?: string; avatarUrl?: string }) => Promise<{ success: boolean; error?: string }>;
  updateSettings: (newSettings: Partial<UserSettings>) => Promise<{ success: boolean; error?: string }>;
  toggleTheme: () => void;
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  refreshUserData: (authToken?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('ketabino_token'));
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('ketabino_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

  const [activeLoansCount, setActiveLoansCount] = useState(0);
  const [activeReservationsCount, setActiveReservationsCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  // Apply Theme to DOM
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('ketabino_theme', theme);
  }, [theme]);

  const refreshUserData = useCallback(async (authToken?: string) => {
    const activeToken = authToken ?? token;
    if (!activeToken) {
      setUser(null);
      setSettings(null);
      setActiveLoansCount(0);
      setActiveReservationsCount(0);
      setFavoritesCount(0);
      setUnreadNotificationsCount(0);
      setIsLoading(false);
      return;
    }

    // Vercel serverless functions can briefly return 503 while Firebase/Firestore
    // is warming up. Never log the user out because of a temporary 5xx/network
    // response. Only remove the token after a confirmed 401.
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    try {
      let lastStatus = 0;
      let data: any = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${activeToken}` },
          });
          lastStatus = res.status;
          data = await res.json().catch(() => ({}));

          if (res.ok && data.user) break;
          if (res.status === 401) break;

          // 5xx responses are temporary in a serverless environment.
          if (res.status >= 500) {
            await sleep(500 * (attempt + 1));
            continue;
          }
          break;
        } catch (err) {
          if (attempt === 2) throw err;
          await sleep(500 * (attempt + 1));
        }
      }

      if (data?.user) {
        setUser(data.user);
        if (data.settings) {
          setSettings(data.settings);
          if (data.settings.theme === 'dark' || data.settings.theme === 'light') {
            setTheme(data.settings.theme);
          }
        }
        setActiveLoansCount(data.user.activeLoansCount || 0);
        setActiveReservationsCount(data.user.activeReservationsCount || 0);
        setFavoritesCount(data.user.favoritesCount || 0);
        setUnreadNotificationsCount(data.user.unreadNotificationsCount || 0);
      } else if (lastStatus === 401) {
        // A confirmed unauthorized response means the token is actually invalid.
        localStorage.removeItem('ketabino_token');
        setToken(null);
        setUser(null);
        setSettings(null);
        setActiveLoansCount(0);
        setActiveReservationsCount(0);
        setFavoritesCount(0);
        setUnreadNotificationsCount(0);
      } else {
        // Keep the current session on temporary server/network failures.
        console.warn('Could not refresh session yet; keeping stored token.');
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
      // Do not clear a valid-looking stored token on transient failures.
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshUserData();
  }, [refreshUserData]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در ورود به حساب کاربری.' };
      }

      localStorage.setItem('ketabino_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setIsAuthModalOpen(false);
      await refreshUserData(data.token);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'عدم برقراری ارتباط با سرور. لطفاً دوباره تلاش نمایید.' };
    }
  };

  const register = async (fullName: string, email: string, password: string, phone?: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در ایجاد حساب کاربری.' };
      }

      localStorage.setItem('ketabino_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setIsAuthModalOpen(false);
      await refreshUserData(data.token);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'عدم برقراری ارتباط با سرور. لطفاً دوباره تلاش نمایید.' };
    }
  };

  const logout = () => {
    localStorage.removeItem('ketabino_token');
    setToken(null);
    setUser(null);
    setSettings(null);
    setActiveLoansCount(0);
    setActiveReservationsCount(0);
    setFavoritesCount(0);
    setUnreadNotificationsCount(0);
  };

  const updateProfile = async (profileData: { fullName?: string; phone?: string; avatarUrl?: string }) => {
    if (!token) return { success: false, error: 'عدم دسترسی.' };
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      setUser(data.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: 'خطا در به‌روزرسانی اطلاعات.' };
    }
  };

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    if (!token) return { success: false, error: 'عدم دسترسی.' };
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newSettings),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      setSettings(data.settings);
      if (data.settings.theme === 'dark' || data.settings.theme === 'light') {
        setTheme(data.settings.theme);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: 'خطا در ذخیره تنظیمات.' };
    }
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (user && token) {
      updateSettings({ theme: next });
    }
  };

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        settings,
        theme,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        activeLoansCount,
        activeReservationsCount,
        favoritesCount,
        unreadNotificationsCount,
        login,
        register,
        logout,
        updateProfile,
        updateSettings,
        toggleTheme,
        openAuthModal,
        closeAuthModal,
        refreshUserData,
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
