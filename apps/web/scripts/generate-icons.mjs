// Renders the PWA icons from one SVG design. Run: node scripts/generate-icons.mjs
// (uses the Playwright Chromium installed for the E2E tests).
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

/** Envelope on a dark square. `inset` keeps the glyph inside the maskable safe zone. */
function icon({ radius, inset }) {
  const s = 512;
  const w = s - inset * 2;
  const x = inset;
  const y = inset + w * 0.18;
  const h = w * 0.64;
  const stroke = Math.round(w * 0.075);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">
  <rect width="${s}" height="${s}" rx="${radius}" fill="#1f2937"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${stroke}" fill="none" stroke="#fff" stroke-width="${stroke}" stroke-linejoin="round"/>
  <path d="M${x + stroke / 2} ${y + stroke}L${s / 2} ${y + h * 0.58}L${x + w - stroke / 2} ${y + stroke}" fill="none" stroke="#fff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

const icons = [
  { file: 'pwa-192x192.png', size: 192, svg: icon({ radius: 96, inset: 112 }) },
  { file: 'pwa-512x512.png', size: 512, svg: icon({ radius: 96, inset: 112 }) },
  // Maskable: full bleed, glyph inside the central 80% safe zone.
  { file: 'maskable-icon-512x512.png', size: 512, svg: icon({ radius: 0, inset: 140 }) },
  // iOS rounds the corners itself.
  { file: 'apple-touch-icon-180x180.png', size: 180, svg: icon({ radius: 0, inset: 112 }) },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, svg } of icons) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  writeFileSync(out(file), await page.screenshot({ omitBackground: true }));
}
writeFileSync(out('favicon.svg'), icon({ radius: 96, inset: 112 }).replace(/\n\s*/g, ''));
await browser.close();
console.log('Icons written to public/');
