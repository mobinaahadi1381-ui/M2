async function testFidiboApi() {
  const query = encodeURIComponent("کلیدر");
  const urls = [
    `https://fidibo.com/flex/search/result?query=${query}`,
    `https://fidibo.com/flex/search/suggestion?query=${query}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json, text/plain, */*",
        }
      });
      console.log(url, "status:", res.status);
      if (res.status === 200) {
        const data = await res.json();
        console.log("Data keys:", Object.keys(data));
        console.log("Data preview:", JSON.stringify(data).slice(0, 500));
      }
    } catch(e) {
      console.log(url, "err:", e.message);
    }
  }
}
testFidiboApi();
