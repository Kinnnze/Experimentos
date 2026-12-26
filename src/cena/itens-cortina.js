// A borda da área segura: uma parede de luz com ゴ correndo devagar. Forte de perto, quase nada de longe.
import * as T from 'three';
import { U, UNI, LEIS } from './efeitos/glsl.js';
export function ruidoCortina() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff'; x.font = '900 120px "Dela Gothic One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [a, b, s] of [[70, 70, 1], [190, 190, .75]]) { x.save(); x.translate(a, b); x.rotate(-.12); x.scale(s, s); x.fillText('ゴ', 0, 0); x.restore(); }
  const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; const g = new T.CylinderGeometry(1, 1, 1, 96, 1, true); g.translate(0, .42, 0);
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...U, t: { value: 0 }, r: { value: 1 }, tx: { value: tx } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 u; varying vec3 p; void main(){ u = uv; vec4 q = modelMatrix * vec4(position, 1.); p = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec2 u; varying vec3 p; uniform float t, r; uniform sampler2D tx; ${UNI}${LEIS}
      void main(){ float d = distance(p, cameraPosition), k = max(1., floor(r * 6.2832 / 9.)); float g = texture2D(tx, vec2(u.x * k, p.y / 9. - t * .07)).r;
        float linhas = smoothstep(.75, 1., sin(p.y * 1.6 - t * 1.3) * .5 + .5), pe = exp(-max(p.y, 0.) * .06);
        float a = (.1 + .34 * g * smoothstep(70., 12., d) + .1 * linhas) * (.25 + pe) * mix(.55, 1., smoothstep(160., 20., d)) * smoothstep(110., 30., p.y);
        gl_FragColor = vec4(leis(mix(vec3(.55, .12, 1.), vec3(1., .22, .62), pe * .7 + g * .3), p, 0.), a * (1. - uApaga) * (1. - uEscuro * .8)); }` })); m.frustumCulled = false; m.renderOrder = 6; return m;
}
