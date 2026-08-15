async function inspectFidiboJs() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  console.log("Fidibo JS length:", text.length);
  const searchEndpoints = text.match(/https?:\/\/[^\s"']+\/search[^\s"']*/gi) || text.match(/\/api\/[^\s"']+/gi) || text.match(/\/v[12]\/[^\s"']+/gi);
  console.log("Endpoints in Fidibo JS:", [...new Set(searchEndpoints)].slice(0, 20));
  const cdnMatches = text.match(/https?:\/\/cdn[^\s"']+/gi) || [];
  console.log("CDN matches in Fidibo JS:", [...new Set(cdnMatches)].slice(0, 20));
}
inspectFidiboJs();
