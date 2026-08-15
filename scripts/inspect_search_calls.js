async function inspectSearchCalls() {
  const res = await fetch("https://taaghche.com/tmp/_next/static/chunks/pages/search-9b58d23122c44d5a.js");
  const text = await res.text();
  const index = text.indexOf("/v3/search");
  console.log("Index of /v3/search:", index);
  if (index !== -1) {
    console.log(text.slice(Math.max(0, index - 300), index + 500));
  }
}
inspectSearchCalls();
