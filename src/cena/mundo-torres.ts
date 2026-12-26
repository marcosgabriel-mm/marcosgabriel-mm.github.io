import {
  AdditiveBlending, BoxGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry,
  Raycaster, Scene, ShaderMaterial, Vector2, Vector3,
} from 'three';
import { ALTURA_MAX, LADO, distribuir, sorteio, type Cidade } from './cidade';
import { Vidro, criarLuzes, type Comuns, type Luzes } from './pecas';
import type { Mundo, Quadro } from './motor';

const TORRE_V = /* glsl */ `
attribute float aLuz, aFoco, aBalanco, aAltura; attribute vec2 aUv;
uniform float uTempo, uAfunda;
varying vec2 vUv; varying vec3 vN; varying float vY, vLuz, vFoco, vDist; varying vec3 vL;
void main() {
  vec3 p = position;
  float alt = mix(mix(1., .3, uAfunda), 1., aFoco);
  float g = sin(uTempo * 1.05 + aLuz * 20.) * .17 * aBalanco;
  mat2 r = mat2(cos(g), -sin(g), sin(g), cos(g));
  p.xz = r * p.xz;
  vN = normal; vN.xz = r * vN.xz;
  vL = position;
  vY = p.y; vLuz = aLuz; vFoco = aFoco;
  // a mesma placa do topo desce pelos lados sem esticar
  vUv = (abs(normal.y) > .5 ? uv : vec2(uv.x, (uv.y - 1.) * aAltura * alt / ${LADO.toFixed(1)})) * .235 + aUv;
  p.y *= alt;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const TORRE_F = /* glsl */ `
