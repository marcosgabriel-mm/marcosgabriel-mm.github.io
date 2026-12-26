import { CylinderGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3 } from 'three';
import { Vidro, criarLuzes, type Comuns, type Luzes } from './pecas';
import type { Mundo, Quadro } from './motor';

const FUNDO_V = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }`;
const FUNDO_F = /* glsl */ `
uniform sampler2D uRuido; uniform float uTempo, uAspecto, uDia, uVermelho, uSom; uniform vec2 uFoco;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - uFoco) * vec2(uAspecto, 1.);
  float d = length(p);
  float a = texture2D(uRuido, p * .34 + vec2(uTempo * .006, uTempo * -.004)).r;
  float b = texture2D(uRuido, p * .21 - vec2(uTempo * .004, uTempo * .003) + a * .13 + .4).r;
  float f = smoothstep(.3, .95, a * .55 + b * .6);
  vec3 noite = vec3(.045, .09, .34), dia = vec3(.06, .2, .38);
  vec3 cor = mix(noite, dia, uDia) * f * (1.25 + uSom * .5) * exp(-d * 1.7);
  cor += mix(vec3(.02, .035, .13), vec3(.02, .07, .14), uDia) * exp(-d * 1.1);
  vec3 rubro = vec3(.62, .02, .015) * (.28 + f * 1.15) * exp(-d * d * 1.15) + vec3(.09, 0., 0.);
  gl_FragColor = vec4(mix(cor, rubro, uVermelho), 1.);
}`;

/** Pose da câmera em cada tela: o relógio fica sempre do lado livre do texto. */
const POSES: Record<string, { x: number; y: number; z: number; giro: number; desfoque: number; peso: number }> = {
  menu: { x: 11.4, y: 0, z: 57, giro: 0, desfoque: 0, peso: 1 },
  sobre: { x: 25, y: -5, z: 40, giro: 0.45, desfoque: 0.32, peso: 0.7 },
  contato: { x: 19, y: 4, z: 36, giro: 0.3, desfoque: 0.12, peso: 0.9 },
  config: { x: 19, y: -6, z: 30, giro: 0.55, desfoque: 0.3, peso: 0.85 },
  versao: { x: 20, y: 7, z: 32, giro: 0.35, desfoque: 0.4, peso: 0.6 },
  vermelha: { x: 0, y: 0, z: 40, giro: 0, desfoque: 0, peso: 0 },
};

/** Menu do console: o relógio de 12 cristais marca a hora do visitante e as luzes giram por dentro. */
export class MundoRelogio implements Mundo {
  readonly cena = new Scene();
  readonly sobre = new Scene();
  readonly camera = new PerspectiveCamera(32, 1, 1, 200);
  readonly vidros: Vidro[] = [];
  memoria = 0.55;
  desfoque = 0;
  preto = 1;
  private fundo: ShaderMaterial;
  private luzes: Luzes;
  private aspecto = 1;
  /** em pé: tamanho do relógio (1 = quase metade da altura) e onde fica o centro dele, a partir do topo */
  private tamanho = 1;
  private centro = 0.3;
  private pose = { ...POSES.menu };
  private rubro = 0;
  private olhar = new Vector3();
  private fogo = 1;

  constructor(comuns: Comuns) {
    this.fundo = new ShaderMaterial({
      vertexShader: FUNDO_V, fragmentShader: FUNDO_F, depthTest: false, depthWrite: false,
      uniforms: { uRuido: comuns.uRuido, uTempo: comuns.uTempo, uAspecto: { value: 1 }, uDia: { value: 0 }, uVermelho: { value: 0 }, uSom: { value: 0 }, uFoco: { value: { x: 0.31, y: 0.5 } } },
    });
    const m = new Mesh(new PlaneGeometry(2, 2), this.fundo);
    m.frustumCulled = false;
    this.cena.add(m);
    this.luzes = criarLuzes([0x7fc4ff, 0x9ad4ff, 0x6fb0ff, 0xb4e0ff, 0x7fc4ff, 0x88c8ff, 0xa6dcff], comuns, true, 0.85, { x: 0, y: 0, z: 0 }, { x: 0.78, y: 0.78, z: 1 });
    this.luzes.u.uGrossura.value = 0.0052;
    this.sobre.add(this.luzes.malha);

    const cristal = new CylinderGeometry(0.98, 0.98, 4.2, 6, 1);
    for (let i = 0; i < 12; i++) {
      const v = new Vidro(cristal, comuns, 0x6f8fd8, 0.05);
      this.vidros.push(v);
    }
  }

  redimensionar(aspecto: number, _larg: number, alt: number) {
    this.aspecto = aspecto;
    // o menu ocupa 5 linhas em cima do rodapé (index.css). O relógio cabe no que sobra
    const livre = (alt - 84 - 5 * Math.min(56, Math.max(44, alt * 0.072))) / alt;
    this.tamanho = Math.max(0.4, Math.min(1, (livre - 0.05) / 0.47, (0.92 * aspecto) / 0.47));
    this.centro = livre / 2 + 0.01;
    this.camera.aspect = aspecto;
    this.camera.fov = aspecto < 0.9 ? 46 : 32;
    this.camera.updateProjectionMatrix();
    this.fundo.uniforms.uAspecto.value = aspecto;
    this.luzes.u.uAspecto.value = aspecto;
  }

  entrar(tela: string) {
    Object.assign(this.pose, POSES[tela] ?? POSES.menu);
    // entra vindo de perto, como o console sai do mergulho
    this.pose.z += 26;
    this.pose.giro -= 0.5;
    this.rubro = tela === 'vermelha' ? 1 : 0;
    this.fogo = this.pose.peso;
  }

  atualizar(q: Quadro) {
    const { dt } = q;
    const alvo = POSES[q.tela] ?? POSES.menu;
    const k = 1 - Math.exp(-dt * 2.4);
    const p = this.pose;
    (Object.keys(alvo) as (keyof typeof alvo)[]).forEach((c) => (p[c] += (alvo[c] - p[c]) * k));
    const empe = this.aspecto < 0.9;
    this.fogo += (alvo.peso - this.fogo) * k;
    this.desfoque = p.desfoque;
    this.preto += (0 - this.preto) * (1 - Math.exp(-dt * 3.2));

    // em pé, o relógio sobe e o texto fica embaixo
    const x = empe ? 0 : p.x;
    // tela mais quadrada precisa de distância para o anel não sair pela esquerda
    const z = p.z * (empe ? 1.18 / this.tamanho : Math.min(1.4, Math.max(1, 1.72 / this.aspecto)));
    const y = empe ? (this.centro - 0.5) * 2 * Math.tan((23 * Math.PI) / 180) * z : p.y;
    this.camera.position.set(x + Math.sin(p.giro) * z + q.mouse.x * 1.3, y + q.mouse.y * 0.9, Math.cos(p.giro) * z);
    this.camera.lookAt(this.olhar.set(x, y, 0));

    const agora = new Date();
    const s = agora.getSeconds() + agora.getMilliseconds() / 1000;
    const min = agora.getMinutes() + s / 60;
    const h = agora.getHours() % 12;
    const hora = agora.getHours() + min / 60;
    const uf = this.fundo.uniforms;
    uf.uDia.value = Math.max(0, Math.sin(((hora - 6) / 12) * Math.PI));
    this.rubro += ((q.tela === 'vermelha' ? 1 : 0) - this.rubro) * (1 - Math.exp(-dt * 6));
    uf.uVermelho.value = this.rubro;
    uf.uSom.value = q.som;
    uf.uFoco.value.x += ((empe || q.tela === 'vermelha' ? 0.5 : 0.31) - uf.uFoco.value.x) * k;
    uf.uFoco.value.y += ((empe && q.tela !== 'vermelha' ? 1 - this.centro : 0.5) - uf.uFoco.value.y) * k;

    this.luzes.u.uPeso.value = this.fogo * (0.9 + q.som * 0.5) * (1 - this.rubro);
    this.vidros.forEach((v, i) => {
      const a = Math.PI / 2 - (i / 12) * Math.PI * 2;
      const m = v.frente;
      const daHora = i === h ? 1 : 0;
      // o cristal que o ponteiro dos minutos cruza se inclina
      const perto = Math.max(0, 1 - Math.abs(((min / 5 - i + 18) % 12) - 6));
      const r = 11.4 + daHora * 0.7;
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(q.t * 0.5 + i * 0.52) * 0.8);
      m.rotation.set(0, 0, a - Math.PI / 2);
      m.rotateY(q.t * 0.35 + i * 0.4);
      m.rotateX(perto * 0.5 * Math.sin(q.t * 1.2));
      m.scale.setScalar(1 + daHora * 0.22);
      v.u.uPeso.value = Math.max(0, 1 - this.rubro * 1.4);
      v.u.uBrilho.value += (1.05 + daHora * (1.5 + Math.sin(s * Math.PI * 2) * 0.3) + perto * 0.5 + q.som * 0.4 - v.u.uBrilho.value) * k;
      v.u.uTinta.value.setRGB(0.44 + daHora * 0.2, 0.56 + daHora * 0.26, 0.85 + daHora * 0.15);
      v.alinhar();
    });
  }
}
