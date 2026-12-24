# Converte as imagens para WebP e coloca a posição dos olhos no jogo. Uso: python3 web.py <pasta dos png>
import sys, os, json, re, glob
from PIL import Image
R = sys.argv[1]; P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in glob.glob(R+'/*.png'):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); im.putalpha(im.getchannel('A').point(lambda a: max(0, round((a-12)*255/243)))); im.save(f'{P}/img/{n}.webp', quality=88, method=6, alpha_quality=95)
    if n == 'capa':  # a sombra do chão some antes da borda
        import numpy as np
        a = np.asarray(im).copy().astype(float); h, w = a.shape[:2]; x = np.minimum(np.arange(w), np.arange(w)[::-1])/(w*.14); y = np.arange(h)[::-1]/(h*.05)
        m = np.minimum(np.clip(x, 0, 1)[None], np.clip(y, 0, 1)[:, None]); m = m*m*(3-2*m); so = a[..., :3].max(-1) < 12; so &= a[..., 3] < 250
        a[..., 3] = np.where(so, a[..., 3]*m*.8, a[..., 3]); Image.fromarray(a.astype('uint8')).save(f'{P}/img/{n}.webp', quality=88, method=6)
    if n == 'n_vermelho': im.resize((192, 192), Image.LANCZOS).save(P+'/img/icone.png')
d = {}
for n in ('juca', 'violao', 'pandeiro', 'zabumba', 'sanfona'):
    j = json.load(open(f'{R}/{n}.json')); d[n] = dict(o=j[n], b=j[n+'_b'][0])
s = open(P+'/jogo.js').read(); s = re.sub(r'const ROSTOS = .*', lambda _: 'const ROSTOS = '+json.dumps(d, separators=(',', ':')).replace('"', ''), s); open(P+'/jogo.js', 'w').write(s)
