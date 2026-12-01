"""Verifica um assunto gerado: template, fontes, agnosticismo e links. Uso: python3 _pesquisa/verificar.py <assunto>"""
import re, os, sys, glob, json
import yaml
SEC = ['## Conceitos', '## Regras', '## Decisões', '## Checklist', '## Antipadrões', '## Exemplo agnóstico', '## Referências']
PROD = r'\b(PostgreSQL|Postgres|MySQL|MariaDB|Oracle|SQL Server|MongoDB|Cassandra|DynamoDB|Redis|Kafka|RabbitMQ|Debezium|Elasticsearch|Snowflake|BigQuery|Redshift|ClickHouse|InnoDB|AWS|Azure|GCP|Google Cloud|Aurora|Kubernetes|Docker|Terraform|Jira|Miro|Cucumber|Gherkin|SpecFlow|Hibernate|Django|Rails|Spring|React|Angular|Vue|Neo4j|GIN|GiST|BRIN|lock_timeout|pg_\w+)\b'
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
slugs = {a['slug'] for a in json.load(open(os.path.join(raiz, '_pesquisa/assuntos.json')))['assuntos']}
assunto = sys.argv[1]
base = os.path.join(raiz, 'assuntos', assunto)
falhas = 0
for f in sorted(glob.glob(base + '/**/*.md', recursive=True)):
    if os.path.basename(f) == 'INDICE.md':
        continue
    t = open(f).read()
    nome = os.path.relpath(f, base)
    miss = [s for s in SEC if s not in t]
    fm = t.startswith('---') and all(k in t.split('---')[1] for k in ['assunto:', 'topico:', 'resumo:', 'quando_ler:', 'relacionados:'])
    try:
        yaml.safe_load(t.split('---')[1])
    except yaml.YAMLError:
        fm = False  # GitHub não renderiza frontmatter inválido
    corpo, _, refs = t.partition('## Referências')
    prods = sorted(set(re.findall(PROD, corpo)))
    grupos = {m.group(1): len(re.findall(r'^\s*[-*] ', m.group(2), re.M)) for m in re.finditer(r'\*\*(Livros|Artigos/papers|Blogs|Sites/guias de referência)\*\*(.*?)(?=\*\*(?:Livros|Artigos/papers|Blogs|Sites/guias de referência)\*\*|\Z)', refs, re.S)}
    tot, tipos, livros = sum(grupos.values()), sum(1 for v in grupos.values() if v), grupos.get('Livros', 0)
    links = re.findall(r'\]\((\.{1,2}/[^)#\s]+)', t)
    def ruim(l):
        alvo = os.path.normpath(os.path.join(os.path.dirname(f), l))
        if os.path.exists(alvo):
            return False
        m = re.fullmatch(r'(?:\.\./)+([a-z0-9-]+)/?', l)
        return not (m and m.group(1) in slugs and m.group(1) != assunto)
    ruins = sorted({l for l in links if ruim(l)})
    ok = not miss and fm and tot >= 4 and tipos >= 3 and livros >= 1 and not prods and not ruins
    falhas += not ok
    print(('OK ' if ok else 'ERR'), nome[:48].ljust(49), f'refs={tot} tipos={tipos} livros={livros}',
          ('falta:' + ','.join(miss)) if miss else '', '' if fm else 'FM!', ('prod:' + ','.join(prods)) if prods else '', ('links:' + ','.join(ruins)) if ruins else '')
print('falhas:', falhas)
