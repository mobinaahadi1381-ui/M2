import React, { useState, useEffect } from 'react';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { Genre, Book } from '../types';
import { toPersianDigits } from '../utils/persianUtils';
import { BookCard } from '../components/BookCard';

interface GenresPageProps {
  onSelectBook: (bookId: string) => void;
  onNavigate: (view: string, param?: string) => void;
}

export const GenresPage: React.FC<GenresPageProps> = ({ onSelectBook, onNavigate }) => {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenreSlug, setSelectedGenreSlug] = useState<string>('novel');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/genres')
      .then((res) => res.json())
      .then((data) => {
        setGenres(data.genres || []);
        if (data.genres?.[0]) {
          setSelectedGenreSlug(data.genres[0].slug);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    if (!selectedGenreSlug) return;
    setLoading(true);
    fetch(`/api/books?genre=${selectedGenreSlug}`)
      .then((res) => res.json())
      .then((data) => {
        setBooks(data.books || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [selectedGenreSlug]);

  const currentGenre = genres.find((g) => g.slug === selectedGenreSlug);

  return (
    <div className="space-y-8 pb-16">
      {/* Title */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          دسته‌بندی‌ها و شاخه‌های تخصصی (۱۲ ژانر)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
          کاوش در میان ۶۰ عنوان کتاب معتبر و گزینش‌شده کتابخانه تفکیک‌شده بر اساس ۱۲ حوزه تخصصی، علمی و ادبی.
        </p>

        {/* Genre Pills List */}
        <div className="mt-6 flex flex-wrap gap-2 pt-6 border-t border-slate-100 dark:border-slate-700/60">
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedGenreSlug(g.slug)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                selectedGenreSlug === g.slug
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25 scale-105'
                  : 'bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {g.name} ({toPersianDigits(g.bookCount || 5)})
            </button>
          ))}
        </div>
      </div>

      {/* Selected Genre Detail Banner */}
      {currentGenre && (
        <div className="p-6 rounded-3xl bg-blue-50/70 dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-slate-900 dark:text-white">{currentGenre.name}</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-200 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                {toPersianDigits(books.length)} عنوان در مخزن
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {currentGenre.description}
            </p>
          </div>

          <button
            onClick={() => onNavigate('books', `genre=${currentGenre.slug}`)}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-600 hover:border-blue-500 transition-colors shrink-0"
          >
            مشاهده در کاتالوگ با فیلترها
          </button>
        </div>
      )}

      {/* Books in this Genre */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {books.map((book) => (
            <BookCard key={book.id} book={book} onSelect={onSelectBook} />
          ))}
        </div>
      )}
    </div>
  );
};
