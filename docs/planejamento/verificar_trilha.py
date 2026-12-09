#!/usr/bin/env python3
"""Confere os docs de planejamento da trilha (docs/planejamento/modulos/*.md).

Falha se: um conceito se repete entre os docs ou repete um já ensinado nos itens escritos
(salvo na lição dona, listada em `ensina` no modulos.ts); um tópico do atlas citado não existe;
os ids de lição de um doc diferem dos planejados no modulos.ts; uma lição passa do orçamento;
ou um doc usa conceito que só um módulo posterior ensina.
Uso: python3 docs/planejamento/verificar_trilha.py
"""
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CASOS = RAIZ / 'site/src/cases'
ORCAMENTO = {'iniciante': 5, 'intermediario': 6, 'avancado': 6}  # por lição (docs/planejamento/trilha.md)


def slug(s):
    s = re.sub(r'[̀-ͯ]', '', unicodedata.normalize('NFD', s)).lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


src = (CASOS / 'modulos.ts').read_text()
nivel = dict(re.findall(r"\{ id: '([^']+)', numero: \d+, nivel: '([^']+)'", src))
planejados, ensina = {}, {}
for mod, corpo in re.findall(r"licoes\('([^']+)', \[(.*?)\n  \]\)", src, re.S):
    for titulo, resto in re.findall(r"^\s+\['([^']+)', '[^']*'(.*)\],$", corpo, re.M):
        planejados.setdefault(mod, []).append(slug(titulo))
        for cid in re.findall(r"'([a-z0-9-]+)'", resto):
            ensina[cid] = slug(titulo)

casos = {mod: slug(t) for mod, t in re.findall(r"item\('([^']+)', 'caso', '([^']+)'", src)}

# Conceito escrito -> id do item que o ensina (o `id:` de topo mais recente antes dele no arquivo).
escritos = {}
for f in CASOS.glob('*.ts'):
    texto = f.read_text()
    itens = [(m.start(), m.group(1)) for m in re.finditer(r"^  id: '([a-z0-9-]+)',$", texto, re.M)]
    for m in re.finditer(r"id: '([a-z0-9-]+)',\s*\n\s*termo:", texto):
        escritos[m.group(1)] = next((i for pos, i in reversed(itens) if pos < m.start()), None)

erros, dono = [], {}


def registra(cid, onde, licao=None):
    # Já escrito: só vale se o item escrito é o próprio item do doc (módulo já publicado) ou a lição dona.
    if cid in escritos and escritos[cid] != licao and ensina.get(cid) != licao:
        erros.append(f'{onde}: conceito `{cid}` já é ensinado num item escrito')
    elif cid in dono:
        erros.append(f'{onde}: conceito `{cid}` repetido (já em {dono[cid]})')
    else:
        dono[cid] = onde


docs = sorted((RAIZ / 'docs/planejamento/modulos').glob('*.md'))
for doc in docs:
    mod, texto = doc.stem, doc.read_text()
    if mod not in nivel:
        erros.append(f'{doc.name}: módulo "{mod}" não existe no modulos.ts')
        continue
    ids = []
    for linha in texto.splitlines():
        cols = [c.strip() for c in linha.strip().strip('|').split('|')]
        if len(cols) == 7 and re.fullmatch(r'\d+', cols[0]) and re.fullmatch(r'`[a-z0-9-]+`', cols[2]):
            lid = cols[2].strip('`')
            ids.append(lid)
            conceitos = re.findall(r'`([a-z0-9-]+)`', cols[3])
            if len(conceitos) > ORCAMENTO[nivel[mod]]:
                erros.append(f'{doc.name}: {lid} tem {len(conceitos)} conceitos (máximo {ORCAMENTO[nivel[mod]]})')
            for cid in conceitos:
                registra(cid, f'{mod}/{lid}', lid)
            for topico in re.findall(r'`([^`]+)`', cols[5]):
                p = RAIZ / 'assuntos' / topico
                if not (p.with_suffix('.md').exists() or p.is_dir()):
                    erros.append(f'{doc.name}: {lid} cita tópico inexistente `{topico}`')
    for m in re.finditer(r'\*\*Conceitos novos do caso\*\*:?(.*)', texto):
        for cid in re.findall(r'`([a-z0-9-]+)`', m.group(1)):
            registra(cid, f'{mod}/caso', casos.get(mod))
    if ids != planejados.get(mod, []):
        erros.append(f'{doc.name}: lições {ids} diferem do modulos.ts {planejados.get(mod, [])}')

# Conceito usado (fora das Pendências) antes do módulo que o ensina.
numero = lambda onde: int(onde[:2])
for doc in docs:
    corpo = doc.read_text().split('## Pendências')[0]
    for cid in set(re.findall(r'`([a-z0-9-]+)`', corpo)):
        if cid in dono and numero(dono[cid]) > numero(doc.stem):
            erros.append(f'{doc.name}: usa `{cid}`, ensinado depois em {dono[cid]}')

print(f'{len(docs)} docs, {len(dono)} conceitos planejados, {len(escritos)} já ensinados')
for e in erros:
    print('ERRO', e)
sys.exit(1 if erros else 0)
