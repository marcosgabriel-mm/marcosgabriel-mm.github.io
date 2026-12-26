#!/usr/bin/env node
/** Mede os sons recriados fora do tempo real: acusa estouro e silêncio. Uso: node scripts/dev/som.mjs */
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../../src/som/sintese.ts', import.meta.url))], bundle: true, write: false, format: 'iife', globalName: 'S' });
const nav = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
const pag = await nav.newPage();
await pag.goto('about:blank');
await pag.addScriptTag({ content: outputFiles[0].text });
const linhas = await pag.evaluate(async () => {
  const S = window.S;
  const medir = async (nome, seg, tocar) => {
    const c = new OfflineAudioContext(2, 44100 * seg, 44100);
    const m = c.createGain();
    m.connect(c.destination);
    const r = S.eco(c);
    const e = c.createGain();
    e.gain.value = 0.5;
    m.connect(e).connect(r).connect(c.destination);
    tocar(c, m);
    const b = await c.startRendering();
    let pico = 0, soma = 0, fim = 0;
    for (let k = 0; k < 2; k++) b.getChannelData(k).forEach((v, i) => { const a = Math.abs(v); if (a > pico) pico = a; soma += v * v; if (a > 0.002 && i > fim) fim = i; });
    return { nome, pico: +pico.toFixed(3), rms: +Math.sqrt(soma / b.length / 2).toFixed(4), dura: +(fim / 44100).toFixed(2) };
  };
  return Promise.all([
    medir('boot', 12, (c, m) => S.abertura(c, m, 0)),
    ...['menu', 'torres', 'navegador', 'vermelha'].map((n) => medir(n, 8, (c, m) => S.ambiente(c, m, n, 0, false))),
    ...['cursor', 'confirmar', 'voltar', 'erro', 'logo', 'mergulho'].map((n) => medir(n, 4, (c, m) => S.tocarEfeito(c, m, n, 0))),
  ]);
});
await nav.close();
console.table(linhas);
const ruins = linhas.filter((l) => l.pico >= 0.9 || l.pico < 0.02);
if (ruins.length) {
  console.error('fora da faixa:', ruins.map((l) => l.nome).join(', '));
  process.exit(1);
}
