/**
 * Returns a launched Puppeteer browser instance, choosing the right
 * implementation for the environment:
 *
 * - Local dev / traditional server (Railway, Render, your own machine):
 *   uses the full `puppeteer` package, which bundles its own Chromium.
 *
 * - Vercel (or any serverless function environment): uses `puppeteer-core`
 *   + `@sparticuz/chromium` (a Chromium build made for AWS Lambda / Vercel).
 *
 * Detection: Vercel sets the `VERCEL` env var automatically.
 */

import type { Browser } from "puppeteer-core";

async function launchServerless(): Promise<Browser> {
  const chromium = (await import("@sparticuz/chromium")).default;
  const puppeteerCore = await import("puppeteer-core");

  return puppeteerCore.launch({
    args: chromium.args,
    defaultViewport: { width: 1920, height: 1080 },
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

async function launchLocal(): Promise<Browser> {
  const puppeteer = await import("puppeteer");
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  // puppeteer's Browser type is structurally compatible with puppeteer-core's;
  // this cast just reconciles the two packages' separately-declared types.
  return browser as unknown as Browser;
}

export async function getBrowser(): Promise<Browser> {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  return isServerless ? launchServerless() : launchLocal();
}
