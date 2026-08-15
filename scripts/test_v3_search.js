async function testV3Search() {
  const query = encodeURIComponent("کلیدر");
  const tests = [
    `https://get.taaghche.com/v3/search?query=${query}`,
    `https://get.taaghche.com/v3/search?value=${query}`,
    `https://get.taaghche.com/v3/search?q=${query}`,
    `https://get.taaghche.com/v3/search/suggest?value=${query}`,
    `https://get.taaghche.com/v3/search/suggest?query=${query}`,
    `https://get.taaghche.com/v3/search/filters?value=${query}`,
    `https://get.taaghche.com/v3/search/filters?query=${query}`,
    `https://get.taaghche.com/v3/search/all?value=${query}`,
    `https://get.taaghche.com/v3/search/books?value=${query}`,
    `https://get.taaghche.com/v2/everything?value=${query}`,
    `https://get.taaghche.com/v2/everything?filters={"list":[{"type":3,"value":187855}]}`,
  ];

  for (const t of tests) {
    try {
      const res = await fetch(t, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
          "X-Platform": "mobile",
        }
      });
      console.log(t, "Status:", res.status);
      if (res.status === 200) {
        const d = await res.json();
        console.log("-> 200 OK! Keys:", Object.keys(d));
        console.log("-> Preview:", JSON.stringify(d).slice(0, 300));
      }
    } catch(e) {
      console.log(t, "Err:", e.message);
    }
  }
}
testV3Search();
