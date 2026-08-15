async function inspectFidibo() {
  const res = await fetch("https://fidibo.com", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
  });
  const html = await res.text();
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]*)"/gi)].map(m => m[1]);
  console.log("Fidibo scripts:", scripts);
}
inspectFidibo();
