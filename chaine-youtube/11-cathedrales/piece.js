'use strict';
// démarrage : polices, scènes, légendes, événements ; puis window.READY
(async () => {
  await Promise.all([document.fonts.load('800 38px Montserrat'), document.fonts.load('900 38px Montserrat')]);
  buildScenes();
  finishScenes(); buildCaptions();
  EV.sort((a, b) => a[0] - b[0]);
  window.EVENTS = EV.filter(e => e[0] >= 0 && e[0] <= DUR - 0.02); window.SHOTLIST = SCENES.map(s => ({ id: s.id, t0: +s.t0.toFixed(3), t1: +Math.min(s.t1, DUR).toFixed(3) }));
  window.SHOTS = window.SHOTLIST; window.READY = true;
  if (!/render/.test(location.search)) { const t0 = performance.now(); const loop = () => { render(Math.floor((performance.now() - t0) / 1000 * FPS) % NF); requestAnimationFrame(loop); }; loop(); }
})();
