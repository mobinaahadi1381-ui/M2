import React from 'react';
import { BookOpen, ShieldCheck, Clock, BookmarkCheck, PhoneCall, Mail, MapPin } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">کتابینو</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              سامانه یکپارچه و هوشمند مدیریت کتابخانه با کاتالوگ گزینش‌شده از برترین آثار ادبی، علمی، تخصصی و فلسفی.
            </p>
            <div className="pt-2 flex flex-col gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <span>تهران، میدان انقلاب، ساختمان مرکزی کتابخانه کتابینو</span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-blue-400 shrink-0" />
                <span>۰۲۱-۶۶۴۸۰۰۰۰</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>support@ketabino.ir</span>
              </div>
            </div>
          </div>

          {/* Quick Access */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4 border-r-2 border-blue-500 pr-2.5">
              دسترسی سریع
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('books')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  کاتالوگ کامل کتاب‌ها
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('genres')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  دسته‌بندی‌ها و ژانرها
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('recommendations')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  پیشنهادهای هوشمند مطالعه
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('assistant')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  گفت‌وگو با دستیار کتابیار
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('books', 'available=true')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  کتاب‌های آماده امانت
                </button>
              </li>
            </ul>
          </div>

          {/* Library Policies */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4 border-r-2 border-blue-500 pr-2.5">
              قوانین و خدمات کتابخانه
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>مدت امانت استاندارد: ۱۴ روز</span>
              </li>
              <li className="flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-slate-500 shrink-0" />
                <span>امکان تمدید: ۲ نوبت (هر نوبت ۷ روز)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
                <span>سقف امانت همزمان: ۴ جلد کتاب</span>
              </li>
              <li className="text-xs text-slate-400 pt-2 leading-relaxed">
                جریمه دیرکرد روزانه ۵,۰۰۰ تومان محاسبه می‌شود و به حساب توسعه منابع کتابخانه واریز می‌گردد.
              </li>
            </ul>
          </div>

          {/* Academic Term & Working Hours */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4 border-r-2 border-blue-500 pr-2.5">
              ساعات کاری و پذیرش
            </h3>
            <div className="bg-slate-800/80 rounded-2xl p-4 border border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span>شنبه تا چهارشنبه:</span>
                <span className="font-semibold text-white">۰۸:۰۰ الی ۲۰:۰۰</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>پنج‌شنبه‌ها:</span>
                <span className="font-semibold text-white">۰۸:۰۰ الی ۱۴:۰۰</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>جمعه‌ها و تعطیلات:</span>
                <span className="font-semibold text-rose-400">خدمات آنلاین / رزرو</span>
              </div>
              <div className="pt-2 border-t border-slate-700 text-slate-400 text-[11px]">
                پشتیبانی برخط سامانه کتابیار به‌صورت ۲۴ ساعته فعال است.
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© ۱۴۰۴-۱۴۰۵ تمامی حقوق متعلق به سامانه مدیریت هوشمند کتابخانه کتابینو است.</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">نسخه ۲.۵.۰</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-emerald-400">پایگاه داده متصل و فعال</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
