/**
 * Sons recriados: tudo sai de osciladores e ruído, na mesma atmosfera do console, sem copiar gravação nem melodia.
 * As funções recebem qualquer BaseAudioContext para o scripts/dev/som.mjs medir tudo fora do tempo real.
 */
import type { CenaSom, Efeito } from './tipos';

type Ctx = BaseAudioContext;
export type Parar = (em: number, fusao: number) => void;
const nota = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const ruidos = new WeakMap<Ctx, AudioBuffer>();
function ruido(c: Ctx): AudioBuffer {
  let b = ruidos.get(c);
  if (!b) {
    b = c.createBuffer(2, c.sampleRate * 4, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ruidos.set(c, b);
  }
  return b;
}

/** Sala grande e escura: os agudos morrem antes dos graves. */
export function eco(c: Ctx): ConvolverNode {
  const n = Math.floor(c.sampleRate * 2.8);
  const b = c.createBuffer(2, n, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y += (Math.random() * 2 - 1 - y) * (0.6 * (1 - t) ** 2 + 0.05);
      d[i] = y * Math.pow(1 - t, 3.2);
    }
  }
  const v = c.createConvolver();
  v.buffer = b;
  return v;
}

interface Voz { f: number; em: number; ataque: number; dura: number; solta: number; g: number; pan?: number; tipo?: OscillatorType; corte?: [number, number]; desafina?: number }

function voz(c: Ctx, saida: AudioNode, v: Voz, fontes: AudioScheduledSourceNode[]) {
  const g = c.createGain();
  const f = c.createBiquadFilter();
  const p = c.createStereoPanner();
  p.pan.value = v.pan ?? 0;
  f.type = 'lowpass';
  const [de, ate] = v.corte ?? [5200, 1200];
  const fim = v.em + v.dura + v.solta;
  f.frequency.setValueAtTime(de, v.em);
  f.frequency.exponentialRampToValueAtTime(ate, fim);
  g.gain.setValueAtTime(0, v.em);
  g.gain.linearRampToValueAtTime(v.g, v.em + v.ataque);
  g.gain.setTargetAtTime(v.g * 0.55, v.em + v.ataque, Math.max(0.05, v.dura * 0.5));
  g.gain.setTargetAtTime(0, v.em + v.dura, v.solta / 4);
  for (const d of [-1, 1]) {
    const o = c.createOscillator();
    o.type = v.tipo ?? 'sine';
    o.frequency.value = v.f;
    o.detune.value = d * (v.desafina ?? 5);
    o.connect(f);
    o.start(v.em);
    o.stop(fim + 0.05);
    fontes.push(o);
  }
  f.connect(g).connect(p).connect(saida);
}

function sopro(c: Ctx, saida: AudioNode, em: number, dura: number, g: number, freq: [number, number, number], fontes: AudioScheduledSourceNode[], q = 1.2) {
  const s = c.createBufferSource();
  s.buffer = ruido(c);
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(freq[0], em);
  f.frequency.exponentialRampToValueAtTime(freq[1], em + dura * 0.45);
  f.frequency.exponentialRampToValueAtTime(freq[2], em + dura);
  const a = c.createGain();
  a.gain.setValueAtTime(0, em);
  a.gain.linearRampToValueAtTime(g, em + dura * 0.42);
  a.gain.linearRampToValueAtTime(0, em + dura);
  s.connect(f).connect(a).connect(saida);
  s.start(em);
  s.stop(em + dura + 0.05);
  fontes.push(s);
}

/** Sino de vidro: parciais que não são múltiplos exatos. */
function vidro(c: Ctx, saida: AudioNode, em: number, m: number, g: number, solta: number, pan: number, fontes: AudioScheduledSourceNode[]) {
  [[1, 1], [2.01, 0.42], [3.9, 0.16], [5.6, 0.07]].forEach(([r, k]) =>
    voz(c, saida, { f: nota(m) * r, em, ataque: 0.006, dura: 0.02, solta: solta / Math.sqrt(r), g: g * k, pan, corte: [9000, 2500], desafina: 2 }, fontes),
  );
}

