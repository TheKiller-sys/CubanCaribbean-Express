// Genera artefactos mínimos para probar la subida de imágenes.
import { writeFileSync } from "node:fs";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64",
);

writeFileSync("tmp-test.png", png);
writeFileSync("tmp-bad.txt", "no soy una imagen");
console.log(`png ${png.length} bytes`);
