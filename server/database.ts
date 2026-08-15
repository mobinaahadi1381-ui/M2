import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { INITIAL_GENRES, INITIAL_PUBLISHERS, INITIAL_AUTHORS, INITIAL_BOOKS } from './seedData.js';
import { loadMainStateDoc, saveMainStateDoc } from './firebase.js';

const isVercel = Boolean(process.env.VERCEL);
// Writable DB lives outside Vite's watched tree so saving after borrow/renew
// never triggers a browser full-reload (which resets UI back to home).
const DATA_DIR = isVercel ? '/tmp' : path.join(process.cwd(), '.runtime-data');
const DB_FILE = path.join(DATA_DIR, 'library_db.json');
const BUNDLED_DB_FILE = path.join(process.cwd(), 'data', 'library_db.json');

const BCRYPT_ROUNDS = 12;
const LEGACY_HMAC_SALT = 'ketabino_salt_2026';

/**
 * Session signing secret.
 * - Production (Vercel): MUST set KETABINO_AUTH_SECRET in Environment Variables.
 * - Local dev: falls back to a deterministic secret with a console warning.
 */
function resolveAuthSecret(): string {
  const fromEnv = process.env.KETABINO_AUTH_SECRET || process.env.AUTH_SECRET;
  if (fromEnv && fromEnv.length >= 24) return fromEnv;
  if (isVercel) {
    console.error(
      '[Security] KETABINO_AUTH_SECRET is missing or too short on Vercel. ' +
        'Set a strong random secret (≥32 chars) in Project → Settings → Environment Variables.'
    );
    // Still return a value so the process boots, but tokens from other deploys won't match
    // if the secret changes — force operators to configure it properly.
    return fromEnv && fromEnv.length > 0
      ? fromEnv
      : crypto.createHash('sha256').update(`ketabino-fallback-${process.env.VERCEL_URL || 'local'}`).digest('hex');
  }
  console.warn(
    '[Security] KETABINO_AUTH_SECRET not set — using local development secret. Do NOT use this in production.'
  );
  return 'ketabino_dev_only_secret_change_me_32chars';
}

const AUTH_SECRET = resolveAuthSecret();

/** bcrypt password hash (preferred). */
export function hashPassword(password: string): string {
  return bcrypt.hashSync(String(password), BCRYPT_ROUNDS);
}

/**
 * Verify password against stored hash.
 * Supports:
 * - bcrypt ($2a$ / $2b$)
 * - legacy HMAC-SHA256 hex (pre-security upgrade)
 */
