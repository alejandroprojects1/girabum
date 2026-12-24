// Todo o som do jogo nasce aqui, com Web Audio. Nenhum arquivo de áudio é usado.
const Som = (() => {
  let ctx, saida, ruido, cordas = {}, mudo = false
  const hz = m => 440 * 2 ** ((m - 69) / 12)

  function liga() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      ctx = new AC({ latencyHint: 'interactive' })
      saida = ctx.createGain(); saida.gain.value = mudo ? 0 : .9
      const lim = ctx.createDynamicsCompressor()
      lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12
      // o último passo arredonda os picos, para a caixa de som não estourar
      const fim = ctx.createWaveShaper(), curva = new Float32Array(2049), pos = ctx.createGain()
      for (let i = 0; i < 2049; i++) curva[i] = Math.tanh((i / 1024 - 1) * 1.6) * .98
      fim.curve = curva; pos.gain.value = .5
      saida.connect(lim).connect(pos).connect(fim).connect(ctx.destination)
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  const pronto = () => !!ctx && ctx.state === 'running'
  const agora = () => ctx.currentTime

  function env(v, t, ataque, queda) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0006, t + ataque + queda)
    g.connect(saida); return g
  }
  function osc(tipo, f, t, dur, destino) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.connect(destino); o.start(t); o.stop(t + dur); return o
  }
  function chiado(t, dur, tipo, f, q, v) {
    const n = ctx.createBufferSource(); n.buffer = ruido; const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q
    n.connect(b).connect(env(v, t, .002, dur)); n.start(t, Math.random() * .7); n.stop(t + dur + .05); return b
  }
  // corda de violão (Karplus-Strong), calculada uma vez por nota
  function corda(m) {
    if (cordas[m]) return cordas[m]
    const sr = ctx.sampleRate, n = Math.round(sr / hz(m)), L = Math.round(sr * 1.3), b = ctx.createBuffer(1, L, sr), d = b.getChannelData(0)
    let ant = 0
    for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; ant = ant * .45 + x * .55; d[i] = ant }
    for (let i = n; i < L; i++) d[i] = .4975 * (d[i - n] + d[i - n + (i > n ? -1 : 0)])
    return cordas[m] = b
  }
  function toca(buf, t, v) {
    const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain(); g.gain.value = v; s.connect(g).connect(saida); s.start(t)
  }

  const S = {
    // a nota da criança: parecida com uma marimba, forte e clara
    // dura: segundos até a próxima nota; notas longas ganham um sopro de flauta para continuar cantando
    nota(m, t = agora(), v = .5, dura = 0) {
      const f = hz(m)
      if (dura) {
        const d = Math.max(.12, Math.min(2.2, dura * .92)), g = ctx.createGain(); g.connect(saida)
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .3, t + .05); g.gain.setValueAtTime(v * .3, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d)
        const o = osc('triangle', f, t, d, g), l = ctx.createGain(); l.gain.setValueAtTime(0, t); l.gain.linearRampToValueAtTime(f * .006, t + Math.min(.5, d)); osc('sine', 5.2, t, d, l); l.connect(o.frequency)
      }
      osc('sine', f, t, 1.3, env(v, t, .003, 1.1)); osc('triangle', f, t, .8, env(v * .35, t, .003, .55))
      osc('sine', f * 4, t, .3, env(v * .22, t, .001, .16)); osc('sine', f * 9.2, t, .1, env(v * .08, t, .001, .05))
    },
    arranhao() {
      const t = agora()
      for (const [d, a, b] of [[0, 700, 3200], [.11, 3000, 500], [.24, 500, 1900]]) {
        const f = chiado(t + d, .12, 'bandpass', a, 5, .55); f.frequency.setValueAtTime(a, t + d); f.frequency.exponentialRampToValueAtTime(b, t + d + .11)
      }
    },
    boing() { const t = agora(), o = osc('triangle', 210, t, .4, env(.3, t, .004, .3)); o.frequency.exponentialRampToValueAtTime(520, t + .14); o.frequency.exponentialRampToValueAtTime(260, t + .32) },
    chegou(tom) { const t = agora(); [0, 4, 7, 12].forEach((d, i) => S.nota(tom + d, t + i * .07, .22)) },
    tique(t, forte) { osc('sine', forte ? 1250 : 940, t, .07, env(forte ? .12 : .07, t, .001, .05)) },
    pandeiro(t, v) { chiado(t, .09, 'highpass', 6800, .8, .24 * v); osc('square', 7300, t, .06, env(.012 * v, t, .001, .05)); if (v > .8) chiado(t, .06, 'bandpass', 900, 1.2, .3) },
    zabumba(t, v) { const o = osc('sine', 165, t, .4, env(.85 * v, t, .003, .3)); o.frequency.exponentialRampToValueAtTime(62, t + .13); osc('triangle', 330, t, .08, env(.14 * v, t, .001, .05)) },
    caixa(t, v) { chiado(t, .07, 'bandpass', 2300, 1.1, .42 * v); osc('triangle', 190, t, .06, env(.2 * v, t, .001, .04)) },
    violao(notas, t, v) { notas.forEach((m, i) => toca(corda(m), t + i * .016, v)) },
    sanfona(notas, t, dur, v) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + dur * .62); g.gain.linearRampToValueAtTime(0, t + dur * .96)
      lp.connect(g).connect(saida)
      for (const m of notas) for (const c of [-6, 6]) osc('sawtooth', hz(m) * 2 ** (c / 1200), t, dur, lp)
    },
    virou() { const t = agora(), f = chiado(t, .3, 'bandpass', 500, 1.5, .3); f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + .25); S.nota(79, t + .22, .25) },
    final(ac, tom, t) { // tcham!
      S.zabumba(t, 1); S.caixa(t, 1); chiado(t, 1.3, 'highpass', 5200, .5, .2)
      S.violao([ac.b[0], ...ac.a], t, .5); S.sanfona(ac.a.slice(0, 3), t, 1.6, .045); S.nota(tom, t, .5, 1.6); S.nota(tom + 12, t, .3)
    },
    prepara(notas) { if (ctx) notas.forEach(corda) },
    mudo(m) { mudo = m; if (saida) saida.gain.value = m ? 0 : .9 },
  }
  // sem som liberado, tudo vira silêncio em vez de erro
  const api = { liga, pronto, agora: () => pronto() ? agora() : 0 }
  for (const k in S) api[k] = (...a) => { if (k === 'mudo' || pronto()) return S[k](...a) }
  return api
})()
