import React, { useState, useEffect } from 'react';
import { Sparkles, Compass, User, RefreshCw } from 'lucide-react';
import { Book } from '../types';
import { BookCard } from '../components/BookCard';
import { useAuth } from '../context/AuthContext';

interface RecommendationsPageProps {
  onSelectBook: (bookId: string) => void;
  onOpenAssistant: () => void;
}

export const RecommendationsPage: React.FC<RecommendationsPageProps> = ({
  onSelectBook,
  onOpenAssistant,
}) => {
  const { user, token, openAuthModal } = useAuth();
  const [recommendations, setRecommendations] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/recommendations', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [token]);

  return (
    <div className="space-y-8 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl border border-indigo-700/50">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>موتور پیشنهاد هوشمند محتوامحور</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black">
            پیشنهادهای اختصاصی مطالعه برای شما
          </h1>

          <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
            الگوریتم هوشمند کتابینو با تحلیل سوابق امانت، علاقه‌مندی‌ها و موضوعات پرمراجعه شما، متناسب‌ترین آثار را از میان ۶۰ عنوان کاتالوگ پیشنهاد می‌دهد.
          </p>

          {!user && (
            <div className="pt-2">
              <button
                onClick={() => openAuthModal('login')}
                className="px-5 py-2.5 rounded-xl bg-white text-indigo-950 font-bold text-xs shadow-md hover:bg-indigo-50 transition-colors"
              >
                ورود به حساب برای شخصی‌سازی دقیق‌تر
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {user ? `پیشنهادات هوشمند منطبق با علایق «${user.fullName}»` : 'برترین آثار پیشنهادی کاتالوگ'}
          </h2>
          <button
            onClick={fetchRecommendations}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>به‌روزرسانی پیشنهادات</span>
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {recommendations.map((book) => (
              <BookCard key={book.id} book={book} onSelect={onSelectBook} />
            ))}
          </div>
        )}
      </div>

      {/* Assistant CTA Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white text-base">
            می‌خواهید پیشنهاد خاص‌تری دریافت کنید؟
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            با دستیار هوشمند کتابیار صحبت کنید و شرایط یا خلق‌وخوی مطالعه‌تان را توصیف نمایید.
          </p>
        </div>
        <button
          onClick={onOpenAssistant}
          className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all shrink-0"
        >
          گفت‌وگو با کتابیار
        </button>
      </div>
    </div>
  );
};
