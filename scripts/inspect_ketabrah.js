async function inspectKetabrah() {
  const res = await fetch("https://www.ketabrah.ir");
  const html = await res.text();
  console.log("Ketabrah length:", html.length);
  const images = html.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|png|webp|jpeg)/gi) || [];
  console.log("Ketabrah images:", images.slice(0, 10));
}
inspectKetabrah();
