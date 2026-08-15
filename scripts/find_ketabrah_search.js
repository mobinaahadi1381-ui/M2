async function findKetabrahSearch() {
  const res = await fetch("https://www.ketabrah.ir");
  const html = await res.text();
  const searchMatch = html.match(/search[^"'>\s]*/gi);
  console.log("Search matches in Ketabrah:", [...new Set(searchMatch)].slice(0, 20));
}
findKetabrahSearch();
