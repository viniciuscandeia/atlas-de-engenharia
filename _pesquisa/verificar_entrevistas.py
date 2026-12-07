"""Verifica entrevistas/: frontmatter, seções por categoria, fontes e links. Uso: python3 _pesquisa/verificar_entrevistas.py [categoria]"""
import re, os, sys, glob
import yaml
FIM = ['## Ligações com o Atlas', '## Referências']
SEC = {
    'system-design': ['## Pergunta', '## Esclarecimentos', '## Estimativas', '## API', '## Modelo de dados', '## Solução recomendada', '## Aprofundamentos', '## Trade-offs e gargalos', '## Erros comuns', '## Follow-ups do entrevistador'],
    'incidentes': ['## Cenário', '## Perguntas a fazer', '## Mitigação imediata', '## Diagnóstico', '## Causas raiz comuns', '## Solução recomendada', '## Prevenção', '## Erros comuns', '## Follow-ups do entrevistador'],
    'orientacao-a-objetos': ['## Pergunta', '## Requisitos', '## Entidades e responsabilidades', '## Diagrama de classes', '## Padrões aplicados', '## Solução recomendada', '## Extensões', '## Erros comuns', '## Follow-ups do entrevistador'],
    'casos-reais': ['## Contexto e escala', '## O problema', '## Por que a solução óbvia falhou', '## Solução recomendada', '## Resultados', '## Lição reaproveitável', '## Como usar numa entrevista'],
    'conceituais': ['## Pergunta', '## Resposta em 30 segundos', '## Solução recomendada', '## Exemplo', '## Quando usar e quando evitar', '## Pegadinhas', '## Follow-ups do entrevistador'],
}
TIPOS = r'\*\*(Livros|Artigos/papers|Blogs|Sites/guias de referência)\*\*(.*?)(?=\*\*(?:Livros|Artigos/papers|Blogs|Sites/guias de referência)\*\*|\Z)'
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cats = sys.argv[1:] or list(SEC)
falhas = total = 0
for cat in cats:
    for f in sorted(glob.glob(os.path.join(raiz, 'entrevistas', cat, '*.md'))):
        if os.path.basename(f) == 'INDICE.md':
            continue
        total += 1
        t = open(f).read()
        erros = []
        try:
            fm = yaml.safe_load(t.split('---')[1]) if t.startswith('---') else None
        except yaml.YAMLError:
            fm = None
        if not isinstance(fm, dict) or any(k not in fm for k in ['categoria', 'slug', 'titulo', 'dificuldade', 'frequencia', 'atlas'] + (['empresa', 'ano'] if cat == 'casos-reais' else [])):
            erros.append('FM!')
            fm = {}
        elif fm['categoria'] != cat:
            erros.append('categoria!')
        # ordem das seções importa: cada uma tem de aparecer depois da anterior
        pos, miss = 0, []
        for s in SEC[cat] + FIM:
            m = re.search('^' + re.escape(s) + r'\s*$', t[pos:], re.M)
            if m:
                pos += m.end()
            else:
                miss.append(s[3:])
        if miss:
            erros.append('falta/ordem:' + ','.join(miss))
        refs = t.partition('## Referências')[2]
        grupos = {m.group(1): len(re.findall(r'^\s*[-*] .*https?://', m.group(2), re.M)) for m in re.finditer(TIPOS, refs, re.S)}
        tot, tipos = sum(grupos.values()), sum(1 for v in grupos.values() if v)
        if tot < 3 or tipos < 2:
            erros.append(f'refs={tot} tipos={tipos}')
        ruins = sorted({l for l in re.findall(r'\]\((\.{1,2}/[^)#\s]+)', t) if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), l)))})
        ruins += [a for a in (fm.get('atlas') or []) if not os.path.exists(os.path.join(raiz, 'assuntos', a + '.md'))]
        if ruins:
            erros.append('links:' + ','.join(ruins))
        if '```mermaid' not in t and cat in ('system-design', 'orientacao-a-objetos', 'casos-reais'):
            erros.append('sem mermaid')
        falhas += bool(erros)
        print('ERR' if erros else 'OK ', f'{cat}/{os.path.basename(f)}'[:60].ljust(61), ' '.join(erros))
print(f'arquivos: {total} falhas: {falhas}')
