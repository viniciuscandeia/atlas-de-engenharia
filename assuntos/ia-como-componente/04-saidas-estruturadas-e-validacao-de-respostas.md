---
assunto: ia-como-componente
topico: saidas-estruturadas-e-validacao-de-respostas
resumo: "Como obter de um modelo generativo uma saída que código consegue consumir: esquema, geração restrita, análise tolerante, validação de forma e de semântica, reparo e nova tentativa, e o custo da restrição sobre a qualidade."
quando_ler: "ao projetar qualquer ponto em que a resposta de um modelo alimenta código (extração, classificação, roteamento, parâmetros de ação) ou ao decidir como tratar uma saída inválida"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia]
---
# Saídas estruturadas e validação de respostas

## Conceitos

**Saída estruturada** é uma resposta de modelo generativo que obedece a um esquema declarado (objeto com campos tipados, enumerações, listas) e por isso pode ser consumida por código sem interpretação humana. O modelo emite texto; a estrutura é uma propriedade que o sistema precisa obter, verificar e, se faltar, recuperar. É a versão extrema da lei de Postel: aceitar linguagem natural arbitrária na entrada e emitir objetos tipados e legíveis por máquina na saída.

**Contrato de saída.** O esquema é um contrato entre o modelo (produtor) e o código (consumidor). Define campos, tipos, valores permitidos, obrigatoriedade e, de forma explícita, o que significa "não sei" ou "ausente". Tudo que o esquema não consegue expressar precisa ser verificado por validação semântica.

**Três camadas, com garantias diferentes.**

| Camada | O que faz | Garantia |
|---|---|---|
| Instrução (pedir o formato no prompt, com exemplo) | Torna a conformidade provável | Nenhuma. Falha em fração das chamadas, que varia com modelo e tarefa |
| Geração restrita (máscara sobre os tokens permitidos a cada passo, derivada de esquema, expressão regular ou gramática) | Torna impossível emitir token que quebre a estrutura | Sintaxe e forma válidas por construção, desde que a geração termine normalmente |
| Validação e reparo (parser, validador de esquema, regras de negócio, nova tentativa) | Detecta e corrige o que passou | Só o que foi verificado. Cobre o que as camadas anteriores não cobrem |

**Como a geração restrita funciona.** O esquema é compilado em um autômato (de estados finitos para regex e esquemas regulares; de pilha para gramáticas livres de contexto e estruturas recursivas). A cada passo o motor consulta o estado atual, calcula quais tokens do vocabulário mantêm a saída dentro da linguagem aceita e zera a probabilidade dos demais antes de amostrar. O modelo continua escolhendo, mas apenas entre opções válidas. A sobrecarga por token é pequena, porém há custo de compilação do esquema (sobe o tempo até o primeiro token) e a máscara fica no caminho crítico da amostragem.

**O que a restrição garante e o que não garante.**

- Garante: a saída é sintaticamente válida e respeita os tipos, enumerações e campos obrigatórios que o mecanismo suporta.
- Não garante: que o conteúdo esteja correto, que seja coerente com a entrada, que não seja inventado, que valores respeitem regras de negócio, nem que a geração termine: a garantia de forma não vale quando a geração é cortada por limite de tokens nem quando o modelo recusa. Por isso o motivo de parada é lido antes de interpretar a saída. "Formato válido" e "resposta correta" são propriedades independentes: um modelo que não sabe a resposta produz uma resposta errada e perfeitamente formatada.
- Recursos de esquema suportados variam entre mecanismos. Restrições numéricas, padrões, composição condicional e recursão profunda costumam ter suporte parcial. Esquema aceito pelo validador pode ser recusado ou ignorado pelo mecanismo de geração.

**Efeito da restrição sobre a qualidade.** A evidência é dividida (ver nota abaixo). O consenso prático: o efeito depende de modelo, tarefa e qualidade do prompt. Em classificação com rótulos fixos, restringir o espaço de respostas tende a ajudar. Em raciocínio de vários passos, forçar a estrutura desde o primeiro token e esquemas rígidos tendem a prejudicar, sobretudo quando o campo de resposta vem antes do campo de raciocínio. Por isso o desenho do esquema (ordem dos campos, espaço para raciocínio livre) é parte da qualidade.

