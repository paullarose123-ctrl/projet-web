// node multi.mjs sortie.png t1 t2 … : une planche d'images (270 × 480 chacune, 6 par ligne) aux instants donnés (secondes) ; PAGE=piece.html par défaut
import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { pathToFileURL } from 'url'; import path from 'path'; import { spawnSync } from 'child_process';
import { CHROME } from './chrome.mjs';
const [out, ...ts] = process.argv.slice(2);
const br = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 900000 });
const pg = await br.newPage(); pg.on('pageerror', e => console.error('PAGE ERROR', e.message));
await pg.goto(pathToFileURL(path.resolve(process.env.PAGE || 'piece.html')).href + '?render=1'); await pg.waitForFunction('window.READY===true', { timeout: 120000 });
const tmp = '/tmp/claude-0/s/011864196313/scratchpad/multi_tmp'; fs.mkdirSync(tmp, { recursive: true });
let i = 0; for (const t of ts) { const url = await pg.evaluate(f => { render(f); return document.querySelector('canvas').toDataURL('image/png'); }, Math.round(+t * 30)); fs.writeFileSync(`${tmp}/f${String(i++).padStart(3, '0')}.png`, Buffer.from(url.split(',')[1], 'base64')); }
await br.close();
spawnSync('python3', ['-c', `
from PIL import Image, ImageDraw
import glob
fs=sorted(glob.glob('${tmp}/f*.png'))
per=int(${process.env.PER || 6}); W,H=${process.env.TW || 270},${process.env.TH || 480}
rows=(len(fs)+per-1)//per
sh=Image.new('RGB',(W*per,H*rows),(30,30,30))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS); sh.paste(im,((i%per)*W,(i//per)*H))
sh.save('${out}')
for f in fs: import os; os.remove(f)
`]);
console.log(out);
