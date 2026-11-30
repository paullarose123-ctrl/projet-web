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
    let visible = true;
    const play = () => {
      if (visible && !document.hidden) start(video);
    };
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible) play();
            else video.pause();
          })
        : null;
    observer?.observe(video);
    const onVisibility = () => (document.hidden ? video.pause() : play());
    document.addEventListener('visibilitychange', onVisibility);
    play();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      waiting.delete(video);
    };
  }, [mp4]);

  return (
    <video ref={ref} className="card__photo card__video" poster={poster} autoPlay muted loop playsInline preload="auto" draggable={false}>
      {/* MP4 d'abord : il se lit partout (le WebM ne sert qu'aux navigateurs sans H.264) */}
      <source src={mp4} type="video/mp4" />
      {webm && <source src={webm} type="video/webm" />}
    </video>
  );
}
