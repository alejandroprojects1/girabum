# Imagens 3D do jogo. Uso: python3 cena.py <pasta de saida> <nome|todas> [amostras]
# Precisa do modulo bpy (Blender) instalado com pip.
import bpy, sys, math, json, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
OUT, WHICH = sys.argv[1], sys.argv[2]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 64
CORES = dict(vermelho='#e02a20', laranja='#ff7a14', amarelo='#ffc21a', verde='#12a354', azul='#1266e3', roxo='#7443d8', rosa='#ff6fae', cinza='#8d949e', branco='#f6f7f8')
pi, sin, cos = math.pi, math.sin, math.cos

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in c]+[1]
def zera():
    global S, COL, _m
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = S.collection; _m = {}
def mat(col, rough=.35, metal=0, coat=.3, emit=0, sss=0):
    k = (col, rough, metal, coat, emit, sss)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = lin(col); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .1
    if rough >= .9: i['Specular IOR Level'].default_value = 0
    if emit: i['Emission Color'].default_value = lin(col); i['Emission Strength'].default_value = emit
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.15, .12, .1)
    _m[k] = m; return m
def add(o, p=None):
    COL.objects.link(o)
    if p: o.parent = p
    return o
def vazio(loc=(0, 0, 0), rot=(0, 0, 0), p=None, s=1):
    e = add(bpy.data.objects.new('e', None), p); e.location = loc; e.rotation_euler = rot; e.scale = (s, s, s); return e
def malha(V, F, m, p=None, ang=35, bv=0, seg=4):
    me = bpy.data.meshes.new('o'); me.from_pydata(V, [], F); me.validate(); me.update(); o = add(bpy.data.objects.new('o', me), p); me.materials.append(m)
    import bmesh
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    for q in me.polygons: q.use_smooth = True
    if bv: b = o.modifiers.new('b', 'BEVEL'); b.width = bv; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    if bv: w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    else: me.set_sharp_from_angle(angle=math.radians(ang))
    return o
def torno(pr, m, p=None, n=128, ang=40):  # gira um perfil (raio, z)
    V = [(r*cos(2*pi*k/n), r*sin(2*pi*k/n), z) for r, z in pr for k in range(n)]
    F = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(pr)-1) for k in range(n)]
    F += [tuple(range(n))[::-1], tuple((len(pr)-1)*n+k for k in range(n))]
    return malha(V, F, m, p, ang)
def chapa(pts, h, m, p=None, z=0, bv=.02, seg=4):  # contorno no plano xy com altura h
    n = len(pts); V = [(x, y, z) for x, y in pts]+[(x, y, z+h) for x, y in pts]
    return malha(V, [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], m, p, 35, bv, seg)
def frente(p, y=0, z=0, x=0): return vazio((x, y, z), (pi/2, 0, 0), p)  # plano xy vira a frente (olha para -Y)
def caixa(c, s, m, p=None, bv=.05):
    x, y, z = [v/2 for v in s]; o = chapa([(-x, -y), (x, -y), (x, y), (-x, y)], 2*z, m, p, -z, bv); o.location = c; return o
def tubo(pts, r, m, p=None, ciclo=False, res=12):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True
    s = c.splines.new('NURBS' if False else 'POLY'); s.points.add(len(pts)-1)
    for q, v in zip(s.points, pts): q.co = (*v, 1)
    s.use_cyclic_u = ciclo; s.use_smooth = True; c.materials.append(m); return add(bpy.data.objects.new('t', c), p)
def bola(c, r, m, p=None, esc=(1, 1, 1)):
    o = torno([(max(.001, r*sin(pi*i/32)), -r*cos(pi*i/32)) for i in range(33)], m, p, 64, 80); o.location = c; o.scale = esc; return o

