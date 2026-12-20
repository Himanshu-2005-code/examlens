// Copies the OCR engine and English model into public/ocr so the app can
// read scanned papers without loading anything from a third-party CDN.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const out = join(process.cwd(), "public", "ocr");
mkdirSync(out, { recursive: true });

const tesseractDist = join(dirname(require.resolve("tesseract.js/package.json")), "dist");
const core = dirname(require.resolve("tesseract.js-core/package.json"));
const lang = join(dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");

copyFileSync(join(tesseractDist, "worker.min.js"), join(out, "worker.min.js"));
for (const f of readdirSync(core)) {
  if (f.endsWith("-lstm.wasm.js")) copyFileSync(join(core, f), join(out, f));
}
if (!existsSync(join(lang, "eng.traineddata.gz"))) throw new Error("English OCR model not found");
copyFileSync(join(lang, "eng.traineddata.gz"), join(out, "eng.traineddata.gz"));
console.log("OCR assets copied to public/ocr");

