import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, BookOpen, Layers, CheckCircle2, Clock, Bot, User, Trash2 } from 'lucide-react';
import { Book } from '../types';
import { toPersianDigits } from '../utils/persianUtils';
import { generateBookCoverSvg } from '../utils/imageFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  recommendedBooks?: Book[];
  suggestedActions?: { type: 'borrow' | 'reserve'; label: string; bookId: string }[];
  timestamp: string;
}

interface AssistantPageProps {
  onSelectBook: (bookId: string) => void;
}

const QUICK_PROMPTS = [
  'یه کتاب روانشناسی روان و کاربردی برای شروع پیشنهاد بده',
  'برای ورود به دنیای برنامه‌نویسی و مهندسی نرم‌افزار چی پیشنهاد می‌دی؟',
  'کتاب کلیدر محمود دولت‌آبادی در کتابخانه موجوده؟',
  'بهترین کتاب‌های فلسفی و معنای زندگی در کاتالوگ کدوما هستن؟',
  'کتابی در زمینه هوش مصنوعی و علم داده معرفی کن',
  'یه رمان داستانی شاهکار و کم‌حجم می‌خوام',
];

export const AssistantPage: React.FC<AssistantPageProps> = ({ onSelectBook }) => {
  const { user, token, openAuthModal, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content:
        'سلام! من کتابیار، دستیار هوشمند و مشاور کتابخانه کتابینو هستم. به تمامی ۶۰ عنوان کتاب مخزن کتابخانه و وضعیت موجودی هر یک تسلط کامل دارم. مایلید در چه موضوعی کتاب انتخاب کنید یا درباره کدام کتاب بدانید؟',
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    const userMsg: Message = {
      id: Math.random().toString(36).substring(2, 9),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: text,
          conversationHistory: historyPayload,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const botMsg: Message = {
          id: Math.random().toString(36).substring(2, 9),
          role: 'model',
          content: data.reply || 'در خدمت شما هستم.',
          recommendedBooks: data.recommendedBooks,
          suggestedActions: data.suggestedActions,
          timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        showToast(data.error || 'خطا در ارتباط با کتابیار', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با دستیار هوشمند.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = async (action: { type: 'borrow' | 'reserve'; bookId: string }) => {
    if (!user || !token) {
      openAuthModal('login');
      return;
    }

    try {
      const endpoint = action.type === 'borrow' ? `/api/books/${action.bookId}/borrow` : `/api/books/${action.bookId}/reserve`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'عملیات با موفقیت انجام شد.', 'success');
        refreshUserData();
      } else {
        showToast(data.error || 'امکان انجام عملیات وجود ندارد.', 'error');
      }
    } catch {
      showToast('خطا در انجام عملیات.', 'error');
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        content: 'گفت‌وگو با موفقیت پاک‌سازی شد. آماده پاسخ‌گویی به پرسش جدید شما هستم.',
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                دستیار هوشمند کتابیار
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                برخط و مسلط به مخزن کتابخانه
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              مشاور انتخاب کتاب، تحلیل موضوعی و راهنمای فرآیند امانت و رزرو آنلاین
            </p>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          title="شروع مجدد گفت‌وگو"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Prompts Bar */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {QUICK_PROMPTS.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap transition-all shadow-xs shrink-0"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col h-[560px] overflow-hidden">
        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row' : 'flex-row-reverse'}`}
            >
              <div className="shrink-0 mt-1">
                {msg.role === 'user' ? (
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                    <User className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div className={`max-w-[85%] space-y-2 text-right`}>
                <div
                  className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-xs shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 rounded-tl-xs border border-slate-200 dark:border-slate-700/80'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <div
                    className={`text-[10px] mt-2 ${
                      msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'
                    }`}
                  >
                    {toPersianDigits(msg.timestamp)}
                  </div>
                </div>

                {/* Recommended Books Cards */}
                {msg.recommendedBooks && msg.recommendedBooks.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 pr-1">
                      کتاب‌های پیشنهادی از کاتالوگ کتابخانه:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {msg.recommendedBooks.map((b) => (
                        <div
                          key={b.id}
                          onClick={() => onSelectBook(b.id)}
                          className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs hover:border-indigo-500 transition-all cursor-pointer group"
                        >
                          <img
                            src={b.coverUrl}
                            alt={b.title}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = generateBookCoverSvg(
                                b.title,
                                b.authorName,
                                b.genreName
                              );
                            }}
                            className="w-14 h-20 object-cover rounded-xl shrink-0 shadow-xs"
                          />
                          <div className="flex-1 min-w-0 text-right">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                              {b.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {b.authorName} • {b.genreName}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  b.availableCopies > 0
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                }`}
                              >
                                {b.availableCopies > 0 ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    {toPersianDigits(b.availableCopies)} نسخه آزاد
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3 h-3" />
                                    در امانت
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suggested Action Buttons */}
                {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.suggestedActions.map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleActionClick(act)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                          act.type === 'borrow'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-amber-600 hover:bg-amber-700 text-white'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-slate-100 dark:bg-slate-900/60 w-fit text-xs text-slate-500 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping" />
              <span>کتابیار در حال جست‌وجو در کاتالوگ کتابخانه و تنظیم پاسخ...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center gap-3"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="پرسش خود را بنویسید (مثلاً: یه کتاب درباره خودشناسی و تمرکز می‌خوام)..."
            className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/25 disabled:opacity-50 transition-all flex items-center gap-2 shrink-0"
          >
            <span>ارسال</span>
            <Send className="w-4 h-4 rotate-180" />
          </button>
        </form>
      </div>
    </div>
  );
};
