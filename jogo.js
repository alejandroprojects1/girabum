{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const CORES = { vermelho: '#e02a20', laranja: '#ff7a14', amarelo: '#ffc21a', verde: '#12a354', azul: '#1266e3', roxo: '#7443d8', rosa: '#ff6fae', cinza: '#8d949e', branco: '#e6e9ee' }
const BANDA = [['pandeiro'], ['zabumba'], ['violao'], ['sanfona']]
const LETRAS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG'], calmo = matchMedia('(prefers-reduced-motion:reduce)').matches

// ---------- o que fica guardado neste computador ----------
const padrao = () => ({ cores: ['vermelho', 'amarelo', 'verde', 'azul', 'rosa'], pad: {}, teclas: {}, ritmo: 0, mudo: false, feitos: {} })
let cfg = padrao()
try { Object.assign(cfg, JSON.parse(localStorage.getItem('girabum') || localStorage.getItem('girou') || '{}')) } catch {}
{ // dados guardados estragados não podem travar o jogo
  const p = padrao(), fios = o => o && typeof o === 'object' && Object.values(o).every(v => v >= 0 && v < 5)
  if (!Array.isArray(cfg.cores) || new Set(cfg.cores).size !== 5 || cfg.cores.length !== 5 || !cfg.cores.every(c => c in CORES)) cfg.cores = p.cores
  for (const k of ['pad', 'teclas']) if (!fios(cfg[k])) cfg[k] = p[k]
  if (![0, 1, 2].includes(cfg.ritmo)) cfg.ritmo = 0
  if (!cfg.feitos || typeof cfg.feitos !== 'object') cfg.feitos = p.feitos
}
const guarda = () => { try { localStorage.setItem('girabum', JSON.stringify(cfg)) } catch {} }

// ---------- telas ----------
let tela = 'casa', travaAte = 0, lado = 0 // lado: 0 = A, 1 = B
function vai(t) {
  larga(); tela = document.body.dataset.tela = t; travaAte = performance.now() + 600
  if (aprende) paraDeAprender() // sair no meio do ajuste não pode deixar os botões presos nele
  acorda()
  if (t !== 'jogo') { J = null; $('#confete').innerHTML = ''; $('#conta').hidden = true; $('#fim').hidden = true }
  if (t === 'discos') { montaEstante() }
  if (t === 'ajuste') montaAjuste()
}
// no jogo só com o controle, o computador acha que ninguém mexe nele: pede para a tela não apagar
let vigia = null
async function acorda() {
  if (!navigator.wakeLock) return
  try {
    if (tela !== 'jogo') { const v = vigia; vigia = null; if (v) await v.release() }
    else if (!document.hidden && (!vigia || vigia.released)) { vigia = await navigator.wakeLock.request('screen'); if (tela !== 'jogo') acorda() }
  } catch {}
}
document.addEventListener('visibilitychange', acorda)
const bot = (c, on) => `img/b${on ? 1 : 0}_${c}.webp`, par = c => `<img src="${bot(c, 0)}" alt="" draggable="false"><img src="${bot(c, 1)}" alt="" draggable="false">`
const geo = N => { let r = .4, b; for (let i = 0; i < 9; i++) { b = Math.min(.205, 2 * Math.PI * r / N * .96); r = .488 - b * .62 } return { r, b } }
// casas de uma volta: s = casa, c = botão (ou nada, se a nota não tem botão), tom = nota, dura = casas até a próxima
const notasDe = (n, m) => {
  const L = [...n].flatMap((c, s) => c === '.' ? [] : [{ s, c: c in EXTRAS ? null : +c, tom: c in EXTRAS ? EXTRAS[c] : m.tons[+c] }])
  L.forEach((x, k) => x.dura = (k + 1 < L.length ? L[k + 1].s : L[0].s + n.length) - x.s); return L
}
const corNota = c => c === null ? Object.keys(CORES).reverse().find(x => !cfg.cores.includes(x)) : cfg.cores[c]
function poeBolas(notas, N) { // desenha as bolinhas de uma volta
  const g = geo(N), t = $('#toca'); t.style.setProperty('--r', g.r); t.style.setProperty('--b', `calc(var(--D)*${g.b})`)
  $('#bolas').innerHTML = notas.map(n => `<img src="img/n_${corNota(n.c)}.webp" alt="">`).join('')
  notas.forEach((n, k) => { n.el = $('#bolas').children[k]; n.ang = n.s / N * 2 * Math.PI; n.raio = g.r / g.b * 100 })
  visto = null
}
// cada bolinha anda pelo disco sem girar; o navegador só move as imagens já prontas, sem desenhar de novo
let visto = null
function giraDisco() {
  if (J.pos === visto) return
  visto = J.pos; const volta = J.pos / J.N * 2 * Math.PI; rotuloEl.style.transform = `rotate(${volta}rad)`
  for (const n of J.notas) { const a = volta - n.ang; n.el.style.transform = `translate(${n.raio * Math.sin(a)}%,${-n.raio * Math.cos(a)}%) scale(${n.z || 1})` }
}

const rotuloEl = $('#rotulo'), miraEl = $('#mira')
const TINTAS = ['#e02a20', '#ffc21a', '#12a354', '#1266e3', '#ff6fae']
function rotulo(i) { // papel do centro do disco: gomos coloridos, para ver que ele gira
  i %= 5; const a = CORES[cfg.cores[i]], b = ['#ffc21a', '#e02a20', '#ffc21a', '#ffc21a', '#1266e3'][i], n = 8
  return `<circle r="17.200" fill="#fff"/>` + Array.from({ length: n }, (_, k) => { const p = t => `${16.500 * Math.sin(t)} ${-16.500 * Math.cos(t)}`; return `<path d="M0 0L${p(k * 2 * Math.PI / n)}A16.500 16.500 0 0 1 ${p((k + 1) * 2 * Math.PI / n)}z" fill="${k % 2 ? a : b}"/>` }).join('') + `<circle r="12.600" fill="#fff"/>`
}
function montaEstante() {
  $('#estante').innerHTML = MUSICAS.slice(lado * 5, lado * 5 + 5).map((m, i) => {
    const N = m.n.length, g = geo(N)
    return `<button data-i="${lado * 5 + i}" aria-label="${m.nome}" style="--c:${CORES[cfg.cores[i]]};color:${['vermelho', 'verde', 'azul', 'roxo'].includes(cfg.cores[i]) ? '#fff' : '#14161b'}"><span class="capa"><span class="roda"><img src="img/disco.webp" alt=""><svg class="rot" viewBox="-50 -50 100 100">${rotulo(i)}</svg>${notasDe(m.n, m).map(n => `<img class="n" src="img/n_${cfg.cores[n.c]}.webp" alt="" style="--a:${-n.s / N * 360}deg;--b:calc(var(--d)*${Math.min(g.b, .165)})">`).join('')}</span><img class="fig" src="img/f_${m.fig}.webp" alt="">${cfg.feitos[lado * 5 + i] ? '<svg class="feito" viewBox="-50 -50 100 100"><path fill="#ffc21a" d="M0-40L11.700-14 40-12 18 6 25 34 0 18-25 34-18 6-40-12-11.700-14z"/></svg>' : ''}</span><img class="aperta" src="${bot(cfg.cores[i], 0)}" alt=""><small>${m.nome}</small></button>`
  }).join('')
  $$('#estante>button').forEach(b => b.onclick = () => { Som.liga(); comeca(+b.dataset.i) })
  $('#virar').dataset.lado = lado; $('#virar').setAttribute('aria-label', 'Virar para o lado ' + 'BA'[lado])
}
function vira() { larga(); lado = 1 - lado; travaAte = performance.now() + 500; Som.virou(); montaEstante(); reanima($('#estante'), 'virou') }
// na estante, tocar rápido escolhe o disco e segurar vira para o outro lado; por isso ela só decide quando o botão é solto
let seguro = null
function segura(i) {
  larga(); const b = $$('#estante>button')[i]; b.classList.add('segura')
  seguro = { i, b, t: setTimeout(() => { larga(); vira() }, 900) }
}
function larga() { if (!seguro) return; clearTimeout(seguro.t); seguro.b.classList.remove('segura'); seguro = null }
function solta(i) { if (seguro && seguro.i === i) { larga(); if (tela === 'discos') comeca(lado * 5 + i) } }

// ---------- personagens (corpo em 3D, rosto desenhado aqui) ----------
// olhos: [x, y, raio] em % da largura e da altura da imagem; boca: [x, y, meia largura]
const PERSOS = {
  juca: { cx: 50, y: 0, w: 55, ar: 540 / 640 }, violao: { cx: 11, y: 19, w: 27, ar: 400 / 640 }, pandeiro: { cx: 16.5, y: -1, w: 31, ar: 1 }, zabumba: { cx: 83, y: -1, w: 30, ar: 480 / 520 }, sanfona: { cx: 88, y: 31, w: 27, ar: 560 / 460 },
}
const ROSTOS = {juca:{o:[[38.48,35.28,9.87],[61.52,35.28,9.87]],b:[50.0,48.91,8.21]},violao:{o:[[38.31,52.12,10.28],[61.69,52.12,10.28]],b:[50.0,66.67,8.48]},pandeiro:{o:[[37.82,40.27,9.88],[62.18,40.27,9.88]],b:[50.0,56.94,7.87]},zabumba:{o:[[35.29,56.24,11.56],[64.71,56.24,11.56]],b:[50.0,72.11,8.36]},sanfona:{o:[[39.19,36.32,9.39],[60.81,36.32,9.39]],b:[50.0,55.53,6.8]}}
function rosto(nome) {
  const h = 100 / PERSOS[nome].ar, R = ROSTOS[nome], [bx, by, bw] = R.b
  return `<svg class="rosto" viewBox="0 0 100 ${h}">${R.o.map(([x, y, r]) => `<g class="olho" data-r="${r}" transform="translate(${x} ${y * h / 100})"><g class="abre"><circle r="${r * 1.12}" fill="#14161b"/><circle r="${r}" fill="#fff"/><g class="pupila"><circle r="${r * .56}" fill="#14161b"/><circle cx="${r * .2}" cy="${-r * .22}" r="${r * .17}" fill="#fff"/></g></g></g>`).join('')}<g transform="translate(${bx} ${by * h / 100}) scale(${bw / 10})"><path class="boca" fill="#5a0f14"/><path class="lingua" fill="#ff6b72"/></g></svg>`
}
const BOCAS = { feliz: ['M-10-1Q0 1 10-1Q8 10 0 10Q-8 10-10-1z', 'M-5 7.500Q0 3 5 7.500Q0 11-5 7.500z'], canta: ['M-7 0Q0-7 7 0Q8 11 0 12Q-8 11-7 0z', 'M-4 9Q0 5 4 9Q0 12-4 9z'], opa: ['M-4 3Q-4-2 0-2Q4-2 4 3Q4 8 0 8Q-4 8-4 3z', ''] }
const el = {}
$('#banda').innerHTML = ['violao', 'sanfona', 'juca', 'pandeiro', 'zabumba'].map(n => { const p = PERSOS[n]; return `<div class="perso" id="p-${n}" style="left:${p.cx - p.w / 2}%;bottom:${p.y + 2}%;width:${p.w}%">${n === 'juca' ? '<img class="braco e" src="img/braco.webp" alt=""><img class="braco d" src="img/braco.webp" alt="">' : ''}<img src="img/${n}.webp" alt="">${rosto(n)}</div>` }).join('')
for (const n in PERSOS) { const p = $('#p-' + n); el[n] = { p, olhos: [...p.querySelectorAll('.abre')], pup: [...p.querySelectorAll('.pupila')].map(e => [e, +e.closest('.olho').dataset.r]), boca: p.querySelector('.boca'), ling: p.querySelector('.lingua'), cara: '', pisca: 1 + Math.random() * 3 } }
function cara(n, k) { const e = el[n]; if (e.cara !== k) { e.cara = k; e.boca.setAttribute('d', BOCAS[k][0]); e.ling.setAttribute('d', BOCAS[k][1]) } }
const bracos = [$('.braco.e'), $('.braco.d')]

// ---------- o jogo ----------
let J = null
if (!$('#conta')) $('#campo').insertAdjacentHTML('beforeend', '<div id="conta" hidden></div>') // página antiga guardada pelo navegador
$('#botoes').innerHTML = Array.from({ length: 5 }, (_, i) => `<button data-i="${i}"></button>`).join('')
const teclasTela = $$('#botoes button')
teclasTela.forEach((b, i) => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); Som.liga(); aperta(i) })
  b.addEventListener('click', e => { if (e.detail === 0) aperta(i) })
})
function pintaBotoes() { teclasTela.forEach((b, i) => { if (b.cor === cfg.cores[i]) return; b.cor = cfg.cores[i]; b.innerHTML = par(cfg.cores[i]); b.setAttribute('aria-label', cfg.cores[i]) }) }

