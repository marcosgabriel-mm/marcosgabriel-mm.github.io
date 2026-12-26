/**
 * Do número de commits às torres, pela regra da abertura do PS2: no console, cada jogo tem até 6 torres.
 * A primeira cresce desde a primeira partida e as outras nascem na 14ª, 24ª, 34ª, 44ª e 54ª.
 * Aqui a partida é o commit.
 */
export const MARCOS = [14, 24, 34, 44, 54];
export const PASSO = 5.2;
export const LADO = 4;
export const ALTURA_MAX = 60;
const ALTURA_MIN = 7;
/** Quanto cada torre extra mede em relação à principal do projeto. */
const PROPORCAO = [1, 0.74, 0.56, 0.82, 0.46, 0.65];
/** Parte da grade que recebe torre. O resto fica vazio, como num cartão de memória real. */
const OCUPACAO = 0.76;

export interface Torre {
  projeto: number;
  ordem: number;
  x: number;
  z: number;
  altura: number;
  luz: number;
  /** a torre mais nova do projeto ainda está crescendo e balança de leve */
  crescendo: boolean;
}

export interface Bairro {
  x: number;
  z: number;
  /** topo da torre principal */
  tx: number;
  tz: number;
  altura: number;
  raio: number;
}

export interface Cidade {
  torres: Torre[];
  bairros: Bairro[];
  largura: number;
  fundo: number;
}

export function sorteio(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export const quantasTorres = (commits: number) => (commits < 1 ? 0 : 1 + MARCOS.filter((m) => commits >= m).length);

export const alturaDe = (commits: number, maior: number) =>
  ALTURA_MIN + (ALTURA_MAX - ALTURA_MIN) * Math.pow(Math.min(1, commits / Math.max(1, maior)), 0.62);

/** Recebe os commits já em ordem decrescente e devolve sempre a mesma cidade para os mesmos números. */
export function distribuir(commits: number[]): Cidade {
  const total = commits.reduce((s, c) => s + quantasTorres(c), 0);
  const vagas = Math.max(total, Math.ceil(total / OCUPACAO));
  const linhas = Math.max(1, Math.round(Math.sqrt(vagas / 1.7)));
  const colunas = Math.ceil(vagas / linhas);
  const maior = commits[0] ?? 1;

  let livres: { c: number; l: number; x: number; z: number }[] = [];
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < colunas; c++)
      livres.push({ c, l, x: (c - (colunas - 1) / 2) * PASSO, z: (l - (linhas - 1) / 2) * PASSO });

  // buracos espalhados, mas nunca no miolo: é para lá que a câmera mergulha
  const sobra = livres.length - total;
  const buracos = [...livres]
    .map((v) => ({ v, n: sorteio(v.c + 3, v.l + 7) + Math.min(1, Math.hypot(v.x / colunas, v.z / linhas) / PASSO) * 1.4 }))
    .sort((a, b) => b.n - a.n)
    .slice(0, sobra)
    .map((b) => b.v);
  livres = livres.filter((v) => !buracos.includes(v));

  const torres: Torre[] = [];
  const bairros: Bairro[] = [];
  const tirar = (peso: (v: (typeof livres)[number]) => number) => {
    let melhor = 0;
    for (let i = 1; i < livres.length; i++) if (peso(livres[i]) < peso(livres[melhor])) melhor = i;
    return livres.splice(melhor, 1)[0];
  };

  commits.forEach((n, projeto) => {
    const quantas = quantasTorres(n);
    if (!quantas) {
      bairros.push({ x: 0, z: 0, tx: 0, tz: 0, altura: 0, raio: 1 });
      return;
    }
    const h = alturaDe(n, maior);
    const base = tirar((v) => Math.hypot(v.x * 0.62, v.z) * (0.75 + 0.6 * sorteio(v.c + 11, v.l + projeto)));
    const minhas = [base];
    for (let k = 1; k < quantas; k++) minhas.push(tirar((v) => Math.hypot(v.x - base.x, v.z - base.z) + 0.01 * v.c));

    minhas.forEach((v, ordem) => {
      const ultima = ordem === quantas - 1 && ordem > 0;
      // a mais nova cresce até o próximo marco
      const avanco = ultima && n < 64 ? 0.35 + 0.65 * Math.min(1, (n - MARCOS[ordem - 1]) / 10) : 1;
      const d = Math.hypot(v.x, v.z);
      torres.push({
        projeto,
        ordem,
        x: v.x,
        z: v.z,
        altura: Math.max(5, h * PROPORCAO[ordem] * avanco),
        luz: Math.max(0.3, Math.min(1, 1.12 - d / 46 + (sorteio(v.c, v.l) - 0.5) * 0.3)),
        crescendo: ultima && avanco < 1,
      });
    });
    const x = minhas.reduce((s, v) => s + v.x, 0) / quantas;
    const z = minhas.reduce((s, v) => s + v.z, 0) / quantas;
    bairros.push({ x, z, tx: base.x, tz: base.z, altura: h, raio: Math.max(...minhas.map((v) => Math.hypot(v.x - x, v.z - z))) + LADO });
  });

  return { torres, bairros, largura: colunas * PASSO, fundo: linhas * PASSO };
}
