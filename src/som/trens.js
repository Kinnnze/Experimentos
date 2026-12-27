// Som dos trens e das cancelas. Só observa os corpos: nada fica ligado, cada pedaço curto é pedido de novo enquanto o trem anda.
import { ritmoDe } from '../sim/leis.js';
import { passagemFechada } from '../sim/cidade/trem.js';
const ALC = 130, CANCELA = 1.27; // m; s que dura o pedaço do sino
export function criarTrens({ tocar, ouvido }) {
  const vistos = new Map(), sinos = []; // corpo → { x, v, roda, junta, buzina, freou, bateu }
  const longe = (x, z) => Math.hypot(x - ouvido.x, z - ouvido.z);
  // O trem é comprido: soa do ponto dele mais perto do ouvido.
  const ponto = (t, L, b) => ({ x: Math.min(Math.max(ouvido.x, t.x), t.x + L), y: b.y, z: b.z });
  return {
    zerar() { vistos.clear(); sinos.length = 0; },
    atualizar(w, obs, dt, preso) {
      if (!w.cidade?.passagens || !(dt > 0)) return; const fora = !!obs?.camada, vivos = new Set(); // dentro do Vazio não há trem
      for (const b of w.corpos) {
        const t = b.trem, u = vistos.get(b.id); if (!t) { if (u) { vistos.delete(b.id); if (!fora && !preso(b)) tocar('descarrila', { v: 1.1, p: b, r: 200, junto: .5 }); } continue; }
        vivos.add(b.id); if (!u) { vistos.set(b.id, { x: t.x, v: t.v, roda: 0, junta: 0, buzina: 0, freou: false, bateu: 0, preso: t.preso }); continue; }
        const L = (w.est.get(b.est)?.nx || 24) / 2, d = Math.abs(t.x - u.x), v = d / dt; u.x = t.x; u.roda -= dt; u.buzina -= dt; u.bateu -= dt; if (v > 60) continue; // voltou no tempo: não andou, reapareceu
        const p = ponto(t, L, b), perto = !fora && longe(p.x, p.z) < ALC && !preso(b), vs = Math.min(1.6, v / 11), antes = u.v; u.v = v; if (!perto) continue;
        if (v > .4 && u.roda <= 0) { const vel = .7 + vs * .35; u.roda = 1.75 / vel; tocar('tremRoda', { v: .25 + vs * .6, vel, p, r: ALC, junto: 0 }); }
        if ((u.junta += d) > 11) { u.junta %= 11; tocar('trilho', { v: .2 + vs * .5, vel: .85 + vs * .2, p, r: 90, junto: .1 }); }
        // freio: chegando na ponta ou com a linha tapada, uma vez por parada
        const falta = t.s > 0 ? t.b - t.x : t.x - t.a; if (v > 4 && t.v < 9 && t.v < antes - .001 && !u.freou && (falta < 40 || t.preso > 0 || t.v < 7)) { u.freou = true; tocar('tremFreio', { v: .75, p, r: ALC, junto: .5 }); } if (v < .2 || t.v > 10) u.freou = false;
        const nariz = { x: t.s > 0 ? t.x + L : t.x, y: b.y, z: b.z };
        if (u.buzina <= 0 && (t.preso > u.preso || t.v > 3 && w.cidade.passagens.some(q => { const a = ((q.x0 + q.x1) / 2 - nariz.x) * t.s; return a > 18 && a < 45; }))) { u.buzina = 7; tocar('tremBuzina', { v: .8, p: nariz, r: 190, junto: .5 }); } u.preso = t.preso;
        if (u.bateu <= 0 && v > 2) for (const o of w.corpos) if (o !== b && o.m > 250 && !o.fim && Math.abs(o.z - b.z) < 2.6 && Math.abs(o.y - b.y) < 2.6 && Math.abs((o.x - nariz.x) * t.s - .8) < 1.8) { u.bateu = 2; tocar('tremBate', { v: Math.min(1.1, .4 + v / 14), p: nariz, r: 150, junto: .3 }); break; }
      }
      for (const i of vistos.keys()) if (!vivos.has(i)) vistos.delete(i);
      w.cidade.passagens.forEach((q, i) => {
        sinos[i] = (sinos[i] || 0) - dt; if (sinos[i] > 0 || fora) return; const p = { x: (q.x0 + q.x1) / 2, y: ouvido.y, z: Math.min(Math.max(ouvido.z, q.z0), q.z1) }; if (longe(p.x, p.z) > 75 || preso(p) || !passagemFechada(w, q)) { sinos[i] = .1; return; }
        const k = ritmoDe(w, { id: 'sino', tipo: 'sino', ...p }); if (!(k > .1)) { sinos[i] = .1; return; } const vel = Math.min(2.5, k); sinos[i] = CANCELA / vel; tocar('cancela', { v: .4, vel, p, r: 75, junto: 0, firme: true });
      });
    },
  };
}
