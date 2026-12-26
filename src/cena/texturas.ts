import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three';

function semente(s: number) {
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Placas de concreto com frisos, no espírito da parede das torres. Desenhada aqui: nada vem do console. */
export function texturaParede(): CanvasTexture {
  const T = 1024;
  const tela = document.createElement('canvas');
  tela.width = tela.height = T;
  const c = tela.getContext('2d')!;
  const r = semente(70004);
  c.fillStyle = '#b9bcc4';
  c.fillRect(0, 0, T, T);

  const placa = (x: number, y: number, w: number, h: number) => {
    const t = 176 + r() * 74;
    c.fillStyle = `rgb(${t},${t + 2},${t + 7})`;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fillRect(x, y, w, 2);
    c.fillRect(x, y, 2, h);
    c.fillStyle = 'rgba(28,32,52,.62)';
    c.fillRect(x, y + h - 3, w, 3);
    c.fillRect(x + w - 3, y, 3, h);
    if (r() < 0.42) {
      const n = 2 + Math.floor(r() * 5);
      const vertical = r() < 0.5;
      c.fillStyle = 'rgba(40,46,70,.3)';
      for (let i = 1; i < n; i++) {
        if (vertical) c.fillRect(x + (w * i) / n, y + 4, 2, h - 8);
        else c.fillRect(x + 4, y + (h * i) / n, w - 8, 2);
      }
    }
  };
  const dividir = (x: number, y: number, w: number, h: number, n: number) => {
    if (n === 0 || (n < 3 && r() < 0.24) || Math.min(w, h) < 26) return placa(x, y, w, h);
    const f = [0.25, 0.375, 0.5, 0.625, 0.75][Math.floor(r() * 5)];
    if (w > h ? r() < 0.8 : r() < 0.2) {
      dividir(x, y, w * f, h, n - 1);
      dividir(x + w * f, y, w * (1 - f), h, n - 1);
    } else {
      dividir(x, y, w, h * f, n - 1);
      dividir(x, y + h * f, w, h * (1 - f), n - 1);
    }
  };
  const B = T / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) dividir(i * B, j * B, B, B, 5);

  // sujeira leve, para a placa não parecer plástico
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(${r() < 0.5 ? '20,26,50' : '255,255,255'},${r() * 0.05})`;
    c.fillRect(r() * T, r() * T, 6 + r() * 90, 3 + r() * 26);
  }
  const tx = new CanvasTexture(tela);
  tx.wrapS = tx.wrapT = RepeatWrapping;
  tx.minFilter = LinearMipmapLinearFilter;
  tx.anisotropy = 4;
  return tx;
}

/** Nuvem que se repete sem emenda: névoa, fumaça e reflexo do vidro saem todos dela. */
export function texturaRuido(): DataTexture {
  const T = 256;
  const r = semente(2000);
  const soma = new Float32Array(T * T);
  let peso = 0;
  for (let o = 0; o < 6; o++) {
    const n = 4 << o;
    const grade = Float32Array.from({ length: n * n }, () => r());
    const a = Math.pow(0.56, o);
    peso += a;
    for (let y = 0; y < T; y++) {
      const fy = (y / T) * n;
      const y0 = Math.floor(fy);
      const ty = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
      for (let x = 0; x < T; x++) {
        const fx = (x / T) * n;
        const x0 = Math.floor(fx);
        const tx = (fx - x0) ** 2 * (3 - 2 * (fx - x0));
        const p = (i: number, j: number) => grade[(j % n) * n + (i % n)];
        soma[y * T + x] += a * ((p(x0, y0) * (1 - tx) + p(x0 + 1, y0) * tx) * (1 - ty) + (p(x0, y0 + 1) * (1 - tx) + p(x0 + 1, y0 + 1) * tx) * ty);
      }
    }
  }
  const dados = new Uint8Array(T * T);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.max(0, Math.min(255, ((soma[i] / peso - 0.5) * 1.9 + 0.5) * 255));
  const tx = new DataTexture(dados, T, T, RedFormat);
  tx.wrapS = tx.wrapT = RepeatWrapping;
  tx.minFilter = LinearMipmapLinearFilter;
  tx.magFilter = LinearFilter;
  tx.generateMipmaps = true;
  tx.needsUpdate = true;
  return tx;
}