function comeca(i) {
  const m = MUSICAS[i], N = m.n.length, notas = notasDe(m.n, m)
  vai('jogo'); pintaBotoes(); $('#fim').hidden = true
  J = { i, m, N, notas, fase: 'joga', ritmo: cfg.ritmo, usa: new Set(notas.map(n => n.c)), banda: 0, voltas: 0 }
  lado = i / 5 | 0; $('#campo').style.setProperty('--c', CORES[cfg.cores[i % 5]])
  poeBolas(notas, N)
  rotuloEl.innerHTML = rotulo(i); $('#figura').src = `img/f_${m.fig}.webp`
  Som.prepara([...new Set([m, ...m.festa].flatMap(p => [...p.ac]).flatMap(a => [...ACORDES[a].b, ...ACORDES[a].a]))],
    [...new Set(m.festa.flatMap(p => notasDe(p.n, m)).flatMap(n => [n.tom, n.tom + 12]))])
  teclasTela.forEach((b, k) => { b.classList.toggle('fora', !J.usa.has(k)); b.classList.remove('on', 'chama') })
  for (const [n] of BANDA) { el[n].p.className = 'perso espera' } for (const n in PERSOS) cara(n, 'feliz')
  zera()
}
function zera() { // começa a contagem de voltas do ritmo atual
  J.ritmo = cfg.ritmo; J.T = J.m.T[J.ritmo === 2 ? 1 : 0]
  J.idx = 0; J.volta = 0; J.feitas = 0; J.limpa = false; J.erros = 0; J.certos = 0; J.meia = null; J.ultimo = 0; J.parado = 0
  J.pos = J.ritmo ? -Math.max(1, 1 / J.T) : -.9 // depois do "Começar!", a primeira bolinha leva perto de 1 segundo para chegar
  J.notas.forEach(n => { n.st = 0; n.vale = 0; n.el.className = '' })
  J.fase = 'conta'; J.relogio = 0; J.numero = -1; marca()
  $$('#ritmo button').forEach(b => { const s = +b.dataset.r === cfg.ritmo; b.setAttribute('aria-checked', s) })
}
const CONTA = ['3', '2', '1', 'Começar!'], PASSO = .85 // segundos por número
function contagem(dt) {
  J.relogio += dt; const k = J.relogio / PASSO | 0
  if (k === J.numero || k > 4) return
  J.numero = k; const c = $('#conta')
  if (k === 4) { c.hidden = true; return }
  c.hidden = false; c.textContent = CONTA[k]; c.classList.toggle('palavra', k === 3); c.classList.remove('salta'); void c.offsetWidth; c.classList.add('salta')
  Som.nota(k === 3 ? 84 : 72, undefined, .4, .3); J.pulo = .5
  if (k === 3) { J.fase = 'joga'; marca() }
}
const tolera = () => Math.min(.42 / J.T, .8) // em casas do disco: até 0,42 s antes ou depois
const alvo = () => J.volta * J.N + J.notas[J.idx].s
function marca() { // destaca a bolinha da vez
  J.notas.forEach((n, k) => { const a = J.fase === 'joga' && !J.ritmo && k === J.idx; n.z = a ? 1.2 : 1; n.el.classList.toggle('alvo', a) }); visto = null
  miraEl.style.setProperty('--brilha', '#fff'); teclasTela.forEach(b => b.classList.remove('chama')); J.parado = 0
}
function acende(i, ms = 150) { const b = teclasTela[i]; b.classList.add('on'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('on'), ms) }
function reanima(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); clearTimeout(e['t' + c]); e['t' + c] = setTimeout(() => e.classList.remove(c), 750) }

