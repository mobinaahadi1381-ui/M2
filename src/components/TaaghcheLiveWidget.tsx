import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  ShoppingBag,
  Sparkles,
  Star,
  CheckCircle2,
  Volume2,
  BookOpen,
  Tag,
  MessageSquare,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { LiveTaaghcheData } from '../types';
import { toPersianDigits } from '../utils/persianUtils';

interface TaaghcheLiveWidgetProps {
  bookTitle: string;
  authorName?: string;
  bookId?: string;
}

export const TaaghcheLiveWidget: React.FC<TaaghcheLiveWidgetProps> = ({
  bookTitle,
  authorName,
  bookId,
}) => {
  const [data, setData] = useState<LiveTaaghcheData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTaaghcheData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append('title', bookTitle);
      if (authorName) params.append('author', authorName);
      if (bookId) params.append('bookId', bookId);

      const res = await fetch(`/api/taaghche/match?${params.toString()}`);
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات زنده طاقچه');

      const json = await res.json();
      if (json.matched && json.taaghcheData) {
        setData(json.taaghcheData);
      } else {
        setData(null);
      }
    } catch (err: any) {
      setError(err.message || 'عدم دسترسی به سرویس طاقچه');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaaghcheData();
  }, [bookTitle, authorName, bookId]);

  if (loading) {
    return (
      <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-50/80 via-indigo-50/40 to-slate-50 dark:from-slate-850 dark:via-slate-800 dark:to-slate-900 border border-blue-100 dark:border-slate-700/80 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center animate-pulse">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="h-4 w-40 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse mb-1.5" />
              <div className="h-3 w-28 bg-slate-100 dark:bg-slate-750 rounded-lg animate-pulse" />
            </div>
          </div>
          <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-200/80 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div className="text-right">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              سرویس آنلاین طاقچه (Taaghche)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              نسخه دیجیتال این کتاب را می‌توانید مستقیماً در فروشگاه طاقچه جستجو کنید.
            </p>
          </div>
        </div>
        <a
          href={`https://taaghche.com/search?value=${encodeURIComponent(bookTitle)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors whitespace-nowrap"
        >
          <span>جستجو در طاقچه</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50/90 via-blue-50/50 to-indigo-50/40 dark:from-slate-850 dark:via-slate-800 dark:to-slate-900 border border-blue-200/70 dark:border-slate-700 shadow-sm transition-all">
      {/* Header Banner */}
      <div className="px-6 py-4 bg-white/70 dark:bg-slate-800/80 border-b border-blue-100 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 backdrop-blur-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-900 dark:text-white">
                خرید آنلاین و زنده در طاقچه
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3" />
                متصل به API طاقچه
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              قیمت، تخفیف و نسخه صوتی/الکترونیکی به‌روزرسانی‌شده لحظه‌ای
            </span>
          </div>
        </div>

        <button
          onClick={fetchTaaghcheData}
          title="به‌روزرسانی اطلاعات از طاقچه"
          className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Main Info Body */}
      <div className="p-6 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Format & Rating Specs */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold ${
                  data.isAudio
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                }`}
              >
                {data.isAudio ? <Volume2 className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                {data.formatName}
              </span>

              {data.publisher && (
                <span className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-750 px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  ناشر طاقچه: <strong className="text-slate-800 dark:text-white">{data.publisher}</strong>
                </span>
              )}

              {data.rating > 0 && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
                  <span>{toPersianDigits(data.rating.toFixed(1))}</span>
                  {data.ratesCount > 0 && (
                    <span className="text-[10px] text-slate-400 font-normal">
                      ({toPersianDigits(data.ratesCount)} امتیاز)
                    </span>
                  )}
                </div>
              )}
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {data.title}
            </h3>

            {data.authorsText && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                پدیدآورندگان: <span className="font-semibold text-slate-800 dark:text-slate-200">{data.authorsText}</span>
              </p>
            )}

            {data.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {data.description}
              </p>
            )}
          </div>

          {/* Pricing & Direct CTA Box */}
          <div className="md:col-span-5 bg-white dark:bg-slate-800/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                قیمت زنده در وب‌سایت طاقچه:
              </span>
              <div className="flex items-baseline gap-2">
                {data.price > 0 ? (
                  <>
                    <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                      {toPersianDigits(data.price.toLocaleString('fa-IR'))}
                    </span>
                    <span className="text-xs font-bold text-slate-500">تومان</span>
                  </>
                ) : (
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    رایگان در طاقچه
                  </span>
                )}

                {data.hasDiscount && data.beforeOffPrice > data.price && (
                  <div className="flex items-center gap-1.5 mr-auto">
                    <span className="text-xs text-slate-400 line-through">
                      {toPersianDigits(data.beforeOffPrice.toLocaleString('fa-IR'))}
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500 text-white">
                      <Tag className="w-3 h-3" />
                      {toPersianDigits(data.discountPercent)}٪ تخفیف
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* CTA Button */}
            <a
              href={data.webUrl || data.shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all group"
            >
              <span>مشاهده و خرید در سایت طاقچه</span>
              <ExternalLink className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>

        {/* Taaghche Customer Reviews Snippet if available */}
        {data.comments && data.comments.length > 0 && (
          <div className="pt-4 border-t border-blue-100/80 dark:border-slate-700/60 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
              <span>دیدگاه کاربران طاقچه:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {data.comments.slice(0, 2).map((c, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-300">{c.user}</span>
                    <div className="flex items-center text-amber-500">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="mr-0.5 font-bold">{toPersianDigits(c.rate)}</span>
                    </div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {c.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
