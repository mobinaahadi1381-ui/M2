import fs from 'fs';

async function searchTaaghche(title) {
  try {
    const url = `https://taaghche.com/search?query=${encodeURIComponent(title)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'fa,en;q=0.9',
      }
    });
    const html = await res.text();
    
    // Look for __NEXT_DATA__
    const nextMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
    if (nextMatch) {
      const data = JSON.parse(nextMatch[1]);
      const pageProps = data.props?.pageProps;
      // Search in boxes or bookList
      if (pageProps?.books?.length) {
        return pageProps.books[0];
      }
      if (pageProps?.searchResult?.books?.length) {
        return pageProps.searchResult.books[0];
      }
      if (pageProps?.everything?.boxes) {
        for (const box of pageProps.everything.boxes) {
          if (box.bookData?.books?.length) {
            return box.bookData.books[0];
          }
        }
      }
    }

    // Fallback: regex search for img.taaghche.com/frontCover/ or images
    const imgMatches = html.match(/https:\/\/img\.taaghche\.com\/frontCover\/[0-9]+\.jpg/g);
    if (imgMatches && imgMatches.length > 0) {
      return { coverUri: imgMatches[0], title };
    }
  } catch (e) {
    console.error('Error searching Taaghche for ' + title, e.message);
  }
  return null;
}

async function searchKetabrah(title) {
  try {
    const url = `https://www.ketabrah.ir/search?q=${encodeURIComponent(title)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
    const html = await res.text();
    const imgMatches = html.match(/https?:\/\/[^\s"'<>]*(?:ketabrah\.ir|cdn\.ketabrah\.ir)[^\s"'<>]*(?:jpg|png|jpeg)/gi);
    if (imgMatches) {
      const cover = imgMatches.find(m => m.includes('cover') || m.includes('book') || m.includes('item'));
      if (cover) return { coverUri: cover, title };
    }
  } catch (e) {
    console.error('Error searching Ketabrah for ' + title, e.message);
  }
  return null;
}

async function searchIranketab(title) {
  try {
    const url = `https://www.iranketab.ir/search?q=${encodeURIComponent(title)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
    const html = await res.text();
    const imgMatches = html.match(/https?:\/\/[^\s"'<>]*(?:cdn\.iranketab\.ir|iranketab\.ir)[^\s"'<>]*\/book\/[^\s"'<>]*(?:jpg|png|jpeg|webp)/gi);
    if (imgMatches && imgMatches.length > 0) {
      return { coverUri: imgMatches[0], title };
    }
  } catch (e) {
    console.error('Error searching Iranketab for ' + title, e.message);
  }
  return null;
}

async function run() {
  console.log('Testing search for کلیدر...');
  const t1 = await searchTaaghche('کلیدر');
  console.log('Taaghche:', t1);
  const k1 = await searchKetabrah('کلیدر');
  console.log('Ketabrah:', k1);
  const i1 = await searchIranketab('کلیدر');
  console.log('Iranketab:', i1);
}

run();
