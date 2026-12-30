import { copyFileSync as copy, mkdirSync } from "node:fs";
mkdirSync("public/ocr", { recursive: true });
copy(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "public/pdf.worker.min.mjs",
);
copy(
  "node_modules/tesseract.js/dist/worker.min.js",
  "public/ocr/worker.min.js",
);
copy(
  "node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js",
  "public/ocr/core.js",
);
for (const lang of ["eng", "hin", "tel"])
  copy(
    "node_modules/@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
    "public/ocr/" + lang + ".traineddata.gz",
  );
