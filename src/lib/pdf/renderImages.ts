import puppeteer from "puppeteer";

// A4 at 96 DPI = 794 x 1123 px. We render at 2x scale for a crisp, ~150-190 DPI
// equivalent PNG without the heavier cost of a full 300 DPI raster.
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const SCALE = 2;

/**
 * Renders the same HTML document used for the PDF into one PNG per printed page.
 *
 * Strategy: load the page once, measure total content height, then take
 * sequential viewport-height screenshots (each exactly one A4 page tall).
 * This keeps a single template/render pipeline for both PDF and image output
 * (Section 36-38 of the spec) instead of maintaining two renderers.
 */
export async function renderHtmlToPageImages(html: string): Promise<Buffer[]> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: A4_WIDTH_PX, height: A4_HEIGHT_PX, deviceScaleFactor: SCALE });
    await page.setContent(html, { waitUntil: "networkidle0" });

    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    const pageCount = Math.max(1, Math.ceil(totalHeight / A4_HEIGHT_PX));

    const images: Buffer[] = [];
    for (let i = 0; i < pageCount; i++) {
      const clip = {
        x: 0,
        y: i * A4_HEIGHT_PX,
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
      };
      const buf = await page.screenshot({ clip, type: "png" });
      images.push(Buffer.from(buf));
    }
    return images;
  } finally {
    await browser.close();
  }
}
