#!/usr/bin/env node
/**
 * Lê content/projetos.json, conta os commits no GitHub e grava src/dados/projetos.json.
 * Repositório público do dono que não está nesse arquivo entra sozinho, com os dados do próprio GitHub.
 * Uso: node scripts/projetos.mjs   (GITHUB_TOKEN ou GH_TOKEN evita o limite de 60 pedidos por hora)
 * Se a API falhar, os números antigos ficam: o deploy nunca quebra por causa dela.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENTRADA = new URL('../content/projetos.json', import.meta.url);
const SAIDA = new URL('../src/dados/projetos.json', import.meta.url);

/** Número da última página no cabeçalho Link. Com per_page=1, é a quantidade de commits. */
export function ultimaPagina(link) {
  const url = /<([^>]+)>;\s*rel="last"/.exec(link ?? '')?.[1];
  return url ? Number(new URL(url).searchParams.get('page')) : null;
}

/** Junta o texto escrito à mão com os números lidos dos repositórios do projeto. */
export function juntar(projeto, lidos) {
  const comCommit = lidos.filter((l) => l.commits > 0);
  if (!comCommit.length) return null;
  const { id, nome, nomeEn, desc, stack, icone, site, repos, auto } = projeto;
  return {
    id, nome, ...(nomeEn && { nomeEn }), desc, stack, icone,
    commits: comCommit.reduce((s, l) => s + l.commits, 0),
    criado: comCommit.map((l) => l.primeiro).sort()[0],
    atualizado: comCommit.map((l) => l.ultimo).sort().at(-1),
    url: `https://github.com/${repos[0]}`,
    ...(site && { site }),
    ...(auto && { auto }),
  };
}

const SIGLAS = new Set(['api', 'ui', 'ia', 'ai', 'iot', 'cli', 'sql', 'crm', 'pdf', 'rpg', 'mqtt', 'ufc', 'esp32', 'lora32', 'nlw', 'ps2']);

