/**
 * Taaghche Integration Service for Ketabino
 * Connects to live Taaghche API to fetch book details, live pricing, discounts, ratings, and direct buy/read links.
 */

interface TaaghcheAuthorRaw {
  id?: number;
  firstName?: string;
  lastName?: string;
  type?: number;
  slug?: string;
}

interface TaaghcheTypeRaw {
  id: number;
  name: string;
  price: number;
  beforeOffPrice?: number;
}

export interface LiveTaaghcheBook {
  id: number;
  title: string;
  authors: { firstName: string; lastName: string; type: number; slug?: string }[];
  authorsText: string;
  publisher: string;
  price: number; // in Tomans
  beforeOffPrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  rating: number;
  ratesCount: number;
  coverUri: string;
  types: { id: number; name: string; price: number; beforeOffPrice: number }[];
  formatName: string;
  isAudio: boolean;
  publishDate?: string;
  numberOfPages?: number;
  description?: string;
  shareUrl: string;
  webUrl: string;
  subscriptionAvailable: boolean;
  comments?: Array<{
    user: string;
    rate: number;
    comment: string;
    creationDate: string;
  }>;
}

// In-memory cache to prevent repetitive requests and comply with rate limits
const searchCache = new Map<string, { data: LiveTaaghcheBook[]; timestamp: number }>();
const bookDetailsCache = new Map<number, { data: LiveTaaghcheBook; timestamp: number }>();
const matchCache = new Map<string, { data: LiveTaaghcheBook | null; timestamp: number }>();

const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes TTL

/**
 * Format author list into a readable Persian string
 */
function formatAuthors(authors?: TaaghcheAuthorRaw[]): string {
  if (!authors || !Array.isArray(authors) || authors.length === 0) return '';
  return authors
    .map((a) => `${a.firstName || ''} ${a.lastName || ''}`.trim())
    .filter(Boolean)
    .join('، ');
}

/**
 * Normalize raw Taaghche search item into LiveTaaghcheBook
 */
function normalizeTaaghcheItem(item: any): LiveTaaghcheBook {
  const id = Number(item.id);
  const authorsRaw: TaaghcheAuthorRaw[] = item.authors || [];
  const authors = authorsRaw.map((a) => ({
    firstName: a.firstName || '',
    lastName: a.lastName || '',
    type: a.type || 1,
    slug: a.slug || '',
  }));
  const authorsText = formatAuthors(authorsRaw);

  const price = Number(item.price || 0);
  const beforeOffPrice = Number(item.beforeOffPrice || item.beforeDiscountPrice || price);
  const hasDiscount = beforeOffPrice > price && price > 0;
  const discountPercent = hasDiscount
    ? Math.round(((beforeOffPrice - price) / beforeOffPrice) * 100)
    : 0;

  const rawRating = Number(item.rating || 0);
  const rating = isNaN(rawRating) ? 0 : Number(rawRating.toFixed(1));

  // Compute total review count if rates array exists
  let ratesCount = Number(item.ratesCount || 0);
  if (!ratesCount && Array.isArray(item.rates)) {
    ratesCount = item.rates.reduce((sum: number, r: any) => sum + (Number(r.count) || 0), 0);
  }

  const isAudio =
    Boolean(item.isAudio) ||
    item.coverUri?.includes('audioCover') ||
    item.types?.some((t: any) => t.name?.includes('صوتی') || t.id === 3);

  const formatName = isAudio ? 'کتاب صوتی' : 'کتاب الکترونیکی';

  const types = (item.types || []).map((t: any) => ({
    id: Number(t.id),
    name: t.name || '',
    price: Number(t.price || 0),
    beforeOffPrice: Number(t.beforeOffPrice || t.price || 0),
  }));

  const webUrl = `https://taaghche.com/book/${id}`;
  const shareUrl = item.shareUrl || webUrl;

  return {
    id,
    title: (item.title || '').trim(),
    authors,
    authorsText,
    publisher: (item.publisher || '').trim(),
    price,
    beforeOffPrice,
    hasDiscount,
    discountPercent,
    rating,
    ratesCount,
    coverUri: item.coverUri || (id ? `https://img.taaghche.com/frontCover/${id}.jpg` : ''),
    types,
    formatName,
    isAudio,
    publishDate: item.publishDate || '',
    numberOfPages: item.numberOfPages || 0,
    description: item.description || '',
    shareUrl,
    webUrl,
    subscriptionAvailable: Boolean(item.subscriptionAvailable || item.hasSubscription),
  };
}

