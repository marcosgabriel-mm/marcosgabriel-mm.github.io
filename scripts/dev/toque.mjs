#!/usr/bin/env node
/**
 * Confere no celular se cada botão de cada tela recebe o toque: dentro da tela (ou alcançável rolando), sem nada por cima e com pelo menos 40 px.
 * Uso: node scripts/dev/toque.mjs [url] [pasta para as capturas]
 */
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:5180/';
const pasta = process.argv[3];
// alturas com a barra do navegador aparecendo, que é como a pessoa chega
const APARELHOS = { mini: [320, 500], pequeno: [360, 560], iphone: [390, 664], android: [412, 780], deitado: [750, 340], tablet: [768, 954] };
const TELAS = { ligar: '', menu: '#/menu', projetos: '#/projetos', projeto: '#/projetos/eldoria', torres: '#/torres', sobre: '#/sobre', contato: '#/contato', config: '#/config', versao: '#/versao', vermelha: '#/naoexiste' };

const nav = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
let ruins = 0;
await Promise.all(
  Object.entries(APARELHOS).map(async ([nome, [width, height]]) => {
    const c = await nav.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await c.newPage();
    // quem já tinha escolhido um formato de TV não pode ficar preso numa faixa
    await p.addInitScript(() => localStorage.setItem('mgm-ps2', JSON.stringify({ formato: '16:9' })));
    for (const [tela, h] of Object.entries(TELAS)) {
      await p.goto('about:blank');
      await p.goto(url + h);
      await p.waitForTimeout(tela === 'projeto' ? 3400 : 1500);
      if (pasta) await p.screenshot({ path: `${pasta}/${nome}-${tela}.png` });
      const erros = await p.evaluate(() => {
        const saida = [];
        for (const e of document.querySelectorAll('button, a[href], input, select')) {
          if (getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length) continue;
          e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const r = e.getBoundingClientRect();
          const rotulo = (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 28);
          const mal = [];
          if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) mal.push(`fora da tela (${Math.round(r.left)},${Math.round(r.top)} a ${Math.round(r.right)},${Math.round(r.bottom)})`);
          if (e.scrollWidth > e.clientWidth + 1) mal.push('texto vaza do botão');
          if (r.height < 40 || r.width < 40) mal.push(`pequeno ${Math.round(r.width)}x${Math.round(r.height)}`);
          // cinco pontos: o meio e perto de cada lado
          for (const [fx, fy] of [[0.5, 0.5], [0.12, 0.5], [0.88, 0.5], [0.5, 0.2], [0.5, 0.8]]) {
            const em = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
            if (!em || !(e === em || e.contains(em))) { mal.push(`coberto por ${em ? `${em.tagName.toLowerCase()}.${em.className || '-'}` : 'nada'}`); break; }
          }
          if (mal.length) saida.push(`${rotulo}: ${mal.join(', ')}`);
        }
        if (document.documentElement.scrollWidth > innerWidth) saida.push('a página vaza para o lado');
        return saida;
      });
      ruins += erros.length;
      if (erros.length) console.log(`FALHA ${nome} ${width}x${height} ${tela}\n      ${erros.join('\n      ')}`);
    }
    await c.close();
  }),
);
await nav.close();
console.log(ruins ? `${ruins} problemas` : `ok    ${Object.keys(APARELHOS).length * Object.keys(TELAS).length} telas, todo botão recebe o toque`);
process.exit(ruins ? 1 : 0);
