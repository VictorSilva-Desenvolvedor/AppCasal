"""Ícone pequeno do aviso no Android: a silhueta do sapo-robô, branca sobre
transparente (o Android só usa o canal alfa e pinta com a cor do aviso).

Parte do robô parado em pixel art (public/robo/parado.png, primeiro quadro de
48x48, gerado por rosto.py). Na silhueta, a telinha e o vidro dos olhos viram
buracos, para o sapo continuar reconhecível no tamanho da barra de status; o
desenho de LED da telinha e o reflexo dos olhos ficam brancos.

Rodar da raiz do repositório:

    python calendario-web/frontend/scripts/robo/icone-aviso.py

Grava drawable-<densidade>/ic_stat_sapo.png nas cinco densidades do Android
(24 dp: 24, 36, 48, 72 e 96 px) e uma folha de conferência no rascunho
(opcional: segundo argumento = caminho da folha).
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.normpath(os.path.join(HERE, '..', '..'))
SOURCE = os.path.join(FRONTEND, 'public', 'robo', 'parado.png')
RES = os.path.join(FRONTEND, 'android', 'app', 'src', 'main', 'res')

N = 48
DENSITIES = {'mdpi': 24, 'hdpi': 36, 'xhdpi': 48, 'xxhdpi': 72, 'xxxhdpi': 96}

# Cores de rosto.py que viram buraco na silhueta: telinha, LED fraco e vidro.
HOLES = {(0x05, 0x05, 0x05), (0x0B, 0x8F, 0x3C), (0x26, 0xB8, 0xF2)}


def silhouette_mask():
    frame = Image.open(SOURCE).convert('RGBA').crop((0, 0, N, N))
    mask = Image.new('L', (N, N), 0)
    src = frame.load()
    out = mask.load()
    for y in range(N):
        for x in range(N):
            r, g, b, a = src[x, y]
            if a >= 128 and (r, g, b) not in HOLES:
                out[x, y] = 255
    return mask


def icon(mask, size):
    # Amplia sem borrar e reduz com média: bordas limpas em qualquer densidade.
    big = mask.resize((N * 8, N * 8), Image.NEAREST)
    alpha = big.resize((size, size), Image.BOX)
    white = Image.new('RGBA', (size, size), (255, 255, 255, 0))
    white.putalpha(alpha)
    return white


def sheet(icons, path):
    pad = 16
    width = sum(i.width for i in icons) + pad * (len(icons) + 1)
    height = max(i.height for i in icons) + pad * 2
    rows = []
    for bg in ((32, 33, 36, 255), (26, 115, 232, 255)):
        row = Image.new('RGBA', (width, height), bg)
        x = pad
        for i in icons:
            row.alpha_composite(i, (x, pad))
            x += i.width + pad
        rows.append(row)
    out = Image.new('RGBA', (width, height * 2))
    out.paste(rows[0], (0, 0))
    out.paste(rows[1], (0, height))
    out = out.resize((out.width * 3, out.height * 3), Image.NEAREST)
    out.save(path)


def main():
    mask = silhouette_mask()
    icons = []
    for density, size in DENSITIES.items():
        folder = os.path.join(RES, f'drawable-{density}')
        os.makedirs(folder, exist_ok=True)
        img = icon(mask, size)
        img.save(os.path.join(folder, 'ic_stat_sapo.png'))
        icons.append(img)
    if len(sys.argv) > 1:
        sheet(icons, sys.argv[1])
    print('ok', ', '.join(f'{d} {s}px' for d, s in DENSITIES.items()))


if __name__ == '__main__':
    main()
