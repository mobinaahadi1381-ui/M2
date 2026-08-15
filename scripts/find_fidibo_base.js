async function findFidiboBaseUrl() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  const baseMatch = text.match(/baseURL:\s*["']([^"']+)["']/gi) || text.match(/https?:\/\/[a-zA-Z0-9_\-\.]*fidibo\.com[a-zA-Z0-9_\-\.\/]*/gi);
  console.log("Base/Fidibo URLs:", [...new Set(baseMatch)].slice(0, 20));
}
findFidiboBaseUrl();