/** retail-connect-api vira Retail Connect API. */
export const nomeBonito = (repo) =>
  repo
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((p) => (SIGLAS.has(p.toLowerCase()) ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join(' ');

const ICONES = {
  chip: ['C++', 'C', 'Rust', 'Assembly', 'MicroPython'],
  caixa: ['Python', 'Java', 'C#', 'Go', 'PHP', 'Ruby'],
  prisma: ['TypeScript', 'JavaScript', 'HTML', 'CSS', 'SCSS', 'Vue', 'Svelte', 'Astro'],
  cracha: ['Dart', 'Kotlin', 'Swift'],
  nuvem: ['Shell', 'Dockerfile', 'HCL', 'PowerShell'],
};
export const iconeDe = (linguagem) => Object.keys(ICONES).find((i) => ICONES[i].includes(linguagem)) ?? 'livro';

/** Quais repositórios entram sozinhos: públicos, criados pelo dono, que ninguém listou nem mandou ignorar. */
export function descobrir(repos, { projetos, ignorar = [] }, idsListados = new Set()) {
  const fora = new Set([...projetos.flatMap((p) => p.repos), ...ignorar].map((r) => r.toLowerCase()));
  const usados = new Set(projetos.map((p) => p.id));
  return repos
    .filter((r) => r.private === false && !r.fork && !fora.has(r.full_name.toLowerCase()) && !idsListados.has(r.id))
    .map((r) => {
      let id = r.name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || String(r.id);
      if (usados.has(id)) id += `-${r.id}`;
      usados.add(id);
      const texto = r.description?.trim();
      return {
        id, nome: nomeBonito(r.name), repos: [r.full_name], contar: 'todos', icone: iconeDe(r.language), stack: r.language ? [r.language] : [],
        desc: {
          pt: texto || (r.language ? `Projeto em ${r.language}.` : 'Projeto no GitHub.'),
          en: texto || (r.language ? `A project in ${r.language}.` : 'A project on GitHub.'),
        },
        ...(/^https?:\/\//.test(r.homepage ?? '') && { site: r.homepage }),
        auto: true,
      };
    });
}

/** As três linguagens que mais pesam, sem as que mal aparecem. */
export function principais(linguagens) {
  const total = Object.values(linguagens).reduce((s, n) => s + n, 0);
  return Object.entries(linguagens).filter(([, n]) => n >= total * 0.05).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([l]) => l);
}

/** Projeto que falhou usa o número antigo. Se também não há antigo, ou se o repositório deixou de ser público (null), sai da lista. */
export function montar(projetos, novos, antigos) {
  return projetos
    .map((p) => (novos.has(p.id) ? novos.get(p.id) : antigos.find((a) => a.id === p.id)))
    .filter(Boolean)
    .sort((a, b) => b.commits - a.commits || a.id.localeCompare(b.id));
}

async function pedir(caminho) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const r = await fetch(`https://api.github.com/${caminho}`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build', ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw Object.assign(new Error(`${r.status} em ${caminho.split('?')[0]}`), { status: r.status });
  return { corpo: await r.json(), link: r.headers.get('link'), url: r.url };
}

async function lerRepo(repo, autor) {
  const base = `repos/${repo}/commits?per_page=1${autor ? `&author=${autor}` : ''}`;
  const dia = (c) => c.commit.author.date.slice(0, 10);
  let resposta;
  try {
    resposta = await pedir(base);
  } catch (e) {
    // 404: apagado ou privado. 409: ainda vazio. Nos dois casos não há o que mostrar.
    if (e.status === 404 || e.status === 409) return { commits: 0 };
    throw e;
  }
  const { corpo, link, url } = resposta;
  // repositório que mudou de nome responde por outro endereço, com o número dele
  const id = Number(/\/repositories\/(\d+)\//.exec(url)?.[1]) || undefined;
  if (!corpo.length) return { commits: 0, id };
  const total = ultimaPagina(link) ?? corpo.length;
  const velho = total > 1 ? (await pedir(`${base}&page=${total}`)).corpo[0] : corpo[0];
  return { commits: total, ultimo: dia(corpo[0]), primeiro: dia(velho), id };
}

async function principal() {
  const conteudo = JSON.parse(fs.readFileSync(ENTRADA, 'utf8'));
  const { dono, projetos } = conteudo;
  const atual = fs.existsSync(SAIDA) ? JSON.parse(fs.readFileSync(SAIDA, 'utf8')) : { projetos: [] };
  const novos = new Map();
  const ids = new Set();
  const ler = async (lista) => {
    const fila = [...lista];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let p = fila.shift(); p; p = fila.shift()) {
          try {
            const lidos = await Promise.all(p.repos.map((r) => lerRepo(r, p.contar === 'autor' ? dono : null)));
            lidos.forEach((l) => l.id && ids.add(l.id));
            if (p.auto) p.stack = principais((await pedir(`repos/${p.repos[0]}/languages`)).corpo);
            novos.set(p.id, juntar(p, lidos));
          } catch (e) {
            console.warn(`aviso: ${p.id} ficou com os números antigos (${e.message})`);
          }
        }
      }),
    );
  };
  await ler(projetos);
  let sozinhos;
  try {
    // este endereço só devolve repositórios públicos, mesmo com token
    const { corpo } = await pedir(`users/${dono}/repos?type=owner&sort=created&per_page=100`);
    sozinhos = descobrir(corpo, conteudo, ids);
    await ler(sozinhos);
  } catch (e) {
    console.warn(`aviso: não deu para procurar projetos novos (${e.message})`);
    sozinhos = atual.projetos.filter((p) => p.auto);
  }
  if (![...novos.values()].some(Boolean)) return console.warn('aviso: o GitHub não respondeu. Nada foi alterado.');
  const lista = montar([...projetos, ...sozinhos], novos, atual.projetos);
  fs.writeFileSync(SAIDA, JSON.stringify({ geradoEm: new Date().toISOString(), projetos: lista }, null, 2) + '\n');
  console.log(`projetos: ${lista.length}, commits: ${lista.reduce((s, p) => s + p.commits, 0)}`);
  console.log(lista.map((p) => `${String(p.commits).padStart(4)}  ${p.id}  ${p.criado} a ${p.atualizado}`).join('\n'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await principal();
