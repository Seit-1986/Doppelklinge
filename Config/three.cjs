// Nur Kamera- und Vektormathematik für den Canvas-Softwarerenderer.
const fs = require("node:fs");
const path = require("node:path");
const source = path.dirname(require.resolve("three"));
const license = fs.readFileSync(path.join(source, "../LICENSE"), "utf8");
require("esbuild").buildSync({
  stdin: {
    contents:
      'export { Matrix4 } from "three/src/math/Matrix4.js"; export { Vector3 } from "three/src/math/Vector3.js";',
    resolveDir: __dirname,
  },
  globalName: "THREE",
  format: "iife",
  bundle: true,
  minify: true,
  target: "es2020",
  banner: { js: `/*! Three.js\n${license}*/` },
  outfile: path.join(__dirname, "../Code/Frontend/three-math.js"),
});
