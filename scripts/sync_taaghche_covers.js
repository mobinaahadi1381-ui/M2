import fs from 'fs';
import path from 'path';
import { INITIAL_BOOKS } from '../server/seedData.js';

async function searchTaaghche(title, author) {
  const cleanTitle = title.replace(/\([^)]*\)/g, '').trim();
  const cleanAuthor = author ? author.replace(/\([^)]*\)/g, '').trim() : '';

  const queries = [
    `${cleanTitle} ${cleanAuthor}`.trim(),
    cleanTitle,
    title,
  ];

  for (const q of queries) {
    try {
      const res = await fetch(`https://get.taaghche.com/v3/search?term=${encodeURIComponent(q)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'X-Platform': 'mobile',
        }
      });
      if (!res.ok) continue;
      const data = await res.json();
      const items = data.tabItems?.items || [];
      if (items.length > 0) {
        // Look for best match (prefer non-audio front cover if title matches, or first item)
        let chosen = items[0];
        if (cleanAuthor) {
          const authorMatch = items.find(item => {
            const authorsStr = (item.authors || []).map(a => `${a.firstName || ''} ${a.lastName || ''}`).join(' ');
            return authorsStr.includes(cleanAuthor);
          });
          if (authorMatch) chosen = authorMatch;
        }

        // Return cover URL
        if (chosen.coverUri) {
          return {
            coverUrl: chosen.coverUri,
            taaghcheId: chosen.id,
            taaghcheTitle: chosen.title,
            publisher: chosen.publisher,
          };
        }
      }
    } catch (e) {
      console.error(`Error searching "${q}":`, e.message);
    }
  }
  return null;
}

async function updateAllBookCovers() {
  console.log(`Starting cover sync for ${INITIAL_BOOKS.length} books...`);
  const updatedBooks = [];
  const report = [];

  for (let i = 0; i < INITIAL_BOOKS.length; i++) {
    const book = INITIAL_BOOKS[i];
    console.log(`[${i + 1}/${INITIAL_BOOKS.length}] Finding cover for: "${book.title}" (${book.authorName})...`);
    const match = await searchTaaghche(book.title, book.authorName);

    if (match) {
      console.log(`  -> Found: ID ${match.taaghcheId} | "${match.taaghcheTitle}" | ${match.coverUrl}`);
      updatedBooks.push({
        ...book,
        coverUrl: match.coverUrl,
        coverSource: `https://taaghche.com/book/${match.taaghcheId}`,
        taaghcheId: match.taaghcheId,
      });
      report.push({ id: book.id, title: book.title, coverUrl: match.coverUrl, success: true });
    } else {
      console.log(`  -> Not matched on Taaghche, keeping fallback`);
      report.push({ id: book.id, title: book.title, coverUrl: book.coverUrl, success: false });
      updatedBooks.push(book);
    }

    // Small delay between requests to be polite
    await new Promise(r => setTimeout(r, 120));
  }

  // Save report
  fs.writeFileSync('./scripts/covers_report.json', JSON.stringify(report, null, 2));
  fs.writeFileSync('./scripts/matched_books.json', JSON.stringify(updatedBooks, null, 2));
  console.log(`\nFinished! Matched ${report.filter(r => r.success).length}/${INITIAL_BOOKS.length} books.`);
}

updateAllBookCovers();
