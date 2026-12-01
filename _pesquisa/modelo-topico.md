# Modelo obrigatório de tópico

Público: agentes de IA que vão projetar e construir sistemas. O texto é diretivo e denso, sem introdução para humanos, sem história e sem enchimento. Não há limite de tamanho, mas tópico acima de ~500 linhas deve virar subpasta `<NN>-<topico>/` com `INDICE.md` e arquivos `<NN>-<subtopico>.md`, cada um seguindo este modelo.

Regras gerais:
- Português com acentuação completa.
- Agnóstico a tecnologia: nomes de produto, fornecedor, linguagem ou framework só aparecem em **Referências**. Nas demais seções use termos genéricos ("banco relacional", "broker de mensagens", "cache em memória distribuído").
- Exemplos em pseudocódigo ou esquema neutro.
- Quando as fontes divergirem, adote a posição dominante e registre a minoritária em uma nota curta.
- Links para outros tópicos por caminho relativo (`../outro-assunto/NN-topico.md`).

```markdown
---
assunto: <slug do assunto>
topico: <slug do tópico>
resumo: <1 linha>
quando_ler: <gatilho concreto, ex.: "ao modelar tabelas novas">
relacionados: [<assunto>/<NN-topico>, ...]
---
# <Título do tópico>

## Conceitos
Definições precisas, modelo mental, por que a técnica existe e que problema resolve.

## Regras
1. **DEVE** <regra>. Porque: <1 linha>.
2. **DEVERIA** <regra>. Porque: <1 linha>.
3. **EVITAR** <prática>. Porque: <1 linha>.

## Decisões
| Se | Faça | Senão |
|---|---|---|
| <condição> | <escolha> | <alternativa> |

> Nota (posição minoritária): <quando houver divergência relevante>

## Checklist
**Ao planejar**
- [ ] ...

**Ao revisar**
- [ ] ...

## Antipadrões
| Sinal observável | Correção |
|---|---|
| ... | ... |

## Exemplo agnóstico
<pseudocódigo ou esquema neutro>

## Referências
**Livros**
- <Autor>, *<Título>*, <capítulo> — <URL aberta> — embasa: <o quê>

**Artigos/papers**
- ...

**Blogs**
- ...

**Sites/guias de referência**
- ...
```

Mínimo de fontes por tópico: 4, de pelo menos 3 tipos diferentes, com pelo menos 1 livro. Livro é aceito só por fonte legítima: página oficial, sumário, capítulo de amostra ou resenha técnica detalhada. Sites de cópia não autorizada são proibidos. Cite apenas URLs que você efetivamente abriu.
