async function testTaaghcheEndpoints() {
  const query = encodeURIComponent("سمفونی مردگان");
  const endpoints = [
    `https://get.taaghche.com/v2/everything?find=${query}`,
    `https://get.taaghche.com/v2/search?query=${query}`,
    `https://get.taaghche.com/v2/search?q=${query}`,
    `https://get.taaghche.com/v2/search/books?query=${query}`,
    `https://get.taaghche.com/v2/search/books?q=${query}`,
    `https://get.taaghche.com/v2/filter?find=${query}`,
    `https://get.taaghche.com/v2/filter?query=${query}`,
    `https://get.taaghche.com/v2/book/187855`,
    `https://get.taaghche.com/v2/book/13215`,
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json"
        }
      });
      console.log(ep, "Status:", res.status);
      if (res.status === 200) {
        const d = await res.json();
        console.log("Keys:", Object.keys(d));
        if (d.book) {
          console.log("Book found:", d.book.title, "Author:", d.book.authors, "Price:", d.book.price, "Cover:", d.book.coverUri);
        } else if (d.bookList?.books) {
          console.log("BookList books count:", d.bookList.books.length);
          console.log("First 2:", d.bookList.books.slice(0, 2).map(b => ({ id: b.id, title: b.title, price: b.price })));
        } else if (d.books) {
          console.log("Books count:", d.books.length);
          console.log("First 2:", d.books.slice(0, 2).map(b => ({ id: b.id, title: b.title, price: b.price })));
        } else if (d.boxes) {
          console.log("Boxes count:", d.boxes.length);
          for (const box of d.boxes) {
            console.log(" Box title:", box.title, "type:", box.type, "books:", box.bookData?.books?.length);
            if (box.bookData?.books?.length) {
              console.log("  first book:", box.bookData.books[0].title);
            }
          }
        }
      }
    } catch(e) {
      console.log(ep, "Err:", e.message);
    }
  }
}
testTaaghcheEndpoints();