**Análise tolerante.** Entre a geração e a validação fica a etapa de extração: localizar o objeto dentro de texto (cercas de código, prefácios, texto antes e depois), tolerar vírgulas finais, aspas simples, comentários e truncamento simples. Tolerância reduz falhas triviais, mas amplia a superfície de aceitação: o que o parser aceita sem avisar deve ser contabilizado.

## Regras

1. **DEVE** declarar o esquema de saída como contrato explícito e versionado (campos, tipos, enumerações, obrigatoriedade, significado de ausência) antes de escrever o prompt. Porque: sem contrato não há o que validar nem o que testar.
2. **DEVE** validar toda saída de modelo na fronteira, antes de qualquer uso, mesmo quando a geração é restrita. Porque: restrição garante forma, não conteúdo, e nem sempre termina normalmente.
3. **DEVE** tratar a saída do modelo como dado não confiável vindo de fora do sistema (validar tipos, faixas, tamanhos, referências existentes). Porque: o modelo pode emitir valores plausíveis, inexistentes ou induzidos por texto malicioso na entrada.
4. **DEVE** separar três níveis de verificação, nesta ordem: sintaxe (parse), forma (esquema) e semântica (regras de negócio, consistência com a entrada e com o estado do sistema). Porque: cada nível falha por motivos distintos e pede reparo distinto.
5. **DEVE** prever no esquema uma saída explícita para ausência e incerteza: campo anulável, valor "desconhecido", valor "outro" em enumerações, lista vazia. Porque: sem saída de escape o modelo é forçado a escolher um valor e inventa um.
6. **DEVE** pedir, para cada valor extraído, que ele exista no texto de origem, e verificar isso por código quando possível (busca do trecho, comparação de número, data, identificador). Porque: a verificação mecânica de extração é barata e pega a maior parte dos valores inventados.
7. **DEVE** limitar a política de reparo: número máximo de tentativas, orçamento de custo e de tempo, e destino definido quando esgotar (falha explícita, fila de revisão, valor padrão seguro). Porque: laço de reparo sem limite multiplica custo e latência e mascara degradação.
8. **DEVE** realimentar o erro específico na nova tentativa (qual campo, qual regra, qual valor recebido), em vez de repetir a mesma chamada às cegas. Porque: o erro concreto é a informação que permite ao modelo corrigir, e repetição cega apenas reamostra a mesma falha.
9. **DEVE** registrar cada falha de validação com tipo, campo, tentativa e saída bruta (respeitando privacidade). Porque: a taxa de falha por tipo é o indicador de saúde do contrato e orienta ajustes de esquema e prompt.
10. **DEVE** medir, com conjunto de avaliação próprio, o efeito do formato sobre a qualidade para o par modelo e tarefa em uso (estruturado contra livre, com o mesmo prompt). Porque: a literatura mostra efeitos positivos, nulos e negativos conforme modelo e tarefa. Ver [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).
11. **DEVERIA** usar geração restrita quando o mecanismo está disponível e o esquema é suportado, mantendo a validação posterior. Porque: elimina a maior parte das falhas sintáticas e reduz o custo de nova tentativa.
12. **DEVERIA** colocar o campo de raciocínio antes do campo de resposta em modelo **sem** raciocínio nativo, ou deixar o modelo raciocinar em texto livre e só então converter para o esquema. Com raciocínio nativo, não peça esse campo: peça evidência ou justificativa curta. Porque: resposta antes do raciocínio piora tarefas de vários passos, e pedir de novo o que o modelo já fez internamente só gasta tokens.
13. **DEVERIA** descrever o esquema também no prompt (campos, significado, um exemplo completo que siga exatamente a estrutura) mesmo com geração restrita. Porque: a máscara não ensina o significado dos campos; sem descrição o modelo preenche a estrutura com conteúdo pior.
14. **DEVERIA** preferir espaços de resposta fechados (enumerações, intervalos, identificadores de uma lista fornecida) a texto livre sempre que o consumidor for código. Porque: reduz o espaço de erro e torna a validação exata.
15. **DEVERIA** manter o esquema pequeno e plano: poucos campos, pouco aninhamento, nomes autoexplicativos, descrições curtas. Porque: esquemas grandes aumentam erros de preenchimento, custo de compilação e incompatibilidade com o mecanismo de geração.
16. **DEVERIA** fixar a versão do modelo e do esquema e rodar a bateria de validação a cada mudança de qualquer um. Porque: atualização silenciosa de modelo muda a taxa de conformidade e a distribuição dos valores.
17. **DEVERIA** distinguir erro recuperável (forma, formato de data, enumeração próxima) de não recuperável (conteúdo ausente, contradição com a fonte). Porque: só o primeiro se resolve com reparo determinístico ou nova tentativa barata.
18. **EVITAR** extrair a resposta por busca de texto frouxa quando existe mecanismo de saída estruturada. Porque: heurística de extração aceita lixo e rejeita respostas boas, e distorce a medição de qualidade.
19. **EVITAR** corrigir silenciosamente a saída (preencher campo faltante com valor padrão, truncar texto, coagir tipo) sem registrar. Porque: esconde falha do modelo e contamina dados a jusante.
20. **EVITAR** usar o mesmo modelo, sem fonte independente, para validar a semântica da própria saída como única verificação. Porque: compartilha os mesmos vieses e erros. Preferir regra determinística, comparação com a fonte ou verificador distinto.
21. **EVITAR** investir em validadores complexos e sob medida para forma de saída quando o provedor ou mecanismo oferece suporte nativo. Porque: o suporte nativo melhora com o tempo; o investimento duradouro está nos validadores de semântica do domínio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O mecanismo de geração restrita está disponível e suporta o esquema | Usar restrição por esquema e validar depois | Pedir formato com descrição e exemplo, validar e reparar; medir a taxa de falha |
| A tarefa é classificação com rótulos fixos | Restringir à enumeração (com valor "outro" ou "indeterminado") | Usar enumeração por instrução e validar pertencimento ao conjunto |
| A tarefa exige raciocínio em vários passos | Raciocínio antes da resposta no esquema, ou duas etapas (resposta livre, depois conversão para o esquema) | Aceitar a perda de qualidade apenas se a medição mostrar que é desprezível |
| O modelo não permite restringir a geração e a falha de formato é rara | Validar e reparar com nova chamada pedindo reformatação | Se a falha é frequente, trocar modelo, simplificar esquema ou migrar para duas etapas |
| A saída falha na sintaxe ou no esquema | Reparo: realimentar o erro específico, até N tentativas | Falhar de forma explícita com destino definido |
| A saída falha em regra semântica ou contradiz a fonte | Nova tentativa com o motivo da rejeição; se persistir, revisão humana ou resposta de recusa | Não aceitar com valor padrão silencioso |
| Falha é transitória (corte por limite de tokens, tempo esgotado) | Repetir com limite maior ou entrada menor, dentro do orçamento | Dividir a tarefa em partes menores |
| Valor extraído precisa constar do texto de origem | Verificar por código a presença do trecho ou do número | Marcar como não verificado e baixar a confiança, ou rejeitar |
| Erro de uma saída tem consequência alta (dinheiro, dado de terceiros, ação irreversível) | Validação semântica rígida, aprovação humana ou ação reversível. Ver [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md) | Aceitar com monitoramento por amostragem |
| Taxa de falha de validação sobe após mudança de modelo ou prompt | Reverter ou fixar versão e investigar por tipo de falha | Ajustar esquema ou prompt com medição antes e depois |
| Falhas persistentes esgotam as tentativas | Acionar degradação: modelo alternativo, caminho sem IA ou resposta pendente. Ver [fallback e roteamento](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md) | Retornar erro com código estável ao chamador |

