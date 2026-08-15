import React, { useState, useEffect } from 'react';
import { Search, Filter, SlidersHorizontal, X, ArrowUpDown, Check, RefreshCw, ShoppingBag, Sparkles } from 'lucide-react';
import { Book, Genre } from '../types';
import { BookCard } from '../components/BookCard';
import { toPersianDigits } from '../utils/persianUtils';
import { TaaghcheLiveModal } from '../components/TaaghcheLiveModal';

interface BooksPageProps {
  initialSearch?: string;
  initialGenre?: string;
  initialAvailable?: string;
  initialSort?: string;
  onSelectBook: (bookId: string) => void;
}

export const BooksPage: React.FC<BooksPageProps> = ({
  initialSearch = '',
  initialGenre = 'all',
  initialAvailable = 'all',
  initialSort = 'newest',
  onSelectBook,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [availableFilter, setAvailableFilter] = useState(initialAvailable);
  const [sortOption, setSortOption] = useState(initialSort);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [isTaaghcheOpen, setIsTaaghcheOpen] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Fetch Genres
  useEffect(() => {
    fetch('/api/genres')
      .then((res) => res.json())
      .then((data) => setGenres(data.genres || []))
      .catch((err) => console.error(err));
  }, []);

  // Fetch Books
  const fetchBooks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (selectedGenre && selectedGenre !== 'all') params.append('genre', selectedGenre);
      if (availableFilter === 'available') params.append('available', 'true');
      if (availableFilter === 'borrowed') params.append('available', 'borrowed');
      if (sortOption) params.append('sort', sortOption);
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const res = await fetch(`/api/books?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }
      const data = await res.json();
      setBooks(data.books || []);
      setTotalCount(data.pagination?.total || data.total || 0);
      setTotalPages(data.pagination?.totalPages || data.totalPages || 1);
    } catch (err) {
      console.error('Error fetching books:', err);
      // Fallback state on error
      setBooks([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [search, selectedGenre, availableFilter, sortOption, page, limit]);

  const handleClearFilters = () => {
    setSearch('');
    setSelectedGenre('all');
    setAvailableFilter('all');
    setSortOption('newest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search) || selectedGenre !== 'all' || availableFilter !== 'all' || sortOption !== 'newest';

  return (
    <div className="space-y-8 pb-16">
      {/* Page Title Header */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              کاتالوگ جامع کتاب‌های کتابخانه
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              جست‌وجو و بررسی موجودی ۶۰ عنوان کتاب در ۱۲ دسته‌بندی موضوعی با امکان ثبت امانت، رزرو آنلاین و استعلام زنده قیمت طاقچه.
            </p>
          </div>

          <button
            onClick={() => setIsTaaghcheOpen(true)}
            className="self-start md:self-auto inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all group"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>جستجوی زنده در طاقچه</span>
            <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-mono">LIVE</span>
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-6 border-t border-slate-100 dark:border-slate-700/60">
          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="جست‌وجو در عنوان، نویسنده، شابک..."
              className="w-full pl-8 pr-10 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="w-4 h-4 absolute right-3.5 top-3 text-slate-400" />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute left-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Genre Dropdown */}
          <div>
            <select
              value={selectedGenre}
              onChange={(e) => {
                setSelectedGenre(e.target.value);
                setPage(1);
              }}
              aria-label="دسته‌بندی موضوعی کتاب‌ها"
              className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">تمام دسته‌بندی‌ها (۱۲ ژانر)</option>
              {genres.map((g) => (
                <option key={g.id} value={g.slug}>
                  {g.name} ({toPersianDigits(g.bookCount || 0)})
                </option>
              ))}
            </select>
          </div>

          {/* Availability Filter */}
          <div>
            <select
              value={availableFilter}
              onChange={(e) => {
                setAvailableFilter(e.target.value);
                setPage(1);
              }}
              aria-label="فیلتر وضعیت موجودی کتاب"
              className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">تمام وضعیت‌ها</option>
              <option value="available">فقط کتاب‌های موجود (آماده امانت)</option>
              <option value="borrowed">فقط کتاب‌های در حال امانت (قابل رزرو)</option>
            </select>
          </div>

          {/* Sorting */}
          <div>
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="مرتب‌سازی نتایج جستجو"
              className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">جدیدترین‌های کاتالوگ</option>
              <option value="popular">پرمخاطب‌ترین و پرامانت‌ترین</option>
              <option value="rating">بالاترین امتیاز اعضا</option>
              <option value="views">پربازدیدترین</option>
              <option value="title">بر اساس حروف الفبا (عنوان)</option>
              <option value="year">سال انتشار (جدیدترین)</option>
            </select>
          </div>
        </div>

        {/* Active Filters summary */}
        {hasActiveFilters && (
          <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/40 text-xs">
            <div className="flex items-center gap-2 flex-wrap text-slate-500 dark:text-slate-400">
              <span>فیلترهای فعال:</span>
              {search && (
                <span className="px-2.5 py-1 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-medium">
                  جست‌وجو: «{search}»
                </span>
              )}
              {selectedGenre !== 'all' && (
                <span className="px-2.5 py-1 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-medium">
                  ژانر: {genres.find((g) => g.slug === selectedGenre)?.name || selectedGenre}
                </span>
              )}
              {availableFilter !== 'all' && (
                <span className="px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-medium">
                  وضعیت: {availableFilter === 'available' ? 'آماده امانت' : 'در امانت'}
                </span>
              )}
            </div>

            <button
              onClick={handleClearFilters}
              className="text-rose-600 dark:text-rose-400 font-semibold hover:underline shrink-0"
            >
              پاک‌سازی همه فیلترها
            </button>
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between px-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
        <div>
          نمایش <span className="font-bold text-blue-600 dark:text-blue-400">{toPersianDigits(totalCount)}</span> عنوان کتاب
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>تعداد در صفحه:</span>
          <button
            onClick={() => setLimit(12)}
            className={`px-2 py-1 rounded-md font-bold ${limit === 12 ? 'bg-blue-600 text-white' : 'hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            ۱۲
          </button>
          <button
            onClick={() => setLimit(24)}
            className={`px-2 py-1 rounded-md font-bold ${limit === 24 ? 'bg-blue-600 text-white' : 'hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            ۲۴
          </button>
          <button
            onClick={() => setLimit(60)}
            className={`px-2 py-1 rounded-md font-bold ${limit === 60 ? 'bg-blue-600 text-white' : 'hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            همه (۶۰)
          </button>
        </div>
      </div>

      {/* Books Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 mx-auto flex items-center justify-center">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">کتابی با این مشخصات یافت نشد</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            لطفاً املای کلمات را بررسی کنید یا فیلترهای اعمال شده را تغییر دهید.
          </p>
          <button
            onClick={handleClearFilters}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            مشاهده تمام ۶۰ کتاب
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onBorrowSuccess={fetchBooks}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-8">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            صفحه قبل
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pNum = idx + 1;
            return (
              <button
                key={pNum}
                onClick={() => setPage(pNum)}
                className={`w-9 h-9 rounded-xl text-xs font-bold transition-all ${
                  page === pNum
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {toPersianDigits(pNum)}
              </button>
            );
          })}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            صفحه بعد
          </button>
        </div>
      )}

      {/* Live Taaghche Search Modal */}
      <TaaghcheLiveModal
        isOpen={isTaaghcheOpen}
        onClose={() => setIsTaaghcheOpen(false)}
        initialQuery={search}
      />
    </div>
  );
};
