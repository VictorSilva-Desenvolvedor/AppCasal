"""Ícones a partir do sapo-robô final (o desenho de src/components/sapo/sapoDesenho.js).

Gera, com os mesmos nomes de antes:
- Android, ícone pequeno do aviso: drawable-<densidade>/ic_stat_sapo.png
  (24 dp: 24, 36, 48, 72 e 96 px). Silhueta branca sobre transparente (o
  Android só usa o alfa); a telinha e o vidro dos olhos viram buracos e o LED
  da telinha e o reflexo dos olhos ficam brancos, para o sapo continuar
  reconhecível na barra de status.
- Android, ícone do app: mipmap-<densidade>/ic_launcher.png (quadrado de
  cantos redondos), ic_launcher_round.png (círculo) e
  ic_launcher_foreground.png (camada da frente do ícone adaptativo, 108 dp,
  sapo dentro da zona segura); o fundo do adaptativo é a cor sólida
  @color/ic_launcher_background (linha-anil do DESIGN.md).
- Navegador: public/favicon.svg, public/apple-touch-icon.png (180),
  public/icon-192.png, public/icon-512.png e public/icon-maskable-512.png
  (do manifest.webmanifest).
- Folha de conferência (opcional, primeiro argumento = caminho do PNG).

Desenha o SVG com o Chromium do Playwright (Python) e monta com Pillow.
Rodar da raiz do repositório:

    python calendario-web/frontend/scripts/robo/icones.py docs/tasks/chat-inicio/prototipo/rosto/desenhado/icones.png
"""
import io
import json
import os
import subprocess
import sys

from PIL import Image, ImageChops, ImageDraw
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.normpath(os.path.join(HERE, '..', '..'))
RES = os.path.join(FRONTEND, 'android', 'app', 'src', 'main', 'res')
PUBLIC = os.path.join(FRONTEND, 'public')

FUNDO = (0x2F, 0x3A, 0x8F, 255)  # linha-anil
DENS = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']
MULT = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
BIG = 1024

BRANCO = '#FFFFFF'
SILHUETA = {k: BRANCO for k in (
    'corpo', 'corpoClaro', 'brilho', 'led', 'coxa', 'espiral', 'parafuso',
    'mao', 'maoFaixa', 'contorno', 'metal', 'metalClaro')}
SILHUETA.update({'tela': '#000000', 'vidro': '#0000FF', 'vidroFundo': '#0000FF', 'vidroClaro': '#0000FF'})


