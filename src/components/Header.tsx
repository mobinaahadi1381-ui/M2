import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Moon,
  Sun,
  Bell,
  User,
  LogOut,
  Bookmark,
  Clock,
  Calendar,
  AlertTriangle,
  Settings,
  Shield,
  Sparkles,
  ChevronDown,
  X,
  Menu,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toPersianDigits } from '../utils/persianUtils';

interface HeaderProps {
  currentView?: string;
  activeView?: string;
  onNavigate: (view: string, param?: string) => void;
  onOpenAssistant: () => void;
  onOpenTaaghcheModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  activeView,
  onNavigate,
  onOpenAssistant,
  onOpenTaaghcheModal,
}) => {
  const effectiveView = activeView || currentView || 'home';
  const {
    user,
    logout,
    theme,
    toggleTheme,
    openAuthModal,
    activeLoansCount,
    unreadNotificationsCount,
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('books', `search=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => onNavigate('home')}>
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-500 dark:to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 text-white">
              <BookOpen className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  کتابینو
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-xs font-semibold rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  سامانه هوشمند
                </span>
              </div>
              <p className="hidden md:block text-xs text-slate-700 dark:text-slate-200">
                کتاب بعدی زندگی‌ات را پیدا کن
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => onNavigate('home')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentView === 'home'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              صفحه نخست
            </button>
            <button
              onClick={() => onNavigate('books')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentView === 'books'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              کاتالوگ کتاب‌ها (۶۰ کتاب)
            </button>
            <button
              onClick={() => onNavigate('genres')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentView === 'genres'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              دسته‌بندی‌ها
            </button>
            <button
              onClick={() => onNavigate('recommendations')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                currentView === 'recommendations'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              پیشنهادهای هوشمند
            </button>
            <button
              onClick={onOpenAssistant}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-indigo-500" />
              کتابیار
            </button>
            {onOpenTaaghcheModal && (
              <button
                onClick={onOpenTaaghcheModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition-colors"
                title="جستجو و بررسی زنده قیمت و خرید در طاقچه"
              >
                <ShoppingBag className="w-4 h-4 text-sky-500" />
                <span>فروشگاه طاقچه</span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                  زنده
                </span>
              </button>
            )}
          </nav>

          {/* Quick Search Header Form */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative max-w-xs w-full">
            <input
              type="text"
              placeholder="جست‌وجوی عنوان، نویسنده، شابک..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <button
              type="submit"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Right Action Icons & User State */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={theme === 'dark' ? 'حالت روز' : 'حالت شب'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* If Logged In: Notifications & User Dropdown */}
            {user ? (
              <>
                {/* Notifications Button */}
                <button
                  onClick={() => onNavigate('dashboard', 'tab=notifications')}
                  className="relative p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="اعلان‌ها"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {toPersianDigits(unreadNotificationsCount)}
                    </span>
                  )}
                </button>

                {/* User Dropdown */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2.5 p-1.5 pl-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors"
                  >
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-8 h-8 rounded-lg object-cover ring-2 ring-blue-500/20"
                    />
                    <div className="hidden sm:block text-right">
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        {user.fullName}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {user.role === 'admin' ? 'مدیر ارشد' : 'عضو کتابخانه'}
                      </div>
                    </div>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{user.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                        <div className="mt-2 flex items-center gap-2">
                          {user.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                              <Shield className="w-3 h-3" /> مدیر سامانه
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">
                              <User className="w-3 h-3" /> عضو فعال
                            </span>
                          )}
                          {activeLoansCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                              {toPersianDigits(activeLoansCount)} امانت جاری
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="py-1">
                        {user.role === 'admin' && (
                          <button
                            onClick={() => {
                              onNavigate('admin');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                          >
                            <Shield className="w-4 h-4" />
                            پنل مدیریت کتابخانه
                          </button>
                        )}
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=overview');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <User className="w-4 h-4 text-slate-400" />
                          داشبورد کاربری
                        </button>
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=loans');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <Clock className="w-4 h-4 text-slate-400" />
                          امانت‌های جاری
                          {activeLoansCount > 0 && (
                            <span className="mr-auto text-xs px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                              {toPersianDigits(activeLoansCount)}
                            </span>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=reservations');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <Calendar className="w-4 h-4 text-slate-400" />
                          رزروهای من
                        </button>
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=favorites');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <Bookmark className="w-4 h-4 text-slate-400" />
                          علاقه‌مندی‌ها
                        </button>
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=fines');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <AlertTriangle className="w-4 h-4 text-slate-400" />
                          جریمه‌ها و تسویه
                        </button>
                        <button
                          onClick={() => {
                            onNavigate('dashboard', 'tab=settings');
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <Settings className="w-4 h-4 text-slate-400" />
                          تنظیمات و امنیت
                        </button>
                      </div>

                      <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-700/60">
                        <button
                          onClick={() => {
                            logout();
                            setIsUserMenuOpen(false);
                            onNavigate('home');
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          خروج از حساب
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  ورود
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="px-4 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all"
                >
                  ثبت‌نام در کتابخانه
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2.5 lg:hidden rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 dark:border-slate-800 space-y-2 animate-in fade-in slide-in-from-top-2">
            <form onSubmit={handleSearchSubmit} className="relative pb-2">
              <input
                type="text"
                placeholder="جست‌وجوی کتاب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <button type="submit" className="absolute left-3 top-2.5 text-slate-400">
                <Search className="w-4 h-4" />
              </button>
            </form>

            <button
              onClick={() => {
                onNavigate('home');
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              صفحه نخست
            </button>
            <button
              onClick={() => {
                onNavigate('books');
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              کاتالوگ کتاب‌ها (۶۰ کتاب)
            </button>
            <button
              onClick={() => {
                onNavigate('genres');
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              دسته‌بندی‌ها (۱۲ ژانر)
            </button>
            <button
              onClick={() => {
                onNavigate('recommendations');
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              پیشنهادهای هوشمند
            </button>
            <button
              onClick={() => {
                onOpenAssistant();
                setIsMobileMenuOpen(false);
              }}
              className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
            >
              دستیار هوشمند کتابیار
            </button>
            {onOpenTaaghcheModal && (
              <button
                onClick={() => {
                  onOpenTaaghcheModal();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-right px-4 py-2.5 rounded-lg text-sm font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/50 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4" />
                  <span>فروشگاه و قیمت‌های زنده طاقچه</span>
                </div>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">
                  زنده
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
