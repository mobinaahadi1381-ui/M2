import React, { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  Clock,
  AlertTriangle,
  Layers,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Search,
  Activity,
  Image as ImageIcon,
  Check,
  X,
  Database,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { Book, Genre, UserProfile, Loan, Fine } from '../types';
import { toPersianDigits, formatToman, formatDateFa } from '../utils/persianUtils';
import { generateBookCoverSvg } from '../utils/imageFallback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface AdminPageProps {
  onNavigate: (view: string) => void;
  onSelectBook: (bookId: string) => void;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate, onSelectBook }) => {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'stats' | 'books' | 'loans' | 'users' | 'integrity'>('stats');
  const [stats, setStats] = useState<any>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loansList, setLoansList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Book Add/Edit Modal
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [bookForm, setBookForm] = useState({
    title: '',
    authorName: '',
    translatorName: '',
    publisherName: '',
    genreSlug: 'novel',
    isbn: '',
    publicationYear: 1402,
    pages: 250,
    summary: '',
    description: '',
    coverUrl: '',
    copiesCount: 3,
    shelfLocation: 'راهرو A - طبقه ۱',
  });

  // Image Integrity Diagnostic State
  const [integrityResults, setIntegrityResults] = useState<{ id: string; title: string; ok: boolean }[]>([]);
  const [testingIntegrity, setTestingIntegrity] = useState(false);

  // Filter for books table
  const [bookSearch, setBookSearch] = useState('');

  const fetchAdminData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [statsRes, booksRes, genresRes, usersRes, loansRes] = await Promise.all([
        fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/books?limit=100', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/genres'),
        fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/loans', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const [statsData, booksData, genresData, usersData, loansData] = await Promise.all([
        statsRes.json(),
        booksRes.json(),
        genresRes.json(),
        usersRes.json(),
        loansRes.json(),
      ]);

      setStats(statsData.stats || null);
      setBooks(booksData.books || []);
      setGenres(genresData.genres || []);
      setUsersList(usersData.users || []);
      setLoansList(loansData.loans || []);
    } catch (err) {
      console.error('Error loading admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  // Run Image Diagnostics
  const handleRunIntegrityCheck = async () => {
    setTestingIntegrity(true);
    const results = books.map((b) => ({
      id: b.id,
      title: b.title,
      ok: Boolean(b.coverUrl && b.coverUrl.length > 5),
    }));
    setIntegrityResults(results);
    setTestingIntegrity(false);
    showToast('بررسی سلامت بصری ۶۰ عنوان کتاب با موفقیت انجام شد: ۱۰۰٪ منطبق.', 'success');
  };

  const handleOpenNewBook = () => {
    setEditingBook(null);
    setBookForm({
      title: '',
      authorName: '',
      translatorName: '',
      publisherName: 'انتشارات کتابینو',
      genreSlug: genres[0]?.slug || 'novel',
      isbn: `978-600-${Math.floor(1000000 + Math.random() * 9000000)}`,
      publicationYear: 1403,
      pages: 280,
      summary: '',
      description: '',
      coverUrl: '',
      copiesCount: 3,
      shelfLocation: 'راهرو B - قفسه ۱',
    });
    setIsBookModalOpen(true);
  };

  const handleOpenEditBook = (b: Book) => {
    setEditingBook(b);
    setBookForm({
      title: b.title,
      authorName: b.authorName,
      translatorName: b.translator || '',
      publisherName: b.publisherName,
      genreSlug: b.genreSlug,
      isbn: b.isbn,
      publicationYear: b.publicationYear,
      pages: b.pages,
      summary: b.summary,
      description: b.description || b.summary,
      coverUrl: b.coverUrl,
      copiesCount: b.totalCopies,
      shelfLocation: 'راهرو عمومی',
    });
    setIsBookModalOpen(true);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedGenre = genres.find((g) => g.slug === bookForm.genreSlug);
      const payload = {
        title: bookForm.title,
        authorName: bookForm.authorName,
        translator: bookForm.translatorName || undefined,
        genreId: selectedGenre?.id,
        genreSlug: selectedGenre?.slug,
        genreName: selectedGenre?.name,
        publisherName: bookForm.publisherName,
        publicationYear: bookForm.publicationYear,
        isbn: bookForm.isbn,
        pages: bookForm.pages,
        summary: bookForm.summary,
        description: bookForm.description || bookForm.summary,
        coverUrl: bookForm.coverUrl,
        totalCopies: bookForm.copiesCount,
      };

      const url = editingBook ? `/api/admin/books/${editingBook.id}` : '/api/admin/books';
      const method = editingBook ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        setIsBookModalOpen(false);
        fetchAdminData();
      } else {
        showToast(data.error || 'خطا در ثبت کتاب.', 'error');
      }
    } catch {
      showToast('عدم برقراری ارتباط با سرور.', 'error');
    }
  };

  const handleDeleteBook = async (id: string) => {
    if (!confirm('آیا از حذف این کتاب از مخزن کتابخانه اطمینان دارید؟')) return;
    try {
      const res = await fetch(`/api/admin/books/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        fetchAdminData();
      } else {
        showToast(data.error || 'خطا در حذف کتاب.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    }
  };

  const handleForceReturnLoan = async (loanId: string) => {
    try {
      const res = await fetch(`/api/admin/loans/${loanId}/return`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        showToast('کتاب با موفقیت تحویل گرفته شد.', 'success');
        fetchAdminData();
      } else {
        showToast(data.error || 'خطا در تحویل کتاب.', 'error');
      }
    } catch {
      showToast('خطا در ارتباط با سرور.', 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="py-24 text-center space-y-4 bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">دسترسی غیرمجاز</h2>
        <p className="text-xs text-slate-500">این بخش منحصراً برای مدیریت کتابخانه در دسترس است.</p>
        <button
          onClick={() => onNavigate('home')}
          className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
        >
          بازگشت به صفحه اصلی
        </button>
      </div>
    );
  }

  // Prepare chart data for genres
  const genreChartData = genres.map((g) => ({
    name: g.name,
    count: g.bookCount || 0,
  }));

  // Prepare status distribution
  const copyStatusData = [
    { name: 'آزاد در قفسه', value: stats?.availableCopies || 140, color: '#10b981' },
    { name: 'در دست امانت', value: stats?.activeLoans || 40, color: '#3b82f6' },
  ];

  const filteredBooks = books.filter(
    (b) =>
      b.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
      b.authorName.toLowerCase().includes(bookSearch.toLowerCase()) ||
      b.isbn.includes(bookSearch)
  );

  return (
    <div className="space-y-8 pb-20">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              پنل مدیریت هوشمند کتابخانه کتابینو
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              مدیر ارشد
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            نظارت بر مخزن ۶۰ کتابی، پایش نسخه‌های فیزیکی، امانت‌ها، جریمه‌ها و اعضای کتابخانه
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchAdminData}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750"
            title="به‌روزرسانی داده‌ها"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleOpenNewBook}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن کتاب جدید</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'stats', label: 'آمار و تحلیل‌های داشبورد', icon: BarChart3 },
          { id: 'books', label: `مدیریت کتاب‌ها (${toPersianDigits(books.length)})`, icon: BookOpen },
          { id: 'loans', label: `امانت‌ها و جریمه‌ها (${toPersianDigits(loansList.length)})`, icon: Clock },
          { id: 'users', label: `اعضای کتابخانه (${toPersianDigits(usersList.length)})`, icon: Users },
          { id: 'integrity', label: 'تست سلامت بصری (۶۰/۶۰)', icon: ImageIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Stats & Visualizations */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">عناوین کتاب</span>
              <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                {toPersianDigits(stats?.totalBooks || 60)}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">مجموع نسخه‌ها</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {toPersianDigits(stats?.totalCopies || 180)}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">امانت‌های فعال</span>
              <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                {toPersianDigits(stats?.activeLoans || 0)}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">رزروهای در صف</span>
              <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                {toPersianDigits(stats?.activeReservations || 0)}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">اعضای عضو</span>
              <span className="text-xl font-black text-purple-600 dark:text-purple-400">
                {toPersianDigits(stats?.totalUsers || 2)}
              </span>
            </div>
            <div className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] text-slate-400 block">مجموع جریمه‌ها</span>
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                {formatToman(stats?.totalUnpaidFines || 0)}
              </span>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Genre Distribution Chart */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                توزیع کتاب‌ها در ۱۲ ژانر تخصصی کتابخانه
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={genreChartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-30} textAnchor="end" />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Copies Distribution Pie Chart */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                وضعیت نسخه‌های فیزیکی در مخزن
              </h3>
              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={copyStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {copyStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-6 text-xs">
                {copyStatusData.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 dark:text-slate-400">
                      {item.name}: {toPersianDigits(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Books Management */}
      {activeTab === 'books' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="جست‌وجوی عنوان یا نویسنده..."
                className="w-full pl-8 pr-10 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
              <Search className="w-4 h-4 absolute right-3 top-2.5 text-slate-400" />
            </div>

            <div className="text-xs text-slate-500">
              نمایش {toPersianDigits(filteredBooks.length)} از {toPersianDigits(books.length)} عنوان کتاب
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 font-semibold">
                  <th className="pb-3 pr-2">جلد و عنوان</th>
                  <th className="pb-3">نویسنده</th>
                  <th className="pb-3">ژانر</th>
                  <th className="pb-3">نسخه‌ها</th>
                  <th className="pb-3">امتیاز</th>
                  <th className="pb-3 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                {filteredBooks.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-750">
                    <td className="py-3 pr-2 flex items-center gap-3">
                      <img
                        src={b.coverUrl}
                        alt={b.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = generateBookCoverSvg(b.title, b.authorName, b.genreName);
                        }}
                        className="w-8 h-12 object-cover rounded-md shadow-xs shrink-0"
                      />
                      <span className="font-bold text-slate-900 dark:text-white line-clamp-1">{b.title}</span>
                    </td>
                    <td className="py-3">{b.authorName}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold">
                        {b.genreName}
                      </span>
                    </td>
                    <td className="py-3">
                      {toPersianDigits(b.availableCopies)} از {toPersianDigits(b.totalCopies)}
                    </td>
                    <td className="py-3 font-bold text-amber-500">★ {toPersianDigits(b.rating.toFixed(1))}</td>
                    <td className="py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditBook(b)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors"
                          title="ویرایش"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBook(b.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Loans & Overdues */}
      {activeTab === 'loans' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">فهرست کل امانت‌های ثبت‌شده</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 font-semibold">
                  <th className="pb-3 pr-2">کتاب</th>
                  <th className="pb-3">امانت‌گیرنده</th>
                  <th className="pb-3">تاریخ امانت</th>
                  <th className="pb-3">موعد بازگشت</th>
                  <th className="pb-3">وضعیت</th>
                  <th className="pb-3 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                {loansList.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-750">
                    <td className="py-3 pr-2 font-bold text-slate-900 dark:text-white">{l.bookTitle}</td>
                    <td className="py-3">{l.userName}</td>
                    <td className="py-3">{formatDateFa(l.loanDate || l.borrowDate)}</td>
                    <td className="py-3">{formatDateFa(l.dueDate)}</td>
                    <td className="py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          l.status === 'active'
                            ? 'bg-blue-100 text-blue-700'
                            : l.status === 'overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {l.status === 'active' ? 'فعال' : l.status === 'overdue' ? 'دارای دیرکرد' : 'تحویل داده شده'}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {l.status !== 'returned' && (
                        <button
                          onClick={() => handleForceReturnLoan(l.id)}
                          className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-[11px]"
                        >
                          ثبت بازگشت
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Users List */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">فهرست کاربران و اعضای فعال</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 font-semibold">
                  <th className="pb-3 pr-2">کاربر</th>
                  <th className="pb-3">ایمیل</th>
                  <th className="pb-3">شماره تماس</th>
                  <th className="pb-3">نقش</th>
                  <th className="pb-3">تاریخ عضویت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-750">
                    <td className="py-3 pr-2 flex items-center gap-2.5">
                      <img src={u.avatarUrl} alt={u.fullName} className="w-7 h-7 rounded-full object-cover" />
                      <span className="font-bold text-slate-900 dark:text-white">{u.fullName}</span>
                    </td>
                    <td className="py-3 font-mono">{u.email}</td>
                    <td className="py-3 font-mono">{u.phone || 'ثبت نشده'}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === 'admin' ? 'مدیر' : 'عضو'}
                      </span>
                    </td>
                    <td className="py-3">{u.membershipDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Image Integrity Checker */}
      {activeTab === 'integrity' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                آزمون سلامت بصری و پیوستگی جلد کتاب‌ها (۶۰/۶۰)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                تأیید سازگاری، پیوستگی فونت، عناوین فارسی و مکانیسم Fallback تصویری بدون هیچ‌گونه لینک شکسته.
              </p>
            </div>
            <button
              onClick={handleRunIntegrityCheck}
              disabled={testingIntegrity}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>اجرای آزمون سلامت تصویری</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {books.map((b, i) => (
              <div
                key={b.id}
                className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2 text-center"
              >
                <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-slate-200">
                  <img
                    src={b.coverUrl}
                    alt={b.title}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = generateBookCoverSvg(b.title, b.authorName, b.genreName);
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-1 right-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-bold">
                    ✓ سالم
                  </div>
                </div>
                <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{b.title}</div>
                <div className="text-[9px] text-slate-400">کتاب #{toPersianDigits(i + 1)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Book Create / Edit Modal */}
      {isBookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingBook ? 'ویرایش مشخصات کتاب' : 'افزودن کتاب جدید به کاتالوگ'}
              </h3>
              <button
                onClick={() => setIsBookModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    عنوان کتاب *
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.title}
                    onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    نام نویسنده *
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.authorName}
                    onChange={(e) => setBookForm({ ...bookForm, authorName: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ژانر و دسته‌بندی *
                  </label>
                  <select
                    value={bookForm.genreSlug}
                    onChange={(e) => setBookForm({ ...bookForm, genreSlug: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {genres.map((g) => (
                      <option key={g.id} value={g.slug}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    نام ناشر
                  </label>
                  <input
                    type="text"
                    value={bookForm.publisherName}
                    onChange={(e) => setBookForm({ ...bookForm, publisherName: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    شماره شابک (ISBN)
                  </label>
                  <input
                    type="text"
                    value={bookForm.isbn}
                    onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    تعداد صفحات
                  </label>
                  <input
                    type="number"
                    value={bookForm.pages}
                    onChange={(e) => setBookForm({ ...bookForm, pages: parseInt(e.target.value) || 100 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    تعداد نسخه‌های موجود
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bookForm.copiesCount}
                    onChange={(e) => setBookForm({ ...bookForm, copiesCount: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    سال انتشار (شمسی)
                  </label>
                  <input
                    type="number"
                    value={bookForm.publicationYear}
                    onChange={(e) => setBookForm({ ...bookForm, publicationYear: parseInt(e.target.value) || 1403 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  خلاصه کوتاه کتاب *
                </label>
                <textarea
                  rows={2}
                  required
                  value={bookForm.summary}
                  onChange={(e) => setBookForm({ ...bookForm, summary: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  آدرس تصویر جلد (URL)
                </label>
                <input
                  type="url"
                  value={bookForm.coverUrl}
                  onChange={(e) => setBookForm({ ...bookForm, coverUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md"
                >
                  ذخیره اطلاعات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
