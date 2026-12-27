// Headless Chromium for the screenshot, play and audio tools. The game itself does not need it, so it is not a dependency:
//   npm install --no-save playwright && npx playwright install chromium
// A Playwright that is installed elsewhere is found through PLAYWRIGHT_PATH=/path/to/playwright/index.mjs
import { pathToFileURL } from 'node:url';
const own = process.env.PLAYWRIGHT_PATH; let pw;
try { pw = await import(own ? pathToFileURL(own).href : 'playwright'); }
catch (e) { console.error('Playwright not found (' + (e.code || e.message) + ').\nInstall it: npm install --no-save playwright && npx playwright install chromium\nor set PLAYWRIGHT_PATH to its index.mjs'); process.exit(2); }
export const chromium = pw.chromium;
