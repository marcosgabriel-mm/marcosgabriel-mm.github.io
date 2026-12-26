import { REVISION } from 'three';
import { geradoEm, projetos, totalCommits, useEstado, type Formato } from '../estado';
import { som, type ModoSom } from '../som';
import { Barra } from './Barra';
import { useControle, useLista } from './controle';
import { CONTATOS, HABILIDADES, useTextos } from './textos';

const voltar = () => {
  som.efeito('voltar');
  useEstado.getState().ir('menu');
};
/** Em tela pequena os formatos de TV não valem (index.css), então a opção nem aparece. */
const TELA_GRANDE = matchMedia('(min-width: 761px) and (min-height: 561px)');
const proximo = <T,>(l: readonly T[], v: T, d: number) => l[(l.indexOf(v) + d + l.length) % l.length];

export function Sobre() {
  const t = useTextos();
  useControle({ o: voltar });
  return (
    <main className="folha sobre">
      <div className="rolagem">
        <header>
          <img src="/foto.webp" width="96" height="96" alt={t.foto} />
          <h1>
            Marcos Gabriel <small>{t.cargo}</small>
          </h1>
        </header>
        {t.bio.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <h2>{t.habilidades}</h2>
        <dl>
          {HABILIDADES.map((h, i) => (
            <div key={t.grupos[i]}>
              <dt>{t.grupos[i]}</dt>
              <dd>{h.join(', ')}</dd>
            </div>
          ))}
        </dl>
        <nav>
          <a href="/curriculo-marcos-gabriel.pdf" download>
            {t.curriculo}
          </a>
        </nav>
      </div>
      <Barra itens={[{ b: 'o', texto: t.voltar, acao: voltar }]} />
    </main>
  );
}

export function Contato() {
  const t = useTextos();
  const l = useLista(CONTATOS.length);
  const abrir = (i: number) => {
    som.efeito('confirmar');
    const { url } = CONTATOS[i];
    if (url.startsWith('mailto:')) location.href = url;
    else window.open(url, '_blank', 'noopener');
  };
  useControle({ cima: () => l.mover(-1), baixo: () => l.mover(1), x: () => abrir(l.sel), o: voltar });
  return (
    <main className="folha lista">
      <h1>{t.contato}</h1>
      <ul>
        {CONTATOS.map((c, i) => (
          <li key={c.nome}>
            <a href={c.url} target="_blank" rel="noopener" {...l.item(i)} onClick={() => som.efeito('confirmar')}>
              <span>{c.nome}</span>
              <span>{c.valor}</span>
            </a>
          </li>
        ))}
      </ul>
      <Barra itens={[{ b: 'x', texto: t.abrir, acao: () => abrir(l.sel) }, { b: 'o', texto: t.voltar, acao: voltar }]} />
    </main>
  );
}

export function Config() {
  const t = useTextos();
  const e = useEstado();
  const linhas: { nome: string; valor: string; mudar: (d: number) => void }[] = [
    { nome: t.idioma, valor: t.nomeIdioma, mudar: () => e.ajustar({ idioma: e.idioma === 'pt' ? 'en' : 'pt' }) },
    { nome: t.som, valor: t.sons[e.som], mudar: (d) => e.ajustar({ som: proximo<ModoSom>(['original', 'recriado', 'mudo'], e.som, d) }) },
    ...(TELA_GRANDE.matches ? [{ nome: t.formato, valor: t.formatos[e.formato], mudar: (d: number) => e.ajustar({ formato: proximo<Formato>(['cheia', '16:9', '4:3'], e.formato, d) }) }] : []),
    { nome: t.tv, valor: e.tv ? t.ligado : t.desligado, mudar: () => e.ajustar({ tv: !e.tv }) },
    { nome: t.rever, valor: t.reproduzir, mudar: () => e.ir('boot') },
  ];
  const l = useLista(linhas.length);
  const mudar = (i: number, d = 1) => {
    linhas[i].mudar(d);
    som.efeito('confirmar');
  };
  const lado = (d: number) => l.sel < linhas.length - 1 && mudar(l.sel, d);
  useControle({ cima: () => l.mover(-1), baixo: () => l.mover(1), esquerda: () => lado(-1), direita: () => lado(1), x: () => mudar(l.sel), o: voltar });
  return (
    <main className="folha lista">
      <h1>{t.config}</h1>
      <ul>
        {linhas.map((x, i) => (
          <li key={i}>
            <button type="button" {...l.item(i)} onClick={() => mudar(i)}>
              <span>{x.nome}</span>
              <span>{x.valor}</span>
            </button>
          </li>
        ))}
      </ul>
      <Barra itens={[{ b: 'x', texto: t.mudar, acao: () => mudar(l.sel) }, { b: 'o', texto: t.voltar, acao: voltar }]} />
    </main>
  );
}

export function Versao() {
  const t = useTextos();
  const idioma = useEstado((e) => e.idioma);
  const modo = useEstado((e) => e.som);
  useControle({ o: voltar });
  const linhas = [
    [t.v.console, `MGM-${projetos.length}${String(totalCommits).padStart(3, '0')}`],
    [t.v.motor, `React 19, Three.js r${REVISION}`],
    [t.v.som, modo === 'recriado' ? t.somRecriado : t.sons[modo]],
    [t.v.dados, new Date(geradoEm).toLocaleDateString(idioma === 'pt' ? 'pt-BR' : 'en-US')],
    [t.v.torres, t.ref],
  ];
  return (
    <main className="folha lista versao">
      <h1>{t.versao}</h1>
      <dl>
        {linhas.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
      <p className="aviso">{t.v.aviso}</p>
      <Barra itens={[{ b: 'o', texto: t.voltar, acao: voltar }]} />
    </main>
  );
}
