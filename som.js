// Todo o som do jogo nasce aqui, com Web Audio. Nenhum arquivo de áudio é usado.
// Cada batida é calculada uma vez, guardada na memória e depois só tocada: soa melhor e pesa menos.
const Som = (() => {
  let ctx, sr, volume, melodia, conjunto, sala, mudo = false
  const hz = m => 440 * 2 ** ((m - 69) / 12), VOLUME = 1
  // sorteio com semente fixa: os instrumentos nascem sempre iguais, em qualquer computador
  let semente = 7
  const sorte = () => { semente = semente + 0x6D2B79F5 | 0; let x = Math.imul(semente ^ semente >>> 15, 1 | semente); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 }
  const acaso = (a, b) => a + sorte() * (b - a)

  // ---------- mesa de som ----------
  function liga() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      ctx = new AC({ latencyHint: 'interactive' }); sr = ctx.sampleRate
      volume = ctx.createGain(); volume.gain.value = mudo ? 0 : VOLUME
      // limpo até 70% do volume; daí para cima arredonda, para a caixa de som não estourar
      const fim = ctx.createWaveShaper(), curva = new Float32Array(4097)
      for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 3, a = Math.abs(x); curva[i] = Math.sign(x) * (a < .7 ? a : .7 + .22 * Math.tanh((a - .7) / .22)) }
      fim.curve = curva; const entrada = ganho(1 / 3); entrada.connect(fim).connect(volume).connect(ctx.destination)
      // a nota da criança vai direto, sem espera; a banda passa por um compressor que a deixa junta
      melodia = ganho(.72); melodia.connect(entrada)
      conjunto = ganho(1); const cola = ctx.createDynamicsCompressor(), acerto = ganho(.68)
      cola.threshold.value = -20; cola.knee.value = 12; cola.ratio.value = 3; cola.attack.value = .012; cola.release.value = .18
      conjunto.connect(cola).connect(acerto).connect(entrada)
      // uma salinha de madeira em volta de tudo
      sala = ganho(1); const eco = ctx.createConvolver(), limpa = ctx.createBiquadFilter(); eco.normalize = false; eco.buffer = ambiente()
      limpa.type = 'highpass'; limpa.frequency.value = 260; sala.connect(limpa).connect(eco).connect(entrada)
      for (const k of ['jingle0', 'jingle1', 'jingle2', 'zabumba', 'caixa0', 'caixa1', 'pele', 'madeira']) fila.push(() => som(k))
      for (const m of [72, 74, 76, 77, 79]) fila.push(() => som('barra' + m), () => som('flauta' + m))
      adianta()
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  const pronto = () => !!ctx && ctx.state === 'running'
  const agora = () => ctx.currentTime
  const ganho = v => { const g = ctx.createGain(); g.gain.value = v; return g }
  const cria = (seg, faz) => { const L = Math.round(sr * seg), b = ctx.createBuffer(1, L, sr); faz(b.getChannelData(0), L); return b }

  function ambiente() {
    semente = 7; const L = Math.round(sr * .85), b = ctx.createBuffer(2, L, sr)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c), ini = Math.round(sr * .011); let y = 0, soma = 0
      for (const [ms, v] of c ? [[13, .3], [21, -.24], [34, .2], [47, .14]] : [[11, .3], [24, .25], [31, -.2], [52, .14]]) d[Math.round(sr * ms / 1000)] += v
      // a cauda escurece aos poucos, como numa sala de verdade
      for (let i = ini; i < L; i++) { const t = i / sr, a = .55 * Math.exp(-t * 9) + .05; y += a * (acaso(-1, 1) - y); d[i] += y * Math.exp(-t * 7.5) * .5 }
      for (let i = 0; i < L; i++) { d[i] *= Math.min(1, (L - i) / (sr * .1)); soma += d[i] * d[i] }
      const k = 1 / Math.sqrt(soma); for (let i = 0; i < L; i++) d[i] *= k
    }
    return b
  }

  // ---------- os sons prontos ----------
  const guardados = {}, fila = []; let andando = false
  function som(nome) {
    if (guardados[nome]) return guardados[nome]
    const [, tipo, n] = /^([a-z]+)(\d*)$/.exec(nome); 
    semente = 7; for (const c of nome) semente = semente * 31 + c.charCodeAt(0) | 0
    return guardados[nome] = FAZ[tipo](+n)
  }
  // prepara um som de cada vez, nas folgas, para a tela não travar
  function adianta() {
    if (andando) return
    andando = true; const vez = () => { const f = fila.shift(); if (!f) { andando = false; return } f(); setTimeout(vez, 4) }; setTimeout(vez, 4)
  }
  // soma uma vibração que morre aos poucos: frequência, força e tempo de queda
  function modo(d, f, v, queda, fase = 0, ini = 0) {
    if (f > sr * .45) return
    const w = 2 * Math.PI * f / sr, r = Math.exp(-1 / (queda * sr)), c = 2 * r * Math.cos(w), fim = Math.min(d.length, ini + Math.round(queda * sr * 8))
    let a = v * Math.sin(fase - w) / r, b = v * Math.sin(fase - 2 * w) / (r * r)
    for (let i = ini; i < fim; i++) { const y = c * a - r * r * b; d[i] += y; b = a; a = y }
  }
  function nivela(d, v) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= v / m }
  function apara(d, seg = .02) { const n = Math.round(sr * seg); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n }

  const FAZ = {
    // marimba: a madeira canta a nota e dois sons mais agudos, que somem depressa; a baqueta macia dá o "toc"
    barra: m => cria(1.7, d => {
      const f = hz(m), q = Math.sqrt(523 / f)
      modo(d, f, 1, .36 * q); modo(d, f * 1.0006, .22, .5 * q); modo(d, f * 2, .1, .16 * q); modo(d, f * 3.98, .26, .075 * q); modo(d, f * 9.1, .09, .022); modo(d, f * 15.2, .03, .01)
      let y = 0; for (let i = 0; i < sr * .02; i++) { y += .22 * (acaso(-1, 1) - y); d[i] += y * .5 * Math.exp(-i / sr * 260) }
      const n = sr * .0012; for (let i = 0; i < n; i++) d[i] *= i / n
      nivela(d, 1); apara(d)
    }),
    // sopro de flauta: umas voltas da onda, que se repetem. Começa sempre no mesmo ponto que a marimba, para uma não anular a outra
    flauta: m => {
      const P = sr / hz(m); let K = 20; for (let k = 20; k < 90; k++) if (Math.abs(k * P - Math.round(k * P)) < Math.abs(K * P - Math.round(K * P))) K = k
      const L = Math.round(K * P), w = 2 * Math.PI * K / L
      return cria(L / sr, d => { for (let i = 0; i < L; i++) [1, .32, .16, .05, .03].forEach((v, h) => { d[i] += v * Math.sin(w * (h + 1) * i) }) })
    },
    // violão de náilon: a corda vibra num laço afinado com precisão e a caixa de madeira dá corpo
    corda: m => cria(1.9, (d, L) => {
      const P = sr / hz(m), N = Math.floor(P - 1.1), eta = P - 1 - N, C = (1 - eta) / (1 + eta), a = m < 56 ? .07 : .05
      const g = 10 ** (-3 * P / sr / (m < 56 ? 2.4 : 1.7)), o = new Float32Array(L); let x1 = 0, y1 = 0
      // o dedo puxa a corda a um quinto do comprimento: cada harmônico começa com a força que teria num violão
      for (let k = 1; k * hz(m) < 7000; k++) {
        const v = (Math.abs(Math.sin(Math.PI * k * .19)) + .05) / k ** .85 / (1 + (k * hz(m) / 3200) ** 2), fase = acaso(0, 6.28)
        for (let i = 0; i < N; i++) o[i] += v * Math.sin(2 * Math.PI * k * i / N + fase)
      }
      for (let i = N; i < L; i++) { const j = i - N, x = g * (a * o[j] + (1 - 2 * a) * (j > 0 ? o[j - 1] : 0) + a * (j > 1 ? o[j - 2] : 0)); y1 = C * x + x1 - C * y1; x1 = x; o[i] = y1 }
      d.set(o)
      for (const [f, q, v] of [[112, 5, .7], [205, 6, .8], [410, 5, .5]]) { // ressonâncias da caixa
        const w = 2 * Math.PI * f / sr, r = 1 - w / (2 * q), c = 2 * r * Math.cos(w); let p = 0, k = 0
        for (let i = 0; i < L; i++) { const s = c * p - r * r * k + o[i] * w * w / q; k = p; p = s; d[i] += s * v }
      }
      nivela(d, 1); const n = sr * .0015; for (let i = 0; i < n; i++) d[i] *= i / n; apara(d, .25)
    }),
    // platinelas do pandeiro: vários metais pequenos que batem quase juntos
    jingle: () => cria(.32, d => {
      for (const [ms, v] of [[0, 1], [acaso(5, 9), .7], [acaso(13, 19), .5], [acaso(25, 34), .28]]) for (let k = 0; k < 9; k++)
        modo(d, acaso(4200, 11500), v * acaso(.4, 1), acaso(.012, .05), acaso(0, 6), Math.round(ms / 1000 * sr))
      nivela(d, 1); apara(d)
    }),
    pele: () => cria(.3, d => {
      let fase = 0, y = 0
      for (let i = 0; i < d.length; i++) { const t = i / sr; fase += 2 * Math.PI * (205 + 150 * Math.exp(-t * 60)) / sr; y += .3 * (acaso(-1, 1) - y); d[i] = Math.sin(fase) * Math.exp(-t * 24) + y * 1.1 * Math.exp(-t * 90) }
      modo(d, 338, .3, .03); nivela(d, 1); apara(d)
    }),
    // zabumba: grave redondo, com harmônicos para aparecer também em caixinhas de som pequenas
    zabumba: () => cria(.6, d => {
      let fase = 0, y = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / sr; fase += 2 * Math.PI * (86 + 95 * Math.exp(-t * 30)) / sr; y += .09 * (acaso(-1, 1) - y)
        const s = Math.sin(fase) * Math.exp(-t * 11) + .3 * Math.sin(fase * 1.59 + .4) * Math.exp(-t * 17); d[i] = Math.tanh(s * 2.6 + .5) - Math.tanh(.5) + y * 3 * Math.exp(-t * 70)
      }
      modo(d, 176, .55, .07); modo(d, 262, .3, .045)
      const n = sr * .001; for (let i = 0; i < n; i++) d[i] *= i / n
      nivela(d, 1); apara(d, .1)
    }),
    // o "tac" da vareta na pele de baixo
    caixa: () => cria(.2, d => {
      let a = 0, b = 0
      for (let i = 0; i < d.length; i++) { const t = i / sr, r = acaso(-1, 1); a += .55 * (r - a); b += .12 * (a - b); d[i] = (a - b) * (Math.exp(-t * 42) + .5 * Math.exp(-t * 300)) }
      modo(d, 262, .5, .022); modo(d, 415, .25, .014); nivela(d, 1); apara(d)
    }),
    madeira: () => cria(.14, d => { modo(d, 1050, 1, .018); modo(d, 1580, .5, .011); modo(d, 2750, .22, .006); nivela(d, 1); apara(d) }),
    prato: () => cria(2, d => {
      let a = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, r = acaso(-1, 1); a += .35 * (r - a); d[i] = (r - a) * (.55 * Math.exp(-t * 3.2) + .45 * Math.exp(-t * 14)) * Math.min(1, t * 300) }
      for (let k = 0; k < 26; k++) modo(d, acaso(2600, 11000), .07, acaso(.12, .5), acaso(0, 6))
      nivela(d, 1); apara(d, .3)
    }),
    ruido: () => cria(1, d => { for (let i = 0; i < d.length; i++) d[i] = acaso(-1, 1) }),
  }

  // ---------- tocar ----------
  // lado: -1 esquerda, 1 direita; eco: quanto vai para a salinha
  function canal(v, lado, eco, para = conjunto) {
    const g = ganho(v); let s = g
    if (lado && ctx.createStereoPanner) { s = ctx.createStereoPanner(); s.pan.value = lado; g.connect(s) }
    s.connect(para); if (eco) { const e = ganho(eco); s.connect(e); e.connect(sala) }
    return g
  }
  function toca(nome, t, v, lado = 0, eco = .1, vel = 1, para) {
    const s = ctx.createBufferSource(); s.buffer = som(nome); s.playbackRate.value = vel; s.connect(canal(v, lado, eco, para)); s.start(t); return s
  }
  function osc(onda, f, t, dur, destino) {
    const o = ctx.createOscillator(); if (typeof onda === 'string') o.type = onda; else o.setPeriodicWave(onda)
    o.frequency.setValueAtTime(f, t); o.connect(destino); o.start(t); o.stop(t + dur); return o
  }
  const ondas = {}
  const onda = (n, h) => ondas[n] || (ondas[n] = ctx.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])))
  const palheta = () => onda('palheta', [1, .72, .8, .42, .5, .3, .26, .2, .13, .1, .08, .05, .04, .03])
  const gira = k => (gira[k] = ((gira[k] || 0) + 1)) // alterna entre versões do mesmo som, para não ficar mecânico

  const S = {
    // a nota da criança: marimba, forte e clara
    // dura: segundos até a próxima nota; notas longas ganham um sopro de flauta para continuar cantando
    nota(m, t = agora(), v = .5, dura = 0) {
      const f = hz(m); toca('barra' + m, t, v * 1.05, 0, .1, 1, melodia)
      if (v >= .3) { // a banda abaixa um pouquinho para a nota aparecer
        const g = conjunto.gain; g.setTargetAtTime(.74, t, .012); g.setTargetAtTime(1, t + .13, .14)
      }
      if (!dura) return
      const d = Math.max(.14, Math.min(2.4, dura * .94)), g = canal(1, 0, .12, melodia), p = v * .3, a = Math.min(.07, d * .4), sol = Math.min(.12, d * .35)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.linearRampToValueAtTime(p * .82, t + d - sol); g.gain.linearRampToValueAtTime(0, t + d)
      const o = ctx.createBufferSource(); o.buffer = som('flauta' + m); o.loop = true; o.connect(g); o.start(t); o.stop(t + d + .02)
      if (d > .4) { const l = ganho(0); l.gain.setValueAtTime(0, t + .25); l.gain.linearRampToValueAtTime(.005, t + Math.min(.7, d)); osc('sine', 5.1, t, d, l); l.connect(o.playbackRate) }
      const ar = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), ga = ganho(.16); ar.buffer = som('ruido'); ar.loop = true
      fi.type = 'bandpass'; fi.frequency.value = f * 2; fi.Q.value = 2.5; ar.connect(fi).connect(ga).connect(g); ar.start(t, Math.random() * .5); ar.stop(t + d + .02)
    },
    arranhao() { // a agulha vai e volta no disco: chiado e um "uiq" de borracha
      const t = agora()
      for (const [d, a, b, x] of [[0, 520, 2500, .12], [.13, 2300, 480, .11], [.27, 420, 1700, .15]]) {
        const f = ctx.createBiquadFilter(), g = canal(0, 0, .12, melodia), s = ctx.createBufferSource(), h = t + d
        f.type = 'bandpass'; f.Q.value = 2.6; f.frequency.setValueAtTime(a, h); f.frequency.exponentialRampToValueAtTime(b, h + x)
        g.gain.setValueAtTime(0, h); g.gain.linearRampToValueAtTime(.62, h + .012); g.gain.linearRampToValueAtTime(.45, h + x * .7); g.gain.linearRampToValueAtTime(0, h + x)
        s.buffer = som('ruido'); s.connect(f).connect(g); s.start(h, Math.random() * .7); s.stop(h + x)
        const o = osc('sawtooth', a / 4, h, x, f); o.frequency.exponentialRampToValueAtTime(b / 4, h + x)
      }
    },
    boing() { // mola
      const t = agora(), g = canal(0, 0, .15, melodia), o = osc('triangle', 190, t, .6, g), l = ganho(46)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + .58)
      o.frequency.exponentialRampToValueAtTime(430, t + .13); o.frequency.exponentialRampToValueAtTime(300, t + .55)
      l.gain.setValueAtTime(46, t); l.gain.linearRampToValueAtTime(8, t + .55); l.connect(o.frequency); osc('sine', 13, t, .6, l)
    },
    chegou(tom) { const t = agora(); [0, 4, 7, 12, 16].forEach((d, i) => toca('barra' + (tom + 12 + d), t + i * .065, .2 + i * .02, -.4 + i * .2, .35, 1, melodia)) },
    tique(t, forte) { toca('madeira', t, forte ? .2 : .12, 0, .12, forte ? 1.12 : .94) },
    pandeiro(t, v) {
      toca('jingle' + gira('j') % 3, t, .14 + .5 * v, -.38, .1, acaso(.96, 1.05))
      if (v > .55) toca('pele', t, .34 * v * v, -.34, .1, v > .8 ? 1.12 : .96)
    },
    zabumba(t, v) { toca('zabumba', t, .8 * (.35 + .65 * v), .12, .05, .98 + .04 * v) },
    caixa(t, v) { toca('caixa' + gira('c') % 2, t, .42 * v, .22, .16, acaso(.97, 1.04)) },
    violao(notas, t, v) { // uma batida desce, a outra sobe
      const sobe = notas.length > 1 && gira('v') % 2 === 0, n = sobe ? [...notas].reverse() : notas
      n.forEach((m, i) => toca('corda' + m, t + i * (sobe ? .009 : .014), v * (notas.length > 1 ? acaso(.62, .74) : .85), -.2 - .05 * i, .16))
    },
    sanfona(notas, t, dur, v) { // o fole abre e fecha; duas palhetas quase iguais fazem o som tremer
      const g = canal(0, .36, .22), lp = ctx.createBiquadFilter(), p = v * 1.35, d = Math.max(.12, dur)
      lp.type = 'lowpass'; lp.Q.value = .6; lp.frequency.setValueAtTime(1100, t); lp.frequency.linearRampToValueAtTime(3400, t + Math.min(.16, d * .4)); lp.frequency.linearRampToValueAtTime(1500, t + d)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + Math.min(.05, d * .3)); g.gain.linearRampToValueAtTime(p * .75, t + d * .66); g.gain.linearRampToValueAtTime(0, t + d * .97)
      lp.connect(g); for (const m of notas) for (const c of [-4, 7]) osc(palheta(), hz(m) * 2 ** (c / 1200), t, d, lp)
    },
    virou() {
      const t = agora(), g = canal(0, 0, .2, melodia), f = ctx.createBiquadFilter(), s = ctx.createBufferSource(); s.buffer = som('ruido')
      f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(2400, t + .26)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .16); g.gain.linearRampToValueAtTime(0, t + .3); s.connect(f).connect(g); s.start(t); s.stop(t + .32); S.nota(79, t + .24, .28)
    },
    final(ac, tom, t) { // tcham!
      S.zabumba(t, 1); S.caixa(t, 1); toca('prato', t, .2, .1, .2); toca('jingle0', t, .25, -.38, .1)
      S.violao([ac.b[0], ...ac.a], t, .7); S.sanfona(ac.a.slice(0, 3), t, 1.8, .045); S.nota(tom, t, .5, 1.8); S.nota(tom + 12, t, .28)
    },
    mudo(m) { mudo = m; if (volume) volume.gain.setTargetAtTime(m ? 0 : VOLUME, ctx.currentTime, .015) },
  }
  // sem som liberado, tudo vira silêncio em vez de erro
  const api = {
    liga, pronto, agora: () => pronto() ? agora() : 0,
    // deixa prontos os sons de uma música: notas da banda e notas da melodia
    prepara(cordas, tons = []) { if (!ctx) return; for (const k of [...tons.flatMap(m => ['barra' + m, 'flauta' + m]), ...cordas.map(m => 'corda' + m), 'ruido', 'prato']) if (!guardados[k]) fila.push(() => som(k)); adianta() },
  }
  for (const k in S) api[k] = (...a) => { if (k === 'mudo' || pronto()) return S[k](...a) }
  return api
})()
