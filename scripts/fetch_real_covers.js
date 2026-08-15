import fs from 'fs';

const dbData = JSON.parse(fs.readFileSync('data/library_db.json', 'utf-8'));
const books = dbData.books;

// Custom search keywords for any books that might have specific titles in Iranian catalogs
const searchOverrides = {
  'book-1': 'کلیدر',
  'book-2': 'چشم هایش',
  'book-3': 'سمفونی مردگان',
  'book-4': 'بوف کور',
  'book-5': 'سووشون',
  'book-6': 'انسان در جستجوی معنی',
  'book-7': 'عادت های اتمی',
  'book-8': 'تله شادمانی',
  'book-9': 'هنر شفاف اندیشیدن',
  'book-10': 'روان درمانی اگزیستانسیال',
  'book-11': 'تسلی بخشی های فلسفه',
  'book-12': 'دنیای سوفی',
  'book-13': 'در باب حکمت زندگی',
  'book-14': 'چنین گفت زرتشت',
  'book-15': 'تاریخ فلسفه غرب',
  'book-16': 'دو قرن سکوت',
  'book-17': 'تاریخ بیهقی',
  'book-18': 'تاریخ مشروطه ایران',
  'book-19': 'تاریخ تمدن ویل دورانت',
  'book-20': 'ایران بین دو انقلاب',
  'book-21': 'تاریخچه زمان هاوکینگ',
  'book-22': 'جهان های موازی کاکو',
  'book-23': 'شش نظریه آسان',
  'book-24': 'ژن خودخواه داوکینز',
  'book-25': 'کیهان کارل ساگان',
  'book-26': 'دوباره فکر کن',
  'book-27': 'استارتاپ ناب',
  'book-28': 'از خوب به عالی جیم کالینز',
  'book-29': 'مدیریت استراتژیک فرد دیوید',
  'book-30': 'گاو بنفش ست گادین',
  'book-31': 'کد تمیز مارتین',
  'book-32': 'برنامه نویس عمل گرا',
  'book-33': 'طراحی داده های فشرده',
  'book-34': 'الگوهای طراحی شی گرا',
  'book-35': 'هنر برنامه نویسی رایانه دونالد کنوت',
  'book-36': 'هوش مصنوعی رهیافتی نوین راسل',
  'book-37': 'یادگیری عمیق',
  'book-38': 'علم داده برای کسب و کار',
  'book-39': 'یادگیری ماشین با پایتون',
  'book-40': 'پردازش زبان طبیعی',
  'book-41': 'شاهنامه فردوسی',
  'book-42': 'مثنوی معنوی مولانا',
  'book-43': 'دیوان حافظ',
  'book-44': 'گلستان سعدی',
  'book-45': 'منطق الطیر عطار',
  'book-46': 'شازده کوچولو',
  'book-47': 'هری پاتر و سنگ جادو',
  'book-48': 'قصه های مجید',
  'book-49': 'ماتیلدا رولد دال',
  'book-50': 'ماهی سیاه کوچولو',
  'book-51': 'داستان هنر ارنست گامبریچ',
  'book-52': 'درک فیلم لوئیس جانتی',
  'book-53': 'معماری ایران پیرنیا',
  'book-54': 'تاریخ سینما دیوید بوردول',
  'book-55': 'اتاق روشن رولان بارت',
  'book-56': 'اثر مرکب دارن هاردی',
  'book-57': 'هفت عادت مردمان موثر استیون کاوی',
  'book-58': 'قدرت حال اکهارت تله',
  'book-59': 'پنج زبان عشق گری چپمن',
  'book-60': 'جادوی فکر بزرگ شوارتز'
};

async function searchFidibo(query) {
  try {
    const q = encodeURIComponent(query);
    const res = await fetch(`https://api.fidibo.com/flex/search/result?query=${q}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json',
      }
    });
    if (res.status === 200) {
      const data = await res.json();
      const results = data.data?.result || [];
      for (const section of results) {
        for (const item of section.items || []) {
          const img = item.cover?.image || item.image;
          if (img && typeof img === 'string' && img.startsWith('http')) {
            const rawTitle = (item.title || '').replace(/<[^>]*>/g, '');
            return {
              url: img,
              title: rawTitle,
              platform: 'فیدیبو (Fidibo)',
              webUrl: item.share_url || `https://fidibo.com${item.action?.web_url || ''}`,
            };
          }
        }
      }
    }
  } catch (e) {}
  return null;
}

async function searchTaaghche(query) {
  try {
    const q = encodeURIComponent(query);
    const res = await fetch(`https://get.taaghche.com/v2/everything?find=${q}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json',
      }
    });
    if (res.status === 200) {
      const data = await res.json();
      for (const box of data.boxes || []) {
        if (box.bookData?.books?.length) {
          for (const b of box.bookData.books) {
            const img = b.coverUri || (b.id ? `https://img.taaghche.com/frontCover/${b.id}.jpg` : null);
            if (img && img.startsWith('http')) {
              return {
                url: img,
                title: b.title,
                platform: 'طاقچه (Taaghche)',
                webUrl: `https://taaghche.com/book/${b.id}`,
              };
            }
          }
        }
      }
    }
  } catch (e) {}
  return null;
}

async function fetchAllCovers() {
  const finalResults = [];
  console.log(`Starting real Iranian cover fetch for ${books.length} books...`);

  for (let i = 0; i < books.length; i++) {
    const b = books[i];
    const query = searchOverrides[b.id] || b.title;
    
    // 1. Try Fidibo with query
    let result = await searchFidibo(query);

    // 2. If not found, try Taaghche with query
    if (!result) {
      result = await searchTaaghche(query);
    }

    // 3. If not found, try book title alone
    if (!result && query !== b.title) {
      result = await searchFidibo(b.title);
      if (!result) result = await searchTaaghche(b.title);
    }

    // 4. Try title + author
    if (!result) {
      result = await searchFidibo(`${b.title} ${b.authorName}`);
      if (!result) result = await searchTaaghche(`${b.title} ${b.authorName}`);
    }

    if (result) {
      console.log(`[${i+1}/60] SUCCESS: ${b.title} -> ${result.title} (${result.platform})`);
      console.log(`         URL: ${result.url}`);
      finalResults.push({
        id: b.id,
        title: b.title,
        author: b.authorName,
        coverUrl: result.url,
        coverSource: result.webUrl || result.platform,
        platform: result.platform,
      });
    } else {
      console.log(`[${i+1}/60] MISSING: ${b.title}`);
      finalResults.push({
        id: b.id,
        title: b.title,
        author: b.authorName,
        coverUrl: null,
        coverSource: null,
        platform: null,
      });
    }

    await new Promise(r => setTimeout(r, 80));
  }

  fs.writeFileSync('scripts/real_iranian_covers.json', JSON.stringify(finalResults, null, 2));
  console.log('\nFinished! Saved to scripts/real_iranian_covers.json');
}

fetchAllCovers();
