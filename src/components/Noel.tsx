import { f, poly, type Pt } from '../art/kit';

// Formes de Noël encore dessinées (du 1er décembre au 1er janvier à 8 h, voir engine/season.ts) : le flocon de la neige qui
// tombe (components/Snowfall.tsx) et l'étoile du sapin de l'Avent (components/Avent.tsx). Les décors de fête (sapins,
// cadeaux, guirlande, glaçons, neige sur les boutons) ont été retirés : à Noël, seuls la neige et le fond restent.

/** Étoile à cinq branches de centre (x, y) et de rayon r. */
export function star(x: number, y: number, r: number): string {
  const pts: Pt[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const d = k % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  return poly(pts);
}

/** Flocon à six branches (tracé à l'épaisseur du trait), chaque branche avec deux petites barbes. */
export function flakePath(x: number, y: number, s: number): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    d += `M${f(x)} ${f(y)}L${f(x + cx * s)} ${f(y + cy * s)}`;
    const [bx, by] = [x + cx * s * 0.6, y + cy * s * 0.6];
    for (const side of [-1, 1]) {
      const b = a + side * 0.7;
      d += `M${f(bx)} ${f(by)}L${f(bx + Math.cos(b) * s * 0.3)} ${f(by + Math.sin(b) * s * 0.3)}`;
    }
  }
  return d;
}