export function tocarEfeito(c: Ctx, saida: AudioNode, e: Efeito, t = c.currentTime): AudioScheduledSourceNode[] {
  const s: AudioScheduledSourceNode[] = [];
  switch (e) {
    case 'cursor':
      voz(c, saida, { f: 1420, em: t, ataque: 0.004, dura: 0.045, solta: 0.07, g: 0.13, corte: [4000, 1800], desafina: 1 }, s);
      break;
    case 'confirmar':
      vidro(c, saida, t, 79, 0.12, 0.7, -0.25, s);
      vidro(c, saida, t + 0.07, 86, 0.1, 0.8, 0.25, s);
      break;
    case 'voltar':
      vidro(c, saida, t, 81, 0.09, 0.45, 0.2, s);
      vidro(c, saida, t + 0.06, 74, 0.11, 0.6, -0.2, s);
      break;
    case 'erro':
      voz(c, saida, { f: 98, em: t, ataque: 0.006, dura: 0.09, solta: 0.25, g: 0.3, tipo: 'triangle', corte: [700, 160] }, s);
      break;
    case 'logo':
      voz(c, saida, { f: nota(62), em: t, ataque: 0.03, dura: 0.35, solta: 0.95, g: 0.16, pan: -0.4, corte: [2600, 320] }, s);
      voz(c, saida, { f: nota(57), em: t + 0.03, ataque: 0.05, dura: 0.4, solta: 1, g: 0.18, pan: 0.4, tipo: 'triangle', corte: [1800, 260] }, s);
      vidro(c, saida, t, 86, 0.05, 0.6, 0, s);
      break;
    case 'mergulho':
      sopro(c, saida, t, 1.7, 0.5, [260, 2600, 180], s);
      [74, 79, 81, 86].forEach((m, i) => vidro(c, saida, t + 0.25 + i * 0.16, m, 0.055, 1.4, i % 2 ? 0.5 : -0.5, s));
      break;
  }
  return s;
}

/** A abertura inteira: chão de ruído, o acorde suspenso aos 0,55 s e uma segunda onda quieta. */
export function abertura(c: Ctx, saida: AudioNode, t = c.currentTime): AudioScheduledSourceNode[] {
  const s: AudioScheduledSourceNode[] = [];
  sopro(c, saida, t, 5.5, 0.5, [90, 140, 70], s, 0.7);
  voz(c, saida, { f: nota(31), em: t, ataque: 0.5, dura: 3.2, solta: 4, g: 0.2, tipo: 'triangle', corte: [420, 120], desafina: 7 }, s);
  voz(c, saida, { f: nota(43), em: t, ataque: 0.4, dura: 3, solta: 4, g: 0.1, corte: [600, 200], desafina: 9 }, s);
  const q = t + 0.55;
  ([[50, -0.7, 0.13], [55, 0.7, 0.11], [60, 0, 0.1], [62, -0.5, 0.08], [67, 0.5, 0.07], [69, 0.1, 0.055], [74, -0.3, 0.04], [81, 0.35, 0.022]] as const).forEach(([m, pan, g], i) =>
    voz(c, saida, { f: nota(m), em: q + i * 0.004, ataque: 0.12, dura: 2.6, solta: 5, g, pan, tipo: i < 4 ? 'sawtooth' : 'sine', corte: [i < 4 ? 2400 : 6000, 420], desafina: 8 }, s),
  );
  [55, 62, 69].forEach((m, i) => voz(c, saida, { f: nota(m), em: t + 3.9, ataque: 1.6, dura: 2, solta: 3, g: 0.035, pan: i - 1, corte: [1800, 500], desafina: 7 }, s));
  return s;
}

