'use strict';
// démarrage : polices, légendes, scènes, événements ; puis window.READY (comme piece.js de la chaîne)
(async () => {
  await Promise.all([document.fonts.load('800 38px Nunito'), document.fonts.load('900 38px Nunito')]);
  buildScenes();
  finishScenes(); buildCaptions();
  EV.sort((a, b) => a[0] - b[0]);
  window.EVENTS = EV.filter(e => e[0] >= 0 && e[0] <= DUR - 0.02); window.SHOTLIST = SCENES.map(s => ({ id: s.id, t0: +s.t0.toFixed(3), t1: +Math.min(s.t1, DUR).toFixed(3) }));
  window.SHOTS = window.SHOTLIST; window.READY = true;
  if (!/render/.test(location.search)) { const t0 = performance.now(); const loop = () => { render(Math.floor((performance.now() - t0) / 1000 * FPS) % NF); requestAnimationFrame(loop); }; loop(); }
})();
