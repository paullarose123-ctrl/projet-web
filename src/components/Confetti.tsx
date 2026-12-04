import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawShape, type NatureShape } from './natureShapes';
import { isLite } from '../fluidite';

export interface ConfettiHandle {
  /** sans forme : confettis de papier ; sinon feuilles, pétales ou étoiles */
  /** `radial` : les confettis partent dans toutes les directions depuis le centre de l'écran, comme une explosion. */
  burst: (colors: string[], count?: number, shape?: NatureShape, radial?: boolean) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  life: number;
  shape?: NatureShape;
  /** freinage dans l'air à chaque image (1 : aucun) */
  drag: number;
}

// Confettis en canvas, déclenchés à la révélation des grosses cartes.
export const Confetti = forwardRef<ConfettiHandle>(function Confetti(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const frame = useRef(0);

  const loop = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.current = particles.current.filter((p) => p.life > 0 && p.y < canvas.height / dpr + 40);
    for (const p of particles.current) {
      p.vy += 0.18;
      p.vx *= p.drag;
      if (p.drag < 0.99) p.vy *= p.drag;
      // une feuille ou un pétale freine dans l'air et se balance
      if (p.shape && p.shape !== 'etoile') {
        p.vy = Math.min(p.vy, 2.2);
        p.x += Math.sin(p.rot) * 0.7;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;
      ctx.save();
      ctx.translate(p.x * dpr, p.y * dpr);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.fillStyle = p.color;
      if (p.shape) {
        // la forme se retourne en tombant
        ctx.scale(dpr, dpr * (0.3 + Math.abs(Math.cos(p.rot * 1.5)) * 0.7));
        drawShape(ctx, p.shape, p.w * 0.75);
      } else {
        ctx.fillRect((-p.w / 2) * dpr, (-p.h / 2) * dpr, p.w * dpr, p.h * dpr * Math.abs(Math.cos(p.rot * 2)) + dpr);
      }
      ctx.restore();
    }
    if (particles.current.length) frame.current = requestAnimationFrame(loop);
  };

  useImperativeHandle(ref, () => ({
    burst: (colors, count = 160, shape, radial = false) => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      // mode léger (téléphone lent) : moins de confettis, dessinés à la résolution de l'écran
      const dpr = isLite() ? 1 : window.devicePixelRatio || 1;
      if (isLite()) count = Math.round(count * 0.4);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      for (let i = 0; i < count; i++) {
        const angle = radial ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
        const speed = radial ? 18 + Math.random() * 24 : 7 + Math.random() * 11;
        particles.current.push({
          // l'explosion part du bord de la carte, au milieu de l'écran
          x: w / 2 + (radial ? Math.cos(angle) * 110 : (Math.random() - 0.5) * 80),
          y: radial ? h * 0.5 + Math.sin(angle) * 150 : h * 0.55,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          w: radial ? 9 + Math.random() * 9 : 6 + Math.random() * 7,
          h: 3 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 140 + Math.random() * 80,
          shape,
          // l'explosion : les confettis partent très vite puis freinent net, comme soufflés
          drag: radial ? 0.95 : 0.99,
        });
      }
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(loop);
    },
  }));

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return <canvas ref={canvasRef} className="confetti" aria-hidden="true" />;
});
