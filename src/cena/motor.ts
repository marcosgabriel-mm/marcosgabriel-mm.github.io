/**
 * Um único canvas para o site todo. A imagem é montada como no console:
 * cena → mistura com o quadro anterior → névoa e luzes → vidro que refrata o que já está na tela → desfoque e fade.
 */
import {
  ClampToEdgeWrapping, Color, ColorManagement, DepthTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, WebGLRenderTarget, WebGLRenderer, type Camera, type Texture,
} from 'three';
import { MundoNavegador, type Vaga } from './mundo-navegador';
import { MundoRelogio } from './mundo-relogio';
import { FIM_BOOT, MundoTorres } from './mundo-torres';
import type { Comuns, Vidro } from './pecas';
import { texturaParede, texturaRuido } from './texturas';
import { projetos, useEstado, type Tela } from '../estado';
import { som } from '../som';

// as cores são escolhidas como se veem na TV: sem conversão de espaço de cor
ColorManagement.enabled = false;

export interface Quadro { dt: number; t: number; tela: Tela; foco: number; escolhendo: boolean; mouse: { x: number; y: number }; som: number }

export interface Mundo {
  cena: Scene;
  sobre: Scene;
  camera: Camera;
  vidros: Vidro[];
  /** quanto do quadro anterior fica (0 a 1, a 60 quadros por segundo) */
  memoria: number;
  desfoque: number;
  /** 1 = tela preta */
  preto: number;
  ceu?: Color;
  entrar(tela: Tela): void;
  atualizar(q: Quadro): void;
  redimensionar(aspecto: number, larg: number, alt: number): void;
}

const TELA_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const MISTURA_F = 'uniform sampler2D uA, uB; uniform float uK; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(texture2D(uA, vUv).rgb, texture2D(uB, vUv).rgb, uK), 1.); }';
const COPIA_F = 'uniform sampler2D uA; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uA, vUv).rgb, 1.); }';
const FIM_F = /* glsl */ `
uniform sampler2D uA; uniform float uDesfoque, uPreto, uAspecto, uTempo, uTv; varying vec2 vUv;
float acaso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c;
  if (uDesfoque > .003) {
    c = vec3(0.); float soma = 0.;
    float gira = acaso(gl_FragCoord.xy) * 6.283;
    for (int i = 0; i < 18; i++) {
      float r = sqrt((float(i) + .5) / 18.), a = float(i) * 2.39996 + gira * .35;
      vec2 d = vec2(cos(a) / uAspecto, sin(a)) * r * uDesfoque * .022;
      c += texture2D(uA, vUv + d).rgb; soma += 1.;
    }
    c /= soma;
  } else c = texture2D(uA, vUv).rgb;
  if (uTv > .5) { // sangria de cor de cabo composto, bem leve
    c.r = mix(c.r, texture2D(uA, vUv + vec2(.0011, 0.)).r, .6);
    c.b = mix(c.b, texture2D(uA, vUv - vec2(.0011, 0.)).b, .6);
  }
  vec2 q = vUv - .5;
  c *= 1. - dot(q, q) * .55;
  // um grão mínimo evita faixas nos degradês escuros
  c += (acaso(gl_FragCoord.xy + fract(uTempo)) - .5) / 170.;
  gl_FragColor = vec4(c * (1. - uPreto), 1.);
}`;

type Alvo = WebGLRenderTarget;

export class Motor {
  readonly torres: MundoTorres;
  private relogio: MundoRelogio;
  readonly navegador: MundoNavegador;
  private r: WebGLRenderer;
  private comuns: Comuns;
  private cenaRT: Alvo;
  private memo: [Alvo, Alvo];
  private comp: Alvo;
  private vidroRT: Alvo;
  private quad: Mesh<PlaneGeometry, ShaderMaterial>;
  private qCena = new Scene();
  private qCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mistura: ShaderMaterial;
  private copia: ShaderMaterial;
  private fim: ShaderMaterial;
  private atual: Mundo | null = null;
  private telaDoMundo: Tela = 'desligado';
  private saindo = 0;
  private limpar = true;
  private raf = 0;
  private antes = 0;
  private t = 0;
  private larg = 1;
  private alt = 1;
  private escala: number;
  private media = 16;
  private quadros = 0;
  private mouse = { x: 0, y: 0 };
  private alvoMouse = { x: 0, y: 0 };
  private fraco: boolean;
  private calmo = matchMedia('(prefers-reduced-motion: reduce)');
  private quieta = new Scene();
  private olho: ResizeObserver;
  private canto = { x: 0, y: 0 };
  escolhendo = false;
  aoTerminarBoot: () => void = () => undefined;
  aoQuadro: () => void = () => undefined;

