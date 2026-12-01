# Insere linha em branco antes de lista numerada ou tabela coladas num parágrafo (CommonMark não as reconhece).
# Uso: python3 _pesquisa/formatar.py [arquivos.md...]
import re,glob,sys
LIST=re.compile(r'^(\d+\.|[-*+]) ')
arqs=sys.argv[1:] or glob.glob('**/*.md',recursive=True)
tot=nf=0
for f in arqs:
    L=open(f).read().split('\n'); out=[]; code=False; fm=L[0]=='---'; n=0
    for i,l in enumerate(L):
        if fm:
            out.append(l)
            if i>0 and l=='---': fm=False
            continue
        if l.lstrip().startswith('```'): code=not code
        p=out[-1] if out else ''
        if not code and p.strip() and not p.lstrip().startswith('```'):
            novo_lista = LIST.match(l) and not LIST.match(p) and not p.startswith((' ','\t','>')) and not p.startswith('|')
            nova_tab = l.startswith('|') and not p.startswith('|')
            if novo_lista or nova_tab:
                out.append(''); n+=1
        out.append(l)
    if n: open(f,'w').write('\n'.join(out)); tot+=n; nf+=1
print('linhas em branco inseridas',tot,'arquivos',nf)