/**
 * Search live books on Taaghche
 */
export async function searchTaaghcheLive(query: string): Promise<LiveTaaghcheBook[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const cacheKey = cleanQuery.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const q = encodeURIComponent(cleanQuery);
    const res = await fetch(`https://get.taaghche.com/v3/search?term=${q}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'X-Platform': 'mobile',
      },
    });

    if (!res.ok) {
      console.warn(`Taaghche search API returned status ${res.status}`);
      return [];
    }

    const data = await res.json();
    const items = data.tabItems?.items || [];
    const normalized = items.map(normalizeTaaghcheItem);

    searchCache.set(cacheKey, { data: normalized, timestamp: Date.now() });
    return normalized;
  } catch (err: any) {
    console.error('Error fetching live Taaghche search:', err.message);
    return [];
  }
}

/**
 * Get detailed live information for a specific Taaghche book ID
 */
export async function getTaaghcheBookDetails(bookId: number | string): Promise<LiveTaaghcheBook | null> {
  const numId = Number(bookId);
  if (!numId || isNaN(numId)) return null;

  const cached = bookDetailsCache.get(numId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const res = await fetch(`https://get.taaghche.com/v2/book/${numId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
      },
    });

    if (!res.ok) {
      console.warn(`Taaghche book details API returned status ${res.status} for ID ${numId}`);
      return null;
    }

    const data = await res.json();
    const b = data.book;
    if (!b) return null;

    const baseBook = normalizeTaaghcheItem(b);

    // Enrich with extra details
    baseBook.description = b.description || baseBook.description;
    baseBook.publishDate = b.publishDate || baseBook.publishDate;
    baseBook.numberOfPages = Number(b.numberOfPages || 0);
    baseBook.ratesCount = Number(b.ratesCount || data.commentsCount || baseBook.ratesCount);

    if (Array.isArray(data.comments)) {
      baseBook.comments = data.comments.slice(0, 8).map((c: any) => ({
        user: c.userProfile?.nickname || c.userProfile?.name || 'کاربر طاقچه',
        rate: Number(c.rate || 5),
        comment: (c.comment || '').trim(),
        creationDate: c.creationDate || '',
      }));
    }

    bookDetailsCache.set(numId, { data: baseBook, timestamp: Date.now() });
    return baseBook;
  } catch (err: any) {
    console.error(`Error fetching Taaghche book details for ${numId}:`, err.message);
    return null;
  }
}

/**
 * Match a library book to Taaghche catalog and return live information
 */
export async function matchBookWithTaaghche(title: string, authorName?: string): Promise<LiveTaaghcheBook | null> {
  if (!title) return null;

  const cacheKey = `${title.trim()}_${(authorName || '').trim()}`.toLowerCase();
  const cached = matchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // 1. Clean Persian title (remove English parenthetical texts)
  const cleanTitle = title.replace(/\([^)]*\)/g, '').trim();

  // Try queries in order of precision
  const searchQueries = [
    cleanTitle,
    authorName ? `${cleanTitle} ${authorName.replace(/\([^)]*\)/g, '').trim()}` : null,
    title,
  ].filter(Boolean) as string[];

  for (const q of searchQueries) {
    const results = await searchTaaghcheLive(q);
    if (results.length > 0) {
      // Find best candidate
      let best = results[0];

      // If author name is provided, prefer the item matching the author
      if (authorName) {
        const cleanAuthor = authorName.toLowerCase().trim();
        const authorMatch = results.find((r) =>
          r.authorsText.toLowerCase().includes(cleanAuthor) ||
          r.authors.some((a) => `${a.firstName} ${a.lastName}`.toLowerCase().includes(cleanAuthor))
        );
        if (authorMatch) {
          best = authorMatch;
        }
      }

      // Fetch richer details if possible
      const detailed = await getTaaghcheBookDetails(best.id);
      const finalResult = detailed || best;

      matchCache.set(cacheKey, { data: finalResult, timestamp: Date.now() });
      return finalResult;
    }
  }

  matchCache.set(cacheKey, { data: null, timestamp: Date.now() });
  return null;
}
