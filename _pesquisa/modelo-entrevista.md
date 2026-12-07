# Modelo obrigatório de pergunta de entrevista

Público: quem vai responder a pergunta numa entrevista técnica e quer a resposta modelo. O texto é direto e denso, em português com acentuação completa. Diferente dos tópicos do Atlas, aqui produtos e tecnologias podem ser citados no corpo (ex.: "Redis como cache", "Kafka como log de eventos"), sempre dizendo o papel genérico que cumprem.

Regras gerais:

- Cada arquivo tem uma **Solução recomendada**: um desenho ou resposta escolhido e defendido. Alternativas aparecem só como nota em "Trade-offs e gargalos" (system design) ou "Pegadinhas" (conceituais), nunca como lista sem decisão.
- Números de estimativa explícitos, com a conta mostrada.
- Diagramas em bloco ` ```mermaid `.
- Links para o Atlas por caminho relativo a partir do arquivo (`../../assuntos/<assunto>/<NN-topico>.md`), só para arquivos que existem.
- Referências: pelo menos 3 URLs efetivamente abertas, de pelo menos 2 tipos (Livros, Artigos/papers, Blogs, Sites/guias de referência). Proibido inventar URL.
- Arquivo: `entrevistas/<categoria>/<NN>-<slug>.md`.

## Frontmatter (todas as categorias)

```yaml
---
categoria: system-design | incidentes | orientacao-a-objetos | conceituais
slug: <slug>
titulo: "<título em português>"
dificuldade: junior | pleno | senior | staff
frequencia: alta | media
atlas: [<assunto>/<NN-topico>, ...]   # caminhos sem .md, relativos a assuntos/
---
```

## Seções por categoria (títulos exatos, nesta ordem)

### system-design
```
# <Título>
## Pergunta
## Esclarecimentos          requisitos funcionais, não funcionais, fora de escopo
## Estimativas              usuários, QPS leitura/escrita, armazenamento, banda
## API
## Modelo de dados
## Solução recomendada      arquitetura de alto nível + diagrama mermaid + fluxo principal
## Aprofundamentos          2–4 pontos que o entrevistador vai cavar
## Trade-offs e gargalos
## Erros comuns
## Follow-ups do entrevistador   pergunta → resposta curta
## Ligações com o Atlas
## Referências
```

### incidentes
```
# <Título>
## Cenário
## Perguntas a fazer
## Mitigação imediata
## Diagnóstico              hipóteses ordenadas por probabilidade, sinal/métrica que confirma cada uma
## Causas raiz comuns
## Solução recomendada      correção definitiva
## Prevenção                alertas, testes, guardrails
## Erros comuns
## Follow-ups do entrevistador
## Ligações com o Atlas
## Referências
```

### orientacao-a-objetos
```
# <Título>
## Pergunta
## Requisitos
## Entidades e responsabilidades
## Diagrama de classes      mermaid classDiagram
## Padrões aplicados        padrão → onde e por quê
## Solução recomendada      esqueleto de código (linguagem tipada, ex.: Java ou TypeScript)
## Extensões
## Erros comuns
## Follow-ups do entrevistador
## Ligações com o Atlas
## Referências
```

### conceituais
```
# <Título>
## Pergunta
## Resposta em 30 segundos
## Solução recomendada      resposta completa
## Exemplo
## Quando usar e quando evitar
## Pegadinhas
## Follow-ups do entrevistador
## Ligações com o Atlas
## Referências
```

## Referências (formato)

```
**Livros**
- <Autor>, *<Título>*, <capítulo> — <URL aberta> — embasa: <o quê>

**Artigos/papers**
- ...

**Blogs**
- ...

**Sites/guias de referência**
- ...
```
