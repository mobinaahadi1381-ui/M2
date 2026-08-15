async function inspectSearchChunk() {
  const res = await fetch("https://taaghche.com/tmp/_next/static/chunks/pages/search-9b58d23122c44d5a.js");
  const text = await res.text();
  console.log("Chunk length:", text.length);
  // look for url patterns or api patterns
  const urls = text.match(/["'](\/(?:v[1-3]|api)[^"']+)["']/g) || [];
  console.log("Relative API endpoints:", [...new Set(urls)].slice(0, 30));
  const queries = text.match(/["'][a-zA-Z0-9_\/]+\?tab=[^"']+["']/g) || [];
  console.log("Tab queries:", queries);
  const matches = text.match(/[a-zA-Z0-9_\$]+\.get\([^)]+\)/g) || [];
  console.log("Get calls:", matches.slice(0, 10));
}
inspectSearchChunk();
