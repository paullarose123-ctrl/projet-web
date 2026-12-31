import { useLayoutEffect, useRef } from 'react';

/**
 * La lumière d'un paysage peint (Landscape), posée juste après lui : un halo autour du soleil (bloom), des rayons de
 * lumière qui en partent (lumière volumétrique), une brume qui dérive sur l'horizon et un étalonnage de cinéma
 * (lumière chaude en haut, ombres bleutées en bas, coins assombris). Voir styles/lumiere.css.
 *
 * Le soleil est repéré dans le dessin (cercle marqué data-astre dans PackScene) : la lumière part de là où il est
 * vraiment à l'écran, quelle que soit la taille de la fenêtre. Sans soleil, la lumière vient d'en haut.
 *
 * `cible` : sélecteur du paysage dans l'élément parent ; par défaut, l'élément juste avant.
 */
export function Lumiere({ cible, className = '', fixe = false }: { cible?: string; className?: string; fixe?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scene = (): Element | null => (cible ? el.parentElement?.querySelector(cible) : el.previousElementSibling) ?? null;

    let frame = 0;
    const mesure = () => {
      frame = 0;
      const astres = scene()?.querySelectorAll<SVGCircleElement>('[data-astre]');
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      // le plus grand astre visible (un paysage répété en largeur peut en avoir plusieurs)
      let best: DOMRect | null = null;
      let color = '';
      astres?.forEach((c) => {
        const r = c.getBoundingClientRect();
        const visible = r.right > box.left && r.left < box.right;
        if (!best || (visible && r.width > best.width)) {
          best = r;
          color = c.getAttribute('fill') ?? '';
        }
      });
      const style = el.style;
      if (best) {
        const r = best as DOMRect;
        style.setProperty('--sx', `${(r.left + r.width / 2 - box.left).toFixed(1)}px`);
        style.setProperty('--sy', `${(r.top + r.height / 2 - box.top).toFixed(1)}px`);
        style.setProperty('--sr', `${Math.max(8, r.width / 2).toFixed(1)}px`);
        el.dataset.astre = 'oui';
      } else {
        style.setProperty('--sx', `${(box.width * 0.7).toFixed(1)}px`);
        style.setProperty('--sy', `${(-box.height * 0.1).toFixed(1)}px`);
        style.setProperty('--sr', '40px');
        el.dataset.astre = 'non';
      }
      if (color) style.setProperty('--sc', color);
    };
    const plus_tard = () => {
      if (!frame) frame = requestAnimationFrame(mesure);
    };

    mesure();
    window.addEventListener('resize', plus_tard);
    // le paysage se redessine quand la scène change (autre booster, autre fond) : on remesure
    const target = scene();
    const watch = target ? new MutationObserver(plus_tard) : null;
    if (target && watch) watch.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['viewBox'] });
    return () => {
      window.removeEventListener('resize', plus_tard);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [cible]);

  return (
    <div ref={ref} className={`lumiere ${fixe ? 'lumiere--fixe' : ''} ${className}`} aria-hidden="true">
      <div className="lumiere__rayons" />
      <div className="lumiere__bloom" />
      <div className="lumiere__brume" />
      <div className="lumiere__etalonnage" />
    </div>
  );
}
