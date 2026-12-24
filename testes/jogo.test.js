// Joga sozinho em um navegador, com um controle USB simulado. Uso: node testes/jogo.test.js
const { chromium } = require('playwright'), path = require('path')
const URL = 'file://' + path.join(__dirname, '..', 'index.html')
let falhas = 0
const ok = (c, t) => { console.log((c ? 'ok     ' : 'FALHOU ') + t); if (!c) falhas++ }
// controle falso: window.pad[k] = true aperta o botão k
const FALSO = () => { window.pad = {}; window.temPad = true; navigator.getGamepads = () => window.temPad ? [{ connected: true, id: 'Generic USB Joystick', index: 0, axes: [], buttons: Array.from({ length: 12 }, (_, k) => ({ pressed: !!window.pad[k], value: +!!window.pad[k] })) }] : [] }
const clica = async (p, k) => { await p.evaluate(k => { pad[k] = true }, k); await p.waitForTimeout(50); await p.evaluate(k => { pad[k] = false }, k); await p.waitForTimeout(30) }

;(async () => {
  const fs = require('fs'), raiz = require('path').join(__dirname, '..') + '/', pag = fs.readFileSync(raiz + 'index.html', 'utf8')
  const pedidos = [...pag.matchAll(/(?:href|src)="([\w-]+\.(?:css|js))(?:\?v=(\w+))?"/g)]
  ok(pedidos.length === 4 && pedidos.every(([, f, v]) => v === require('crypto').createHash('sha256').update(fs.readFileSync(raiz + f)).digest('hex').slice(0, 8)), 'versões em dia (senão, rode ferramentas/versao.py)')
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  const nova = async (cfg, vp = { width: 1280, height: 720 }) => {
    const c = await b.newContext({ viewport: vp }), p = await c.newPage(); p.erros = []; p.on('pageerror', e => p.erros.push(e.message))
    await p.addInitScript(FALSO); if (cfg) await p.addInitScript(c => localStorage.setItem('girabum', JSON.stringify(c)), cfg)
    await p.goto(URL); await p.waitForTimeout(700); return p
  }
  const abre = async (p, i) => { await p.keyboard.press('1'); await p.waitForTimeout(700); await p.keyboard.press(String(i + 1)); await comecou(p) }
  const comecou = p => p.waitForFunction(() => Girabum.J && Girabum.J.fase === 'joga')

  // grupos pequenos: páginas demais ao mesmo tempo atrasam o relógio do jogo
  await Promise.all([
    (async () => { // fios trocados: ensina e joga pelo controle
      const p = await nova(), fios = [7, 2, 9, 0, 4]
      await p.click('.b-controle'); await p.waitForTimeout(100)
      ok((await p.textContent('#estado')).startsWith('Controle encontrado'), 'controle simulado aparece no ajuste')
      await p.click('#comecar')
      for (const f of fios) { await clica(p, f); await p.waitForTimeout(350) }
      ok(await p.evaluate(f => f.every((k, i) => Girabum.cfg().pad[k] === i), fios), 'fios trocados ficam guardados')
      await p.reload(); await p.waitForTimeout(700)
      await clica(p, 7); await p.waitForTimeout(700); ok(await p.evaluate(() => Girabum.tela) === 'discos', 'qualquer botão do controle entra no jogo')
      await p.evaluate(() => { window.contou = []; const c = document.querySelector('#conta'); new MutationObserver(() => { if (c.textContent !== contou.at(-1)) contou.push(c.textContent) }).observe(c, { childList: true }) })
      await clica(p, 7); await p.waitForTimeout(700); ok(await p.evaluate(() => Girabum.J.m.nome) === 'Cai, cai, balão', 'vermelho abre o disco vermelho')
      await clica(p, fios[0]); await comecou(p); ok(await p.evaluate(() => contou.join(' ')) === '3 2 1 Começar!', 'contagem: 3, 2, 1, começar'); ok(await p.evaluate(() => Girabum.J.erros + Girabum.J.idx) === 0, 'apertar durante a contagem não conta')
      for (let n = 0; n < 60; n++) { const c = await p.evaluate(() => Girabum.J.fase === 'joga' ? Girabum.J.notas[Girabum.J.idx].c : -1); if (c < 0) break; await clica(p, fios[c]) }
      ok(await p.evaluate(() => Girabum.J.banda) === 4 && await p.evaluate(() => Girabum.J.voltas) === 5, 'espera: cinco voltas certas completam a banda')
      await p.waitForFunction(() => Girabum.J.fase === 'fim', null, { timeout: 20000 }); ok(true, 'a festa toca e chega ao fim')
      await p.waitForTimeout(1000); await clica(p, fios[4]); await p.waitForTimeout(200); ok(await p.evaluate(() => Girabum.tela) === 'discos', 'rosa volta para os discos')
      const lado = () => p.evaluate(() => document.querySelector('#virar').dataset.lado); await p.waitForTimeout(700)
      await p.evaluate(k => { pad[k] = true }, fios[1]); await p.waitForTimeout(1100); ok(await lado() === '1', 'segurar um botão do controle vira para o lado B')
      await p.evaluate(k => { pad[k] = false }, fios[1]); await p.waitForTimeout(600); ok(await p.evaluate(() => Girabum.tela) === 'discos', 'soltar depois de virar não abre disco')
      await clica(p, fios[4]); await p.waitForTimeout(200); ok(await p.evaluate(() => Girabum.J.m.nome) === 'Ciranda, cirandinha', 'toque rápido abre o disco do lado B')
      ok(!p.erros.length, 'sem erros de código (controle) ' + p.erros)
    })(),
    (async () => { // erro no modo espera
      const p = await nova(); await abre(p, 0)
      await p.keyboard.press('3'); await p.waitForTimeout(100); await p.keyboard.press('5'); await p.waitForTimeout(100)
      const j = await p.evaluate(() => ({ i: Girabum.J.idx, e: Girabum.J.erros })); ok(j.i === 1 && j.e === 1, 'espera: cor errada arranha e não avança')
      await p.keyboard.press('1'); ok(await p.evaluate(() => Girabum.J.erros) === 1, 'botão fora da música não conta como erro')
      await p.waitForTimeout(3500); const a = await p.evaluate(() => Girabum.J.pos); await p.waitForTimeout(600); ok(a === await p.evaluate(() => Girabum.J.pos) && a === 2, 'espera: o disco para na bolinha')
      await p.waitForTimeout(1500)
      ok(await p.evaluate(() => document.querySelector('#botoes .chama')?.dataset.i) === '4', 'depois de um tempo, o botão certo se mexe')
    })(),
  ])
  await Promise.all([
    ...[[0, 0], [1, .3], [2, -.3]].map(([i, atraso]) => (async () => { // robô no ritmo da tartaruga, adiantado ou atrasado
      const p = await nova({ ritmo: 2 }); await abre(p, i)
      await p.evaluate(atraso => { window.robo = setInterval(() => { const J = Girabum.J; if (!J || J.fase !== 'joga') return
        for (const n of J.notas) { const v = n.s + n.vale * J.N; if (!n.st && (J.pos - v) * J.T >= atraso && n.fez !== v) { n.fez = v; dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + (n.c + 1) })) } } }, 5) }, atraso)
      await p.waitForFunction(() => Girabum.J.fase !== 'joga', null, { timeout: 55000 })
      const r = await p.evaluate(() => [Girabum.J.banda, Girabum.J.voltas]); ok(r[0] === 4 && r[1] === 5, `girando, disco ${i + 1}, ${atraso * 1000} ms fora do tempo: banda completa em ${r[1]} voltas`)
      ok(!p.erros.length, 'sem erros de código (girando) ' + p.erros)
    })()),
    (async () => { // ninguém aperta: instrumentos saem, jogo continua
      const p = await nova({ ritmo: 2 }); await abre(p, 0); await p.evaluate(() => { Girabum.J.banda = 2 })
      await p.waitForFunction(() => Girabum.J.voltas === 2, null, { timeout: 20000 }); const r = await p.evaluate(() => [Girabum.J.banda, Girabum.J.fase]); ok(r[0] === 0 && r[1] === 'joga', 'criança perdida: instrumentos saem e o disco continua')
    })(),
    (async () => { // som: mede o que sai de verdade
      const p = await nova(); const r = await p.evaluate(async () => { Som.liga(); await new Promise(r => setTimeout(r, 300)); return Som.pronto() }); ok(r, 'som ligado')
    })(),
  ])
  await Promise.all([
    ...[[390, 844], [844, 390], [768, 1024], [1920, 1080], [700, 760]].map(([w, h]) => (async () => {
      const p = await nova(null, { width: w, height: h }); await abre(p, 3)
      const r = await p.evaluate(() => { const c = s => document.querySelector(s).getBoundingClientRect(), v = c('.vinil'), b = c('#botoes'), k = c('#campo'), D = v.width; /* a agulha pintada vai de -0,067 (alto) a 1,122 (direita) do tamanho do disco */ return { cabe: v.bottom <= k.bottom + 1 && v.left >= k.left - 1 && v.left + D * 1.122 <= k.right && v.top - D * .067 >= k.top && c('#mira').top >= k.top && b.bottom <= innerHeight + 1, lado: document.documentElement.scrollWidth <= innerWidth, bt: b.width / 5 | 0 } })
      ok(r.cabe && r.lado, `cabe na tela ${w}x${h} (botão com ${r.bt}px)`)
    })()),
  ])
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0)
})()
