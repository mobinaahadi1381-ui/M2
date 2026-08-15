import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Bookmark,
  AlertTriangle,
  Bell,
  History,
  Settings,
  Shield,
  CreditCard,
  User,
  CheckCircle2,
  XCircle,
  RotateCcw,
  BookOpen,
  ArrowLeft,
  Lock,
  Phone,
  Mail,
  Check,
} from 'lucide-react';
import { Loan, Reservation, Book, Fine, AppNotification, ReadingHistoryItem } from '../types';
import { toPersianDigits, formatToman, formatDateFa, getRelativeTimeFa } from '../utils/persianUtils';
import { generateBookCoverSvg } from '../utils/imageFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PaymentModal } from '../components/PaymentModal';

interface UserDashboardPageProps {
  initialTab?: string;
  onSelectBook: (bookId: string) => void;
  onNavigate: (view: string, param?: string) => void;
}

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  initialTab = 'overview',
  onSelectBook,
  onNavigate,
}) => {
  const { user, token, settings, updateProfile, updateSettings, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [favorites, setFavorites] = useState<Book[]>([]);
  const [fines, setFines] = useState<Fine[]>([]);
  const [totalUnpaidFine, setTotalUnpaidFine] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected Fine for Mock Payment
  const [selectedFineForPay, setSelectedFineForPay] = useState<Fine | null>(null);

  // Profile Form State
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const fetchDashboardData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [loansRes, favsRes, finesRes, notifsRes, historyRes] = await Promise.all([
        fetch('/api/books', { headers: { Authorization: `Bearer ${token}` } }), // Will load books and reservations context
        fetch('/api/favorites', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/fines', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const [favsData, finesData, notifsData, historyData] = await Promise.all([
        favsRes.json(),
        finesRes.json(),
        notifsRes.json(),
        historyRes.json(),
      ]);

      setFavorites(favsData.favorites || []);
      setFines(finesData.fines || []);
      setTotalUnpaidFine(finesData.totalUnpaid || 0);
      setNotifications(notifsData.notifications || []);
      setReadingHistory(historyData.readingHistory || []);

      // Fetch user specific loans & reservations
      const meRes = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      const meData = await meRes.json();
      if (meData.user) {
        // Direct queries for user loans
        const booksWithLoans = await fetch('/api/books?limit=60', { headers: { Authorization: `Bearer ${token}` } });
        const bData = await booksWithLoans.json();
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const loansCacheKey = user?.id ? `ketabino_loans_${user.id}` : null;

  const mergeLoanLists = (primary: Loan[], secondary: Loan[]) => {
    const map = new Map<string, Loan>();
    const score = (l: Loan) =>
      (Number((l as any).renewCount ?? (l as any).renewalCount ?? 0) || 0) * 1e15 +
      (l.dueDate ? Date.parse(String(l.dueDate)) || 0 : 0);
    for (const list of [secondary, primary]) {
      for (const l of list) {
        if (!l?.bookId) continue;
        const prev = map.get(l.bookId);
        if (!prev || score(l) >= score(prev)) map.set(l.bookId, l);
      }
    }
    return Array.from(map.values());
  };

  // Load Loans and Reservations from dedicated user endpoint (reliable on Vercel)
  const loadUserLoansAndReservations = async () => {
    if (!token) return;

    // Restore last known list immediately so UI never jumps to zero
    if (loansCacheKey) {
      try {
        const cached = sessionStorage.getItem(loansCacheKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length) setLoans(parsed);
        }
      } catch {
        /* ignore */
      }
    }

    try {
      const res = await fetch('/api/user/loans', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        const serverLoans: Loan[] = data.loans || [];
        setLoans((prev) => {
          // Never replace a non-empty list with an empty server response (cold start glitch)
          const merged =
            serverLoans.length === 0 && prev.length > 0
              ? prev
              : mergeLoanLists(serverLoans, prev);
          if (loansCacheKey) {
            try {
              sessionStorage.setItem(loansCacheKey, JSON.stringify(merged));
            } catch {
              /* ignore */
            }
          }
          return merged;
        });
        setReservations(data.reservations || []);
        return;
      }
      // Fallback: scan books list
      const booksRes = await fetch('/api/books?limit=60', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const booksData = await booksRes.json();
      const userLoansList: Loan[] = [];
      const userResList: Reservation[] = [];
      for (const b of booksData.books || []) {
        if (b.userActiveLoan) userLoansList.push(b.userActiveLoan);
        if (b.userActiveReservation) userResList.push(b.userActiveReservation);
      }
      setLoans((prev) => mergeLoanLists(userLoansList, prev));
      setReservations(userResList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    loadUserLoansAndReservations();
  }, [token]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone || '');
    }
  }, [user]);

  const authorizedPost = async (url: string, body?: Record<string, unknown>) => {
    let lastResponse: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        lastResponse = res;
        if (res.ok || (res.status !== 401 && res.status < 500)) return res;
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
    if (!lastResponse) throw new Error('Network error');
    return lastResponse;
  };

  const handleRenewLoan = async (loanId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    try {
      const loan = loans.find((l) => l.id === loanId);
      const res = await authorizedPost(`/api/loans/${loanId}/renew`, {
        bookId: loan?.bookId,
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'تمدید با موفقیت انجام شد.', 'success');
        if (data.loan) {
          // Trust server dueDate; keep one row per book (no duplicates)
          setLoans((prev) => {
            const updated = data.loan;
            const rest = prev.filter(
              (l) => l.id !== loanId && l.id !== updated.id && l.bookId !== updated.bookId
            );
            return [...rest, { ...updated }];
          });
        }
        // Avoid instant cloud reload — can briefly overwrite with pre-renew date
        void refreshUserData();
      } else {
        showToast(data.error || 'امکان تمدید وجود ندارد.', 'error');
        await loadUserLoansAndReservations();
      }
    } catch {
      showToast('خطا در انجام عملیات.', 'error');
    }
  };

  const handleReturnLoan = async (loanId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    try {
      const res = await authorizedPost(`/api/loans/${loanId}/return`);
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'کتاب بازگردانده شد.', 'success');
        setLoans((prev) => prev.filter((l) => l.id !== loanId));
        void refreshUserData();
      } else {
        showToast(data.error || 'خطا در بازگرداندن کتاب.', 'error');
      }
    } catch {
      showToast('خطا در انجام عملیات.', 'error');
    }
  };

  const handleCancelReservation = async (reservationId: string) => {
    try {
      const res = await fetch(`/api/reservations/${reservationId}/cancel`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        await loadUserLoansAndReservations();
        refreshUserData();
      } else {
        showToast(data.error || 'خطا در لغو رزرو.', 'error');
      }
    } catch {
      showToast('خطا در انجام عملیات.', 'error');
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        refreshUserData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfile({ fullName, phone });
    if (res.success) {
      showToast('اطلاعات کاربری با موفقیت به‌روز شد.', 'success');
    } else {
      showToast(res.error || 'خطا در ذخیره اطلاعات.', 'error');
    }
    setSavingProfile(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.', 'error');
      return;
    }
    setChangingPass(true);
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('رمز عبور با موفقیت تغییر کرد.', 'success');
        setCurrentPassword('');
        setNewPassword('');
      } else {
        showToast(data.error || 'خطا در تغییر رمز عبور.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  if (!user) {
    // Token exists but profile still loading — don't kick the user to home.
    if (token) {
      return (
        <div className="py-24 text-center text-sm text-slate-500 dark:text-slate-400">
          در حال بارگذاری حساب کاربری...
        </div>
      );
    }
    return (
      <div className="py-24 text-center space-y-4 bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700">
        <User className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">لطفاً ابتدا وارد حساب خود شوید</h2>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
        >
          بازگشت به صفحه نخست
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Top Profile Summary Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-blue-500/20"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {user.fullName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                {user.role === 'admin' ? 'مدیر ارشد' : 'عضو کتابخانه'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {user.email} • عضویت از {user.membershipDate}
            </p>
          </div>
        </div>

        {/* Top Badges */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          {totalUnpaidFine > 0 && (
            <div className="flex-1 md:flex-initial p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs text-center">
              <span className="block text-[10px] text-rose-500 font-semibold">جریمه پرداخت‌نشده:</span>
              <span className="font-bold">{formatToman(totalUnpaidFine)}</span>
            </div>
          )}
          <div className="flex-1 md:flex-initial p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-xs text-center">
            <span className="block text-[10px] text-blue-500 font-semibold">امانت فعال:</span>
            <span className="font-bold">{toPersianDigits(loans.length)} جلد</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'خلاصه وضعیت', icon: User },
          { id: 'loans', label: `امانت‌های جاری (${toPersianDigits(loans.length)})`, icon: Clock },
          { id: 'reservations', label: `رزروها (${toPersianDigits(reservations.length)})`, icon: Calendar },
          { id: 'favorites', label: `علاقه‌مندی‌ها (${toPersianDigits(favorites.length)})`, icon: Bookmark },
          { id: 'fines', label: `جریمه‌ها (${toPersianDigits(fines.length)})`, icon: AlertTriangle },
          { id: 'notifications', label: `اعلان‌ها (${toPersianDigits(notifications.filter((n) => !n.isRead).length)})`, icon: Bell },
          { id: 'history', label: 'تاریخچه مطالعه', icon: History },
          { id: 'settings', label: 'تنظیمات و امنیت', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                <Clock className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {toPersianDigits(loans.length)} جلد
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">کتاب‌های در امانت جاری</div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {toPersianDigits(reservations.length)} مورد
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">رزروهای فعال در صف</div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
                <Bookmark className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {toPersianDigits(favorites.length)} عنوان
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">کتاب‌های نشان‌شده</div>
            </div>

            <div className="p-5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {formatToman(totalUnpaidFine)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">مجموع جریمه دیرکرد</div>
            </div>
          </div>

          {/* Quick Active Loans Table in Overview */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">امانت‌های فعال</h3>
              <button
                onClick={() => setActiveTab('loans')}
                className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                مشاهده و مدیریت کامل
              </button>
            </div>

            {loans.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                در حال حاضر هیچ کتابی در امانت شما نیست. از کاتالوگ کتاب‌ها دیدن فرمایید.
              </p>
            ) : (
              <div className="space-y-3">
                {loans.map((loan) => (
                  <div
                    key={loan.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4"
                  >
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{loan.bookTitle}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        تاریخ امانت: {formatDateFa(loan.borrowDate)} • موعد بازگشت: {formatDateFa(loan.dueDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleRenewLoan(loan.id, e)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700"
                      >
                        تمدید
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleReturnLoan(loan.id, e)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        بازگرداندن
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Loans */}
      {activeTab === 'loans' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">امانت‌های جاری شما</h2>
              <p className="text-xs text-slate-500 mt-1">
                سقف مجاز امانت همزمان ۴ جلد کتاب است.
              </p>
            </div>
            <button
              onClick={() => onNavigate('books')}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700"
            >
              امانت کتاب جدید
            </button>
          </div>

          {loans.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Clock className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-xs">هیچ کتابی در دست امانت ندارید.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {loans.map((loan) => (
                <div
                  key={loan.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-16 rounded-xl bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
                      {loan.bookCover && (
                        <img src={loan.bookCover} alt={loan.bookTitle} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{loan.bookTitle}</h3>
                      <p className="text-xs text-slate-500 mt-1">کد نسخه: {loan.copyCode}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          امانت: {formatDateFa(loan.borrowDate)}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          موعد بازگشت: {formatDateFa(loan.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={(e) => handleRenewLoan(loan.id, e)}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-xs transition-colors"
                    >
                      تمدید امانت (+۷ روز)
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleReturnLoan(loan.id, e)}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      بازگرداندن به قفسه
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Reservations */}
      {activeTab === 'reservations' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">رزروهای فعال در صف</h2>
            <p className="text-xs text-slate-500 mt-1">
              به محض بازگشت کتاب به مخزن، نسخه به نام شما محفوظ خواهد ماند.
            </p>
          </div>

          {reservations.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Calendar className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-xs">هیچ رزروی در صف انتظار ندارید.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reservations.map((res) => (
                <div
                  key={res.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{res.bookTitle}</h3>
                    <p className="text-xs text-slate-500 mt-1">تاریخ ثبت رزرو: {formatDateFa(res.reservationDate)}</p>
                    <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                      جایگاه در صف: نفر {toPersianDigits(res.queuePosition)}
                    </span>
                  </div>

                  <button
                    onClick={() => handleCancelReservation(res.id)}
                    className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    لغو رزرو
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Favorites */}
      {activeTab === 'favorites' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">کتاب‌های برگزیده و نشان‌شده</h2>
            <p className="text-xs text-slate-500 mt-1">
              عناوین مورد علاقه شما برای مطالعه در آینده.
            </p>
          </div>

          {favorites.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Bookmark className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-xs">هیچ کتابی را به لیست علاقه‌مندی‌ها اضافه نکرده‌اید.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {favorites.map((b) => (
                <div
                  key={b.id}
                  onClick={() => onSelectBook(b.id)}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-all cursor-pointer group"
                >
                  <img
                    src={b.coverUrl}
                    alt={b.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = generateBookCoverSvg(b.title, b.authorName, b.genreName);
                    }}
                    className="w-12 aspect-[2/3] object-cover rounded-lg shrink-0 shadow-xs"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600">
                      {b.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">{b.authorName}</p>
                    <span className="inline-block mt-1.5 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                      مشاهده جزئیات
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Fines */}
      {activeTab === 'fines' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">جریمه‌های دیرکرد و تسویه حساب</h2>
              <p className="text-xs text-slate-500 mt-1">
                نرخ جریمه دیرکرد روزانه ۵,۰۰۰ تومان محاسبه می‌گردد.
              </p>
            </div>
            {totalUnpaidFine > 0 && (
              <div className="text-left">
                <span className="text-xs text-slate-400 block">مبلغ قابل پرداخت:</span>
                <span className="text-base font-black text-rose-600 dark:text-rose-400">
                  {formatToman(totalUnpaidFine)}
                </span>
              </div>
            )}
          </div>

          {fines.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 opacity-80" />
              <p className="text-xs text-emerald-600 font-bold">هیچ جریمه دیرکردی برای شما ثبت نشده است.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {fines.map((fine) => (
                <div
                  key={fine.id}
                  className={`p-5 rounded-2xl border flex items-center justify-between gap-4 ${
                    fine.status === 'unpaid'
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{fine.bookTitle}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          fine.status === 'unpaid'
                            ? 'bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                            : 'bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
                        }`}
                      >
                        {fine.status === 'unpaid' ? 'پرداخت‌نشده' : 'تسویه شده'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{fine.reason}</p>
                    <div className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                      مبلغ: {formatToman(fine.amount)}
                    </div>
                  </div>

                  {fine.status === 'unpaid' ? (
                    <button
                      onClick={() => setSelectedFineForPay(fine)}
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>پرداخت آنلاین</span>
                    </button>
                  ) : (
                    <div className="text-left text-xs text-emerald-700 dark:text-emerald-300 font-bold">
                      پرداخت شده در {formatDateFa(fine.paidAt)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">اعلان‌های سامانه</h2>
            {notifications.some((n) => !n.isRead) && (
              <button
                onClick={handleMarkAllNotifsRead}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                علامت‌گذاری همه به عنوان خوانده‌شده
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-12">اعلانی در سامانه موجود نیست.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-2xl border transition-colors ${
                    n.isRead
                      ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700'
                      : 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white">{n.title}</h4>
                    <span className="text-[10px] text-slate-400">{getRelativeTimeFa(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Reading History */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">تاریخچه مطالعه و فعالیت‌ها</h2>
          {readingHistory.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-12">تاریخچه‌ای ثبت نشده است.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {readingHistory.map((h) => (
                <div key={h.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {h.action === 'borrow' ? 'امانت کتاب' : h.action === 'return' ? 'بازگرداندن کتاب' : 'مشاهده کتاب'} «{h.bookTitle}»
                    </span>
                  </div>
                  <span className="text-slate-400">{getRelativeTimeFa(h.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 8: Settings */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">ویرایش مشخصات فردی</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                نام و نام خانوادگی
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                شماره تماس همراه
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
            >
              {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
            </button>
          </form>

          {/* Change Password Form */}
          <form
            onSubmit={handleChangePassword}
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">تغییر رمز عبور</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                رمز عبور فعلی
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                رمز عبور جدید
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="حداقل ۶ کاراکتر"
                className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={changingPass}
              className="px-6 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-700 text-white font-bold text-xs shadow-xs"
            >
              {changingPass ? 'در حال ارسال...' : 'به‌روزرسانی رمز عبور'}
            </button>
          </form>
        </div>
      )}

      {/* Mock Payment Gateway Modal */}
      {selectedFineForPay && (
        <PaymentModal
          fine={selectedFineForPay}
          onClose={() => setSelectedFineForPay(null)}
          onPaymentSuccess={() => {
            fetchDashboardData();
            loadUserLoansAndReservations();
          }}
        />
      )}
    </div>
  );
};
