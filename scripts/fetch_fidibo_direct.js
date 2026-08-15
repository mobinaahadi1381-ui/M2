import fs from 'fs';

const dbData = JSON.parse(fs.readFileSync('data/library_db.json', 'utf-8'));
const books = dbData.books;

async function getFidiboCover(searchTerm) {
  try {
    const q = encodeURIComponent(searchTerm);
    const res = await fetch(`https://api.fidibo.com/flex/search/result?query=${q}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json',
      }
    });
    if (res.status !== 200) return null;
    const data = await res.json();
    const sections = data.data?.result || [];
    for (const sec of sections) {
      for (const item of sec.items || []) {
        const img = item.cover?.image || item.image;
        if (img && typeof img === 'string' && img.startsWith('http')) {
          const rawTitle = (item.title || '').replace(/<[^>]*>/g, '').trim();
          return {
            coverUrl: img,
            matchedTitle: rawTitle,
            itemUrl: item.share_url || `https://fidibo.com${item.action?.web_url || ''}`,
          };
        }
      }
    }
  } catch (e) {}
  return null;
}

async function run() {
  console.log('Fetching covers for 60 books...');
  const results = {};
  
  for (let i = 0; i < books.length; i++) {
    const b = books[i];
    // Clean Persian title (remove english in parens)
    const titleOnly = b.title.replace(/\([^)]*\)/g, '').trim();
    
    let match = await getFidiboCover(titleOnly);
    if (!match) match = await getFidiboCover(`${titleOnly} ${b.authorName}`);
    if (!match) match = await getFidiboCover(b.title);

    if (match) {
      console.log(`[${i + 1}/60] OK: ${b.title} -> ${match.matchedTitle}`);
      results[b.id] = {
        bookId: b.id,
        title: b.title,
        author: b.authorName,
        coverUrl: match.coverUrl,
        source: 'فیدیبو (Fidibo)',
        sourceUrl: match.itemUrl,
      };
    } else {
      console.log(`[${i + 1}/60] NOT FOUND: ${b.title}`);
      results[b.id] = null;
    }
  }

  fs.writeFileSync('scripts/fidibo_covers.json', JSON.stringify(results, null, 2));
  console.log('Saved to scripts/fidibo_covers.json');
}

run();
