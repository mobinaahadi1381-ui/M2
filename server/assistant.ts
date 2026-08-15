import { GoogleGenAI } from '@google/genai';
import { dbInstance } from './database.js';
import { normalizePersianText } from './textUtils.js';

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Fallback intelligent NLP Persian assistant engine
export function ruleBasedAssistantResponse(userPrompt: string, userId?: string) {
  const db = dbInstance.getDB();
  const normalized = normalizePersianText(userPrompt);
  const books = db.books;

  // Look up a curated list of book IDs against the LIVE catalog. Any id that
  // was deleted by an admin is silently dropped instead of being recommended
  // as if it still existed. If none of the curated picks remain (e.g. an
  // admin removed all of them), fall back to whatever currently matches the
  // genre, so the assistant always reflects the real, current catalog.
  const pickCurated = (ids: string[], fallbackPredicate: (b: any) => boolean) => {
    const picked = ids.map((id) => books.find((b) => b.id === id)).filter(Boolean) as any[];
    return picked.length > 0 ? picked : books.filter(fallbackPredicate);
  };

  // Build the reply text from the titles that are actually in `list`, rather
  // than a fixed sentence naming specific books by name (which could end up
  // naming a book that an admin just deleted, or omit one that was just
  // added).
  const describeList = (intro: string, list: any[], emptyText: string) => {
    if (list.length === 0) return emptyText;
    const titles = list.map((b) => `«${b.title}»`).join('، ');
    return `${intro} ${titles}`;
  };

  // Check user context if available
  let userLoans: any[] = [];
  let userFavorites: any[] = [];
  if (userId) {
    userLoans = db.loans.filter((l) => l.userId === userId && l.status === 'active');
    userFavorites = db.favorites.filter((f) => f.userId === userId);
  }

  // 1. Direct title or author match
  const matchedBooksByTitle = books.filter(
    (b) => normalized.includes(normalizePersianText(b.title)) || (b.isbn && normalized.includes(b.isbn))
  );

  const matchedBooksByAuthor = books.filter((b) =>
    normalized.includes(normalizePersianText(b.authorName))
  );

  // 2. Genre detection
  let matchedGenre = db.genres.find((g) =>
    normalized.includes(normalizePersianText(g.name)) || normalized.includes(normalizePersianText(g.slug))
  );

  // Synonyms and theme detection
  const isPsychology = /روانشناس|ذهن|اضطراب|عادت|ترس|شادی|آرامش|افسردگی|شخصیت|رفتار/i.test(normalized);
  const isSelfHelp = /موفقیت|هدف|اعتماد به نفس|انگیزه|توسعه فردی|مدیریت زمان|پول|ثروت/i.test(normalized);
  const isProgramming = /برنامه‌نویس|کد|کدنویسی|کامپیوتر|سیستم|معماری نرم‌افزار|پایتون|جاوا/i.test(normalized);
  const isAI = /هوش مصنوعی|یادگیری ماشین|علم داده|دیپ لرنینگ|یادگیری عمیق|داده|شبکه عصبی|چت|ربات/i.test(normalized);
  const isNovel = /رمان|داستان|عاشقانه|داستانی|قصه|ادبیات داستانی/i.test(normalized);
  const isPersianLit = /شعر|حافظ|سعدی|مولانا|شاهنامه|فردوسی|عطار|ادب فارسی/i.test(normalized);
  const isPhilosophy = /فلسف|شوپنهاور|نیچه|معنای زندگی|سقراط|راسل|هستی/i.test(normalized);
  const isHistory = /تاریخ|گذشته|ایران باستان|مشروطه|تمدن|انقلاب/i.test(normalized);
  const isScience = /علم|فیزیک|کیهان|نجوم|هاوکینگ|فضا|ستاره|زیست|ژن/i.test(normalized);
  const isBusiness = /کسب و کار|مدیریت|استارتاپ|کارآفرینی|بازاریابی|رهبری/i.test(normalized);
  const isChildren = /کودک|نوجوان|بچه|شازده کوچولو|هری پاتر|مجید/i.test(normalized);
  const isArt = /هنر|سینما|نقاشی|فیلم|معماری|گرافیک|ممیز/i.test(normalized);
  const isShortBook = /کوتاه|کم حجم|سریع|خلاصه|زود/i.test(normalized);
  const isBeginner = /شروع|مقدماتی|تازه‌کار|ساده|روان/i.test(normalized);

  let recommended: any[] = [];
  let replyText = '';
  let isGreeting = false;

  if (matchedBooksByTitle.length > 0) {
    const b = matchedBooksByTitle[0];
    recommended = [b];
    if (b.availableCopies > 0) {
      replyText = `کتاب «${b.title}» اثر ${b.authorName} در مجموعه کتابخانه موجود است و در حال حاضر ${b.availableCopies} نسخه آزاد دارد. شما می‌توانید هم‌اکنون این کتاب را به امانت بگیرید.`;
    } else {
      replyText = `کتاب «${b.title}» در مجموعه کتابخانه ثبت است اما تمام نسخه‌های آن در امانت هستند. شما می‌توانید آن را رزرو کنید تا به محض بازگشت برای شما نگه داشته شود.`;
    }
  } else if (matchedBooksByAuthor.length > 0) {
    const authorName = matchedBooksByAuthor[0].authorName;
    recommended = books.filter((b) => b.authorName === authorName);
    replyText = `از نویسنده گران‌قدر «${authorName}»، کتاب‌های زیر در مجموعه کتابخانه موجود است:`;
  } else if (isPsychology || matchedGenre?.slug === 'psychology') {
    recommended = books.filter((b) => b.genreSlug === 'psychology');
    if (isBeginner) {
      recommended = pickCurated(['book-7', 'book-9', 'book-6'], (b) => b.genreSlug === 'psychology');
      replyText = describeList(
        'برای شروع مطالعه در حوزه روان‌شناسی و شناخت ذهن، این کتاب‌های فوق‌العاده کاربردی و روان را به شما پیشنهاد می‌کنم:',
        recommended,
        'در حال حاضر کتاب مقدماتی خاصی در حوزه روان‌شناسی در کتابخانه ثبت نشده است.'
      );
    } else {
      replyText = 'در حوزه روان‌شناسی و رفتارشناسی، گزینه‌های برجسته زیر در مخزن کتابخانه آماده امانت هستند:';
    }
  } else if (isProgramming || matchedGenre?.slug === 'programming') {
    if (isBeginner) {
      recommended = pickCurated(['book-31', 'book-32'], (b) => b.genreSlug === 'programming');
      replyText = describeList(
        'برای ورود حرفه‌ای به دنیای مهندسی نرم‌افزار و برنامه‌نویسی، مطالعه این کتاب‌ها از بهترین انتخاب‌های ممکن در کتابخانه است:',
        recommended,
        'در حال حاضر کتاب مقدماتی خاصی در حوزه برنامه‌نویسی در کتابخانه ثبت نشده است.'
      );
    } else {
      recommended = books.filter((b) => b.genreSlug === 'programming');
      replyText = 'کتاب‌های تخصصی مهندسی کامپیوتر و معماری سیستم‌های نرم‌افزاری در کتابخانه کتابینو:';
    }
  } else if (isAI || matchedGenre?.slug === 'ai-data-science') {
    recommended = books.filter((b) => b.genreSlug === 'ai-data-science');
    replyText = 'در زمینه هوش مصنوعی، یادگیری ماشین و علوم داده، مراجع استاندارد و به‌روز زیر در کتابخانه موجود هستند:';
  } else if (isSelfHelp || matchedGenre?.slug === 'self-help') {
    recommended = books.filter((b) => b.genreSlug === 'self-help');
    replyText = 'برای توسعه فردی، افزایش بهره‌وری و خودشناسی، آثار پرطرفدار زیر در دسترس شماست:';
  } else if (isNovel || matchedGenre?.slug === 'novel') {
    if (isShortBook) {
      recommended = pickCurated(['book-4', 'book-2', 'book-5'], (b) => b.genreSlug === 'novel');
      replyText = describeList(
        'برای خواندن یک رمان شاهکار با حجم مناسب، این گزینه‌ها را از میان رمان‌های ماندگار کتابخانه پیشنهاد می‌کنم:',
        recommended,
        'در حال حاضر رمان کوتاه خاصی در کتابخانه ثبت نشده است.'
      );
    } else {
      recommended = books.filter((b) => b.genreSlug === 'novel');
      replyText = 'برترین رمان‌های ادبیات داستانی موجود در کتابخانه:';
    }
  } else if (isPersianLit || matchedGenre?.slug === 'persian-lit') {
    recommended = books.filter((b) => b.genreSlug === 'persian-lit');
    replyText = 'شاهکارهای شعر و متون کهن پارسی در گنجینه کتابخانه:';
  } else if (isPhilosophy || matchedGenre?.slug === 'philosophy') {
    recommended = books.filter((b) => b.genreSlug === 'philosophy');
    replyText = 'در حوزه فلسفه و حکمت زندگی، آثار ژرف‌اندیشان بزرگ تاریخ تفکر:';
  } else if (isHistory || matchedGenre?.slug === 'history') {
    recommended = books.filter((b) => b.genreSlug === 'history');
    replyText = 'کتاب‌های مستند و تحلیلی تاریخ ایران و جهان در مجموعه کتابخانه:';
  } else if (isScience || matchedGenre?.slug === 'science') {
    recommended = books.filter((b) => b.genreSlug === 'science');
    replyText = 'کتاب‌های علمی و کیهان‌شناسی به زبان ساده و عمیق:';
  } else if (isBusiness || matchedGenre?.slug === 'business') {
    recommended = books.filter((b) => b.genreSlug === 'business');
    replyText = 'در شاخه مدیریت، استارتاپ و کارآفرینی، منابع کاربردی زیر در دسترس هستند:';
  } else if (isChildren || matchedGenre?.slug === 'children-ya') {
    recommended = books.filter((b) => b.genreSlug === 'children-ya');
    replyText = 'داستان‌های جذاب و ماندگار حوزه کودک و نوجوان:';
  } else if (isArt || matchedGenre?.slug === 'art') {
    recommended = books.filter((b) => b.genreSlug === 'art');
    replyText = 'کتاب‌های مرجع تاریخ هنر، سینما و معماری ایرانی:';
  } else {
    // If the user asks for a general question or specific unlisted book
    isGreeting = /سلام|درود|خسته نباشید|صبح بخیر|عصر بخیر|سلام کتابیار/i.test(normalized);
    if (isGreeting) {
      replyText =
        'سلام! من کتابیار، دستیار هوشمند کتابخانه کتابینو هستم. آماده‌ام به شما در پیدا کردن کتاب بعدی، بررسی موجودی قفسه‌ها، موضوعات تخصصی و راهنمایی امانت کمک کنم. چه موضوع یا کتابی مد نظرتان است؟';
      recommended = books.slice(0, 3);
    } else {
      // Check if it looks like a specific query that has no direct match in the current catalog
      replyText = `اگر عنوان مشخصی مد نظرتان است، ممکن است این کتاب در مجموعه فعلی ${books.length} کتاب کتابخانه موجود نباشد؛ با این حال بر اساس کلمات کلیدی پیام شما، این کتاب‌های برگزیده و مرتبط در کتابخانه در دسترس شما هستند:`;
      // Pick high rated books
      recommended = [...books].sort((a, b) => b.rating - a.rating).slice(0, 4);
    }
  }

  // Safety net: if a genre/topic matched but every book that used to be in
  // that genre has since been deleted by an admin, don't leave the person
  // with an empty list and a sentence that implies books follow. Say so
  // plainly and fall back to top-rated books from across the live catalog.
  if (recommended.length === 0 && !isGreeting) {
    replyText += ' در حال حاضر کتابی با این مشخصات در مخزن کتابخانه ثبت نشده است؛ در عوض این پیشنهادها از سایر بخش‌های کتابخانه ممکن است برایتان مفید باشد:';
    recommended = [...books].sort((a, b) => b.rating - a.rating).slice(0, 4);
  }

  // Format suggested actions
  const suggestedActions = recommended.slice(0, 3).map((b) => ({
    type: (b.availableCopies > 0 ? 'borrow' : 'reserve') as 'borrow' | 'reserve',
    label: b.availableCopies > 0 ? `امانت «${b.title}»` : `رزرو «${b.title}»`,
    bookId: b.id,
  }));

  return {
    reply: replyText,
    recommendedBooks: recommended.slice(0, 4),
    suggestedActions,
  };
}

