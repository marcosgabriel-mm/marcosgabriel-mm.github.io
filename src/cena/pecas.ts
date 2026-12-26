/** Peças que mais de um mundo usa: vidro, luzes com rastro e névoa. */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, FrontSide, Mesh, ShaderMaterial, Vector2,
  type IUniform, type Texture,
} from 'three';

/** Uniformes que o motor mantém em dia para todos. */
export interface Comuns {
  uTempo: IUniform<number>;
  uTela: IUniform<Texture | null>;
  uProfundidade: IUniform<Texture | null>;
  uTam: IUniform<Vector2>;
  uRuido: IUniform<Texture>;
  uParede: IUniform<Texture>;
}

const VIDRO_V = /* glsl */ `
varying vec3 vN; varying vec3 vP; varying vec4 vT; varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 p = modelMatrix * vec4(position, 1.);
  vP = p.xyz;
  vT = gl_Position = projectionMatrix * viewMatrix * p;
}`;

const VIDRO_F = /* glsl */ `
uniform sampler2D uTela, uRuido, uParede;
uniform vec3 uTinta; uniform float uTempo, uLado, uBrilho, uPeso, uDesvio;
varying vec3 vN; varying vec3 vP; varying vec4 vT; varying vec2 vUv;
void main() {
  vec3 n = normalize(vN) * uLado;
  vec3 v = normalize(cameraPosition - vP);
  vec3 nv = mat3(viewMatrix) * n;
  vec2 st = vT.xy / vT.w * .5 + .5;
  vec3 fundo = texture2D(uTela, st + nv.xy * uDesvio * (uLado > 0. ? 1. : -.6)).rgb;
  vec3 r = reflect(-v, n);
  // dois ruídos que deslizam em sentidos opostos fazem o reflexo cintilar
  float m1 = texture2D(uRuido, vUv * .5 + uTempo * .011).r;
  float m2 = texture2D(uRuido, vUv * .5 - uTempo * .009 + .37).r;
  float ref = texture2D(uParede, r.xy * .28 + r.z * .11 + .5).r;
  float mancha = smoothstep(.38, .78, m1) * .75 + smoothstep(.42, .8, m2) * .55;
  float f = 1. - abs(dot(n, v));
  vec2 b = min(vUv, 1. - vUv);
  float quina = 1. - smoothstep(.0, .035, min(b.x, b.y));
  vec3 cor = fundo * mix(vec3(1.), uTinta * 1.55, .62);
  cor += uTinta * (ref * mancha * .5 + f * f * .42 + quina * .3) * uBrilho;
  gl_FragColor = vec4(mix(texture2D(uTela, st).rgb, cor, uPeso), 1.);
}`;

/** Um par de malhas: as costas vão para uma cópia da tela, e a frente refrata essa cópia. */
export class Vidro {
  readonly costas: Mesh;
  readonly frente: Mesh;
  readonly u: { uTinta: IUniform<Color>; uBrilho: IUniform<number>; uPeso: IUniform<number>; uDesvio: IUniform<number> };
  constructor(geo: BufferGeometry, comuns: Comuns, tinta: number, desvio = 0.05) {
    this.u = { uTinta: { value: new Color(tinta) }, uBrilho: { value: 1 }, uPeso: { value: 1 }, uDesvio: { value: desvio } };
    const material = (lado: number) =>
      new ShaderMaterial({
        vertexShader: VIDRO_V, fragmentShader: VIDRO_F, side: lado > 0 ? FrontSide : BackSide, depthTest: false, depthWrite: false, transparent: true,
        uniforms: { ...this.u, uLado: { value: lado }, uTela: comuns.uTela, uRuido: comuns.uRuido, uParede: comuns.uParede, uTempo: comuns.uTempo },
      });
    this.frente = new Mesh(geo, material(1));
    this.costas = new Mesh(geo, material(-1));
    this.costas.matrixAutoUpdate = false;
  }
  /** a malha das costas copia a posição da frente */
  alinhar() {
    this.frente.updateMatrix();
    this.costas.matrix.copy(this.frente.matrix);
    this.costas.matrixWorldNeedsUpdate = true;
    this.costas.position.copy(this.frente.position);
    this.costas.visible = this.frente.visible = this.u.uPeso.value > 0.004;
  }
}

const LUZ_COMUM = /* glsl */ `
uniform float uTempo, uAspecto, uGrossura; uniform vec3 uCentro, uEscala; uniform float uForma;
#ifdef ANEL
// sete luzes que giram juntas e, de tempos em tempos, abrem e fecham a roda
vec3 caminho(float i, float t) {
  float a = t * 1.15 + i * .8976 + sin(t * .31 + i) * .22;
  float abre = .5 + .5 * sin(t * .23);
  float r = mix(8.6, 5.2 + 3.4 * sin(i * 2.4 + t * .7), abre);
  return vec3(cos(a) * r, sin(a) * r, sin(a * 2. + i * 1.7) * 3.2 * abre);
}
#else
// as mesmas curvas da abertura: cada luz com a sua frequência
vec3 caminho(float i, float t) {
  float f = t * 60. + 4200.;
  float a = (f + 17. * i) * (i + 10.) * .001;
  float b = (f + 15. * i) * (i + 10.) * .0005;
  return vec3((10. - i) * cos(a), 12. * cos(a), (i + 3.) * sin(b));
}
#endif
vec4 naTela(float i, float t) { return projectionMatrix * viewMatrix * vec4(uCentro + caminho(i, t) * uEscala, 1.); }
`;

