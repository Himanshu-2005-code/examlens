import { createWorker, OEM, type Worker } from "tesseract.js";

export type Progress = (message: string) => void;

let workerPromise: Promise<Worker> | null = null;

/**
 * One shared Tesseract worker. The engine, worker script and English model
 * are served from this site (public/ocr), so OCR also runs on-device and
 * nothing goes to a third-party CDN.
 */
function getWorker(onProgress?: Progress): Promise<Worker> {
  if (!workerPromise) {
    const base = new URL("ocr/", new URL(import.meta.env.BASE_URL, location.href)).href;
    workerPromise = createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: `${base}worker.min.js`,
      corePath: base.replace(/\/$/, ""),
      langPath: base.replace(/\/$/, ""),
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") onProgress?.(`recognising text ${Math.round(m.progress * 100)}%`);
        else if (m.status.startsWith("loading")) onProgress?.("loading OCR model…");
      },
    }).catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

/** OCR an image, canvas or image file. */
export async function ocr(image: HTMLCanvasElement | Blob, onProgress?: Progress): Promise<string> {
  const worker = await getWorker(onProgress);
  const { data } = await worker.recognize(image);
  return data.text;
}
