#!/usr/bin/env node
/**
 * Lê content/projetos.json, conta os commits no GitHub e grava src/dados/projetos.json.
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
  const { id, nome, nomeEn, desc, stack, icone, site, repos } = projeto;
  return {
    id, nome, ...(nomeEn && { nomeEn }), desc, stack, icone,
    commits: comCommit.reduce((s, l) => s + l.commits, 0),
    criado: comCommit.map((l) => l.primeiro).sort()[0],
    atualizado: comCommit.map((l) => l.ultimo).sort().at(-1),
    url: `https://github.com/${repos[0]}`,
    ...(site && { site }),
  };
}

/** Projeto que falhou usa o número antigo. Se também não há antigo, sai da lista. */
export function montar(projetos, novos, antigos) {
  return projetos
    .map((p) => novos.get(p.id) ?? antigos.find((a) => a.id === p.id) ?? null)
    .filter(Boolean)
    .sort((a, b) => b.commits - a.commits || a.id.localeCompare(b.id));
}

async function pedir(caminho) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const r = await fetch(`https://api.github.com/${caminho}`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build', ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`${r.status} em ${caminho.split('?')[0]}`);
  return { corpo: await r.json(), link: r.headers.get('link') };
}

async function lerRepo(repo, autor) {
  const base = `repos/${repo}/commits?per_page=1${autor ? `&author=${autor}` : ''}`;
  const dia = (c) => c.commit.author.date.slice(0, 10);
  const { corpo, link } = await pedir(base);
  if (!corpo.length) return { commits: 0 };
  const total = ultimaPagina(link) ?? corpo.length;
  const velho = total > 1 ? (await pedir(`${base}&page=${total}`)).corpo[0] : corpo[0];
  return { commits: total, ultimo: dia(corpo[0]), primeiro: dia(velho) };
}

async function principal() {
  const { dono, projetos } = JSON.parse(fs.readFileSync(ENTRADA, 'utf8'));
  const atual = fs.existsSync(SAIDA) ? JSON.parse(fs.readFileSync(SAIDA, 'utf8')) : { projetos: [] };
  const novos = new Map();
  const fila = [...projetos];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let p = fila.shift(); p; p = fila.shift()) {
        try {
          const lidos = await Promise.all(p.repos.map((r) => lerRepo(r, p.contar === 'autor' ? dono : null)));
          const pronto = juntar(p, lidos);
          if (pronto) novos.set(p.id, pronto);
        } catch (e) {
          console.warn(`aviso: ${p.id} ficou com os números antigos (${e.message})`);
        }
      }
    }),
  );
  if (!novos.size) return console.warn('aviso: o GitHub não respondeu. Nada foi alterado.');
  const lista = montar(projetos, novos, atual.projetos);
  if (JSON.stringify(lista) === JSON.stringify(atual.projetos)) return console.log('projetos: nada mudou');
  fs.writeFileSync(SAIDA, JSON.stringify({ geradoEm: new Date().toISOString(), projetos: lista }, null, 2) + '\n');
  console.log(`projetos: ${lista.length}, commits: ${lista.reduce((s, p) => s + p.commits, 0)}`);
  console.log(lista.map((p) => `${String(p.commits).padStart(4)}  ${p.id}  ${p.criado} a ${p.atualizado}`).join('\n'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await principal();
