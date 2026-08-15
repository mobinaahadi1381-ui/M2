import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  ShoppingBag,
  ExternalLink,
  Star,
  Tag,
  Volume2,
  BookOpen,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { LiveTaaghcheData } from '../types';
import { toPersianDigits } from '../utils/persianUtils';

interface TaaghcheLiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export const TaaghcheLiveModal: React.FC<TaaghcheLiveModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<LiveTaaghcheData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) {
        setQuery(initialQuery);
        performSearch(initialQuery);
      } else if (!searched) {
        // default popular query
        performSearch('پرفروش‌ترین');
      }
    }
  }, [isOpen, initialQuery]);

  const performSearch = async (term: string) => {
    if (!term.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/taaghche/search?q=${encodeURIComponent(term.trim())}`);
      const data = await res.json();
      setResults(data.items || []);
    } catch (err) {
      console.error('Error searching Taaghche:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black">جستجوی زنده در طاقچه</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">
                  Live API
                </span>
              </div>
              <p className="text-xs text-blue-100">
                مشاهده مستقیم قیمت، تخفیف‌ها، فرمت‌ها و لینک خرید صدها هزار کتاب طاقچه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850/60">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="نام کتاب یا نویسنده را برای جستجو در طاقچه بنویسید..."
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600 text-slate-800 dark:text-white"
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all flex items-center gap-2"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>جستجو</span>
            </button>
          </form>

          {/* Quick suggestions */}
          <div className="flex items-center gap-2 mt-3 overflow-x-auto text-xs pb-1">
            <span className="text-slate-400 whitespace-nowrap">پیشنهادها:</span>
            {['سمفونی مردگان', 'کلیدر', 'بوف کور', 'عادت های اتمی', 'شازده کوچولو', 'کد تمیز'].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    performSearch(s);
                  }}
                  className="px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap transition-colors"
                >
                  {s}
                </button>
              )
            )}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-500">در حال دریافت داده‌های زنده از سرور طاقچه...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                نتیجه‌ای در طاقچه یافت نشد
              </h3>
              <p className="text-xs text-slate-400">عبارت دیگری را امتحان کنید.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex gap-4 hover:border-blue-300 dark:hover:border-blue-700 transition-all group"
                >
                  {/* Cover */}
                  <div className="w-20 aspect-[2/3] shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 relative shadow-sm">
                    <img
                      src={item.coverUri}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-black/25 to-transparent pointer-events-none" />
                    {item.isAudio && (
                      <span className="absolute bottom-1 right-1 p-1 rounded-md bg-amber-500 text-white">
                        <Volume2 className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            item.isAudio
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                              : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {item.formatName}
                        </span>

                        {item.rating > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-500 font-bold">
                            <Star className="w-3 h-3 fill-current" />
                            <span>{toPersianDigits(item.rating.toFixed(1))}</span>
                          </div>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {item.authorsText || item.publisher}
                      </p>
                    </div>

                    {/* Price & Buy Button */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/60 mt-2">
                      <div>
                        <div className="flex items-baseline gap-1">
                          {item.price > 0 ? (
                            <>
                              <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                                {toPersianDigits(item.price.toLocaleString('fa-IR'))}
                              </span>
                              <span className="text-[10px] text-slate-400">تومان</span>
                            </>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600">رایگان</span>
                          )}
                        </div>
                        {item.hasDiscount && item.beforeOffPrice > item.price && (
                          <span className="text-[10px] text-slate-400 line-through block">
                            {toPersianDigits(item.beforeOffPrice.toLocaleString('fa-IR'))} تومان
                          </span>
                        )}
                      </div>

                      <a
                        href={item.webUrl || item.shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white text-xs font-bold transition-colors"
                      >
                        <span>خرید در طاقچه</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
