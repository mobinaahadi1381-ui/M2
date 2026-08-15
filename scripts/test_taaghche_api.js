async function testTaaghche() {
  const query = encodeURIComponent("سمفونی مردگان");
  console.log("Searching Taaghche for سمفونی مردگان...");
  try {
    const res = await fetch(`https://get.taaghche.com/v2/everything?find=${query}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      }
    });
    console.log("Status:", res.status);
    const data = await res.json();
    console.log("Boxes count:", data.boxes?.length);
    for (const box of data.boxes || []) {
      if (box.bookData?.books?.length) {
        console.log(`Box type ${box.type}, title "${box.title}":`);
        for (const b of box.bookData.books.slice(0, 3)) {
          console.log({
            id: b.id,
            title: b.title,
            rating: b.rating,
            ratesCount: b.ratesCount,
            price: b.price,
            beforeDiscountPrice: b.beforeDiscountPrice,
            hasDiscount: b.hasDiscount,
            discount: b.discount,
            isAudio: b.isAudio,
            coverUri: b.coverUri,
            authors: b.authors,
            publisher: b.publisher,
          });
        }
      }
    }
  } catch (e) {
    console.error("Error:", e);
  }
}
testTaaghche();
