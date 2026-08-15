async function inspectSearchPage() {
  const res = await fetch("https://taaghche.com/search?value=" + encodeURIComponent("کلیدر"), {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
  });
  const html = await res.text();
  console.log("Search page length:", html.length);
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
  if (nextDataMatch) {
    try {
      const nextData = JSON.parse(nextDataMatch[1]);
      console.log("NEXT_DATA keys:", Object.keys(nextData));
      console.log("pageProps keys:", Object.keys(nextData.props?.pageProps || {}));
      console.log("pageProps sample:", JSON.stringify(nextData.props?.pageProps).slice(0, 1000));
    } catch(e) {
      console.log("Error parsing NEXT_DATA:", e);
    }
  }

  // Also check scripts on search page
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]*)"/gi)].map(m => m[1]);
  console.log("Search page scripts:", scripts);
  for (const s of scripts) {
    if (s.includes('search')) {
      const fullUrl = s.startsWith('http') ? s : 'https://taaghche.com' + s;
      const sRes = await fetch(fullUrl);
      const sText = await sRes.text();
      console.log("Found in search script:", fullUrl);
      const apiMatches = sText.match(/https?:\/\/[^\s"'`]+/gi) || [];
      console.log("APIs in search script:", [...new Set(apiMatches)].filter(a => a.includes('taaghche') || a.includes('api') || a.includes('get.')).slice(0, 20));
    }
  }
}
inspectSearchPage();
