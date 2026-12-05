// Miniatures des photos (360 × 480) pour les petites cartes (album, grilles, mini-cartes) et les photos de profil.
// Une photo de carte (600 × 800) occupe près de 2 Mo de mémoire une fois affichée : une collection de 400 cartes en
// demandait près de 800 Mo, assez pour que le téléphone ferme l'onglet (le jeu revenait alors à l'accueil). La
// miniature en demande 2,8 fois moins, et c'est encore assez fin pour une petite carte sur un écran de téléphone.
//
// Lancé après la construction du site : node scripts/photos/miniatures.mjs dist (et dist/apercu).
// Les miniatures vont dans <dossier>/photos/mini/, sous le même nom que la photo.
import { mkdir, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const out = process.argv[2];
if (!out) {
  console.error('usage : node scripts/photos/miniatures.mjs <dossier du site construit>');
  process.exit(1);
}
const SRC = 'public/photos';
const DEST = join(out, 'photos', 'mini');
await mkdir(DEST, { recursive: true });

const files = (await readdir(SRC)).filter((file) => file.endsWith('.webp'));
let made = 0;
const queue = [...files];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const target = join(DEST, file);
      const done = await stat(target).catch(() => null);
      if (done && done.mtimeMs >= (await stat(join(SRC, file))).mtimeMs) continue;
      await sharp(join(SRC, file)).resize(360, 480, { fit: 'cover' }).webp({ quality: 80 }).toFile(target);
      made++;
    }
  }),
);
console.log(`${made} miniature${made > 1 ? 's' : ''} de photos dans ${DEST} (${files.length} photos)`);
