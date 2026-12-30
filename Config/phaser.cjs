// Offline-Teilausgabe: nur der Phaser-Taktgeber und seine direkten Abhängigkeiten.
const fs = require("node:fs");
const path = require("node:path");
const source = path.dirname(require.resolve("phaser/package.json"));
const dist = fs.readFileSync(path.join(source, "dist/phaser.esm.js"), "utf8");
const entry = dist.match(/TimeStep: __webpack_require__\((\d+)\)/)[1];
const ids = new Set([entry]);
let body = "";
for (const id of ids) {
  const begin = dist.indexOf("/***/ " + id + "\n");
  const end = dist.indexOf("/***/ },", begin);
  if (begin < 0 || end < 0) throw Error("Phaser-Modul fehlt: " + id);
  const code = dist.slice(begin, end) + "}";
  for (const [, dep] of code.matchAll(/__webpack_require__\((\d+)\)/g))
    ids.add(dep);
  body += code + ",\n";
}
const js = `const Phaser=(()=>{
  const modules={${body}}, cache={};
  function load(id){
    if(!cache[id]) {
      const m=cache[id]={exports:{}};
      modules[id](m,m.exports,load);
    }
    return cache[id].exports;
  }
  return {Core:{TimeStep:load(${entry})}};
})();`;
const license = fs.readFileSync(path.join(source, "LICENSE.md"), "utf8");
fs.writeFileSync(
  path.join(__dirname, "../Code/Frontend/phaser-core.js"),
  "/*! Phaser Core.TimeStep (Phaser Studio)\n" +
    license +
    "*/\n" +
    require("esbuild").transformSync(js, { minify: true }).code,
);