function acerta(n) {
  Som.nota(n.tom, undefined, undefined, n.dura * J.T); n.st = 1; n.el.classList.add('foi')
  miraEl.style.setProperty('--brilha', CORES[cfg.cores[n.c]]); reanima(miraEl, 'bate')
  J.certos++; J.canta = .35; J.quando = performance.now(); J.ultimaCor = n.c
}
function erra() { Som.arranhao(); reanima($('#toca'), 'arranha'); J.opa = .7; J.erros++ }

// toda entrada (controle, teclado, toque) passa por aqui
function aperta(i) {
  if (performance.now() < travaAte) return
  if (tela === 'casa') return entra()
  if (tela === 'discos') { Som.liga(); return segura(i) }
  if (tela === 'ajuste') return acendeTeste(i)
  if (!J) return
  if (J.fase === 'fim') { const b = $(`#fim [data-b="${i}"]`); return b ? b.click() : Som.boing() }
  acende(i)
  if (J.fase === 'festa' || J.fase === 'conta') return
  if (!J.usa.has(i)) { Som.boing(); J.pulo = .5; return }
  if (!J.ritmo) {
    const n = J.notas[J.idx]
    if (n.c !== i) { if (i === J.ultimaCor && performance.now() - J.quando < 160) return; return erra() }
    acerta(n); if (++J.idx === J.notas.length) { fimDaVolta(J.erros <= Math.max(2, J.notas.length * .6)); if (!J || J.fase !== 'joga') return; J.idx = 0; J.volta++; J.limpa = true }
    marca()
  } else {
    if (J.pos < -1) return
    const folga = tolera(); let m = null, d = 1e9
    for (const n of J.notas) { if (n.c !== i || n.st) continue; const x = n.s + n.vale * J.N; if (Math.abs(x - J.pos) <= folga && x < d) { d = x; m = n } } // cores repetidas: vale a mais antiga
    if (m) { acerta(m); confere(m) } else if (!(i === J.ultimaCor && performance.now() - J.quando < 160)) erra()
  }
}
function confere(n) { // com o disco girando: a volta acaba quando a última bolinha é resolvida
  J.feitas = (J.feitas || 0) + 1
  if (J.feitas < J.notas.length) return
  const q = J.certos / J.notas.length; J.feitas = 0
  fimDaVolta(q >= .6, q < .35)
}
function fimDaVolta(boa, fraca) {
  J.voltas++; J.certos = J.erros = 0
  if (boa && J.banda === 4 || J.voltas >= 12) return festa()
  if (boa) entraMusico(); else if (fraca && J.banda) { J.banda--; el[BANDA[J.banda][0]].p.className = 'perso espera sai' }
}
function entraMusico() {
  const [n] = BANDA[J.banda++]; el[n].p.className = 'perso entra'; cara(n, 'canta'); setTimeout(() => cara(n, 'feliz'), 1300)
  const a = J; J.pulo = .8; setTimeout(() => { if (J === a) Som.chegou(60) }, 260)
}
function festa() {
  J.fase = 'espera-festa'; marca(); const a = J
  cfg.feitos[J.i] = 1; guarda()
  setTimeout(() => {
    if (J !== a) return
    confete(); while (J.banda < 4) { const [n] = BANDA[J.banda++]; el[n].p.className = 'perso entra' } // na festa toca a banda inteira
    setTimeout(() => { if (J !== a) return; comecaFesta() }, 1500)
  }, 700)
}
// a festa inteira vira uma lista de sons com hora marcada; as bolinhas acompanham
function comecaFesta() {
  let t = 0; const sons = [], partes = []
  for (const p of J.m.festa) {
    const T = p.T || J.m.T[2], N = p.n.length, notas = notasDe(p.n, J.m); partes.push({ t0: t, T, N, notas })
    // numa parte com casas mais curtas, a banda anda de duas em duas para manter o mesmo pulso
    const k = Math.round(J.m.T[2] / T)
    for (let h = 0; h < N * 2 / k; h++) sons.push([t + h * T * k / 2, x => banda(h, x, p.ac[Math.min(N - 1, h * k >> 1)], T * k, 4)])
    for (const n of notas) sons.push([t + n.s * T, x => { Som.nota(n.tom, x, .5, n.dura * T); Som.nota(n.tom + 12, x, .1) }])
    t += N * T
  }
  const a = J.m.festa.at(-1).ac.at(-1); sons.push([t, x => Som.final(ACORDES[a], J.m.tom || J.m.tons[0], x)])
  teclasTela.forEach(b => b.classList.remove('fora')) // na festa todos os botões podem tocar
  J.fase = 'festa'; J.festa = { t: -.6, fim: t, sons: sons.sort((a, b) => a[0] - b[0]), i: 0, partes, k: -1, v: 0 }
}
function passoFesta(dt) {
  const F = J.festa; F.t += dt
  while (F.i < F.sons.length && F.sons[F.i][0] - F.t < .1) { const [t, som] = F.sons[F.i++]; som(Som.agora() + Math.max(0, t - F.t)) }
  if (F.k < F.partes.length - 1 && F.t >= F.partes[F.k + 1].t0 - (F.k < 0 ? 9 : 0)) { const p = F.partes[++F.k]; J.N = p.N; J.notas = p.notas; F.v = 0; poeBolas(p.notas, p.N) }
  const p = F.partes[F.k]; J.pos = Math.min(p.N, (F.t - p.t0) / p.T)
  for (let n; (n = p.notas[F.v]) && n.s <= J.pos; F.v++) { if (n.c !== null) acende(n.c, 130); miraEl.style.setProperty('--brilha', CORES[corNota(n.c)]); reanima(miraEl, 'bate'); n.el.classList.add('foi'); J.canta = .25 }
  if (F.t >= F.fim && !F.tcham) { F.tcham = 1; for (let i = 0; i < 5; i++) acende(i, 700); J.canta = .9; J.pulo = .8 }
  if (F.t > F.fim + 1.9) fim()
}
function fim() {
  J.fase = 'fim'; travaAte = performance.now() + 900
  const r2 = Math.min(2, J.ritmo + 1), ic = ['espera', 'devagar', 'rapido']
  const op = J.ritmo < 2 ? [[0, 'denovo', 'De novo', 0], [2, ic[r2], 'Mais rápido', 1], [4, 'discos', 'Outro disco', 2]] : [[0, 'denovo', 'De novo', 0], [4, 'discos', 'Outro disco', 2]]
  const f = $('#fim'); f.style.gridTemplateColumns = `repeat(${op.length},minmax(0,1fr))`
  f.innerHTML = op.map(([b, i, n, a]) => `<button data-b="${b}" data-a="${a}" aria-label="${n}"><span class="ic"><svg class="${a === 1 ? 'solido' : ''}"><use href="#i-${i}"/></svg></span><img src="${bot(cfg.cores[b], 0)}" alt=""></button>`).join('')
  f.querySelectorAll('button').forEach(b => b.onclick = () => { const a = +b.dataset.a, i = J.i; if (a === 2) return vai('discos'); if (a === 1) { cfg.ritmo = r2; guarda() } comeca(i) })
  f.hidden = false
}
function confete() {
  if (calmo) return
  $('#confete').innerHTML = Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;background:${TINTAS[Math.random() * 5 | 0]};border-radius:${Math.random() < .5 ? '50%' : '3px'};--t:${2.200 + Math.random() * 2}s;--e:${Math.random() * 1.600}s;--x:${Math.random() * 20 - 10}vw;--g:${Math.random() * 900 - 450}deg"></i>`).join('')
  clearTimeout(confete.t); confete.t = setTimeout(() => $('#confete').innerHTML = '', 6500)
}

