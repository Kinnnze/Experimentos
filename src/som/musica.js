// Música gravada em duas faixas que dão a volta: `calma` (menu e andança) e `tensa` (briga). A intensidade (0 a 1) troca uma pela outra.
export function criarMusica(ctx, saida, buffer) {
  let nivel = 0, tensa = false, rapido = 1; const vias = {};
  function via(n) {
    if (vias[n]) return vias[n]; const b = buffer(n); if (!b) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rapido; g.gain.value = 0; s.connect(g).connect(saida); s.start(); return vias[n] = { s, g };
  }
  return {
    // `ritmo` do mundo empurra o andamento; em 0 a fita freia e a música some
    atualizar(v, dt, ritmo = 1) {
      nivel += (v - nivel) * (1 - Math.exp(-dt * (v > nivel ? 1.6 : .35))); if (nivel > .52) tensa = true; else if (nivel < .3) tensa = false; if (ctx.state !== 'running') return;
      const t = ctx.currentTime, a = ritmo === 0 ? .12 : Math.min(1.5, Math.max(.7, ritmo ** .3)), c = via('musicaCalma'), b = tensa || vias.musicaTensa ? via('musicaTensa') : null, usaB = tensa && b;
      if (Math.abs(a - rapido) > .01) { rapido = a; for (const n in vias) vias[n].s.playbackRate.setTargetAtTime(a, t, .12); }
      const V = ritmo === 0 ? 0 : 1; c?.g.gain.setTargetAtTime(usaB ? 0 : V * (.55 + nivel * .5), t, ritmo === 0 ? .15 : .7); b?.g.gain.setTargetAtTime(usaB ? V * (.6 + nivel * .4) : 0, t, ritmo === 0 ? .15 : .7);
    },
    get nivel() { return nivel; },
  };
}
