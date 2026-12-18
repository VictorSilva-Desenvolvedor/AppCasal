"""Capturas do protótipo da tela inicial (chat-inicio, Missão 7).

Precisa do servidor de ferramentas/servidor.js (banco em memória, casal de
exemplo) e do frontend com VITE_API_URL apontando para ele:

    node docs/tasks/chat-inicio/prototipo/ferramentas/servidor.js 3101
    (em calendario-web/frontend) VITE_API_URL=http://localhost:3101 npx vite --port 5599
    python docs/tasks/chat-inicio/prototipo/ferramentas/capturas.py [api] [app] [so-estas]

As imagens vão para docs/tasks/chat-inicio/prototipo/capturas/, em PNG com
paleta reduzida (pequenas).
"""
import json
import os
import sys
import urllib.request

from PIL import Image
from playwright.sync_api import sync_playwright

API = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3101'
APP = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:5599'
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'capturas')

PHONE = {'width': 390, 'height': 844}
TABLET = {'width': 834, 'height': 1112}

# nome -> (conta, tema, viewport, parâmetros)
SHOTS = {}
for v in ('a', 'b', 'c'):
    SHOTS[f'{v}-claro'] = ('Victor', 'light', PHONE, f'v={v}')
    SHOTS[f'{v}-escuro'] = ('Victor', 'dark', PHONE, f'v={v}')
    SHOTS[f'{v}-cheio'] = ('Victor', 'light', PHONE, f'v={v}&estado=cheio' + ('&aberta=1' if v == 'a' else ''))
    SHOTS[f'{v}-vazio'] = ('Victor', 'light', PHONE, f'v={v}&estado=vazio')
    SHOTS[f'{v}-tablet'] = ('Victor', 'light', TABLET, f'v={v}')
SHOTS['a-aberta'] = ('Victor', 'light', PHONE, 'v=a&aberta=1')
SHOTS['a-enviando'] = ('Victor', 'light', PHONE, 'v=a&enviando=1')
SHOTS['b-conversa'] = ('Victor', 'light', PHONE, 'v=b&aberta=1')
SHOTS['c-conversa'] = ('Victor', 'light', PHONE, 'v=c&aba=conversa')
SHOTS['c-conversa-escuro'] = ('Victor', 'dark', PHONE, 'v=c&aba=conversa')
SHOTS['sem-par'] = ('Sozinho', 'light', PHONE, 'v=b&estado=sempar')
SHOTS['casa'] = ('Victor', 'light', PHONE, 'v=b&painel=casa')
SHOTS['compromisso'] = ('Victor', 'light', PHONE, 'v=b&painel=compromisso')
SHOTS['antes-claro'] = ('Victor', 'light', PHONE, None)
SHOTS['antes-escuro'] = ('Victor', 'dark', PHONE, None)


def call(path, token=None, body=None, method='GET'):
    req = urllib.request.Request(API + '/api' + path, method=method)
    req.add_header('Content-Type', 'application/json')
    if token:
        req.add_header('Authorization', f'Bearer {token}')
    data = json.dumps(body).encode() if body is not None else None
    with urllib.request.urlopen(req, data) as res:
        return json.loads(res.read() or b'null')


def small(path):
    img = Image.open(path).convert('RGB')
    img.quantize(colors=128, method=Image.Quantize.MEDIANCUT).save(path, optimize=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    sessions = {}
    for name in ('Victor', 'Sozinho'):
        sessions[name] = call('/auth/login', body={'name': name, 'password': 'prototipo'}, method='POST')
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for shot, (who, theme, viewport, query) in SHOTS.items():
            if ONLY and shot not in ONLY:
                continue
            s = sessions[who]
            call('/settings', s['token'], {'theme': theme}, 'PUT')
            ctx = browser.new_context(viewport=viewport, device_scale_factor=1, locale='pt-BR', timezone_id='America/Sao_Paulo')
            ctx.add_init_script(
                f"localStorage.setItem('calendario_token', {json.dumps(s['token'])});"
                f"localStorage.setItem('calendario_user', {json.dumps(json.dumps(s['user']))});"
            )
            page = ctx.new_page()
            url = f'{APP}/app/prototipo-inicio?{query}' if query else f'{APP}/app'
            page.goto(url)
            page.wait_for_load_state('networkidle')
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(700)
            out = os.path.join(OUT, f'{shot}.png')
            page.screenshot(path=out)
            small(out)
            print(shot, os.path.getsize(out) // 1024, 'KB')
            ctx.close()
        browser.close()


if __name__ == '__main__':
    main()
