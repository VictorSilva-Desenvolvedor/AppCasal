"""O robô do AppCasal em pixel art, desenhado por código (sem IA de imagem).

É o personagem desenhado pelo dono (docs/tasks/chat-inicio/prototipo/rosto/
referencia-do-dono.jpg): um SAPO robô. Corpo redondo verde-limão; em cima, os
dois olhos de sapo de vidro azul; na frente, uma telinha preta (visor) onde
aparecem desenhos em LED verde (as "carinhas" da referência são o que a tela
mostra); braços laranja com espiral e parafuso; mãos e pés verdes de sapo.
As animações mudam sobretudo o desenho da telinha; o corpo pisca os olhos de
vidro, balança, mexe os braços e dá um pulinho no "feito".

Grade de 48x48 (32 não cabia olhos, braços e pés). Paleta tirada da
referência, não do DESIGN.md. Um desenho só para os dois temas: o personagem
tem cores próprias e contorno escuro, e lê bem no linho e no azul-noite (a
folha mostra os dois).

Rodar da raiz do repositório:

    python calendario-web/frontend/scripts/robo/rosto.py [pasta-de-saida]

Saída (padrão: docs/tasks/chat-inicio/prototipo/rosto/):
    robo-1x.png, robo-8x.png      o robô parado (mestre e ampliado)
    animacoes/<nome>.png          tira de quadros 1x (o app toca e amplia)
    animacoes/<nome>.gif          a mesma animação, 4x, para conferir
    animacoes/animacoes.json      quadros, duração e laço de cada uma
e copia para o app: calendario-web/frontend/public/robo/<nome>.png e
calendario-web/frontend/src/features/inicio/robo-animacoes.json.
    folha.png                     folha de conferência

Missões 7b e 7c de chat-inicio.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

N = 48

PALETTE = {
    'K': '#1d1f1a',  # contorno
    'B': '#cddc39',  # corpo verde-limão
    'L': '#e2ea7c',  # barriga, mais clara
    'G': '#8fd13a',  # verde vivo: mãos, pés e brilho de borda
    'S': '#050505',  # telinha
    'E': '#1fe06a',  # LED aceso
    'e': '#0b8f3c',  # LED fraco
    'W': '#26b8f2',  # vidro dos olhos
    'w': '#c9f7fb',  # reflexo do vidro
    'O': '#ff9410',  # braço laranja
    'o': '#e9781a',  # espiral do braço
    'Y': '#e8b925',  # junta dourada (tornozelo)
    'M': '#3b3d48',  # metal: parafuso e articulação
}

BACKGROUNDS = {'claro': '#eee7f1', 'escuro': '#16142a'}  # linho e azul-noite do app


class Grid:
    def __init__(self):
        self.g = [['.'] * N for _ in range(N)]

    def px(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < N and 0 <= y < N:
            self.g[y][x] = c

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < N and 0 <= y < N else '.'

    def rect(self, x0, y0, x1, y1, c):
        for y in range(int(y0), int(y1) + 1):
            for x in range(int(x0), int(x1) + 1):
                self.px(x, y, c)

    def ellipse(self, cx, cy, rx, ry, c, only=None):
        for y in range(N):
            for x in range(N):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    if only is None or self.g[y][x] in only:
                        self.g[y][x] = c

    def polygon(self, pts, c, only=None):
        for y in range(N):
            for x in range(N):
                if _inside(x + 0.5, y + 0.5, pts) and (only is None or self.g[y][x] in only):
                    self.g[y][x] = c

    def outline(self, c='K'):
        marks = []
        for y in range(N):
            for x in range(N):
                if self.g[y][x] != '.':
                    continue
                if any(self.get(x + dx, y + dy) not in ('.', 'K') for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    marks.append((x, y))
        for x, y in marks:
            self.g[y][x] = c

    def shift_up(self, n):
        if n <= 0:
            return
        self.g = self.g[n:] + [['.'] * N for _ in range(n)]


def _inside(x, y, pts):
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


# ---------------------------------------------------------------------------
# Corpo. `dy` desce o corpo (balanço); `arm_l`/`arm_r` sobem o braço
# (0 = parado, 1 = meio, 2 = acenando); `tilt` inclina o topo; `blink` fecha
# os olhos de vidro (0 aberto, 1 meio, 2 fechado); `shine` move o reflexo.

SCREEN = {'cx': 24, 'cy': 24, 'rx': 11.5, 'ry': 6.6}


def draw_arm(g, side, lift, dy):
    s = -1 if side == 'l' else 1
    sx = 24 + s * 17  # ombro
    g.ellipse(sx, 27 + dy, 4.2, 4.6, 'O')
    # espiral
    for x, y in ((0, -1), (-s, -1), (-s, 0), (-s, 1), (0, 1), (s, 1), (s, 0)):
        g.px(sx + x, 27 + dy + y, 'o')
    if lift == 0:
        g.rect(sx + s * 1 - 2, 31 + dy, sx + s * 1 + 1, 35 + dy, 'O')
        g.px(sx + s * 1, 33 + dy, 'o')
        g.rect(sx + s * 1 - 1, 35 + dy, sx + s * 1, 35 + dy, 'M')
        hx = sx + s * 2
        # mão de sapo: palma e três dedos com ponta redonda
        g.ellipse(hx, 38.5 + dy, 2.8, 2.2, 'G')
        for fx in (-2, 0, 2):
            g.px(hx + fx, 41 + dy, 'G')
    elif lift == 1:
        g.rect(sx + s * 2 - 1, 22 + dy, sx + s * 2 + 2, 25 + dy, 'O')
        g.rect(sx + s * 3 - 1, 18 + dy, sx + s * 3 + 1, 21 + dy, 'G')
        g.px(sx + s * 3, 17 + dy, 'G')
    else:
        g.rect(sx + s * 1 - 1, 19 + dy, sx + s * 1 + 2, 23 + dy, 'O')
        g.rect(sx + s * 1 - 1, 14 + dy, sx + s * 1 + 1, 18 + dy, 'G')
        g.px(sx + s * 1 - 1, 13 + dy, 'G')
        g.px(sx + s * 1 + 1, 13 + dy, 'G')


def draw_body(g, dy=0, arm_l=0, arm_r=0, tilt=0, blink=0, shine=0):
    # pés de sapo (atrás do corpo): tornozelo dourado e pé com dedos
    for fx in (18, 30):
        g.rect(fx - 1, 41, fx + 1, 42, 'Y')
        g.ellipse(fx, 44.5, 3.2, 1.9, 'G')
        g.px(fx - 1, 45, 'K')
        g.px(fx + 1, 45, 'K')
    # olhos de sapo: dois montes redondos em cima do corpo, com o vidro azul
    for s in (-1, 1):
        ex = 24 + s * 9.5 + tilt
        g.ellipse(ex, 11 + dy, 7.2, 7.8, 'B')
        g.ellipse(ex + s * 0.8, 10 + dy, 4.6, 5.4, 'W')
        if blink:
            # pálpebra verde descendo sobre o vidro
            lid = 8 + dy if blink == 1 else 16 + dy
            for y in range(0, lid + 1):
                for x in range(N):
                    if g.get(x, y) in ('W', 'w') and abs(x - ex) < 7:
                        g.g[y][x] = 'B'
        else:
            for i in range(3):
                g.px(ex - s * 1.5 + shine * s, 7 + i + dy, 'w')
            g.px(ex - s * 0.5 + shine * s, 7 + dy, 'w')
    # corpo redondo e barriga clara
    g.ellipse(24 + tilt * 0.5, 27 + dy, 17.5, 14.5, 'B')
    g.ellipse(24, 33 + dy, 14, 8, 'L', only=('B',))
    # brilho de verde vivo na borda de cima
    for x in range(8, 40):
        for y in range(1, 22):
            if g.get(x, y + dy) == 'B' and g.get(x, y + dy - 1) == '.':
                g.px(x, y + dy + 1, 'G')
                break
    draw_arm(g, 'l', arm_l, dy)
    draw_arm(g, 'r', arm_r, dy)
    # parafuso no ombro direito, como na referência
    g.rect(40, 22 + dy, 41, 23 + dy, 'M')
    # a telinha
    g.ellipse(SCREEN['cx'] + tilt, SCREEN['cy'] + dy, SCREEN['rx'], SCREEN['ry'], 'S')
    g.outline('K')


# ---------------------------------------------------------------------------
# Desenhos da telinha, em LED (coordenadas a partir do centro da tela).

def led(g, x, y, dy, tilt, c='E'):
    g.px(24 + tilt + x, 24 + dy + y, c)


def dots_eyes(g, dy, tilt, look=0, shut=False, h=5, up=0):
    """Os dois ovais verdes da carinha (como na referência)."""
    for ex in (-6, 6):
        if shut:
            for i in range(3):
                led(g, ex + i - 1 + look, up, dy, tilt)
            continue
        top = -3 + up + (5 - h) // 2
        for yy in range(top, top + h):
            for xx in range(-1, 2):
                corner = xx != 0 and yy in (top, top + h - 1) and h >= 4
                if not corner:
                    led(g, ex + xx + look, yy, dy, tilt)


def mouth_smile(g, dy, tilt, wide=False):
    w = 4 if wide else 3
    for x in range(-w, w + 1):
        led(g, x, 4, dy, tilt)
    led(g, -w - 1, 3, dy, tilt)
    led(g, w + 1, 3, dy, tilt)


def mouth_tongue(g, dy, tilt):
    mouth_smile(g, dy, tilt)
    for x, y in ((-1, 5), (1, 5), (-1, 6), (0, 6), (1, 6)):
        led(g, x, y, dy, tilt)


def mouth_flat(g, dy, tilt):
    # como na referência: uma linha reta ligando as duas bolinhas
    for x in range(-4, 4):
        led(g, x, 0, dy, tilt)


def mouth_wave(g, dy, tilt, phase=0):
    for x in range(-4, 5):
        led(g, x, 3 + (1 if (x + phase) % 4 in (1, 2) else 0), dy, tilt)


def mouth_o(g, dy, tilt):
    for x, y in ((-1, 3), (0, 3), (1, 3), (-2, 4), (2, 4), (-1, 5), (0, 5), (1, 5)):
        led(g, x, y, dy, tilt)


def dots(g, dy, tilt, n):
    for i in range(3):
        led(g, -3 + i * 3, 4, dy, tilt, 'E' if i < n else 'e')


def question(g, dy, tilt):
    for x, y in ((-1, -4), (0, -5), (1, -5), (2, -4), (2, -3), (1, -2), (0, -1), (0, 0), (0, 2)):
        led(g, x, y, dy, tilt)


def stitch_x(g, dy, tilt, legs=2):
    # o ponto-cruz do "feito" (DESIGN.md), em LED
    for i in range(-3, 4):
        led(g, i, i, dy, tilt)
        if legs == 2:
            led(g, i, -i, dy, tilt)


def frame(dy=0, arm_l=0, arm_r=0, tilt=0, blink=0, shine=0, hop=0, face=None):
    g = Grid()
    draw_body(g, dy, arm_l, arm_r, tilt, blink, shine)
    if face:
        face(g, dy, tilt)
    g.shift_up(hop)
    return g


def carinha(**kw):
    def f(g, dy, tilt):
        dots_eyes(g, dy, tilt, **kw)
        mouth_smile(g, dy, tilt)
    return f


# ---------------------------------------------------------------------------
# As 8 animações da Entrega 1 (visual.md, "O robô"): (quadros, ms por quadro,
# laço). De 4 a 8 quadros, 8 a 12 quadros por segundo nas rápidas (as lentas
# podem ir a 5 por segundo); as de uma vez só não passam de 1,5 s.

def animations():
    a = {}
    a['parado'] = (
        [frame(face=carinha()), frame(face=carinha(), shine=1), frame(dy=1, face=carinha()), frame(dy=1, face=carinha()),
         frame(face=carinha()), frame(blink=1, face=carinha()), frame(blink=2, face=carinha(shut=True)), frame(face=carinha())],
        125, True,
    )

    def read(look):
        def f(g, dy, tilt):
            dots_eyes(g, dy, tilt, look=look, h=4, up=1)
            dots(g, dy, tilt, 0)
        return f
    a['lendo'] = ([frame(face=read(l)) for l in (-1, 0, 1, 1, 0, -1)], 110, False)

    def think(n):
        def f(g, dy, tilt):
            dots_eyes(g, dy, tilt, up=-1, h=4)
            dots(g, dy, tilt, n)
        return f
    a['pensando'] = ([frame(face=think(n), shine=s) for n, s in ((1, 0), (2, 1), (3, 1), (0, 0))], 125, True)

    def done(stage):
        def f(g, dy, tilt):
            if stage == 0:
                dots_eyes(g, dy, tilt)
                mouth_smile(g, dy, tilt, wide=True)
            elif stage == 1:
                stitch_x(g, dy, tilt, legs=1)
            elif stage == 2:
                stitch_x(g, dy, tilt, legs=2)
            else:
                dots_eyes(g, dy, tilt, shut=True)
                mouth_tongue(g, dy, tilt)
        return f
    # "feito": pulinho de sapo enquanto o ponto-cruz é bordado na telinha
    a['feito'] = (
        [frame(dy=1, face=done(0)), frame(hop=2, arm_r=1, face=done(1)), frame(hop=3, arm_r=2, face=done(2)),
         frame(hop=1, arm_r=2, face=done(2)), frame(dy=1, arm_r=1, face=done(3)), frame(face=done(3))],
        110, False,
    )

    def ask(show):
        def f(g, dy, tilt):
            if show:
                question(g, dy, tilt)
            else:
                dots_eyes(g, dy, tilt)
                mouth_o(g, dy, tilt)
        return f
    a['perguntando'] = (
        [frame(face=ask(False)), frame(face=ask(False), tilt=1, arm_l=1), frame(face=ask(True), tilt=1, arm_l=1),
         frame(face=ask(True), tilt=1, arm_l=1, shine=1), frame(face=ask(False), tilt=1, arm_l=1), frame(face=ask(False))],
        180, True,
    )

    def flat(g, dy, tilt):
        dots_eyes(g, dy, tilt)
        mouth_flat(g, dy, tilt)
    a['nao-entendi'] = (
        [frame(face=flat), frame(face=flat, tilt=-1), frame(face=flat, tilt=1), frame(face=flat, tilt=-1, blink=1), frame(face=flat)],
        120, False,
    )

    def err(phase):
        def f(g, dy, tilt):
            dots_eyes(g, dy, tilt, h=3, up=1)
            mouth_wave(g, dy, tilt, phase)
        return f
    a['erro'] = ([frame(face=err(p), tilt=t) for p, t in ((0, 0), (1, -1), (2, 1), (3, -1), (0, 0), (1, 0))], 110, False)

    def undo(stage):
        def f(g, dy, tilt):
            if stage == 0:
                stitch_x(g, dy, tilt, 2)
            elif stage == 1:
                stitch_x(g, dy, tilt, 1)
            elif stage == 2:
                led(g, 0, 0, dy, tilt)
            else:
                dots_eyes(g, dy, tilt)
                mouth_tongue(g, dy, tilt)
        return f
    # "desfez": o ponto-cruz desmancha perna por perna
    a['desfez'] = (
        [frame(face=undo(0)), frame(face=undo(1)), frame(arm_l=1, face=undo(2)), frame(face=undo(3), blink=1), frame(face=undo(3))],
        120, False,
    )
    return a


LABELS = {
    'parado': 'Parado (pisca)',
    'lendo': 'Lendo',
    'pensando': 'Pensando (laço)',
    'feito': 'Feito (pulinho)',
    'perguntando': 'Perguntando (laço lento)',
    'nao-entendi': 'Não entendi',
    'erro': 'Erro',
    'desfez': 'Desfez',
}


def hex_rgba(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def render(grid):
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    for y in range(N):
        for x in range(N):
            c = grid.g[y][x]
            if c != '.':
                img.putpixel((x, y), hex_rgba(PALETTE[c]))
    return img


def font(size, bold=False):
    path = 'C:/Windows/Fonts/segoeuib.ttf' if bold else 'C:/Windows/Fonts/segoeui.ttf'
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def save_gif(frames, ms, loop, path, scale=4, bg='#faf6fb'):
    imgs = []
    for f in frames:
        base = Image.new('RGBA', (N * scale, N * scale), hex_rgba(bg))
        base.alpha_composite(render(f).resize((N * scale, N * scale), Image.NEAREST))
        imgs.append(base.convert('P', palette=Image.ADAPTIVE, colors=32))
    kw = {'loop': 0} if loop else {}
    imgs[0].save(path, save_all=True, append_images=imgs[1:], duration=ms, disposal=2, optimize=True, **kw)


def sheet(anims, out):
    pad = 24
    big = N * 8
    fs = N * 3
    max_frames = max(len(f) for f, _, _ in anims.values())
    W = max(pad * 3 + big * 2, pad * 2 + 220 + max_frames * (fs + 8))
    H = 90 + big + 40 + len(anims) * (fs + 36) + pad
    img = Image.new('RGBA', (W, H), hex_rgba('#faf6fb'))
    d = ImageDraw.Draw(img)
    d.text((pad, 20), 'O sapo-robô do AppCasal — pixel art por código (48x48), a partir do desenho do dono', fill='#1c1a2b', font=font(22, True))
    d.text((pad, 52), 'Parado em 8x no claro e no escuro (com 2x e 1x no canto); abaixo, as 8 animações da Entrega 1, quadro a quadro, em 3x.', fill='#534b66', font=font(15))
    idle = render(anims['parado'][0][0])
    for i, theme in enumerate(('claro', 'escuro')):
        x = pad + i * (big + pad)
        d.rectangle((x, 90, x + big - 1, 90 + big - 1), fill=BACKGROUNDS[theme])
        img.alpha_composite(idle.resize((big, big), Image.NEAREST), (x, 90))
        img.alpha_composite(idle.resize((96, 96), Image.NEAREST), (x + big - 104, 98))
        img.alpha_composite(idle, (x + big - 56, 202))
    y = 90 + big + 40
    for name, (frames, ms, loop) in anims.items():
        d.text((pad, y + fs // 2 - 24), LABELS[name], fill='#1c1a2b', font=font(16, True))
        d.text((pad, y + fs // 2 + 2), f'{len(frames)} quadros, {ms} ms, {"laço" if loop else "uma vez"}', fill='#534b66', font=font(13))
        for i, f in enumerate(frames):
            x = pad + 220 + i * (fs + 8)
            d.rectangle((x, y, x + fs - 1, y + fs - 1), fill=BACKGROUNDS['claro'])
            img.alpha_composite(render(f).resize((fs, fs), Image.NEAREST), (x, y))
        y += fs + 36
    img.save(out, optimize=True)


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'docs', 'tasks', 'chat-inicio', 'prototipo', 'rosto')
    anim_dir = os.path.join(out_dir, 'animacoes')
    os.makedirs(anim_dir, exist_ok=True)
    anims = animations()

    idle = render(anims['parado'][0][0])
    idle.save(os.path.join(out_dir, 'robo-1x.png'), optimize=True)
    idle.resize((N * 8, N * 8), Image.NEAREST).save(os.path.join(out_dir, 'robo-8x.png'), optimize=True)

    manifest = {'size': N, 'animations': {}}
    total = 0
    colors = set()
    for name, (frames, ms, loop) in anims.items():
        assert 4 <= len(frames) <= 8, name
        assert loop or len(frames) * ms <= 1500, name
        strip = Image.new('RGBA', (N * len(frames), N), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            strip.alpha_composite(render(f), (i * N, 0))
            colors |= {c for row in f.g for c in row if c != '.'}
        path = os.path.join(anim_dir, f'{name}.png')
        strip.save(path, optimize=True)
        total += os.path.getsize(path)
        save_gif(frames, ms, loop, os.path.join(anim_dir, f'{name}.gif'))
        manifest['animations'][name] = {'frames': len(frames), 'frameMs': ms, 'loop': loop, 'label': LABELS[name]}
    with open(os.path.join(anim_dir, 'animacoes.json'), 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)
    sheet(anims, os.path.join(out_dir, 'folha.png'))

    # Cópia para o app: as tiras em public/robo/ e os dados ao lado da tela.
    front = os.path.join(root, 'calendario-web', 'frontend')
    app_dir = os.path.join(front, 'public', 'robo')
    os.makedirs(app_dir, exist_ok=True)
    for name in anims:
        with open(os.path.join(anim_dir, f'{name}.png'), 'rb') as src, open(os.path.join(app_dir, f'{name}.png'), 'wb') as dst:
            dst.write(src.read())
    with open(os.path.join(front, 'src', 'features', 'inicio', 'robo-animacoes.json'), 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)
        fh.write('\n')
    print(f'{len(colors)} cores; tiras: {total // 1024} KB ({total} bytes)')
    assert total <= 150 * 1024, 'passou do peso combinado (150 KB)'


if __name__ == '__main__':
    main()
