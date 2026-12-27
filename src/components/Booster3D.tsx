import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';

// Ouverture du booster en vraie 3D (WebGL), sur le modèle des jeux de cartes sur téléphone :
// 1. un fin trait rose barre le haut du sachet ; on glisse le doigt dessus et une traînée lumineuse le suit,
//    l'écran s'assombrit et le coin de la bande commence à se décoller ;
// 2. au bout du trait, une barre de lumière blanche traverse tout l'écran, le fond s'éclaire ;
// 3. la bande du haut (avec le logo) part en l'air en tournoyant et en ondulant, puis retombe hors de l'écran ;
// 4. le sachet s'ouvre : sa bouche s'arrondit, bordée d'une lueur bleue ; la carte monte hors du sachet
//    pendant qu'il descend.
// Le sachet est l'image du vrai booster (PackArt photographié, voir boosterTextures.ts) plaquée sur un sachet bombé.
// Il est posé exactement à la place de `spot` (le même emplacement que le sachet d'avant), à sa taille.

const PW = 2;
const PH = (2 * 1102) / 768;
/** découpe juste au-dessus du logo, à 11,5 % du haut (sous la soudure crantée) */
const CUT = 1 - 0.115;
const SEAL = 0.055;
const BULGE = 0.25;
const NX = 40;
/** la bande, finement découpée dans sa longueur pour s'enrouler et se vriller en douceur */
const NX_STRIP = 72;
const NY_BODY = 46;
const NY_STRIP = 14;
const CW = PW * 0.78;
const CH = CW * 1.4;
const CUT_Y = CUT * PH - PH / 2;
const STRIP_CY = ((CUT + 1) / 2) * PH - PH / 2;


const PINK = '255, 70, 200';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t: number) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

// bombé du sachet : nul sur les soudures et les bords, plein au milieu (un vrai sachet de chips)
const sx = (u: number) => Math.pow(Math.sin(Math.PI * u), 0.5);
const sy = (v: number) => smooth(SEAL * 0.6, SEAL + 0.18, v) * smooth(SEAL * 0.6, SEAL + 0.18, 1 - v);
const bulge = (u: number, v: number) => 0.01 + BULGE * sx(u) * sy(v);
/** le trait lumineux, posé sur le plastique bombé */
const LINE_Z = bulge(0.5, CUT) + 0.03;

/** Grille d'une face (avant ou arrière) entre deux hauteurs du sachet. */
function grid(nx: number, ny: number, v0: number, v1: number, back: boolean) {
  const n = (nx + 1) * (ny + 1);
  const uv = new Float32Array(n * 2);
  const base = new Float32Array(n * 2);
  let k = 0;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++, k++) {
      const u = i / nx;
      const v = v0 + (v1 - v0) * (j / ny);
      base[k * 2] = u;
      base[k * 2 + 1] = v;
      uv[k * 2] = back ? 1 - u : u;
      uv[k * 2 + 1] = v;
    }
  const index: number[] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      // faces tournées vers l'extérieur du sachet : l'intérieur prend sa couleur sombre (voir packMaterial)
      if (back) index.push(a, c, b, b, c, d);
      else index.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.userData.base = base;
  return g;
}

/** Plastique du sachet : l'image à l'extérieur, une teinte sombre à l'intérieur. */
function packMaterial(map: THREE.Texture, inside: THREE.Color) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.insideColor = { value: inside };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 insideColor;\nvoid main() {')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = insideColor;');
  };
  return m;
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dos du sachet : la même découpe crantée que la face, à la couleur sombre du paysage, avec le logo. */
function backTexture(front: THREE.Texture, near: string) {
  const img = front.image as HTMLImageElement;
  return canvasTexture(img.width, img.height, (g, w, h) => {
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, near);
    grad.addColorStop(1, '#000');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255, 248, 236, 0.85)';
    g.textAlign = 'center';
    g.font = `${Math.round(w * 0.13)}px "Lilita One", sans-serif`;
    g.fillText('animalcards', w / 2, h * 0.5);
  });
}

