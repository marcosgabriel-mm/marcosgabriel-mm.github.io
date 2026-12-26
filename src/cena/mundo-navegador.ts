import { AmbientLight, DirectionalLight, Mesh, MeshPhongMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial } from 'three';
import { criarIcone } from './icones';
import type { Comuns, Vidro } from './pecas';
import type { Mundo, Quadro } from './motor';
import type { Icone } from '../dados/tipos';

const FUNDO_F = /* glsl */ `
uniform sampler2D uRuido; uniform float uTempo, uAspecto; varying vec2 vUv;
void main() {
  vec2 p = (vUv - .5) * vec2(uAspecto, 1.);
  float a = texture2D(uRuido, p * .22 + vec2(uTempo * .005, uTempo * .003)).r;
  float b = texture2D(uRuido, p * .4 - vec2(uTempo * .004, 0.) + a * .2).r;
  float onda = smoothstep(.25, .85, a * .6 + b * .5);
  vec3 cor = mix(vec3(.2, .225, .27), vec3(.52, .555, .6), onda * .75 + .12);
  cor *= mix(.62, 1.08, smoothstep(.0, .75, vUv.y)) * (1. - dot(p, p) * .22);
  gl_FragColor = vec4(cor, 1.);
}`;

/** Onde cada ícone fica, em pixels. Quem manda no lugar é a grade do HTML: assim a rolagem e o toque são os do navegador. */
export interface Vaga { x: number; y: number; lado: number }

export class MundoNavegador implements Mundo {
  readonly cena = new Scene();
  readonly sobre = new Scene();
  readonly camera = new OrthographicCamera(0, 1, 1, 0, -2000, 2000);
  readonly vidros: Vidro[] = [];
  memoria = 0;
  desfoque = 0;
  preto = 1;
  vagas: Vaga[] = [];
  /** topo e base da grade na tela: fora dela o ícone encolhe, para não passar por cima do rodapé */
  faixa: [number, number] = [0, 1e5];
  private fundo: ShaderMaterial;
  private icones: Mesh[];
  private escala: number[];
  private giro: number[];
  private alt = 1;
  private t0 = 0;

  constructor(comuns: Comuns, icones: Icone[]) {
    this.fundo = new ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
      fragmentShader: FUNDO_F, depthTest: false, depthWrite: false,
      uniforms: { uRuido: comuns.uRuido, uTempo: comuns.uTempo, uAspecto: { value: 1 } },
    });
    const m = new Mesh(new PlaneGeometry(2, 2), this.fundo);
    m.frustumCulled = false;
    m.renderOrder = -1;
    this.cena.add(m);
    const mat = new MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 46, specular: 0x5a6070 });
    this.icones = icones.map((i) => new Mesh(criarIcone(i), mat));
    this.escala = icones.map(() => 0);
    this.giro = icones.map((_, i) => i * 0.7);
    this.cena.add(...this.icones);
    const sol = new DirectionalLight(0xfff6ea, 2.1);
    sol.position.set(-0.5, 0.9, 1);
    const azul = new DirectionalLight(0x6f9bff, 0.55);
    azul.position.set(1, -0.4, 0.4);
    this.cena.add(sol, azul, new AmbientLight(0xd8deea, 1.05));
  }

  redimensionar(aspecto: number, larg: number, alt: number) {
    this.alt = alt;
    this.camera.right = larg;
    this.camera.top = alt;
    this.camera.updateProjectionMatrix();
    this.fundo.uniforms.uAspecto.value = aspecto;
  }

  entrar() {
    this.t0 = 0;
    this.escala.fill(0);
  }

  atualizar(q: Quadro) {
    this.t0 += q.dt;
    this.preto += (0 - this.preto) * (1 - Math.exp(-q.dt * 6));
    this.icones.forEach((m, i) => {
      const v = this.vagas[i];
      m.visible = !!v && v.y > this.faixa[0] && v.y < this.faixa[1];
      if (!v) return;
      const eu = i === q.foco;
      // entram um depois do outro, como os saves carregando
      const alvo = this.t0 < 0.12 + i * 0.045 ? 0 : v.lado * (eu ? 0.37 : 0.27);
      const folga = Math.min(1, Math.max(0, Math.min(v.y - this.faixa[0], this.faixa[1] - v.y) / (v.lado * 0.45)));
      this.escala[i] += (alvo - this.escala[i]) * (1 - Math.exp(-q.dt * 11));
      this.giro[i] += q.dt * (eu ? 1.5 : 0.35);
      m.position.set(v.x, this.alt - v.y + (eu ? Math.sin(q.t * 2.4) * v.lado * 0.03 : 0), 0);
      m.rotation.set(0.32 + (eu ? Math.sin(q.t * 1.3) * 0.12 : 0), eu ? this.giro[i] : Math.sin(this.giro[i]) * 0.6, 0);
      m.scale.setScalar(Math.max(0.001, this.escala[i] * folga));
    });
  }
}