uniform sampler2D uParede; uniform float uTempo, uEscolha, uLonge, uAlto; uniform vec3 uApagada;
varying vec2 vUv; varying vec3 vN; varying float vY, vLuz, vFoco, vDist; varying vec3 vL;
void main() {
  vec3 tx = texture2D(uParede, vUv).rgb;
  tx = mix(tx, tx * tx * 1.15, .45);
  float topo = step(.5, vN.y);
  float lado = abs(vN.x) * .46 + max(vN.z, 0.) * .78 + max(-vN.z, 0.) * .58;
  // cada torre some no escuro em direção ao chão
  float queda = mix(pow(clamp(vY, 0., 1.), mix(1.5, 1.05, uAlto)), 1., topo);
  float l = mix(lado, 1.22, topo) * queda * vLuz;
  vec3 cor = tx * l * mix(vec3(.86, .9, 1.), vec3(.66, .76, 1.), uAlto * .55 * (1. - topo));
  cor *= mix(vec3(1.), mix(uApagada, vec3(1.12), vFoco), uEscolha);
  vec2 q = topo > .5 ? abs(vL.xz) * 2. : vec2(abs(vN.x) > .5 ? abs(vL.z) * 2. : abs(vL.x) * 2., vY > .985 ? 1. : 0.);
  float quina = smoothstep(.9, 1., max(q.x, q.y));
  float pulso = .75 + .25 * sin(uTempo * 2.6);
  cor += vec3(.16, .5, 1.) * vFoco * uEscolha * (quina * 1.1 * pulso + .13) * queda;
  float nev = smoothstep(uLonge * .72, uLonge * 1.75, vDist);
  cor = mix(cor, vec3(.012, .02, .07), nev * .92);
  gl_FragColor = vec4(cor, 1.);
}`;

const NEVOA_V = /* glsl */ `
varying vec2 vP; varying vec4 vT; varying float vZ;
void main() { vP = position.xy; vec4 m = modelViewMatrix * vec4(position, 1.); vZ = -m.z; vT = gl_Position = projectionMatrix * m; }`;
const NEVOA_F = /* glsl */ `
uniform sampler2D uRuido, uProfundidade; uniform float uTempo, uI, uPeso, uAlto, uSolida, uPerto, uFim;
varying vec2 vP; varying vec4 vT; varying float vZ;
float metros(float d) { return uPerto * uFim / (uFim - d * (uFim - uPerto)); }
void main() {
  vec2 p = vP * vec2(1., 1.25);
  float d = length(p - vec2(-3., 2.));
  float c = clamp(1. - d / mix(38., 74., uAlto), 0., 1.);
  vec2 s = vec2(uTempo * .0035 * (3. + uI), uTempo * .0016 * (uI - 2.));
  float n = texture2D(uRuido, vP * (.0052 + uI * .0011) + s + uI * .31).r;
  float m = texture2D(uRuido, vP * .013 - s * 1.7 + uI * .17).r;
  float v = smoothstep(.34, .92, n * .72 + m * .4) * c * c;
  vec2 st = vT.xy / vT.w * .5 + .5;
  v *= mix(1., smoothstep(0., 9., metros(texture2D(uProfundidade, st).r) - vZ), uSolida);
  gl_FragColor = vec4(vec3(.25, .4, 1.) * v * uPeso, 1.);
}`;

/** Câmera em coordenadas esféricas: olhar de cima a pino e girar são o mesmo cálculo que orbitar. */
interface Pose { az: number; el: number; dist: number; x: number; y: number; z: number; desvio: number }

/** Quando o acorde já tocou por inteiro e a gravação solta o vento do mergulho. */
export const MERGULHO = 6.4;
export const FIM_BOOT = 8.6;

export class MundoTorres implements Mundo {
  readonly cena = new Scene();
  readonly sobre = new Scene();
  readonly camera = new PerspectiveCamera(20, 1, 6, 520);
  readonly vidros: Vidro[] = [];
  memoria = 0;
  desfoque = 0;
  preto = 1;
  readonly ceu = new Color(0);
  readonly cidade: Cidade;
  private malha: InstancedMesh;
  private mat: ShaderMaterial;
  private foco: InstancedBufferAttribute;
  private nevoas: Mesh[] = [];
  private luzes: Luzes;
  private pose: Pose = { az: 0, el: Math.PI / 2, dist: 118, x: 0, y: ALTURA_MAX, z: 0, desvio: 0 };
  private giro = 0;
  private escolha = 0;
  private alto = 0;
  private aspecto = 1;
  private raio = new Raycaster();
  private v = new Vector3();
  private m = new Matrix4();
  private r = new Vector3();
  private u = new Vector3();
  private f = new Vector3();
  private desdeBoot = 0;

  constructor(comuns: Comuns, commits: number[]) {
    this.cidade = distribuir(commits);
    const { torres } = this.cidade;
    const g = new BoxGeometry(1, 1, 1);
    g.translate(0, 0.5, 0);
    const poe = (n: string, t: number, f: (i: number) => number[]) => {
      const a = new InstancedBufferAttribute(new Float32Array(torres.length * t), t);
      torres.forEach((_, i) => a.set(f(i), i * t));
      g.setAttribute(n, a);
      return a;
    };
    poe('aLuz', 1, (i) => [torres[i].luz]);
    poe('aBalanco', 1, (i) => [torres[i].crescendo ? 1 : 0]);
    poe('aAltura', 1, (i) => [torres[i].altura]);
    poe('aUv', 2, (i) => [Math.floor(sorteio(i, 3) * 4) / 4 + 0.007, Math.floor(sorteio(i, 9) * 4) / 4 + 0.007]);
    this.foco = poe('aFoco', 1, () => [0]);
    this.foco.setUsage(DynamicDrawUsage);
    this.mat = new ShaderMaterial({
      vertexShader: TORRE_V, fragmentShader: TORRE_F,
      uniforms: { uParede: comuns.uParede, uTempo: comuns.uTempo, uEscolha: { value: 0 }, uLonge: { value: 160 }, uAlto: { value: 0 }, uAfunda: { value: 0 }, uApagada: { value: new Vector3(0.46, 0.54, 0.86) } },
    });
    this.malha = new InstancedMesh(g, this.mat, torres.length);
    torres.forEach((t, i) => this.malha.setMatrixAt(i, this.m.makeScale(LADO, t.altura, LADO).setPosition(t.x, 0, t.z)));
    this.malha.computeBoundingSphere();
    this.cena.add(this.malha);

    const plano = new PlaneGeometry(190, 150);
    for (let i = 0; i < 5; i++) {
      const n = new Mesh(plano, new ShaderMaterial({
        vertexShader: NEVOA_V, fragmentShader: NEVOA_F, blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: 2,
        uniforms: {
          uRuido: comuns.uRuido, uProfundidade: comuns.uProfundidade, uTempo: comuns.uTempo, uI: { value: i }, uPeso: { value: 0.2 }, uAlto: { value: 0 },
          uSolida: { value: 0 }, uPerto: { value: this.camera.near }, uFim: { value: this.camera.far },
        },
      }));
      n.rotation.x = -Math.PI / 2;
      this.nevoas.push(n);
      this.sobre.add(n);
    }

    this.luzes = criarLuzes([0x4dff1a, 0xff3a78, 0xff2a1a, 0x8a4dff], comuns, false, 1.5, { x: 0, y: ALTURA_MAX + 25, z: 0 }, { x: 1.4, y: 1, z: 1.4 });
    this.sobre.add(this.luzes.malha);

    const cubo = new BoxGeometry(4.6, 4.6, 4.6);
    ([[-15.4, 25, -7.6, 0.95], [14.8, 28, -7.2, 0.82], [-3, 24, -2.4, 0.6], [-13.4, 29, 7.4, 0.9], [15.6, 22, 7.2, 0.6]] as const).forEach(([x, y, z, s], i) => {
      const v = new Vidro(cubo, comuns, 0x7476b4, 0.055);
      v.frente.position.set(x, ALTURA_MAX + y, z);
      v.frente.scale.setScalar(s);
      v.frente.rotation.set(i * 1.3, i * 0.7, i * 2.1);
      this.vidros.push(v);
    });
  }

  get tempoBoot() {
    return this.desdeBoot;
  }

  redimensionar(aspecto: number) {
    this.aspecto = aspecto;
    this.camera.aspect = aspecto;
    this.luzes.u.uAspecto.value = aspecto;
  }

  entrar(tela: string) {
    this.desdeBoot = 0;
    if (tela === 'boot') {
      Object.assign(this.pose, { el: Math.PI / 2, x: 0, z: 0, y: ALTURA_MAX, desvio: 0 });
      this.alto = 0;
      this.escolha = 0;
    } else {
      // chega de longe e de cima, já virada para a cidade
      Object.assign(this.pose, { az: 0.5, el: 1.05, dist: 330, x: 0, z: 0, y: 30, desvio: 0 });
      this.alto = 1;
    }
  }

  atualizar(q: Quadro) {
    const { dt, tela } = q;
    const boot = tela === 'boot';
    const p = this.pose;
    const empe = this.aspecto < 0.9;
    if (boot) {
      const t = (this.desdeBoot += dt);
      const mg = Math.max(0, t - MERGULHO);
      // deriva lenta e, no mergulho, aceleração constante: os números são os da abertura, em segundos
      p.dist = (empe ? 94 : 73) - 1.8 * t - 10 * mg * mg;
      p.az = -0.12 + 0.05 * t + 0.34 * mg * mg + (empe ? Math.PI / 2 : 0);
      this.memoria = 0.6;
      this.desfoque = Math.min(1, Math.max(0, (mg - 1) * 0.9));
      this.preto = Math.max(1 - Math.min(1, t / 0.5), Math.min(1, Math.max(0, (mg - 1.35) / 0.75)));
    } else {
      const focado = tela === 'projeto' || q.escolhendo;
      const b = this.cidade.bairros[q.foco];
      const perto = tela === 'projeto';
      this.giro += dt * (perto ? 0.05 : focado ? 0.02 : 0.045);
      // a cidade gira até o bairro escolhido ficar na frente: projeto pequeno não some atrás dos grandes
      const frente = Math.atan2(b.x, b.z) + Math.sin(this.giro * 3) * 0.16;
      const volta = Math.PI * 2;
      const alvo: Pose = {
        az: focado ? p.az + ((((frente - p.az + Math.PI) % volta) + volta) % volta) - Math.PI + q.mouse.x * 0.14 : 0.5 + Math.sin(this.giro) * 0.62 + q.mouse.x * 0.14,
        el: (perto ? 0.42 : 0.5) - q.mouse.y * 0.07,
        dist: (perto ? 84 + b.altura * 0.95 : focado ? 226 : 240) * (empe ? 1.05 : 1),
        x: focado ? b.x * (perto ? 1 : 0.45) : 0,
        z: focado ? b.z * (perto ? 1 : 0.45) : 0,
        y: perto ? b.altura * 0.66 : 31,
        desvio: perto ? 1 : 0,
      };
      const k = 1 - Math.exp(-dt * (perto ? 2.6 : 2.2));
      (Object.keys(alvo) as (keyof Pose)[]).forEach((c) => (p[c] += (alvo[c] - p[c]) * k));
      this.memoria = 0.35;
      this.desfoque *= Math.exp(-dt * 6);
      this.preto += (0 - this.preto) * (1 - Math.exp(-dt * 5));
    }

    // de cima, o ângulo é aberto para as laterais das torres aparecerem. De lado, fecha como uma teleobjetiva
    const largo = (2 * Math.atan(Math.tan(((boot ? 46 : 35) * Math.PI) / 360) / this.aspecto) * 180) / Math.PI;
    this.camera.fov = Math.min(boot ? 48 : 38, Math.max(boot ? 26 : 20, largo));
    this.f.set(-Math.sin(p.az) * Math.cos(p.el), -Math.sin(p.el), -Math.cos(p.az) * Math.cos(p.el));
    this.r.set(Math.cos(p.az), 0, -Math.sin(p.az));
    this.u.crossVectors(this.r, this.f);
    this.camera.position.set(p.x, p.y, p.z).addScaledVector(this.f, -p.dist);
    this.m.makeBasis(this.r, this.u, this.v.copy(this.f).negate());
    this.camera.quaternion.setFromRotationMatrix(this.m);
    // com o painel aberto, o projeto fica na metade livre da tela
    const w = 1000 * this.aspecto;
    this.camera.setViewOffset(w, 1000, empe ? 0 : p.desvio * w * 0.2, empe ? p.desvio * 230 : 0, w, 1000);

    this.alto += ((boot ? 0 : 1) - this.alto) * (1 - Math.exp(-dt * 4));
    this.escolha += ((!boot && (tela === 'projeto' || q.escolhendo) ? 1 : 0) - this.escolha) * (1 - Math.exp(-dt * 6));
    this.mat.uniforms.uAlto.value = this.alto;
    this.ceu.setRGB(0.008 * this.alto, 0.014 * this.alto, 0.052 * this.alto);
    this.mat.uniforms.uEscolha.value = this.escolha;
    const ap = this.mat.uniforms.uApagada.value as Vector3;
    ap.lerp(this.v.set(0.46, 0.54, 0.86).multiplyScalar(tela === 'projeto' ? 0.6 : 1), 1 - Math.exp(-dt * 4));
    this.mat.uniforms.uAfunda.value += ((tela === 'projeto' ? 1 : 0) - this.mat.uniforms.uAfunda.value) * (1 - Math.exp(-dt * 3.5));
    this.mat.uniforms.uLonge.value = boot ? 170 : p.dist;
    const kf = 1 - Math.exp(-dt * 9);
    this.cidade.torres.forEach((t, i) => (this.foco.array[i] += ((t.projeto === q.foco ? 1 : 0) - this.foco.array[i]) * kf));
    this.foco.needsUpdate = true;

    this.nevoas.forEach((n, i) => {
      n.position.y = boot ? ALTURA_MAX + 14 - i * 5 : 1.5 + i * 3.4;
      const un = (n.material as ShaderMaterial).uniforms;
      un.uPeso.value = boot ? 0.34 + q.som * 0.14 : 0.3 - i * 0.035;
      un.uAlto.value = this.alto;
      un.uSolida.value = boot ? 0 : 1;
    });

    const L = this.luzes.u;
    L.uPeso.value = boot ? 1 - Math.min(1, Math.max(0, this.desdeBoot - MERGULHO - 1.2) * 3) : 0.8;
    L.uGrossura.value = boot ? 0.0034 : 0.0024;
    L.uSolida.value = boot ? 0 : 1;
    L.uCentro.value.y = boot ? ALTURA_MAX + 25 : 34;
    L.uEscala.value.x = L.uEscala.value.z = boot ? 1.4 : 3;
    L.uEscala.value.y = boot ? 1 : 1.1;

    this.vidros.forEach((v, i) => {
      v.u.uPeso.value = boot ? Math.min(1, this.desdeBoot * 1.4) * (1 - Math.min(1, Math.max(0, this.desdeBoot - MERGULHO - 1.5) * 4)) : 0;
      v.u.uBrilho.value = 1 + q.som * 0.6;
      const o = v.frente.rotation;
      o.x += dt * (0.1 + i * 0.021);
      o.y += dt * (0.16 - i * 0.019);
      o.z += dt * (0.07 + i * 0.013);
      v.alinhar();
    });
  }

  /** projeto da torre sob o ponteiro, ou -1 */
  apontar(ndc: Vector2): number {
    this.camera.updateMatrixWorld();
    this.raio.setFromCamera(ndc, this.camera);
    const h = this.raio.intersectObject(this.malha, false)[0];
    return h?.instanceId === undefined ? -1 : this.cidade.torres[h.instanceId].projeto;
  }

  /** topo da torre principal do projeto, em pixels da tela */
  ancora(i: number, larg: number, alt: number): { x: number; y: number } {
    const b = this.cidade.bairros[i];
    this.v.set(b.tx, b.altura + 1.5, b.tz).project(this.camera);
    return { x: (this.v.x * 0.5 + 0.5) * larg, y: (0.5 - this.v.y * 0.5) * alt };
  }
}
