async function inspectTaaghcheSearchEndpoint() {
  const res = await fetch("https://taaghche.com", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
  });
  const html = await res.text();
  console.log("Taaghche homepage length:", html.length);
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]*)"/gi)].map(m => m[1]);
  console.log("Scripts:", scripts);

  for (const s of scripts) {
    if (s.includes('main') || s.includes('app') || s.includes('bundle') || s.includes('index') || s.includes('search') || s.includes('pages')) {
      const fullUrl = s.startsWith('http') ? s : (s.startsWith('/') ? 'https://taaghche.com' + s : 'https://taaghche.com/' + s);
      console.log("Fetching script:", fullUrl);
      const sRes = await fetch(fullUrl);
      const text = await sRes.text();
      const searchMatches = text.match(/https?:\/\/[^\s"'`]+search[^\s"'`]*/gi) || text.match(/\/v[1-3]\/[^\s"'`]+/gi) || [];
      console.log("Search matches in", s, ":", [...new Set(searchMatches)].slice(0, 20));
    }
  }
}
inspectTaaghcheSearchEndpoint();
