async function testDelays() {
  const tests = [
    { id: 'book-41', title: 'شاهنامه فردوسی' },
    { id: 'book-43', title: 'دیوان حافظ شیرازی' },
    { id: 'book-44', title: 'گلستان سعدی' },
    { id: 'book-46', title: 'شازده کوچولو' },
    { id: 'book-47', title: 'هری پاتر و سنگ جادو' },
    { id: 'book-48', title: 'قصه های مجید' },
    { id: 'book-56', title: 'اثر مرکب دارن هاردی' },
    { id: 'book-57', title: 'هفت عادت مردمان موثر' },
    { id: 'book-58', title: 'قدرت حال اکهارت تله' },
    { id: 'book-60', title: 'جادوی فکر بزرگ' },
  ];

  for (const t of tests) {
    const q = encodeURIComponent(t.title);
    try {
      const res = await fetch(`https://api.fidibo.com/flex/search/result?query=${q}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Accept': 'application/json',
        }
      });
      console.log(`[${t.title}] Status: ${res.status}`);
      if (res.status === 200) {
        const data = await res.json();
        const sec = data.data?.result || [];
        for (const s of sec) {
          for (const item of s.items || []) {
            const img = item.cover?.image || item.image;
            if (img) {
              console.log(`  -> Matched: ${(item.title||'').replace(/<[^>]*>/g,'')} | Image: ${img}`);
              break;
            }
          }
        }
      }
    } catch(e) {
      console.log(`  Err: ${e.message}`);
    }
    await new Promise(r => setTimeout(r, 1200));
  }
}
testDelays();