const LUZ_V = /* glsl */ `
attribute vec2 aCanto; attribute float aLuz; attribute float aResto; attribute vec3 aCor;
varying vec2 vC; varying vec3 vCor; varying float vResto; varying vec4 vT;
${LUZ_COMUM}
void main() {
  vCor = aCor; vResto = aResto; vC = aCanto;
  if (aResto < 0.) { // o brilho
    vec4 p = naTela(aLuz, uTempo);
    p.xy += aCanto * vec2(1. / uAspecto, 1.) * uGrossura * 22. * p.w;
    vT = gl_Position = p;
  } else { // o rastro, uma fita virada para a câmera
    float t = uTempo - aResto * RASTRO;
    vec4 a = naTela(aLuz, t), b = naTela(aLuz, t - .03);
    vec2 d = (a.xy / a.w - b.xy / b.w) * vec2(uAspecto, 1.);
    d = length(d) > 1e-5 ? normalize(d) : vec2(1., 0.);
    a.xy += vec2(-d.y / uAspecto, d.x) * aCanto.y * uGrossura * (1. - aResto * .7) * .62 * a.w;
    vT = gl_Position = a;
  }
}`;

const LUZ_F = /* glsl */ `
uniform float uPeso; uniform sampler2D uProfundidade; uniform float uSolida;
varying vec2 vC; varying vec3 vCor; varying float vResto; varying vec4 vT;
void main() {
  vec3 ndc = vT.xyz / vT.w * .5 + .5;
  if (uSolida > .5 && texture2D(uProfundidade, ndc.xy).r < ndc.z) discard;
  vec3 c;
  if (vResto < 0.) {
    float d = length(vC);
    float halo = pow(max(0., 1. - d), 2.6) * .85;
    float miolo = smoothstep(.13, .05, d);
    c = vCor * halo + (vCor * .4 + .75) * miolo;
  } else c = vCor * pow(1. - vResto, 1.7) * .75 * (1. - abs(vC.y) * .6);
  gl_FragColor = vec4(c * uPeso, 1.);
}`;

export interface Luzes {
  malha: Mesh;
  u: Record<'uPeso' | 'uGrossura' | 'uAspecto' | 'uSolida', IUniform<number>> & Record<'uCentro' | 'uEscala', IUniform<{ x: number; y: number; z: number }>>;
}

/** Posição e rastro saem do tempo, no próprio shader: nada é recalculado na CPU por quadro. */
export function criarLuzes(cores: number[], comuns: Comuns, anel: boolean, rastro: number, centro: { x: number; y: number; z: number }, escala: { x: number; y: number; z: number }): Luzes {
  const N = 72;
  const canto: number[] = [], luz: number[] = [], resto: number[] = [], cor: number[] = [], ind: number[] = [];
  const c = new Color();
  cores.forEach((h, i) => {
    c.set(h);
    const poe = (x: number, y: number, r: number) => {
      canto.push(x, y); luz.push(i); resto.push(r); cor.push(c.r, c.g, c.b);
      return luz.length - 1;
    };
    let ant: [number, number] | null = null;
    for (let k = 0; k <= N; k++) {
      const par: [number, number] = [poe(0, -1, k / N), poe(0, 1, k / N)];
      if (ant) ind.push(ant[0], ant[1], par[0], par[0], ant[1], par[1]);
      ant = par;
    }
    const q = [poe(-1, -1, -1), poe(1, -1, -1), poe(1, 1, -1), poe(-1, 1, -1)];
    ind.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(luz.length * 3), 3));
  g.setAttribute('aCanto', new BufferAttribute(new Float32Array(canto), 2));
  g.setAttribute('aLuz', new BufferAttribute(new Float32Array(luz), 1));
  g.setAttribute('aResto', new BufferAttribute(new Float32Array(resto), 1));
  g.setAttribute('aCor', new BufferAttribute(new Float32Array(cor), 3));
  g.setIndex(ind);
  const u: Luzes['u'] = {
    uPeso: { value: 1 }, uGrossura: { value: 0.004 }, uAspecto: { value: 1 }, uSolida: { value: 0 },
    uCentro: { value: centro }, uEscala: { value: escala },
  };
  const malha = new Mesh(g, new ShaderMaterial({
    defines: { RASTRO: rastro.toFixed(2), ...(anel ? { ANEL: '' } : {}) },
    vertexShader: LUZ_V, fragmentShader: LUZ_F, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: 2,
    uniforms: { ...u, uForma: { value: 0 }, uTempo: comuns.uTempo, uProfundidade: comuns.uProfundidade },
  }));
  malha.frustumCulled = false;
  return { malha, u };
}
