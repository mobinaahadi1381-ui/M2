async function testDigikala() {
  const query = encodeURIComponent("کتاب کلیدر محمود دولت آبادی");
  const res = await fetch(`https://api.digikala.com/v1/search/?q=${query}`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "application/json"
    }
  });
  console.log("Digikala status:", res.status);
  const data = await res.json();
  const products = data.data?.products || [];
  console.log("Found products count:", products.length);
  for (const p of products.slice(0, 3)) {
    console.log("Product:", p.title_fa, "Image:", p.images?.main?.url?.[0]);
  }
}
testDigikala();
