import React, { useState, useRef, useEffect } from 'react';
import { X, Sparkles, Send, BookOpen, Layers, CheckCircle2, Clock } from 'lucide-react';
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

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBook: (bookId: string) => void;
}

const QUICK_PROMPTS = [
  'یه کتاب روانشناسی برای شروع مطالعه پیشنهاد بده',
  'برای کسی که تازه برنامه‌نویسی شروع کرده چی پیشنهاد می‌دی؟',
  'کتاب کد تمیز در کتابخانه موجوده؟',
  'برترین رمان‌های فلسفی کتابخانه کدوما هستند؟',
  'کتابی درباره هوش مصنوعی و داده می‌خوام',
];

export const AssistantDrawer: React.FC<AssistantDrawerProps> = ({ isOpen, onClose, onSelectBook }) => {
  const { user, token, openAuthModal, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content:
        'سلام! من کتابیار، دستیار هوشمند کتابخانه کتابینو هستم. آماده‌ام به شما در انتخاب کتاب، بررسی موجودی، موضوعات تخصصی و روند امانت کمک کنم. مایلید در چه زمینه‌ای مطالعه کنید؟',
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full flex flex-col shadow-2xl border-r border-slate-200 dark:border-slate-800 animate-in slide-in-from-left duration-300">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-850/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">کتابیار</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  برخط و آماده
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">مشاور و راهنمای هوشمند کتابخانه کتابینو</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900 flex gap-2 overflow-x-auto no-scrollbar">
          {QUICK_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(p)}
              disabled={loading}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap transition-colors shrink-0"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl p-4 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-xs border border-slate-200/80 dark:border-slate-700/80'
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
                <div className="mt-3 w-full space-y-2.5">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 pr-1">
                    کتاب‌های پیشنهادی از کاتالوگ کتابخانه:
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    {msg.recommendedBooks.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => onSelectBook(b.id)}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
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
                          className="w-12 h-16 object-cover rounded-lg shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            {b.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            اثر {b.authorName} • {b.genreName}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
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
                                  {toPersianDigits(b.availableCopies)} نسخه موجود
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

              {/* Action Buttons */}
              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {msg.suggestedActions.map((act, i) => (
                    <button
                      key={i}
                      onClick={() => handleActionClick(act)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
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
          ))}

          {loading && (
            <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 w-fit text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span>کتابیار در حال اندیشیدن و جست‌وجوی منابع...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="پرسش خود را بنویسید (مثلاً: یه کتاب درباره فلسفه زندگی می‌خوام)..."
            className="flex-1 px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-50 transition-all"
          >
            <Send className="w-5 h-5 rotate-180" />
          </button>
        </form>
      </div>
    </div>
  );
};
