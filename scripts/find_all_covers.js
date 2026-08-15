import fs from 'fs';

const dbData = JSON.parse(fs.readFileSync('data/library_db.json', 'utf-8'));
const INITIAL_BOOKS = dbData.books || [];

async function fetchFidiboCover(title, author) {
  try {
    const q = encodeURIComponent(title);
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
        const items = section.items || [];
        for (const item of items) {
          // Prefer ebook/book, fallback to audiobook
          const img = item.image_raw || item.image || item.cover;
          if (img && img.startsWith('http')) {
            // Check if title or author matches reasonably
            const itemTitle = (item.title || item.name || '').replace(/<[^>]*>/g, '');
            const itemAuthor = item.authors?.[0]?.name || item.authors?.[0]?.full_name || '';
            return {
              url: img.includes('?') ? img.split('?')[0] : img,
              sourceTitle: itemTitle,
              sourceAuthor: itemAuthor,
              platform: 'Fidibo / فیدیبو',
            };
          }
        }
      }
    }
  } catch (e) {
    // ignore
  }
  return null;
}

async function fetchTaaghcheCover(title, author) {
  try {
    const q = encodeURIComponent(title);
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
            const img = b.coverUri || b.cover;
            if (img && img.startsWith('http')) {
              return {
                url: img,
                sourceTitle: b.title,
                sourceAuthor: b.authors?.[0]?.name || '',
                platform: 'Taaghche / طاقچه',
              };
            }
          }
        }
      }
    }
  } catch (e) {
    // ignore
  }
  return null;
}

async function matchAll() {
  console.log(`Starting cover search for all ${INITIAL_BOOKS.length} books...`);
  const matched = [];
  const missing = [];

  for (let i = 0; i < INITIAL_BOOKS.length; i++) {
    const b = INITIAL_BOOKS[i];
    console.log(`[${i + 1}/${INITIAL_BOOKS.length}] Searching: ${b.title} (${b.authorName})...`);

    // Clean title for search (e.g. remove parentheses or subtitles if needed)
    const cleanTitle = b.title.replace(/\([^)]*\)/g, '').trim();
    
    let cover = await fetchFidiboCover(cleanTitle, b.authorName);
    if (!cover) {
      cover = await fetchTaaghcheCover(cleanTitle, b.authorName);
    }
    if (!cover && cleanTitle !== b.title) {
      cover = await fetchFidiboCover(b.title, b.authorName);
    }

    if (cover) {
      console.log(`  ✓ Found (${cover.platform}): ${cover.url}`);
      matched.push({
        id: b.id,
        title: b.title,
        author: b.authorName,
        coverUrl: cover.url,
        coverSource: cover.platform,
        foundTitle: cover.sourceTitle,
      });
    } else {
      console.log(`  ✗ Not found directly for ${b.title}`);
      missing.push(b);
    }

    // Small delay to be polite
    await new Promise(r => setTimeout(r, 100));
  }

  console.log(`\nResults: ${matched.length} matched, ${missing.length} missing.`);
  if (missing.length > 0) {
    console.log('Missing titles:', missing.map(m => m.title));
  }

  fs.writeFileSync('scripts/matched_covers.json', JSON.stringify(matched, null, 2));
}

matchAll();
