async function testVariousBooks() {
  const titles = ["کلیدر", "بوف کور", "عادت های اتمی", "شازده کوچولو", "کد تمیز", "شاهنامه"];
  for (const t of titles) {
    const res = await fetch(`https://get.taaghche.com/v3/search?term=${encodeURIComponent(t)}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
        "X-Platform": "mobile",
      }
    });
    const data = await res.json();
    const items = data.tabItems?.items || [];
    console.log(`\nQuery: "${t}" -> ${items.length} items found:`);
    for (const item of items.slice(0, 3)) {
      const authors = item.authors?.map(a => `${a.firstName || ''} ${a.lastName || ''}`.trim()).join('، ');
      console.log(`  - [ID: ${item.id}] ${item.title} | ${authors} | ناشر: ${item.publisher} | قیمت: ${item.price?.toLocaleString('fa-IR')} تومان (قبل تخفیف: ${item.beforeOffPrice?.toLocaleString('fa-IR')}) | کاور: ${item.coverUri}`);
    }
  }
}
testVariousBooks();
