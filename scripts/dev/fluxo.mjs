#!/usr/bin/env node
/** Percorre o site como visitante, com os casos em paralelo. Precisa do npm run dev no ar. Uso: node scripts/dev/fluxo.mjs [url] */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:5180/';
const nav = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
const tela = (p) => p.evaluate(() => window.estado.getState().tela);
const espera = (p, t, ms = 6000) => p.waitForFunction((x) => window.estado.getState().tela === x, t, { timeout: ms });

const casos = {
  async 'ligar com o mouse, abertura até o fim, som original tocando'(p) {
    const sons = [];
    p.on('response', (r) => r.url().includes('/sons/') && sons.push(r.status()));
    await p.click('.energia');
    await espera(p, 'boot');
    const t0 = Date.now();
    await p.waitForTimeout(1500);
    assert.ok((await p.evaluate(() => window.som.nivel())) > 0.02, 'abertura sem som');
    await espera(p, 'menu', 12000);
    const s = (Date.now() - t0) / 1000;
    assert.ok(s > 7.5 && s < 10.5, `abertura durou ${s}s`);
    assert.ok(sons.length >= 4 && sons.every((c) => c === 200 || c === 206 || c === 304), `sons: ${sons}`);
  },
  async 'teclado: menu, cartão, projeto e volta'(p) {
    await p.keyboard.press('Enter');
    await espera(p, 'boot');
    await p.keyboard.press('Space');
    await espera(p, 'menu');
    await p.keyboard.press('Enter');
    await espera(p, 'navegador');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('ArrowDown');
    assert.equal(await p.evaluate(() => window.estado.getState().foco), 7);
    await p.keyboard.press('Enter');
    await espera(p, 'projeto');
    assert.match(p.url(), /#\/projetos\/esp32-prism$/);
    await p.waitForSelector('.projeto article');
    await p.keyboard.press('ArrowRight');
    assert.match(p.url(), /#\/projetos\/nlw$/);
    const [aba] = await Promise.all([p.context().waitForEvent('page'), p.keyboard.press('Enter')]);
    assert.match(aba.url() || (await aba.waitForURL(/github/), aba.url()), /github\.com|about:blank/);
    await aba.close();
    await p.keyboard.press('Escape');
    await espera(p, 'navegador');
    await p.keyboard.press('Escape');
    await espera(p, 'menu');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    await espera(p, 'torres');
    await p.goBack();
    await espera(p, 'menu');
  },
  async 'mouse: clicar numa torre escolhe, clicar de novo abre'(p) {
    await p.goto(`${url}#/torres`);
    await p.waitForTimeout(3000);
    const alvo = await p.evaluate(() => {
      const antes = window.estado.getState().foco;
      for (let y = 760; y > 200; y -= 12) for (let x = 400; x < 1000; x += 12) {
        const i = window.motor.apontar(x, y);
        if (i > 0 && i !== antes) return { x, y, i };
      }
      return null;
    });
    assert.ok(alvo, 'nenhuma torre sob o ponteiro');
    await p.mouse.click(alvo.x, alvo.y);
    assert.equal(await p.evaluate(() => window.estado.getState().foco), alvo.i);
    await p.waitForTimeout(2600);
    const topo = await p.evaluate(() => window.motor.ancora(window.estado.getState().foco));
    assert.equal(await p.evaluate(([x, y]) => window.motor.apontar(x, y), [topo.x, topo.y + 14]), alvo.i, 'a torre escolhida está escondida');
    await p.mouse.click(topo.x, topo.y + 14);
    await espera(p, 'projeto');
  },
  async 'toda torre escolhida fica visível'(p) {
    await p.goto(`${url}#/torres`);
    const n = await p.evaluate(() => window.motor.torres.cidade.bairros.length);
    const some = [];
    for (let i = 0; i < n; i++) {
      await p.evaluate((k) => window.estado.getState().focar(k), i);
      await p.waitForTimeout(1500);
      const ok = await p.evaluate((k) => {
        const a = window.motor.ancora(k);
        return [6, 12, 20].some((d) => window.motor.apontar(a.x, a.y + d) === k);
      }, i);
      if (!ok) some.push(i);
    }
    assert.deepEqual(some, [], `escondidas: ${some}`);
  },
  async 'configurações: idioma e formato ficam guardados'(p) {
    await p.goto(`${url}#/config`);
    await p.waitForSelector('.lista');
    const antes = await p.getAttribute('html', 'lang');
    await p.keyboard.press('Enter');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowRight');
    await p.reload();
    await p.waitForSelector('.lista');
    assert.notEqual(await p.getAttribute('html', 'lang'), antes);
    assert.equal(await p.getAttribute('.palco', 'data-formato'), '16:9');
  },
  async 'sem os arquivos de som, o recriado assume'(p) {
    await p.route('**/sons/*', (r) => r.abort());
    await p.click('.energia');
    await espera(p, 'boot');
    await p.waitForTimeout(1800);
    assert.ok((await p.evaluate(() => window.som.nivel())) > 0.02, 'ficou mudo');
    p.ignorar = /ERR_FAILED/;
  },
  async 'controle de videogame'(p) {
    await p.goto(`${url}#/menu`);
    await p.waitForSelector('.menu');
    await p.evaluate(() => {
      window.pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
      navigator.getGamepads = () => [window.pad];
      dispatchEvent(new Event('gamepadconnected'));
    });
    const toque = async (i) => {
      await p.evaluate((k) => (window.pad.buttons[k].pressed = true), i);
      await p.waitForTimeout(90);
      await p.evaluate((k) => (window.pad.buttons[k].pressed = false), i);
      await p.waitForTimeout(90);
    };
    await toque(13);
    await toque(13);
    await toque(0);
    await espera(p, 'sobre');
    await toque(1);
    await espera(p, 'menu');
    await toque(3);
    await espera(p, 'versao');
  },
  async 'endereço errado cai na tela vermelha'(p) {
    await p.goto(`${url}#/projetos/nao-existe`);
    await espera(p, 'vermelha');
    await p.keyboard.press('Enter');
    await espera(p, 'menu');
  },
  async 'celular: toque abre o projeto e nada vaza da tela'(p) {
    await p.goto(`${url}#/projetos`);
    await p.waitForSelector('.navegador');
    await p.tap('.navegador li:nth-child(5) button');
    await espera(p, 'projeto');
    // toque de verdade em cada item do menu e no botão de voltar
    for (const [i, t] of ['navegador', 'torres', 'sobre', 'contato', 'config'].entries()) {
      await p.evaluate(() => (location.hash = '#/menu'));
      await espera(p, 'menu');
      await p.tap(`.menu li:nth-child(${i + 1}) button`);
      await espera(p, t);
      await p.tap('.barra button:last-child');
      await espera(p, 'menu');
    }
    for (const h of ['menu', 'torres', 'sobre', 'contato', 'config', 'versao', 'projetos', 'projetos/eldoria']) {
      await p.evaluate((x) => (location.hash = `#/${x}`), h);
      await p.waitForTimeout(350);
      const vaza = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.checkVisibility() && !e.closest('.etiqueta, .so-leitor') && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.className || e.tagName));
      assert.deepEqual(vaza, [], `${h} vaza: ${vaza}`);
      const baixos = await p.evaluate(() => [...document.querySelectorAll('main button, main a')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 40).map((e) => e.textContent));
      assert.deepEqual(baixos, [], `${h}: alvo de toque pequeno: ${baixos}`);
    }
  },
};

const res = await Promise.all(
  Object.entries(casos).map(async ([nome, f]) => {
    const cel = nome.startsWith('celular');
    const c = await nav.newContext({ viewport: cel ? { width: 390, height: 664 } : { width: 1440, height: 810 }, hasTouch: cel, isMobile: cel, locale: 'pt-BR' });
    const p = await c.newPage();
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text()));
    try {
      await p.goto(url);
      await p.waitForFunction(() => window.motor);
      await f(p);
      const graves = erros.filter((e) => !p.ignorar?.test(e));
      assert.deepEqual(graves, [], 'erro no console');
      return `ok    ${nome}`;
    } catch (e) {
      return `FALHA ${nome}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`;
    } finally {
      await c.close();
    }
  }),
);
await nav.close();
console.log(res.join('\n'));
process.exit(res.some((r) => r.startsWith('FALHA')) ? 1 : 0);
