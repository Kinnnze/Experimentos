// Cena parada que fica atrás das peças quando não há partida aberta.
import { desenharRetrato } from './retrato.js';
export function desenharPrevia(cv, visual) {
  const d = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round((cv.clientWidth || innerWidth) * d), H = cv.height = Math.round((cv.clientHeight || innerHeight) * d), c = cv.getContext('2d'), Y = H * .46, X = W / 2, u = Math.max(W, H) / 100;
  const g = c.createLinearGradient(0, 0, 0, Y); g.addColorStop(0, '#4fb4f5'); g.addColorStop(1, '#ffe9b8'); c.fillStyle = g; c.fillRect(0, 0, W, Y + 1); c.fillStyle = '#c9bfe0'; c.fillRect(0, Y, W, H - Y);
  c.fillStyle = '#ffffffb0'; for (const [x, y, r] of [[.18, .16, 5], [.24, .13, 6], [.3, .17, 4.5], [.74, .24, 5], [.8, .21, 6.5], [.87, .25, 4.6]]) { c.beginPath(); c.arc(x * W, y * H, r * u * .6, 0, 7); c.fill(); }
  // prédios dos dois lados, do fundo para a frente
  const cores = ['#e9a06b', '#b9a2de', '#f0cf95', '#8fc1c9', '#e58a94'];
  for (let i = 5; i >= 0; i--) for (const l of [-1, 1]) {
    const z0 = 1 + i * .9, z1 = z0 + .8, x0 = X + l * u * 34 / z0, x1 = X + l * u * 34 / z1, h = 34 + (i * 37 + (l > 0 ? 13 : 0)) % 24, p = z => [Y - u * h / z, Y + u * 15 / z], a = p(z0), b = p(z1);
    c.fillStyle = cores[(i * 2 + (l > 0)) % 5]; c.beginPath(); c.moveTo(x0, a[0]); c.lineTo(x1, b[0]); c.lineTo(x1, b[1]); c.lineTo(x0, a[1]); c.fill(); const f = l * u * 60 / z0; c.fillStyle = '#5a4a7a'; c.fillRect(Math.min(x0, x0 + f), a[0], Math.abs(f), a[1] - a[0]);
    c.fillStyle = '#fff4c8'; for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) { const s = z => X + l * u * 34 / z, za = z0 + .1 + k * .24, zb = za + .13, y = (z, v) => Y + u * (15 - v) / z, v = 14 + q * 10; if (v + 6 > h + 12) continue; c.beginPath(); c.moveTo(s(za), y(za, v)); c.lineTo(s(zb), y(zb, v)); c.lineTo(s(zb), y(zb, v + 6)); c.lineTo(s(za), y(za, v + 6)); c.fill(); }
  }
  // rua
  c.fillStyle = '#77709c'; c.beginPath(); c.moveTo(X - u * 2, Y + u * 2); c.lineTo(X + u * 2, Y + u * 2); c.lineTo(X + u * 46, H); c.lineTo(X - u * 46, H); c.fill(); c.fillStyle = '#ffe98a'; for (let i = 1; i < 7; i++) { const y = z => Y + u * 15 / z, z = 3.4 / i, z2 = z * .8; if (y(z) > H) break; c.beginPath(); c.moveTo(X - u * .8 / z, y(z)); c.lineTo(X + u * .8 / z, y(z)); c.lineTo(X + u * .8 / z2, y(z2)); c.lineTo(X - u * .8 / z2, y(z2)); c.fill(); }
  const r = document.createElement('canvas'), t = Math.round(Math.min(W, H) * .42); r.width = r.height = t; desenharRetrato(r, visual, 0); c.fillStyle = '#1b0f3340'; c.beginPath(); c.ellipse(X - t * .06, Y + t * .52, t * .3, t * .06, 0, 0, 7); c.fill(); c.drawImage(r, X - t * .56, Y - t * .42);
}