# ---------- simbolos (um por cor) ----------
def S_(nome):
    c = lambda n, f: [f(2*pi*i/n) for i in range(n)]
    if nome == 'vermelho':
        P = c(72, lambda t: (16*sin(t)**3/17, (13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/17)); return P[::-1]
    if nome == 'laranja': return arred([(0, 1.05), (-1.05, -.8), (1.05, -.8)], .22)
    if nome == 'amarelo': return arred([((1.12 if i % 2 == 0 else .52)*cos(pi/2+i*pi/5), (1.12 if i % 2 == 0 else .52)*sin(pi/2+i*pi/5)) for i in range(10)], .1)
    if nome == 'verde': return arred([(.85, .85), (-.85, .85), (-.85, -.85), (.85, -.85)], .2)
    if nome == 'azul': return c(72, lambda t: (.95*cos(t), .95*sin(t)))
    if nome == 'roxo': return arred([(0, 1.15), (-.85, 0), (0, -1.15), (.85, 0)], .16)
    if nome == 'rosa': f = lambda t: .5+.66*abs(cos(2.5*t))**.62; return c(200, lambda t: (f(t)*cos(t+pi/2), f(t)*sin(t+pi/2)))
    if nome == 'cinza':
        a = [(1.02*cos(t)-.1, 1.02*sin(t)) for t in [math.radians(50+260*i/40) for i in range(41)]]; x0, y0 = a[-1]; x1, y1 = a[0]
        cx = .42; r = math.hypot(x1-cx, y1); t0 = math.atan2(y0, x0-cx) % (2*pi); t1 = math.atan2(y1, x1-cx)
        return a+[(cx+r*cos(t), r*sin(t)) for t in [t0+(t1-t0)*i/30 for i in range(1, 30)]]
    if nome == 'branco': w = .36; q = 1.02; return arred([(w, q), (-w, q), (-w, w), (-q, w), (-q, -w), (-w, -w), (-w, -q), (w, -q), (w, -w), (q, -w), (q, w), (w, w)], .1)
def arred(P, r, k=6):
    R = []; n = len(P)
    for i in range(n):
        a, b, c = Vector(P[i-1]), Vector(P[i]), Vector(P[(i+1) % n]); u = (a-b); v = (c-b); d = min(r, u.length*.45, v.length*.45); p, q = b+u.normalized()*d, b+v.normalized()*d
        for j in range(k+1): t = j/k; w = p*(1-t)**2+b*2*t*(1-t)+q*t*t; R.append((w.x, w.y))
    return R

# ---------- botao de fliperama ----------
def botao(cor, p=None, aceso=False, simb=True):
    br = mat('#ffffff', .22, 0, .6)
    torno([(1, 0), (1, .2), (.985, .27), (.94, .33), (.87, .36), (.79, .365), (.745, .34), (.73, .28), (.73, .02)], br, p)
    torno([(.735, .05), (.735, .06), (.6, .06)], mat('#c9ccd2', .5), p)
    h = .4 if aceso else .62; c = CORES[cor]
    m = mat(c, .16, 0, .9, (.75 if aceso else .16) if cor != 'branco' else (.5 if aceso else .08), .15)
    torno([(.69, .06), (.69, h-.1), (.675, h-.04), (.635, h), (.56, h+.008), (.5, h-.012), (.001, h-.018)], m, p)
    if simb:
        ink = mat('#14161b', 1, 0, 0) if cor in ('amarelo', 'laranja', 'branco', 'rosa', 'cinza') else mat('#ffffff', .4, 0, .2, .25)
        chapa([(x*.37, y*.37) for x, y in S_(cor)], .02, ink, p, h-.012, .006, 2)
        if cor == 'rosa': torno([(.115, h), (.115, h+.014), (.001, h+.014)], m, p)

# ---------- rosto 3D (so na imagem de abertura; no jogo os olhos sao desenhados na pagina) ----------
MARCAS = {}
def olhos(p, dx, y, z, r, nome, vivo, olha=(.18, -.05), x=0):
    for s in (-1, 1):
        if not vivo: MARCAS.setdefault(nome, []).append((p, Vector((x+s*dx, y, z)), r)); continue
        g = frente(p, y, z, x+s*dx); nv = mat('#14161b', .2, 0, .8)
        d = lambda R, z0, zh, m, q: torno([(R, z0)]+[(max(.002, R*cos(t*pi/16)), z0+zh*sin(t*pi/16)) for t in range(1, 9)], m, q, 96, 70)
        d(r*1.13, -.03, .06, nv, g); d(r, .01, r*.3, mat('#ffffff', .2, 0, .6), g)
        q = vazio((olha[0]*r, olha[1]*r, r*.24), (0, 0, 0), g); d(r*.56, 0, r*.14, nv, q)
        q = vazio((olha[0]*r+r*.18, olha[1]*r+r*.24, r*.36), (0, 0, 0), g); d(r*.17, 0, r*.05, mat('#ffffff', .3, 0, 0, .6), q)
def boca(p, y, z, w, nome, vivo, x=0, aberta=True):
    if not vivo: MARCAS.setdefault(nome+'_b', []).append((p, Vector((x, y, z)), w)); return
    g = frente(p, y, z, x); n = 28
    if aberta:
        P = [(-w+2*w*i/n, .1*w-.12*w*sin(pi*i/n)) for i in range(n+1)]+[(w*cos(t), .1*w+w*.95*-sin(t)) for t in [pi*i/n for i in range(1, n)]]
        chapa(P, .03, mat('#5a0f14', .4), g, 0, .012)
        chapa([(w*.52*cos(t), -.62*w+w*.2*sin(t)) for t in [2*pi*i/40 for i in range(40)]], .012, mat('#ff6b72', .4), g, .028, .004)
    else: tubo([(w*cos(t), -w*.55*sin(t), .02) for t in [pi*(.08+.84*i/n) for i in range(n+1)]], w*.11, mat('#14161b', .4), g)

# ---------- Juca, a jukebox ----------
def arco(w, z0, zt, n=40):  # porta em arco
    return [(-w, z0)]+[(-w*cos(pi*i/n), zt+w*.98*sin(pi*i/n)) for i in range(n+1)]+[(w, z0)]
def juca(p, vivo=False, nome='juca'):
    corpo = mat('#e02a20', .28, 0, .7); am = mat('#ffc21a', .2, 0, .8, .22); cr = mat('#fff7ea', .35, 0, .3); tinta = mat('#14161b', .35, 0, .4)
    g = frente(p, .6, 0)
    chapa(arco(1.5, .32, 2.55), 1.15, corpo, g, 0, .16, 6)            # corpo, da frente em y=-.55
    chapa(arred([(-1.66, .26), (1.66, .26), (1.66, .62), (-1.66, .62)], .1), 1.32, mat('#b81d15', .3, 0, .6), g, -.05, .06)
    f = -.57
    for w, m, r in ((1.33, am, .1), (1.09, mat('#1266e3', .18, 0, .8, .12), .075)):  # tubos de luz
        tubo([(x, f-.02, z) for x, z in arco(w, .74, 2.55)], r, m, p)
    g2 = frente(p, f+.03, 0); chapa(arco(.95, 1.72, 2.55), .07, cr, g2, 0, .03)
    chapa(arred([(-.95, .74), (.95, .74), (.95, 1.24), (-.95, 1.24)], .1), .06, tinta, g2, 0, .02)   # alto-falante
    for i in range(5): tubo([(-.8, f-.05, .82+i*.085), (.8, f-.05, .82+i*.085)], .022, am, p)
    for i, c in enumerate(('vermelho', 'amarelo', 'verde', 'azul', 'rosa')):
        b = vazio((-.7+i*.35, f+.03, 1.47), (pi/2, 0, 0), p, .155); botao(c, b, True, False)
    for s in (-1, 1):
        o = bola((s*.78, -.25, .17), .42, tinta, p, (1, 1.35, .62)); caixa((s*.78, 0, .35), (.42, .5, .3), tinta, p, .08)
    olhos(p, .42, f-.05, 2.72, .36, nome, vivo); boca(p, f-.045, 2.13, .3, nome, vivo)
def braco(p, s=1):  # ombro na origem, mao para o lado e para cima
    P = [Vector((0, 0, 0)), Vector((s*.75, -.05, -.45)), Vector((s*.95, -.15, .55))]
    tubo([tuple(P[0]*(1-t)**2+P[1]*2*t*(1-t)+P[2]*t*t) for t in [i/24 for i in range(25)]], .1, mat('#14161b', .35, 0, .4), p)
    w = mat('#ffffff', .35, 0, .3); m = vazio((s*.98, -.17, .72), (0, 0, 0), p)
    tubo([(-.13, 0, -.13), (.13, 0, -.13)], .075, w, m); bola((0, 0, .08), .24, w, m, (1, .7, 1))
    for x, z, a in ((-.17, .3, .3), (0, .38, 0), (.17, .3, -.3)): bola((x, 0, z), .095, w, m, (1, .9, 1.45)).rotation_euler = (0, -a, 0)
    bola((-s*.24, 0, .1), .09, w, m, (1.4, .9, 1))

# ---------- a banda ----------
def pes(p, dx, cor='#14161b', e=1):
    for s in (-1, 1): bola((s*dx, -.18, .12*e), .24*e, mat(cor, .35, 0, .4), p, (1, 1.35, .6)); tubo([(s*dx, 0, .12), (s*dx, 0, .55)], .07*e, mat(cor, .35, 0, .4), p)
def pandeiro(p, vivo=False, nome='pandeiro'):
    pes(p, .42); g = frente(p, .2, 1.55)
    torno([(1.14, 0), (1.2, .04), (1.2, .52), (1.14, .56), (1.04, .56), (1.04, 0)], mat('#12a354', .3, 0, .6), g)
    torno([(1.05, .3), (1.05, .5), (1.0, .53), (.001, .535)], mat('#fff4dd', .5, 0, .1), g)
    torno([(1.14, .5), (1.13, .585), (1.06, .585), (1.05, .5)], mat('#ffffff', .3, 0, .6), g)
    for i in range(9):
        a = 2*pi*(i+.5)/9; q = vazio((1.2*cos(a), 1.2*sin(a), .24), (pi/2, 0, a+pi/2), g)
        for d in (-.06, .06): bola((0, 0, d), .2, mat('#ffc933', .25, .35, .5), q, (1, 1, .16))
    olhos(p, .37, -.36, 1.75, .3, nome, vivo); boca(p, -.35, 1.24, .24, nome, vivo)
def zabumba(p, vivo=False, nome='zabumba'):
    pes(p, .55); az = mat('#1266e3', .28, 0, .7)
    b = vazio((0, .1, .42), (0, 0, 0), p); torno([(1.3, 0), (1.3, 1.75)], az, b)
    for z in (0, 1.55): torno([(1.32, z), (1.38, z+.03), (1.38, z+.2), (1.33, z+.23), (1.24, z+.23)], mat('#ffc21a', .25, 0, .7), b)
    torno([(1.27, 1.7), (1.26, 1.8), (.001, 1.82)], mat('#fff7ea', .5, 0, .1), b)
    n = 12; P = []
    for i in range(n*2+1):
        a = 2*pi*i/(n*2); r = 1.34
        P.append((r*cos(a), r*sin(a), .24 if i % 2 else 1.54))
    tubo(P, .028, mat('#ffffff', .5), b)
    for s in (-1, 1):  # baquetas
        tubo([(s*1.15, -.5, 2.35), (s*.35, -.35, 2.85)], .055, mat('#e2a35c', .5), p); bola((s*.35, -.35, 2.85), .17, mat('#e02a20', .5), p)
    olhos(p, .42, -1.3, 1.42, .33, nome, vivo); boca(p, -1.26, .92, .24, nome, vivo)
def violao(p, vivo=False, nome='violao'):
    pes(p, .4); lr = mat('#ff8a1f', .28, 0, .8); esc = mat('#8a3f12', .35, 0, .5); P = []
    for i in range(96):
        t = 2*pi*i/96; z = -cos(t); w = (1.0 if z < 0 else .8)*abs(sin(t))**.8*(1-.34*math.exp(-((z-.12)/.26)**2)); P.append((math.copysign(w, sin(t))*1.12, z*1.18))
    g = frente(p, .3, 1.55); chapa(P, .55, esc, g, 0, .05); chapa([(x*.975, y*.975) for x, y in P], .05, lr, g, .53, .03)
    torno([(.36, .57), (.36, .59), (.28, .595), (.28, .58)], mat('#ffe2a8', .4), vazio((0, .02, 0), (0, 0, 0), g)) if False else None
    caixa((0, -.3, 3.05), (.3, .14, 1.3), esc, p, .03); caixa((0, -.28, 3.95), (.5, .16, .6), lr, p, .07)
    for i in range(6): caixa((0, -.375, 2.6+i*.2), (.29, .012, .025), mat('#ffe9b8', .3, .5), p, .004)
    for s in (-1, 1):
        for k in range(3): bola((s*.33, -.28, 3.78+k*.17), .07, mat('#ffffff', .3, 0, .5), p)
    caixa((0, -.33, .72), (.62, .08, .12), esc, p, .03)
    olhos(p, .33, -.32, 2.02, .29, nome, vivo); boca(p, -.31, 1.36, .24, nome, vivo)
def sanfona(p, vivo=False, nome='sanfona'):
    pes(p, .7); rs = mat('#ff6fae', .28, 0, .7); g = frente(p, .45, 0)
    for s in (-1, 1):
        chapa(arred([(s*.86, .5), (s*1.52, .62), (s*1.52, 2.42), (s*.86, 2.55)][::s], .14), 1.0, rs, g, 0, .06)
        caixa((s*1.19, -.56, 1.5), (.44, .06, 1.6), mat('#ffffff', .3, 0, .4), p, .03)
    for i in range(7): caixa((-1.2 if False else -1.13, -.6, .86+i*.215), (.28, .05, .05), mat('#14161b', .3), p, .015)
    for i in range(12): bola((1.09+(i % 2)*.2, -.6, .86+(i//2)*.255), .055, mat('#1266e3', .3, 0, .6), p)
    n = 9; P = [(-.88+1.76*i/(2*n), .0 if i % 2 else .16) for i in range(2*n+1)]
    V = [(x, -.42-d, z) for z in (.58, 2.46) for x, d in P]+[(x, .4+d*0, z) for z in (.58, 2.46) for x, d in P]; m = len(P); F = []
    for i in range(m-1): F += [(i, i+1, m+i+1, m+i), (2*m+i, 2*m+i+1, 3*m+i+1, 3*m+i), (m+i, m+i+1, 3*m+i+1, 3*m+i), (i, i+1, 2*m+i+1, 2*m+i)]
    malha(V, F, mat('#7443d8', .4, 0, .3), p, 20)
    olhos(p, .38, -.64, 1.78, .33, nome, vivo); boca(p, -.62, 1.22, .24, nome, vivo)

# ---------- disco e agulha ----------
def disco(p):
    pr = [(1, -.02), (1.0, .012), (.985, .02)]; r = .975
    while r > .36:
        faixa = abs((r*100) % 13-6) < .5; pr += [(r, .02), (r-.0022, .02 if faixa else .0165)]; r -= .0044
    pr += [(.35, .02), (.34, .024), (.001, .024)]; torno(pr, mat('#17181d', .3, 0, .35), p, 360, 1)
def agulha(p):
    prata = mat('#e8ebf0', .22, .75); br = mat('#ffffff', .25, 0, .6)
    b = vazio((1.02, 1.0, 0), (0, 0, 0), p); torno([(.17, 0), (.17, .1), (.15, .13), (.001, .13)], br, b); torno([(.095, .13), (.095, .26), (.075, .29), (.001, .29)], mat('#e02a20', .25, 0, .7), b)
    tubo([(1.2, 1.045, .22), (1.02, 1.0, .22), (.62, 1.06, .22), (.4, 1.075, .2), (.26, 1.07, .17), (.14, 1.055, .14)], .021, prata, p)
    caixa((1.2, 1.045, .22), (.12, .1, .1), mat('#14161b', .3), p, .02)
    h = vazio((.08, 1.045, .13), (0, 0, math.radians(12)), p); chapa(arred([(-.11, -.045), (.1, -.062), (.1, .062), (-.11, .045)], .03), .07, mat('#ffc21a', .25, 0, .7), h, 0, .012)

# ---------- figuras do centro de cada disco ----------
def fig_balao(p):
    c = ['#e02a20', '#ffc21a', '#12a354', '#1266e3', '#ff6fae', '#ff7a14']; n = 6; an = [(.0, 2.1), (.62, 1.95), (1.08, 1.25), (.42, .25)]
    for k in range(n):
        a, b = 2*pi*(k-.1)/n, 2*pi*(k+.9)/n
        for j in range(3):
            q = [an[j], an[j+1]]; V = [(r*cos(t), r*sin(t), z) for r, z in q for t in (a, b)]; malha(V, [(0, 1, 3, 2)], mat(c[(k+j*2) % 6], .5, 0, .15), p, 10)
    torno([(.42, .24), (.42, .12), (.36, .12), (.36, .24)], mat('#ffffff', .4), p, 6); bola((0, 0, -.02), .16, mat('#ffb01a', .3, 0, 0, 1.2), p, (1, 1, 1.4))
def fig_maca(p):
    pr = []
    for i in range(49):
        t = pi*i/48; r = 1.02*(sin(t)**.85 if 0 < i < 48 else 0)*(1+.07*cos(t)*-1*-1); z = 1-.92*cos(t)-.22*math.exp(-((t-pi)/.42)**2)+.1*math.exp(-(t/.35)**2); pr.append((max(r, .001), z))
    torno(pr, mat('#e02a20', .2, 0, .9), p, 96, 80); tubo([(0, 0, 1.6), (.03, 0, 1.9), (.12, 0, 2.15)], .055, mat('#7a4a22', .5), p)
    q = frente(p, -.02, 2.0, .15); q.rotation_euler = (pi/2-.4, 0, .1)
    L = [(.72*i/12, .22*sin(pi*i/12)) for i in range(13)]; chapa(L+[(x, -y) for x, y in L[-2:0:-1]], .05, mat('#12a354', .35, 0, .4), q, 0, .02)
def fig_chapeu(p):  # chapeu de soldado de papel dobrado
    br = mat('#ffffff', .55, 0, .05); az = mat('#5b9bff', .5, 0, .1); g = frente(p, .3, 0)
    chapa(arred([(-1.05, .3), (1.05, .3), (0, 2.1)], .06), .12, br, g, .3, .03)
    chapa(arred([(-1.42, .98), (-1.05, .08), (1.05, .08), (1.42, .98), (0, .72)], .07), .3, az, g, .42, .05)
    tubo([(0, -.13, .98), (0, -.13, 2.0)], .012, mat('#cfd6e2', .5), p)
    e = frente(p, -.42, .42); chapa([(x*.27, y*.27) for x, y in S_('amarelo')], .06, mat('#e02a20', .3, 0, .6), e, 0, .015)
def fig_sol(p):
    am = mat('#ffc21a', .28, 0, .6, .15); g = frente(p, .15, 1.1); [chapa(arred([(-.26, .6), (.26, .6), (0, 1.26)][::-1], .06), .2, mat('#ff8a1f', .3, 0, .6, .1), vazio((0, 0, 0), (0, 0, i*pi/6), g), 0, .03) for i in range(12)]
    bola((0, 0, 1.1), .8, am, p, (1, .45, 1)); t = mat('#14161b', .3, 0, .5)
    for s in (-1, 1): bola((s*.28, -.34, 1.24), .1, t, p, (1, .5, 1.3)); bola((s*.47, -.29, .98), .12, mat('#ff7a14', .5), p, (1, .3, .7))
    tubo([(.3*cos(a), -.37, 1.02+.24*sin(a)) for a in [pi*(1.05+.9*i/20) for i in range(21)]], .04, t, p)
def fig_gato(p):
    o = mat('#8d949e', .45, 0, .2); t = mat('#14161b', .3, 0, .5); r = mat('#ff9fc6', .5); br = mat('#ffffff', .4)
    bola((0, 0, 1), 1, o, p, (1.12, .8, .9))
    for s in (-1, 1):
        g = frente(p, .1, 1.45, s*.66); q = [(-.42, 0), (.42, 0), (s*.14, .85)]; chapa(arred(q, .12), .3, o, g, 0, .07); chapa(arred([(x*.55, y*.6+.1) for x, y in q], .06), .06, r, g, .29, .02)
        bola((s*.42, -.66, 1.15), .2, br, p, (1, .5, 1.15)); bola((s*.40, -.755, 1.13), .11, t, p, (.8, .4, 1.3)); bola((s*.17, -.78, .74), .23, br, p, (1, .55, .75))
        for k in (-1, 0, 1): tubo([(s*.4, -.8, .76+k*.03), (s*1.15, -.78, .8+k*.16)], .016, t, p)
    bola((0, -.93, .9), .09, r, p, (1.3, .7, .9))

def fig_sino(p):
    o = mat('#ffc21a', .2, .15, .8, .08); torno([(1.12, .3), (1.16, .36), (1.1, .46), (.9, .72), (.76, 1.1), (.7, 1.45), (.55, 1.72), (.3, 1.86), (.001, 1.9)], o, p, 96, 60)
    torno([(1.13, .4), (1.19, .44), (1.13, .5)], mat('#e8960c', .25, .1, .6), p, 96); bola((0, 0, .24), .24, mat('#c9780a', .3), p)
    r = mat('#e02a20', .3, 0, .6)
    for k in (-1, 1): bola((k*.42, -.35, 1.98), .36, r, p, (1.15, .5, .75)).rotation_euler = (0, -k*.35, 0)
    bola((0, -.5, 1.93), .19, r, p)
def fig_borboleta(p):
    g = frente(p, .1, 1.1)
    for k in (-1, 1):
        for cx, cy, rx, ry, a, c, d in ((.72, .42, .72, .58, .5, '#ff7a14', '#ffc21a'), (.56, -.52, .5, .46, -.6, '#ff6fae', '#ffffff')):
            for e, z, h, co in ((1, 0, .14, c), (.5, .13, .06, d)):
                P = [(cx+e*(rx*cos(t)*cos(a)-ry*sin(t)*sin(a)), cy+e*(rx*cos(t)*sin(a)+ry*sin(t)*cos(a))) for t in [2*pi*i/64 for i in range(64)]]
                chapa([(k*x, y) for x, y in P][::k], h, mat(co, .3, 0, .5), g, z, .04)
    t = mat('#7443d8', .3, 0, .5); bola((0, -.18, .95), .2, t, p, (1, 1, 3.4)); bola((0, -.24, 1.72), .3, t, p); w = mat('#ffffff', .3); n = mat('#14161b', .3)
    for k in (-1, 1):
        tubo([(k*.1, -.24, 1.95), (k*.2, -.24, 2.15), (k*.38, -.24, 2.25)], .035, t, p); bola((k*.38, -.24, 2.25), .075, t, p)
        bola((k*.12, -.48, 1.77), .1, w, p, (1, .5, 1.1)); bola((k*.11, -.53, 1.76), .055, n, p, (1, .5, 1.2))
def fig_ovelha(p):
    w = mat('#ffffff', .7, 0, 0); f = mat('#ffd9b8', .45, 0, .2); n = mat('#14161b', .3, 0, .5)
    bola((0, .1, 1.15), .95, w, p, (1, .7, .9))
    for i in range(11): a = 2*pi*i/11; bola((.92*cos(a), .05, 1.15+.82*sin(a)), .34, w, p)
    bola((0, -.55, 1.0), .62, f, p, (.95, .6, 1.05))
    for x, z in ((-.35, 1.62), (0, 1.75), (.35, 1.62)): bola((x, -.6, z), .28, w, p)
    for k in (-1, 1):
        bola((k*.72, -.5, 1.22), .26, f, p, (1.3, .5, .65)).rotation_euler = (0, k*.35, 0); bola((k*.24, -.91, 1.1), .1, n, p, (1, .5, 1.3)); bola((k*.36, -.86, .85), .1, mat('#ff9fb8', .5), p, (1, .3, .7))
    bola((0, -.95, .88), .08, mat('#e0607e', .4), p, (1.4, .6, .9)); tubo([(.17*cos(a), -.9, .78+.12*sin(a)) for a in [pi*(1.05+.9*i/14) for i in range(15)]], .025, n, p)
def fig_anel(p):
    tubo([(.78*cos(a), 0, .85+.78*sin(a)) for a in [2*pi*i/96 for i in range(96)]], .15, mat('#ffc21a', .18, .35, .8, .06), p, True)
    torno([(.2, 1.6), (.34, 1.74), (.34, 1.8), (.2, 1.8)], mat('#e8a210', .2, .4, .6), p, 48); n = 8; az = [(.05, 1.62), (.62, 2.06), (.42, 2.32)]
    c = ['#4fb4f0', '#1266e3', '#8fd3ff', '#2f86f5']
    for j in range(2):
        for k in range(n):
            a, b = 2*pi*(k+.2)/n, 2*pi*(k+1.2)/n; malha([(r*cos(t), r*sin(t), z) for r, z in az[j:j+2] for t in (a, b)], [(0, 1, 3, 2)], mat(c[(k+j) % 4], .1, 0, .9, .1), p, 5)
    malha([(.42*cos(2*pi*(k+.2)/n), .42*sin(2*pi*(k+.2)/n), 2.32) for k in range(n)], [tuple(range(n))], mat('#d5efff', .1, 0, .9), p, 5)
def fig_trompete(p):
    o = mat('#ffc21a', .18, .3, .8, .06); q = vazio((0, 0, 1.1), (0, -.22, 0), p)
    tubo([(-1.25, 0, .2), (.75, 0, .2)], .085, o, q); c = vazio((.35, 0, .2), (0, pi/2, 0), q)
    torno([(.085, 0), (.1, .3), (.16, .55), (.3, .76), (.58, .95), (.62, .97), (.6, .93), (.3, .7), (.05, .4)], o, c, 96, 70)
    tubo([(.45, 0, .2)]+[(.45+.32*sin(a), 0, -.12+.32*cos(a)) for a in [pi*i/20 for i in range(21)]]+[(-.6+.32*-sin(a), 0, -.12-.32*cos(a)) for a in [pi*i/20 for i in range(21)]], .08, o, q)
    torno([(.06, 0), (.17, .16), (.17, .2), (.08, .2)], mat('#e9edf2', .2, .6), vazio((-1.22, 0, .2), (0, -pi/2, 0), q), 48)
    for i, k in enumerate(('#e02a20', '#1266e3', '#12a354')):
        v = vazio((-.38+i*.3, -.05, -.42), (0, 0, 0), q); torno([(.12, 0), (.12, .8), (.05, .84), (.05, 1.0)], o, v, 40); torno([(.11, 1.0), (.11, 1.07), (.001, 1.09)], mat(k, .3, 0, .5), v, 40)

# ---------- luz, camera e saida ----------
def luz(loc, tgt, size, pw, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = pw; l.color = col; o = add(bpy.data.objects.new('a', l)); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def camera(loc, tgt, w, h, lente=70, orto=0):
    c = bpy.data.cameras.new('c'); o = add(bpy.data.objects.new('c', c)); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lente
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    S.camera = o; S.render.resolution_x = w; S.render.resolution_y = h; return o
def chao():
    o = malha([(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 1, 2, 3)], mat('#ffffff', .8, 0, 0)); o.is_shadow_catcher = True
def render(nome, exp=0, amb=.62):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = amb
    S.render.engine = 'CYCLES'; C = S.cycles; C.samples = SPP; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.use_adaptive_sampling = True; C.adaptive_threshold = .02; C.max_bounces = 6; C.device = 'CPU'
    r = S.render; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = os.path.join(os.path.abspath(OUT), nome+'.png')
    S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = exp; bpy.context.view_layer.update()
    if MARCAS:
        d = {}; asp = r.resolution_x/r.resolution_y
        for k, L in MARCAS.items():
            d[k] = []
            for p, v, rr in L:
                a = w2c(S, S.camera, p.matrix_world @ v); b = w2c(S, S.camera, p.matrix_world @ (v+Vector((rr, 0, 0)))); d[k].append([round(a.x*100, 2), round(100-a.y*100, 2), round(abs(b.x-a.x)*100, 2)])
        json.dump(d, open(os.path.join(OUT, nome+'.json'), 'w')); MARCAS.clear()
    bpy.ops.render.render(write_still=True)
def estudio(k=1):  # luz de frente para personagens
    luz((-5, -7, 8), (0, 0, 1.5), 4, 430*k); luz((6, -5, 4), (0, 0, 1.5), 5, 130*k); luz((2, 5, 7), (0, 0, 2), 4, 210*k)

def T_botao(c, ac):
    botao(c, vazio(), ac); luz((-3, 2.5, 6), (0, 0, 0), 2.6, 190); luz((4, -4, 4), (0, 0, 0), 4, 70); chao(); camera((0, -5.4, 7.4), (.05, -.05, .2), 380, 340, 128); render(('b1_' if ac else 'b0_')+c, 0, .5)
def T_nota(c): botao(c, vazio(), False); luz((-3, 3, 6), (0, 0, 0), 2.6, 190); luz((4, -4, 5), (0, 0, 0), 4, 70); camera((0, 0, 9), (0, 0, 0), 220, 220, orto=2.06); render('n_'+c, 0, .5)
def T_perso(f, nome, z, alt, w=560, h=640):
    e = vazio(); f(e) if nome != 'juca' else f(e, False); estudio(); camera((0, -16, 2.9), (0, 0, z), w, h, 0+72, 0); S.camera.data.sensor_fit = 'VERTICAL'; S.camera.data.sensor_height = 24; S.camera.data.lens = 24*16/alt; render(nome, 0, .52)
def T_braco(): braco(vazio((0, 0, 0))); estudio(); camera((.6, -16, .25), (.6, 0, .25), 300, 400); c = S.camera.data; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24*16/2.2; render('braco', 0, .52)
def T_disco(): disco(vazio()); luz((-2.6, 2.6, 2.2), (0, 0, 0), 1.6, 90); luz((2.6, -2.6, 2.2), (0, 0, 0), 1.6, 70); camera((0, 0, 6), (0, 0, 0), 1100, 1100, orto=2.02); render('disco', 0, .5)
def T_agulha(): agulha(vazio()); luz((-3, 3, 6), (.5, .9, 0), 2.6, 260); camera((.6, 1.0, 6), (.6, 1.0, 0), 800, 280, orto=1.5); render('agulha')
def T_fig(f, nome): f(vazio((0, 0, 0), (0, 0, .25 if nome in ('maca', 'balao') else 0))); estudio(); camera((0, -16, 3.4), (0, 0, 1.06), 380, 380); S.camera.data.lens = 36*16/2.95; render('f_'+nome, 0, .52)
def T_capa():
    d = vazio((1.55, 2.0, 2.75), (math.radians(80), 0, math.radians(-6)), None, 2.75); disco(d)
    q = vazio((0, 0, .02), (0, 0, 0), d); torno([(.345, 0), (.345, .012), (.001, .012)], mat('#ffc21a', .35, 0, .4), q)
    ordem = ['vermelho', 'amarelo', 'verde', 'azul', 'rosa']
    for i in range(12):
        a = 2*pi*i/12+.12; botao(ordem[(0, 1, 2, 0, 0, 1, 2, 4, 3, 3, 1, 4)[i]], vazio((.8*cos(a), .8*sin(a), .02), (0, 0, 0), d, .135))
    e = vazio((-.55, -.2, 0), (0, 0, math.radians(8))); juca(e, True)
    for s in (-1, 1): braco(vazio((s*1.45, 0, 1.75), (0, -s*.25 if s > 0 else .1, 0), e), s)
    zabumba(vazio((2.45, -1.0, 0), (0, 0, math.radians(-8)), None, .62), True); pandeiro(vazio((-3.1, -.5, 0), (0, 0, math.radians(14)), None, .68), True); sanfona(vazio((4.3, -.1, 0), (0, 0, math.radians(-14)), None, .66), True); violao(vazio((-4.55, .5, 0), (0, 0, math.radians(16)), None, .74), True)
    for i, c in enumerate(ordem): botao(c, vazio((-3.0+i*1.5, -3.25+.12*abs(i-2), 0), (0, 0, 0), None, .66), i == 2)
    luz((-6, -8, 10), (0, 0, 1), 4, 760); luz((8, -6, 5), (0, 0, 1), 5, 230); luz((2, 6, 9), (0, 0, 2), 4, 330); chao(); camera((.35, -17, 6.6), (.0, 0, 2.25), 1600, 1110, 58); render('capa', 0, .5)

T = {}
for c in CORES: T['b0_'+c] = lambda c=c: T_botao(c, False); T['b1_'+c] = lambda c=c: T_botao(c, True); T['n_'+c] = lambda c=c: T_nota(c)
T['juca'] = lambda: T_perso(juca, 'juca', 2.05, 4.5, 540, 640)
T['pandeiro'] = lambda: T_perso(pandeiro, 'pandeiro', 1.42, 3.1, 460, 460); T['zabumba'] = lambda: T_perso(zabumba, 'zabumba', 1.5, 3.35, 480, 520)
T['violao'] = lambda: T_perso(violao, 'violao', 2.1, 4.6, 400, 640); T['sanfona'] = lambda: T_perso(sanfona, 'sanfona', 1.32, 3.0, 560, 460)
T['braco'] = T_braco; T['disco'] = T_disco; T['agulha'] = T_agulha; T['capa'] = T_capa
for n, f in dict(balao=fig_balao, maca=fig_maca, chapeu=fig_chapeu, sol=fig_sol, gato=fig_gato, sino=fig_sino, borboleta=fig_borboleta, ovelha=fig_ovelha, anel=fig_anel, trompete=fig_trompete).items(): T['f_'+n] = lambda n=n, f=f: T_fig(f, n)
for n in (T if WHICH == 'todas' else WHICH.split(',')): zera(); MARCAS.clear(); T[n](); print('ok', n, flush=True)