interface Clima { raiz: number; quinta: number; ar: number; vento: number; sinos: number[]; pausa: [number, number]; bate: number; brilho: number }
const CLIMAS: Record<Exclude<CenaSom, 'nada' | 'boot'>, Clima> = {
  menu: { raiz: 38, quinta: 45, ar: 0.05, vento: 420, sinos: [74, 79, 81, 86, 88], pausa: [2.6, 6.5], bate: 4, brilho: 620 },
  torres: { raiz: 33, quinta: 40, ar: 0.12, vento: 300, sinos: [69, 74, 76, 81], pausa: [4, 9], bate: 5, brilho: 480 },
  navegador: { raiz: 45, quinta: 52, ar: 0.035, vento: 900, sinos: [76, 81, 83, 88, 93], pausa: [2.2, 5], bate: 3, brilho: 1100 },
  vermelha: { raiz: 30, quinta: 36.4, ar: 0.09, vento: 180, sinos: [], pausa: [9, 9], bate: 22, brilho: 340 },
};

/** Fundo sem fim. Devolve a função que apaga e solta tudo. */
export function ambiente(c: Ctx, saida: AudioNode, cena: keyof typeof CLIMAS, t = c.currentTime, agendar = true): Parar {
  const k = CLIMAS[cena];
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 1.6);
  g.connect(saida);
  const vivos: AudioScheduledSourceNode[] = [];

  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = k.brilho;
  f.connect(g);
  const lento = c.createOscillator();
  const lg = c.createGain();
  lento.frequency.value = 0.043;
  lg.gain.value = k.brilho * 0.4;
  lento.connect(lg).connect(f.frequency);
  lento.start(t);
  vivos.push(lento);
  ([[k.raiz, 'triangle', 0.13], [k.raiz + 12, 'sine', 0.07], [k.quinta + 12, 'sine', 0.045], [k.raiz + 24, 'sawtooth', 0.012]] as const).forEach(([m, tipo, v], i) =>
    [-1, 1].forEach((d) => {
      const o = c.createOscillator();
      const og = c.createGain();
      const p = c.createStereoPanner();
      o.type = tipo;
      o.frequency.value = nota(m);
      o.detune.value = d * (k.bate + i);
      p.pan.value = d * 0.5;
      og.gain.value = v;
      o.connect(og).connect(p).connect(f);
      o.start(t);
      vivos.push(o);
    }),
  );

  const n = c.createBufferSource();
  n.buffer = ruido(c);
  n.loop = true;
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = k.vento;
  nf.Q.value = 0.8;
  const ng = c.createGain();
  ng.gain.value = k.ar;
  const resp = c.createOscillator();
  const rg = c.createGain();
  resp.frequency.value = 0.071;
  rg.gain.value = k.ar * 0.7;
  resp.connect(rg).connect(ng.gain);
  n.connect(nf).connect(ng).connect(g);
  n.start(t);
  resp.start(t);
  vivos.push(n, resp);

  let relogio: ReturnType<typeof setTimeout> | undefined;
  const pingar = (em: number) => {
    const m = k.sinos[Math.floor(Math.random() * k.sinos.length)];
    vidro(c, g, em, m, 0.016 + Math.random() * 0.018, 2.8, Math.random() * 1.6 - 0.8, []);
  };
  const proximo = () => {
    relogio = setTimeout(() => {
      if (c.state === 'running') pingar(c.currentTime + 0.05);
      proximo();
    }, (k.pausa[0] + Math.random() * (k.pausa[1] - k.pausa[0])) * 1000);
  };
  if (k.sinos.length) {
    pingar(t + 1);
    if (agendar) proximo();
  }

  return (em, fusao) => {
    clearTimeout(relogio);
    g.gain.cancelScheduledValues(em);
    g.gain.setTargetAtTime(0, em, fusao / 4);
    vivos.forEach((o) => o.stop(em + fusao * 1.5));
    vivos[0].onended = () => g.disconnect();
  };
}