def svgs():
    """Pede ao Node as variantes do desenho (mesmo módulo que o app usa)."""
    variantes = {
        'cor': {'sombra': False, 'traco': 5, 'ledW': 6},
        'silhueta': {'sombra': False, 'cores': SILHUETA},
        'favicon': {'sombra': False, 'traco': 7, 'ledW': 8},
    }
    script = (
        "import { sapoSvg } from './src/components/sapo/sapoDesenho.js';"
        f"const v = {json.dumps(variantes)};"
        "const out = {}; for (const [k, o] of Object.entries(v)) out[k] = sapoSvg({ ...o, id: k });"
        "process.stdout.write(JSON.stringify(out));"
    )
    res = subprocess.run(['node', '--input-type=module', '-e', script], cwd=FRONTEND,
                         capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(res.stdout)


def render(page, svg, width):
    page.set_content(
        '<html><body style="margin:0;background:transparent">'
        f'<div id="s" style="width:{width}px;line-height:0">{svg.replace("<svg ", "<svg width=\"100%\" ", 1)}</div>'
        '</body></html>')
    png = page.locator('#s').screenshot(omit_background=True)
    img = Image.open(io.BytesIO(png)).convert('RGBA')
    return img.crop(img.getbbox())


def silhouette(colored):
    """Branco com alfa: o que for branco fica; telinha e vidro (preto e azul) viram buraco."""
    r, g, b, a = colored.split()
    # "brancura" = menor canal: branco 255; preto e azul puros 0.
    whiteness = ImageChops.darker(ImageChops.darker(r, g), b)
    img = Image.new('RGBA', colored.size, (255, 255, 255, 0))
    img.putalpha(ImageChops.multiply(a, whiteness))
    return img


def fit(sapo, size, frac, dy=0.0):
    """Sapo centrado numa tela quadrada transparente, com largura = frac x size."""
    w = round(size * frac)
    h = round(sapo.height * w / sapo.width)
    small = sapo.resize((w, h), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(small, ((size - w) // 2, (size - h) // 2 + round(size * dy)))
    return canvas


def with_bg(fg, shape):
    size = fg.width
    s4 = size * 4
    mask = Image.new('L', (s4, s4), 0)
    d = ImageDraw.Draw(mask)
    if shape == 'circle':
        d.ellipse((0, 0, s4 - 1, s4 - 1), fill=255)
    elif shape == 'rounded':
        d.rounded_rectangle((0, 0, s4 - 1, s4 - 1), radius=round(s4 * 0.22), fill=255)
    else:
        d.rectangle((0, 0, s4, s4), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    bg = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    bg.paste(Image.new('RGBA', (size, size), FUNDO), (0, 0), mask)
    bg.alpha_composite(fg)
    return bg


def favicon_svg(svg):
    # Quadrado: amplia a caixa na vertical para caber o sapo no meio.
    svg = svg.replace('viewBox="-6 0 272 230"', 'viewBox="-6 -21 272 272"', 1)
    svg = svg.replace(' aria-hidden="true" focusable="false"', '', 1)
    return '\n'.join(line.strip() for line in svg.splitlines() if line.strip()) + '\n'


def sheet(groups, path):
    pad, label_h = 16, 0
    rows = []
    for bg, items in groups:
        width = sum(i.width for i in items) + pad * (len(items) + 1)
        height = max(i.height for i in items) + pad * 2
        row = Image.new('RGBA', (width, height), bg)
        x = pad
        for i in items:
            row.alpha_composite(i, (x, pad + (height - pad * 2 - i.height) // 2))
            x += i.width + pad
        rows.append(row)
    W = max(r.width for r in rows)
    out = Image.new('RGBA', (W, sum(r.height for r in rows) + label_h), (255, 255, 255, 255))
    y = 0
    for r in rows:
        out.paste(r, (0, y))
        y += r.height
    out.save(path)


def main():
    v = svgs()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        cor = render(page, v['cor'], BIG)
        sil = silhouette(render(page, v['silhueta'], BIG))
        browser.close()

    # Aviso: silhueta, quase toda a largura (o ícone de status é pequeno).
    stat = []
    for dens in DENS:
        size = round(24 * MULT[dens])
        img = fit(sil, size * 8, 0.96).resize((size, size), Image.BOX)
        img.save(os.path.join(RES, f'drawable-{dens}', 'ic_stat_sapo.png'))
        stat.append(img)

    # Ícone do app no Android.
    launcher, rounds, fgs = [], [], []
    for dens in DENS:
        m = MULT[dens]
        size = round(48 * m)
        sq = with_bg(fit(cor, size, 0.78, 0.02), 'rounded')
        sq.save(os.path.join(RES, f'mipmap-{dens}', 'ic_launcher.png'))
        rd = with_bg(fit(cor, size, 0.72, 0.02), 'circle')
        rd.save(os.path.join(RES, f'mipmap-{dens}', 'ic_launcher_round.png'))
        fg = fit(cor, round(108 * m), 0.56, 0.01)
        fg.save(os.path.join(RES, f'mipmap-{dens}', 'ic_launcher_foreground.png'))
        launcher.append(sq)
        rounds.append(rd)
        fgs.append(fg)

    # Navegador.
    with open(os.path.join(PUBLIC, 'favicon.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(favicon_svg(v['favicon']))
    apple = with_bg(fit(cor, 180, 0.74, 0.02), 'square')
    apple.save(os.path.join(PUBLIC, 'apple-touch-icon.png'))
    i192 = with_bg(fit(cor, 192, 0.78, 0.02), 'rounded')
    i192.save(os.path.join(PUBLIC, 'icon-192.png'))
    i512 = with_bg(fit(cor, 512, 0.78, 0.02), 'rounded')
    i512.save(os.path.join(PUBLIC, 'icon-512.png'))
    mask512 = with_bg(fit(cor, 512, 0.58, 0.01), 'square')
    mask512.save(os.path.join(PUBLIC, 'icon-maskable-512.png'))

    if len(sys.argv) > 1:
        # Prévia do adaptativo: fundo sólido + frente, cortado em círculo (como no aparelho).
        adapt = [with_bg(f, 'circle') for f in fgs]
        fav = [fit(cor, s, 0.98) for s in (16, 32, 48)]
        stat_big = [i.resize((i.width * 2, i.height * 2), Image.NEAREST) for i in stat]
        sheet([
            ((238, 231, 241, 255), launcher + rounds),
            ((238, 231, 241, 255), adapt),
            ((255, 255, 255, 255), [apple, i192, mask512.resize((256, 256), Image.LANCZOS)] + fav),
            ((22, 20, 42, 255), fav + [i192]),
            ((32, 33, 36, 255), stat_big),
            ((26, 115, 232, 255), stat_big),
        ], sys.argv[1])
    print('ok')


if __name__ == '__main__':
    main()
