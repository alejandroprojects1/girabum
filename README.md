# Girabum

Jogo musical para o 1º ano. Um disco gira na tela, a criança aperta a cor que passa pela agulha e a música toca. A cada volta certa entra mais um instrumento.

- `index.html`, `estilo.css`, `jogo.js`: o jogo. Abre direto no navegador, sem instalar nada.
- `musicas.js`: os dez discos (lado A e lado B). Dá para mudar notas, velocidade, ritmo da banda e o que toca na festa.
- `som.js`: todos os sons, gerados no navegador.
- `img/`: imagens 3D feitas para este jogo. `ferramentas/cena.py` refaz (Blender, módulo `bpy`) e `ferramentas/web.py` converte.
- `testes/jogo.test.js`: joga sozinho com um controle simulado (Playwright).
- `testes/falhas.test.js`: falhas já corrigidas, para não voltarem.
- `fontes/`: Gabarito, licença SIL Open Font License.

## Músicas

Melodias tradicionais, sem autor conhecido (Cai, cai, balão; Marcha soldado; Atirei o pau no gato; Borboletinha; Ciranda, cirandinha; Quando os santos, canto tradicional norte-americano; Maria tinha um carneirinho, melodia do século XIX; Meu lanchinho, que usa a melodia francesa Frère Jacques), Bate o sino (Jingle Bells, de James Pierpont, morto em 1893) e Ode à alegria, de Beethoven (morto em 1827). Só a melodia é usada, com arranjo próprio. As letras não aparecem.

Antes de enviar uma mudança, rode `python3 ferramentas/versao.py`. Ele evita que o navegador misture arquivos velhos e novos.
