import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

export type CodeReader = (picture: HTMLVideoElement) => Promise<string | null>;
type Detector = { detect: (picture: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = { new (options: { formats: "qr_code"[] }): Detector; getSupportedFormats: () => Promise<string[]> };

const readWith = (detector: Detector): CodeReader => async (picture) => (await detector.detect(picture))[0]?.rawValue ?? null;

// Android reads codes by itself. iPhones and most laptops can't, so they get a reader to download.
export async function loadCodeReader(): Promise<CodeReader> {
  const own = (window as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (own && (await own.getSupportedFormats().catch((): string[] => [])).includes("qr_code")) return readWith(new own({ formats: ["qr_code"] }));
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  await prepareZXingModule({ overrides: { locateFile: () => wasmUrl }, fireImmediately: true });
  return readWith(new BarcodeDetector({ formats: ["qr_code"] }));
}
