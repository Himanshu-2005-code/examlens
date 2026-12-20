import * as pdfjs from "pdfjs-dist";
import type { Progress } from "./ocr";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface TextItemLike {
  str: string;
  hasEOL?: boolean;
  transform?: number[];
}

/**
 * Extract text from a PDF in the browser, rebuilding line breaks from each
 * text item's vertical position so question numbering survives.
 */
export async function pdfToText(data: ArrayBuffer, onProgress?: Progress): Promise<string> {
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    let line = "";
    const lines: string[] = [];
    for (const raw of content.items as TextItemLike[]) {
      if (typeof raw.str !== "string") continue;
      const y = raw.transform ? raw.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) {
        lines.push(line);
        line = "";
      }
      line += raw.str;
      if (raw.hasEOL) {
        lines.push(line);
        line = "";
      }
      if (y !== null) lastY = y;
    }
    if (line) lines.push(line);
    pages.push(lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n"));
  }
  let text = pages.join("\n");
  // A scanned paper has no text layer: render each page and OCR it instead.
  if (text.replace(/\s/g, "").length < 40 * doc.numPages) {
    const { ocr } = await import("./ocr");
    const scanned: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      scanned.push(await ocr(canvas, (m) => onProgress?.(`page ${n}/${doc.numPages}: ${m}`)));
    }
    text = scanned.join("\n");
  }
  await doc.cleanup?.();
  return text;
}

/** Read a dropped file as text: text PDFs directly, scans and photos by OCR. */
export async function fileToText(file: File, onProgress?: Progress): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    return pdfToText(await file.arrayBuffer(), onProgress);
  }
  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif)$/.test(name)) {
    const { ocr } = await import("./ocr");
    return ocr(file, onProgress);
  }
  return file.text();
}
