async function findFidiboSearch() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  const searchLines = text.match(/[^;{}]*search[^;{}]*/gi) || [];
  const apiLines = searchLines.filter(l => l.includes('api') || l.includes('v1') || l.includes('query') || l.includes('fetch') || l.includes('http') || l.includes('keyword'));
  console.log("Found search lines in Fidibo:", apiLines.slice(0, 20));
}
findFidiboSearch();
