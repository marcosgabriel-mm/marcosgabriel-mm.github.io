#!/usr/bin/env node
/** Mede os quadros de cada tela no ritmo do monitor, em uns 30 s, sobre o dist/ já gerado. Uso: node scripts/dev/fps.mjs [larguraxaltura] */
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const [tam = '1440x810'] = process.argv.slice(2);
const url = 'http://127.0.0.1:4181/';
const servidor = await preview({ logLevel: 'error', preview: { port: 4181, strictPort: true, host: '127.0.0.1' } });
const [width, height] = tam.split('x').map(Number);
const nav = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pag = await nav.newPage({ viewport: { width, height } });
const erros = [];
pag.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text()));
pag.on('pageerror', (e) => erros.push(e.message));
const medir = (ms) =>
  pag.evaluate(
    (total) =>
      new Promise((ok) => {
        const q = [];
        let a = performance.now();
        const t0 = a;
        const f = (t) => {
          q.push(t - a);
          a = t;
          if (t - t0 < total) return requestAnimationFrame(f);
          const s = q.slice(1).sort((x, y) => x - y);
          ok({ fps: Math.round((q.length * 1000) / (t - t0)), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), pior: +s.at(-1).toFixed(1), acima50: s.filter((x) => x > 50).length, px: (() => { const c = document.querySelector('canvas'); return `${c.width}x${c.height}`; })() });
        };
        requestAnimationFrame(f);
      }),
    ms,
  );
await pag.goto(url, { waitUntil: 'networkidle' });
await pag.waitForTimeout(800);
const r = {};
await pag.keyboard.press('Enter');
r.abertura = await medir(9000);
r.menu = await medir(2500);
const ir = async (nome, hash, ms) => {
  await pag.evaluate((h) => (location.hash = h), hash);
  r[nome] = await medir(ms);
};
await ir('projetos', '#/projetos', 2500);
await ir('torres', '#/torres', 3000);
await ir('projeto', '#/projetos/projeto-d20', 2500);
await ir('sobre', '#/sobre', 2500);
await nav.close();
console.table(r);
if (erros.length) console.log(erros.slice(0, 10).join('\n'));
await servidor.close();
process.exit(0);
