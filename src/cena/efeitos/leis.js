// `tratar`: faz um material qualquer obedecer às leis visuais (tempo, dimensão, domínio, ar, luz dos poderes).
import { U, UNI, LEIS } from './glsl.js';
/* livre: { value } 1 = não é atingido pelo tempo parado, apagado etc.
   fura: abre um buraco pontilhado quando fica entre a câmera e quem se controla. true ou o raio do buraco (m).
   vulto: { value } 1 = só uma sombra transparente. */
export function tratar(mat, { livre: dado, fura = false, vulto = null } = {}) {
  const livre = dado || { value: 0 }, corpo = dado && !fura ? 1 : 0, tem = k => Object.prototype.hasOwnProperty.call(mat, k), antes = tem('onBeforeCompile') ? mat.onBeforeCompile : null, chaveAntes = tem('customProgramCacheKey') ? mat.customProgramCacheKey() : '';
  const R = fura === true ? 1.25 : +fura || 0, basico = mat.isMeshBasicMaterial; mat.fog = false;
  mat.onBeforeCompile = (s, r) => {
    antes?.(s, r); Object.assign(s.uniforms, U, { uLivre: livre }, vulto ? { uVulto: vulto } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoE; uniform float uEstica; uniform vec3 uAlvo;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 mundoE = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        mundoE = batchingMatrix * mundoE;
      #endif
      #ifdef USE_INSTANCING
        mundoE = instanceMatrix * mundoE;
      #endif
      vMundoE = (modelMatrix * mundoE).xyz;
      ${dado ? '' : `if (uEstica > 0.) { vec4 q = viewMatrix * vec4(vMundoE, 1.); float a = max(0., (viewMatrix * vec4(uAlvo, 1.)).z - q.z); q.z -= a * uEstica; gl_Position = projectionMatrix * q; }`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundoE; uniform float uLivre; ${vulto ? 'uniform float uVulto;' : ''}${UNI}${LEIS}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${R ? `if (uFura > 0.) { vec3 ate = uAlvo - cameraPosition; float l = length(ate); ate /= l; vec3 q = vMundoE - cameraPosition; float f = dot(q, ate);
        if (f < l - .55 && f > -.2 && smoothstep(${(R * .55).toFixed(2)}, ${R.toFixed(2)}, length(q - ate * f)) * 1.02 < pontos(gl_FragCoord.xy) * uFura) discard; }` : ''}
      ${vulto ? 'if (uVulto > .5 && pontos(gl_FragCoord.xy) > .42) discard;' : ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { vec3 c = gl_FragColor.rgb; ${vulto ? 'if (uVulto > .5) c = vec3(.012, .010, .03) + .03 * dot(c, vec3(.33));' : ''}
        vec3 lz = luzes(diffuseColor.rgb, vMundoE, normalize(cross(dFdx(vMundoE), dFdy(vMundoE)))); c += lz * (1. - uEscuro);
        ${dado ? '' : 'if (uDominio.w > 0. && uAbre < .85) { if (pontos(gl_FragCoord.xy) < smoothstep(.35, .85, uAbre)) discard; c += vec3(.35, .55, 1.) * uAbre * .5; } else if (uDominio.w > 1e3) discard; else if (uDominio.w > 0.) { vec3 dm = dirDe(vMundoE); float pe = length(vMundoE.xz - uAlvo.xz), on = exp(-pe * .55) * smoothstep(.8, 1., sin(pe * 9. - uT * 3.)) * step(vMundoE.y, uAlvo.y); c = dominioV(dm, normalize(uAlvo - cameraPosition)) + vec3(.25, .55, 1.) * on * .35; } else'} c = nevoa(c, vMundoE);
        gl_FragColor.rgb = leis2(c, vMundoE, uLivre, ${corpo}.) + lz * uEscuro${dado ? '' : ' + (uDominio.w > 0. ? vec3(0.) : valas(vMundoE))'}; }`)
      .replace('#include <fog_fragment>', '');
  };
  mat.customProgramCacheKey = () => chaveAntes + '|ef' + R + (vulto ? 'v' : '') + (basico ? 'b' : '') + corpo + (dado ? 'd' : ''); mat.needsUpdate = true; return mat;
}
