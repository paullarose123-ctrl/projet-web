import { useEffect, useRef } from 'react';

// Vidéo d'une carte Animée : muette, en boucle, la photo en attendant. Elle ne joue que lorsqu'elle est à l'écran
// (économise la batterie quand plusieurs cartes Animées se suivent). Si le navigateur refuse la lecture automatique
// (iPhone en mode économie d'énergie, économiseur de données…), elle repart au premier toucher de l'écran.

/** Vidéos qui attendent un geste du joueur pour pouvoir jouer. */
const waiting = new Set<HTMLVideoElement>();

function retryAll(): void {
  for (const video of [...waiting]) {
    if (!video.isConnected) {
      waiting.delete(video);
      continue;
    }
    video.play().then(
      () => waiting.delete(video),
      () => {},
    );
  }
}

let listening = false;

function listen(): void {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown'] as const) document.addEventListener(type, retryAll, { capture: true, passive: true });
}

function start(video: HTMLVideoElement): void {
  video.play().then(
    () => waiting.delete(video),
    () => {
      waiting.add(video);
      listen();
    },
  );
}

// Quand un grand écran opaque recouvre tout le jeu (ouverture d'un booster), les vidéos du dessous ne se voient plus :
// elles s'arrêtent, et repartent à sa fermeture. Sur téléphone, chaque vidéo qui tourne garde son décodeur en mémoire.
const covered = new Set<string>();
const coverListeners = new Set<() => void>();

/** Un écran opaque recouvre le jeu (ou ne le recouvre plus). */
export function setCovered(id: string, on: boolean): void {
  const had = covered.has(id);
  if (on) covered.add(id);
  else covered.delete(id);
  if (had !== on) coverListeners.forEach((listener) => listener());
}

/** Vidéo sous un écran opaque ? (les vidéos de l'écran du dessus continuent) */
function isCovered(video: HTMLVideoElement): boolean {
  return covered.size > 0 && !video.closest('.opening, .eclat, .detail');
}

export function CardVideo({ mp4, webm, poster }: { mp4: string; webm?: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React ne pose pas l'attribut muted : sans lui, Safari bloque la lecture automatique
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    let visible = false;
    const play = () => {
      if (!visible || document.hidden || isCovered(video)) return;
      // la vidéo ne se charge qu'en arrivant près de l'écran (une vidéo plus bas dans la page ne coûte rien)
      if (video.preload !== 'auto') video.preload = 'auto';
      start(video);
    };
    const update = () => (visible && !document.hidden && !isCovered(video) ? play() : video.pause());
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting;
              update();
            },
            { rootMargin: '150px 0px' },
          )
        : null;
    if (observer) observer.observe(video);
    else visible = true;
    document.addEventListener('visibilitychange', update);
    coverListeners.add(update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
      coverListeners.delete(update);
      waiting.delete(video);
      // libère tout de suite le décodeur et les images de la vidéo (sinon le téléphone les garde jusqu'au ménage
      // de la mémoire, et elles s'accumulent d'un booster à l'autre)
      video.pause();
      for (const source of video.querySelectorAll('source')) source.removeAttribute('src');
      video.removeAttribute('src');
      video.load();
    };
  }, [mp4]);

  return (
    <video ref={ref} className="card__photo card__video" poster={poster} muted loop playsInline preload="metadata" draggable={false}>
      {/* MP4 d'abord : il se lit partout (le WebM ne sert qu'aux navigateurs sans H.264) */}
      <source src={mp4} type="video/mp4" />
      {webm && <source src={webm} type="video/webm" />}
    </video>
  );
}
