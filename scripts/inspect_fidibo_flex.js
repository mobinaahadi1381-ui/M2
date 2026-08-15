async function inspectFidiboFlex() {
  const res = await fetch("https://fidibo.com/static/js/main.501b2202.js");
  const text = await res.text();
  const index = text.indexOf("flex/search/result");
  if (index !== -1) {
    console.log(text.slice(Math.max(0, index - 200), index + 200));
  }
}
inspectFidiboFlex();
