import React, { useState, useEffect } from 'react';
import {
  Search,
  Sparkles,
  BookOpen,
  ArrowLeft,
  Star,
  Users,
  ShieldCheck,
  Clock,
  Compass,
  TrendingUp,
  BookmarkCheck,
  CheckCircle2,
  ShoppingBag,
  ExternalLink,
  Headphones,
} from 'lucide-react';
import { Book, Genre } from '../types';
import { BookCard } from '../components/BookCard';
import { toPersianDigits } from '../utils/persianUtils';
import { TaaghcheLiveModal } from '../components/TaaghcheLiveModal';

interface HomePageProps {
  onNavigate: (view: string, param?: string) => void;
  onSelectBook: (bookId: string) => void;
  onOpenAssistant: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onSelectBook, onOpenAssistant }) => {
  const [heroSearch, setHeroSearch] = useState('');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [popularBooks, setPopularBooks] = useState<Book[]>([]);
  const [newBooks, setNewBooks] = useState<Book[]>([]);
  const [highRatedBooks, setHighRatedBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTaaghcheOpen, setIsTaaghcheOpen] = useState(false);

  const fetchHomeData = async () => {
    try {
      // Use individual try-catches to prevent one failure from breaking the whole page
      const fetchWithFallback = async (url: string, fallback: any) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return fallback;
          return await res.json();
        } catch (e) {
          console.warn(`Fetch failed for ${url}:`, e);
          return fallback;
        }
      };

      const [genresData, popularData, newData, highRatedData] = await Promise.all([
        fetchWithFallback('/api/genres', { genres: [] }),
        fetchWithFallback('/api/books?sort=popular&limit=4', { books: [] }),
        fetchWithFallback('/api/books?sort=newest&limit=4', { books: [] }),
        fetchWithFallback('/api/books?sort=rating&limit=4', { books: [] }),
      ]);

      // Handle array or object returns based on the API response structure
      setGenres(Array.isArray(genresData) ? genresData : (genresData.genres || []));
      setPopularBooks(popularData.books || []);
      setNewBooks(newData.books || []);
      setHighRatedBooks(highRatedData.books || []);
    } catch (err) {
      console.error('Error loading home data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      onNavigate('books', `search=${encodeURIComponent(heroSearch.trim())}`);
    }
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-slate-850 to-slate-900 text-white p-6 sm:p-12 lg:p-16 border border-slate-800 shadow-2xl">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(59,130,246,0.25),rgba(255,255,255,0))]" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>سامانه مدیریت هوشمند و کاتالوگ جامع کتابخانه</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight sm:leading-tight">
            کتاب بعدی زندگی‌ات را پیدا کن
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            مجموعه ۶۰ عنوان کتاب گزینش‌شده در ۱۲ حوزه تخصصی و ادبی با امکان امانت فوری، رزرو آنلاین، محاسبه هوشمند جریمه دیرکرد و مشاوره با دستیار کتابیار.
          </p>

          {/* Search Form */}
          <form onSubmit={handleHeroSearch} className="max-w-xl mx-auto flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="عنوان کتاب، نام نویسنده یا موضوع را بنویسید..."
                className="w-full pl-4 pr-11 py-3.5 text-sm rounded-2xl bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
              />
              <Search className="w-5 h-5 absolute right-4 top-3.5 text-slate-400" />
            </div>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all shrink-0"
            >
              جست‌وجو
            </button>
          </form>

          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-slate-800/80 max-w-2xl mx-auto text-right">
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="text-xl sm:text-2xl font-black text-blue-400">۶۰</div>
              <div className="text-xs text-slate-400 mt-0.5">عنوان کتاب معتبر</div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="text-xl sm:text-2xl font-black text-emerald-400">۱۲</div>
              <div className="text-xs text-slate-400 mt-0.5">ژانر موضوعی جامع</div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="text-xl sm:text-2xl font-black text-indigo-400">۱۴ روز</div>
              <div className="text-xs text-slate-400 mt-0.5">مدت امانت با ۲ تمدید</div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800">
              <div className="text-xl sm:text-2xl font-black text-amber-400">۲۴/۷</div>
              <div className="text-xs text-slate-400 mt-0.5">پاسخ‌گویی کتابیار</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Assistant Banner */}
      <section className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-indigo-700/50">
        <div className="space-y-2 text-center md:text-right">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-200 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-indigo-300" />
            <span>هوش مصنوعی کتابیار</span>
          </div>
          <h2 className="text-2xl font-black">نمی‌دانید چه کتابی را برای مطالعه شروع کنید؟</h2>
          <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed max-w-xl">
            به کتابیار بگویید در چه زمینه‌ای به دنبال کتاب هستید، چه تجاربی از مطالعه قبلی داشته‌اید یا چه هدفی دارید تا دقیق‌ترین پیشنهادات مخزن کتابخانه را به شما ارائه دهد.
          </p>
        </div>
        <button
          onClick={onOpenAssistant}
          className="px-6 py-3.5 rounded-2xl bg-white text-indigo-950 font-bold text-sm shadow-lg hover:bg-indigo-50 transition-all flex items-center gap-2 shrink-0"
        >
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <span>مشاوره هوشمند با کتابیار</span>
        </button>
      </section>

      {/* 2.5 Taaghche Live Store & Direct Access Banner */}
      <section className="bg-gradient-to-r from-sky-900 via-blue-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-sky-700/40 relative overflow-hidden">
        <div className="absolute -left-12 -top-12 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl" />
        <div className="space-y-2 text-center md:text-right relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-200 text-xs font-semibold">
            <ShoppingBag className="w-4 h-4 text-sky-300" />
            <span>اتصال زنده به فروشگاه و پلتفرم طاقچه</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <h2 className="text-2xl font-black">استعلام زنده قیمت، تخفیف‌ها و نسخه صوتی و الکترونیک</h2>
          <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed max-w-2xl">
            به راحتی در میان صدها هزار کتاب موجود در طاقچه به صورت زنده جستجو کنید، قیمت‌های روز را با تخفیف مشاهده نمایید و مستقیماً به نسخه الکترونیکی یا صوتی دسترسی پیدا کنید.
          </p>
        </div>
        <button
          onClick={() => setIsTaaghcheOpen(true)}
          className="relative z-10 px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm shadow-lg shadow-sky-500/30 transition-all flex items-center gap-2 shrink-0"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>جستجوی آنلاین در طاقچه</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-70" />
        </button>
      </section>

      {/* 3. 12 Genres Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              دسته‌بندی‌ها و شاخه‌های مطالعاتی
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              مجموعه کامل ۱۲ ژانر تخصصی و ادبی کتابخانه کتابینو
            </p>
          </div>
          <button
            onClick={() => onNavigate('genres')}
            className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:gap-2 transition-all"
          >
            <span>مشاهده همه ژانرها</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => onNavigate('books', `genre=${g.slug}`)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-right shadow-xs hover:shadow-md hover:border-blue-500/50 hover:-translate-y-0.5 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-slate-700/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {g.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {toPersianDigits(g.bookCount || 5)} عنوان کتاب
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Popular Books */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                پرمخاطب‌ترین و پرامانت‌ترین کتاب‌ها
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                بر اساس آمار بیشترین امانت و مراجعه اعضای کتابخانه
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('books', 'sort=popular')}
            className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:gap-2 transition-all"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {popularBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onBorrowSuccess={fetchHomeData}
            />
          ))}
        </div>
      </section>

      {/* 5. Highest Rated Books */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                برترین کتاب‌ها بر اساس دیدگاه اعضا
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                شاهکارهای دارای بالاترین امتیاز رضایت خوانندگان
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('books', 'sort=rating')}
            className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:gap-2 transition-all"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {highRatedBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onBorrowSuccess={fetchHomeData}
            />
          ))}
        </div>
      </section>

      {/* 6. Newest Arrivals */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                تازه‌ترین عناوین قفسه‌ها
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                کتاب‌های تازه افزوده شده به مخزن کتابخانه
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('books', 'sort=newest')}
            className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:gap-2 transition-all"
          >
            <span>مشاهده همه</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {newBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onSelect={onSelectBook}
              onBorrowSuccess={fetchHomeData}
            />
          ))}
        </div>
      </section>

      {/* 7. Library Rules & Service Standards */}
      <section className="bg-slate-50 dark:bg-slate-800/60 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-slate-700/80">
        <div className="max-w-2xl mx-auto text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            راهنمای فرآیند امانت و قوانین کتابخانه
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            سامانه کتابینو به‌گونه‌ای طراحی شده تا دسترسی عادلانه تمام اعضا به منابع فراهم باشد.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">مدت زمان و تمدید</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              هر عنوان کتاب به مدت ۱۴ روز به امانت داده می‌شود و در صورت عدم وجود صف رزرو، تا ۲ نوبت (هر نوبت ۷ روز) به صورت آنلاین قابل تمدید است.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">رزرو هوشمند کتاب</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              در صورتی که تمام نسخه‌های یک کتاب در امانت باشد، می‌توانید در صف رزرو ثبت‌نام کنید تا به محض بازگشت نسخه، برای شما محفوظ بماند.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">تسویه آنلاین دیرکرد</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              جریمه دیرکرد روزانه ۵,۰۰۰ تومان به صورت خودکار محاسبه شده و از طریق درگاه پرداخت الکترونیک به صورت آنی قابل تسویه است.
            </p>
          </div>
        </div>
      </section>

      {/* Live Taaghche Search & Store Modal */}
      <TaaghcheLiveModal
        isOpen={isTaaghcheOpen}
        onClose={() => setIsTaaghcheOpen(false)}
      />
    </div>
  );
};