// ---------- acompanhamento: cada casa do disco tem duas metades ----------
function banda(h, t, acorde, T = J.T, b = J.banda) {
  if (h < 0) { if (!(h & 1) && J.ritmo) Som.tique(t, true); return }
  const s = (h >> 1) % J.N, ac = ACORDES[acorde || J.m.ac[s]], L = LEVADAS[J.m.levada]; h += 32 - 2 * (J.m.antes || 0)
  if (!b) { if (!(h & 1) && J.ritmo) Som.tique(t, s % 4 === 0); return }
  const f = k => { const c = L[k][h % L[k].length]; return c === '.' ? 0 : c > 0 ? c / 9 : c }; let v
  if (v = f('pan')) Som.pandeiro(t, v)
  if (b > 1) { if (v = f('zab')) Som.zabumba(t, v); if (v = f('cx')) Som.caixa(t, v) }
  if (b > 2) { if (v = f('bx')) Som.violao([ac.b[v === 'b' ? 0 : 1]], t, .6); if (v = f('vio')) Som.violao(ac.a, t, v * .42) }
  if (b > 3 && (v = f('san'))) Som.sanfona(ac.a.slice(0, 3), t, v * 9 * T / 2, .042)
}

// ---------- quadro a quadro ----------
let antes = performance.now(), dorme = 0
function passo(dt) {
  if (!J) return
  const p0 = J.pos
  if (J.numero < 4) contagem(dt)
  if (J.fase === 'joga' && !J.ritmo) {
    const A = alvo(), k = J.idx ? J.volta * J.N + J.notas[J.idx - 1].s : (J.volta ? (J.volta - 1) * J.N + J.notas.at(-1).s : -9)
    let v = 1 / J.T; if (J.pos < k) v = Math.max(v, (k - J.pos) * 7) // criança adiantada: o disco corre até ela
    J.pos = Math.min(A, J.pos + v * dt)
    if (J.limpa && J.pos > J.volta * J.N - .6) { J.limpa = false; J.notas.forEach((n, q) => { n.st = +(q < J.idx); n.el.classList.toggle('foi', q < J.idx) }) }
    if (J.pos >= A) {
      J.parado += dt
      if (J.parado > (J.voltas ? 2.5 : 1.2)) teclasTela[J.notas[J.idx].c].classList.add('chama') // na primeira volta a dica vem logo
    }
    const h1 = Math.floor(J.pos * 2 + 1e-6)
    if (J.meia === null) J.meia = -1
    while (J.meia < h1) { J.meia++; const t = performance.now(); if (t - J.ultimo > 95 || J.meia === h1 && t - J.ultimo > 45) { J.ultimo = t; banda(J.meia, Som.agora()) } }
  } else if (J.fase === 'festa') passoFesta(dt)
  else if (J.fase === 'joga') {
    J.pos += dt / J.T
    if (J.meia === null) J.meia = Math.ceil(J.pos * 2) - 1
    for (let t; t = ((J.meia + 1) / 2 - J.pos) * J.T, t < .1;) { J.meia++; banda(J.meia, Som.agora() + Math.max(0, t)) }
    const folga = tolera()
    for (const n of J.notas) {
      const x = J.pos - (n.s + n.vale * J.N)
      if (!n.st && x > folga) { n.st = 2; n.el.classList.add('perdeu'); confere(n); if (!J || J.fase !== 'joga') return }
      if (n.st && x > J.N * .55) { n.st = 0; n.vale++; n.el.classList.remove('foi', 'perdeu') }
    }
  }
  J.anda = J.pos > p0 + 1e-6
}
function desenha(dt, t) {
  if (!J) return
  giraDisco()
  if (J.fase === 'fim') return // o painel do fim cobre a banda
  for (const k of ['canta', 'opa', 'pulo']) J[k] = Math.max(0, (J[k] || 0) - dt)
  const f = J.festa ? J.festa.t / .42 : J.pos, vivo = J.anda, am = calmo ? .2 : J.fase === 'joga' || J.fase === 'conta' ? .7 : 1.3
  let k = 0
  for (const n in el) {
    const e = el[n]; if (n !== 'juca' && e.p.classList.contains('espera')) continue
    e.amp = (e.amp || 0) + ((vivo ? 1 : 0) - (e.amp || 0)) * Math.min(1, dt * 6)
    const q = Math.abs(Math.sin((f + k * .5) * Math.PI)), w = Math.sin((f + k * .5) * Math.PI), res = Math.sin(t / 700 + k) * .008, pu = n === 'juca' ? Math.sin(Math.min(1, J.pulo * 2) * Math.PI) * 7 : 0, a = am * e.amp
    e.p.style.transform = `translateY(${-(q * 5 * a + pu)}%) rotate(${w * 4 * a}deg) scale(${1 + (1 - q) * .05 * a - res},${1 - (1 - q) * .06 * a + res})`
    e.pisca -= dt; if (e.pisca < -.13) e.pisca = 1.500 + Math.random() * 3.500
    const dx = J.opa && n === 'juca' ? Math.round(Math.sin(t / 60) * 4) * .04 : .3, dy = -.17, fecha = e.pisca < 0
    // o rosto só é redesenhado quando muda
    if (e.fecha !== fecha) { e.fecha = fecha; e.olhos.forEach(o => o.setAttribute('transform', `scale(1 ${fecha ? .08 : 1})`)) }
    if (e.dx !== dx) { e.dx = dx; e.pup.forEach(([o, r]) => o.setAttribute('transform', `translate(${dx * r} ${dy * r})`)) }
    if (n === 'juca') cara(n, J.opa ? 'opa' : J.canta ? 'canta' : 'feliz')
    k++
  }
  const A = el.juca.amp || 0, fe = J.fase !== 'joga' && J.fase !== 'conta', b = Math.sin(f * Math.PI)
  bracos[0].style.transform = `rotate(${(fe ? -8 + b * 26 : 38 + b * 15 * A) - (J.opa ? 45 : 0)}deg)`; bracos[1].style.transform = `rotate(${(fe ? -8 - b * 26 : 38 - b * 15 * A) - (J.opa ? 45 : 0)}deg)`
}
function quadro(t) { const dt = Math.min(.1, (t - antes) / 1000); antes = t; requestAnimationFrame(quadro); passo(Math.max(0, dt)); desenha(Math.max(0, dt), t) }
requestAnimationFrame(quadro)

