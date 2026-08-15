async function testSpecific() {
  const tests = [
    "گلستان سعدی",
    "منطق الطیر",
    "شازده کوچولو",
    "هری پاتر",
    "قصه های مجید",
    "ماتیلدا",
    "ماهی سیاه کوچولو",
    "تاریخ هنر گامبریچ",
    "شناخت سینما",
    "سبک شناسی معماری ایرانی",
    "اثر مرکب",
    "هفت عادت مردمان موثر",
    "قدرت حال",
    "دوازده ستون موفقیت",
    "جادوی فکر بزرگ"
  ];

  for (const t of tests) {
    const q = encodeURIComponent(t);
    const res = await fetch(`https://api.fidibo.com/flex/search/result?query=${q}`);
    const data = await res.json();
    console.log(`=== Query: "${t}" ===`);
    const sec = data.data?.result || [];
    let found = 0;
    for (const s of sec) {
      for (const item of s.items || []) {
        const img = item.cover?.image || item.image;
        if (img && found < 2) {
          console.log(`  - Title: ${item.title?.replace(/<[^>]*>/g, '')}, Img: ${img}`);
          found++;
        }
      }
    }
    if (found === 0) console.log('  No items found');
  }
}
testSpecific();
