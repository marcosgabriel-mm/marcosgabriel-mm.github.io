import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Motor } from '../cena/motor';
import type { Projeto } from '../dados/tipos';
import { projetos, totalCommits, useEstado } from '../estado';
import { som } from '../som';
import { Barra } from './Barra';
import { useControle } from './controle';
import { mesAno, useTextos } from './textos';

type Props = { motor: Motor | null };
const useNome = () => {
  const i = useEstado((e) => e.idioma);
  return (p: Projeto) => (i === 'en' && p.nomeEn) || p.nome;
};

const voltarAoMenu = () => {
  som.efeito('voltar');
  useEstado.getState().ir('menu');
};

/** O cartão de memória: a grade é HTML transparente, e o 3D desenha cada ícone no lugar do botão. */
export function Navegador({ motor }: Props) {
  const t = useTextos();
  const nome = useNome();
  const idioma = useEstado((e) => e.idioma);
  const foco = useEstado((e) => e.foco);
  const { ir, focar } = useEstado.getState();
  const grade = useRef<HTMLUListElement>(null);
  const colunas = useRef(1);
  const p = projetos[foco];

  useLayoutEffect(() => {
    const g = grade.current!;
    const medir = () => {
      const c = g.closest('.palco')!.getBoundingClientRect();
      const b = [...g.querySelectorAll<HTMLElement>('.vaga')].map((v) => v.getBoundingClientRect());
      colunas.current = Math.max(1, b.filter((r) => Math.abs(r.top - b[0].top) < 4).length);
      const r = g.getBoundingClientRect();
      motor?.vagas([r.top - c.top, r.bottom - c.top], b.map((r) => ({ x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2, lado: Math.min(r.width, r.height) })));
    };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(g);
    g.addEventListener('scroll', medir, { passive: true });
    return () => {
      o.disconnect();
      g.removeEventListener('scroll', medir);
    };
  }, [motor]);

  const andar = (d: number) => {
    const i = foco + d;
    if (i < 0 || i >= projetos.length) return;
    focar(i);
    som.efeito('cursor');
    const b = grade.current?.querySelectorAll<HTMLElement>('button')[i];
    b?.focus({ preventScroll: true });
    b?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const abrir = (i = foco) => {
    som.efeito('logo');
    ir('projeto', i);
  };
  useControle({ esquerda: () => andar(-1), direita: () => andar(1), cima: () => andar(-colunas.current), baixo: () => andar(colunas.current), x: () => abrir(), o: voltarAoMenu });

  return (
    <main className="navegador">
      <header>
        <div>
          <h1>{t.cartao}</h1>
          <p>{t.resumo(projetos.length, totalCommits)}</p>
        </div>
        <div className="escolhido" aria-live="polite">
          <strong>{nome(p)}</strong>
          <p>
            {t.commits(p.commits)}, {mesAno(p.atualizado, idioma)}
          </p>
        </div>
      </header>
      <ul ref={grade}>
        {projetos.map((q, i) => (
          <li key={q.id}>
            <button
              type="button" data-item data-sel={i === foco || undefined} onClick={() => abrir(i)} onFocus={() => focar(i)}
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse' && useEstado.getState().foco !== i) {
                  focar(i);
                  som.efeito('cursor');
                }
              }}
            >
              <span className="vaga" />
              <span className="nome">{nome(q)}</span>
            </button>
          </li>
        ))}
      </ul>
      <Barra itens={[{ b: 'x', texto: t.entrar, acao: () => abrir() }, { b: 'o', texto: t.voltar, acao: voltarAoMenu }]} />
    </main>
  );
}