// ---------- teclado ----------
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  Som.liga()
  if (aprende) { if (e.code === 'Escape') return paraDeAprender(); if (!['Tab', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); aprendeu('teclas', e.code) } return }
  if (e.code === 'Escape') return vai(tela === 'jogo' ? 'discos' : 'casa')
  const i = qualTecla(e.code); if (i >= 0) { e.preventDefault(); aperta(i) }
})
addEventListener('keyup', e => { const i = qualTecla(e.code); if (i >= 0) solta(i) })
addEventListener('blur', () => larga())
addEventListener('contextmenu', e => { if (tela !== 'ajuste') e.preventDefault() }) // dedo parado não abre o menu do navegador
function qualTecla(k) { if (k in cfg.teclas) return cfg.teclas[k]; const n = /^(?:Digit|Numpad)([1-5])$/.exec(k); return n ? n[1] - 1 : LETRAS.indexOf(k) }
addEventListener('pointerdown', () => Som.liga())

// ---------- controle USB (Gamepad API) ----------
let solto = {}, achouPad = '', padBloqueado = false
function lePads() {
  let L; try { L = navigator.getGamepads ? navigator.getGamepads() : [] } catch { padBloqueado = true; clearInterval(relogioPad); return }
  let nome = ''
  for (const g of L) {
    if (!g || !g.connected) continue
    nome = nome || g.id || 'controle'
    g.buttons.forEach((b, k) => {
      const c = g.index + ':' + k, on = b.pressed || b.value > .5
      if (on && !solto[c]) apertouPad(k); else if (!on && solto[c]) solta(qualFio(k)); solto[c] = on
    })
  }
  if (nome !== achouPad) {
    if (!nome) { solto = {}; larga() } // o cabo soltou
    achouPad = nome; ritmoPad(); if (tela === 'ajuste') estado() }
}
function apertouPad(k) {
  Som.liga(); setTimeout(verSom, 400)
  if (aprende) return aprendeu('pad', k)
  const i = qualFio(k); if (i >= 0) aperta(i)
}
function qualFio(k) { return k in cfg.pad ? cfg.pad[k] : Object.keys(cfg.pad).length ? -1 : k < 5 ? k : -1 }
// com controle, lê 200 vezes por segundo; sem controle, só procura de vez em quando
let relogioPad
function ritmoPad() { clearInterval(relogioPad); relogioPad = setInterval(lePads, achouPad ? 5 : 60) }
ritmoPad(); addEventListener('gamepadconnected', lePads)
// alguns navegadores só soltam o som depois de um clique ou tecla
const verSom = () => { $('#semsom').hidden = cfg.mudo || Som.pronto() }
addEventListener('pointerdown', () => setTimeout(verSom, 200)); addEventListener('keydown', () => setTimeout(verSom, 200))