function loadTexture(url: string) {
  return new Promise<THREE.Texture>((resolve, reject) =>
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        resolve(t);
      },
      undefined,
      reject,
    ),
  );
}

const additive = (map: THREE.Texture, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, ...extra });

export interface Booster3DProps {
  packUrl: string;
  backUrl: string;
  /** couleur sombre du paysage : dos et intérieur du sachet */
  near: string;
  /** emplacement du sachet à l'écran */
  spot: RefObject<HTMLElement | null>;
  /** WebGL ou les images indisponibles : on garde l'ouverture d'avant */
  onFail: () => void;
  onReady?: () => void;
  /** le doigt avance sur le trait (pour le petit bruit de déchirure) */
  onRip?: () => void;
  /** la bande vient de partir */
  onTear: () => void;
  /** la carte est sortie, le sachet a quitté l'écran */
  onDone: () => void;
}

export function Booster3D({ packUrl, backUrl, near, spot, onFail, onReady, onRip, onTear, onDone }: Booster3DProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onFail, onReady, onRip, onTear, onDone });
  callbacks.current = { onFail, onReady, onRip, onTear, onDone };

  useEffect(() => {
    const host = wrap.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      // un écran très fin (Retina) n'a pas besoin de lissage des bords : c'est le réglage le plus coûteux
      renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 1.5, alpha: true, powerPreference: 'high-performance' });
    } catch {
      callbacks.current.onFail();
      return;
    }
    // finesse de l'image : au plus 2 pixels par point, et moins si le téléphone peine (voir la boucle)
    let ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    host.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.className = 'booster3d__canvas';
    // le téléphone reprend sa mémoire graphique (appli en arrière-plan, appareil à bout) : on garde l'ouverture d'avant
    const onLost = (event: Event) => {
      event.preventDefault();
      callbacks.current.onFail();
    };
    canvas.addEventListener('webglcontextlost', onLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-1.5, 2.5, 5);
    scene.add(key);

    // tout le sachet ; packGroup : le corps et la bande ; strip : la bande qui s'envole
    const root = new THREE.Group();
    scene.add(root);
    const packGroup = new THREE.Group();
    root.add(packGroup);
    const strip = new THREE.Group();
    packGroup.add(strip);
    strip.position.y = STRIP_CY;

    const bodyFront = new THREE.Mesh(grid(NX, NY_BODY, 0, CUT, false));
    const bodyBack = new THREE.Mesh(grid(NX, NY_BODY, 0, CUT, true));
    const stripFront = new THREE.Mesh(grid(NX_STRIP, NY_STRIP, CUT, 1, false));
    const stripBack = new THREE.Mesh(grid(NX_STRIP, NY_STRIP, CUT, 1, true));
    packGroup.add(bodyFront, bodyBack);
    strip.add(stripFront, stripBack);

    // la carte, serrée dans le sachet
    const cardMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), cardMat);
    packGroup.add(card);

    // ─── lumières ───
    const lineTex = canvasTexture(8, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, `rgba(${PINK}, 0)`);
      gr.addColorStop(0.3, `rgba(${PINK}, 0.45)`);
      gr.addColorStop(0.44, 'rgba(255, 190, 240, 0.95)');
      gr.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
      gr.addColorStop(0.56, 'rgba(255, 190, 240, 0.95)');
      gr.addColorStop(0.7, `rgba(${PINK}, 0.45)`);
      gr.addColorStop(1, `rgba(${PINK}, 0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    // la barre de lumière qui traverse l'écran, frangée de couleurs
    const bandTex = canvasTexture(8, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(120, 200, 255, 0)');
      gr.addColorStop(0.25, 'rgba(90, 220, 255, 0.5)');
      gr.addColorStop(0.36, 'rgba(255, 250, 200, 0.9)');
      gr.addColorStop(0.42, 'rgba(255, 255, 255, 1)');
      gr.addColorStop(0.58, 'rgba(255, 255, 255, 1)');
      gr.addColorStop(0.64, 'rgba(255, 210, 120, 0.9)');
      gr.addColorStop(0.75, 'rgba(255, 90, 200, 0.5)');
      gr.addColorStop(1, 'rgba(255, 90, 200, 0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    const dotTex = canvasTexture(128, 128, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gr.addColorStop(0.25, 'rgba(255, 220, 245, 0.9)');
      gr.addColorStop(0.55, `rgba(${PINK}, 0.3)`);
      gr.addColorStop(1, `rgba(${PINK}, 0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    });
    const rimTex = canvasTexture(8, 64, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(110, 210, 255, 0)');
      gr.addColorStop(0.4, 'rgba(150, 230, 255, 0.85)');
      gr.addColorStop(0.5, 'rgba(240, 252, 255, 1)');
      gr.addColorStop(0.6, 'rgba(150, 230, 255, 0.85)');
      gr.addColorStop(1, 'rgba(110, 210, 255, 0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });

    const front = (m: THREE.Mesh, order: number) => {
      m.renderOrder = order;
      return m;
    };
    // le fin trait rose qui marque où déchirer
    const guide = front(new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.97, 0.05), additive(lineTex, { depthTest: false })), 9);
    guide.position.set(0, CUT_Y, LINE_Z);
    packGroup.add(guide);
    // la traînée qui suit le doigt
    const trail = front(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.2), additive(lineTex, { depthTest: false })), 10);
    trail.position.set(0, CUT_Y, LINE_Z + 0.01);
    packGroup.add(trail);
    const head = front(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), additive(dotTex, { depthTest: false })), 11);
    packGroup.add(head);
    const band = front(new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), additive(bandTex, { depthTest: false })), 12);
    scene.add(band);

    // bord lumineux de la bouche ouverte : un ruban le long de la lèvre avant et un le long de la lèvre arrière
    const rimGeo = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NX + 1) * 2 * 3), 3));
      const uv = new Float32Array((NX + 1) * 2 * 2);
      const index: number[] = [];
      for (let i = 0; i <= NX; i++) {
        uv.set([i / NX, 0, i / NX, 1], i * 4);
        if (i < NX) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(index);
      return g;
    };
    const rimFront = front(new THREE.Mesh(rimGeo(), additive(rimTex, { side: THREE.DoubleSide })), 6);
    const rimBack = front(new THREE.Mesh(rimGeo(), additive(rimTex, { side: THREE.DoubleSide })), 5);
    packGroup.add(rimFront, rimBack);

    // ─── forme du sachet à chaque image ───
    /** open : ouverture de la bouche (0 à 1) */
    const shapeBody = (mesh: THREE.Mesh, side: 1 | -1, open: number) => {
      const g = mesh.geometry;
      const b = g.userData.base as Float32Array;
      const p = g.attributes.position.array as Float32Array;
      for (let k = 0; k < b.length / 2; k++) {
        const u = b[k * 2];
        const v = b[k * 2 + 1];
        const lip = open * smooth(CUT - 0.3, CUT, v);
        const round = Math.sin(Math.PI * u);
        p[k * 3] = (u - 0.5) * PW * (1 - 0.035 * lip);
        // la lèvre avant se creuse au milieu, celle de l'arrière se relève : la bouche s'arrondit
        p[k * 3 + 1] = v * PH - PH / 2 + lip * round * (side > 0 ? -0.07 : 0.05);
        p[k * 3 + 2] = side * (bulge(u, v) + lip * round * 0.26);
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    };
    /** Le ruban lumineux suit la dernière rangée de la lèvre. */
    const shapeRim = (rim: THREE.Mesh, body: THREE.Mesh, width: number) => {
      const src = body.geometry.attributes.position.array as Float32Array;
      const p = rim.geometry.attributes.position.array as Float32Array;
      const top = NY_BODY * (NX + 1);
      for (let i = 0; i <= NX; i++) {
        const k = (top + i) * 3;
        p.set([src[k], src[k + 1] - width, src[k + 2], src[k], src[k + 1] + width, src[k + 2]], i * 6);
      }
      rim.geometry.attributes.position.needsUpdate = true;
      rim.geometry.computeBoundingSphere();
    };
    /**
     * La bande, décollée au doigt comme un vrai sachet. `front` : jusqu'où elle est arrachée, depuis le bord où le
     * geste commence. La partie arrachée est un ruban souple qui part du front de déchirure :
     * - phi : de combien elle se relève au départ (le coin suit le doigt quand il monte) ;
     * - curl : sa courbure, elle s'enroule de plus en plus loin du front ;
     * - twist : sa vrille autour de sa longueur (on voit tour à tour l'endroit et l'envers) ;
     * - back : elle se cambre vers l'arrière ; wave / phase : l'ondulation qui court le long du ruban.
     */
    const pose = { phi: 0, curl: 0, twist: 0, back: 0, wave: 0, phase: 0 };
    const shapeStrip = (mesh: THREE.Mesh, side: 1 | -1, ripFront: number, q: typeof pose) => {
      const g = mesh.geometry;
      const b = g.userData.base as Float32Array;
      const p = g.attributes.position.array as Float32Array;
      const cutLocal = CUT_Y - STRIP_CY;
      const k = Math.max(1e-3, q.curl);
      const s0Phi = Math.sin(q.phi);
      const c0Phi = Math.cos(q.phi);
      for (let i = 0; i < b.length / 2; i++) {
        const u = b[i * 2];
        const v = b[i * 2 + 1];
        const s0 = (dir > 0 ? u : 1 - u) * PW;
        const h = (v - CUT) / (1 - CUT);
        let y = v * PH - PH / 2 - STRIP_CY;
        let along = s0;
        let z = side * bulge(u, v);
        const d = ripFront - s0;
        if (d > 0) {
          // ligne du bord déchiré : un arc de cercle qui part du front en remontant (cap phi + curl × d)
          const th = q.phi + k * d;
          const st = Math.sin(th);
          const ct = Math.cos(th);
          const cx = -(st - s0Phi) / k;
          const cy = -(ct - c0Phi) / k;
          // la hauteur de la bande, perpendiculaire à cette ligne, vrillée vers nous ou vers l'arrière
          const ry = y - cutLocal;
          const tw = q.twist * d + 0.25 * q.wave * Math.sin(d * 3.2 - q.phase * 0.7);
          const cw = Math.cos(tw);
          const sw = Math.sin(tw);
          along = ripFront + cx + ry * cw * st;
          y = cutLocal + cy + ry * cw * ct;
          // plastique fin une fois arraché, cambré vers l'arrière, qui ondule
          const thin = 0.4 + 0.6 * (1 - smooth(0, 0.35, d));
          z = side * bulge(u, v) * thin + ry * sw - q.back * d * d;
          z += q.wave * 0.13 * Math.sin(d * 4.2 - q.phase) * (0.55 + 0.45 * h);
        }
        p[i * 3] = dir > 0 ? along - PW / 2 : PW / 2 - along;
        p[i * 3 + 1] = y;
        p[i * 3 + 2] = z;
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    };
    const restPose = { phi: 0, curl: 0, twist: 0, back: 0, wave: 0, phase: 0 };
    // ressorts : la bande suit le doigt avec un peu d'élan, et oscille un peu quand il s'arrête
    const spring = { phi: 0, vphi: 0, curl: 0, vcurl: 0, twist: 0, vtwist: 0 };
    const stepSpring = (dt: number, phi: number, curl: number, twist: number) => {
      const K = 140;
      const D = 11;
      spring.vphi += (K * (phi - spring.phi) - D * spring.vphi) * dt;
      spring.phi += spring.vphi * dt;
      spring.vcurl += (K * (curl - spring.curl) - D * spring.vcurl) * dt;
      spring.curl += spring.vcurl * dt;
      spring.vtwist += (K * (twist - spring.twist) - D * spring.vtwist) * dt;
      spring.twist += spring.vtwist * dt;
    };

    // ─── état ───
    let state: 'loading' | 'idle' | 'swipe' | 'auto' | 'torn' | 'done' = 'loading';
    let dir = 1;
    let clock = 0;
    let tornAt = 0;
    let enterAt = 0;
    const gesture = { x0: 0, min: 0, max: 0, moved: false, lastRip: 0, y: CUT_Y };
    // déchirure en cours : jusqu'où la bande est arrachée (elle suit le doigt), et la hauteur du doigt
    let ripFront = 0;
    let frontAtTear = 0;
    let lift = 0;
    let speed = 0;
    let stripAtRest = true;
    let prevTarget = 0;
    let auto = 0;
    const sway = { x: 0, y: 0, tx: 0, ty: 0 };
    let trailAlpha = 0;
    let headX = 0;
    let visW = 1;
    let visH = 1;
    // là où la carte attend ensuite au centre de l'écran (l'étape des cartes), en coordonnées 3D
    let cardY = 0;
    let cardScale = 1;

    const reset = () => {
      shapeBody(bodyFront, 1, 0);
      shapeBody(bodyBack, -1, 0);
      shapeStrip(stripFront, 1, 0, restPose);
      shapeStrip(stripBack, -1, 0, restPose);
      Object.assign(spring, { phi: 0, vphi: 0, curl: 0, vcurl: 0, twist: 0, vtwist: 0 });
      ripFront = 0;
      card.position.set(0, CUT_Y - CH / 2 - 0.02, 0);
      // cachée dans le sachet fermé (le bas cranté de la soudure la laisserait deviner)
      card.visible = false;
    };
    reset();

    // place et taille : le sachet recouvre exactement `spot`
    const layout = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const rect = spot.current?.getBoundingClientRect();
      const ph = rect && rect.height > 0 ? rect.height : h * 0.6;
      const cy = rect && rect.height > 0 ? rect.top + rect.height / 2 : h / 2;
      const cx = rect && rect.width > 0 ? rect.left + rect.width / 2 : w / 2;
      visH = (PH * h) / ph;
      visW = visH * camera.aspect;
      const dist = visH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      root.position.set((cx / w - 0.5) * visW, -(cy / h - 0.5) * visH, 0);
      band.scale.set(visW * 1.3, 1, 1);
      const cardPx = w > 600 ? 285 : 228;
      cardY = -(0.405 - 0.5) * visH;
      cardScale = cardPx / ((CW * h) / visH);
    };
    layout();
    const resizer = new ResizeObserver(layout);
    resizer.observe(host);
    if (spot.current) resizer.observe(spot.current);

    // ─── pointeur → coordonnées du sachet ───
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    const toPack = (event: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      packGroup.updateMatrixWorld();
      plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).transformDirection(packGroup.matrixWorld), new THREE.Vector3().setFromMatrixPosition(packGroup.matrixWorld));
      return ray.ray.intersectPlane(plane, hit) ? packGroup.worldToLocal(hit.clone()) : null;
    };

    const tear = () => {
      if (state === 'torn' || state === 'done') return;
      state = 'torn';
      tornAt = clock;
      frontAtTear = ripFront;
      callbacks.current.onTear();
    };
    const onDown = (event: PointerEvent) => {
      if (state !== 'idle') return;
      const p = toPack(event);
      if (!p) return;
      // une bande généreuse autour du trait : viser exactement sur un téléphone serait difficile
      if (Math.abs(p.y - CUT_Y) > PH * 0.2 || Math.abs(p.x) > PW * 0.65) {
        if (Math.abs(p.x) < PW * 0.6 && Math.abs(p.y) < PH * 0.6) state = 'auto';
        return;
      }
      canvas.setPointerCapture(event.pointerId);
      Object.assign(gesture, { x0: p.x, min: p.x, max: p.x, moved: false, lastRip: p.x, y: p.y });
      headX = p.x;
      trailAlpha = 1;
      state = 'swipe';
    };
    const onMove = (event: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      sway.ty = ((event.clientX - r.left) / r.width - 0.5) * 0.5;
      sway.tx = ((event.clientY - r.top) / r.height - 0.5) * 0.3;
      if (state !== 'swipe') return;
      const p = toPack(event);
      if (!p) return;
      const x = Math.max(-PW / 2 - 0.05, Math.min(PW / 2 + 0.05, p.x));
      gesture.min = Math.min(gesture.min, x);
      gesture.max = Math.max(gesture.max, x);
      if (gesture.max - gesture.min > 0.08) gesture.moved = true;
      // le sens se décide au premier mouvement (tant que rien n'est arraché)
      if (ripFront < 0.05) dir = x >= gesture.x0 ? 1 : -1;
      headX = x;
      gesture.y = p.y;
      if (Math.abs(x - gesture.lastRip) > 0.22) {
        callbacks.current.onRip?.();
        gesture.lastRip = x;
      }
      if ((dir > 0 ? x + PW / 2 : PW / 2 - x) >= PW * 0.93) tear();
    };
    const onUp = () => {
      if (state === 'idle' || state === 'loading') {
        return;
      }
      if (state !== 'swipe') return;
      // un simple toucher : le trait se trace tout seul, de gauche à droite
      if (!gesture.moved) {
        state = 'auto';
        return;
      }
      state = 'idle';
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    // ─── chronologie après la déchirure (secondes) ───
    const animateTorn = (T: number, dt: number) => {
      guide.visible = false;
      // le trait embrase toute la largeur, puis la barre de lumière traverse l'écran
      trail.scale.set(PW + 0.2, 1 + 1.5 * smooth(0, 0.06, T), 1);
      trail.position.x = 0;
      (trail.material as THREE.MeshBasicMaterial).opacity = 1 - smooth(0.05, 0.2, T);
      (head.material as THREE.MeshBasicMaterial).opacity = 0;
      const bandOn = smooth(0, 0.04, T) * (1 - smooth(0.2, 0.55, T));
      (band.material as THREE.MeshBasicMaterial).opacity = bandOn;
      band.scale.y = 0.5 + 0.9 * smooth(0, 0.08, T) - 0.9 * smooth(0.2, 0.55, T);
      band.position.set(0, root.position.y + CUT_Y + packGroup.position.y, BULGE + 0.2);
      // la bande finit de s'arracher d'un coup puis s'envole sur le côté (du côté du geste) comme un ruban :
      // elle s'enroule, se vrille, ondule, monte un peu et retombe hors de l'écran
      const peelOff = easeOut(T / 0.2);
      const fly = clamp01((T - 0.08) / 1.35);
      const e = easeOut(fly);
      const fall = smooth(0.5, 1, fly);
      const ripped = frontAtTear + (PW - frontAtTear) * peelOff;
      stepSpring(dt, 0.22 + 0.4 * lift - 0.3 * e, 0.38 + 0.32 * Math.sin(T * 5) * e, 0.4 * Math.sin(T * 4.2 + 0.6) * (0.4 + e));
      shapeStrip(stripFront, 1, ripped, { phi: spring.phi, curl: spring.curl, twist: spring.twist, back: 0.12, wave: 0.4 + 0.6 * smooth(0.05, 0.4, fly), phase: T * 11 });
      shapeStrip(stripBack, -1, ripped, { phi: spring.phi, curl: spring.curl, twist: spring.twist, back: 0.12, wave: 0.4 + 0.6 * smooth(0.05, 0.4, fly), phase: T * 11 });
      // la bande tourne autour du coin qu'on tient (le bout opposé au geste), puis le lâche
      strip.position.set(dir * (visW * 0.5 * e + 0.5 * fall), STRIP_CY + 0.2 * Math.sin(Math.PI * Math.min(1, fly * 1.4)) - 2.2 * fall * fall, 0.9 * Math.sin(Math.PI * Math.min(1, fly * 1.2)));
      strip.rotation.set(0.9 * e + 0.3 * Math.sin(T * 6) * e, dir * 1.2 * e, -dir * (0.35 * e + 0.7 * fall));
      strip.visible = fly < 1;
      // la bouche s'ouvre, bordée de bleu
      const open = easeOut((T - 0.12) / 0.4);
      shapeBody(bodyFront, 1, open);
      shapeBody(bodyBack, -1, open);
      shapeRim(rimFront, bodyFront, 0.035);
      shapeRim(rimBack, bodyBack, 0.03);
      const rimOn = smooth(0.12, 0.35, T);
      (rimFront.material as THREE.MeshBasicMaterial).opacity = rimOn;
      (rimBack.material as THREE.MeshBasicMaterial).opacity = rimOn * 0.8;
      // le sachet descend un peu, la carte monte, puis le sachet quitte l'écran par le bas
      const sink = 0.12 * easeOut((T - 0.15) / 0.6);
      const drop = easeInOut((T - 1.25) / 0.65);
      packGroup.position.y = -sink - visH * drop;
      const rise = easeInOut((T - 0.8) / 0.75);
      const yIn = CUT_Y - CH / 2 - 0.02;
      const yOut = CUT_Y + CH * 0.32;
      // la carte rejoint sa place du centre de l'écran, où la suite de l'ouverture la reprend
      const settle = easeInOut((T - 1.2) / 0.7);
      const yRisen = yIn + (yOut - yIn) * rise;
      const yCenter = cardY - root.position.y - packGroup.position.y;
      card.position.set(0, yRisen + (yCenter - yRisen) * settle, 0.02 + 0.3 * settle);
      card.scale.setScalar(1 + (cardScale - 1) * settle);
      card.visible = true;
      if (dim.current) dim.current.style.opacity = '0';
      if (flash.current) flash.current.style.opacity = String(0.85 * smooth(0, 0.05, T) * (1 - 0.7 * smooth(0.25, 1, T)) * (1 - smooth(1.4, 2, T)));
      if (T > 1.92 && state === 'torn') {
        state = 'done';
        callbacks.current.onDone();
      }
    };

    // ─── boucle ───
    let raf = 0;
    let last = performance.now();
    // téléphone lent : on mesure les images du sachet posé ; si elles arrivent trop lentement, l'image devient
    // moins fine (moins de pixels à dessiner), une fois puis une deuxième si besoin, avant le geste
    const slowFrames: number[] = [];
    const adapt = (frameMs: number) => {
      if (state !== 'idle' || ratio <= 1) return;
      slowFrames.push(frameMs);
      if (slowFrames.length < 24) return;
      const sorted = slowFrames.sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      slowFrames.length = 0;
      if (median > 24) {
        ratio = median > 40 ? 1 : Math.max(1, ratio * 0.7);
        renderer.setPixelRatio(ratio);
        layout();
      }
    };
    const frame = (now: number) => {
      adapt(now - last);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      if (state === 'auto') {
        auto += dt / 0.4;
        gesture.min = -PW / 2;
        gesture.max = headX = -PW / 2 + PW * easeInOut(auto);
        trailAlpha = 1;
        dir = 1;
        if (auto >= 1 && ripFront > PW * 0.85) tear();
      }
      if (state === 'torn' || state === 'done') animateTorn(clock - tornAt, dt);
      else if (state !== 'loading') {
        // arrivée : le sachet monte depuis le bas de l'écran
        const enter = easeOut((clock - enterAt) / 0.7);
        packGroup.position.y = -1.2 * (1 - enter);
        packGroup.rotation.x = 0.25 * (1 - enter);
        const swiping = state === 'swipe' || state === 'auto';
        if (!swiping) trailAlpha = Math.max(0, trailAlpha - dt * 3);
        const span = gesture.max - gesture.min;
        trail.scale.set(Math.max(0.001, span) + 0.1, 1, 1);
        trail.position.x = (gesture.min + gesture.max) / 2;
        (trail.material as THREE.MeshBasicMaterial).opacity = trailAlpha;
        head.position.set(headX, CUT_Y, LINE_Z + 0.02);
        (head.material as THREE.MeshBasicMaterial).opacity = swiping ? 1 : 0;
        (guide.material as THREE.MeshBasicMaterial).opacity = 0.75 * enter;
        // l'écran s'assombrit et le coin se décolle à mesure que le trait avance
        const progress = swiping ? clamp01(span / (PW * 0.85)) : trailAlpha * clamp01(span / (PW * 0.85));
        if (dim.current) dim.current.style.opacity = String(0.55 * smooth(0, 0.25, progress) * (swiping ? 1 : trailAlpha));
        // la bande s'arrache jusqu'au doigt (et se recolle doucement si on lâche avant la fin)
        const target = swiping ? Math.max(0, Math.min(PW, dir > 0 ? headX + PW / 2 : PW / 2 - headX)) : 0;
        ripFront += (target - ripFront) * Math.min(1, dt * (swiping ? 28 : 7));
        if (ripFront < 0.002) ripFront = 0;
        const liftTarget = state === 'swipe' ? clamp01((gesture.y - CUT_Y) / (PH * 0.25)) : 0.2;
        lift += (liftTarget - lift) * Math.min(1, dt * 12);
        const torn = smooth(0, 0.7, ripFront / PW);
        // vitesse du doigt : un geste rapide fait davantage onduler la bande
        speed += (Math.abs(target - prevTarget) / Math.max(dt, 1e-3) - speed) * Math.min(1, dt * 8);
        prevTarget = target;
        stepSpring(dt, 0.06 + 0.2 * torn + 0.5 * lift, 0.12 + 0.36 * torn, -0.22 * torn);
        const q = { phi: spring.phi, curl: spring.curl, twist: spring.twist, back: 0.14, wave: Math.min(1, 0.15 + speed * 0.12), phase: clock * 9 };
        // bande intacte : rien à recalculer (le plus gros du travail par image sur un téléphone lent)
        if (ripFront > 0 || !stripAtRest) {
          shapeStrip(stripFront, 1, ripFront, q);
          shapeStrip(stripBack, -1, ripFront, q);
          stripAtRest = ripFront === 0;
        }
      }
      // le sachet penche vers le doigt (et se redresse pendant l'ouverture)
      const still = state === 'torn' || state === 'done' ? 0 : 1;
      sway.x += (sway.tx * still - sway.x) * Math.min(1, dt * 6);
      sway.y += (sway.ty * still - sway.y) * Math.min(1, dt * 6);
      root.rotation.x = 0.2 + sway.x;
      root.rotation.y = sway.y + 0.05 * Math.sin(clock * 0.9) * still;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };

    let cancelled = false;
    Promise.all([loadTexture(packUrl), loadTexture(backUrl), document.fonts?.load('40px "Lilita One"').catch(() => undefined)])
      .then(([packTex, backTex]) => {
        if (cancelled) return;
        packTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const inside = new THREE.Color(near).multiplyScalar(0.55);
        const frontMat = packMaterial(packTex, inside);
        const backMat = packMaterial(backTexture(packTex, near), inside);
        // la bande arrachée montre l'envers de son plastique : un film argenté
        const foil = new THREE.Color('#c7d0dc');
        bodyFront.material = frontMat;
        stripFront.material = packMaterial(packTex, foil);
        bodyBack.material = backMat;
        stripBack.material = packMaterial(backTexture(packTex, '#aab4c2'), foil);
        cardMat.map = backTex;
        cardMat.needsUpdate = true;
        // les effets de lumière sont préparés tout de suite : pas d'à-coup au moment où la bande part
        renderer.compile(scene, camera);
        state = 'idle';
        enterAt = clock;
        callbacks.current.onReady?.();
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onFail();
      });
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      resizer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.MeshStandardMaterial;
          m.map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    };
  }, [packUrl, backUrl, near, spot]);

  return (
    <div className="booster3d" ref={wrap}>
      <div className="booster3d__dim" ref={dim} aria-hidden="true" />
      <div className="booster3d__flash" ref={flash} aria-hidden="true" />
    </div>
  );
}
