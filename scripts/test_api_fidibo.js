async function testApiFidibo() {
  const query = encodeURIComponent("کلیدر");
  const urls = [
    `https://api.fidibo.com/flex/search/result?query=${query}`,
    `https://api.fidibo.com/flex/search/suggestion?query=${query}`,
    `https://api.fidibo.com/v1/search?query=${query}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          "Accept": "application/json",
        }
      });
      console.log(url, "status:", res.status);
      if (res.status === 200) {
        const d = await res.json();
        console.log("Success! Keys:", Object.keys(d));
        console.log("Data snippet:", JSON.stringify(d).slice(0, 500));
      }
    } catch(e) {
      console.log(url, "err:", e.message);
    }
  }
}
testApiFidibo();