  constructor(private canvas: HTMLCanvasElement) {
    this.fraco = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
    this.r = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = LinearSRGBColorSpace;
    this.r.autoClear = false;
    this.escala = Math.min(devicePixelRatio || 1, this.fraco ? 1.25 : 1.5);

    // com 8 bits, misturar o quadro anterior dezenas de vezes esverdeia o escuro
    const alvo = (profundo = false) => {
      const a = new WebGLRenderTarget(2, 2, { depthBuffer: profundo, type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples: profundo && !this.fraco ? 4 : 0, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping });
      if (profundo) a.depthTexture = new DepthTexture(2, 2);
      return a;
    };
    this.cenaRT = alvo(true);
    this.memo = [alvo(), alvo()];
    this.comp = alvo();
    this.vidroRT = alvo();

    this.comuns = {
      uTempo: { value: 0 }, uTela: { value: null }, uProfundidade: { value: this.cenaRT.depthTexture as Texture }, uTam: { value: new Vector2() },
      uRuido: { value: texturaRuido() }, uParede: { value: texturaParede() },
    };
    const passe = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => new ShaderMaterial({ vertexShader: TELA_V, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.mistura = passe(MISTURA_F, { uA: { value: null }, uB: { value: null }, uK: { value: 1 } });
    this.copia = passe(COPIA_F, { uA: { value: null } });
    this.fim = passe(FIM_F, { uA: { value: null }, uDesfoque: { value: 0 }, uPreto: { value: 1 }, uAspecto: { value: 1 }, uTempo: this.comuns.uTempo, uTv: { value: 1 } });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.copia);
    this.quad.frustumCulled = false;
    this.qCena.add(this.quad);

    this.torres = new MundoTorres(this.comuns, projetos.map((p) => p.commits));
    this.relogio = new MundoRelogio(this.comuns);
    this.navegador = new MundoNavegador(this.comuns, projetos.map((p) => p.icone));

    // o canvas muda de tamanho com a janela e com o formato de tela das configurações
    this.olho = new ResizeObserver(this.medir);
    this.olho.observe(canvas);
    addEventListener('pointermove', this.mover, { passive: true });
    document.addEventListener('visibilitychange', this.dormir);
    this.medir();
    // compila antes da primeira troca de tela: shader novo no meio da abertura engasga
    for (const m of [this.torres, this.relogio, this.navegador]) {
      this.r.compile(m.cena, m.camera);
      this.r.compile(m.sobre, m.camera);
      for (const v of m.vidros) this.quieta.add(v.frente, v.costas);
      this.r.compile(this.quieta, m.camera);
      this.quieta.clear();
    }
    this.raf = requestAnimationFrame(this.quadro);
  }

  destruir() {
    cancelAnimationFrame(this.raf);
    this.olho.disconnect();
    removeEventListener('pointermove', this.mover);
    document.removeEventListener('visibilitychange', this.dormir);
    [this.cenaRT, ...this.memo, this.comp, this.vidroRT].forEach((a) => a.dispose());
    this.r.dispose();
  }

  private mover = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.alvoMouse.x = ((e.clientX - this.canto.x) / this.larg) * 2 - 1;
    this.alvoMouse.y = 1 - ((e.clientY - this.canto.y) / this.alt) * 2;
  };

  private dormir = () => {
    cancelAnimationFrame(this.raf);
    if (!document.hidden) {
      this.antes = 0;
      this.raf = requestAnimationFrame(this.quadro);
    }
  };

  private medir = () => {
    this.larg = this.canvas.clientWidth || innerWidth;
    this.alt = this.canvas.clientHeight || innerHeight;
    const caixa = this.canvas.getBoundingClientRect();
    this.canto = { x: caixa.left, y: caixa.top };
    // a imagem do console tinha 448 linhas: acima de 1080 ninguém nota a diferença, mas a placa nota
    const e = Math.min(this.escala, 1080 / this.alt, 1920 / this.larg);
    this.r.setPixelRatio(e);
    this.r.setSize(this.larg, this.alt, false);
    const [w, h] = [Math.max(2, Math.round(this.larg * e)), Math.max(2, Math.round(this.alt * e))];
    [this.cenaRT, ...this.memo, this.comp, this.vidroRT].forEach((a) => a.setSize(w, h));
    const asp = this.larg / this.alt;
    this.fim.uniforms.uAspecto.value = asp;
    [this.torres, this.relogio, this.navegador].forEach((m) => m.redimensionar(asp, this.larg, this.alt));
    this.limpar = true;
  };

  private mundoDe(t: Tela): Mundo | null {
    if (t === 'desligado') return null;
    if (t === 'boot' || t === 'torres' || t === 'projeto') return this.torres;
    return t === 'navegador' ? this.navegador : this.relogio;
  }

  vagas(faixa: [number, number], v: Vaga[]) {
    this.navegador.faixa = faixa;
    this.navegador.vagas = v;
  }

  apontar(x: number, y: number) {
    return this.torres.apontar(new Vector2(((x - this.canto.x) / this.larg) * 2 - 1, 1 - ((y - this.canto.y) / this.alt) * 2));
  }

  ancora = (i: number) => this.torres.ancora(i, this.larg, this.alt);

