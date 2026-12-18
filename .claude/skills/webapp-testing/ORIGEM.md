# Origem — webapp-testing

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| anthropics/skills | skills/webapp-testing (SKILL.md, scripts/with_server.py, examples/*.py, LICENSE.txt) | ca45fc4 | Apache-2.0 (LICENSE.txt da pasta) | base: motor Playwright |
| SawyerHood/dev-browser | skills/dev-browser/SKILL.md, README.md, docs/help.md, docs/design-decisions.md, docs/bb-integration.md, AGENTS.md | 520ba5c | MIT | fundida: motor dev-browser (programa externo) |

Licenças: `LICENSE-anthropics-skills.txt` (Apache-2.0; a tabela abaixo é a declaração de mudanças exigida) e
`LICENSE-SawyerHood-dev-browser.txt` (MIT). anthropics/skills não tem NOTICE nessa pasta.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: toolkit Playwright para testar apps locais (verificar frontend, depurar UI, screenshots, logs) | anthropics | SKILL.md frontmatter | fundido | + gatilhos do dev-browser; o que faz + quando + 14 gatilhos literais |
| 2 | Description dev-browser: navegar, formulários, screenshots, extrair dados, testar, logar, automatizar + frases-gatilho | dev-browser | SKILL.md frontmatter | fundido | todas as frases-gatilho mantidas |
| 3 | license: termos em LICENSE.txt | anthropics | SKILL.md frontmatter; LICENSE-*.txt | melhorado | declara as duas licenças |
| 4 | Testar apps locais escrevendo scripts Playwright em Python nativo | anthropics | SKILL.md §2; reference/playwright-python.md | mantido | virou um dos dois motores, com critério de escolha |
| 5 | Helper with_server.py gerencia ciclo de vida (vários servidores) | anthropics | SKILL.md §3 passo 1; scripts/with_server.py | melhorado | mata a árvore de processos (Windows taskkill /T, POSIX killpg); antes órfãos de npm→node ficavam vivos |
| 6 | Rodar scripts com --help primeiro; não ler o código antes; scripts como caixa-preta para poupar contexto | anthropics | SKILL.md §3 passo 1 e §4 | mantido | regra correta; corrigido o erro "abslutely" |
| 7 | Árvore de decisão: HTML estático → ler HTML → selectors; falhou → dinâmico | anthropics | SKILL.md §2 | mantido | + ramo de escolha de motor |
| 8 | Árvore: servidor não está rodando → with_server.py --help + script simplificado | anthropics | SKILL.md §2 e §3 | mantido | + proibido iniciar com & à mão (red flag) |
| 9 | Árvore: servidor rodando → reconhecimento-depois-ação (4 passos) | anthropics | SKILL.md §3 passos 2–4 | melhorado | cada passo com critério de pronto |
| 10 | Exemplo: servidor único (npm run dev, 5173) | anthropics | SKILL.md §3 passo 1 | mantido | literal |
| 11 | Exemplo: vários servidores (backend 3000 + frontend 5173) | anthropics | SKILL.md §3 passo 1 | mantido | literal |
| 12 | Script de automação só com lógica Playwright (servidor já gerido) | anthropics | reference/playwright-python.md § Script skeleton | melhorado | try/finally garante fechar o browser |
| 13 | Sempre chromium headless | anthropics | SKILL.md §4; reference/playwright-python.md | melhorado | + quando usar headed (slow_mo) |
| 14 | wait_for_load_state('networkidle') CRITICAL | anthropics | SKILL.md §4; reference/playwright-python.md § Waiting | melhorado | + caso de borda: polling/WebSocket nunca ficam idle |
| 15 | Reconhecimento: screenshot full_page, page.content(), locator('button').all() | anthropics | reference/playwright-python.md § Reconnaissance | melhorado | + aria_snapshot() (testado), caminho de saída portátil |
| 16 | Identificar selectors a partir da inspeção | anthropics | SKILL.md §3 passo 2; §4 | mantido | critério: nomear cada selector a partir do que foi visto |
| 17 | Executar ações com os selectors descobertos | anthropics | SKILL.md §3 passo 3 | melhorado | + passo 4 verificar com asserção |
| 18 | Armadilha: inspecionar DOM antes do networkidle (❌/✅) | anthropics | SKILL.md §4 | fundido | + equivalente waitForLoad do dev-browser |
| 19 | Boa prática: usar scripts empacotados como caixa-preta | anthropics | SKILL.md §4 | mantido | — regra já ideal |
| 20 | Boa prática: sync_playwright() para scripts síncronos | anthropics | reference/playwright-python.md § Script skeleton | melhorado | + quando usar async |
| 21 | Boa prática: sempre fechar o browser | anthropics | SKILL.md §3 passo 5; examples (finally) | melhorado | try/finally em todos os exemplos |
| 22 | Boa prática: selectors descritivos text=, role=, CSS, IDs | anthropics | reference/playwright-python.md § Selectors | melhorado | tabela de robustez + exemplo ruim × bom |
| 23 | Boa prática: esperas wait_for_selector / wait_for_timeout | anthropics | reference/playwright-python.md § Waiting | melhorado | tabela por situação; wait_for_timeout rebaixado a último recurso; + expect() |
| 24 | Reference files: lista dos 3 exemplos | anthropics | SKILL.md §6 | mantido | + sample_form.html |
| 25 | with_server.py: polling da porta via socket até timeout | anthropics | scripts/with_server.py wait_ready | melhorado | detecta servidor morto e falha na hora com o fim do log; time.monotonic |
| 26 | with_server.py: --server/--port repetíveis, --timeout 30 | anthropics | scripts/with_server.py | melhorado | + --host, --reuse, --log-dir |
| 27 | with_server.py: remove separador --, erro sem comando, erro contagem diferente | anthropics | scripts/with_server.py main | melhorado | erros em stderr; main(argv) testável |
| 28 | with_server.py: shell=True para cd && | anthropics | scripts/with_server.py start_server | melhorado | stdout em arquivo de log em vez de PIPE nunca lido (que podia travar o servidor ao encher) |
| 29 | with_server.py: subprocess.run do comando e repassar exit code | anthropics | scripts/with_server.py main | mantido | coberto por teste |
| 30 | with_server.py: finally terminate → wait 5 → kill | anthropics | scripts/with_server.py stop_server | melhorado | grupo de processos; porta conferida livre no teste |
| 31 | Exemplo element_discovery.py (botões, links top 5, inputs, screenshot) | anthropics | examples/element_discovery.py | melhorado | URL e pasta por argumento; aceita caminho .html; executado |
| 32 | Exemplo static_html_automation.py (file://, screenshot, click, fill, submit, screenshot) | anthropics | examples/static_html_automation.py | melhorado | as_uri() correto no Windows; asserção expect em vez de sleep; fixture sample_form.html; executado |
| 33 | Exemplo console_logging.py (page.on console, clique, salvar log) | anthropics | examples/console_logging.py | melhorado | + pageerror; exit 1 com erro; sem /mnt/user-data; executado via with_server |
| 34 | CLI que controla Chrome real com scripts Puppeteer curtos; daemon quente; páginas nomeadas persistem | dev-browser | SKILL.md §2 tabela; reference/dev-browser.md intro | generalizado | programa externo com instalação documentada; motor escolhido por critério |
| 35 | Instalação npm/bun -g; download no primeiro uso; dev-browser install se "No Chrome found" | dev-browser | reference/dev-browser.md § Install | mantido | literal |
| 36 | Rodar dev-browser --help (help <topic>) antes de trabalho não trivial | dev-browser | reference/dev-browser.md intro | melhorado | --help prevalece sobre este arquivo em divergência de versão |
| 37 | Quick start heredoc + -e com ref | dev-browser | reference/dev-browser.md § Workflow | mantido | literal |
| 38 | Gotchas: ponto e vírgula, ({a,b}), click não espera, páginas por browser, refs resetam, caminhos relativos ao cwd, não paralelizar mesma página | dev-browser | reference/dev-browser.md § Script runtime/Pages/Waiting/Forms; SKILL.md §4 | mantido | cada gotcha na seção do tema |
| 39 | README: release inclui Bun+Puppeteer; macOS/glibc Linux; Windows e musl não suportados | dev-browser | reference/dev-browser.md § Install; SKILL.md §2 | melhorado | + alternativa WSL2 ou motor playwright |
| 40 | README: Snap Chromium não lê ~/.dev-browser/v1 | dev-browser | reference/dev-browser.md § Install | mantido | literal |
| 41 | README: scripts de ciclo bloqueados (npm rebuild, pnpm approve-builds, bun trust), DEV_BROWSER_DOWNLOAD_BASE, SKIP_DOWNLOAD | dev-browser | reference/dev-browser.md § Install | mantido | literal |
| 42 | README: quick start --headless e dev-browser chrome + --connect | dev-browser | reference/dev-browser.md § Attach / Recipes | mantido | literal |
| 43 | README: Chrome 136+ ignora flags de debug no perfil padrão | dev-browser | reference/dev-browser.md § Attach | mantido | literal |
| 44 | README: install-skill --codex/--claude/--agents (sem flag = os três) | dev-browser | reference/dev-browser.md § Install | generalizado | opcional; esta skill já cobre |
| 45 | README: idle cleanup 30 min, --idle-timeout, env, config.json, 0 = nunca, attached nunca fecha | dev-browser | reference/dev-browser.md § Usage/Pages/Config | mantido | literal |
| 46 | README: allowlist Bash(dev-browser *) no Claude Code; node:vm não é sandbox | dev-browser | reference/dev-browser.md § Allow it | melhorado | + alternativa para outros agentes |
| 47 | README: plugin legado (/plugin marketplace add, install, reiniciar) | dev-browser | reference/dev-browser.md § Install | generalizado | opcional, comandos mantidos |
| 48 | README: Script API (getPage, newPage, listPages, closePage, saveFile/readFile, console) | dev-browser | reference/dev-browser.md § Script runtime/Pages | mantido | tabela |
| 49 | README: helpers snapshot, ref/eN, ref(), shot, waitForLoad, fill | dev-browser | reference/dev-browser.md § Snapshot…Forms | mantido | cada um com seção |
| 50 | README: concorrência serializada e bring-to-front lock | dev-browser | reference/dev-browser.md § Script runtime | mantido | literal |
| 51 | README: --connect auto/porta/HTTP/WS/socket; credenciais redigidas | dev-browser | reference/dev-browser.md § Attach | mantido | literal |
| 52 | README: MCP (claude mcp add, 5 tools) | dev-browser | reference/dev-browser.md § MCP | melhorado | posicionado como caminho para agentes sem shell |
| 53 | README: upgrade 1.0, migrate-from-doobie, snapshotForAI/getByRef → snapshot/ref, cua removido | dev-browser | reference/dev-browser.md § Install | mantido | literal |
| 54 | README: benchmarks (~13 ms … cold ~280 ms) | dev-browser | reference/dev-browser.md § Usage | mantido | números resumidos como expectativa de latência |
| 55 | README: desenvolvimento (bun install/test/build), releasing, autor | dev-browser | reference/dev-browser.md intro (link upstream); ORIGEM Fontes | generalizado | é manutenção do programa externo, não uso; fica no repositório upstream linkado |
| 56 | help: USAGE (stdin, -e, run FILE, subcomandos, help topics) | dev-browser | reference/dev-browser.md § Usage | mantido | literal |
| 57 | help: FLAGS (-b, -c, --headless/--headed, --ignore-https-errors, -t, -e, --json, --idle-timeout, --quiet-page, --no-cap, -h, -V) e regras de posição | dev-browser | reference/dev-browser.md § Usage tabela | mantido | tabela |
| 58 | help quickstart: daemon ~0.5 s, depois ~15 ms; Read da imagem | dev-browser | reference/dev-browser.md § Usage/Workflow | mantido | literal |
| 59 | help workflow: look/act/verify, incremental com mesmas opções, batch vs split, retornar só o necessário, nunca HTML | dev-browser | reference/dev-browser.md § Workflow; SKILL.md §3 | fundido | vira o passo 2–4 comum aos dois motores |
| 60 | help workflow: checagem mais barata vence (url < incremental < interactive < full < screenshot) | dev-browser | SKILL.md §3 passo 4; reference/dev-browser.md | fundido | aplicada também ao Playwright |
| 61 | help workflow: click/fill não esperam; waitForSelector ou locator.setTimeout; -t pequeno | dev-browser | reference/dev-browser.md § Waiting; SKILL.md §2 tabela | melhorado | contraste explícito com auto-wait do Playwright |
| 62 | help workflow: page.evaluate com JS puro e argumentos; script falho deixa a página onde parou | dev-browser | reference/dev-browser.md § Script runtime/Workflow | mantido | literal |
| 63 | help scripts: runtime node:vm, last expression, never twice, ASI trap, impressão de resultado, globals, indisponíveis, rejeições não reportadas | dev-browser | reference/dev-browser.md § Script runtime | mantido | literal, em lista |
| 64 | help scripts: timeouts (deadline, 124, zumbi, watchdog, 5 s/15 s, defaults desfeitos) e concorrência | dev-browser | reference/dev-browser.md § Script runtime | mantido | literal |
| 65 | help pages: getPage nome/targetId, newPage, listPages, closePage, nomes descritivos, chaves por browser, perfis headed/headless, browsers/pages/stop, idle, daemon 15 min, background tabs, downloads, ERR_ABORTED | dev-browser | reference/dev-browser.md § Pages and browsers | mantido | tabela + lista |
| 66 | help snapshot: opções, gramática YAML com exemplos, interactive, scope, depth, boxes, track/incremental, truncamento, não rola nem espera | dev-browser | reference/dev-browser.md § Snapshot | mantido | literal |
| 67 | help refs: e5/f1e5, ref() ou ref/ em seletores, mensagens de stale, exceções $/$$/locator/waitForSelector, re-snapshot | dev-browser | reference/dev-browser.md § Refs | mantido | literal |
| 68 | help screenshots: shot opts, JPEG q80, 1568 px, scale e coordenadas, nunca de fullPage | dev-browser | reference/dev-browser.md § Screenshots; SKILL.md §5 | melhorado | + red flag |
| 69 | help waiting: goto domcontentloaded, waitForLoad (critérios 300/200 ms, 3 s), waits do Puppeteer, waitForNavigation antes do click | dev-browser | reference/dev-browser.md § Waiting | mantido | literal |
| 70 | help forms: fill React-safe e tipos, type/select/count/keyboard/$eval, uploadFile silencioso, caminhos relativos, sem chords, diálogos | dev-browser | reference/dev-browser.md § Forms and input | mantido | literal |
| 71 | help errors: bloco de erro, códigos 0/1/2/124, console da página, No Chrome found, status/stop, profile in use, Snap | dev-browser | reference/dev-browser.md § Errors | melhorado | códigos em tabela; console da página ligado ao passo de verificação |
| 72 | help output: stdout/stderr, cap 50k com spill e dica sed, --no-cap, saveFile | dev-browser | reference/dev-browser.md § Output | mantido | literal |
| 73 | help connect: auto 9222–9229, formatos, attached nunca fecha, só abas tocadas, janelas atrás, foco emulado | dev-browser | reference/dev-browser.md § Attach | mantido | literal |
| 74 | help chrome: perfil dedicado, verificação 3 s, preferência de binário, --list, --no-sandbox, --headless=new, login Google | dev-browser | reference/dev-browser.md § Attach | mantido | login Google destacado |
| 75 | help config: config.json, precedência, envs, ordem de busca do Chrome, install-skill | dev-browser | reference/dev-browser.md § Config | mantido | literal |
| 76 | help migration | dev-browser | reference/dev-browser.md § Install | mantido | junto do upgrade 1.0 |
| 77 | help json: frames NDJSON, exit = done.exitCode, sem cap, exemplo jq | dev-browser | reference/dev-browser.md § Output | mantido | literal |
| 78 | help mcp: flags, 5 tools com parâmetros, mesmo daemon | dev-browser | reference/dev-browser.md § MCP | mantido | literal |
| 79 | help examples: 9 receitas (inspecionar, agir+diff, login, extrair, visual, Chrome próprio, app local, HTTPS, retomar, iframe) | dev-browser | reference/dev-browser.md § Recipes | mantido | todas, mesmo código |
| 80 | help tips: não snapshot+screenshot por padrão, selectors conhecidos e prefixos, headless/headed, idle 0, -b, Google via chrome+connect | dev-browser | reference/dev-browser.md § Workflow/Forms/Config/Attach; SKILL.md §4 | fundido | cada dica na seção do tema |
| 81 | design-decisions: plataformas macOS+Linux, Windows depois | dev-browser | SKILL.md compatibility; reference § Install | melhorado | vira critério de escolha de motor |
| 82 | design-decisions: perfis separados por modo, prefs de automação, downloads, stop durante script | dev-browser | reference/dev-browser.md § Pages and browsers | mantido | comportamento observável mantido; detalhe interno (prefs de senha) é do upstream |
| 83 | design-decisions: contrato de request (eval acorn, deadline, saída, console, cap) | dev-browser | reference/dev-browser.md § Script runtime/Output | mantido | já coberto pelos itens do help |
| 84 | design-decisions: protocolo de socket, spawn lock, binário com checksum, release | dev-browser | link upstream | generalizado | internos do programa externo; sem efeito no uso |
| 85 | bb-integration: socket source para Chromium do host (contrato CDP, domínios, só views permitidas, TargetCloseError em OOPIF) | dev-browser | reference/dev-browser.md § Attach (último item) | generalizado | "bb" vira "app Electron com browser embutido" |
| 86 | AGENTS: testes com Chrome devem usar DEV_BROWSER_HOME temporário | dev-browser | reference/dev-browser.md § Config | melhorado | vira regra para CI e testes do usuário |
| 87 | README: recursos-chave (páginas persistentes, snapshots compactos, Puppeteer real, launch ou attach) e vídeo demo | dev-browser | SKILL.md §2 tabela; reference/dev-browser.md intro | generalizado | recursos viram critério de escolha; vídeo fica no repositório upstream linkado |

## Melhorias
- Duas fontes viram uma skill com dois motores e um único fluxo (servir → olhar → agir → verificar → limpar →
  relatar), cada etapa com critério de pronto; "pronto" exige evidência, não exit 0.
- Tabela de quando usar × `video-demo`, `impeccable`, `ui-reviewer`.
- `with_server.py`: corrigido o PIPE nunca lido (risco de travar o servidor), árvore de processos encerrada no
  Windows e POSIX, falha rápida quando o servidor morre, `--reuse`, `--host`, `--log-dir`; 6 testes `unittest`.
- Exemplos portáveis (sem `/tmp` e `/mnt/user-data/outputs`, `file://` correto no Windows), com fixture HTML,
  asserções em vez de sleep e captura de `pageerror`; todos executados com Playwright 1.62.0 / Chromium 151.
- Red flags novas (sem asserção, seletor posicional, sleep, servidor órfão, dump de HTML).

## Decisões de fusão
- anthropics/webapp-testing e dev-browser fazem a mesma coisa (testar/automatizar web app num browser real):
  viram uma skill só (CONTRIBUTING item 5). O fluxo reconhecimento-depois-ação (anthropics) e look→act→verify
  (dev-browser) são a mesma técnica; ficou um fluxo, com a regra "checagem mais barata vence" do dev-browser.
- Divergência de espera: anthropics manda `networkidle`; dev-browser usa `domcontentloaded` + `waitForLoad()`
  porque dev servers deixam `load` pendente. Mantidas as duas por motor, com o caso de borda (polling/WebSocket)
  explicado; nenhuma é melhor em todos os casos.
- Divergência de motor: Playwright Python é o padrão (roda no Windows, é pequeno, vira teste); dev-browser fica
  para exploração com estado, logins persistentes, Chrome do usuário e MCP. dev-browser é programa externo
  (binário Bun) — instalação documentada, não copiado.
- O SKILL.md do dev-browser é deliberadamente mínimo e delega ao `--help`; aqui o `--help` (docs/help.md) foi
  lido inteiro e trazido para `reference/dev-browser.md`, com aviso de que o `--help` instalado prevalece.
- `video-demo`, `impeccable` e `ui-reviewer` ficam separadas: propósito próprio (vídeo, design, revisão visual).
