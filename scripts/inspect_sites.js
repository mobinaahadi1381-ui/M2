async function inspectHomepage() {
  const sites = [
    "https://www.iranketab.ir",
    "https://fidibo.com",
    "https://www.ketabrah.ir",
    "https://taaghche.com",
    "https://www.30book.com"
  ];
  for (const site of sites) {
    try {
      const res = await fetch(site, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });
      console.log(site, "status:", res.status);
      const text = await res.text();
      const forms = text.match(/<form[^>]*action="([^"]*)"[^>]*>/gi);
      console.log(site, "forms:", forms);
      const searchInputs = text.match(/<input[^>]*name="([^"]*)"[^>]*>/gi);
      console.log(site, "inputs:", searchInputs?.filter(i => i.toLowerCase().includes('search') || i.toLowerCase().includes('q') || i.toLowerCase().includes('find')));
    } catch(e) {
      console.log(site, "error:", e.message);
    }
  }
}
inspectHomepage();