> Nota (posição minoritária): parte da literatura conclui que restringir o formato degrada o raciocínio, com quedas grandes em esquemas rígidos. Réplica posterior atribui o resultado a prompts diferentes entre os grupos comparados, a esquema não informado ao modelo e a extrator de resposta falho, e mostra empate ou ganho com restrição em modelo aberto de pequeno porte. Replicação independente confirma ambos em parte: empate ou ganho em um modelo, perda clara em uma tarefa com modelo proprietário. Adote a posição dominante de que o efeito depende de modelo, tarefa e prompt, e meça. Tratar "restringir sempre" ou "nunca restringir" como regra geral é o erro.

> Nota (posição minoritária): há quem recomende confiar apenas em instrução e reparo, por simplicidade e portabilidade entre modelos. A posição dominante é combinar instrução, restrição quando disponível e validação posterior, pois só a última cobre conteúdo.

## Checklist

**Ao planejar**

- [ ] O consumidor da saída está identificado e o esquema deriva do que ele precisa, não do que o modelo costuma dizer.
- [ ] Cada campo tem tipo, obrigatoriedade, domínio de valores e descrição curta.
- [ ] Existe valor ou mecanismo explícito para ausência, incerteza e categoria não prevista.
- [ ] A ordem dos campos coloca raciocínio ou evidência antes da conclusão, quando há raciocínio.
- [ ] Campos que citam a fonte (trecho, posição, identificador) estão previstos para permitir verificação mecânica.
- [ ] O esquema é pequeno e plano. O que é opcional foi justificado.
- [ ] Está decidido se haverá geração restrita, e o suporte do mecanismo ao esquema foi testado, não presumido.
- [ ] Definidas as três camadas de validação (sintaxe, forma, semântica) e quem responde por cada uma.
- [ ] Política de reparo escrita: tentativas máximas, orçamento, o que realimentar, destino ao esgotar.
- [ ] Limite de tokens de saída dimensionado para o maior objeto legítimo, com tratamento de corte.
- [ ] Conjunto de avaliação inclui casos de borda: entrada vazia, ambígua, sem resposta, adversarial, muito longa.
- [ ] Versão do esquema e do modelo registrada junto de cada resposta persistida.

