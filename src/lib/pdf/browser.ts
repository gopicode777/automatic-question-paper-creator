/**
 * Returns a launched Puppeteer browser instance, choosing the right
 * implementation for the environment:
 *
 * - Local dev / traditional server (Railway, Render, your own machine):
 *   uses the full `puppeteer` package, which bundles its own Chromium.
 *
 * - Vercel (or any serverless function environment): the bundled Chromium
 *   is far too large for a serverless deployment bundle and the wrong
 *   binary for Vercel's runtime anyway. Instead we use `puppeteer-core`
 *   (no bundled browser) + `@sparticuz/chromium` (a Chromium build made
 *   specifically to run inside AWS Lambda / Vercel functions).
 *
 * Detection: Vercel sets the `VERCEL` env var automatically at build and
 * runtime, so no manual configuration is needed to pick the right path.
 */

import type { Browser } from "puppeteer-core";

async function launchServerless(): Promise<Browser> {
  const chromium = (await import("@sparticuz/chromium")).default;
  const puppeteerCore = await import("puppeteer-core");

  return puppeteerCore.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath: await chromium.executablePath(),
    headless: true,
  });
}

async function launchLocal(): Promise<Browser> {
  const puppeteer = await import("puppeteer");
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  // puppeteer's Browser type is structurally compatible with puppeteer-core's
  // (puppeteer re-exports puppeteer-core under the hood); this cast just
  // reconciles the two packages' separately-declared nominal types.
  return browser as unknown as Browser;
}

export async function getBrowser(): Promise<Browser> {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  return isServerless ? launchServerless() : launchLocal();
}