// ---------- ajuste, para a pessoa adulta ----------
let aprende = null, escolha = null
function estado() {
  $('#estado').textContent = padBloqueado ? 'Este endereço não deixa ler o controle USB. Teclado e toque funcionam.' : achouPad ? 'Controle encontrado. Aperte os botões para testar.' : 'Nenhum controle ainda. Ligue o cabo USB e aperte um botão qualquer.'
}
function montaAjuste() {
  paraDeAprender(); escolha = [...cfg.cores]; pintaAjuste()
}
function pintaAjuste() {
  estado()
  $('#dica-cores').textContent = escolha.length < 5 ? `Escolha mais ${5 - escolha.length}, na ordem do controle, da esquerda para a direita.` : 'São as cores do seu controle, da esquerda para a direita. Toque em uma para trocar.'
  $('#nove').innerHTML = Object.keys(CORES).map(c => { const k = escolha.indexOf(c); return `<button data-c="${c}" aria-pressed="${k >= 0}">${k >= 0 ? `<b>${k + 1}</b>` : ''}<img src="${bot(c, 0)}" alt="">${c}</button>` }).join('')
  $$('#nove button').forEach(b => b.onclick = () => {
    const c = b.dataset.c, k = escolha.indexOf(c); if (aprende) paraDeAprender()
    if (k >= 0) escolha.splice(k, 1); else if (escolha.length < 5) escolha.push(c); else return
    if (escolha.length === 5 && escolha.join() !== cfg.cores.join()) { cfg.cores = [...escolha]; cfg.pad = {}; cfg.teclas = {}; guarda() }
    pintaAjuste()
  })
  $('#cinco').innerHTML = cfg.cores.map((c, i) => { const p = Object.keys(cfg.pad).find(k => cfg.pad[k] === i), t = Object.keys(cfg.teclas).find(k => cfg.teclas[k] === i); return `<div data-i="${i}">${par(c)}${p !== undefined ? 'fio ' + (+p + 1) : t ? 'tecla ' + t.replace(/^Key|^Digit/, '') : 'tecla ' + (i + 1)}</div>` }).join('')
  $$('#cinco>div').forEach(d => d.onpointerdown = () => acendeTeste(+d.dataset.i))
}
function acendeTeste(i) { const d = $$('#cinco>div')[i]; if (!d) return; d.classList.add('on'); clearTimeout(d.t); d.t = setTimeout(() => d.classList.remove('on'), 250); Som.liga(); Som.nota(ESCALA[i]) }
function pede() {
  const c = cfg.cores[aprende.i]; $('#pedido img').src = bot(c, 1); $('#pedido b').textContent = 'Aperte o ' + c
}
function aprendeu(tipo, k) {
  const a = aprende; if (performance.now() < a.livre) return
  if (k in a[tipo]) return Som.boing() // este botão já tem cor
  a[tipo][k] = a.i; Som.nota(ESCALA[a.i]); proximo()
}
function proximo() {
  aprende.livre = performance.now() + 300
  if (++aprende.i < 5) return pede()
  cfg.pad = aprende.pad; cfg.teclas = aprende.teclas; guarda(); paraDeAprender(); pintaAjuste()
}
function paraDeAprender() { aprende = null; $('#pedido').hidden = true; $('#ligar').hidden = false }
$('#comecar').onclick = () => { aprende = { i: 0, pad: {}, teclas: {}, livre: 0 }; $('#pedido').hidden = false; $('#ligar').hidden = true; document.activeElement.blur(); pede() }
$('#pular').onclick = () => proximo(); $('#parar').onclick = paraDeAprender
$('#padrao').onclick = () => { const f = cfg.feitos; cfg = padrao(); cfg.feitos = f; guarda(); $$('.b-som use').forEach(u => u.setAttribute('href', '#i-som')); Som.mudo(false); montaAjuste() }

