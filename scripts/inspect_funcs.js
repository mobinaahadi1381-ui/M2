async function inspectFuncs() {
  const res = await fetch('https://www.iranketab.ir/js/funcs.min.js');
  const text = await res.text();
  const ajaxMatches = text.match(/url:\s*["']([^"']+)["']/gi);
  console.log("Ajax matches in funcs:", ajaxMatches);
  const fetches = text.match(/fetch\(["']([^"']+)["']/gi);
  console.log("Fetches in funcs:", fetches);
  const paths = text.match(/["'](\/[a-zA-Z0-9_\-]+(\/[a-zA-Z0-9_\-]+)+)["']/g);
  console.log("Paths in funcs:", [...new Set(paths)].slice(0, 30));
}
inspectFuncs();
