// Música composta na hora: camadas entram conforme a intensidade (0 a 1). Tema próprio, em ré menor, com baixo de funk e metais.
const BAIXO = [ // semitons sobre a fundamental, null é silêncio; 16 passos
  [0, null, null, 0, null, null, 12, null, 0, null, 10, null, null, 7, null, 10],
  [0, null, 0, null, null, 7, null, 10, null, null, 12, null, 10, null, 7, null],
];
const ACORDES = [[2, [0, 3, 7, 10]], [2, [0, 3, 7, 10]], [-2, [0, 4, 7, 11]], [0, [0, 4, 7, 9]], [7, [0, 3, 7, 10]], [9, [0, 4, 7, 10]], [2, [0, 3, 7, 14]], [9, [0, 4, 7, 13]]];
const FRASE = [[0, 7], [3, 10], [6, 12], [8, 15], [11, 14], [14, 10]]; // metais: [passo, nota]
const hz = n => 32.703 * 2 ** (n / 12); // a partir do dó 1
export function criarMusica(ctx, saida, ruido) {
  let prox = 0, passo = 0, nivel = 0, alvo = 0, tocando = false, bpm = 104, rapido = 1;
  const nota = (t, f, dur, tipo, vol, corte, q = 1, desaf = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = tipo; o.frequency.value = f; o.detune.value = desaf; l.type = 'lowpass'; l.Q.value = q;
    l.frequency.setValueAtTime(corte, t); l.frequency.exponentialRampToValueAtTime(Math.max(80, corte * .35), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur * .2)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(l).connect(g).connect(saida); o.start(t); o.stop(t + dur + .02);
  };
  const almofada = (t, f, dur, vol, corte) => { for (const d of [-7, 6]) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; l.type = 'lowpass'; l.frequency.value = corte; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .35); g.gain.linearRampToValueAtTime(0, t + dur * 1.08); o.connect(l).connect(g).connect(saida); o.start(t); o.stop(t + dur * 1.1); } };
  const chiado = (t, dur, vol, tipo, f) => { const s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = ruido; l.type = tipo; l.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(l).connect(g).connect(saida); s.start(t, (passo * .137) % 1.5, dur + .02); };
  const bumbo = (t, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(saida); o.start(t); o.stop(t + .24); };
  function um(t, p, s16) {
    const i = p % 16, compasso = (p / 16 | 0) % 8, [raiz, ac] = ACORDES[compasso], n = nivel, d = s16;
    if (i === 0) for (const q of ac.slice(0, 3)) almofada(t, hz(raiz + 24 + q), d * 16, .02 + .012 * (1 - n), 420 + n * 700);
    if (i === 0 && n < .25 && compasso % 2 === 0) nota(t, hz(raiz + 12), d * 12, 'triangle', .13, 300);
    if (n > .2) { const b = BAIXO[(p / 32 | 0) % 2][i]; if (b !== null) nota(t, hz(raiz + 12 + b), d * 1.6, 'sawtooth', .13 + n * .05, 380 + n * 900, 6); }
    if (n > .32 && i % 2 === 0) chiado(t, i % 4 === 2 ? .07 : .03, .035 + n * .03, 'highpass', 7500); if (n > .75 && i % 2) chiado(t, .02, .03, 'highpass', 9000);
    if (n > .42 && (i === 0 || i === 10 || n > .7 && i === 6)) bumbo(t, .34); if (n > .42 && (i === 4 || i === 12)) { chiado(t, .14, .16, 'bandpass', 1900); nota(t, 190, .09, 'triangle', .1, 900); }
    if (n > .55 && i % 3 !== 1) nota(t, hz(raiz + 36 + ac[(i * 5 + compasso) % 4] + (i > 8 ? 12 : 0)), d * 1.2, 'square', .022, 1700, 2);
    if (n > .7 && compasso % 4 > 1) for (const [q, v] of FRASE) if (q === i) for (const u of [0, 7]) nota(t, hz(38 + v + u - (u ? 12 : 0)), d * (q === 14 ? 3 : 1.8), 'sawtooth', .042, 2600, 1, u);
    if (n > .7 && i === 0 && compasso % 4 === 0) { for (const q of ac) nota(t, hz(raiz + 36 + q), d * 3, 'sawtooth', .035, 3200); chiado(t, .7, .06, 'highpass', 5000); }
  }
  return {
    ligar() { tocando = true; prox = ctx.currentTime + .1; }, desligar() { tocando = false; },
    // intensidade de 0 a 1; `ritmo` do mundo empurra o andamento
    atualizar(v, dt, ritmo = 1) {
      alvo = v; nivel += (alvo - nivel) * (1 - Math.exp(-dt * (alvo > nivel ? 1.6 : .35))); if (!tocando || ctx.state !== 'running') return;
      rapido += (Math.min(2.4, Math.max(.6, ritmo ** .4 || .6)) - rapido) * Math.min(1, dt * 2); bpm = 100 + nivel * 26; const s16 = 15 / (bpm * rapido);
      if (prox < ctx.currentTime) prox = ctx.currentTime + .03; if (ritmo === 0) return; // tempo parado: a música para junto
      while (prox < ctx.currentTime + .16) { um(prox, passo, s16); passo++; prox += s16; }
    },
    get nivel() { return nivel; },
  };
}
