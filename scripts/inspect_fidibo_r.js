async function inspectFidiboR() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  const apiUrls = text.match(/https?:\/\/[^"'\s]*api[^"'\s]*/gi) || [];
  console.log("Fidibo API hosts:", [...new Set(apiUrls)].slice(0, 20));
  const flexMatches = text.match(/https?:\/\/[^"'\s]*flex[^"'\s]*/gi) || [];
  console.log("Flex hosts:", [...new Set(flexMatches)].slice(0, 20));
}
inspectFidiboR();
