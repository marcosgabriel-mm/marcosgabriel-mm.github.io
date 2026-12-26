import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { transformSync } from 'esbuild';
import { descobrir, iconeDe, juntar, montar, nomeBonito, principais, ultimaPagina } from './projetos.mjs';

// nem todo Node 22 lê TypeScript direto (o do Ubuntu não lê)
const ts = fs.readFileSync(new URL('../src/cena/cidade.ts', import.meta.url), 'utf8');
const js = transformSync(ts, { loader: 'ts', format: 'esm' }).code;
const { distribuir, quantasTorres, ALTURA_MAX } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

const base = { id: 'a', nome: 'A', desc: {}, stack: [], icone: 'caixa', repos: ['x/a', 'x/b'] };

test('lê a última página do cabeçalho Link', () => {
  const link = '<https://api.github.com/r/1/commits?per_page=1&page=2>; rel="next", <https://api.github.com/r/1/commits?per_page=1&page=119>; rel="last"';
  assert.equal(ultimaPagina(link), 119);
  assert.equal(ultimaPagina(null), null);
});

test('soma os repositórios e ignora o que está vazio', () => {
  const p = juntar(base, [{ commits: 3, primeiro: '2025-02-01', ultimo: '2025-03-01' }, { commits: 13, primeiro: '2025-01-05', ultimo: '2025-12-18' }]);
  assert.deepEqual([p.commits, p.criado, p.atualizado, p.url], [16, '2025-01-05', '2025-12-18', 'https://github.com/x/a']);
  assert.equal(juntar(base, [{ commits: 0 }]), null);
});

test('projeto que falhou fica com o número antigo, e sem antigo sai', () => {
  const novos = new Map([['b', { id: 'b', commits: 2 }]]);
  const lista = montar([{ id: 'a' }, { id: 'b' }, { id: 'c' }], novos, [{ id: 'a', commits: 9 }]);
  assert.deepEqual(lista.map((p) => p.id), ['a', 'b']);
});

test('projeto que deixou de ser público sai, mesmo tendo número antigo', () => {
  assert.deepEqual(montar([{ id: 'a' }], new Map([['a', null]]), [{ id: 'a', commits: 9 }]), []);
});

test('só entra sozinho repositório público, próprio e ainda não listado', () => {
  const r = (id, name, mais) => ({ id, name, full_name: `eu/${name}`, private: false, fork: false, description: null, language: 'Python', homepage: '', ...mais });
  const conteudo = { projetos: [{ id: 'listado', repos: ['eu/Listado'] }, { id: 'novo', repos: ['eu/outro'] }], ignorar: ['eu/perfil'] };
  const lista = descobrir(
    [
      r(1, 'listado'), r(2, 'perfil'), r(3, 'copia', { fork: true }), r(4, 'segredo', { private: true }), r(5, 'mudou-de-nome'),
      r(6, 'minha_loja-api', { description: ' Loja. ', homepage: 'https://loja.dev' }), r(7, 'Novo', { homepage: 'javascript:alert(1)' }), r(8, 'sem-lingua', { language: null }),
      r(9, 'sem-aviso', { private: undefined }),
    ],
    conteudo,
    new Set([5]),
  );
  assert.deepEqual(lista.map((p) => [p.id, p.nome, p.desc.pt, p.site]), [
    ['minha-loja-api', 'Minha Loja API', 'Loja.', 'https://loja.dev'],
    ['novo-7', 'Novo', 'Projeto em Python.', undefined],
    ['sem-lingua', 'Sem Lingua', 'Projeto no GitHub.', undefined],
  ]);
  assert.ok(lista.every((p) => p.auto));
});

test('nome, ícone e linguagens saem do repositório', () => {
  assert.equal(nomeBonito('retail-connect-api'), 'Retail Connect API');
  assert.deepEqual([iconeDe('C++'), iconeDe('Dart'), iconeDe(null)], ['chip', 'cracha', 'livro']);
  assert.deepEqual(principais({ CSS: 10, Python: 700, Shell: 90, HTML: 200, Dockerfile: 60 }), ['Python', 'HTML', 'Shell']);
});

test('torres nascem nos marcos do PS2', () => {
  assert.deepEqual([0, 1, 13, 14, 24, 34, 44, 54, 999].map(quantasTorres), [0, 1, 1, 2, 3, 4, 5, 6, 6]);
});

test('a cidade não repete vaga, é estável e respeita a ordem das alturas', () => {
  const commits = [119, 68, 26, 24, 23, 21, 19, 18, 16, 15, 13, 10, 9, 6, 6, 5, 1];
  const c = distribuir(commits);
  assert.equal(c.torres.length, commits.reduce((s, n) => s + quantasTorres(n), 0));
  assert.equal(new Set(c.torres.map((t) => `${t.x},${t.z}`)).size, c.torres.length);
  assert.deepEqual(distribuir(commits), c);
  const principais = c.torres.filter((t) => t.ordem === 0).map((t) => t.altura);
  assert.equal(principais[0], ALTURA_MAX);
  assert.deepEqual([...principais].sort((a, b) => b - a), principais);
});
