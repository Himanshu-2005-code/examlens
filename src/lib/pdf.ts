import * as pdfjs from "pdfjs-dist";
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
export async function pdfToText(data: ArrayBuffer): Promise<string> {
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
  await doc.cleanup?.();
  return pages.join("\n");
}

/** Read a dropped file as text, whatever its type. */
export async function fileToText(file: File): Promise<string> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return pdfToText(await file.arrayBuffer());
  }
  return file.text();
}
