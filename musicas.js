// Os cinco discos. Cada disco é uma volta que se repete.
//
// n: uma casa por letra. 0 a 4 = botão (do grave ao agudo). Ponto = silêncio (a nota anterior continua soando).
// ac: o acorde de cada casa, com as letras de ACORDES.
// tons: nota (número MIDI) de cada botão nesta música.
// T: segundos por casa [tartaruga e mão, coelho, festa]. Número maior = mais devagar.
// festa: o que a banda toca no fim. Aqui a música pode ir além do disco e usar notas que não têm botão
//        (l = lá, s = sol grave). T é opcional em cada parte.
const ACORDES = {
  C: { b: [48, 55], a: [60, 64, 67] }, G: { b: [55, 50], a: [59, 62, 65, 67] }, F: { b: [53, 48], a: [60, 65, 69] },
  B: { b: [46, 53], a: [58, 62, 65] }, f: { b: [53, 48], a: [57, 60, 63, 65] }, // para o tom de si bemol
}
const ESCALA = [72, 74, 76, 77, 79] // dó ré mi fá sol
const EXTRAS = { l: 81, s: 67 }

// Ritmo de cada disco: um sinal por meia casa, e o desenho se repete.
// pan (pandeiro), zab (zabumba), cx (tapa seco), vio (violão): força de 1 a 9.  bx: b = baixo, q = quinta.  san (sanfona): quantas meias casas o som dura.
const LEVADAS = {
  baiao:   { pan: '53745374', zab: '9..6..3.', cx: '....7...', bx: 'b..q..b.', vio: '..6.6.5.', san: '..2...2.' },
  palmas:  { pan: '4.8.4.83', zab: '9...7...', cx: '........', bx: 'b...q...', vio: '..6...6.', san: '4...4...' },
  marcha:  { pan: '7.4.7.4.7.4.7.44', zab: '9...8...9...8...', cx: '..6...6...6..456', bx: 'b...q...b...q...', vio: '..6...6...6...6.', san: '..2...2...2...2.' },
  hino:    { pan: '3.6.3.6.', zab: '8.......', cx: '........', bx: 'b...q...', vio: '.5.5.5.5', san: '2.2.2.2.' },
  samba:   { pan: '83483483', zab: '4...9..3', cx: '........', bx: 'b...q..q', vio: '.6.6..6.', san: '..1..1..' },
}

const MUSICAS = [
  { nome: 'Cai, cai, balão', fig: 'balao', n: '4.432...', ac: 'CCGGCCCC', tons: ESCALA, levada: 'baiao', T: [.72, .46, .29],
    festa: Array(4).fill({ n: '4.432...', ac: 'CCGGCCCC' }) },
  { nome: 'Meu lanchinho', fig: 'maca', n: '01200120', ac: 'CGCCCGCC', tons: ESCALA, levada: 'palmas', T: [.85, .56, .42],
    festa: [{ n: '01200120', ac: 'CGCCCGCC' }, { n: '234.234.', ac: 'CGCCCGCC' }, { n: '4l432.0.4l432.0.', ac: 'CCCGCCCCCCCGCCCC', T: .21 }, { n: '0s0.0s0.', ac: 'CGCCCGCC' }] },
  { nome: 'Marcha soldado', fig: 'chapeu', n: '4.420.0244421...', ac: 'CCCCCCCCCCCCGGGG', tons: ESCALA, levada: 'marcha', T: [.72, .45, .27],
    festa: [{ n: '4.420.0244421..2', ac: 'CCCCCCCCCCCCGGGG' }, { n: '33314.4l43210...', ac: 'GGGGCCCFCGCGCCCC' }] },
  { nome: 'Ode à alegria', fig: 'sol', n: '223443210012211.', ac: 'CCGCCGCGCCGCCGGG', tons: ESCALA, levada: 'hino', T: [.85, .56, .42],
    festa: [{ n: '223443210012211.', ac: 'CCGCCGCGCCGCCGGG' }, { n: '223443210012100.', ac: 'CCGCCGCGCCGCGCCC' }] },
  { nome: 'Não atire o pau no gato', fig: 'gato', n: '321012333.43222.32111...', ac: 'BBBfBfBBBBffffffffBBBBBB', tons: [72, 74, 75, 77, 79], levada: 'samba', T: [.75, .46, .27],
    festa: Array(2).fill({ n: '321012333.43222.32111...', ac: 'BBBfBfBBBBffffffffBBBBBB' }) },
]
