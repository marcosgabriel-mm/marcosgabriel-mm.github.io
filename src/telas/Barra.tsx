import type { Botao } from './controle';

const FORMA: Record<'x' | 'o' | 'triangulo', { cor: string; d: string }> = {
  x: { cor: '#8fb0ff', d: 'M7 7l10 10M17 7L7 17' },
  o: { cor: '#ff7d8c', d: 'M12 6.4a5.6 5.6 0 1 0 0 11.2a5.6 5.6 0 1 0 0-11.2' },
  triangulo: { cor: '#5fe0bd', d: 'M12 6.2l6 10.6H6z' },
};

function Simbolo({ b }: { b: Botao }) {
  if (b === 'esquerda' || b === 'direita')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={b === 'esquerda' ? 'M15 6l-7 6 7 6z' : 'M9 6l7 6-7 6z'} fill="#d5dbe8" />
      </svg>
    );
  const f = FORMA[b as 'x'];
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11.2" fill="#1b1e26" stroke="#4a5060" strokeWidth=".8" />
      <path d={f.d} fill="none" stroke={f.cor} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface ItemBarra { b: Botao; texto: string; acao: () => void }

/** Rodapé do console. Cada legenda também é um botão, para o toque e o mouse. */
export function Barra({ itens }: { itens: ItemBarra[] }) {
  return (
    <footer className="barra">
      {itens.map((i) => (
        <button key={i.b} type="button" onClick={i.acao}>
          <Simbolo b={i.b} />
          <span>{i.texto}</span>
        </button>
      ))}
    </footer>
  );
}
