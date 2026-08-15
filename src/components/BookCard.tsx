import React, { useState } from 'react';
import { Star, Bookmark, BookOpen, Layers, CheckCircle2, Clock } from 'lucide-react';
import { Book } from '../types';
import { toPersianDigits } from '../utils/persianUtils';
import { generateBookCoverSvg } from '../utils/imageFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface BookCardProps {
  book: Book;
  onSelect: (bookId: string) => void;
  onBorrowSuccess?: () => void;
}

export const BookCard: React.FC<BookCardProps> = ({ book, onSelect, onBorrowSuccess }) => {
  const { user, token, openAuthModal, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [imgSrc, setImgSrc] = useState<string>(book.coverUrl || '');
  const [isFav, setIsFav] = useState<boolean>(Boolean(book.isFavorite));
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleImageError = () => {
    setImgSrc(generateBookCoverSvg(book.title, book.authorName, book.genreName));
  };

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !token) {
      openAuthModal('login');
      return;
    }

    try {
      const res = await fetch(`/api/books/${book.id}/favorite`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setIsFav(data.isFavorite);
        showToast(data.message, 'success');
        refreshUserData();
      } else {
        showToast(data.error || 'خطا در افزودن به علاقه‌مندی‌ها', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با سرور', 'error');
    }
  };

  const handleQuickAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !token) {
      openAuthModal('login');
      return;
    }

    setIsProcessing(true);
    try {
      if (book.availableCopies > 0) {
        // Quick Borrow
        const res = await fetch(`/api/books/${book.id}/borrow`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
        }
      });
        const data = await res.json();
        if (res.ok) {
          showToast(data.message || 'کتاب با موفقیت به امانت شما ثبت شد.', 'success');
          if (onBorrowSuccess) onBorrowSuccess();
          refreshUserData();
        } else {
          showToast(data.error || 'امکان ثبت امانت وجود ندارد.', 'error');
        }
      } else {
        // Quick Reserve
        const res = await fetch(`/api/books/${book.id}/reserve`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
        }
      });
        const data = await res.json();
        if (res.ok) {
          showToast(data.message || 'کتاب با موفقیت رزرو شد.', 'success');
          if (onBorrowSuccess) onBorrowSuccess();
          refreshUserData();
        } else {
          showToast(data.error || 'امکان رزرو کتاب وجود ندارد.', 'error');
        }
      }
    } catch {
      showToast('خطا در انجام عملیات. لطفاً مجدداً تلاش کنید.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const isAvailable = book.availableCopies > 0;

  return (
    <div
      onClick={() => onSelect(book.id)}
      className="group relative flex flex-col bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer hover:-translate-y-1"
    >
      {/* Top Media / Book Cover */}
      <div className="relative aspect-[2/3] w-full bg-slate-100 dark:bg-slate-900 overflow-hidden shadow-inner">
        <img
          src={imgSrc}
          alt={book.title}
          onError={handleImageError}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* 3D Book Spine Shadow Overlay (Right-side for RTL Persian books) */}
        <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/30 via-black/10 to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none" />

        {/* Favorite Button Overlay */}
        <button
          onClick={handleToggleFavorite}
          className={`absolute top-2.5 left-2.5 p-1.5 rounded-lg backdrop-blur-md transition-all shadow-sm ${
            isFav
              ? 'bg-rose-500 text-white'
              : 'bg-slate-900/60 text-white/90 hover:bg-slate-900/80 hover:text-white'
          }`}
          title={isFav ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
        </button>

        {/* Rating Badge */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900/75 backdrop-blur-md text-amber-400 text-[11px] font-bold shadow-xs">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span>{toPersianDigits(book.rating.toFixed(1))}</span>
        </div>

        {/* Availability Badge */}
        <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between pointer-events-none">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold backdrop-blur-md shadow-xs ${
              isAvailable
                ? 'bg-emerald-500/95 text-white'
                : 'bg-amber-600/95 text-white'
            }`}
          >
            {isAvailable ? (
              <>
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>{toPersianDigits(book.availableCopies)} موجود</span>
              </>
            ) : (
              <>
                <Clock className="w-3 h-3 shrink-0" />
                <span>در امانت</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          {/* Genre & Year */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300">
              {book.genreName}
            </span>
            <span>{toPersianDigits(book.publicationYear)}</span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {book.title}
          </h3>

          {/* Author */}
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">
            اثر {book.authorName}
          </p>

          {/* Summary */}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
            {book.summary}
          </p>
        </div>

        {/* Footer Meta & Quick Action */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Layers className="w-3 h-3" />
            <span>{toPersianDigits(book.pages)} ص</span>
          </div>

          <button
            onClick={handleQuickAction}
            disabled={isProcessing}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all shrink-0 ${
              isAvailable
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-600 hover:text-white dark:hover:bg-amber-600 dark:hover:text-white'
            }`}
          >
            {isProcessing
              ? '...'
              : isAvailable
              ? 'امانت'
              : 'رزرو'}
          </button>
        </div>
      </div>
    </div>
  );
};
