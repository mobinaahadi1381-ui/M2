async function inspectScripts() {
  const res = await fetch("https://www.iranketab.ir", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });
  const html = await res.text();
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]*)"/gi)].map(m => m[1]);
  console.log("IranKetab scripts:", scripts);

  for (const s of scripts) {
    if (s.includes('bundle') || s.includes('site') || s.includes('app') || s.includes('main') || s.includes('search')) {
      const sUrl = s.startsWith('http') ? s : 'https://www.iranketab.ir' + s;
      const sRes = await fetch(sUrl);
      const sText = await sRes.text();
      const apiCalls = sText.match(/["'](\/(?:api|search|book|product)[^"']+)["']/gi);
      if (apiCalls) {
        console.log("Found endpoints in", s, ":", [...new Set(apiCalls)].slice(0, 20));
      }
    }
  }
}
inspectScripts();
