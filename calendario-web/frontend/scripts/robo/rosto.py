"""Rosto do robô do AppCasal, desenhado por código (sem IA de imagem).

Grade de 32x32, no máximo 8 cores, todas do DESIGN.md. Um desenho por
variação; o tema claro e o escuro trocam só a paleta (por papel), nunca o
desenho. Rodar da raiz do repositório:

    python calendario-web/frontend/scripts/robo/rosto.py [pasta-de-saida]

Saída (padrão: docs/tasks/chat-inicio/prototipo/rosto/):
    <variacao>-<tema>-1x.png   mestre 32x32, fundo transparente
    <variacao>-<tema>-8x.png   ampliado 8x (vizinho mais próximo)
    folha.png                  as 3 variações lado a lado, claro e escuro,
                               em 8x, em ponto-cruz e nos tamanhos de uso
                               (64 px na conversa, 32 px ao lado da fala)

Missão 7b de chat-inicio. As animações (Missão 7c) partem do rosto escolhido.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

N = 32

# Papéis -> cores do DESIGN.md. "." é transparente.
PALETTES = {
    'claro': {
        'O': '#2f3a8f',  # linha-anil: contorno
        'F': '#e4e6f1',  # linha-anil-clara: pele do rosto
        'S': '#b9abc6',  # fio-de-contorno: sombra
        'H': '#faf6fb',  # tela-de-bordar: brilho
        'E': '#1c1a2b',  # tinta-de-linha: olhos
        'C': '#d9433a',  # linha-coral: bochecha e boca
        'M': '#e0a21c',  # linha-mostarda: antena, aro, nó
    },
    'escuro': {
        'O': '#9aa6f5',  # noite-anil
        'F': '#211e37',  # noite-tela
        'S': '#16142a',  # noite-fundo
        'H': '#534b66',  # tinta-desbotada
        'E': '#f0eaf6',  # noite-tinta
        'C': '#d9433a',  # linha-coral
        'M': '#e0a21c',  # linha-mostarda
    },
}

BACKGROUNDS = {'claro': '#eee7f1', 'escuro': '#16142a'}  # linho-lilas, noite-fundo


class Grid:
    def __init__(self):
        self.g = [['.'] * N for _ in range(N)]

    def px(self, x, y, c):
        if 0 <= x < N and 0 <= y < N:
            self.g[y][x] = c

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < N and 0 <= y < N else '.'

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.px(x, y, c)

    def disc(self, cx, cy, r, c, only=None):
        # Centro em meio pixel quando cx/cy terminam em .5: círculo simétrico.
        for y in range(N):
            for x in range(N):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6:
                    if only is None or self.g[y][x] in only:
                        self.px(x, y, c)

    def round_rect(self, x0, y0, x1, y1, r, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx = max(x0 + r - x, 0, x - (x1 - r))
                dy = max(y0 + r - y, 0, y - (y1 - r))
                if dx * dx + dy * dy <= r * r + r * 0.6:
                    self.px(x, y, c)

    def outline(self, c, around=('F', 'S', 'H')):
        """Contorno de 1 px por fora das áreas `around` (só nos 4 vizinhos)."""
        marks = []
        for y in range(N):
            for x in range(N):
                if self.g[y][x] != '.':
                    continue
                if any(self.get(x + dx, y + dy) in around for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    marks.append((x, y))
        for x, y in marks:
            self.px(x, y, c)

    def shade_right_bottom(self, area='F', shade='S', depth=2):
        """Sombra no lado oposto à luz (luz de cima à esquerda)."""
        marks = []
        for y in range(N):
            for x in range(N):
                if self.g[y][x] != area:
                    continue
                for d in range(1, depth + 1):
                    if self.get(x + d, y) not in (area, shade) or self.get(x, y + d) not in (area, shade):
                        marks.append((x, y))
                        break
        for x, y in marks:
            self.px(x, y, shade)

    def mirror(self):
        for y in range(N):
            for x in range(N // 2):
                self.g[y][N - 1 - x] = self.g[y][x]


# ---------------------------------------------------------------------------
# Variação 1 — "Bastidor": rosto redondo dentro do aro de bordar, com o
# parafuso do bastidor em cima como antena.

def bastidor():
    g = Grid()
    g.disc(15.5, 17.5, 12.6, 'M')           # aro de madeira (mostarda)
    g.disc(15.5, 17.5, 10.6, 'F')           # a tela dentro do aro
    g.shade_right_bottom('F', 'S', 2)
    g.outline('O', around=('M',))
    # parafuso do bastidor: cabeça larga presa ao aro por um pescoço
    g.rect(12, 1, 19, 3, 'M')
    g.rect(14, 4, 17, 4, 'M')
    g.rect(11, 0, 20, 0, 'O')
    g.rect(11, 0, 11, 3, 'O')
    g.rect(20, 0, 20, 3, 'O')
    g.rect(11, 4, 13, 4, 'O')
    g.rect(18, 4, 20, 4, 'O')
    g.rect(15, 2, 16, 2, 'O')               # fenda do parafuso
    # brilho no alto à esquerda
    for x, y in ((9, 11), (10, 10), (11, 9)):
        g.px(x, y, 'H')
    # olhos: blocos 3x4 com brilho
    for ex in (10, 19):
        g.rect(ex, 14, ex + 2, 17, 'E')
        g.px(ex, 14, 'H')
    # bochechas
    g.rect(7, 19, 8, 20, 'C')
    g.rect(23, 19, 24, 20, 'C')
    # sorriso
    g.rect(12, 21, 19, 21, 'C')
    g.px(11, 20, 'C')
    g.px(20, 20, 'C')
    return g


# ---------------------------------------------------------------------------
# Variação 2 — "Retalho": cabeça quadrada de cantos macios (um retalho de
# pano), antena com nó de linha, pesponto tracejado na testa.

def retalho():
    g = Grid()
    g.round_rect(4, 8, 27, 29, 5, 'F')
    g.shade_right_bottom('F', 'S', 2)
    g.outline('O')
    # antena: linha anil subindo, nó de mostarda
    g.rect(15, 4, 16, 7, 'O')
    g.disc(15.5, 2.5, 2.1, 'M')
    g.px(14, 1, 'H')
    # orelhas (parafusos laterais)
    g.rect(1, 16, 2, 20, 'M')
    g.rect(29, 16, 30, 20, 'M')
    g.rect(3, 16, 3, 20, 'O')
    g.rect(28, 16, 28, 20, 'O')
    # pesponto na testa
    for x in range(8, 24, 3):
        g.rect(x, 11, x + 1, 11, 'S')
    # brilho
    g.rect(7, 13, 7, 15, 'H')
    # olhos ovais verticais
    for ex in (10, 19):
        g.rect(ex, 15, ex + 2, 19, 'E')
        g.px(ex, 15, 'F')
        g.px(ex + 2, 15, 'F')
        g.px(ex + 1, 16, 'H')
    # bochechas
    g.rect(7, 21, 8, 22, 'C')
    g.rect(23, 21, 24, 22, 'C')
    # boca: sorriso em "u"
    g.rect(13, 24, 18, 24, 'C')
    g.px(12, 23, 'C')
    g.px(19, 23, 'C')
    return g


# ---------------------------------------------------------------------------
# Variação 3 — "Novelo": cabeça de novelo de linha com os fios em faixas,
# agulha espetada como antena e um rosto pequeno e baixo.

def novelo():
    g = Grid()
    g.disc(15.5, 17.5, 12.6, 'F')
    # fios do novelo: arcos de um centro deslocado, cruzando a bola, fora da
    # área do rosto
    for y in range(N):
        for x in range(N):
            if g.get(x, y) != 'F' or (8 <= x <= 23 and 14 <= y <= 23):
                continue
            dist = ((x - 2) ** 2 + (y - 34) ** 2) ** 0.5
            if int(dist) % 4 == 0:
                g.px(x, y, 'S')
    g.shade_right_bottom('F', 'S', 2)
    g.outline('O')
    # agulha (mostarda) espetada no alto à direita, com o fio coral saindo
    for i in range(6):
        g.px(23 + i, 7 - i, 'M')
    g.px(28, 1, 'O')                        # buraco da agulha
    g.px(29, 0, 'M')
    for x, y in ((27, 3), (26, 4)):
        g.px(x, y, 'C')
    # brilho
    for x, y in ((8, 12), (9, 11), (10, 10)):
        g.px(x, y, 'H')
    # olhos: pontos 2x3 mais juntos e baixos (rosto pequeno, ar fofo)
    for ex in (11, 19):
        g.rect(ex, 16, ex + 1, 19, 'E')
        g.px(ex, 16, 'H')
    # bochechas
    g.rect(8, 20, 9, 21, 'C')
    g.rect(22, 20, 23, 21, 'C')
    # boca pequena
    g.rect(14, 22, 17, 22, 'C')
    g.px(13, 21, 'C')
    g.px(18, 21, 'C')
    return g


VARIATIONS = [('bastidor', 'Bastidor', bastidor), ('retalho', 'Retalho', retalho), ('novelo', 'Novelo', novelo)]


def hex_rgba(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def render(grid, palette):
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    for y in range(N):
        for x in range(N):
            c = grid.g[y][x]
            if c != '.':
                img.putpixel((x, y), hex_rgba(palette[c]))
    return img


def stitched(grid, palette, bg, cell=10):
    """Cada quadradinho como um ponto-cruz sobre a tela de aida."""
    w = N * cell
    img = Image.new('RGBA', (w, w), hex_rgba(bg))
    d = ImageDraw.Draw(img)
    hole = tuple(max(0, v - 18) for v in hex_rgba(bg)[:3]) + (255,)
    for y in range(N + 1):
        for x in range(N + 1):
            d.point((x * cell, y * cell), fill=hole)
    for y in range(N):
        for x in range(N):
            c = grid.g[y][x]
            if c == '.':
                continue
            col = hex_rgba(palette[c])
            x0, y0, x1, y1 = x * cell + 1, y * cell + 1, (x + 1) * cell - 2, (y + 1) * cell - 2
            d.line((x0, y0, x1, y1), fill=col, width=3)
            d.line((x0, y1, x1, y0), fill=col, width=3)
    return img


def font(size, bold=False):
    path = 'C:/Windows/Fonts/segoeuib.ttf' if bold else 'C:/Windows/Fonts/segoeui.ttf'
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def sheet(grids, out):
    col_w = 300
    pad = 22
    rows_h = [36, 276, 276, 330, 100]
    W = pad + len(grids) * (col_w + pad)
    H = 70 + sum(rows_h) + pad
    img = Image.new('RGBA', (W, H), hex_rgba('#faf6fb'))
    d = ImageDraw.Draw(img)
    d.text((pad, 18), 'Rosto do robô — 3 variações (32x32, cores do DESIGN.md, desenhado por código)', fill='#1c1a2b', font=font(20, True))
    for i, (slug, name, g) in enumerate(grids):
        x = pad + i * (col_w + pad)
        y = 70
        d.text((x, y), f'{i + 1}. {name}', fill='#1c1a2b', font=font(22, True))
        y += rows_h[0]
        for theme in ('claro', 'escuro'):
            bg = BACKGROUNDS[theme]
            d.rectangle((x, y, x + col_w - 1, y + 268), fill=bg)
            big = render(g, PALETTES[theme]).resize((N * 8, N * 8), Image.NEAREST)
            img.alpha_composite(big, (x + (col_w - N * 8) // 2, y + 6))
            d.text((x + 6, y + 248), f'{theme}, 8x', fill='#534b66' if theme == 'claro' else '#f0eaf6', font=font(13))
            y += 276
        st = stitched(g, PALETTES['claro'], '#faf6fb', cell=9)
        d.rectangle((x, y, x + col_w - 1, y + 322), outline='#ddd2e4')
        img.alpha_composite(st, (x + (col_w - st.width) // 2, y + 6))
        d.text((x + 6, y + 302), 'em ponto-cruz', fill='#534b66', font=font(13))
        y += 330
        half = col_w // 2
        for j, theme in enumerate(('claro', 'escuro')):
            bx = x + j * half
            d.rectangle((bx, y, bx + half - 1, y + 92), fill=BACKGROUNDS[theme])
            base = render(g, PALETTES[theme])
            img.alpha_composite(base.resize((64, 64), Image.NEAREST), (bx + 12, y + 14))
            img.alpha_composite(base, (bx + 92, y + 30))
        y += 100
    img.save(out, optimize=True)


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'docs', 'tasks', 'chat-inicio', 'prototipo', 'rosto')
    os.makedirs(out_dir, exist_ok=True)
    grids = []
    for slug, name, fn in VARIATIONS:
        g = fn()
        used = {c for row in g.g for c in row if c != '.'}
        assert len(used) <= 8, f'{slug}: {len(used)} cores'
        grids.append((slug, name, g))
        for theme, pal in PALETTES.items():
            base = render(g, pal)
            base.save(os.path.join(out_dir, f'{slug}-{theme}-1x.png'), optimize=True)
            base.resize((N * 8, N * 8), Image.NEAREST).save(os.path.join(out_dir, f'{slug}-{theme}-8x.png'), optimize=True)
        print(f'{slug}: {len(used)} cores ({"".join(sorted(used))})')
    sheet(grids, os.path.join(out_dir, 'folha.png'))
    print('folha:', os.path.join(out_dir, 'folha.png'))


if __name__ == '__main__':
    main()
