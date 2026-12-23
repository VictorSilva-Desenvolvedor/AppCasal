"""Capturas das telas do app (redesenho) sem servidor de verdade.

O navegador abre o app pelo servidor de desenvolvimento do Vite e TODA chamada
a /api/ é respondida por este script com dados inventados de um casal
(Victor = eu, Clara = par). Nada toca no backend nem no banco.

Como funciona:
- Entrada: a sessão (calendario_token + calendario_user) é gravada no
  localStorage antes de o app carregar (add_init_script). O passe é uma
  palavra qualquer (não é JWT), então o app nunca tenta renová-lo.
- Tema: o app lê tema e cor de GET /api/settings (ThemeContext.jsx); a
  resposta falsa devolve a cor e o modo pedidos em cada captura. Preto &
  Verde (black-green) é sempre escuro: pedir "black-green:light" vira escuro.
- Relógio: Date.now()/new Date() ficam parados em 21/12/2026 08:12 de São
  Paulo (page.clock.set_fixed_time). Só a data é falsa; os temporizadores
  (setTimeout/setInterval) seguem normais, então a leitura periódica da
  conversa e as animações não travam. Use --sem-relogio para usar a hora real.
- Folha de emoções do Início: não sobe porque (1) a marca "já perguntei nesta
  faixa" é gravada no localStorage e (2) a lista de emoções do período já
  vem com uma anotação.
- Convites/faixas de avisos do navegador: a permissão é forçada para
  "default" e o convite fica marcado como dispensado; o service worker é
  bloqueado para todas as chamadas passarem pelo page.route.

Uso (com o Vite rodando, por exemplo `npx vite --port 5510 --strictPort`):

    python scripts/redesenho/capturas.py
    python scripts/redesenho/capturas.py --temas indigo:light,black-green:dark --telas inicio,conversa
    python scripts/redesenho/capturas.py --saida C:/tmp/capturas --pagina-inteira

Arquivos gerados: {tela}-{cor}-{modo}.png na pasta de saída.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Page, Route, sync_playwright

# Raiz do repositório: scripts/redesenho/ -> frontend -> calendario-web -> raiz
RAIZ_REPO = Path(__file__).resolve().parents[4]
SAIDA_PADRAO = RAIZ_REPO / "docs" / "tasks" / "redesenho" / "capturas"

TEMAS_PADRAO = "indigo:light,green:light,green:dark,black-green:dark"
TELAS_PADRAO = "inicio,conversa,habitos,calendario,tarefas,configuracoes"

# Cores aceitas pelo servidor (models/Settings.js).
CORES = ["indigo", "rose", "blue", "green", "orange", "red", "teal", "amber", "miku", "black-green"]

# Endereço de cada tela.
TELAS = {
    "inicio": "/app",
    "conversa": "/app",
    "habitos": "/app/habitos",
    "calendario": "/app/calendario",
    "tarefas": "/app/tarefas",
    "configuracoes": "/app/configuracoes",
    # Extras (fora do padrão), para conferir as demais telas.
    "financeiro": "/app/financeiro",
    "veiculos": "/app/veiculos",
    "watchlist": "/app/watchlist",
    "emocoes": "/app/emocoes",
    "emocao": "/app",  # a folha "Como estou" aberta pelo atalho
    "emocao-antes": "/app",  # a folha antes de marcar: convite no lugar do pote
    "emocao-depois": "/app",  # a folha logo depois de marcar: o pote dos dois
    "mais": "/app/habitos",  # a gaveta aberta pelo "Mais" da barra inferior
    # 22/12/2026: Meu dia por faixa, barras, barra inferior fixa, avisos.
    "inicio-manha": "/app",  # "Meu dia" às 08:12 (manhã)
    "inicio-tarde": "/app",  # às 14:30: tarde + sobras da manhã, "Depois" aberto
    "habitos-barra": "/app/habitos",  # cartão de quantidade com a barra
    "habitos-rolada": "/app/habitos",  # página rolada: a barra inferior fica
    "avisos-aberto": "/app",  # o painel do sino no Início (topo da Lagoa)
    "avisos-aberto-habitos": "/app/habitos",  # e numa tela da casca
    "agenda-desktop": "/app/calendario",
    "conversa-teclado": "/app",  # campo da conversa em foco: a barra inferior sai  # a lateral no computador: "Novo evento" direto
    # 23/12/2026: respostas marcáveis do robô e a folha do "Ver todas" do aviso.
    "chat-lista": "/app",  # "me dê as tarefas de hoje" respondido com caixinhas
    "aviso-lista": "/app?marcar=tarefas-manha&de=aviso",  # a folha aberta pelo aviso
    "login": "/login",
}

# "Agora" das capturas: segunda-feira, 21/12/2026, 08:12 em São Paulo.
AGORA = "2026-12-21T08:12:00-03:00"
AGORA_TARDE = "2026-12-21T14:30:00-03:00"
HOJE = "2026-12-21"

# ---------------------------------------------------------------------------
# Dados falsos do casal
# ---------------------------------------------------------------------------

VICTOR = "64a000000000000000000001"
CLARA = "64a000000000000000000002"
EQUIPE = "principal"

PESSOAS = {VICTOR: "Victor", CLARA: "Clara"}


def ref(uid: str) -> dict:
    """Pessoa "populada" ({_id, name}), como o servidor devolve."""
    return {"_id": uid, "name": PESSOAS[uid]}


def oid(prefixo: str, n: int) -> str:
    """Id de 24 caracteres hexadecimais, estável e legível."""
    return f"{prefixo}{n:0{24 - len(prefixo)}x}"


def dia(d: int) -> str:
    return f"2026-12-{d:02d}"


def iso(day: str, hora: str = "12:00") -> str:
    """Instante em horário universal a partir de dia + hora de São Paulo (UTC-3)."""
    local = datetime.fromisoformat(f"{day}T{hora}:00-03:00")
    return local.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


def data_do_dia(day: str) -> str:
    """Data de compromisso como o formulário grava: meio-dia UTC do dia."""
    return f"{day}T12:00:00.000Z"


USUARIO_EU = {
    "_id": VICTOR,
    "name": "Victor",
    "photo": "",
    "whatsappNumber": "",
    "includeInHabits": True,
    "team": EQUIPE,
    "aliases": [],
    "createdAt": "2026-01-10T12:00:00.000Z",
    "updatedAt": "2026-12-01T12:00:00.000Z",
}

# GET /api/users: ordenado por nome (Clara, Victor).
USUARIOS = [
    {"_id": CLARA, "name": "Clara", "includeInHabits": True},
    {"_id": VICTOR, "name": "Victor", "includeInHabits": True},
]


def configuracoes(cor: str, modo: str) -> dict:
    letras = "ABCDEFGH"
    return {
        "_id": oid("5e7", 1),
        "user": VICTOR,
        "theme": modo,
        "colorTheme": cor,
        "background": "",
        "sidebarCollapsed": False,
        "notificationChannel": "both",
        "remindersMuted": False,
        "notifyOnInvite": True,
        "habitRemindersMuted": False,
        "notifyOnHabitNudge": True,
        "notifyOnPartnerActivity": True,
        "quietStart": "22:00",
        "quietEnd": "06:30",
        "pausedUntil": None,
        "quietEnabled": True,
        "notify": {
            "level": "completo",
            "tone": "carinhoso",
            "families": {l: True for l in letras},
            "mutedTypes": [],
            "sound": {l: "app" for l in letras},
            "timedBreaksQuiet": True,
            "autoTune": True,
            "savedAt": "2026-12-01T12:00:00.000Z",
        },
        "hidePastEventsByDefault": False,
        "financeDefaultScope": "self",
        "activityLogLimit": 200,
        "hideFinanceValues": False,
    }


# ---- compromissos -----------------------------------------------------------

def compromisso(n, titulo, day, hora="", criador=VICTOR, so_de=None, categoria=None, descricao="", regra=None):
    regra_padrao = {"frequency": "none", "interval": 1, "daysOfWeek": [], "endDate": None, "endCount": None}
    return {
        "_id": oid("e7e", n),
        "title": titulo,
        "description": descricao,
        "date": data_do_dia(day),
        "time": hora,
        "creator": ref(criador),
        "attachments": [],
        "recurring": bool(regra),
        "recurrenceRule": {**regra_padrao, **(regra or {})},
        "category": categoria,
        "color": None,
        "reminderOffsets": [10, 5, 3, 1],
        "hideWhenPast": False,
        "onlyFor": so_de,
        "skippedDates": [],
        "seriesOf": None,
        "routine": None,
        "team": EQUIPE,
        "createdAt": "2026-12-01T12:00:00.000Z",
        "updatedAt": "2026-12-01T12:00:00.000Z",
    }


COMPROMISSOS = [
    compromisso(1, "Feira orgânica", dia(5), "08:30", CLARA),
    compromisso(2, "Aniversário da Bia", dia(10), "", CLARA, categoria="aniversario"),
    compromisso(3, "Cinema: estreia do filme", dia(18), "19:30", VICTOR, categoria="pessoal"),
    compromisso(4, "Reunião de planejamento", dia(21), "09:30", VICTOR, so_de=VICTOR, categoria="trabalho"),
    compromisso(5, "Dermatologista", dia(21), "14:00", CLARA, so_de=CLARA, categoria="saude"),
    compromisso(6, "Jantar com os amigos", dia(21), "20:00", CLARA),
    compromisso(7, "Dentista", dia(22), "15:00", CLARA, so_de=CLARA, categoria="saude"),
    compromisso(8, "Ceia de Natal na casa da vó", dia(24), "20:00", VICTOR, categoria="pessoal"),
    compromisso(9, "Natal", dia(25), "", VICTOR, categoria="pessoal"),
    compromisso(10, "Revisão do carro", dia(28), "08:00", VICTOR, so_de=VICTOR),
    compromisso(11, "Réveillon na praia", dia(31), "21:00", CLARA),
    compromisso(12, "Pagar o aluguel", dia(15), "", VICTOR, categoria="financeiro"),
    compromisso(
        13, "Pilates", dia(3), "07:00", CLARA, so_de=CLARA, categoria="saude",
        regra={"frequency": "weekly", "daysOfWeek": [1, 4]},
    ),
]

LEMBRETES = [
    {"eventId": oid("e7e", 7), "title": "Dentista", "category": "saude", "occurrenceDate": data_do_dia(dia(22)), "diffDays": 1},
    {"eventId": oid("e7e", 9), "title": "Natal", "category": "pessoal", "occurrenceDate": data_do_dia(dia(25)), "diffDays": 3},
    {"eventId": oid("e7e", 11), "title": "Réveillon na praia", "category": None, "occurrenceDate": data_do_dia(dia(31)), "diffDays": 10},
]

# ---- hábitos ----------------------------------------------------------------

H_ACADEMIA = oid("4ab", 1)
H_AGUA = oid("4ab", 2)
H_LEITURA = oid("4ab", 3)
H_CAMINHADA = oid("4ab", 4)
H_INGLES = oid("4ab", 5)


def habito(hid, nome, emoji, tipo, dono=None, meta="binario", alvo=None, unidade="", cor="#16a34a",
           categoria="saude", sequencia=0, melhor=0, rotina=None, hora=None):
    return {
        "_id": hid,
        "name": nome,
        "type": tipo,
        "owner": ref(dono) if dono else None,
        "subtasks": [],
        "emoji": emoji,
        "color": cor,
        "reminderTime": hora,
        "category": categoria,
        "difficulty": "medio",
        "frequency": {"kind": "diario", "daysOfWeek": [], "timesPerWeek": None},
        "durationType": "para_sempre",
        "challengeDays": None,
        "challengeStartDay": None,
        "challengeCompletedAt": None,
        "goalType": meta,
        "targetValue": alvo,
        "unit": unidade,
        "maxMissesPerWeek": 1,
        "freezesPerMonth": 2,
        "freezeDays": [],
        "currentStreak": sequencia,
        "bestStreak": melhor,
        "currentStreakStartDay": dia(21 - sequencia) if sequencia else None,
        "lastEvaluatedDay": dia(20),
        "missesThisWeek": 0,
        "missesWeekKey": dia(20),
        "streakHistory": [],
        "recoveryChallenge": {"active": False, "brokenStreakLength": None, "startDay": None, "daysCompleted": 0, "restoredAmount": None},
        "createdBy": ref(dono or VICTOR),
        "active": True,
        "routine": rotina,
        "team": EQUIPE,
        "createdAt": "2026-11-01T12:00:00.000Z",
        "updatedAt": "2026-12-20T12:00:00.000Z",
    }


R_INGLES = oid("707", 1)

HABITOS = [
    habito(H_ACADEMIA, "Academia", "🏋️", "individual", VICTOR, cor="#ea580c", sequencia=7, melhor=12, hora="07:00"),
    habito(H_AGUA, "Beber água", "💧", "casal", meta="quantitativo", alvo=8, unidade="copos", cor="#0284c7", sequencia=4, melhor=9),
    habito(H_LEITURA, "Ler 10 páginas", "📚", "individual", CLARA, cor="#7c3aed", categoria="crescimento", sequencia=3, melhor=15),
    habito(H_CAMINHADA, "Caminhada juntos", "🚶", "casal", cor="#16a34a", categoria="conexao_emocional", sequencia=2, melhor=6, hora="18:30"),
    habito(H_INGLES, "Inglês", "🇬🇧", "individual", VICTOR, cor="#db2777", categoria="crescimento", sequencia=3, melhor=5, rotina=R_INGLES),
]

# Quem fez o quê nos últimos 7 dias (dias de dezembro). Hoje (21): só Academia
# e a Caminhada do Victor estão feitas; água com 3 copos de cada.
FEITOS = {
    H_ACADEMIA: {VICTOR: [15, 16, 17, 18, 19, 20, 21]},
    H_AGUA: {VICTOR: [15, 16, 17, 18, 19, 20], CLARA: [15, 16, 18, 19, 20]},
    H_LEITURA: {CLARA: [15, 17, 18, 19, 20]},
    H_CAMINHADA: {VICTOR: [16, 18, 20, 21], CLARA: [16, 18, 20]},
    H_INGLES: {VICTOR: [16, 18]},
}


def marcacoes():
    lista = []
    n = 0
    for hid, por_pessoa in FEITOS.items():
        for uid, dias in por_pessoa.items():
            for d in dias:
                n += 1
                lista.append({
                    "_id": oid("c4c", n),
                    "habit": hid,
                    "user": ref(uid),
                    "day": dia(d),
                    "note": "",
                    "emoji": "",
                    "subtask": None,
                    "value": 8 if hid == H_AGUA else None,
                    "reactions": [{"user": ref(CLARA), "emoji": "❤️", "createdAt": iso(dia(d), "20:00")}] if (hid == H_ACADEMIA and d == 20) else [],
                    "team": EQUIPE,
                    "createdAt": iso(dia(d), "07:30"),
                    "updatedAt": iso(dia(d), "07:30"),
                })
    # Água de hoje: 3 copos de cada (ainda não bateu a meta).
    for uid in (VICTOR, CLARA):
        n += 1
        lista.append({
            "_id": oid("c4c", n), "habit": H_AGUA, "user": ref(uid), "day": HOJE, "note": "", "emoji": "",
            "subtask": None, "value": 3, "reactions": [], "team": EQUIPE,
            "createdAt": iso(HOJE, "08:00"), "updatedAt": iso(HOJE, "08:00"),
        })
    lista.sort(key=lambda c: c["day"])
    return lista


MARCACOES = marcacoes()


def ids_marcacao(hid, uid, day=HOJE):
    return [c["_id"] for c in MARCACOES if c["habit"] == hid and c["user"]["_id"] == uid and c["day"] == day]


ROTINAS = [
    {
        "id": R_INGLES,
        "name": "Inglês",
        "daysOfWeek": [1, 3, 5],
        "time": "19:00",
        "owner": VICTOR,
        "startDay": "2026-11-02",
        "skippedWeeks": [],
        "event": oid("e7e", 99),
        "habit": H_INGLES,
        "task": oid("7a5", 99),
        "week": {"start": HOJE, "expected": 3, "done": 0, "skipped": False, "doneToday": False},
        "streak": {"current": 3, "best": 5},
    }
]

# ---- tarefas ----------------------------------------------------------------


def tarefa(n, titulo, tipo, dono, periodo="dia-todo", feita=False, por=None, criador=None, ordem=0, quando=None):
    return {
        "_id": oid("7a5", n),
        "title": titulo,
        "kind": tipo,
        "period": periodo,
        "belongsTo": ref(dono),
        "createdBy": ref(criador or dono),
        "order": ordem,
        "completed": feita,
        "completedAt": (quando or iso(HOJE, "07:50")) if feita else None,
        "completedBy": (por or dono) if feita else None,
        "lastResetKey": HOJE,
        "routine": None,
        "team": EQUIPE,
        "createdAt": "2026-12-01T12:00:00.000Z",
        "updatedAt": "2026-12-21T10:00:00.000Z",
    }


TAREFAS = [
    # Victor
    tarefa(1, "Tirar o lixo", "diaria", VICTOR, "manha", ordem=1),
    tarefa(2, "Dar comida pro gato", "diaria", VICTOR, "manha", feita=True, ordem=2),
    tarefa(3, "Lavar a louça do jantar", "diaria", VICTOR, "noite", ordem=1),
    tarefa(4, "Regar as plantas", "semanal", VICTOR, feita=True, quando=iso(dia(20), "17:00"), ordem=1),
    tarefa(5, "Faxina do banheiro", "semanal", VICTOR, ordem=2),
    tarefa(6, "Pagar a conta de luz", "unica", VICTOR, criador=CLARA, ordem=1),
    tarefa(7, "Trocar o filtro da água", "mensal", VICTOR, ordem=1),
    # Clara
    tarefa(11, "Arrumar a cama", "diaria", CLARA, "manha", feita=True, ordem=1),
    tarefa(12, "Separar a roupa pra lavar", "diaria", CLARA, "tarde", ordem=1),
    tarefa(13, "Comprar pão", "unica", CLARA, feita=True, ordem=1),
    tarefa(14, "Mercado da semana", "semanal", CLARA, criador=VICTOR, ordem=1),
    tarefa(15, "Levar a Mel no veterinário", "mensal", CLARA, ordem=1),
]


def tarefas_de_hoje():
    """Formato de /api/today: diárias e avulsas (abertas ou feitas hoje)."""
    saida = []
    for t in TAREFAS:
        if t["kind"] not in ("diaria", "unica"):
            continue
        saida.append({
            "id": t["_id"],
            "title": t["title"],
            "kind": t["kind"],
            "period": t["period"],
            "belongsTo": t["belongsTo"]["_id"],
            "completed": t["completed"],
            "completedBy": t["completedBy"],
            "completedAt": t["completedAt"],
        })
    return saida


# ---- conversa com o robô ----------------------------------------------------

M_BOM_DIA = oid("b07", 1)
M_CLARA = oid("b07", 2)
M_ACADEMIA = oid("b07", 3)
M_NAO_ENTENDI = oid("b07", 4)
M_PERGUNTA = oid("b07", 5)
P_PERGUNTA = oid("9e0", 1)
A_DENTISTA = oid("ac7", 1)
A_ACADEMIA = oid("ac7", 2)


def acao(aid, mid, titulo, tipo, item_tipo, item_id, revisar=False):
    return {
        "id": aid,
        "messageId": mid,
        "title": titulo,
        "kind": tipo,
        "itemType": item_tipo,
        "itemId": item_id,
        "needsReview": revisar,
        "undoneAt": None,
    }


def fala(mid, papel, texto, quando, autor=None, origem="app", resultado="done", resposta=None,
         pergunta=None, pendente=None, aberta=False, acoes=None):
    return {
        "id": mid,
        "role": papel,
        "source": origem,
        "clientId": None,
        "author": {"id": autor, "name": PESSOAS[autor]} if autor else None,
        "text": texto,
        "outcome": resultado,
        "reason": None,
        "reply": resposta,
        "question": pergunta,
        "pendingId": pendente,
        "questionOpen": aberta,
        "createdAt": quando,
        "undoneAt": None,
        "deletedInGroupAt": None,
        "editedAt": None,
        "fromAudio": False,
        "actions": acoes or [],
    }


CONVERSA = {
    "messages": [
        fala(M_BOM_DIA, "bot", "Bom dia! Hoje tem Reunião de planejamento às 9h30, Dermatologista da Clara às 14h e Jantar com os amigos às 20h.",
             iso(HOJE, "07:00"), origem="system"),
        fala(M_CLARA, "person", "marca dentista terça às 15h pra mim", iso(HOJE, "07:41"), autor=CLARA, origem="whatsapp",
             resposta="Anotei: Dentista (só da Clara) na terça, 22/12, às 15h.",
             acoes=[acao(A_DENTISTA, M_CLARA, "Dentista", "createEvent", "Event", oid("e7e", 7), revisar=True)]),
        fala(M_ACADEMIA, "person", "fui na academia hoje cedo", iso(HOJE, "07:55"), autor=VICTOR,
             resposta="Marquei Academia de hoje. São 7 dias seguidos!",
             acoes=[acao(A_ACADEMIA, M_ACADEMIA, "Academia", "checkinHabit", "HabitCheckin", oid("c4c", 7))]),
        fala(M_NAO_ENTENDI, "person", "aquilo lá do negócio", iso(HOJE, "08:02"), autor=VICTOR, resultado="not_understood"),
        fala(M_PERGUNTA, "person", "jantar na casa dos meus pais no sábado", iso(HOJE, "08:10"), autor=VICTOR,
             resultado="asked", pergunta="Que horas é o jantar no sábado?", pendente=P_PERGUNTA, aberta=True),
    ],
    "hasMore": False,
}

# Consulta respondida com lista marcável (consultas-do-robo, 23/12/2026).
M_LISTA = oid("b07", 6)
TEXTO_LISTA = "Tarefas abertas na sua lista:\n- Tomar banho (hoje)\n- Arrumar roupa de chuva (hoje)\n- Comprar presente da Clara"
LISTA_TAREFAS = {
    "list": "tasks",
    "title": "Tarefas abertas na sua lista:",
    "text": TEXTO_LISTA,
    "day": HOJE,
    "personId": VICTOR,
    "answerIndex": 0,
    "items": [
        {"kind": "task", "id": oid("t1a", 1), "title": "Tomar banho", "note": "hoje", "done": True, "checkable": True},
        {"kind": "task", "id": oid("t1a", 2), "title": "Arrumar roupa de chuva", "note": "hoje", "done": False, "checkable": True},
        {"kind": "task", "id": oid("t1a", 3), "title": "Comprar presente da Clara", "note": "", "done": False, "checkable": True},
    ],
}
CONVERSA_LISTA = {
    "messages": CONVERSA["messages"][:2] + [
        {**fala(M_LISTA, "person", "me dê as tarefas de hoje", iso(HOJE, "08:11"), autor=VICTOR, resultado="answered",
                resposta=TEXTO_LISTA), "checklists": [LISTA_TAREFAS]},
    ],
    "hasMore": False,
}
FOLHA_TAREFAS = {
    "list": "tasks",
    "title": "Manhã: tarefas",
    "day": HOJE,
    "personId": VICTOR,
    "items": [
        {"kind": "task", "id": oid("t1b", 1), "title": "Arrumar a cama", "note": "", "done": True, "checkable": True},
        {"kind": "task", "id": oid("t1b", 2), "title": "Tomar remédio", "note": "", "done": False, "checkable": True},
        {"kind": "task", "id": oid("t1b", 3), "title": "Tirar o lixo", "note": "", "done": False, "checkable": True},
    ],
}

# ---- dia de hoje (GET /api/today) -------------------------------------------


def pessoa_habito(hid, uid):
    ids = ids_marcacao(hid, uid)
    valor = sum((c["value"] or 0) for c in MARCACOES if c["_id"] in ids)
    if hid == H_AGUA:
        feito = valor >= 8
    else:
        feito = bool(ids)
    return {"userId": uid, "done": feito, "value": valor, "checkinIds": ids}


def habito_hoje(h):
    dono = h["owner"]["_id"] if h["owner"] else None
    pessoas = [dono] if dono else [VICTOR, CLARA]
    return {
        "id": h["_id"],
        "name": h["name"],
        "emoji": h["emoji"],
        "type": h["type"],
        "goalType": h["goalType"],
        "targetValue": h["targetValue"],
        "unit": h["unit"],
        "reminderTime": h["reminderTime"],
        "frequency": h["frequency"]["kind"],
        "owner": dono,
        "people": [pessoa_habito(h["_id"], uid) for uid in pessoas],
    }


def dia_de_hoje():
    return {
        "day": HOJE,
        "me": VICTOR,
        "people": [{"id": VICTOR, "name": "Victor"}, {"id": CLARA, "name": "Clara"}],
        "events": [
            {"id": e["_id"], "title": e["title"], "day": HOJE, "time": e["time"], "onlyFor": e["onlyFor"], "category": e["category"]}
            for e in COMPROMISSOS
            if e["date"].startswith(HOJE)
        ] + [
            # Pilates (segundas e quintas) é da Clara e cai hoje.
            {"id": oid("e7e", 13), "title": "Pilates", "day": HOJE, "time": "07:00", "onlyFor": CLARA, "category": "saude"},
        ],
        "habits": [habito_hoje(h) for h in HABITOS if not h["routine"]],
        "tasks": tarefas_de_hoje(),
        "routines": [
            {
                "id": R_INGLES, "name": "Inglês", "time": "19:00", "owner": VICTOR, "habitId": H_INGLES,
                "taskId": oid("7a5", 99), "eventId": oid("e7e", 99), "streak": 3, "done": False,
                "checkinId": None, "week": {"done": 0, "expected": 3},
            }
        ],
        "review": {"count": 1, "items": [CONVERSA["messages"][1]["actions"][0]]},
        "pending": {"id": P_PERGUNTA, "message": M_PERGUNTA, "question": "Que horas é o jantar no sábado?", "expiresAt": iso(HOJE, "20:10")},
    }


# ---- avisos (sino) ----------------------------------------------------------

AVISOS = {
    "items": [
        {"id": oid("a71", 1), "source": "queue", "type": "A.vespera", "title": "Amanhã: Dentista",
         "body": "Clara tem dentista às 15h.", "link": "/app/calendario", "at": iso(HOJE, "08:00"), "read": False},
        {"id": oid("a71", 2), "source": "queue", "type": "F.par", "title": "Clara marcou Ler 10 páginas",
         "body": "Mais um dia na sequência dela.", "link": "/app/habitos", "at": iso(dia(20), "21:10"), "read": False},
        {"id": oid("a71", 3), "source": "history", "type": "habit", "title": "Hora da Caminhada juntos",
         "body": "Que tal sair agora?", "link": "/app/habitos", "at": iso(dia(20), "18:30"), "read": True},
    ],
    "hasMore": False,
    "nextCursor": None,
}

# ---- configurações (cartões) -------------------------------------------------

GOOGLE = {
    "enabled": True,
    "me": {"status": "connected", "email": "victor@exemplo.com", "lastSyncAt": iso(HOJE, "07:58"), "pending": 0, "failing": 0, "lastError": None},
    "partner": {"name": "Clara", "status": "connected"},
}

DRIVE = {
    "enabled": True,
    "status": "connected",
    "email": "victor@exemplo.com",
    "folderName": "AppCasal — conversas",
    "lastSentAt": iso(dia(20), "23:00"),
    "failures": 0,
    "lastError": None,
    "canManage": True,
    "ownerName": "Victor",
}


def uso_da_ia():
    dias = []
    for d in range(1, 22):
        chamadas = 8 + (d * 7) % 13
        dias.append({
            "day": dia(d),
            "calls": chamadas,
            "failures": 1 if d in (4, 17) else 0,
            "notifyCalls": 3,
            "audioCalls": 1 if d % 3 == 0 else 0,
            "costUsd": round(chamadas * 0.0021, 4),
        })
    total_calls = sum(x["calls"] for x in dias)
    total_usd = round(sum(x["costUsd"] for x in dias), 4)
    return {
        "month": "2026-12",
        "days": dias,
        "total": {"calls": total_calls, "costUsd": total_usd, "costBrl": round(total_usd * 5.4, 2)},
        "usdToBrl": 5.4,
        "pricesCheckedAt": "2026-12-01T12:00:00.000Z",
    }


# ---------------------------------------------------------------------------
# Respostas falsas
# ---------------------------------------------------------------------------


def montar_respostas(cor: str, modo: str):
    """Tabela (método, caminho exato) -> corpo. Caminho sem o prefixo /api."""
    return {
        ("POST", "/auth/refresh"): {"token": "token-falso-capturas", "user": USUARIO_EU},
        ("GET", "/users"): USUARIOS,
        ("GET", "/users/me"): USUARIO_EU,
        ("GET", "/settings"): configuracoes(cor, modo),
        ("GET", "/settings/notify/adjustments"): [],
        ("GET", "/events"): COMPROMISSOS,
        ("GET", "/events/upcoming-reminders"): LEMBRETES,
        ("GET", "/today"): dia_de_hoje(),
        ("GET", "/bot/conversation"): CONVERSA,
        ("GET", "/bot/usage"): uso_da_ia(),
        ("GET", "/notifications/unread-count"): {"count": 2},
        ("GET", "/notifications/feed"): AVISOS,
        ("GET", "/notifications"): [],
        ("GET", "/habits"): HABITOS,
        ("GET", "/habit-checkins"): MARCACOES,
        ("GET", "/routines"): ROTINAS,
        ("GET", "/task-items"): TAREFAS,
        ("GET", "/google/status"): GOOGLE,
        ("GET", "/google/drive/status"): DRIVE,
        ("GET", "/push/vapid-public-key"): {"publicKey": ""},
        ("GET", "/activity-logs"): [],
        # Financeiro, emoções, filmes e veículos: listas vazias bastam.
        ("GET", "/finance-categories"): [],
        ("GET", "/finance-entries"): [],
        ("GET", "/finance-goals"): [],
        ("GET", "/finance-months"): [],
        # Resumo do mês vazio (o Financeiro mostra o convite "Nada lançado").
        ("GET", "/finance-entries/report"): {
            "totalReceitas": 0, "totalDespesas": 0, "saldo": 0, "percentualGasto": 0,
            "porCategoria": [], "porNatureza": [], "topDespesas": [], "comparativoMesAnterior": None,
        },
        ("GET", "/finance-entries/report/history"): [],
        ("GET", "/reimbursements"): [],
        ("GET", "/watchlist-items"): [],
        ("GET", "/watchlist-ratings"): [],
        ("GET", "/vehicles"): [],
        ("GET", "/vehicle-maintenances"): [],
        ("GET", "/vehicle-payments"): [],
    }


def emocoes_do_par() -> list:
    """Emoções da Clara hoje: só aparecem no pote depois que eu marco a minha."""
    return [
        {"_id": oid("e31", n), "user": ref(CLARA), "day": HOJE, "period": "manha", "emotion": emocao,
         "intensity": forca, "reasons": [], "note": "", "team": EQUIPE, "createdAt": iso(HOJE, hora)}
        for n, (emocao, forca, hora) in enumerate([("calmo", 3, "06:40"), ("grato", 4, "07:10"), ("cansado", 2, "07:50")], 1)
    ]


def emocoes(query: dict, gravadas: list | None = None) -> list:
    """Com período na consulta (pergunta da folha de emoções), devolve uma
    anotação para a folha não subir sozinha. Sem período: as emoções do par
    mais as que esta captura gravou, filtradas por pessoa e dia."""
    if "period" in query:
        return [{
            "_id": oid("e30", 1),
            "user": ref(VICTOR),
            "day": query.get("day", [HOJE])[0],
            "period": query["period"][0],
            "emotions": [{"category": "alegria", "name": "Animado", "intensity": 4}],
            "reasons": ["trabalho"],
            "note": "",
            "team": EQUIPE,
            "createdAt": iso(HOJE, "07:30"),
        }]
    lista = emocoes_do_par() + list(gravadas or [])
    if "user" in query:
        lista = [e for e in lista if e["user"]["_id"] == query["user"][0]]
    if "day" in query:
        lista = [e for e in lista if e["day"] == query["day"][0]]
    return lista


def responder(route: Route, status: int, corpo) -> None:
    route.fulfill(
        status=status,
        content_type="application/json; charset=utf-8",
        body=json.dumps(corpo, ensure_ascii=False),
    )


def instalar_rotas(page: Page, cor: str, modo: str, faltas: set, tela: str = "") -> None:
    respostas = montar_respostas(cor, modo)
    if tela == "chat-lista":
        respostas[("GET", "/bot/conversation")] = CONVERSA_LISTA
    respostas[("GET", "/checklist")] = FOLHA_TAREFAS
    gravadas: list = []  # emoções marcadas nesta página (POST /emotion-entries)

    def tratar(route: Route) -> None:
        req = route.request
        url = urlparse(req.url)
        caminho = url.path
        if not caminho.startswith("/api"):
            route.continue_()
            return
        caminho = caminho[len("/api"):] or "/"
        metodo = req.method.upper()
        query = parse_qs(url.query)

        # WhatsApp do robô: 404 = "este espaço não é o dono do número" (sem faixa).
        if caminho.startswith("/whatsapp"):
            responder(route, 404, {"message": "Não encontrado"})
            return

        if metodo == "GET" and caminho == "/emotion-entries":
            responder(route, 200, emocoes(query, gravadas))
            return

        if metodo == "POST" and caminho == "/emotion-entries":
            corpo = json.loads(req.post_data or "{}")
            nova = {**corpo, "_id": oid("e32", len(gravadas) + 1), "user": ref(VICTOR), "team": EQUIPE,
                    "createdAt": iso(HOJE, "08:12")}
            gravadas.append(nova)
            responder(route, 201, nova)
            return

        chave = (metodo, caminho)
        if chave in respostas:
            responder(route, 200, respostas[chave])
            return

        if metodo == "GET":
            # GET desconhecido: lista vazia, e avisa no terminal para a falta aparecer.
            if caminho not in faltas:
                faltas.add(caminho)
                print(f"  [sem dado falso] GET /api{caminho}{'?' + url.query if url.query else ''}")
            responder(route, 200, [])
            return

        # Gravações (POST/PUT/PATCH/DELETE): finge que deu certo.
        responder(route, 200, {})

    page.route("**/api/**", tratar)


# Roda antes do app: sessão, marca da folha de emoções, convite de avisos e
# permissão de notificação. Recebe a sessão como argumento (JSON).
SCRIPT_INICIAL = """
(dados) => {
  try {
    localStorage.setItem('calendario_token', dados.token);
    localStorage.setItem('calendario_user', JSON.stringify(dados.user));
    // Convite de avisos do navegador: dispensado "agora".
    localStorage.setItem('appcasal_push_invite_dismissed_at', String(Date.now()));
    // Folha de emoções: "já perguntei nesta faixa" (dia|período de agora).
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const h = d.getHours();
    const periodo = h < 5 ? 'madrugada' : h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite';
    const faixa = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}|${periodo}`;
    localStorage.setItem('emocao_perguntada:' + dados.user._id, faixa);
  } catch (e) {}
  // Sem isto o Chromium sem janela diz "denied" e aparece a faixa de avisos bloqueados.
  try {
    if (window.Notification) {
      Object.defineProperty(Notification, 'permission', { get: () => 'default', configurable: true });
    }
  } catch (e) {}
}
"""


def parse_temas(texto: str):
    temas = []
    for parte in texto.split(","):
        parte = parte.strip()
        if not parte:
            continue
        if ":" not in parte:
            sys.exit(f"Tema inválido '{parte}': use cor:modo (ex.: green:dark)")
        cor, modo = (x.strip() for x in parte.split(":", 1))
        if cor not in CORES:
            sys.exit(f"Cor desconhecida '{cor}'. Cores: {', '.join(CORES)}")
        if modo not in ("light", "dark"):
            sys.exit(f"Modo inválido '{modo}': use light ou dark")
        if cor == "black-green" and modo != "dark":
            print("  black-green é sempre escuro: usando black-green:dark")
            modo = "dark"
        if (cor, modo) not in temas:
            temas.append((cor, modo))
    return temas


def esperar_assentar(page: Page, cor: str, modo: str) -> None:
    """Espera a rede parar, o tema aplicado, as fontes e mais um respiro."""
    try:
        page.wait_for_load_state("networkidle", timeout=8000)
    except Exception:
        # A conversa é lida a cada 10 s; se a rede nunca "parar", segue assim mesmo.
        pass
    try:
        page.wait_for_function(
            "([cor, modo]) => document.documentElement.dataset.theme === modo"
            " && document.documentElement.dataset.colorTheme === cor",
            arg=[cor, modo],
            timeout=5000,
        )
    except Exception:
        print(f"  aviso: o tema {cor}:{modo} não apareceu em <html> a tempo")
    page.evaluate("() => document.fonts.ready.then(() => true)")
    page.wait_for_timeout(400)


def abrir_conversa(page: Page) -> None:
    botao = page.get_by_role("button", name=re.compile(r"Ver a conversa toda|Abrir conversa", re.I)).first
    botao.wait_for(state="visible", timeout=10000)
    botao.click()
    page.wait_for_timeout(600)
    # Enquanto a conversa for um painel no meio da página, rola até o topo
    # dela (robô + falas) ficar no alto da tela. Se virar folha por cima da
    # tela, o painel não existe e nada rola.
    page.evaluate(
        """() => {
          const painel = document.querySelector('.inicio-conversa.is-open');
          if (painel) painel.scrollIntoView({ block: 'start' });
        }"""
    )
    page.wait_for_timeout(200)


def conferir_barra_fixa(page: Page) -> None:
    """A barra inferior colada no pé da tela depois de rolar (e a página rolou)."""
    r = page.evaluate(
        """() => {
          const nav = document.querySelector('.bottom-nav');
          if (!nav) return { nav: false };
          const b = nav.getBoundingClientRect();
          return { nav: true, bottom: Math.round(b.bottom), altura: window.innerHeight, rolou: window.scrollY,
                   posicao: getComputedStyle(nav).position };
        }"""
    )
    if not r["nav"] or r["posicao"] != "fixed" or abs(r["bottom"] - r["altura"]) > 1 or r["rolou"] <= 0:
        raise AssertionError(f"barra inferior fora do pé da tela: {r}")
    print(f"  barra inferior fixa: pé em {r['bottom']}px de {r['altura']}px, rolou {r['rolou']}px")


def conferir_dentro_da_tela(page: Page, seletor: str, folha: bool = True) -> None:
    """O elemento cabe inteiro na tela; no celular (folha) ocupa quase toda a largura.
    No computador o painel se ancora no sino: só precisa caber, também na altura."""
    r = page.evaluate(
        "(sel) => { const b = document.querySelector(sel).getBoundingClientRect();"
        " return { esquerda: Math.round(b.left), direita: Math.round(b.right), largura: window.innerWidth,"
        " fundo: Math.round(b.bottom), altura: window.innerHeight }; }",
        seletor,
    )
    estreito = folha and (r["direita"] - r["esquerda"]) < r["largura"] * 0.85
    if r["esquerda"] < 0 or r["direita"] > r["largura"] or r["fundo"] > r["altura"] or estreito:
        raise AssertionError(f"{seletor} sai da tela: {r}")
    print(f"  {seletor} dentro da tela: {r['esquerda']}..{r['direita']} de {r['largura']}px")


def parse_largura(texto: str | None):
    """'1440x900' -> viewport de computador (sem toque, escala 1). Vazio: celular."""
    if not texto:
        return None
    m = re.fullmatch(r"(\d+)x(\d+)", texto.strip())
    if not m:
        sys.exit(f"Largura inválida '{texto}': use LxA (ex.: 1440x900)")
    return {"width": int(m.group(1)), "height": int(m.group(2))}


def capturar(args) -> int:
    temas = parse_temas(args.temas)
    telas = [t.strip() for t in args.telas.split(",") if t.strip()]
    for t in telas:
        if t not in TELAS:
            sys.exit(f"Tela desconhecida '{t}'. Telas: {', '.join(TELAS)}")
    saida = Path(args.saida).resolve()
    saida.mkdir(parents=True, exist_ok=True)
    base = args.url.rstrip("/")
    faltas: set = set()
    erros = 0

    with sync_playwright() as pw:
        navegador = pw.chromium.launch()
        for cor, modo in temas:
            larga = parse_largura(args.largura)
            contexto = navegador.new_context(
                viewport=larga or {"width": 390, "height": 844},
                device_scale_factor=1 if larga else 2,
                is_mobile=not larga,
                has_touch=not larga,
                reduced_motion="reduce",
                color_scheme=modo,
                timezone_id="America/Sao_Paulo",
                locale="pt-BR",
                service_workers="block",
            )
            for tela in telas:
                page = contexto.new_page()
                if not args.sem_relogio:
                    page.clock.set_fixed_time(AGORA_TARDE if tela == "inicio-tarde" else AGORA)
                if tela == "agenda-desktop":
                    page.set_viewport_size({"width": 1280, "height": 800})
                page.add_init_script(
                    script=f"({SCRIPT_INICIAL})({json.dumps({'token': 'token-falso-capturas', 'user': USUARIO_EU})})"
                )
                if tela == "login":
                    # Sem sessão: apaga o passe que o script inicial gravou.
                    page.add_init_script(script="localStorage.removeItem('calendario_token');localStorage.removeItem('calendario_user')")
                instalar_rotas(page, cor, modo, faltas, tela)
                page.on("pageerror", lambda e, t=tela: print(f"  [erro na página {t}] {e}"))

                nome = f"{tela}-{cor}-{modo}{'-' + str(larga['width']) if larga else ''}.png"
                try:
                    page.goto(base + TELAS[tela], wait_until="domcontentloaded")
                    esperar_assentar(page, cor, modo)
                    if tela == "conversa":
                        abrir_conversa(page)
                        page.wait_for_timeout(300)
                    elif tela == "chat-lista":
                        abrir_conversa(page)
                        page.locator(".lista-marcavel").first.wait_for(timeout=8000)
                        page.evaluate("() => { const l = document.querySelector('.inicio-msgs'); if (l) l.scrollTop = l.scrollHeight; }")
                        page.wait_for_timeout(300)
                    elif tela == "aviso-lista":
                        page.locator(".lista-marcavel").first.wait_for(timeout=8000)
                        page.wait_for_timeout(500)
                    elif tela in ("emocao", "emocao-antes"):
                        page.get_by_role("button", name="Como estou").click()
                        page.wait_for_timeout(500)
                    elif tela == "emocao-depois":
                        page.get_by_role("button", name="Como estou").click()
                        page.wait_for_timeout(400)
                        page.locator(".emotion-category-btn").first.click()
                        page.get_by_role("button", name="Continuar").click()
                        page.get_by_role("button", name="Salvar").click()
                        page.get_by_role("button", name="Pronto").wait_for()
                        page.wait_for_timeout(600)
                    elif tela == "mais":
                        page.get_by_role("button", name="Mais").click()
                        page.wait_for_timeout(500)
                    elif tela in ("inicio-manha", "inicio-tarde"):
                        if tela == "inicio-tarde":
                            page.locator(".inicio-depois-toggle").click()
                        page.locator("#inicio-meu-dia").scroll_into_view_if_needed()
                        page.evaluate("() => document.querySelector('#inicio-meu-dia').scrollIntoView({ block: 'start' })")
                        page.evaluate("() => window.scrollBy(0, -16)")
                        page.wait_for_timeout(300)
                    elif tela == "habitos-barra":
                        page.locator(".habit-card .progress").first.wait_for(timeout=8000)
                        page.evaluate("() => document.querySelector('.habit-card .progress').closest('.habit-card').scrollIntoView({ block: 'center' })")
                        page.wait_for_timeout(300)
                    elif tela == "conversa-teclado":
                        abrir_conversa(page)
                        page.locator(".inicio-conversa.is-open :is(textarea, input[type=text])").first.focus()
                        page.wait_for_timeout(300)
                        if page.locator(".bottom-nav").is_visible():
                            raise AssertionError("barra inferior à vista com o campo de texto em foco")
                        print("  campo em foco: a barra inferior saiu")
                    elif tela == "habitos-rolada":
                        page.mouse.wheel(0, 1400)
                        page.evaluate("() => window.scrollBy(0, 1400)")
                        page.wait_for_timeout(400)
                        conferir_barra_fixa(page)
                    elif tela in ("avisos-aberto", "avisos-aberto-habitos"):
                        page.locator(".notification-bell").first.click()
                        page.locator(".notification-bell-panel").wait_for(timeout=5000)
                        page.wait_for_timeout(400)
                        conferir_dentro_da_tela(page, ".notification-bell-panel", folha=not larga)
                    page.screenshot(path=str(saida / nome), full_page=args.pagina_inteira)
                    print(f"ok  {nome}")
                except Exception as exc:  # segue para a próxima tela
                    erros += 1
                    print(f"ERRO {nome}: {exc}")
                finally:
                    page.close()
            contexto.close()
        navegador.close()

    if faltas:
        print("GETs sem dado falso (responderam []):", ", ".join(sorted(faltas)))
    print(f"Capturas em {saida}")
    return 1 if erros else 0


def main() -> None:
    # Terminal do Windows: sem isto os acentos das mensagens saem quebrados.
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    parser = argparse.ArgumentParser(description="Capturas das telas do app com a API falsa.")
    parser.add_argument("--url", default="http://localhost:5510", help="endereço do Vite (padrão: %(default)s)")
    parser.add_argument("--saida", default=str(SAIDA_PADRAO), help="pasta das imagens (padrão: docs/tasks/redesenho/capturas)")
    parser.add_argument("--temas", default=TEMAS_PADRAO, help="lista cor:modo separada por vírgula (padrão: %(default)s)")
    parser.add_argument("--telas", default=TELAS_PADRAO, help="lista de telas (padrão: %(default)s)")
    parser.add_argument("--largura", default="", help="tela de computador LxA (ex.: 1440x900); sem ela, celular 390x844")
    parser.add_argument("--pagina-inteira", action="store_true", help="captura a página inteira, não só a tela")
    parser.add_argument("--sem-relogio", action="store_true", help="usa a hora real em vez de 21/12/2026 08:12")
    sys.exit(capturar(parser.parse_args()))


if __name__ == "__main__":
    main()
