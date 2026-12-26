import { useEffect, useRef, useState } from 'react';
import { som } from '../som';

export type Botao = 'cima' | 'baixo' | 'esquerda' | 'direita' | 'x' | 'o' | 'triangulo';
type Acoes = Partial<Record<Botao | 'qualquer', () => void>>;

const TECLAS: Record<string, Botao> = {
  ArrowUp: 'cima', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowRight: 'direita', w: 'cima', s: 'baixo', a: 'esquerda', d: 'direita',
  Enter: 'x', ' ': 'x', x: 'x', Escape: 'o', Backspace: 'o', o: 'o', t: 'triangulo', v: 'triangulo',
};
/** posição dos botões no padrão "standard" da Gamepad API */
const PAD: [number, Botao][] = [[12, 'cima'], [13, 'baixo'], [14, 'esquerda'], [15, 'direita'], [0, 'x'], [9, 'x'], [1, 'o'], [3, 'triangulo']];

/** Só a tela de cima da pilha escuta. */
const pilha: { current: Acoes }[] = [];

function apertar(b: Botao): boolean {
  const a = pilha.at(-1)?.current;
  const f = a?.[b] ?? a?.qualquer;
  f?.();
  return !!f;
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const b = TECLAS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!b) return;
  // um link ou botão fora da lista, alcançado com Tab, continua funcionando do jeito dele
  const foco = document.activeElement;
  if (b === 'x' && foco instanceof HTMLElement && foco.matches('a, button') && !foco.matches('[data-item]')) return;
  if (e.repeat && (b === 'x' || b === 'o' || b === 'triangulo')) return;
  if (apertar(b)) e.preventDefault();
});

let lendo = false;
const antes = new Map<Botao, number>();
function lerPad(agora: number) {
  const pads = navigator.getGamepads?.().filter(Boolean) ?? [];
  if (!pads.length) {
    lendo = false;
    return;
  }
  requestAnimationFrame(lerPad);
  const apertados = new Set<Botao>();
  for (const p of pads) {
    PAD.forEach(([i, b]) => p!.buttons[i]?.pressed && apertados.add(b));
    const [x = 0, y = 0] = p!.axes;
    if (Math.abs(x) > 0.6) apertados.add(x > 0 ? 'direita' : 'esquerda');
    if (Math.abs(y) > 0.6) apertados.add(y > 0 ? 'baixo' : 'cima');
  }
  // direcional repete depois de meio segundo, como no console. Os outros disparam uma vez
  for (const b of new Set(PAD.map((p) => p[1]))) {
    if (!apertados.has(b)) antes.delete(b);
    else if (!antes.has(b)) {
      antes.set(b, agora + 480);
      apertar(b);
    } else if (agora > antes.get(b)! && !['x', 'o', 'triangulo'].includes(b)) {
      antes.set(b, agora + 90);
      apertar(b);
    }
  }
}
addEventListener('gamepadconnected', () => {
  if (!lendo) {
    lendo = true;
    requestAnimationFrame(lerPad);
  }
});

export function useControle(acoes: Acoes) {
  const ref = useRef(acoes);
  useEffect(() => {
    ref.current = acoes;
  });
  useEffect(() => {
    pilha.push(ref);
    return () => {
      pilha.splice(pilha.indexOf(ref), 1);
    };
  }, []);
}

/** Lista vertical do console: setas andam, o foco do teclado acompanha e cada passo tem som. */
export function useLista(n: number, inicio = 0) {
  const [sel, setSel] = useState(inicio);
  const itens = useRef<(HTMLElement | null)[]>([]);
  const mover = (d: number) => {
    const i = (sel + d + n) % n;
    setSel(i);
    itens.current[i]?.focus({ preventScroll: false });
    som.efeito('cursor');
  };
  const item = (i: number) => ({
    'data-item': true,
    'data-sel': sel === i || undefined,
    ref: (el: HTMLElement | null) => {
      itens.current[i] = el;
    },
    onFocus: () => setSel(i),
    onPointerMove: (e: { pointerType: string }) => {
      if (e.pointerType === 'mouse' && sel !== i) {
        setSel(i);
        som.efeito('cursor');
      }
    },
  });
  return { sel, mover, item };
}