export function Torres({ motor }: Props) {
  const t = useTextos();
  const nome = useNome();
  const foco = useEstado((e) => e.foco);
  const { ir, focar } = useEstado.getState();
  const etiqueta = useRef<HTMLDivElement>(null);
  const cabeca = useRef<HTMLElement>(null);
  const p = projetos[foco];

  useEffect(() => {
    if (!motor) return;
    motor.escolhendo = true;
    motor.aoQuadro = () => {
      const a = motor.ancora(useEstado.getState().foco);
      const e = etiqueta.current;
      if (!e) return;
      const meio = e.firstElementChild!.clientWidth / 2 + 12;
      const { clientWidth: w, clientHeight: h } = e.parentElement!;
      // em pé, o nome fica abaixo do texto do topo
      const cab = cabeca.current!;
      const topo = w < h * 0.9 ? cab.offsetTop + cab.offsetHeight + e.firstElementChild!.clientHeight + 12 : 64;
      e.style.transform = `translate(${Math.round(Math.min(w - meio, Math.max(meio, a.x)))}px, ${Math.round(Math.max(topo, a.y))}px)`;
      e.style.opacity = '1';
    };
    return () => {
      motor.escolhendo = false;
      motor.aoQuadro = () => undefined;
    };
  }, [motor]);

  const andar = (d: number) => {
    focar(foco + d);
    som.efeito('cursor');
  };
  const abrir = () => {
    som.efeito('confirmar');
    ir('projeto');
  };
  useControle({ esquerda: () => andar(-1), direita: () => andar(1), cima: () => andar(-1), baixo: () => andar(1), x: abrir, o: voltarAoMenu });

  return (
    <main
      className="torres"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !motor) return;
        e.currentTarget.style.cursor = motor.apontar(e.clientX, e.clientY) >= 0 ? 'pointer' : '';
      }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button') || !motor) return;
        const i = motor.apontar(e.clientX, e.clientY);
        if (i < 0) return;
        if (i === foco) abrir();
        else andar(i - foco);
      }}
    >
      <header ref={cabeca}>
        <h1>{t.torres}</h1>
        <p>{t.regra}</p>
      </header>
      <div className="etiqueta" ref={etiqueta} aria-live="polite">
        <div>
          <strong>{nome(p)}</strong>
          <span>{t.commits(p.commits)}</span>
        </div>
      </div>
      <Barra
        itens={[
          { b: 'esquerda', texto: t.anterior, acao: () => andar(-1) }, { b: 'direita', texto: t.proximo, acao: () => andar(1) },
          { b: 'x', texto: t.abrir, acao: abrir }, { b: 'o', texto: t.voltar, acao: voltarAoMenu },
        ]}
      />
    </main>
  );
}

/** Abrir um projeto pelo cartão passa pelo letreiro, como o console ao reconhecer o disco. */
const vistos = new Set<string>();

export function PaginaProjeto() {
  const t = useTextos();
  const nome = useNome();
  const idioma = useEstado((e) => e.idioma);
  const foco = useEstado((e) => e.foco);
  const origem = useEstado((e) => e.origem);
  const { ir } = useEstado.getState();
  const p = projetos[foco];
  const [letreiro, setLetreiro] = useState(() => origem === 'navegador' && !vistos.has(p.id) && !matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    vistos.add(p.id);
  }, [p.id]);
  useEffect(() => {
    if (!letreiro) return;
    const r = setTimeout(() => setLetreiro(false), 1500);
    return () => clearTimeout(r);
  }, [letreiro]);

  const voltar = () => {
    som.efeito('voltar');
    ir(origem);
  };
  const andar = (d: number) => {
    som.efeito('cursor');
    ir('projeto', (foco + d + projetos.length) % projetos.length);
  };
  useControle(letreiro ? { qualquer: () => setLetreiro(false) } : { esquerda: () => andar(-1), direita: () => andar(1), o: voltar, x: () => window.open(p.site ?? p.url, '_blank', 'noopener') });

  if (letreiro)
    return (
      <main className="letreiro-projeto" onClick={() => setLetreiro(false)}>
        <p aria-label={nome(p)}>
          {[...nome(p)].map((l, i) => (
            <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 28}ms` }}>
              {l === ' ' ? '\u00a0' : l}
            </span>
          ))}
        </p>
      </main>
    );
  return (
    <main className="projeto">
      <article key={p.id}>
        <h1>{nome(p)}</h1>
        <p className="numero">
          <b>{p.commits}</b> {p.commits === 1 ? t.umCommit : t.variosCommits}
        </p>
        <p className="desc">{p.desc[idioma]}</p>
        <dl>
          <dt>{t.feito}</dt>
          <dd>{p.stack.join(', ')}</dd>
          <dt>{t.periodo}</dt>
          <dd>{mesAno(p.criado, idioma) === mesAno(p.atualizado, idioma) ? mesAno(p.criado, idioma) : `${mesAno(p.criado, idioma)} ${t.ate} ${mesAno(p.atualizado, idioma)}`}</dd>
        </dl>
        <nav>
          {p.site && (
            <a href={p.site} target="_blank" rel="noopener">
              {t.site}
            </a>
          )}
          <a href={p.url} target="_blank" rel="noopener">
            {t.codigo}
          </a>
        </nav>
      </article>
      <Barra
        itens={[
          { b: 'esquerda', texto: t.anterior, acao: () => andar(-1) }, { b: 'direita', texto: t.proximo, acao: () => andar(1) },
          { b: 'o', texto: t.voltar, acao: voltar },
        ]}
      />
    </main>
  );
}
