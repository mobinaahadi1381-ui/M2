async function inspectFidiboCaller() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  const index = text.indexOf("searchResult+");
  if (index !== -1) {
    console.log(text.slice(Math.max(0, index - 300), index + 300));
  }
}
inspectFidiboCaller();
