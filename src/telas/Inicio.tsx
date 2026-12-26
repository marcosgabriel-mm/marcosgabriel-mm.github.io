import { useState } from 'react';
import { useEstado } from '../estado';
import { som } from '../som';
import { Barra } from './Barra';
import { useControle, useLista } from './controle';
import { useTextos } from './textos';

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** O navegador só libera som depois de um gesto. O botão de ligar resolve isso e já conta quem é o dono do console. */
export function Ligar() {
  const t = useTextos();
  const [ligado, setLigado] = useState(false);
  const ligar = (mudo = false) => {
    if (ligado) return;
    setLigado(true);
    if (mudo) useEstado.getState().ajustar({ som: 'mudo' });
    void som.iniciar();
    setTimeout(() => useEstado.getState().ir(calmo() ? 'menu' : 'boot'), 520);
  };
  useControle({ x: () => ligar() });
  return (
    <main className="ligar" data-ligado={ligado || undefined}>
      <h1>
        Marcos Gabriel <small>{t.cargo}</small>
      </h1>
      <button type="button" className="energia" data-item onClick={() => ligar()} autoFocus>
        <i className="led" />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.5v8M7 6.6a7 7 0 1 0 10 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{t.ligar}</span>
      </button>
      <button type="button" className="discreto" onClick={() => ligar(true)}>
        {t.semSom}
      </button>
    </main>
  );
}

export function Boot() {
  const t = useTextos();
  const pular = () => useEstado.getState().ir('menu');
  useControle({ qualquer: pular });
  return (
    <main className="boot" onClick={pular}>
      <p className="letreiro">Marcos Gabriel</p>
      <button type="button" className="discreto pular" onClick={pular}>
        {t.pular}
      </button>
    </main>
  );
}

export function Menu() {
  const t = useTextos();
  const { ir } = useEstado.getState();
  const itens = [
    ['navegador', t.projetos], ['torres', t.torres], ['sobre', t.sobre], ['contato', t.contato], ['config', t.config],
  ] as const;
  const l = useLista(itens.length, Math.max(0, itens.findIndex((i) => i[0] === ultimo)));
  const abrir = (i: number) => {
    ultimo = itens[i][0];
    som.efeito('confirmar');
    ir(itens[i][0]);
  };
  const versao = () => {
    som.efeito('confirmar');
    ir('versao');
  };
  useControle({ cima: () => l.mover(-1), baixo: () => l.mover(1), x: () => abrir(l.sel), triangulo: versao });
  return (
    <main className="menu">
      <h1 className="so-leitor">Marcos Gabriel, {t.cargo}</h1>
      <ul>
        {itens.map(([id, texto], i) => (
          <li key={id}>
            <button type="button" {...l.item(i)} onClick={() => abrir(i)}>
              {texto}
            </button>
          </li>
        ))}
      </ul>
      <Barra itens={[{ b: 'x', texto: t.entrar, acao: () => abrir(l.sel) }, { b: 'triangulo', texto: t.versao, acao: versao }]} />
    </main>
  );
}
/** o menu lembra de onde você saiu */
let ultimo: string = 'navegador';

export function Vermelha() {
  const t = useTextos();
  const menu = () => {
    if (location.pathname !== '/') location.href = '/#/menu';
    else useEstado.getState().ir('menu');
  };
  useControle({ x: menu, o: menu });
  return (
    <main className="vermelha">
      <h1>{t.erro}</h1>
      <p>{t.erro2}</p>
      <Barra itens={[{ b: 'x', texto: t.irMenu, acao: menu }]} />
    </main>
  );
}