**Ao revisar**

- [ ] Nenhum caminho consome a saída do modelo sem passar pelo validador.
- [ ] Falha de validação gera registro com tipo, campo e tentativa; há métrica por tipo de falha.
- [ ] Nova tentativa realimenta o erro concreto e respeita o limite.
- [ ] Não há correção silenciosa (valor padrão, coerção, truncamento) sem registro.
- [ ] Valores extraídos são conferidos contra a fonte quando a fonte está disponível.
- [ ] A qualidade do conteúdo foi medida com e sem restrição, com o mesmo prompt, para este modelo e tarefa.
- [ ] Enumerações têm saída de escape e o consumidor trata esse valor.
- [ ] A mudança de esquema segue política de compatibilidade com consumidores e dados já gravados.
- [ ] Caminho de falha final (esgotadas as tentativas) está implementado e testado.
- [ ] Dados pessoais presentes na saída bruta registrada seguem a política de retenção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Prompt diz "responda apenas em JSON" e o código faz `parse` sem tratamento de falha | Validar na fronteira, tratar erro, usar geração restrita quando possível |
| Código extrai a resposta com busca de substring ou expressão regular frouxa sobre texto livre | Usar saída estruturada e analisador com esquema |
| Esquema válido na forma, mas campos obrigatórios sempre preenchidos mesmo sem informação na entrada | Permitir ausência explícita e verificar contra a fonte |
| Campo de conclusão antes do raciocínio no esquema; respostas rasas em tarefas de cálculo | Reordenar ou separar em duas etapas |
| Laço "tente de novo" sem contador, sem erro realimentado e sem orçamento | Limite de tentativas, erro específico na mensagem, orçamento e destino de falha |
| Falha de validação engolida e substituída por valor padrão | Falhar explicitamente ou encaminhar para revisão; registrar |
| Enumeração fechada sem opção "outro" e classificação sempre confiante | Adicionar valor de escape e tratar no consumidor |
| Esquema enorme e profundamente aninhado, com alto índice de falha e compilação lenta | Dividir em chamadas menores, achatar, reduzir campos |
| Mudança de modelo ou de versão sem rodar a bateria; taxa de conformidade cai sem alarme | Fixar versão, avaliar antes de trocar, alarmar na métrica por tipo de falha |
| Restrição de formato ativada "porque é melhor" sem comparação | Comparar estruturado e livre com o mesmo prompt no conjunto de avaliação |
| Comparação entre formatos com prompts diferentes (exemplos, formato de chat, esquema informado só em um deles) | Igualar prompt e extrator de resposta; só variar o formato |
| Extrator de resposta feito por outro modelo, sem checagem, usado como verdade | Extração determinística ou extrator validado contra anotação humana |
| Modelo julga a própria saída como única validação semântica | Regras determinísticas, comparação com a fonte ou verificador independente |
| Exemplo do prompt com número de itens ou nomes diferente da tarefa real | Exemplo idêntico em estrutura ao caso de uso |
| Objeto truncado por limite de tokens aceito como completo | Detectar motivo de parada, tratar como falha recuperável |
| Esquema de saída alterado sem versão, quebrando consumidores e dados antigos | Versionar e manter compatibilidade. Ver [contratos de API](../apis-e-contratos/) |