  private passar(mat: ShaderMaterial, destino: Alvo | null) {
    this.quad.material = mat;
    this.r.setRenderTarget(destino);
    this.r.render(this.qCena, this.qCam);
  }

  private quadro = (agora: number) => {
    this.raf = requestAnimationFrame(this.quadro);
    const bruto = this.antes ? agora - this.antes : 16;
    this.antes = agora;
    const dt = Math.min(0.05, bruto / 1000);
    this.t += dt;
    this.comuns.uTempo.value = this.t;
    this.ajustarEscala(bruto);

    const { tela, foco, tv } = useEstado.getState();
    const querido = this.mundoDe(tela);
    // troca de mundo passa pelo preto. Dentro do mesmo mundo, só a câmera anda
    const trocaBoot = tela === 'boot' && this.telaDoMundo !== 'boot';
    if (querido !== this.atual || trocaBoot) {
      this.saindo = Math.min(1, this.saindo + dt * 5);
      if (this.saindo >= 1 || !this.atual || this.atual.preto > 0.97) {
        this.atual = querido;
        this.saindo = 0;
        this.limpar = true;
        if (querido) {
          querido.preto = 1;
          querido.entrar(tela);
        }
        this.telaDoMundo = tela;
      }
    } else {
      this.saindo = 0;
      if (this.telaDoMundo === 'boot' && tela !== 'boot') {
        this.atual!.entrar(tela);
        this.limpar = true;
      }
      this.telaDoMundo = tela;
    }

    const m = this.atual;
    if (!m) {
      this.r.setRenderTarget(null);
      this.r.setClearColor(0, 1);
      this.r.clear();
      this.aoQuadro();
      return;
    }

    const k = 1 - Math.exp(-dt * 4);
    const parado = this.calmo.matches;
    this.mouse.x += ((parado ? 0 : this.alvoMouse.x) - this.mouse.x) * k;
    this.mouse.y += ((parado ? 0 : this.alvoMouse.y) - this.mouse.y) * k;
    m.atualizar({ dt, t: this.t, tela: this.telaDoMundo, foco, escolhendo: this.escolhendo, mouse: this.mouse, som: som.nivel() });
    this.desenhar(m, dt, tv);
    if (tela === 'boot' && this.telaDoMundo === 'boot' && this.torres.tempoBoot >= FIM_BOOT) this.aoTerminarBoot();
    this.aoQuadro();
  };

  private desenhar(m: Mundo, dt: number, tv: boolean) {
    const { r } = this;
    r.setClearColor(m.ceu ?? 0, 1);
    r.setRenderTarget(this.cenaRT);
    r.clear();
    r.render(m.cena, m.camera);

    let base: Alvo = this.cenaRT;
    if (m.memoria > 0) {
      const [novo, velho] = this.memo;
      const u = this.mistura.uniforms;
      u.uA.value = velho.texture;
      u.uB.value = this.cenaRT.texture;
      // o console guardava 62% do quadro anterior a 60 por segundo: aqui a conta segue o tempo, não o quadro
      u.uK.value = this.limpar ? 1 : 1 - Math.pow(m.memoria, dt * 60);
      this.passar(this.mistura, novo);
      this.memo = [velho, novo];
      this.limpar = false;
      base = novo;
    }

    if (m.sobre.children.length || m.vidros.length) {
      this.copia.uniforms.uA.value = base.texture;
      this.passar(this.copia, this.comp);
      r.render(m.sobre, m.camera);
      base = this.comp;
      const vivos = m.vidros.filter((v) => v.frente.visible && v.u.uPeso.value > 0.004);
      if (vivos.length) {
        this.copia.uniforms.uA.value = this.comp.texture;
        this.passar(this.copia, this.vidroRT);
        this.comuns.uTela.value = this.comp.texture;
        vivos.forEach((v) => this.quieta.add(v.costas));
        r.render(this.quieta, m.camera);
        this.quieta.clear();
        this.comuns.uTela.value = this.vidroRT.texture;
        vivos.forEach((v) => this.quieta.add(v.frente));
        r.setRenderTarget(this.comp);
        r.render(this.quieta, m.camera);
        this.quieta.clear();
      }
    }

    const f = this.fim.uniforms;
    f.uA.value = base.texture;
    f.uDesfoque.value = m.desfoque;
    f.uPreto.value = Math.max(m.preto, this.saindo);
    f.uTv.value = tv ? 1 : 0;
    this.passar(this.fim, null);
  }

  /** Se a placa não acompanha, a resolução cai um degrau. Nunca sobe de volta, para não ficar oscilando. */
  private ajustarEscala(ms: number) {
    if (ms > 250) return;
    this.media += (ms - this.media) * 0.04;
    if (++this.quadros > 90 && this.media > 21 && this.escala > 0.6) {
      this.escala = Math.max(0.6, this.escala * 0.82);
      this.quadros = 0;
      this.media = 16;
      this.medir();
    }
  }
}
