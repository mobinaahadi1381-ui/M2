async function testTermQuery() {
  const query = encodeURIComponent("سمفونی مردگان");
  const urls = [
    `https://get.taaghche.com/v3/search/filters?term=${query}`,
    `https://get.taaghche.com/v3/search?term=${query}`,
    `https://get.taaghche.com/v3/search?term=${query}&tab=0`,
    `https://get.taaghche.com/v3/search/filters?term=${query}&tab=0`,
    `https://get.taaghche.com/v3/search/filters?term=${query}&tab=book`,
  ];

  for (const u of urls) {
    try {
      const res = await fetch(u, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
          "X-Platform": "mobile",
        }
      });
      console.log(u, "Status:", res.status);
      if (res.status === 200) {
        const d = await res.json();
        console.log("Keys:", Object.keys(d));
        console.log("tabItems items length:", d.tabItems?.items?.length);
        if (d.tabItems?.items?.length) {
          console.log("First item:", JSON.stringify(d.tabItems.items[0], null, 2));
        }
      }
    } catch(e) {
      console.log(u, "Err:", e.message);
    }
  }
}
testTermQuery();
