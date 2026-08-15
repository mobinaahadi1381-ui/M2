async function testBookDetails() {
  const res = await fetch("https://get.taaghche.com/v2/book/33045", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "application/json",
    }
  });
  console.log("Book details status:", res.status);
  const data = await res.json();
  const b = data.book;
  console.log("Book Details:", {
    id: b?.id,
    title: b?.title,
    publisher: b?.publisher,
    publishDate: b?.publishDate,
    numberOfPages: b?.numberOfPages,
    duration: b?.duration,
    price: b?.price,
    beforeOffPrice: b?.beforeOffPrice,
    physicalPrice: b?.physicalPrice,
    rating: b?.rating,
    ratesCount: b?.ratesCount,
    coverUri: b?.coverUri,
    descriptionLength: b?.description?.length,
    descriptionSnippet: b?.description?.slice(0, 150),
    sampleUrl: b?.sampleUrl || b?.samplePdfUrl || b?.sampleEpubUrl || b?.sampleAudioUrl,
    shareUrl: b?.shareUrl || `https://taaghche.com/book/${b?.id}`,
    hasPhysical: b?.hasPhysical,
    hasSubscription: b?.hasSubscription,
  });
  console.log("Comments count:", data.comments?.length);
  if (data.comments?.length) {
    console.log("First comment:", {
      user: data.comments[0].userProfile?.nickname || data.comments[0].userProfile?.name,
      rate: data.comments[0].rate,
      comment: data.comments[0].comment?.slice(0, 100),
      creationDate: data.comments[0].creationDate,
    });
  }
}
testBookDetails();
