import { abertura, ambiente, eco, tocarEfeito, type Parar } from './sintese';
import type { CenaSom, Efeito, ModoSom, Som } from './tipos';

export type { CenaSom, Efeito, ModoSom } from './tipos';

const BASE = `${import.meta.env.BASE_URL}sons/`;
/** Não há gravação para "voltar" e "erro": usam o cursor mais grave. */
const ARQUIVO: Partial<Record<Efeito | CenaSom, [string, number]>> = {
  boot: ['abertura', 1], vermelha: ['vermelha', 1], cursor: ['cursor', 1], confirmar: ['confirmar', 1], logo: ['logo', 1], voltar: ['cursor', 0.75], erro: ['cursor', 0.5],
};
const GANHO: Record<string, number> = { abertura: 0.95, vermelha: 0.6, cursor: 0.4, confirmar: 0.45, logo: 0.7 };
const FUSAO = 0.6;

let ctx: AudioContext | null = null;
let mestre: GainNode;
let seco: GainNode;
let molhado: GainNode;
let analise: AnalyserNode;
let amostra: Float32Array<ArrayBuffer>;
let modo: ModoSom = 'original';
let vol = 0.8;
let cena: CenaSom = 'nada';
let parar: Parar | null = null;
/** muda a cada troca de cena: um arquivo que chega tarde descobre que perdeu a vez */
let vez = 0;
let suave = 0;
const ultimo: Partial<Record<Efeito, number>> = {};
const cache = new Map<string, Promise<AudioBuffer | null>>();

function carregar(nome: string): Promise<AudioBuffer | null> {
  let p = cache.get(nome);
  if (!p) {
    p = fetch(`${BASE}${nome}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => ctx!.decodeAudioData(b))
      .catch(() => null);
    cache.set(nome, p);
  }
  return p;
}

function tocarArquivo(buf: AudioBuffer, nome: string, ritmo: number, laco: boolean): Parar {
  const c = ctx!;
  const g = c.createGain();
  const alvo = GANHO[nome] ?? 0.6;
  g.gain.setValueAtTime(laco ? 0 : alvo, c.currentTime);
  if (laco) g.gain.linearRampToValueAtTime(alvo, c.currentTime + FUSAO);
  g.connect(seco);
  const s = c.createBufferSource();
  s.buffer = buf;
  s.loop = laco;
  if (laco) {
    // o começo e o fim da gravação têm subida e queda: o laço fica no miolo
    s.loopStart = buf.duration * 0.12;
    s.loopEnd = buf.duration * 0.86;
  }
  s.playbackRate.value = ritmo;
  s.connect(g);
  s.start();
  s.onended = () => g.disconnect();
  return (em, fusao) => {
    g.gain.cancelScheduledValues(em);
    g.gain.setTargetAtTime(0, em, fusao / 4);
    s.stop(em + fusao * 1.5);
  };
}

function sintetizarCena(c: CenaSom): Parar | null {
  if (c === 'nada') return null;
  if (c !== 'boot') return ambiente(ctx!, molhado, c);
  const g = ctx!.createGain();
  g.connect(molhado);
  const fontes = abertura(ctx!, g);
  return (em, fusao) => {
    g.gain.setTargetAtTime(0, em, fusao / 4);
    fontes.forEach((f) => f.stop(em + fusao * 1.5));
    setTimeout(() => g.disconnect(), (fusao * 1.5 + 0.2) * 1000);
  };
}

async function comecar(c: CenaSom) {
  if (!ctx) return;
  const minha = ++vez;
  // a abertura continua soando por baixo do menu, como no console
  parar?.(ctx.currentTime, FUSAO);
  parar = null;
  const arq = ARQUIVO[c];
  if (modo === 'original' && arq) {
    const buf = await carregar(arq[0]);
    if (minha !== vez) return;
    if (buf) {
      parar = tocarArquivo(buf, arq[0], arq[1], c !== 'boot');
      return;
    }
  }
  parar = sintetizarCena(c);
}

const aplicarVolume = () => ctx && mestre.gain.setTargetAtTime(modo === 'mudo' ? 0 : vol, ctx.currentTime, 0.05);

export const som: Som = {
  async iniciar() {
    if (ctx || typeof AudioContext === 'undefined') return;
    ctx = new AudioContext({ latencyHint: 'interactive' });
    mestre = ctx.createGain();
    seco = ctx.createGain();
    molhado = ctx.createGain();
    const reverb = eco(ctx);
    const envio = ctx.createGain();
    envio.gain.value = 0.5;
    const aperto = ctx.createDynamicsCompressor();
    aperto.threshold.value = -14;
    aperto.ratio.value = 5;
    analise = ctx.createAnalyser();
    analise.fftSize = 512;
    amostra = new Float32Array(analise.fftSize);
    mestre.gain.value = modo === 'mudo' ? 0 : vol;
    molhado.connect(mestre);
    molhado.connect(envio).connect(reverb).connect(mestre);
    seco.connect(mestre);
    mestre.connect(aperto).connect(analise).connect(ctx.destination);
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx?.suspend() : ctx?.resume()));
    if (modo === 'original') ['abertura', 'cursor', 'confirmar', 'logo'].forEach((n) => void carregar(n));
    void ctx.resume();
    await comecar(cena);
  },
  modo(m) {
    if (m === modo) return;
    const antes = modo;
    modo = m;
    aplicarVolume();
    if (antes !== 'mudo' && m !== 'mudo' && cena !== 'boot') void comecar(cena);
  },
  modoAtual: () => modo,
  efeito(e) {
    if (!ctx || modo === 'mudo') return;
    const agora = ctx.currentTime;
    if (agora - (ultimo[e] ?? -1) < 0.04) return;
    ultimo[e] = agora;
    if (modo === 'original') {
      if (e === 'mergulho') return; // já está dentro da gravação da abertura
      const [nome, ritmo] = ARQUIVO[e]!;
      void carregar(nome).then((b) => (b ? tocarArquivo(b, nome, ritmo, false) : tocarEfeito(ctx!, molhado, e)));
    } else tocarEfeito(ctx, molhado, e);
  },
  cena(c) {
    if (c === cena) return;
    cena = c;
    void comecar(c);
  },
  volume(v) {
    vol = Math.max(0, Math.min(1, v));
    aplicarVolume();
  },
  nivel() {
    if (!ctx) return 0;
    analise.getFloatTimeDomainData(amostra);
    let s = 0;
    for (let i = 0; i < amostra.length; i++) s += amostra[i] * amostra[i];
    suave += (Math.min(1, Math.sqrt(s / amostra.length) * 4) - suave) * 0.18;
    return suave;
  },
};
