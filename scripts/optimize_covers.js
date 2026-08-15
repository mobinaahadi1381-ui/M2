import fs from 'fs';
import { INITIAL_BOOKS } from '../server/seedData.js';

async function getBestFrontCover(title, author) {
  // Try clean queries
  const cleanTitle = title
    .replace(/\([^)]*\)/g, '')
    .replace(/،/g, '')
    .trim();
  const cleanAuthor = author ? author.replace(/\([^)]*\)/g, '').trim() : '';

  const searchQueries = [
    cleanTitle,
    `${cleanTitle} ${cleanAuthor}`.trim(),
    title,
  ];

  for (const query of searchQueries) {
    try {
      const url = `https://get.taaghche.com/v3/search?term=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'X-Platform': 'mobile',
        }
      });
      if (!res.ok) continue;
      const data = await res.json();
      const items = data.tabItems?.items || [];
      if (items.length === 0) continue;

      // Filter for items that have frontCover first (type !== 2 or coverUri contains frontCover)
      const frontCovers = items.filter(item => 
        item.coverUri && (item.coverUri.includes('frontCover') || !item.coverUri.includes('audioCover'))
      );

      // Prefer frontCover with title match
      if (frontCovers.length > 0) {
        // Look for best match
        const best = frontCovers.find(item => {
          const itemTitle = (item.title || '').replace(/\([^)]*\)/g, '').trim();
          return itemTitle.includes(cleanTitle) || cleanTitle.includes(itemTitle);
        }) || frontCovers[0];

        return {
          coverUrl: best.coverUri,
          taaghcheId: best.id,
          taaghcheTitle: best.title,
          coverType: 'frontCover',
        };
      }

      // If only audio covers exist, return best item
      if (items[0]?.coverUri) {
        return {
          coverUrl: items[0].coverUri,
          taaghcheId: items[0].id,
          taaghcheTitle: items[0].title,
          coverType: 'audioCover',
        };
      }
    } catch (e) {
      console.error(`Search error for ${query}:`, e.message);
    }
  }
  return null;
}

async function run() {
  console.log('Optimizing book covers with authentic Taaghche front covers...');
  const results = [];

  for (let i = 0; i < INITIAL_BOOKS.length; i++) {
    const book = INITIAL_BOOKS[i];
    const match = await getBestFrontCover(book.title, book.authorName);
    
    if (match) {
      console.log(`[${i + 1}/${INITIAL_BOOKS.length}] ${book.title} => (${match.coverType}) ${match.coverUrl}`);
      results.push({
        id: book.id,
        title: book.title,
        authorName: book.authorName,
        coverUrl: match.coverUrl,
        taaghcheId: match.taaghcheId,
        taaghcheTitle: match.taaghcheTitle,
      });
    } else {
      console.log(`[${i + 1}/${INITIAL_BOOKS.length}] ${book.title} => NO MATCH`);
      results.push({
        id: book.id,
        title: book.title,
        authorName: book.authorName,
        coverUrl: book.coverUrl,
      });
    }
    await new Promise(r => setTimeout(r, 100));
  }

  fs.writeFileSync('./scripts/optimal_taaghche_covers.json', JSON.stringify(results, null, 2));
  console.log('Saved to scripts/optimal_taaghche_covers.json');
}

run();