export async function handleAssistantChat(userPrompt: string, conversationHistory: any[] = [], userId?: string) {
  const db = dbInstance.getDB();
  const client = getGeminiClient();

  // If no Gemini API key, use rich rule-based assistant
  if (!client) {
    return ruleBasedAssistantResponse(userPrompt, userId);
  }

  try {
    // Build catalog context of exactly all 60 books in database
    const catalogSummary = db.books.map((b) => ({
      id: b.id,
      title: b.title,
      author: b.authorName,
      genre: b.genreName,
      genreSlug: b.genreSlug,
      pages: b.pages,
      availableCopies: b.availableCopies,
      totalCopies: b.totalCopies,
      summary: b.summary,
    }));

    const systemPrompt = `
تو «کتابیار»، دستیار هوشمند و مشاور مهربان، متین و دانای سامانه مدیریت کتابخانه «کتابینو» هستی.
شعار سامانه: «کتاب بعدی زندگی‌ات را پیدا کن».
قوانین بسیار مهم:
1. زبان پاسخ‌ها کاملاً فارسی، روان، محترمانه و دقیق باشد.
2. هیچ گونه Emoji در پاسخ‌هایت استفاده نکن (مطلقا هیچ ایموجی مثل 📚، ❤️، 🤖).
3. تو کاتالوگ دقیق کتاب‌های کتابخانه کتابینو را در اختیار داری. کتابخانه در حال حاضر دقیقاً شامل ${db.books.length} کتاب است (این عدد ممکن است با اضافه یا حذف کتاب توسط مدیر سامانه تغییر کند؛ همیشه به لیست زیر که در همین لحظه از پایگاه‌داده واقعی گرفته شده استناد کن، نه به هیچ عدد ثابتی).
4. قانون حیاتی عدم توهم: هرگز کتابی را که در همین لیست زیر وجود ندارد، به عنوان کتاب موجود در کتابخانه معرفی نکن! اگر کاربر کتابی خواست که در لیست نیست، به روشنی بگو: «این کتاب در مجموعه فعلی کتابخانه موجود نیست.» و سپس نزدیک‌ترین کتاب‌های موجود در همین کاتالوگ را پیشنهاد بده.
5. وضعیت موجودی (availableCopies) را بررسی کن: اگر availableCopies > 0 بود، امانت گرفتن را پیشنهاد بده. اگر 0 بود، رزرو کتاب را پیشنهاد کن.
6. اگر کاربر سوال عمومی یا احوالپرسی کرد، پاسخ کوتاه، حرفه‌ای و صمیمی بده و بپرس در چه موضوعی مایل به مطالعه است.

لیست کاتالوگ کتاب‌های واقعی کتابخانه:
${JSON.stringify(catalogSummary, null, 1)}

خروجی خود را حتماً در قالب یک شیء JSON معتبر با ساختار زیر بده:
{
  "reply": "متن پاسخ جامع و فارسی تو به کاربر بدون هیچ ایموجی",
  "recommendedBookIds": ["book-1", "book-2"] // شناسه‌های کتاب‌های پیشنهادی از کاتالوگ بالا (حداکثر ۴ کتاب)
}
`;

    const contents = [
      ...conversationHistory.slice(-4).map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      })),
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ];

    const response = await client.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: contents as any,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
      },
    });

    const textOutput = response.text || '';
    let parsed: { reply: string; recommendedBookIds?: string[] };
    try {
      parsed = JSON.parse(textOutput);
    } catch {
      parsed = { reply: textOutput, recommendedBookIds: [] };
    }

    const recommendedBooks = (parsed.recommendedBookIds || [])
      .map((id) => db.books.find((b) => b.id === id))
      .filter(Boolean) as any[];

    const suggestedActions = recommendedBooks.slice(0, 3).map((b) => ({
      type: (b.availableCopies > 0 ? 'borrow' : 'reserve') as 'borrow' | 'reserve',
      label: b.availableCopies > 0 ? `امانت «${b.title}»` : `رزرو «${b.title}»`,
      bookId: b.id,
    }));

    return {
      reply: parsed.reply || 'در خدمت شما هستم. چه کتاب یا موضوعی برای مطالعه مد نظرتان است؟',
      recommendedBooks,
      suggestedActions,
    };
  } catch (err) {
    console.error('Gemini Assistant API error, fallback to rule engine:', err);
    return ruleBasedAssistantResponse(userPrompt, userId);
  }
}
