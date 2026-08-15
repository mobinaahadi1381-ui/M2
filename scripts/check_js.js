async function checkJs() {
  const urls = [
    'https://www.iranketab.ir/js/funcs.min.js',
    'https://www.iranketab.ir/js/common.min.js',
    'https://www.iranketab.ir/js/components.min.js',
  ];
  for (const u of urls) {
    const res = await fetch(u);
    const text = await res.text();
    const matches = text.match(/\/api\/[a-zA-Z0-9_\/]+/g) || text.match(/\/search[a-zA-Z0-9_\/]+/g);
    console.log(u, "API matches:", matches);
  }
}
checkJs();