export function verifyPassword(password: string, storedHash: string | undefined | null): boolean {
  if (!storedHash || !password) return false;
  const stored = String(storedHash);
  try {
    if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
      return bcrypt.compareSync(String(password), stored);
    }
    // Legacy HMAC comparison (constant-time)
    const legacy = crypto.createHmac('sha256', LEGACY_HMAC_SALT).update(String(password)).digest('hex');
    const a = Buffer.from(legacy, 'utf8');
    const b = Buffer.from(stored, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** True when a stored hash is still the legacy (pre-bcrypt) HMAC format. */
export function isLegacyHash(storedHash: string | undefined | null): boolean {
  const s = String(storedHash || '');
  return !!s && !(s.startsWith('$2a$') || s.startsWith('$2b$') || s.startsWith('$2y$'));
}

// Generate unique ID
export function generateId(prefix: string = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
}

/** Cryptographically random password for auto-provisioned accounts (never hardcoded). */
function generateSecurePassword(): string {
  return crypto.randomBytes(12).toString('base64url');
}

/**
 * Hashes of the credentials that shipped as public, hardcoded defaults in earlier
 * versions of this project (admin@ketabino.ir / Admin@123456 and
 * student@ketabino.ir / User@123456). Because those literal values were ever
 * present in the source code, they must be treated as permanently leaked —
 * any database file created by an earlier version still contains these exact
 * hashes and must have its password rotated away from them on next boot.
 */
const LEAKED_DEFAULT_HASHES = new Set([
  '442e2f6c8326eaa6c608c6f72aa669608b6e30c39954cda81d2ce8a2efdff6ef',
  'a747cba9168a2f9c09ee75e0091ef7b79c4b44fffed0f929b5b695e0903f01a4',
]);

/**
 * Self-contained session token for serverless (Vercel).
 * Format: base64url(payload).base64url(hmac)
 * Does NOT require looking up the user in an in-memory DB that may be empty
 * on a cold instance before Firestore finishes loading.
 */
export function createSessionToken(user: {
  id: string;
  email?: string;
  fullName?: string;
  role?: string;
  status?: string;
  phone?: string;
  avatarUrl?: string;
  membershipNumber?: string;
  membershipExpiry?: string;
}): string {
  const payload = {
    id: user.id,
    email: user.email || '',
    fullName: user.fullName || '',
    role: user.role || 'user',
    status: String(user.status || 'active').toLowerCase(),
    phone: user.phone || '',
    avatarUrl: user.avatarUrl || '',
    membershipNumber: user.membershipNumber || '',
    membershipExpiry: user.membershipExpiry || '',
    iat: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

/** Verify token and return embedded user profile (or null). */
export function verifySessionToken(token: string): any | null {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();

  // New signed format: payload.sig
  if (trimmed.includes('.') && !trimmed.startsWith('user-') && trimmed.split('.').length === 2) {
    const [body, sig] = trimmed.split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url');
    // timing-safe compare
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
      if (!payload?.id) return null;
      if (String(payload.status || 'active').toLowerCase() !== 'active') return null;
      // Optional expiry: 30 days
      if (payload.iat && Date.now() - Number(payload.iat) > 30 * 24 * 60 * 60 * 1000) return null;
      return {
        id: payload.id,
        email: payload.email,
        fullName: payload.fullName,
        role: payload.role || 'user',
        status: 'active',
        phone: payload.phone || '',
        avatarUrl: payload.avatarUrl || '',
        membershipNumber: payload.membershipNumber || '',
        membershipExpiry: payload.membershipExpiry || '',
      };
    } catch {
      return null;
    }
  }

  // Legacy format: userId:timestamp (backward compatible while migrating)
  if (trimmed.includes(':')) {
    const userId = trimmed.split(':')[0];
    if (!userId) return null;
    return { __legacyUserId: userId };
  }

  return null;
}

/** Normalize loan status to lowercase canonical values used everywhere. */
export function normalizeLoanStatus(status: unknown): string {
  const s = String(status || '').toLowerCase().trim();
  if (s === 'active' || s === 'overdue' || s === 'returned' || s === 'lost') return s;
  if (s === 'borrowed') return 'active';
  return s || 'active';
}

/** True when a loan is currently out (active or overdue). */
export function isLoanActive(status: unknown): boolean {
  const s = normalizeLoanStatus(status);
  return s === 'active' || s === 'overdue';
}

export interface DatabaseSchema {
  users: any[];
  user_settings: any[];
  genres: any[];
  publishers: any[];
  authors: any[];
  books: any[];
  book_copies: any[];
  loans: any[];
  reservations: any[];
  favorites: any[];
  reviews: any[];
  notifications: any[];
  reading_history: any[];
  search_history: any[];
  fines: any[];
  payments: any[];
  assistant_conversations: any[];
  system_settings: Record<string, any>;
}

class Database {
  private data: DatabaseSchema;
  private isSyncingWithCloud: boolean = false;
  private cloudReady: Promise<void>;
  private pendingCloudSave: Promise<void> | null = null;

  constructor() {
    this.ensureDataDir();
    this.data = this.loadDatabase();
    this.validateAndSeed();
    this.cloudReady = this.initCloudSync();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadDatabase(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(raw);
      }
      if (fs.existsSync(BUNDLED_DB_FILE)) {
        const raw = fs.readFileSync(BUNDLED_DB_FILE, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (err) {
      console.error('Error loading db.json, creating fresh instance:', err);
    }
    return this.createEmptySchema();
  }

  private createEmptySchema(): DatabaseSchema {
    return {
      users: [],
      user_settings: [],
      genres: [],
      publishers: [],
      authors: [],
      books: [],
      book_copies: [],
      loans: [],
      reservations: [],
      favorites: [],
      reviews: [],
      notifications: [],
      reading_history: [],
      search_history: [],
      fines: [],
      payments: [],
      assistant_conversations: [],
      system_settings: {
        dailyFineAmount: 5000,
        defaultLoanDays: 14,
        maxLoanLimit: 4,
        maxRenewalCount: 2,
        renewalExtraDays: 7,
        libraryName: 'کتابینو',
        academicTerm: 'نیم‌سال اول ۱۴۰۴-۱۴۰۵',
      },
    };
  }

  private normalizeDataInPlace() {
    // Copy statuses → UPPERCASE (AVAILABLE / BORROWED / LOST)
    for (const copy of this.data.book_copies || []) {
      if (copy.status) copy.status = String(copy.status).toUpperCase();
      // Ensure barcode exists for loan records that reference it
      if (!copy.barcode && copy.copyCode) copy.barcode = copy.copyCode;
    }

    // Loan statuses → lowercase (active / overdue / returned)
    for (const loan of this.data.loans || []) {
      loan.status = normalizeLoanStatus(loan.status);
      // Keep both renew field names in sync
      const renew = Number(loan.renewCount ?? loan.renewalCount ?? 0) || 0;
      loan.renewCount = renew;
      loan.renewalCount = renew;
      if (!loan.copyBarcode && (loan.copyCode || loan.copyId)) {
        loan.copyBarcode = loan.copyCode || loan.copyId;
      }
    }

    // User statuses → lowercase
    for (const user of this.data.users || []) {
      if (user.status) user.status = String(user.status).toLowerCase();
    }

    // Repair book availability counters from the real copy statuses.
    for (const book of this.data.books || []) {
      const copies = (this.data.book_copies || []).filter((c) => c.bookId === book.id);
      if (copies.length) {
        book.totalCopies = copies.length;
        book.availableCopies = copies.filter((c) => String(c.status || '').toUpperCase() === 'AVAILABLE').length;
        book.borrowedCopies = copies.filter((c) => String(c.status || '').toUpperCase() === 'BORROWED').length;
        book.lostCopies = copies.filter((c) =>
          ['LOST', 'DAMAGED', 'MAINTENANCE'].includes(String(c.status || '').toUpperCase())
        ).length;
      }
    }
  }

  private async initCloudSync() {
    try {
      // Timeout so local startup is never blocked by offline Firestore.
      const cloudData = await this.withTimeout(
        loadMainStateDoc(),
        isVercel ? 8000 : 2500,
        'loadMainState'
      ) as DatabaseSchema | null;

      if (cloudData && Array.isArray(cloudData.books) && cloudData.books.length > 0) {
        this.mergeCloudIntoLocal(cloudData);
        this.saveLocal();
        console.log(`[Firebase] Loaded ${this.data.books.length} books and ${this.data.users.length} users from Firestore cloud.`);
        return;
      }

      // If cloud is empty or first run, upload current seed data to Firestore (non-blocking on local)
      console.log('[Firebase] First run / cloud unavailable. Using local seed data.');
      this.normalizeDataInPlace();
      if (isVercel) {
        await this.saveToCloud();
      } else {
        void this.saveToCloud();
      }
    } catch (err) {
      console.warn('[Firebase] Cloud sync notice:', err);
      this.normalizeDataInPlace();
    }
  }

  private withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T | null> {
    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          console.warn(`[Firebase] ${label} timed out after ${ms}ms — continuing with local data.`);
          resolve(null);
        }
      }, ms);
      promise
        .then((value) => {
          if (!done) {
            done = true;
            clearTimeout(timer);
            resolve(value);
          }
        })
        .catch((err) => {
          if (!done) {
            done = true;
            clearTimeout(timer);
            console.warn(`[Firebase] ${label} failed:`, err);
            resolve(null);
          }
        });
    });
  }

  public async ready() {
    // Never block request handlers for more than a few seconds on a dead Firestore link.
    await this.withTimeout(this.cloudReady, isVercel ? 8000 : 2500, 'cloudReady');
    if (this.pendingCloudSave) {
      await this.withTimeout(this.pendingCloudSave, isVercel ? 5000 : 1500, 'pendingCloudSave');
    }
  }

  /** Merge array records by `id`, preferring the item with the newer timestamp. */
  private mergeById(localArr: any[] = [], cloudArr: any[] = [], timeKeys: string[] = ['updatedAt', 'createdAt']): any[] {
    const map = new Map<string, any>();
    const score = (item: any) => {
      for (const k of timeKeys) {
        if (item?.[k]) {
          const t = Date.parse(String(item[k]));
          if (!Number.isNaN(t)) return t;
        }
      }
      return 0;
    };
    // Loan-specific score: prefer higher renew count and later due date
    const loanScore = (item: any) => {
      const base = score(item);
      const renew = Number(item?.renewCount ?? item?.renewalCount ?? 0) || 0;
      const due = item?.dueDate ? Date.parse(String(item.dueDate)) || 0 : 0;
      return base + renew * 1e12 + due;
    };
    const useLoanScore = timeKeys.includes('dueDate');

    for (const item of cloudArr) {
      if (item?.id) map.set(String(item.id), item);
    }
    for (const item of localArr) {
      if (!item?.id) continue;
      const key = String(item.id);
      const existing = map.get(key);
      const better = useLoanScore
        ? !existing || loanScore(item) >= loanScore(existing)
        : !existing || score(item) >= score(existing);
      if (better) {
        map.set(key, existing ? { ...existing, ...item } : item);
      }
    }
    return Array.from(map.values());
  }

  /**
   * Keep at most one ACTIVE loan per (userId, bookId).
   * Prefer higher renewCount / later dueDate / later updatedAt.
   * Older duplicates are marked returned so they stop appearing in the UI.
   */
  public dedupeActiveLoans() {
    const best = new Map<string, any>();
    const rank = (l: any) => {
      const renew = Number(l.renewCount ?? l.renewalCount ?? 0) || 0;
      const due = l.dueDate ? Date.parse(String(l.dueDate)) || 0 : 0;
      const upd = l.updatedAt ? Date.parse(String(l.updatedAt)) || 0 : 0;
      const created = l.createdAt ? Date.parse(String(l.createdAt)) || 0 : 0;
      return renew * 1e15 + due * 1e5 + Math.max(upd, created);
    };

    for (const loan of this.data.loans || []) {
      if (!isLoanActive(loan.status)) continue;
      const key = `${loan.userId}::${loan.bookId}`;
      const prev = best.get(key);
      if (!prev || rank(loan) >= rank(prev)) {
        best.set(key, loan);
      }
    }

    for (const loan of this.data.loans || []) {
      if (!isLoanActive(loan.status)) continue;
      const key = `${loan.userId}::${loan.bookId}`;
      const winner = best.get(key);
      if (winner && winner.id !== loan.id) {
        loan.status = 'returned';
        loan.returnDate = loan.returnDate || new Date().toISOString();
        loan.updatedAt = new Date().toISOString();
      }
    }
  }

  private mergeCloudIntoLocal(cloudData: DatabaseSchema) {
    const local = this.data;
    this.data = {
      ...local,
      ...cloudData,
      users: this.mergeById(local.users, cloudData.users || []),
      user_settings: this.mergeById(
        (local.user_settings || []).map((s) => ({ ...s, id: s.id || s.userId })),
        (cloudData.user_settings || []).map((s) => ({ ...s, id: s.id || s.userId }))
      ),
      loans: this.mergeById(local.loans, cloudData.loans || [], [
        'updatedAt',
        'createdAt',
        'borrowDate',
        'loanDate',
        'dueDate',
      ]),
      reservations: this.mergeById(local.reservations, cloudData.reservations || []),
      favorites: this.mergeById(local.favorites, cloudData.favorites || []),
      reviews: this.mergeById(local.reviews, cloudData.reviews || []),
      notifications: this.mergeById(local.notifications, cloudData.notifications || []),
      fines: this.mergeById(local.fines, cloudData.fines || []),
      payments: this.mergeById(local.payments, cloudData.payments || []),
      books: cloudData.books?.length ? cloudData.books : local.books,
      book_copies: cloudData.book_copies?.length ? cloudData.book_copies : local.book_copies,
      genres: cloudData.genres?.length ? cloudData.genres : local.genres,
      authors: cloudData.authors?.length ? cloudData.authors : local.authors,
      publishers: cloudData.publishers?.length ? cloudData.publishers : local.publishers,
      system_settings: { ...(local.system_settings || {}), ...(cloudData.system_settings || {}) },
    };
    this.dedupeActiveLoans();
    this.normalizeDataInPlace();
  }

  /** Force re-read Firestore main_state into memory (Vercel cold-start recovery). */
  public async reloadFromCloud(): Promise<boolean> {
    try {
      const cloudData = await this.withTimeout(
        loadMainStateDoc(),
        isVercel ? 6000 : 2500,
        'reloadFromCloud'
      ) as DatabaseSchema | null;
      if (cloudData && Array.isArray(cloudData.books) && cloudData.books.length > 0) {
        this.mergeCloudIntoLocal(cloudData);
        this.saveLocal();
        return true;
      }
    } catch (err) {
      console.warn('[Firebase] reloadFromCloud failed:', err);
    }
    return false;
  }

  private saveLocal() {
    try {
      this.ensureDataDir();
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error('Error saving local database file:', err);
    }
  }

  public async saveToCloud() {
    // Queue sequential cloud writes so concurrent serverless saves do not drop data.
    const run = async () => {
      try {
        this.isSyncingWithCloud = true;
        this.dedupeActiveLoans();
        this.normalizeDataInPlace();

        // Read-modify-write: merge latest cloud state before overwrite so a
        // concurrent renew/borrow on another instance is not wiped.
        try {
          const cloudData = (await this.withTimeout(
            loadMainStateDoc(),
            isVercel ? 4000 : 1500,
            'save:loadMainState'
          )) as DatabaseSchema | null;
          if (cloudData && Array.isArray(cloudData.books)) {
            this.mergeCloudIntoLocal(cloudData);
          }
        } catch {
          /* proceed with local snapshot */
        }

        await this.withTimeout(
          saveMainStateDoc({
            ...this.data,
            lastCloudSyncedAt: new Date().toISOString(),
          }),
          isVercel ? 8000 : 2000,
          'saveMainState'
        );
      } catch (err) {
        console.warn('[Firebase] Warning syncing to Firestore:', err);
      } finally {
        this.isSyncingWithCloud = false;
      }
    };

    if (this.pendingCloudSave) {
      this.pendingCloudSave = this.pendingCloudSave.then(run, run);
    } else {
      this.pendingCloudSave = run();
    }
    return this.pendingCloudSave;
  }

  public async save() {
    this.normalizeDataInPlace();
    // Always persist locally first so register/login/borrow work offline.
    this.saveLocal();

    if (isVercel) {
      // On Vercel, try to wait briefly so the next cold start sees the write.
      try {
        await this.withTimeout(this.saveToCloud(), 6000, 'saveToCloud');
      } catch (err) {
        console.warn('[Firebase] Warning syncing to Firestore:', err);
      }
    } else {
      // Local/dev: never block the HTTP response on cloud connectivity.
      void this.saveToCloud().catch((err) => {
        console.warn('[Firebase] Background cloud sync failed:', err);
      });
    }
  }

  public validateAndSeed() {
    let modified = false;

    // 1. Genres (Must be 12)
    if (!this.data.genres || this.data.genres.length !== 12) {
      this.data.genres = [...INITIAL_GENRES];
      modified = true;
    }

    // 2. Publishers
    if (!this.data.publishers || this.data.publishers.length === 0) {
      this.data.publishers = [...INITIAL_PUBLISHERS];
      modified = true;
    }

    // 3. Authors
    if (!this.data.authors || this.data.authors.length === 0) {
      this.data.authors = [...INITIAL_AUTHORS];
      modified = true;
    }

    // 4. Books (Must be EXACTLY 60)
    if (!this.data.books || this.data.books.length !== 60) {
      const now = new Date().toISOString();
      this.data.books = INITIAL_BOOKS.map((b) => ({
        ...b,
        createdAt: now,
        updatedAt: now,
      }));

      // Generate Book Copies for each of the 60 books
      this.data.book_copies = [];
      for (const book of this.data.books) {
        const total = book.totalCopies || 4;
        const borrowed = book.borrowedCopies || 0;
        const lost = book.lostCopies || 0;

        for (let i = 1; i <= total; i++) {
          let status: 'AVAILABLE' | 'BORROWED' | 'LOST' = 'AVAILABLE';
          if (i <= borrowed) {
            status = 'BORROWED';
          } else if (i === total && lost > 0) {
            status = 'LOST';
          }

          this.data.book_copies.push({
            id: `copy-${book.id}-${i}`,
            bookId: book.id,
            copyCode: `CP-${book.id.replace('book-', '').padStart(3, '0')}-${i}`,
            status,
            condition: 'EXCELLENT',
            shelfLocation: `قفسه ${book.genreName} - ردیف ${(i % 3) + 1}`,
            createdAt: now,
          });
        }
      }
      modified = true;
    }

    // 5. Default Admin (and, only when explicitly opted in, a demo user)
    if (!this.data.users || this.data.users.length === 0) {
      const now = new Date().toISOString();
      const adminId = 'usr-admin-001';
      const studentId = 'usr-student-001';
      const seedDemoAccount = String(process.env.SEED_DEMO_ACCOUNT || '').toLowerCase() === 'true';

      // Admin credentials MUST come from environment variables in a real deployment.
      // If they are not set, a random password is generated and printed to the
      // server console ONCE — it is never hardcoded in source and never sent to the client.
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@ketabino.ir';
      const adminPasswordEnv = process.env.ADMIN_PASSWORD;
      const adminPassword = adminPasswordEnv || generateSecurePassword();

      this.data.users = [
        {
          id: adminId,
          email: adminEmail,
          passwordHash: hashPassword(adminPassword),
          fullName: 'مدیر سامانه',
          phone: '',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          role: 'admin',
          status: 'active',
          membershipDate: now.slice(0, 10),
          lastLogin: now,
        },
      ];

      this.data.user_settings = [
        {
          userId: adminId,
          theme: 'light',
          emailNotifications: true,
          dueDateReminder: true,
          overdueAlert: true,
          reservationAlert: true,
          bookAvailableAlert: true,
          recommendationAlert: true,
        },
      ];

      if (!adminPasswordEnv) {
        console.warn(
          '\n[Security] No ADMIN_PASSWORD environment variable was set.\n' +
            `A random admin account was created:\n  email:    ${adminEmail}\n  password: ${adminPassword}\n` +
            'Save this password now — it will not be shown again. To set your own credentials, ' +
            'add ADMIN_EMAIL and ADMIN_PASSWORD to your environment and restart the server.\n'
        );
      }

      if (seedDemoAccount) {
        const demoEmail = process.env.DEMO_EMAIL || 'student@ketabino.ir';
        const demoPasswordEnv = process.env.DEMO_PASSWORD;
        const demoPassword = demoPasswordEnv || generateSecurePassword();
        this.data.users.push({
          id: studentId,
          email: demoEmail,
          passwordHash: hashPassword(demoPassword),
          fullName: 'کاربر آزمایشی',
          phone: '09351234567',
          avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
          role: 'user',
          status: 'active',
          membershipDate: '1403/07/15',
          lastLogin: now,
        });
        this.data.user_settings.push({
          userId: studentId,
          theme: 'light',
          emailNotifications: true,
          dueDateReminder: true,
          overdueAlert: true,
          reservationAlert: true,
          bookAvailableAlert: true,
          recommendationAlert: true,
        });
        if (!demoPasswordEnv) {
          console.warn(
            `\n[Security] Demo account created:\n  email:    ${demoEmail}\n  password: ${demoPassword}\n` +
              'Set DEMO_PASSWORD in your environment to control it explicitly.\n'
          );
        }
      }

      // Initial active loan for demo student (only when the demo account was seeded)
      const sampleBook = seedDemoAccount ? this.data.books.find((b) => b.id === 'book-31') : null; // Clean Code
      if (sampleBook) {
        const copy = this.data.book_copies.find((c) => c.bookId === sampleBook.id && c.status === 'BORROWED');
        if (copy) {
          const borrowDate = new Date();
          borrowDate.setDate(borrowDate.getDate() - 5);
          const dueDate = new Date(borrowDate);
          dueDate.setDate(dueDate.getDate() + 14);

          const loanId = 'loan-demo-001';
          this.data.loans = [
            {
              id: loanId,
              userId: studentId,
              userName: 'مبینا احدی',
              userEmail: 'student@ketabino.ir',
              bookId: sampleBook.id,
              bookTitle: sampleBook.title,
              bookCover: sampleBook.coverUrl,
              authorName: sampleBook.authorName,
              copyId: copy.id,
              copyCode: copy.copyCode,
              borrowDate: borrowDate.toISOString().split('T')[0],
              dueDate: dueDate.toISOString().split('T')[0],
              status: 'active',
              renewCount: 0,
              renewalCount: 0,
              lateDays: 0,
              fineAmount: 0,
              createdAt: borrowDate.toISOString(),
            },
          ];

          // Sample Favorite
          this.data.favorites = [
            { id: 'fav-demo-1', userId: studentId, bookId: 'book-31', createdAt: now },
            { id: 'fav-demo-2', userId: studentId, bookId: 'book-1', createdAt: now },
            { id: 'fav-demo-3', userId: studentId, bookId: 'book-7', createdAt: now },
          ];

          // Sample Notifications
          this.data.notifications = [
            {
              id: 'notif-1',
              userId: studentId,
              title: 'خوش‌آمد به کتابینو',
              message: 'حساب کاربری شما با موفقیت فعال شد. کتاب بعدی زندگی‌ات را پیدا کن!',
              type: 'system',
              isRead: false,
              createdAt: now,
            },
            {
              id: 'notif-2',
              userId: studentId,
              title: 'ثبت امانت کتاب',
              message: 'کتاب «کد تمیز (Clean Code)» به مدت ۱۴ روز به امانت شما ثبت گردید.',
              type: 'loan',
              isRead: false,
              link: '/user/loans',
              createdAt: now,
            },
          ];

          // Sample Reviews
          this.data.reviews = [
            {
              id: 'rev-1',
              userId: studentId,
              userName: 'مبینا احدی',
              bookId: 'book-31',
              rating: 5,
              comment: 'یکی از حیاتی‌ترین کتاب‌ها برای هر دانشجوی مهندسی کامپیوتر. دیدگاه من نسبت به کدنویسی تغییر کرد.',
              createdAt: now,
            },
            {
              id: 'rev-2',
              userId: adminId,
              userName: 'دکتر علیرضا محمدی',
              bookId: 'book-1',
              rating: 5,
              comment: 'نثر شکوهمند محمود دولت‌آبادی در کلیدر، گنجینه‌ای تمام‌عیار از زبان و فرهنگ غنی فارسی است.',
              createdAt: now,
            },
          ];
        }
      }

      modified = true;
    }

    // 6. Rotate away from any credentials that match the hardcoded defaults that
    // used to ship in this project's source code (see LEAKED_DEFAULT_HASHES above).
    // This runs on every boot but only ever changes a user once — after rotation
    // the stored hash no longer matches the leaked constant, so it is a no-op
    // on subsequent restarts.
    for (const user of this.data.users || []) {
      if (!LEAKED_DEFAULT_HASHES.has(String(user.passwordHash || ''))) continue;

      const isAdmin = user.role === 'admin';
      const envPassword = isAdmin ? process.env.ADMIN_PASSWORD : process.env.DEMO_PASSWORD;
      const newPassword = envPassword || generateSecurePassword();
      user.passwordHash = hashPassword(newPassword);

      if (!envPassword) {
        console.warn(
          `\n[Security] Rotated a leaked default password for account: ${user.email}\n` +
            `  new password: ${newPassword}\n` +
            'Save this now — it will not be shown again. Set ADMIN_PASSWORD (or DEMO_PASSWORD) ' +
            'in your environment to choose your own value instead.\n'
        );
      } else {
        console.warn(`[Security] Rotated a leaked default password for account: ${user.email} (from environment variable).`);
      }
      modified = true;
    }

    if (modified) {
      this.save();
    }
  }

  // Database Accessors
  public getDB(): DatabaseSchema {
    this.normalizeDataInPlace();
    return this.data;
  }

  // Periodic check & dynamic calculation of overdue fines
  public updateFinesAndLoans() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dailyFine = this.data.system_settings.dailyFineAmount || 5000;
    let changed = false;

    for (const loan of this.data.loans) {
      const status = normalizeLoanStatus(loan.status);
      loan.status = status;
      if (status === 'active' || status === 'overdue') {
        const dueDate = new Date(loan.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        if (today > dueDate) {
          const diffTime = Math.abs(today.getTime() - dueDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          loan.lateDays = diffDays;
          loan.fineAmount = diffDays * dailyFine;
          loan.status = 'overdue';
          changed = true;

          // Check if fine already exists
          let fine = this.data.fines.find((f) => f.loanId === loan.id);
          if (!fine) {
            fine = {
              id: generateId('fine'),
              userId: loan.userId,
              userName: loan.userName,
              userEmail: loan.userEmail,
              loanId: loan.id,
              bookId: loan.bookId,
              bookTitle: loan.bookTitle,
              amount: loan.fineAmount,
              reason: `دیرکرد ${loan.lateDays} روز در بازگشت کتاب ${loan.bookTitle}`,
              status: 'unpaid',
              createdAt: new Date().toISOString(),
            };
            this.data.fines.push(fine);
          } else if (fine.status === 'unpaid') {
            fine.amount = loan.fineAmount;
            fine.reason = `دیرکرد ${loan.lateDays} روز در بازگشت کتاب ${loan.bookTitle}`;
          }
        }
      }
    }
    if (changed) {
      // Fire-and-forget so the interval does not block request handlers
      void this.save();
    }
  }
}

export const dbInstance = new Database();
