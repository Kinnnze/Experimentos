// Toca os sons. O tempo mexe neles: abafa quando para, afina quando acelera.
const Som = (() => {
  const prontos = {}, ultimo = {};
  let ctx, geral, filtro, fundo, ganhoFundo, volume = 0.7, tique = 0;
  async function ligar() {
    if (ctx) return ctx.resume?.();
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A || typeof SONS === 'undefined') return;
    ctx = new A(); geral = ctx.createGain(); geral.gain.value = volume; geral.connect(ctx.destination);
    filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 18000; filtro.connect(geral);
    ctx.resume?.();
    await Promise.all(Object.entries(SONS).map(async ([nome, b64]) => {
      try { prontos[nome] = await ctx.decodeAudioData(Uint8Array.from(atob(b64), q => q.charCodeAt(0)).buffer); } catch {}
    }));
    if (!prontos.cidade) return;
    fundo = ctx.createBufferSource(); fundo.buffer = prontos.cidade; fundo.loop = true;
    ganhoFundo = ctx.createGain(); ganhoFundo.gain.value = 0.35; fundo.connect(ganhoFundo).connect(filtro); fundo.start();
  }
  // `lado` vai de −1 (esquerda) a 1. `livre`: som de quem está fora do tempo, que não abafa.
  function tocar(nome, { forca = 1, vel = 1, lado = 0, livre = false } = {}) {
    if (!ctx || !prontos[nome] || !(forca > 0.03) || !volume || ctx.currentTime - (ultimo[nome] ?? -1) < 0.07) return;
    ultimo[nome] = ctx.currentTime;
    const f = ctx.createBufferSource(), g = ctx.createGain(); f.buffer = prontos[nome]; f.playbackRate.value = limitar(vel, 0.4, 2.5); g.gain.value = Math.min(1, forca); f.connect(g);
    let fim = g; if (ctx.createStereoPanner) { fim = ctx.createStereoPanner(); fim.pan.value = limitar(lado, -0.8, 0.8); g.connect(fim); }
    fim.connect(livre ? geral : filtro); f.start();
  }
  function ambiente({ ritmo, apagado, parado }, dt) {
    if (!ctx || !fundo) return;
    const t = ctx.currentTime;
    filtro.frequency.setTargetAtTime(parado ? 260 : apagado ? 700 : 18000, t, 0.12);
    ganhoFundo.gain.setTargetAtTime(parado ? 0 : 0.35, t, 0.12);
    fundo.playbackRate.setTargetAtTime(limitar(ritmo ** 0.3, 0.5, 4), t, 0.2);
    if (parado && (tique -= dt) <= 0) { tique = 1; tocar('tique', { forca: 0.8, livre: true }); }
    if (!parado) tique = 0;
  }
  const mudarVolume = v => { volume = v; geral?.gain.setTargetAtTime(v, ctx.currentTime, 0.05); };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  return { ligar, tocar, ambiente, mudarVolume, get pronto() { return Object.keys(prontos).length; } };
})();
