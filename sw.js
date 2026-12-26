// Guarda o jogo no aparelho. A página é sempre conferida na internet (até 4 s); o que tem versão no nome não muda e sai direto da memória.
const CAIXA = 'bolinhas-2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('bolinhas-') && k !== CAIXA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
async function guardar(c, req, r) { if (!r.ok) return; const u = new URL(req.url); if (u.searchParams.has('v')) for (const k of await c.keys()) { const q = new URL(k.url); if (q.pathname === u.pathname && q.search !== u.search) await c.delete(k); } await c.put(req, r); }
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url); if (req.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || req.headers.has('range')) return; if (/\/antigo\//.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CAIXA), tem = await c.match(req), rede = () => fetch(req).then(r => { e.waitUntil(guardar(c, req, r.clone()).catch(() => {})); return r; });
    if (u.searchParams.has('v')) return tem || rede();
    if (req.mode === 'navigate') { if (!tem) return rede(); return Promise.race([rede().catch(() => tem), new Promise(k => setTimeout(() => k(tem), 4000))]); }
    if (tem) { e.waitUntil(rede().catch(() => {})); return tem; } return rede();
  })());
});
