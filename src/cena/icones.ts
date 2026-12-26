/** Ícones 3D dos projetos, no lugar dos ícones de jogo salvo do cartão de memória. Poucos polígonos, cor por vértice. */
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Icone } from '../dados/tipos';

type V3 = [number, number, number];
const c = new Color();

function peca(g: BufferGeometry, cor: number, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  p.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...pos);
  c.set(cor);
  const n = p.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  p.setAttribute('color', new BufferAttribute(a, 3));
  return p;
}
const caixa = (x: number, y: number, z: number, cor: number, pos?: V3, rot?: V3) => peca(new BoxGeometry(x, y, z), cor, pos, rot);
const tubo = (r1: number, r2: number, h: number, cor: number, pos?: V3, rot?: V3, lados = 20) => peca(new CylinderGeometry(r1, r2, h, lados), cor, pos, rot);
const bola = (r: number, cor: number, pos?: V3) => peca(new SphereGeometry(r, 20, 14), cor, pos);
const anel = (r: number, t: number, cor: number, pos?: V3, rot?: V3, arco = Math.PI * 2) => peca(new TorusGeometry(r, t, 10, 28, arco), cor, pos, rot);
const Q = Math.PI / 2;

/** Cada forma cabe numa caixa de uns 2 de lado, centrada na origem. */
const FORMAS: Record<Icone, () => BufferGeometry[]> = {
  livro: () => [
    caixa(1.5, 1.95, 0.1, 0x7a2233, [0, 0, 0.27]), caixa(1.5, 1.95, 0.1, 0x7a2233, [0, 0, -0.27]), caixa(0.12, 1.95, 0.64, 0x5c1826, [-0.75, 0, 0]),
    caixa(1.38, 1.8, 0.44, 0xefe6cf, [0.02, 0, 0]), caixa(0.72, 0.09, 0.03, 0xe3b75a, [0.05, 0.55, 0.335]), caixa(0.5, 0.06, 0.03, 0xe3b75a, [0.05, 0.38, 0.335]),
    peca(new IcosahedronGeometry(0.24, 0), 0xe3b75a, [0.05, -0.3, 0.33]),
  ],
  d20: () => [peca(new IcosahedronGeometry(1.12, 0), 0x3d5bd8)],
  nota: () => [
    bola(0.36, 0x35c98a, [-0.55, -0.72, 0]), bola(0.36, 0x35c98a, [0.62, -0.5, 0]), caixa(0.13, 1.5, 0.13, 0x2aa873, [-0.26, 0.02, 0]), caixa(0.13, 1.5, 0.13, 0x2aa873, [0.91, 0.24, 0]),
    caixa(1.32, 0.34, 0.15, 0x35c98a, [0.33, 0.86, 0], [0, 0, 0.185]),
  ],
  cruz: () => [caixa(1.7, 1.7, 0.42, 0xf1f4f8), caixa(1.16, 0.38, 0.5, 0xd8343c), caixa(0.38, 1.16, 0.5, 0xd8343c), caixa(0.7, 0.2, 0.2, 0xb9c2cf, [0, 0.95, 0])],
  nuvem: () => [bola(0.62, 0xdfeaf8, [-0.1, 0.16, 0]), bola(0.44, 0xcfdff3, [-0.72, -0.1, 0]), bola(0.48, 0xcfdff3, [0.6, -0.06, 0]), tubo(0.3, 0.3, 1.3, 0xbfd3ec, [-0.05, -0.3, 0], [0, 0, Q]), ...[-0.5, 0, 0.5].map((x) => caixa(0.09, 0.42, 0.09, 0x4a9cf0, [x, -0.92, 0]))],
  bloco: () => [
    caixa(1.5, 1.04, 1.5, 0x7d5735, [0, -0.24, 0]), caixa(1.52, 0.42, 1.52, 0x5fae3c, [0, 0.5, 0]),
    ...[-0.56, -0.18, 0.2, 0.57].flatMap((x, i) => [caixa(0.36, 0.2 + (i % 2) * 0.18, 0.02, 0x4f9831, [x, 0.22, 0.76]), caixa(0.02, 0.2 + ((i + 1) % 2) * 0.18, 0.36, 0x4f9831, [0.76, 0.22, x])]),
    caixa(0.26, 0.26, 0.02, 0x64442a, [-0.36, -0.36, 0.76]), caixa(0.26, 0.26, 0.02, 0x93693f, [0.3, -0.52, 0.76]),
  ],
  moeda: () => [tubo(0.98, 0.98, 0.22, 0xe5ab2e, [0, 0, 0], [Q, 0, 0], 32), anel(0.86, 0.1, 0xffd05c, [0, 0, 0.1]), anel(0.86, 0.1, 0xffd05c, [0, 0, -0.1]), caixa(0.16, 0.86, 0.3, 0xffd86e), caixa(0.5, 0.14, 0.3, 0xffd86e, [0, 0.24, 0]), caixa(0.5, 0.14, 0.3, 0xffd86e, [0, -0.24, 0])],
  chip: () => [
    caixa(1.3, 1.3, 0.24, 0x23272e), caixa(0.62, 0.62, 0.3, 0xaeb6c2), ...[-0.45, -0.15, 0.15, 0.45].flatMap((k) => [caixa(0.12, 0.3, 0.08, 0xe0c069, [k, 0.78, 0]), caixa(0.12, 0.3, 0.08, 0xe0c069, [k, -0.78, 0]), caixa(0.3, 0.12, 0.08, 0xe0c069, [0.78, k, 0]), caixa(0.3, 0.12, 0.08, 0xe0c069, [-0.78, k, 0])]),
  ],
  cracha: () => [
    caixa(1.24, 1.6, 0.12, 0xf2f3f7, [0, -0.2, 0]), caixa(1.24, 0.42, 0.14, 0x7b3fe4, [0, 0.39, 0]), bola(0.24, 0x9aa3b5, [0, -0.06, 0.03]), caixa(0.8, 0.09, 0.15, 0x3b4152, [0, -0.52, 0]), caixa(0.56, 0.07, 0.15, 0x8a92a5, [0, -0.72, 0]),
    caixa(0.1, 0.72, 0.05, 0x29d7a0, [-0.2, 0.9, 0], [0, 0, -0.42]), caixa(0.1, 0.72, 0.05, 0x29d7a0, [0.2, 0.9, 0], [0, 0, 0.42]),
  ],
  antena: () => [
    tubo(0.05, 0.09, 1.5, 0xc7ced9, [0, -0.1, 0]), tubo(0.42, 0.52, 0.2, 0x5a6577, [0, -0.92, 0]), bola(0.16, 0xff5a3c, [0, 0.7, 0]),
    ...[0.42, 0.7].flatMap((r) => [anel(r, 0.05, 0x59c8ff, [0, 0.7, 0], [0, 0, -0.7], 1.4), anel(r, 0.05, 0x59c8ff, [0, 0.7, 0], [0, 0, Math.PI - 0.7], 1.4)]),
  ],
  loja: () => [
    caixa(1.6, 1.04, 1.1, 0xeae2d2, [0, -0.4, 0]), caixa(0.44, 0.68, 0.06, 0x3a5f8a, [0.42, -0.58, 0.56]), caixa(0.66, 0.44, 0.06, 0x8fc6ea, [-0.34, -0.42, 0.56]), caixa(1.7, 0.16, 1.2, 0xb9402f, [0, 0.74, 0]),
    ...[-0.68, -0.34, 0, 0.34, 0.68].map((x, i) => caixa(0.34, 0.46, 0.5, i % 2 ? 0xf6f2ea : 0xd64a38, [x, 0.36, 0.62], [0.5, 0, 0])),
  ],
  console: () => [
    caixa(0.62, 2, 1.5, 0x15171c), caixa(0.7, 1.72, 1.36, 0x1f2229), ...[-0.62, -0.46, -0.3, -0.14, 0.02].map((y) => caixa(0.72, 0.05, 1.44, 0x0c0d11, [0, y, 0.05])),
    caixa(0.2, 0.42, 0.06, 0x3a6df0, [0, 0.62, 0.75]), bola(0.06, 0x4dff6a, [0, 0.28, 0.75]), caixa(1, 0.1, 1.5, 0x2a4fc0, [0, -1.03, 0]),
  ],
  caixa: () => [caixa(1.5, 1.24, 1.5, 0xb98a55, [0, -0.1, 0]), caixa(0.3, 1.27, 1.53, 0xe0c79c, [0, -0.1, 0]), caixa(1.56, 0.1, 1.56, 0x99703f, [0, 0.55, 0]), caixa(0.44, 0.3, 0.03, 0xf4efe3, [0.4, -0.3, 0.77])],
  visto: () => [caixa(1.42, 1.8, 0.16, 0xf0f2f6), caixa(0.6, 0.22, 0.26, 0x6c7588, [0, 0.9, 0]), ...[0.42, 0, -0.42].flatMap((y, i) => [caixa(0.24, 0.24, 0.2, i < 2 ? 0x2fbf71 : 0xc3cad6, [-0.42, y, 0.02]), caixa(0.66, 0.1, 0.2, 0x7d879b, [0.18, y, 0.02])])],
  prisma: () => [peca(new CylinderGeometry(0.98, 0.98, 1.1, 3), 0xd7e6ff, [0, -0.1, 0], [Q, 0, 0]), caixa(0.9, 0.05, 0.05, 0xffffff, [-0.95, 0.06, 0], [0, 0, 0.2]), ...[0xff4b4b, 0xffc93c, 0x47d977, 0x4b8dff].map((k, i) => caixa(0.9, 0.06, 0.05, k, [0.98, 0.12 - i * 0.12, 0], [0, 0, 0.05 - i * 0.13]))],
  alvo: () => [anel(0.98, 0.09, 0xd2b46a), anel(0.62, 0.06, 0x7fd0ff), peca(new DodecahedronGeometry(0.28, 0), 0x7fd0ff), ...[0, 1, 2, 3].map((i) => peca(new ConeGeometry(0.13, 0.5, 4), 0xe9cf8a, [Math.cos(i * Q) * 1.02, Math.sin(i * Q) * 1.02, 0], [0, 0, i * Q + Q]))],
  carrinho: () => [
    caixa(1.3, 0.74, 0.86, 0xff7a2e, [0.1, 0.1, 0]), caixa(1.1, 0.5, 0.92, 0xffa464, [0.1, 0.14, 0]), caixa(0.1, 1.15, 0.1, 0xb8c0cc, [-0.68, 0.12, 0], [0, 0, 0.24]), caixa(0.46, 0.1, 0.8, 0xb8c0cc, [-0.98, 0.66, 0]), caixa(1.2, 0.09, 0.7, 0xb8c0cc, [0.04, -0.46, 0]),
    ...([[-0.44, 0.34], [0.58, 0.34], [-0.44, -0.34], [0.58, -0.34]] as const).map(([x, z]) => tubo(0.2, 0.2, 0.14, 0x2b2f38, [x, -0.76, z], [Q, 0, 0])),
  ],
};

export const criarIcone = (i: Icone) => mergeGeometries(FORMAS[i]());
