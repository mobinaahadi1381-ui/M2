import { searchTaaghcheLive, getTaaghcheBookDetails, matchBookWithTaaghche } from '../server/taaghcheService.js';

async function test() {
  console.log("Testing searchTaaghcheLive...");
  const searchResults = await searchTaaghcheLive("سمفونی مردگان");
  console.log(`Found ${searchResults.length} books for سمفونی مردگان.`);
  if (searchResults.length > 0) {
    console.log("First item:", {
      id: searchResults[0].id,
      title: searchResults[0].title,
      authorsText: searchResults[0].authorsText,
      price: searchResults[0].price,
      beforeOffPrice: searchResults[0].beforeOffPrice,
      hasDiscount: searchResults[0].hasDiscount,
      discountPercent: searchResults[0].discountPercent,
      rating: searchResults[0].rating,
      ratesCount: searchResults[0].ratesCount,
      coverUri: searchResults[0].coverUri,
      webUrl: searchResults[0].webUrl,
      formatName: searchResults[0].formatName,
    });
  }

  console.log("\nTesting matchBookWithTaaghche...");
  const matched = await matchBookWithTaaghche("بوف کور", "صادق هدایت");
  console.log("Matched result for بوف کور:", {
    id: matched?.id,
    title: matched?.title,
    publisher: matched?.publisher,
    price: matched?.price,
    rating: matched?.rating,
    commentsCount: matched?.comments?.length,
    firstComment: matched?.comments?.[0]?.comment?.slice(0, 60),
    webUrl: matched?.webUrl,
  });
}
test();