## Exemplo agnóstico

Extração de dados de um texto de contrato com contrato de saída, validação em três níveis e reparo limitado. Pseudocódigo.

```
# 1. Contrato de saída (esquema neutro)
SCHEMA ExtracaoContrato v2:
  raciocinio:       texto curto            # só em modelo sem raciocínio nativo; antes da conclusão
  evidencias:       lista de { campo, trecho_literal }
  valor_total:      número >= 0 | nulo     # nulo = não consta no texto
  moeda:            enum { BRL, USD, EUR, outra, indeterminada }
  data_assinatura:  data ISO | nulo
  partes:           lista de texto, 1..10

# 2. Chamada, com geração restrita se o mecanismo suportar o esquema
funcao extrair(texto, tentativas_max = 2, orcamento_tokens = 6000):
    mensagens = [instrucao(SCHEMA, descricao_dos_campos, exemplo_completo), texto]
    gasto = 0; teto_saida = 1200
    para t em 1..(tentativas_max + 1):
        resp = modelo.gerar(mensagens, esquema = SCHEMA, limite_saida = teto_saida)
        gasto += resp.tokens
        se resp.motivo_parada == "recusa":            # fora do esquema; repetir igual não muda nada
            registrar(tipo = "RECUSA", tentativa = t, versao = SCHEMA.versao)
            retornar falha(erro("RECUSA", recuperavel = falso))
        se resp.motivo_parada == "limite":            # objeto truncado: não validar nem reaproveitar
            problema = erro("TRUNCADO", "saída cortada", recuperavel = (teto_saida == 1200))
            teto_saida = 2400                         # uma única ampliação
        senão:
            r = validar(resp.texto, texto)
            se r.ok: retornar sucesso(r.objeto)
            problema = r.erro
        registrar(tipo = problema.tipo, campo = problema.campo, tentativa = t, versao = SCHEMA.versao)
        se problema.recuperavel == falso ou gasto >= orcamento_tokens: parar
        se problema.tipo != "TRUNCADO":
            mensagens += [resp.texto, "Resposta rejeitada: " + problema.descricao + ". Corrija só isso."]
    retornar falha(problema)            # chamador decide: revisão humana, fallback, erro

# 3. Validação em níveis
funcao validar(bruto, texto_origem):
    obj = analisar_tolerante(bruto)                       # nível 1: sintaxe
    se obj == nulo: retornar erro("SINTAXE", recuperavel = verdadeiro)
    e = verificar_esquema(obj, SCHEMA)                    # nível 2: forma
    se e: retornar erro("FORMA", e.campo, recuperavel = verdadeiro)
    para ev em obj.evidencias:                            # nível 3: semântica
        se ev.trecho_literal nao_em texto_origem:
            retornar erro("VALOR_INVENTADO", ev.campo, recuperavel = verdadeiro)
    para campo em [valor_total, data_assinatura]:         # o valor precisa estar na evidência do próprio campo
        se obj[campo] != nulo e nenhuma_evidencia(obj.evidencias, campo, contem = obj[campo]):
            retornar erro("VALOR_SEM_EVIDENCIA", campo, recuperavel = verdadeiro)
    se obj.data_assinatura != nulo e obj.data_assinatura > hoje():
        retornar erro("REGRA_NEGOCIO", "data_assinatura", recuperavel = falso)
    retornar ok(obj)
```

