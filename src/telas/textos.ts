import type { Idioma } from '../dados/tipos';
import { useEstado } from '../estado';

const pt = {
  cargo: 'Desenvolvedor',
  ligar: 'Aperte para ligar', semSom: 'Ligar sem som', pular: 'Pular a abertura',
  projetos: 'Projetos', torres: 'Torres', sobre: 'Sobre mim', contato: 'Contato', config: 'Configuração do sistema', versao: 'Versão',
  entrar: 'Entrar', voltar: 'Voltar', abrir: 'Abrir', mudar: 'Mudar', anterior: 'Anterior', proximo: 'Próximo',
  cartao: 'Memory Card', resumo: (p: number, c: number) => `${p} projetos, ${c} commits`,
  commits: (n: number) => (n === 1 ? '1 commit' : `${n} commits`), umCommit: 'commit', variosCommits: 'commits',
  regra: 'A altura vem dos commits no GitHub. Com 14, 24, 34, 44 e 54 commits, o projeto ganha mais uma torre: é a regra da abertura do PS2, trocando partidas por commits.',
  codigo: 'Código no GitHub', site: 'Abrir o site', periodo: 'Período', feito: 'Feito com', ate: 'a',
  bio: [
    'Sou desenvolvedor no Grupo Zenir e estudo Engenharia de Software na UFC, em Russas. Meu foco é back-end, sistemas embarcados e IoT: APIs, bancos de dados e o código que roda dentro da placa.',
    'Antes, passei pela Residência em Software da Iuul, com Node.js, Python, PostgreSQL e Docker.',
    'Também contribuí com um projeto de Internet of Underground Things para agricultura, com sensores RFID que acompanham o solo e ajudam a economizar água.',
  ],
  habilidades: 'Habilidades', grupos: ['Linguagens', 'Web e mobile', 'Dados', 'Ferramentas'], curriculo: 'Baixar currículo (PDF)', foto: 'Foto de Marcos Gabriel',
  idioma: 'Idioma', nomeIdioma: 'Português', som: 'Som', sons: { original: 'Original do console', recriado: 'Recriado', mudo: 'Desligado' },
  formato: 'Formato da tela', formatos: { cheia: 'Cheia', '16:9': '16:9', '4:3': '4:3' }, tv: 'Imagem de TV', ligado: 'Ligada', desligado: 'Desligada', rever: 'Ver a abertura de novo', reproduzir: 'Iniciar',
  v: { console: 'Console', motor: 'Imagem', som: 'Som', dados: 'Commits lidos em', torres: 'Regra das torres', aviso: 'Homenagem de fã, sem ligação com a Sony. PlayStation é marca da Sony Interactive Entertainment. Os sons originais pertencem a ela.' },
  somRecriado: 'Web Audio, gerado na hora', ref: 'notas do PS2BootInspectionTool (MIT)',
  erro: 'Este endereço não existe.', erro2: 'Volte ao menu e escolha um projeto.', irMenu: 'Ir para o menu',
};

const en: typeof pt = {
  cargo: 'Developer',
  ligar: 'Press to turn on', semSom: 'Turn on without sound', pular: 'Skip the intro',
  projetos: 'Projects', torres: 'Towers', sobre: 'About me', contato: 'Contact', config: 'System Configuration', versao: 'Version',
  entrar: 'Enter', voltar: 'Back', abrir: 'Open', mudar: 'Change', anterior: 'Previous', proximo: 'Next',
  cartao: 'Memory Card', resumo: (p, c) => `${p} projects, ${c} commits`,
  commits: (n) => (n === 1 ? '1 commit' : `${n} commits`), umCommit: 'commit', variosCommits: 'commits',
  regra: 'Height comes from GitHub commits. At 14, 24, 34, 44 and 54 commits a project earns another tower: the PS2 startup rule, with commits instead of play sessions.',
  codigo: 'Code on GitHub', site: 'Open the site', periodo: 'Period', feito: 'Built with', ate: 'to',
  bio: [
    'I am a developer at Grupo Zenir and I study Software Engineering at UFC, in Russas, Brazil. My focus is back end, embedded systems and IoT: APIs, databases and the code that runs on the board itself.',
    'Before that, I was in the Iuul software residency, working with Node.js, Python, PostgreSQL and Docker.',
    'I also contributed to an Internet of Underground Things project for farming, with RFID sensors that monitor the soil and help save water.',
  ],
  habilidades: 'Skills', grupos: ['Languages', 'Web and mobile', 'Data', 'Tools'], curriculo: 'Download résumé (PDF, Portuguese)', foto: 'Photo of Marcos Gabriel',
  idioma: 'Language', nomeIdioma: 'English', som: 'Sound', sons: { original: 'Original console', recriado: 'Recreated', mudo: 'Off' },
  formato: 'Screen Size', formatos: { cheia: 'Full', '16:9': '16:9', '4:3': '4:3' }, tv: 'TV picture', ligado: 'On', desligado: 'Off', rever: 'Watch the intro again', reproduzir: 'Start',
  v: { console: 'Console', motor: 'Picture', som: 'Sound', dados: 'Commits read on', torres: 'Tower rule', aviso: 'A fan tribute, not affiliated with Sony. PlayStation is a trademark of Sony Interactive Entertainment. The original sounds belong to them.' },
  somRecriado: 'Web Audio, generated live', ref: 'PS2BootInspectionTool notes (MIT)',
  erro: 'This address does not exist.', erro2: 'Go back to the menu and pick a project.', irMenu: 'Go to the menu',
};

const TEXTOS: Record<Idioma, typeof pt> = { pt, en };
export const useTextos = () => TEXTOS[useEstado((e) => e.idioma)];

/** AAAA-MM-DD ou ISO vira mês e ano, sem passar pelo fuso de quem visita */
export const mesAno = (d: string, i: Idioma) =>
  new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(i === 'pt' ? 'pt-BR' : 'en-US', { month: 'short', year: 'numeric' });

export const HABILIDADES = [
  ['TypeScript', 'JavaScript', 'Python', 'C', 'C++', 'Dart', 'SQL'],
  ['React', 'Node.js', 'Express', 'FastAPI', 'Flask', 'Flutter', 'Three.js'],
  ['PostgreSQL', 'MongoDB', 'SQLAlchemy', 'Sequelize'],
  ['Docker', 'Git', 'ESP-IDF', 'MQTT', 'LoRa', 'Figma', 'Postman'],
];

export const CONTATOS = [
  { nome: 'GitHub', valor: 'marcosgabriel-mm', url: 'https://github.com/marcosgabriel-mm' },
  { nome: 'LinkedIn', valor: 'marcos-gmesquita', url: 'https://www.linkedin.com/in/marcos-gmesquita' },
  { nome: 'E-mail', valor: 'mgmesquitamauricio@gmail.com', url: 'mailto:mgmesquitamauricio@gmail.com' },
];
