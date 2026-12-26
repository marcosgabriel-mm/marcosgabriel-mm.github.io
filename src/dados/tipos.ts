export type Idioma = 'pt' | 'en';

export type Icone =
  | 'livro' | 'd20' | 'nota' | 'cruz' | 'nuvem' | 'bloco' | 'moeda' | 'chip' | 'cracha'
  | 'antena' | 'loja' | 'console' | 'caixa' | 'visto' | 'prisma' | 'alvo' | 'carrinho';

/** Um projeto pronto para a tela. Gerado por scripts/projetos.mjs a partir de content/projetos.json e do GitHub. */
export interface Projeto {
  id: string;
  nome: string;
  nomeEn?: string;
  desc: Record<Idioma, string>;
  stack: string[];
  icone: Icone;
  /** commits que contam para a altura das torres */
  commits: number;
  /** data do primeiro commit e do último (AAAA-MM-DD) */
  criado: string;
  atualizado: string;
  /** página do código no GitHub */
  url: string;
  site?: string;
  /** entrou sozinho, sem texto em content/projetos.json */
  auto?: boolean;
}

export interface DadosProjetos {
  /** quando os números foram lidos do GitHub (ISO) */
  geradoEm: string;
  projetos: Projeto[];
}
