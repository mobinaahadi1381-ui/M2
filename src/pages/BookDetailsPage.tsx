import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Star,
  Bookmark,
  BookOpen,
  Calendar,
  Layers,
  MapPin,
  Building,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare,
  AlertTriangle,
  RotateCcw,
  Check,
} from 'lucide-react';
import { Book, BookCopy, Review } from '../types';
import { toPersianDigits, formatDateFa, getRelativeTimeFa } from '../utils/persianUtils';
import { generateBookCoverSvg } from '../utils/imageFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TaaghcheLiveWidget } from '../components/TaaghcheLiveWidget';

interface BookDetailsPageProps {
  bookId: string;
  onBack: () => void;
  onSelectBook: (bookId: string) => void;
}

export const BookDetailsPage: React.FC<BookDetailsPageProps> = ({ bookId, onBack, onSelectBook }) => {
  const { user, token, openAuthModal, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'summary' | 'copies' | 'reviews'>('summary');

  // Review Form
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBookDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok) {
        setBook(data.book);
      } else {
        showToast(data.error || 'کتاب یافت نشد.', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با سرور.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookDetails();
  }, [bookId, token]);

  const handleToggleFavorite = async () => {
    if (!user || !token) {
      openAuthModal('login');
      return;
    }
    try {
      const res = await fetch(`/api/books/${bookId}/favorite`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setBook((prev: any) => ({ ...prev, isFavorite: data.isFavorite }));
        showToast(data.message, 'success');
        refreshUserData();
      }
    } catch {
      showToast('خطا در انجام عملیات.', 'error');
    }
  };

  const authorizedPost = async (url: string, body?: unknown) => {
    let lastResponse: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        });
        lastResponse = res;
        // Vercel/Firebase can briefly return 401/503 while a cold instance
        // finishes loading the shared cloud state. Retry before showing an error.
        if (res.ok || (res.status !== 401 && res.status < 500)) return res;
        await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
    if (!lastResponse) throw new Error('Network error');
    return lastResponse;
  };

  const handleBorrow = async () => {
    if (!user || !token) {
      openAuthModal('login');
      return;
    }
    setActionLoading(true);
    try {
      const res = await authorizedPost(`/api/books/${bookId}/borrow`);
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        if (user?.id && Array.isArray(data.activeLoans)) {
          try {
            sessionStorage.setItem(
              `ketabino_loans_${user.id}`,
              JSON.stringify(data.activeLoans)
            );
          } catch {
            /* ignore */
          }
        }
        await fetchBookDetails();
        void refreshUserData();
      } else {
        showToast(data.error || 'امکان امانت وجود ندارد.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReserve = async () => {
    if (!user || !token) {
      openAuthModal('login');
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}/reserve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        await fetchBookDetails();
        refreshUserData();
      } else {
        showToast(data.error || 'امکان رزرو کتاب وجود ندارد.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRenewLoan = async (loanId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setActionLoading(true);
    try {
      const res = await authorizedPost(`/api/loans/${loanId}/renew`);
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'تمدید با موفقیت انجام شد.', 'success');
        await fetchBookDetails();
        void refreshUserData();
      } else {
        showToast(data.error || 'امکان تمدید وجود ندارد.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnLoan = async (loanId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/loans/${loanId}/return`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        await fetchBookDetails();
        refreshUserData();
      } else {
        showToast(data.error || 'خطا در بازگرداندن کتاب.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelReservation = async (reservationId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/reservations/${reservationId}/cancel`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        await fetchBookDetails();
        refreshUserData();
      } else {
        showToast(data.error || 'خطا در لغو رزرو.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      openAuthModal('login');
      return;
    }
    if (!commentInput.trim()) {
      showToast('لطفاً متن نظر خود را بنویسید.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/books/${bookId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: ratingInput,
          comment: commentInput.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        setCommentInput('');
        await fetchBookDetails();
      } else {
        showToast(data.error || 'خطا در ثبت دیدگاه.', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با سرور.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-semibold text-slate-500">در حال فراخوانی مشخصات کتاب از کتابخانه...</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="py-24 text-center space-y-4 bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">کتاب مورد نظر یافت نشد</h2>
        <button
          onClick={onBack}
          className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
        >
          بازگشت به کاتالوگ کتاب‌ها
        </button>
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;
  const userLoan = book.userActiveLoan;
  const userReservation = book.userActiveReservation;

  return (
    <div className="space-y-10 pb-20">
      {/* Back Button */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به کاتالوگ کتاب‌ها</span>
        </button>
      </div>

      {/* Main Hero Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Cover Column */}
          <div className="lg:col-span-4 flex flex-col items-center">
            <div className="relative aspect-[2/3] w-full max-w-[280px] sm:max-w-xs rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 shadow-2xl border border-slate-200/90 dark:border-slate-700">
              <img
                src={book.coverUrl}
                alt={book.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = generateBookCoverSvg(
                    book.title,
                    book.authorName,
                    book.genreName
                  );
                }}
                className="w-full h-full object-cover"
              />

              {/* 3D Book Spine Shadow (RTL Persian Spine) */}
              <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/35 via-black/10 to-transparent pointer-events-none" />
              <div className="absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/25 to-transparent pointer-events-none" />

              <button
                onClick={handleToggleFavorite}
                className={`absolute top-4 left-4 p-3 rounded-2xl backdrop-blur-md transition-all shadow-md ${
                  book.isFavorite
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-900/60 text-white/90 hover:bg-slate-900 hover:text-white'
                }`}
                title={book.isFavorite ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
              >
                <Bookmark className={`w-5 h-5 ${book.isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Quick Status Pill under Cover */}
            <div className="mt-4 w-full max-w-[280px] sm:max-w-xs flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-500 dark:text-slate-400">وضعیت موجودی در مخزن:</span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  isAvailable ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {isAvailable ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    {toPersianDigits(book.availableCopies)} نسخه آزاد
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4" />
                    تمام نسخه‌ها در امانت
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Details Column */}
          <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Genre & Rating */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="px-3 py-1 rounded-xl text-xs font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  {book.genreName}
                </span>

                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold">
                  <Star className="w-4 h-4 fill-current text-amber-500" />
                  <span>{toPersianDigits(book.rating.toFixed(1))}</span>
                  <span className="text-slate-400 font-normal">
                    ({toPersianDigits(book.reviewCount || 0)} نظر)
                  </span>
                </div>
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white leading-tight">
                {book.title}
              </h1>

              {/* Author & Publisher Details */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-400 text-xs">نویسنده: </span>
                  <span className="font-bold text-slate-900 dark:text-white">{book.authorName}</span>
                </div>
                {book.translatorName && (
                  <div>
                    <span className="text-slate-400 text-xs">مترجم: </span>
                    <span className="font-bold text-slate-900 dark:text-white">{book.translatorName}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 text-xs">ناشر: </span>
                  <span className="font-bold text-slate-900 dark:text-white">{book.publisherName}</span>
                </div>
              </div>

              {/* Summary Lead */}
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-700/60">
                {book.summary}
              </p>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-400 block">تعداد صفحات</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {toPersianDigits(book.pages)} صفحه
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-400 block">سال انتشار</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {toPersianDigits(book.publicationYear)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-400 block">شماره شابک (ISBN)</span>
                  <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                    {toPersianDigits(book.isbn)}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-400 block">جایگاه در قفسه</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">
                    {book.copies?.[0]?.shelfLocation || `قفسه ${book.genreName}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Interaction Action Banner for Logged in / Active Loans */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-700/60">
              {userLoan ? (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-sm font-bold">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <span>این کتاب در حال حاضر در امانت شماست</span>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      موعد بازگشت: {formatDateFa(userLoan.dueDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => handleRenewLoan(userLoan.id, e)}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      تمدید امانت (+۷ روز)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReturnLoan(userLoan.id)}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 text-xs font-bold transition-colors"
                    >
                      بازگرداندن به کتابخانه
                    </button>
                  </div>
                </div>
              ) : userReservation ? (
                <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 text-sm font-bold">
                    <Clock className="w-5 h-5 text-indigo-600" />
                    <span>شما در جایگاه {toPersianDigits(userReservation.queuePosition)} صف رزرو این کتاب هستید.</span>
                  </div>
                  <button
                    onClick={() => handleCancelReservation(userReservation.id)}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 text-xs font-bold transition-colors"
                  >
                    لغو رزرو
                  </button>
                </div>
              ) : isAvailable ? (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <button
                    onClick={handleBorrow}
                    disabled={actionLoading}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-5 h-5" />
                    <span>امانت گرفتن این کتاب (۱۴ روز)</span>
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    نسخه آماده تحویل در قفسه • امکان ۲ بار تمدید آنلاین
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <button
                    onClick={handleReserve}
                    disabled={actionLoading}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-lg shadow-amber-600/30 transition-all flex items-center justify-center gap-2"
                  >
                    <Clock className="w-5 h-5" />
                    <span>رزرو نوبت امانت</span>
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    به محض بازگشت اولین نسخه، پیامک و اعلان برای شما ارسال خواهد شد.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Taaghche Integration Widget */}
      <TaaghcheLiveWidget
        bookTitle={book.title}
        authorName={book.authorName}
        bookId={book.id}
      />

      {/* Tabs Section */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-4">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'summary'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            معرفی و بررسی تحلیلی
          </button>
          <button
            onClick={() => setActiveTab('copies')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'copies'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            نسخه‌های فیزیکی و قفسه ({toPersianDigits(book.copies?.length || 0)})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'reviews'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            دیدگاه‌های اعضا ({toPersianDigits(book.reviews?.length || 0)})
          </button>
        </div>

        {/* Tab 1: Summary */}
        {activeTab === 'summary' && (
          <div className="pt-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                درباره اثر و محتوای کتاب
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {book.description || book.summary}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-slate-900/60 border border-blue-100 dark:border-slate-700">
              <h4 className="text-xs font-bold text-blue-900 dark:text-blue-300 mb-1">
                چرا باید این کتاب را بخوانید؟
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                این کتاب یکی از منابع برجسته و تأثیرگذار در شاخه {book.genreName} به شمار می‌رود و مخاطب را با بینش عمیق و اصیل نویسنده پیرامون موضوعات محوری آن آشنا می‌سازد.
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Copies Table */}
        {activeTab === 'copies' && (
          <div className="pt-6 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 font-semibold">
                  <th className="pb-3 pr-2">کد نسخه</th>
                  <th className="pb-3">وضعیت فعلی</th>
                  <th className="pb-3">کیفیت ظاهری</th>
                  <th className="pb-3">جایگاه در قفسه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                {book.copies?.map((c: BookCopy) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-750">
                    <td className="py-3 pr-2 font-mono font-bold text-slate-900 dark:text-white">
                      {c.copyCode}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          c.status === 'AVAILABLE'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : c.status === 'BORROWED'
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {c.status === 'AVAILABLE' ? 'آزاد در قفسه' : c.status === 'BORROWED' ? 'در دست امانت' : 'مفقود / ناموجود'}
                      </span>
                    </td>
                    <td className="py-3">
                      {c.condition === 'EXCELLENT' ? 'عالی و تمیز' : c.condition === 'GOOD' ? 'خوب' : 'متوسط'}
                    </td>
                    <td className="py-3">{c.shelfLocation || `قفسه ${book.genreName}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Reviews */}
        {activeTab === 'reviews' && (
          <div className="pt-6 space-y-8">
            {/* Submit Review Form */}
            <form onSubmit={handleSubmitReview} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                ثبت تجربه و دیدگاه درباره کتاب «{book.title}»
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  امتیاز شما به این کتاب
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingInput(star)}
                      className="p-1 text-slate-300 hover:text-amber-400 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= ratingInput
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mr-2">
                    {toPersianDigits(ratingInput)} از ۵ ستاره
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  متن نظر و نقد شما
                </label>
                <textarea
                  rows={3}
                  required
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="نکات مثبت، بخش‌های جذاب و تجربه خواندن این کتاب را با سایر اعضا به اشتراک بگذارید..."
                  className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all"
              >
                {submittingReview ? 'در حال ثبت دیدگاه...' : 'ارسال دیدگاه'}
              </button>
            </form>

            {/* Review List */}
            <div className="space-y-4">
              {book.reviews?.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                  هنوز دیدگاهی برای این کتاب ثبت نشده است. اولین نفری باشید که نظر خود را می‌نویسد.
                </p>
              ) : (
                book.reviews?.map((r: Review) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center">
                          {r.userName?.slice(0, 1) || 'ع'}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">
                            {r.userName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {getRelativeTimeFa(r.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < r.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {r.comment}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Similar Books in Same Genre */}
      {book.similarBooks && book.similarBooks.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            کتاب‌های مشابه در دسته‌بندی «{book.genreName}»
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {book.similarBooks.map((sim: Book) => (
              <div
                key={sim.id}
                onClick={() => onSelectBook(sim.id)}
                className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs hover:border-blue-500 transition-all cursor-pointer group"
              >
                <img
                  src={sim.coverUrl}
                  alt={sim.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = generateBookCoverSvg(
                      sim.title,
                      sim.authorName,
                      sim.genreName
                    );
                  }}
                  className="w-12 aspect-[2/3] object-cover rounded-lg shrink-0 shadow-xs"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {sim.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {sim.authorName}
                  </p>
                  <div className="flex items-center gap-1 text-amber-500 text-[10px] font-bold mt-1">
                    <Star className="w-3 h-3 fill-current" />
                    <span>{toPersianDigits(sim.rating.toFixed(1))}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
