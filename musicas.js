// Os cinco discos. Cada disco é uma volta que se repete.
// n: uma casa por letra ou ponto. 0 a 4 = botão (do grave ao agudo). Ponto = silêncio.
// tons: nota (número MIDI) de cada botão nesta música. ac: acorde de cada casa.
// T: segundos por casa em cada ritmo (devagar, rápido, festa).
const DO = { b: [48, 55], a: [60, 64, 67] }, SOL = { b: [55, 50], a: [59, 62, 65, 67] }
const SIb = { b: [46, 53], a: [58, 62, 65] }, FA7 = { b: [53, 48], a: [57, 60, 63, 65] }
const rep = (...p) => p.flatMap(([c, k]) => Array(k).fill(c))
const ESCALA = [72, 74, 76, 77, 79] // dó ré mi fá sol
const MUSICAS = [
  { nome: 'Cai, cai, balão', fig: 'balao', n: '4.432...', tons: ESCALA, ac: rep([DO, 2], [SOL, 2], [DO, 4]), T: [.82, .5, .3] },
  { nome: 'Meu lanchinho', fig: 'maca', n: '01200120', tons: ESCALA, ac: [DO, SOL, DO, DO, DO, SOL, DO, DO], T: [.95, .6, .42] },
  { nome: 'Marcha soldado', fig: 'chapeu', n: '4.420.024442' + '1...', tons: ESCALA, ac: rep([DO, 12], [SOL, 4]), T: [.85, .5, .27] },
  { nome: 'Ode à alegria', fig: 'sol', n: '2234432100122' + '11.', tons: ESCALA, ac: [DO, DO, SOL, DO, DO, SOL, DO, SOL, DO, DO, SOL, DO, DO, SOL, SOL, SOL], T: [.95, .6, .42] },
  { nome: 'Não atire o pau no gato', fig: 'gato', n: '321012333.43222.32111...', tons: [72, 74, 75, 77, 79], ac: rep([SIb, 3], [FA7, 1], [SIb, 1], [FA7, 1], [SIb, 4], [FA7, 8], [SIb, 6]), T: [.85, .5, .27] },
]
