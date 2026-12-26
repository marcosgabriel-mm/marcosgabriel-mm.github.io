import { create } from 'zustand';
import dados from './dados/projetos.json';
import type { DadosProjetos, Idioma } from './dados/tipos';
import type { ModoSom } from './som/tipos';

export type Tela = 'desligado' | 'boot' | 'menu' | 'navegador' | 'torres' | 'projeto' | 'sobre' | 'contato' | 'config' | 'versao' | 'vermelha';
export type Formato = 'cheia' | '16:9' | '4:3';

export const { projetos, geradoEm } = dados as DadosProjetos;
export const totalCommits = projetos.reduce((s, p) => s + p.commits, 0);

interface Preferencias {
  idioma: Idioma;
  som: ModoSom;
  formato: Formato;
  tv: boolean;
}

interface Estado extends Preferencias {
  tela: Tela;
  /** de onde se abriu o projeto, para o ○ voltar ao lugar certo */
  origem: 'navegador' | 'torres';
  /** projeto em foco no navegador e nas torres */
  foco: number;
  ir(tela: Tela, foco?: number): void;
  focar(i: number): void;
  ajustar(p: Partial<Preferencias>): void;
}

const CHAVE = 'mgm-ps2';
const guardadas = ((): Partial<Preferencias> => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
  } catch {
    return {};
  }
})();

/** O endereço diz a tela: dá para mandar o link de um projeto e usar o voltar do navegador. */
export function lerEndereco(): { tela: Tela; foco?: number } | null {
  // no GitHub Pages, um caminho que não existe devolve esta mesma página
  if (location.pathname !== '/' && !location.pathname.endsWith('/index.html')) return { tela: 'vermelha' };
  const [rota, id] = location.hash.replace(/^#\/?/, '').split('/');
  if (!rota) return null;
  if (rota === 'projetos' && id) {
    const foco = projetos.findIndex((p) => p.id === id);
    return foco < 0 ? { tela: 'vermelha' } : { tela: 'projeto', foco };
  }
  const t = ({ menu: 'menu', projetos: 'navegador', torres: 'torres', sobre: 'sobre', contato: 'contato', config: 'config', versao: 'versao' } as Record<string, Tela>)[rota];
  return { tela: t ?? 'vermelha' };
}

const endereco = (t: Tela, foco: number) =>
  ({ navegador: '#/projetos', projeto: `#/projetos/${projetos[foco]?.id}`, menu: '#/menu', torres: '#/torres', sobre: '#/sobre', contato: '#/contato', config: '#/config', versao: '#/versao' } as Partial<Record<Tela, string>>)[t];

const inicio = lerEndereco();

export const useEstado = create<Estado>((set, get) => ({
  idioma: guardadas.idioma ?? (navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en'),
  som: guardadas.som ?? 'original',
  formato: guardadas.formato ?? 'cheia',
  tv: guardadas.tv ?? true,
  tela: inicio?.tela ?? 'desligado',
  origem: 'navegador',
  foco: inicio?.foco ?? 0,
  ir(tela, foco = get().foco) {
    const antes = get().tela;
    if (tela === antes && foco === get().foco) return;
    set({ tela, foco, ...(tela === 'projeto' && (antes === 'navegador' || antes === 'torres') ? { origem: antes } : {}) });
    const e = endereco(tela, foco);
    if (e && location.hash !== e) history.pushState(null, '', `/${e}`);
  },
  focar(i) {
    const n = projetos.length;
    set({ foco: ((i % n) + n) % n });
  },
  ajustar(p) {
    set(p);
    const { idioma, som, formato, tv } = get();
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ idioma, som, formato, tv }));
    } catch {
      /* navegação privada: a escolha vale só nesta visita */
    }
  },
}));

window.addEventListener('popstate', () => {
  const e = lerEndereco();
  useEstado.setState({ tela: e?.tela ?? 'menu', ...(e?.foco !== undefined ? { foco: e.foco } : {}) });
});
