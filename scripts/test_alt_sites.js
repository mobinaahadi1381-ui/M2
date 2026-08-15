async function testAlternativeSites() {
  const titles = ["کلیدر", "شازده کوچولو", "هری پاتر", "اثر مرکب", "شاهنامه"];
  
  for (const t of titles) {
    console.log(`\n=== Testing "${t}" ===`);
    
    // 1. Ketabrah
    try {
      const kUrl = `https://www.ketabrah.ir/search?q=${encodeURIComponent(t)}`;
      const res = await fetch(kUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const html = await res.text();
      const imgs = html.match(/https?:\/\/[^\s"'<>]*cdn\.ketabrah\.ir[^\s"'<>]*(?:jpg|png|jpeg)/gi) || [];
      console.log('Ketabrah images:', [...new Set(imgs)].slice(0, 3));
    } catch(e) {
      console.log('Ketabrah err:', e.message);
    }

    // 2. 30book
    try {
      const bUrl = `https://www.30book.com/search?q=${encodeURIComponent(t)}`;
      const res = await fetch(bUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const html = await res.text();
      const imgs = html.match(/https?:\/\/[^\s"'<>]*30book[^\s"'<>]*(?:jpg|png|jpeg|webp)/gi) || [];
      console.log('30book images:', [...new Set(imgs)].slice(0, 3));
    } catch(e) {
      console.log('30book err:', e.message);
    }
  }
}
testAlternativeSites();
