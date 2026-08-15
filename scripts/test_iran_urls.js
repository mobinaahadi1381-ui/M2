async function test() {
  const url = "https://www.iranketab.ir/book/483-%D8%B3%D9%85%D9%81%D9%88%D9%86%DB%8C-%D9%85%D8%B1%D8%AF%DA%AF%D8%A7%D9%86";
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      }
    });
    console.log("Status:", res.status);
    const html = await res.text();
    console.log("HTML length:", html.length);
    const matches = html.match(/https?:\/\/[^\s"'\\]+\.(?:jpg|png|webp|jpeg)/gi) || [];
    console.log("Images found:", matches.slice(0, 10));
  } catch (e) {
    console.error("Error:", e);
  }
}
test();
