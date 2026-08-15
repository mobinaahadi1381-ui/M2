import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import { Fine } from '../types';
import { formatToman, toPersianDigits } from '../utils/persianUtils';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface PaymentModalProps {
  fine: Fine | null;
  onClose: () => void;
  onPaymentSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ fine, onClose, onPaymentSuccess }) => {
  const { token, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [cardNumber, setCardNumber] = useState('6037-9918-1234-5678');
  const [cvv2, setCvv2] = useState('456');
  const [expMonth, setExpMonth] = useState('08');
  const [expYear, setExpYear] = useState('07');
  const [otp, setOtp] = useState('');
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<any | null>(null);

  if (!fine) return null;

  const handleRequestOtp = () => {
    setIsRequestingOtp(true);
    setTimeout(() => {
      setOtp('782391');
      setOtpSent(true);
      setIsRequestingOtp(false);
      showToast('رمز پویا با موفقیت شبیه‌سازی شد: ۷۸۲۳۹۱', 'info');
    }, 800);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/fines/${fine.id}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cardNumber: cardNumber.replace(/-/g, ''),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccessData(data.payment);
        showToast('پرداخت با موفقیت انجام شد.', 'success');
        refreshUserData();
        onPaymentSuccess();
      } else {
        showToast(data.error || 'خطا در پرداخت جریمه', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با درگاه پرداخت.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base">درگاه پرداخت الکترونیک شاپرک</h3>
              <p className="text-xs text-slate-400">شبیه‌ساز پرداخت آنلاین جریمه دیرکرد کتابینو</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {successData ? (
            <div className="text-center py-6 space-y-4 animate-in fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white">پرداخت با موفقیت انجام شد</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                جریمه دیرکرد کتاب «{fine.bookTitle}» تسویه شد و وضعیت حساب شما فعال گردید.
              </p>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs text-right">
                <div className="flex justify-between">
                  <span className="text-slate-500">کد پیگیری تراکنش:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {toPersianDigits(successData.trackingCode)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">مبلغ پرداخت شده:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatToman(successData.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">شماره کارت:</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{successData.cardNumberMasked}</span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-colors"
              >
                بازگشت به حساب کاربری
              </button>
            </div>
          ) : (
            <form onSubmit={handlePay} className="space-y-4">
              {/* Fine Info Box */}
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-sm">تسویه دیرکرد «{fine.bookTitle}»</div>
                  <div className="text-amber-700 dark:text-amber-300 mt-0.5">{fine.reason}</div>
                </div>
                <div className="text-base font-black text-amber-800 dark:text-amber-300">
                  {formatToman(fine.amount)}
                </div>
              </div>

              {/* Card Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  شماره کارت بانکی
                </label>
                <input
                  type="text"
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm font-mono text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* CVV2 and Expiration */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    CVV2
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    required
                    value={cvv2}
                    onChange={(e) => setCvv2(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ماه انقضا
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    required
                    value={expMonth}
                    onChange={(e) => setExpMonth(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    سال انقضا
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    required
                    value={expYear}
                    onChange={(e) => setExpYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* OTP */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  رمز دوم پویا
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="کد ۶ رقمی پیامک شده"
                    className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={isRequestingOtp}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 transition-colors shrink-0"
                  >
                    {isRequestingOtp ? 'در حال ارسال...' : otpSent ? 'ارسال مجدد' : 'دریافت رمز پویا'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>اتصال امن رمزنگاری‌شده با شاپرک (محیط آزمایشی بدون کسر وجه واقعی)</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50"
              >
                {loading ? 'در حال تایید پرداخت...' : `پرداخت نهایی ${formatToman(fine.amount)}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