// ---------- botões de navegação ----------
function entra() { Som.liga(); vai('discos'); Som.chegou(60) }
$('#jogar').onclick = entra; $('#virar').onclick = () => { Som.liga(); vira() }
$$('.b-casa').forEach(b => b.onclick = () => vai('casa')); $('.b-discos').onclick = () => vai('discos'); $('.b-controle').onclick = () => vai('ajuste')
$$('#ritmo button').forEach(b => b.onclick = () => { cfg.ritmo = +b.dataset.r; guarda(); if (J) { if (J.fase === 'fim' || J.fase === 'festa' || J.fase === 'espera-festa') comeca(J.i); else zera() } b.blur() })
const pintaSom = () => { $$('.b-som use').forEach(u => u.setAttribute('href', cfg.mudo ? '#i-mudo' : '#i-som')); Som.mudo(cfg.mudo) }
$$('.b-som').forEach(b => b.onclick = () => { cfg.mudo = !cfg.mudo; guarda(); pintaSom(); verSom() }); pintaSom()
if (!document.fullscreenEnabled) $('.b-cheia').hidden = true
$('.b-cheia').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => $('.b-cheia').hidden = true) }

// carrega as imagens do jogo com antecedência
addEventListener('load', () => ['disco', 'n_' + corNota(null), 'agulha', ...MUSICAS.map(m => 'f_' + m.fig), ...cfg.cores.flatMap(c => ['b0_' + c, 'b1_' + c, 'n_' + c])].forEach(n => { new Image().src = `img/${n}.webp` }))
window.Girabum = { get J() { return J }, get tela() { return tela }, cfg: () => cfg } // para os testes
}