Pontos do exemplo: ausência tem representação (`nulo`, `indeterminada`); a enumeração tem escape; raciocínio e evidências vêm antes da conclusão; cada valor é conferido no trecho citado para aquele campo, e o trecho, na fonte; recusa não é retentada; truncamento amplia o teto uma vez, sem anexar o parcial; o erro específico volta ao modelo; o laço tem limite de tentativas e de custo; a falha final é devolvida ao chamador em vez de virar valor padrão.

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), capítulo de engenharia de prompts e seção de amostragem e saídas estruturadas (não aberto: citado por conhecimento consolidado; página da editora devolveu acesso negado) — https://www.oreilly.com/library/view/ai-engineering/9781098166298/ — embasa: três vias para obter formato (instrução, amostragem restrita, ajuste fino), formato válido não implica conteúdo correto. A regra é confirmada pelas fontes abertas abaixo (documentação de decodificação restrita e artigo de geração guiada).

**Artigos/papers**

- Brandon T. Willard e Rémi Louf, *Efficient Guided Generation for Large Language Models* — https://arxiv.org/abs/2307.09702 — embasa: geração como transições de autômato de estados finitos sobre o vocabulário, guiada por regex e gramática livre de contexto, com pouca sobrecarga por token.
- Zhi Rui Tam et al., *Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of Large Language Models* (EMNLP 2024, trilha industrial) — https://arxiv.org/html/2408.02442v3 — embasa: efeito da restrição de formato por tipo de tarefa, ordem dos campos, etapa de conversão separada, correção por nova chamada.

**Blogs**

- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: saída estruturada como lei de Postel, asserções e validação em teste, divergência de formato entre desenvolvimento e produção, guardrails genéricos em vez de validadores complexos de forma.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: guardrails sintáticos, semânticos e de valor único, orientação estrutural na geração, regeneração após falha de validação.
- Will Kurt (dottxt), *Say What You Mean: A Response to "Let Me Speak Freely"* — https://blog.dottxt.ai/say-what-you-mean.html — embasa: crítica metodológica (prompts diferentes, esquema não informado, extrator falho) e recomendações de prompt para geração estruturada. É parte interessada (fornecedor da técnica).
- Dylan Castillo, *Structured outputs can hurt the performance of LLMs* — https://dylancastillo.co/posts/say-what-you-mean-sometimes.html — embasa: replicação independente, efeito dependente de modelo e tarefa, recomendação de medir com avaliação própria.
- vLLM, *Structured Decoding in vLLM: a gentle introduction* — https://vllm.ai/blog/struct-decode-intro — embasa: máscara sobre tokens inválidos, autômato de pilha para gramáticas, custo de compilação, suporte parcial de recursos de esquema.
- Together AI, documentação de saídas estruturadas — https://docs.together.ai/learn/structured-outputs — embasa: probabilidade zero para tokens que quebram o esquema, saída de escape em enumerações, restrição garante formato e não correção, espaço para raciocínio.

**Sites/guias de referência**

- Documentação de API de provedor (saídas estruturadas) — https://platform.claude.com/docs/en/build-with-claude/structured-outputs — embasa: recusa ou corte por limite podem quebrar a forma; conferir o motivo de parada antes de interpretar (consulta em 25 de dezembro de 2026).
- JSON Schema, *Understanding JSON Schema*, seção de objetos — https://json-schema.org/understanding-json-schema/reference/object — embasa: obrigatoriedade, propriedades extras, o que o esquema não valida (presença opcional, objeto vazio válido).
- JSON Schema, *Understanding JSON Schema*, validação condicional — https://json-schema.org/understanding-json-schema/reference/conditionals — embasa: dependências entre campos, condicional, dependência de versão do rascunho do padrão.
- JSON Schema, *Understanding JSON Schema* (índice) — https://json-schema.org/understanding-json-schema/ — embasa: tipos, enumerações, composição, anotações que não alteram a validação.
