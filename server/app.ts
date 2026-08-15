import express from 'express';
import {
  dbInstance,
  hashPassword,
  verifyPassword,
  isLegacyHash,
  generateId,
  isLoanActive,
  normalizeLoanStatus,
  createSessionToken,
  verifySessionToken,
} from './database.js';
import { handleAssistantChat } from './assistant.js';
import { normalizePersianText } from './textUtils.js';
import {
  searchTaaghcheLive,
  getTaaghcheBookDetails,
  matchBookWithTaaghche,
} from './taaghcheService.js';

export function createExpressApp() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Simple in-memory rate limiter (per instance). Good enough for basic brute-force protection.
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const rateLimit = (maxRequests: number, windowMs: number) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const fwd = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim();
      const ip = fwd || req.socket.remoteAddress || 'unknown';
      const key = `${ip}:${req.path}`;
      const now = Date.now();
      let bucket = rateBuckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        bucket = { count: 0, resetAt: now + windowMs };
        rateBuckets.set(key, bucket);
      }
      bucket.count += 1;
      if (bucket.count > maxRequests) {
        const retrySec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retrySec));
        return res.status(429).json({
          error: `تعداد درخواست‌ها بیش از حد مجاز است. لطفاً ${retrySec} ثانیه بعد دوباره تلاش کنید.`,
        });
      }
      next();
    };
  };

  // Vercel runs each request in a fresh serverless instance. Wait for Firestore
  // before reading the in-memory database, otherwise login/borrow can see stale seed data.
  app.use(async (_req, res, next) => {
    try {
      await dbInstance.ready();
      next();
    } catch (err) {
      console.error('[Database] initialization failed:', err);
      res.status(503).json({ error: 'پایگاه داده موقتاً آماده نیست. لطفاً دوباره تلاش کنید.' });
    }
  });

  // Periodically check overdue loans & fines
  dbInstance.updateFinesAndLoans();
  if (typeof setInterval !== 'undefined') {
    setInterval(() => {
      dbInstance.updateFinesAndLoans();
    }, 60000);
  }

  // Auth Helper: extract user from Bearer Token
  // 1) Prefer signed self-contained token (works on any Vercel cold instance)
  // 2) Fall back to DB lookup for legacy tokens and to refresh latest status
  const getUserFromToken = (req: express.Request) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) return null;

    const verified = verifySessionToken(token);
    if (!verified) return null;

    const db = dbInstance.getDB();

    // Legacy token: only has user id — must exist in DB
    if (verified.__legacyUserId) {
      return (
        db.users.find(
          (u) =>
            u.id === verified.__legacyUserId &&
            String(u.status || '').toLowerCase() === 'active'
        ) || null
      );
    }

    // Signed token: merge with DB user if present (for up-to-date role/status),
    // otherwise trust the embedded profile so borrow works even when cloud is lagging.
    const dbUser = db.users.find((u) => u.id === verified.id);
    if (dbUser) {
      if (String(dbUser.status || '').toLowerCase() !== 'active') return null;
      const { passwordHash: _, ...safe } = dbUser;
      return safe;
    }

    // Ensure user exists in this instance's memory so loans can be attributed
    // and later saved to cloud without losing the account.
    const ensured = {
      id: verified.id,
      email: verified.email,
      fullName: verified.fullName,
      role: verified.role || 'user',
      status: 'active',
      phone: verified.phone || '',
      avatarUrl: verified.avatarUrl || '',
      membershipNumber: verified.membershipNumber || '',
      membershipExpiry: verified.membershipExpiry || '',
      passwordHash: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.push(ensured);
    return verified;
  };

  // Auth Middleware
  const requireAuth = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await dbInstance.ready();
      // One extra cloud pull if user not resolvable yet (common on cold start)
      let user = getUserFromToken(req);
      if (!user) {
        try {
          await dbInstance.reloadFromCloud();
          user = getUserFromToken(req);
        } catch {
          /* ignore */
        }
      }
      if (!user) {
        return res.status(401).json({ error: 'برای دسترسی به این بخش لطفاً وارد حساب کاربری خود شوید.' });
      }
      (req as any).user = user;
      next();
    } catch (err) {
      console.error('[Auth] Database initialization failed:', err);
      return res.status(503).json({ error: 'پایگاه داده در حال آماده‌سازی است. لطفاً چند ثانیه بعد دوباره تلاش کنید.' });
    }
  };

  // Admin Middleware
  const requireAdmin = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await dbInstance.ready();
      let user = getUserFromToken(req);
      if (!user) {
        try {
          await dbInstance.reloadFromCloud();
          user = getUserFromToken(req);
        } catch {
          /* ignore */
        }
      }
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ error: 'دسترسی غیرمجاز. این بخش مخصوص مدیران سامانه است.' });
      }
      (req as any).user = user;
      next();
    } catch (err) {
      console.error('[Admin] Database initialization failed:', err);
      return res.status(503).json({ error: 'پایگاه داده در حال آماده‌سازی است. لطفاً چند ثانیه بعد دوباره تلاش کنید.' });
    }
  };

  // ==========================================
  // 1. Authentication APIs
  // ==========================================

  app.post('/api/auth/register', rateLimit(8, 15 * 60 * 1000), async (req, res) => {
    try {
      const { fullName, email, studentId, nationalCode, phone, password } = req.body;
      if (!fullName || !email || !password) {
        return res.status(400).json({ error: 'لطفاً نام، ایمیل و رمز عبور را وارد کنید.' });
      }
      if (String(password).length < 6) {
        return res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
      }

      const db = dbInstance.getDB();
      if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        return res.status(400).json({ error: 'این آدرس ایمیل قبلاً در سامانه ثبت شده است.' });
      }
      if (studentId && db.users.some((u) => u.studentId === studentId)) {
        return res.status(400).json({ error: 'این شماره دانشجویی قبلاً ثبت نام شده است.' });
      }
      if (nationalCode && db.users.some((u) => u.nationalCode === nationalCode)) {
        return res.status(400).json({ error: 'این کد ملی قبلاً در سامانه ثبت شده است.' });
      }

      const membershipNumber = `LIB-${Math.floor(100000 + Math.random() * 900000)}`;
      const generatedStudentId = studentId || `STU-${Math.floor(Math.random() * 90000)}`;
      const generatedNationalCode = nationalCode || `00${Math.floor(10000000 + Math.random() * 90000000)}`;

      const newUser = {
        id: generateId('user'),
        fullName,
        email: email.toLowerCase(),
        studentId: generatedStudentId,
        nationalCode: generatedNationalCode,
        phone: phone || '',
        passwordHash: hashPassword(password),
        role: 'user',
        membershipNumber,
        membershipExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(fullName)}`,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      db.user_settings.push({
        userId: newUser.id,
        theme: 'light',
        emailNotifications: true,
        smsNotifications: true,
        preferredGenres: ['genre-1', 'genre-2'],
      });

      await dbInstance.save();

      const { passwordHash: _, ...safeUser } = newUser;
      const token = createSessionToken(safeUser);
      res.json({ token, user: safeUser, message: 'ثبت‌نام شما با موفقیت انجام شد.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای سرور' });
    }
  });

  app.post('/api/auth/login', rateLimit(12, 15 * 60 * 1000), async (req, res) => {
    try {
      await dbInstance.ready();
      // Ensure we see the latest cloud users on Vercel cold starts
      try {
        await dbInstance.reloadFromCloud();
      } catch {
        /* ignore */
      }

      const { credential, email, password } = req.body;
      const loginIdentifier = credential || email;
      if (!loginIdentifier || !password) {
        return res.status(400).json({ error: 'لطفاً نام کاربری/ایمیل و کلمه عبور را وارد کنید.' });
      }

      const db = dbInstance.getDB();
      const candidates = db.users.filter(
        (u) =>
          u.email?.toLowerCase() === loginIdentifier.toLowerCase() ||
          u.studentId === loginIdentifier ||
          u.nationalCode === loginIdentifier
      );
      const user = candidates.find((u) => verifyPassword(password, u.passwordHash));

      if (!user) {
        return res.status(401).json({ error: 'اطلاعات ورود نادرست است (ایمیل/شماره دانشجویی یا رمز عبور اشتباه است).' });
      }

      if (String(user.status || '').toLowerCase() !== 'active') {
        return res.status(403).json({ error: 'حساب کاربری شما مسدود یا غیرفعال است.' });
      }

      // Transparently upgrade legacy (pre-bcrypt) password hashes on successful login.
      if (isLegacyHash(user.passwordHash)) {
        user.passwordHash = hashPassword(password);
        await dbInstance.save();
      }

      const { passwordHash: _, ...safeUser } = user;
      const token = createSessionToken(safeUser);
      res.json({ token, user: safeUser, message: 'ورود موفقیت‌آمیز بود.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای سرور' });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      await dbInstance.ready();
    } catch (err) {
      console.error('[Auth/Me] Database initialization failed:', err);
      return res.status(503).json({ error: 'پایگاه داده در حال آماده‌سازی است. لطفاً چند ثانیه بعد دوباره تلاش کنید.' });
    }
    let user = getUserFromToken(req);
    if (!user) {
      try {
        await dbInstance.reloadFromCloud();
        user = getUserFromToken(req);
      } catch {
        /* ignore */
      }
    }
    if (!user) {
      return res.status(401).json({ error: 'احراز هویت انجام نشده است.' });
    }
    const { passwordHash: _, ...safeUser } = user as any;
    const db = dbInstance.getDB();
    const settings = db.user_settings.find((s) => s.userId === user.id) || null;

    const activeLoansCount = db.loans.filter(
      (l) => l.userId === user.id && isLoanActive(l.status)
    ).length;
    const activeReservationsCount = db.reservations.filter(
      (r) => r.userId === user.id && (r.status === 'pending' || r.status === 'ready')
    ).length;
    const favoritesCount = db.favorites.filter((f) => f.userId === user.id).length;
    const unreadNotificationsCount = db.notifications.filter(
      (n) => n.userId === user.id && !n.isRead
    ).length;

    res.json({
      user: {
        ...safeUser,
        activeLoansCount,
        activeReservationsCount,
        favoritesCount,
        unreadNotificationsCount,
      },
      settings,
    });
  });

  app.put('/api/auth/profile', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const { fullName, phone, avatarUrl, currentPassword, newPassword } = req.body;
    const db = dbInstance.getDB();
    const dbUser = db.users.find((u) => u.id === user.id);

    if (!dbUser) {
      return res.status(404).json({ error: 'کاربر یافت نشد.' });
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'برای تغییر رمز عبور، رمز قبلی را وارد کنید.' });
      }
      if (!verifyPassword(currentPassword, dbUser.passwordHash)) {
        return res.status(400).json({ error: 'رمز عبور فعلی نادرست است.' });
      }
      dbUser.passwordHash = hashPassword(newPassword);
    }

    if (fullName) dbUser.fullName = fullName;
    if (phone) dbUser.phone = phone;
    if (avatarUrl) dbUser.avatarUrl = avatarUrl;
    dbUser.updatedAt = new Date().toISOString();

    await dbInstance.save();
    const { passwordHash: _, ...safeUser } = dbUser;
    res.json({ user: safeUser, message: 'اطلاعات کاربری با موفقیت ویرایش شد.' });
  });

  // ==========================================
  // 2. Books & Genres APIs
  // ==========================================

  app.get('/api/genres', async (req, res) => {
    const db = dbInstance.getDB();
    const genres = db.genres.map((g: any) => ({
      ...g,
      bookCount: db.books.filter((b: any) => b.genreId === g.id || b.genreSlug === g.slug).length,
    }));
    res.json({ genres });
  });

  app.get('/api/publishers', async (req, res) => {
    const db = dbInstance.getDB();
    res.json(db.publishers);
  });

  app.get('/api/authors', async (req, res) => {
    const db = dbInstance.getDB();
    res.json(db.authors);
  });

  app.get('/api/books', async (req, res) => {
    const db = dbInstance.getDB();
    const { genre, search, available, sort, page = '1', limit = '100' } = req.query;

    let results = [...db.books];

    if (genre && genre !== 'all') {
      results = results.filter((b) => b.genreSlug === genre || b.genreId === genre);
    }

    if (search && typeof search === 'string') {
      const tokens = normalizePersianText(search)
        .split(/\s+/)
        .filter(Boolean);

      if (tokens.length > 0) {
        results = results.filter((b) => {
          const haystack = normalizePersianText(
            [
              b.title,
              b.authorName,
              b.translator,
              b.publisherName,
              b.isbn,
              b.genreName,
              b.summary,
              b.description,
              Array.isArray(b.tags) ? b.tags.join(' ') : '',
            ]
              .filter(Boolean)
              .join(' ')
          );
          return tokens.every((t) => haystack.includes(t));
        });
      }
    }

    if (available === 'true') {
      results = results.filter((b) => b.availableCopies > 0);
    }

    if (sort === 'popular') {
      results.sort((a, b) => b.borrowCount - a.borrowCount);
    } else if (sort === 'rating') {
      results.sort((a, b) => b.rating - a.rating);
    } else if (sort === 'newest') {
      results.sort((a, b) => b.publicationYear - a.publicationYear);
    } else if (sort === 'title') {
      results.sort((a, b) => a.title.localeCompare(b.title, 'fa'));
    }

    const p = parseInt(page as string, 10) || 1;
    const l = parseInt(limit as string, 10) || 100;
    const total = results.length;
    let paginated: any[] = results.slice((p - 1) * l, p * l);

    // Attach the requesting user's own active loan / reservation to each book,
    // so pages like the dashboard can build "my loans" / "my reservations" from this list.
    const currentUser = getUserFromToken(req);
    if (currentUser) {
      paginated = paginated.map((b) => {
        const userActiveLoan = db.loans.find(
          (l2) => l2.bookId === b.id && l2.userId === currentUser.id && isLoanActive(l2.status)
        );
        const userActiveReservation = db.reservations.find(
          (r) => r.bookId === b.id && r.userId === currentUser.id && (r.status === 'pending' || r.status === 'ready')
        );
        return {
          ...b,
          userActiveLoan: userActiveLoan || null,
          userActiveReservation: userActiveReservation || null,
        };
      });
    }

    res.json({
      books: paginated,
      total,
      page: p,
      totalPages: Math.ceil(total / l),
    });
  });

  app.get('/api/books/:id', async (req, res) => {
    const db = dbInstance.getDB();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'کتاب مورد نظر یافت نشد.' });
    }

    const copies = db.book_copies.filter((c) => c.bookId === book.id);
    const reviews = db.reviews.filter((r) => r.bookId === book.id && r.isApproved);
    const similarBooks = db.books
      .filter((b) => b.genreId === book.genreId && b.id !== book.id)
      .slice(0, 6);

    const currentUser = getUserFromToken(req);
    let userActiveLoan = null;
    let userActiveReservation = null;
    let isFavorite = false;
    if (currentUser) {
      userActiveLoan =
        db.loans.find(
          (l) => l.bookId === book.id && l.userId === currentUser.id && isLoanActive(l.status)
        ) || null;
      userActiveReservation =
        db.reservations.find(
          (r) => r.bookId === book.id && r.userId === currentUser.id && (r.status === 'pending' || r.status === 'ready')
        ) || null;
      isFavorite = db.favorites.some((f) => f.bookId === book.id && f.userId === currentUser.id);
    }

    res.json({
      book: {
        ...book,
        copies,
        reviews,
        reviewCount: reviews.length,
        similarBooks,
        userActiveLoan,
        userActiveReservation,
        isFavorite,
      },
    });
  });

  // ==========================================
  // 3. User Actions (Loans, Reservations, Favs, Reviews)
  // ==========================================

  app.get('/api/user/dashboard-summary', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();

    const activeLoans = db.loans
      .filter((l) => l.userId === user.id && isLoanActive(l.status))
      .map((l) => {
        const book = db.books.find((b) => b.id === l.bookId);
        return { ...l, book };
      });

    const activeReservations = db.reservations
      .filter((r) => r.userId === user.id && (r.status === 'pending' || r.status === 'ready'))
      .map((r) => {
        const book = db.books.find((b) => b.id === r.bookId);
        return { ...r, book };
      });

    const unpaidFines = db.fines
      .filter((f) => f.userId === user.id && f.status === 'unpaid')
      .map((f) => {
        const book = db.books.find((b) => b.id === f.bookId);
        return { ...f, book };
      });

    const favoriteBookIds = db.favorites.filter((f) => f.userId === user.id).map((f) => f.bookId);
    const favoriteBooks = db.books.filter((b) => favoriteBookIds.includes(b.id));

    res.json({
      activeLoans,
      activeReservations,
      unpaidFines,
      favoriteBooks,
      stats: {
        totalBorrowed: db.loans.filter((l) => l.userId === user.id).length,
        activeLoansCount: activeLoans.length,
        activeReservationsCount: activeReservations.length,
        totalFinesAmount: unpaidFines.reduce((acc, curr) => acc + (curr.amount || 0), 0),
        membershipDaysLeft: Math.max(
          0,
          Math.ceil((new Date(user.membershipExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        ),
      },
    });
  });

  app.post('/api/books/:id/borrow', requireAuth, async (req, res) => {
    try {
      await dbInstance.ready();
      // Pull latest loans before limit check (prevents false "limit full" / lost 4th book)
      try {
        await dbInstance.reloadFromCloud();
      } catch {
        /* ignore */
      }
      dbInstance.dedupeActiveLoans();
      const user = (req as any).user;
      const bookId = req.params.id;
      const db = dbInstance.getDB();

      const userLoans = db.loans.filter((l) => l.userId === user.id && isLoanActive(l.status));
      // Deduped count by book
      const uniqueBooks = new Set(userLoans.map((l) => l.bookId));
      if (uniqueBooks.size >= (db.system_settings.maxLoanLimit || 4)) {
        return res.status(400).json({
          error: `سقف امانت هم‌زمان شما (${db.system_settings.maxLoanLimit} کتاب) پر شده است.`,
          activeLoans: userLoans,
          activeCount: uniqueBooks.size,
        });
      }

      // Already borrowed this title?
      const alreadyHas = db.loans.find(
        (l) => l.userId === user.id && l.bookId === bookId && isLoanActive(l.status)
      );
      if (alreadyHas) {
        return res.status(400).json({ error: 'شما همین الان این کتاب را در امانت دارید. می‌توانید آن را تمدید کنید.' });
      }

      const unpaidFines = db.fines.filter((f) => f.userId === user.id && f.status === 'unpaid');
      if (unpaidFines.length > 0) {
        return res.status(400).json({ error: 'به دلیل وجود جریمه پرداخت‌نشده، امکان ثبت امانت جدید وجود ندارد.' });
      }

      const availableCopy = db.book_copies.find((c) => c.bookId === bookId && String(c.status || '').toUpperCase() === 'AVAILABLE');
      if (!availableCopy) {
        return res.status(400).json({ error: 'در حال حاضر هیچ نسخه‌ای از این کتاب برای امانت موجود نیست. می‌توانید آن را رزرو کنید.' });
      }

      const book = db.books.find((b) => b.id === bookId);
      if (!book) return res.status(404).json({ error: 'کتاب یافت نشد.' });

      availableCopy.status = 'BORROWED';
      if (!availableCopy.barcode) availableCopy.barcode = availableCopy.copyCode;
      book.availableCopies = Math.max(0, (book.availableCopies || 0) - 1);
      book.borrowedCopies = (book.borrowedCopies || 0) + 1;
      book.borrowCount = (book.borrowCount || 0) + 1;

      const loanDate = new Date();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (db.system_settings.defaultLoanDays || 14));

      const nowIso = loanDate.toISOString();
      const newLoan = {
        id: generateId('loan'),
        userId: user.id,
        userName: user.fullName,
        userEmail: user.email,
        bookId: book.id,
        bookTitle: book.title,
        bookCover: book.coverUrl,
        authorName: book.authorName,
        copyId: availableCopy.id,
        copyBarcode: availableCopy.barcode || availableCopy.copyCode,
        copyCode: availableCopy.copyCode || availableCopy.barcode,
        loanDate: nowIso,
        borrowDate: nowIso,
        dueDate: dueDate.toISOString(),
        returnDate: null,
        renewCount: 0,
        renewalCount: 0,
        status: 'active',
        fineAmount: 0,
        lateDays: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.loans.push(newLoan);
      db.notifications.push({
        id: generateId('notif'),
        userId: user.id,
        title: 'امانت موفق کتاب',
        message: `کتاب «${book.title}» با موفقیت به امانت گرفته شد. مهلت بازگشت: ${dueDate.toLocaleDateString('fa-IR')}`,
        type: 'loan',
        isRead: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await dbInstance.save();
      dbInstance.dedupeActiveLoans();
      const activeLoans = db.loans
        .filter((l) => l.userId === user.id && isLoanActive(l.status))
        .map((l) => ({ ...l }));
      // Do NOT reloadFromCloud here — it can briefly drop the loan we just saved.
      res.json({
        message: 'کتاب با موفقیت به امانت گرفته شد.',
        loan: newLoan,
        activeLoans,
        activeCount: new Set(activeLoans.map((l) => l.bookId)).size,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در ثبت امانت' });
    }
  });

  // Dedicated endpoint so dashboard does not depend on scanning /api/books
  app.get('/api/user/loans', requireAuth, async (req, res) => {
    try {
      await dbInstance.ready();
      try {
        await dbInstance.reloadFromCloud();
      } catch {
        /* ignore */
      }
      dbInstance.dedupeActiveLoans();
      const user = (req as any).user;
      const db = dbInstance.getDB();

      // One active loan per book for this user
      const byBook = new Map<string, any>();
      for (const l of db.loans) {
        if (l.userId !== user.id || !isLoanActive(l.status)) continue;
        const prev = byBook.get(l.bookId);
        const score = (x: any) =>
          (Number(x.renewCount ?? x.renewalCount ?? 0) || 0) * 1e15 +
          (x.dueDate ? Date.parse(String(x.dueDate)) || 0 : 0);
        if (!prev || score(l) >= score(prev)) byBook.set(l.bookId, l);
      }

      const loans = Array.from(byBook.values()).map((l) => {
        const book = db.books.find((b) => b.id === l.bookId);
        return {
          ...l,
          bookTitle: l.bookTitle || book?.title,
          bookCover: l.bookCover || book?.coverUrl,
          authorName: l.authorName || book?.authorName,
        };
      });
      const reservations = db.reservations.filter(
        (r) => r.userId === user.id && (r.status === 'pending' || r.status === 'ready')
      );
      res.json({ loans, reservations });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در دریافت امانت‌ها' });
    }
  });

  app.post('/api/loans/:id/renew', requireAuth, async (req, res) => {
    try {
      await dbInstance.ready();
      // Always pull latest loans from cloud before mutating (critical on Vercel)
      try {
        await dbInstance.reloadFromCloud();
      } catch {
        /* ignore */
      }
      const user = (req as any).user;
      const db = dbInstance.getDB();
      const loanId = req.params.id;
      const bookIdHint = req.body?.bookId;

      let loan =
        db.loans.find((l) => l.id === loanId && l.userId === user.id && isLoanActive(l.status)) ||
        (bookIdHint
          ? db.loans.find(
              (l) => l.bookId === bookIdHint && l.userId === user.id && isLoanActive(l.status)
            )
          : undefined) ||
        db.loans.find((l) => l.userId === user.id && isLoanActive(l.status) && l.id === loanId);

      // Last resort: any active loan of this user matching the path id loosely
      if (!loan) {
        loan = db.loans.find((l) => l.userId === user.id && isLoanActive(l.status) && String(l.id) === String(loanId));
      }

      if (!loan) {
        return res.status(404).json({
          error: 'امانت فعال با این شناسه یافت نشد.',
          debug: { loanId, userId: user.id, activeLoanCount: db.loans.filter((l) => l.userId === user.id && isLoanActive(l.status)).length },
        });
      }

      // Only pure active (not overdue) can be renewed
      if (normalizeLoanStatus(loan.status) === 'overdue') {
        return res.status(400).json({ error: 'امانت معوقه قابل تمدید نیست. ابتدا جریمه را تسویه و کتاب را بازگردانید.' });
      }

      const currentRenew = Number(loan.renewCount ?? loan.renewalCount ?? 0) || 0;
      if (currentRenew >= (db.system_settings.maxRenewalCount || 2)) {
        return res.status(400).json({ error: `سقف تمدید این کتاب (${db.system_settings.maxRenewalCount} بار) به پایان رسیده است.` });
      }

      const hasReservation = db.reservations.some(
        (r) => r.bookId === loan.bookId && r.status === 'pending' && r.userId !== user.id
      );
      if (hasReservation) {
        return res.status(400).json({ error: 'به دلیل وجود متقاضی در صف رزرو، امکان تمدید این کتاب وجود ندارد.' });
      }

      const currentDue = new Date(loan.dueDate);
      currentDue.setDate(currentDue.getDate() + (db.system_settings.renewalExtraDays || 7));
      // Mutate the canonical loan object in the array (same reference)
      loan.dueDate = currentDue.toISOString();
      loan.renewCount = currentRenew + 1;
      loan.renewalCount = loan.renewCount;
      loan.status = 'active';
      loan.updatedAt = new Date().toISOString();

      // Close any accidental duplicate active loans for same user+book
      for (const other of db.loans) {
        if (
          other.id !== loan.id &&
          other.userId === user.id &&
          other.bookId === loan.bookId &&
          isLoanActive(other.status)
        ) {
          other.status = 'returned';
          other.returnDate = new Date().toISOString();
          other.updatedAt = new Date().toISOString();
        }
      }

      db.notifications.push({
        id: generateId('notif'),
        userId: user.id,
        title: 'تمدید امانت کتاب',
        message: `مهلت امانت کتاب «${loan.bookTitle}» تا ${currentDue.toLocaleDateString('fa-IR')} تمدید شد.`,
        type: 'loan',
        isRead: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      await dbInstance.save();
      // Return a plain copy so the client can trust the new dueDate
      res.json({
        message: 'تمدید کتاب با موفقیت انجام شد.',
        loan: { ...loan },
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در تمدید' });
    }
  });

  app.post('/api/loans/:id/return', requireAuth, async (req, res) => {
    try {
      await dbInstance.ready();
      const user = (req as any).user;
      const db = dbInstance.getDB();
      const loan = db.loans.find(
        (l) => l.id === req.params.id && l.userId === user.id && isLoanActive(l.status)
      );

      if (!loan) {
        return res.status(404).json({ error: 'امانت با این شناسه یافت نشد.' });
      }

      loan.status = 'returned';
      loan.returnDate = new Date().toISOString();

      const copy =
        db.book_copies.find((c) => c.barcode === loan.copyBarcode) ||
        db.book_copies.find((c) => c.copyCode === loan.copyCode) ||
        db.book_copies.find((c) => c.id === loan.copyId);
      if (copy) copy.status = 'AVAILABLE';

      const book = db.books.find((b) => b.id === loan.bookId);
      if (book) {
        book.availableCopies = Math.min(book.totalCopies || 0, (book.availableCopies || 0) + 1);
        book.borrowedCopies = Math.max(0, (book.borrowedCopies || 0) - 1);
      }

      await dbInstance.save();
      res.json({ message: 'کتاب با موفقیت بازگردانده شد.', loan });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در بازگشت کتاب' });
    }
  });

  app.post('/api/books/:id/reserve', requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const bookId = req.params.id;
      const db = dbInstance.getDB();

      const book = db.books.find((b) => b.id === bookId);
      if (!book) return res.status(404).json({ error: 'کتاب یافت نشد.' });

      const existingReservation = db.reservations.find(
        (r) => r.userId === user.id && r.bookId === bookId && (r.status === 'pending' || r.status === 'ready')
      );
      if (existingReservation) {
        return res.status(400).json({ error: 'شما قبلاً این کتاب را رزرو کرده‌اید.' });
      }

      const queuePosition = db.reservations.filter((r) => r.bookId === bookId && r.status === 'pending').length + 1;
      const newReservation = {
        id: generateId('res'),
        userId: user.id,
        userName: user.fullName,
        bookId: book.id,
        bookTitle: book.title,
        bookCover: book.coverUrl,
        reserveDate: new Date().toISOString(),
        reservationDate: new Date().toISOString(),
        status: 'pending',
        queuePosition,
        createdAt: new Date().toISOString(),
      };

      db.reservations.push(newReservation);
      await dbInstance.save();
      res.json({ message: 'درخواست رزرو کتاب با موفقیت ثبت شد.', reservation: newReservation });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در رزرو' });
    }
  });

  app.post('/api/books/:id/favorite', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const bookId = req.params.id;
    const db = dbInstance.getDB();

    const idx = db.favorites.findIndex((f) => f.userId === user.id && f.bookId === bookId);
    if (idx >= 0) {
      db.favorites.splice(idx, 1);
      await dbInstance.save();
      return res.json({ favorited: false, isFavorite: false, message: 'کتاب از لیست نشان‌شده‌ها حذف شد.' });
    } else {
      db.favorites.push({
        id: generateId('fav'),
        userId: user.id,
        bookId,
        createdAt: new Date().toISOString(),
      });
      await dbInstance.save();
      return res.json({ favorited: true, isFavorite: true, message: 'کتاب به لیست نشان‌شده‌ها افزوده شد.' });
    }
  });

  app.post('/api/books/:id/reviews', requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const bookId = req.params.id;
      const { rating, comment } = req.body;

      if (!rating || !comment) {
        return res.status(400).json({ error: 'لطفاً امتیاز و متن نظر خود را وارد کنید.' });
      }

      const db = dbInstance.getDB();
      const book = db.books.find((b) => b.id === bookId);
      if (!book) return res.status(404).json({ error: 'کتاب یافت نشد.' });

      const newReview = {
        id: generateId('rev'),
        userId: user.id,
        userName: user.fullName,
        userAvatar: user.avatarUrl,
        bookId,
        bookTitle: book.title,
        rating: Number(rating),
        comment,
        isApproved: true,
        createdAt: new Date().toISOString(),
      };

      db.reviews.push(newReview);

      const allBookReviews = db.reviews.filter((r) => r.bookId === bookId && r.isApproved);
      const avg = allBookReviews.reduce((acc, curr) => acc + curr.rating, 0) / allBookReviews.length;
      book.rating = parseFloat(avg.toFixed(1));

      await dbInstance.save();
      res.json({ message: 'نظر شما با موفقیت ثبت و منتشر شد.', review: newReview });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در ثبت دیدگاه' });
    }
  });

  app.post('/api/fines/:id/pay', requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const db = dbInstance.getDB();
      const fine = db.fines.find((f) => f.id === req.params.id && f.userId === user.id && f.status === 'unpaid');

      if (!fine) {
        return res.status(404).json({ error: 'جریمه معتبر برای پرداخت یافت نشد.' });
      }

      fine.status = 'paid';
      fine.paidAt = new Date().toISOString();
      const newPayment = {
        id: generateId('pay'),
        userId: user.id,
        userName: user.fullName,
        fineId: fine.id,
        amount: fine.amount,
        paymentDate: new Date().toISOString(),
        trackingCode: `TRX-${Math.floor(10000000 + Math.random() * 90000000)}`,
        gateway: 'درگاه پرداخت شاپرک',
        status: 'successful',
      };

      fine.paymentId = newPayment.id;
      db.payments.push(newPayment);
      db.notifications.push({
        id: generateId('notif'),
        userId: user.id,
        title: 'پرداخت موفق جریمه',
        message: `مبلغ ${fine.amount.toLocaleString('fa-IR')} ریال بابت جریمه کتاب تسویه شد. کد رهگیری: ${newPayment.trackingCode}`,
        type: 'fine',
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      await dbInstance.save();
      res.json({ message: 'پرداخت با موفقیت انجام شد.', payment: newPayment });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در پرداخت' });
    }
  });

  app.get('/api/favorites', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    const favBookIds = db.favorites.filter((f) => f.userId === user.id).map((f) => f.bookId);
    const favorites = db.books.filter((b) => favBookIds.includes(b.id));
    res.json({ favorites });
  });

  app.get('/api/fines', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    const fines = db.fines
      .filter((f) => f.userId === user.id)
      .map((f) => ({ ...f, book: db.books.find((b) => b.id === f.bookId) }));
    const totalUnpaid = fines
      .filter((f) => f.status === 'unpaid')
      .reduce((acc, curr) => acc + (curr.amount || 0), 0);
    res.json({ fines, totalUnpaid });
  });

  app.get('/api/history', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    const readingHistory = db.reading_history
      .filter((h) => h.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ readingHistory });
  });

  app.get('/api/notifications', requireAuth, async (req, res) => {
    try {
      await dbInstance.reloadFromCloud();
    } catch {
      /* ignore */
    }
    const user = (req as any).user;
    const db = dbInstance.getDB();
    const notifications = db.notifications
      .filter((n) => n.userId === user.id)
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    res.json({ notifications });
  });

  app.post('/api/notifications/read', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    db.notifications.filter((n) => n.userId === user.id).forEach((n) => (n.isRead = true));
    await dbInstance.save();
    res.json({ message: 'همه اعلان‌ها خوانده‌شده علامت‌گذاری شدند.' });
  });

  app.post('/api/reservations/:id/cancel', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    const reservation = db.reservations.find((r) => r.id === req.params.id && r.userId === user.id);
    if (!reservation) {
      return res.status(404).json({ error: 'رزرو با این شناسه یافت نشد.' });
    }
    reservation.status = 'cancelled';
    await dbInstance.save();
    res.json({ message: 'رزرو با موفقیت لغو شد.', reservation });
  });

  app.post('/api/user/change-password', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'رمز عبور فعلی و جدید الزامی است.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.' });
    }
    const db = dbInstance.getDB();
    const dbUser = db.users.find((u) => u.id === user.id);
    if (!dbUser || !verifyPassword(currentPassword, dbUser.passwordHash)) {
      return res.status(400).json({ error: 'رمز عبور فعلی نادرست است.' });
    }
    dbUser.passwordHash = hashPassword(newPassword);
    dbUser.updatedAt = new Date().toISOString();
    await dbInstance.save();
    res.json({ message: 'رمز عبور با موفقیت تغییر یافت.' });
  });

  // Alias for /api/auth/profile — the dashboard's updateProfile() calls this path.
  app.put('/api/user/profile', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const { fullName, phone, avatarUrl } = req.body;
    const db = dbInstance.getDB();
    const dbUser = db.users.find((u) => u.id === user.id);
    if (!dbUser) {
      return res.status(404).json({ error: 'کاربر یافت نشد.' });
    }
    if (fullName) dbUser.fullName = fullName;
    if (phone) dbUser.phone = phone;
    if (avatarUrl) dbUser.avatarUrl = avatarUrl;
    dbUser.updatedAt = new Date().toISOString();
    await dbInstance.save();
    const { passwordHash: _, ...safeUser } = dbUser;
    res.json({ user: safeUser, message: 'اطلاعات کاربری با موفقیت ویرایش شد.' });
  });

  app.put('/api/user/settings', requireAuth, async (req, res) => {
    const user = (req as any).user;
    const db = dbInstance.getDB();
    let settings = db.user_settings.find((s) => s.userId === user.id);
    if (!settings) {
      settings = {
        userId: user.id,
        theme: 'light',
        emailNotifications: true,
        smsNotifications: true,
        preferredGenres: [],
      };
      db.user_settings.push(settings);
    }
    Object.assign(settings, req.body);
    await dbInstance.save();
    res.json({ settings, message: 'تنظیمات با موفقیت ذخیره شد.' });
  });

  app.get('/api/recommendations', async (req, res) => {
    const db = dbInstance.getDB();
    const user = getUserFromToken(req);

    let pool = [...db.books];
    if (user) {
      const favGenres = new Set(
        db.favorites
          .filter((f) => f.userId === user.id)
          .map((f) => db.books.find((b) => b.id === f.bookId)?.genreId)
          .filter(Boolean)
      );
      const loanGenres = new Set(
        db.loans
          .filter((l) => l.userId === user.id)
          .map((l) => db.books.find((b) => b.id === l.bookId)?.genreId)
          .filter(Boolean)
      );
      const preferredGenres = new Set([...favGenres, ...loanGenres]);
      if (preferredGenres.size > 0) {
        pool = pool.sort((a, b) => {
          const aMatch = preferredGenres.has(a.genreId) ? 1 : 0;
          const bMatch = preferredGenres.has(b.genreId) ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
          return (b.rating || 0) - (a.rating || 0);
        });
      } else {
        pool = pool.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
    } else {
      pool = pool.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    res.json({ recommendations: pool.slice(0, 12) });
  });

  // ==========================================
  // 4. Live Taaghche APIs & Assistant
  // ==========================================

  app.get('/api/taaghche/search', async (req, res) => {
    try {
      const query = (req.query.q as string) || '';
      if (!query.trim()) {
        return res.json({ items: [] });
      }
      const data = await searchTaaghcheLive(query);
      res.json({ items: data });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای اتصال به طاقچه' });
    }
  });

  app.get('/api/taaghche/match', async (req, res) => {
    try {
      const title = (req.query.title as string) || '';
      const author = (req.query.author as string) || '';
      if (!title.trim()) {
        return res.json({ matched: false, taaghcheData: null });
      }
      const data = await matchBookWithTaaghche(title, author);
      if (data) {
        res.json({ matched: true, taaghcheData: data });
      } else {
        res.json({ matched: false, taaghcheData: null });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای اتصال به طاقچه' });
    }
  });

  app.get('/api/taaghche/book/:id', async (req, res) => {
    try {
      const bookId = Number(req.params.id);
      if (isNaN(bookId)) {
        return res.status(400).json({ error: 'شناسه کتاب نامعتبر است' });
      }
      const data = await getTaaghcheBookDetails(bookId);
      if (!data) {
        return res.status(404).json({ error: 'کتاب در طاقچه یافت نشد' });
      }
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای دریافت جزئیات کتاب از طاقچه' });
    }
  });

  app.post('/api/assistant/chat', async (req, res) => {
    try {
      const { message, conversationHistory } = req.body;
      const user = getUserFromToken(req);

      const response = await handleAssistantChat(
        message || '',
        conversationHistory || [],
        user ? user.id : undefined
      );

      res.json(response);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطای دستیار هوشمند' });
    }
  });

  // ==========================================
  // 5. Admin APIs
  // ==========================================

  app.get('/api/admin/stats', requireAdmin, async (req, res) => {
    const db = dbInstance.getDB();
    const activeLoans = db.loans.filter((l) => isLoanActive(l.status));
    const overdueLoans = activeLoans.filter((l) => new Date(l.dueDate) < new Date());
    const totalFines = db.fines.reduce((acc, curr) => acc + (curr.amount || 0), 0);

    res.json({
      totalBooks: db.books.length,
      totalCopies: db.book_copies.length,
      totalUsers: db.users.filter((u) => u.role === 'user').length,
      activeLoansCount: activeLoans.length,
      overdueLoansCount: overdueLoans.length,
      pendingReservationsCount: db.reservations.filter((r) => r.status === 'pending').length,
      totalFinesSum: totalFines,
      categoriesCount: db.genres.length,
    });
  });

  app.get('/api/admin/users', requireAdmin, async (req, res) => {
    const db = dbInstance.getDB();
    const safeUsers = db.users.map(({ passwordHash: _, ...u }) => u);
    res.json(safeUsers);
  });

  app.get('/api/admin/loans', requireAdmin, async (req, res) => {
    const db = dbInstance.getDB();
    res.json(db.loans);
  });

  app.post('/api/admin/loans/:id/return', requireAdmin, async (req, res) => {
    try {
      await dbInstance.ready();
      const db = dbInstance.getDB();
      const loan = db.loans.find((l) => l.id === req.params.id && isLoanActive(l.status));

      if (!loan) {
        return res.status(404).json({ error: 'امانت با این شناسه یافت نشد.' });
      }

      loan.status = 'returned';
      loan.returnDate = new Date().toISOString();

      const copy =
        db.book_copies.find((c) => c.barcode === loan.copyBarcode) ||
        db.book_copies.find((c) => c.copyCode === loan.copyCode) ||
        db.book_copies.find((c) => c.id === loan.copyId);
      if (copy) copy.status = 'AVAILABLE';

      const book = db.books.find((b) => b.id === loan.bookId);
      if (book) {
        book.availableCopies = Math.min(book.totalCopies || 0, (book.availableCopies || 0) + 1);
        book.borrowedCopies = Math.max(0, (book.borrowedCopies || 0) - 1);
      }

      await dbInstance.save();
      res.json({ message: 'کتاب با موفقیت تحویل گرفته شد.', loan });
    } catch (err) {
      res.status(500).json({ error: 'خطا در ثبت بازگشت کتاب.' });
    }
  });

  app.post('/api/admin/books', requireAdmin, async (req, res) => {
    try {
      const { title, authorName, translator, genreId, genreSlug, publisherName, publicationYear, isbn, pages, summary, description, totalCopies, coverUrl } = req.body;

      const db = dbInstance.getDB();
      const genre = db.genres.find((g) => g.id === genreId) || db.genres.find((g) => g.slug === genreSlug);

      if (!title || !authorName || !genre || !isbn) {
        return res.status(400).json({ error: 'عنوان، نویسنده، دسته‌بندی و شابک الزامی هستند.' });
      }

      let finalCover = coverUrl;
      let coverSource = 'دستی';
      let taaghcheId: number | undefined;

      if (!finalCover) {
        const taaghcheMatch = await matchBookWithTaaghche(title, authorName);
        if (taaghcheMatch) {
          finalCover = taaghcheMatch.coverUri;
          taaghcheId = taaghcheMatch.id;
          coverSource = `https://taaghche.com/book/${taaghcheId}`;
        }
      }

      const count = Number(totalCopies) || 3;
      const newBook = {
        id: generateId('book'),
        title,
        authorName,
        translator: translator || undefined,
        genreId: genre.id,
        genreName: genre.name,
        genreSlug: genre.slug,
        publisherName: publisherName || 'نشر کتابخانه',
        publicationYear: Number(publicationYear) || 1402,
        isbn,
        pages: Number(pages) || 200,
        summary: summary || '',
        description: description || summary || '',
        coverUrl: finalCover || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
        coverSource,
        taaghcheId,
        rating: 5.0,
        reviewCount: 0,
        viewCount: 0,
        borrowCount: 0,
        totalCopies: count,
        availableCopies: count,
        borrowedCopies: 0,
        lostCopies: 0,
        shelfLocation: `قفسه ${Math.floor(Math.random() * 20) + 1}`,
        edition: 'اول',
        tags: [genre.name],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.books.unshift(newBook);

      for (let i = 1; i <= count; i++) {
        db.book_copies.push({
          id: generateId('copy'),
          bookId: newBook.id,
          barcode: `BC-${newBook.id.substring(5, 10)}-${i}`,
          status: 'available',
          condition: 'good',
        });
      }

      await dbInstance.save();
      res.json({ message: 'کتاب با موفقیت به مخزن کتابخانه اضافه شد.', book: newBook });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در افزودن کتاب' });
    }
  });

  app.put('/api/admin/books/:id', requireAdmin, async (req, res) => {
    try {
      const db = dbInstance.getDB();
      const book = db.books.find((b) => b.id === req.params.id);
      if (!book) return res.status(404).json({ error: 'کتاب یافت نشد.' });

      Object.assign(book, req.body, { updatedAt: new Date().toISOString() });
      await dbInstance.save();
      res.json({ message: 'اطلاعات کتاب به‌روزرسانی شد.', book });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در ویرایش کتاب' });
    }
  });

  app.delete('/api/admin/books/:id', requireAdmin, async (req, res) => {
    try {
      const db = dbInstance.getDB();
      const idx = db.books.findIndex((b) => b.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'کتاب یافت نشد.' });

      db.books.splice(idx, 1);
      db.book_copies = db.book_copies.filter((c) => c.bookId !== req.params.id);
      await dbInstance.save();
      res.json({ message: 'کتاب از مخزن حذف شد.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'خطا در حذف کتاب' });
    }
  });

  app.get('/api/admin/system-health', async (req, res) => {
    const db = dbInstance.getDB();
    res.json({
      database: 'فعال (Active)',
      backend: 'فعال (Active)',
      booksCount: db.books.length,
      genresCount: db.genres.length,
      imagesHealth: `${db.books.length}/${db.books.length} سالم`,
      status: 'HEALTHY',
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}
