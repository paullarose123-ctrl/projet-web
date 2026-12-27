// Photographie chaque booster (et chaque dos de carte) pour l'ouverture en 3D : src/assets/boosters/<nom>.webp.
// À relancer quand un sachet change ou qu'un booster s'ajoute.
// Prérequis : le serveur de développement lancé (npm run dev) et Playwright installé.
//   node scripts/boosters/textures.mjs [--url http://localhost:5173/promo/boosters.html]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const i = process.argv.indexOf('--url');
const url = i > 0 ? process.argv[i + 1] : 'http://localhost:5173/promo/boosters.html';
const out = 'src/assets/boosters';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
// en français : le nom du booster fait partie de son image
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2, locale: 'fr-FR' });
await page.goto(`${url}?lang=fr`);
await page.addStyleTag({ content: 'html, body, #root { background: transparent !important; }' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1200);
// toutes les photos d'abord, les fichiers ensuite : un fichier ajouté dans src recharge la page du serveur de développement
const shots = [];
for (const el of await page.$$('[data-shot]')) {
  const name = await el.getAttribute('data-shot');
  if (!(await el.isVisible())) {
    console.log(`${name} : invisible, ignoré`);
    continue;
  }
  shots.push({ name, png: await el.screenshot({ omitBackground: true, animations: 'disabled' }) });
}
await browser.close();
for (const { name, png } of shots) {
  await sharp(png).trim({ threshold: 0 }).webp({ quality: 86, alphaQuality: 90 }).toFile(`${out}/${name}.webp`);
  console.log(name);
}
