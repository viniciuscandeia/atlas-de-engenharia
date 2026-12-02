---
assunto: engenharia-de-dados-e-analitica
topico: linhagem-de-dados
resumo: "Como capturar, modelar, armazenar e usar o grafo de origem e destino dos dados (tabela, coluna, execução) para análise de impacto, causa raiz, conformidade e depreciação, e como medir e declarar suas lacunas."
quando_ler: "ao desenhar a captura de metadados de pipelines, antes de alterar ou remover um conjunto de dados ou coluna, ao investigar dado incorreto a montante, ou ao precisar localizar onde um dado pessoal se propaga"
relacionados: [engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/21-catalogo-metadados-e-propriedade-de-dados, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, ciclo-de-vida-dos-dados, observabilidade-e-operacao, seguranca-por-design]
---
# Linhagem de dados

## Conceitos

**Linhagem de dados** é o grafo dirigido que registra de onde cada dado veio, por quais transformações passou e para onde foi. É um caso particular de **proveniência**: informação sobre as entidades, atividades e responsáveis envolvidos na produção de um dado. O vocabulário de proveniência fornece a base conceitual: uma *entidade* (o dado), uma *atividade* (o processamento que o usa e o gera) e um *agente* (quem responde pela atividade). A relação central é "gerado por / usou / derivado de".

**Modelo de metadados de linhagem (execução, tarefa, conjunto de dados).** O modelo operacional que predomina em padrões abertos tem três entidades:

- **Conjunto de dados** (*dataset*): representação abstrata de dado discreto (tabela, visão, arquivo, tópico, painel). Identificado por espaço de nomes mais nome, derivado da localização física.
- **Tarefa** (*job*): processo que consome e produz conjuntos de dados (tarefa de orquestração, consulta, modelo, extração). Identificada por nome estável dentro de um espaço de nomes.
- **Execução** (*run*): uma ocorrência da tarefa no tempo, com identificador único gerado pelo cliente e mantido em todas as atualizações de estado. Estados típicos: início, em andamento, conclusão, falha, aborto.

A correspondência com proveniência é direta: conjunto de dados = entidade; execução = atividade; tarefa = o tipo/definição da atividade; responsável/proprietário = agente.

**Facetas.** Metadado extensível anexado a execução, tarefa ou conjunto de dados, sem alterar o esquema central. Metadado estático (esquema, fonte, proprietário, localização do código e versão) vai em facetas de conjunto de dados ou tarefa; detalhe por execução (partição lida, linhas escritas, mensagem de erro, execução-pai, texto da consulta) vai em facetas da execução ou das entradas/saídas daquela execução.

**Eventos de execução versus de projeto.** Eventos de *execução* são emitidos em tempo de execução, cumulativos por identificador de execução. Estados terminais (conclusão, falha, aborto) encerram a execução. Tarefas contínuas (streaming, serviços) não têm estado terminal esperado e não podem depender dele. Eventos de *projeto* descrevem tarefa ou conjunto de dados sem execução (fonte, entradas/saídas declaradas, esquema, dono) e vêm tipicamente de compilador, CI ou ferramenta de metadados.

**Granularidades.**

| Nível | Pergunta que responde | Custo de captura |
|---|---|---|
| Sistema/aplicação | Quais sistemas trocam dados? | Baixo, em geral manual ou declarativo |
| Conjunto de dados (tabela) | Qual tabela alimenta qual? | Baixo a médio |
| Coluna (campo) | De quais colunas de origem esta coluna é calculada? | Alto: exige análise semântica da transformação |
| Execução | Qual execução, com qual versão de código e quais partições, produziu este dado? | Médio, exige emissão em tempo de execução |
| Linha/valor | Quais linhas de origem geraram esta linha? | Muito alto; só em casos de auditoria específica |

Proveniência em bancos de dados distingue **por quê** (quais dados de origem influenciaram a existência do resultado) de **onde** (de quais posições nas origens o valor foi copiado). Linhagem de coluna aproxima o "onde" no nível de esquema; linhagem de linha é o "por quê" no nível de instância.

**Dependência direta versus indireta (nível de coluna).** *Direta*: o valor de saída é calculado a partir do valor de entrada (cópia idêntica, expressão, agregação). *Indireta*: a coluna de entrada afeta quais linhas ou em que forma a saída aparece, sem compor o valor (filtro, junção, agrupamento, ordenação, janela, condicional). Indireta importa para impacto e para dado pessoal: uma coluna só usada em filtro ainda condiciona o resultado. Dependências que afetam o conjunto inteiro (ordenação global) são registradas no nível do conjunto de dados, não de cada coluna, para evitar produto cartesiano de arestas. Também se registra se a entrada foi mascarada (por exemplo, resumida por hash ou contagem), pois isso muda o risco de propagar dado sensível.

**Captura: estática versus em tempo de execução.**

- **Estática (análise de código/artefatos):** lê consultas, definições de modelos, manifestos e código sem executar. Vantagens: cobre o que *pode* rodar, funciona antes do deploy (impacto prévio), dá linhagem de coluna a baixo custo em transformações declarativas. Limites: não enxerga identificadores resolvidos só em execução (SQL dinâmico, parâmetros, modelos de texto, procedimentos armazenados, código imperativo), e aponta para código que talvez nunca execute.
- **Em tempo de execução (emissão por instrumentação):** o executor ou orquestrador emite eventos com o que *realmente* foi lido e escrito, com identificadores finais, resultado e versão. Limites: só existe depois de rodar; sistemas sem instrumentação não emitem; lacunas em código procedural dentro do banco; custo de integração por motor.
- **Pós-fato por mineração de logs de acesso:** infere quem leu e escreveu o quê a partir de logs de produção, sem cooperação dos donos dos dados. Cobre o inesperado, mas amostragem faz perder leituras/escritas e a inferência alcança poucos saltos; é aproximada por natureza.

A posição dominante é **híbrida**: estática para antecipar e dar coluna; em tempo de execução para confirmar o que ocorreu; declaração manual explícita só para o resto, rotulada como tal.

**Usos.**

1. **Análise de impacto** (a jusante): quem quebra se esta coluna mudar, for removida ou atrasar.
2. **Causa raiz** (a montante): de onde veio o valor errado; qual execução e qual versão de código o geraram.
3. **Conformidade e dados pessoais:** em quais conjuntos, colunas, relatórios e cópias um dado pessoal se propaga; apoio a pedidos de acesso, retenção e eliminação. A *classificação* e o *inventário* ficam em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); a linhagem fornece a propagação.
4. **Depreciação e custo:** conjuntos sem consumidores a jusante podem ser aposentados; os muito centrais merecem mais cuidado e frequência de processamento.
5. **Confiança e compreensão:** mostrar ao consumidor de onde vem o número do painel.

**Linhagem atravessa sistemas.** O grafo útil conecta sistemas operacionais de origem, ingestão, camadas de refinamento, transformações, camada semântica e painéis. Cada fronteira entre sistemas é onde a linhagem costuma quebrar. Sem o nó de painel/consumidor, a análise de impacto não alcança quem de fato sofre.

**Fora do escopo:** rastreamento distribuído de requisições (ver [observabilidade-e-operacao](../observabilidade-e-operacao/)); trilha de auditoria de segurança e de dados (ver [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)). Linhagem registra fluxo entre conjuntos de dados, não quem acessou o quê.

## Regras

1. **DEVE** definir, por caso de uso, a granularidade mínima antes de escolher a captura. Porque: tabela basta para dependência e propriedade; coluna é necessária para impacto de mudança de esquema e dado pessoal; execução é necessária para causa raiz e reprodutibilidade.
2. **DEVE** modelar linhagem com três entidades estáveis (conjunto de dados, tarefa, execução) e extensões por facetas. Porque: separa o que é estático do que varia por execução e permite evoluir sem quebrar consumidores.
3. **DEVE** identificar conjuntos de dados por espaço de nomes e nome canônicos derivados da localização física, e aplicar a mesma convenção em todos os produtores. Porque: nomes divergentes para o mesmo dado partem o grafo em ilhas.
4. **DEVE** gerar um identificador de execução único no início e reutilizá-lo em todos os eventos da execução; ligar execução filha à pai. Porque: eventos são cumulativos e parciais; o consumidor os reconstrói pelo identificador.
5. **DEVE** emitir o evento de falha e de aborto, não só o de conclusão. Porque: sem eles, a linhagem mostra saídas que nunca foram gravadas.
6. **DEVE** registrar, em cada aresta, a evidência de origem (estática, execução, log de banco, manual), a versão do produtor e o instante da captura. Porque: permite confiar de forma graduada e comparar declarado com observado.
7. **DEVE** registrar a versão do código (referência de repositório/versão) e a versão do conjunto de dados lido e escrito na execução. Porque: causa raiz e reprodutibilidade exigem saber qual código gerou qual versão do dado.
8. **DEVE** distinguir dependência direta de indireta na linhagem de coluna e armazenar dependências de conjunto inteiro no nível do conjunto. Porque: tratar tudo como direto subestima o impacto; replicar cada filtro em todas as colunas gera explosão de arestas.
9. **DEVE** expressar arestas entrada-saída explícitas quando uma tarefa tem várias entradas e saídas e nem toda entrada alimenta toda saída. Porque: listas planas de entradas e saídas implicam produto cartesiano.
10. **DEVE** capturar a linhagem em tempo de execução no ponto onde identificadores finais e resultado são conhecidos (integração com o motor, cliente de banco, orquestrador), não depois por inferência de texto. Porque: é o único ponto sem ambiguidade de parâmetros e modelos.
11. **DEVE** tratar a linhagem como dado com SLO próprio: medir cobertura (execuções com evento, escritas com saída confirmada, eventos aceitos pelo backend). Porque: grafo sem sinal de cobertura parece completo mesmo com metade dos eventos perdidos.
12. **DEVE** rotular passos manuais e sistemas sem instrumentação como arestas declaradas, com dono, data de revisão e prazo de reconfirmação. Porque: declaração sem dono apodrece e é lida como fato.
13. **DEVE** incluir painéis, modelos e exportações como nós consumidores. Porque: impacto que termina na última tabela não protege o usuário final.
14. **DEVE** manter valores sensíveis fora dos eventos de linhagem (parâmetros, literais, trechos de consulta com dado), preferindo identificadores resolvidos de lista permitida. Porque: o grafo é amplamente legível e vira vazamento.
15. **DEVERIA** combinar captura estática (antes do deploy, para impacto prévio e coluna) com captura em tempo de execução (para confirmar). Porque: cada uma cobre o ponto cego da outra.
16. **DEVERIA** comparar, após cada execução, arestas observadas com declaradas; observada ausente do declarado dispara alerta, declarada nunca observada entra em revisão por janela. Porque: ramos não executados não são erros, mas dependências inesperadas são mudança não revisada.
17. **DEVERIA** executar uma tarefa-canário com entradas e saídas conhecidas a cada deploy e verificar que a linhagem chega exatamente uma vez. Porque: detecta perda silenciosa de eventos e duplicação.
18. **DEVERIA** tornar o evento de linhagem idempotente (chave por execução, estado e instante) e tolerante a reordenação. Porque: transporte pode duplicar e reordenar; o grafo não pode inflar nem regredir.
19. **DEVERIA** consultar o grafo na revisão de mudança (CI) para listar consumidores a jusante e donos a notificar. Porque: impacto verificado antes do merge custa menos que incidente depois.
20. **DEVERIA** propagar rótulos de classificação (por exemplo, dado pessoal) ao longo das arestas de coluna e acusar destino sem tratamento adequado. Porque: a classificação feita na origem se perde nas cópias derivadas.
21. **EVITAR** depender só de análise estática de código em ambientes com SQL dinâmico, procedimentos armazenados ou lógica procedural. Porque: o grafo fica incompleto sem aviso.
22. **EVITAR** linhagem em nível de linha como padrão. Porque: custo de armazenamento e captura desproporcional; reserve para casos regulatórios ou de auditoria específicos.
23. **EVITAR** montar linhagem como diagrama desenhado à mão e mantido em documento. Porque: diverge do sistema real em semanas.
24. **EVITAR** tratar linhagem como trilha de auditoria de acesso. Porque: são problemas distintos; ver [seguranca-por-design](../seguranca-por-design/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uso é só impacto de nível de tabela e propriedade | Linhagem de conjunto de dados, captura em tempo de execução ou estática | Suba para coluna só se surgir caso de uso |
| Uso é mudança de coluna, dado pessoal ou métrica de painel | Linhagem de coluna, direta e indireta | Tabela com revisão manual do restante |
| Uso é causa raiz de dado incorreto | Linhagem de execução com versão de código e de dado | Linhagem de tabela mais histórico de versões de dado |
| Transformações são declarativas e parametrizadas apenas por constantes | Análise estática gera coluna; confirme por execução | Só execução |
| Há SQL dinâmico, modelos de texto ou procedimentos | Emissão em tempo de execução com identificadores finais; log de banco como reserva | Declaração manual rotulada |
| Motor de processamento sem integração de linhagem | Instrumentar envoltório/cliente ou ler log de acesso; marcar como baixa confiança | Aresta declarada com dono e revisão |
| Passo manual (planilha, arquivo enviado por pessoa) | Registrar como nó e aresta declarada, com responsável e prazo | Não esconder: tratar como lacuna conhecida |
| Ecossistema com vários motores e orquestradores | Adotar um padrão aberto de eventos e um backend único | Conversor por motor, com convenção de nomes única |
| Tarefa contínua (stream/serviço) | Eventos periódicos de estado, sem depender de terminal; linhagem por tarefa e por versão | Tratar como tarefa em lote com janelas |
| Mudança proposta em coluna ou conjunto | Consultar jusante transitivo, notificar donos, alertar por contrato ([contratos de dados](./19-contratos-de-dados.md)) | Mudança compatível documentada |
| Dado incorreto detectado | Subir a montante pelo grafo até a primeira execução ou fonte divergente, comparando com [qualidade](./16-qualidade-de-dados.md) | Verificar fontes diretas |
| Localizar dado pessoal | Partir dos nós classificados no [catálogo](./21-catalogo-metadados-e-propriedade-de-dados.md) e percorrer jusante por colunas | Busca por padrões no armazenamento, menos confiável |
| Decidir depreciar conjunto | Verificar consumidores a jusante em janela longa e acesso direto | Congelar e observar antes de remover |

> Nota (posição minoritária): parte da prática e da literatura industrial defende parsing de consultas como método principal por não exigir instrumentação; a posição dominante em padrões abertos é emitir eventos em tempo de execução, usando análise estática como complemento. Ferramentas de parsing relatam precisão menor em bases legadas com código misto; o número citado em fonte de blog é anedótico, não é benchmark.

> Nota (posição minoritária): sistemas pós-fato, que catalogam sem cooperação dos donos, defendem aceitar certeza incompleta e inferir por logs amostrados em vez de exigir instrumentação universal.

## Checklist

**Ao planejar**

- [ ] Casos de uso listados (impacto, causa raiz, conformidade, depreciação, confiança) e granularidade mínima definida para cada.
- [ ] Convenção canônica de nomes de conjuntos de dados e de tarefas, igual em todos os produtores.
- [ ] Estratégia de captura por motor e orquestrador: estática, execução, log, declarada.
- [ ] Inventário de sistemas sem instrumentação e de passos manuais, com dono.
- [ ] Consumidores finais (painéis, modelos, exportações) incluídos como nós.
- [ ] Armazenamento do grafo, retenção do histórico e consultas de percurso a montante e a jusante definidos.
- [ ] SLO de cobertura e tarefa-canário planejados.
- [ ] Regra para valores sensíveis nos eventos.
- [ ] Integração com catálogo, classificação e contratos definida.

**Ao revisar**

- [ ] Toda execução emite início e estado terminal (conclusão, falha ou aborto).
- [ ] Identificador de execução e execução-pai presentes; versões de código e de dado registradas.
- [ ] Arestas de coluna distinguem direta e indireta; dependências globais no nível do conjunto.
- [ ] Tarefas multi-saída declaram arestas entrada-saída explícitas.
- [ ] Cada aresta tem evidência, versão do produtor e instante.
- [ ] Arestas declaradas têm dono e data de revisão.
- [ ] Alerta para aresta observada fora do declarado.
- [ ] Métricas de cobertura publicadas e canário verde.
- [ ] Nenhum literal sensível nos eventos.
- [ ] Mudanças de esquema consultam o jusante antes do merge.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Grafo desenhado em documento ou diagrama manual | Gerar o grafo dos eventos e dos artefatos; documento só aponta para ele |
| Linhagem só de tabela, mas pedidos de impacto são por coluna | Subir para coluna onde há demanda, mantendo tabela como base |
| Todas as colunas de saída ligadas a todas as de entrada | Separar dependência de conjunto, usar arestas explícitas |
| Evento só de conclusão; saídas aparecem mesmo após falha | Emitir falha e aborto; marcar execução e saída como não confirmadas |
| Mesmo dado com dois nomes em sistemas diferentes | Convenção canônica e tabela de equivalência de nomes |
| Grafo "perfeito" que ignora planilhas, cargas manuais e exportações | Nós e arestas declaradas com dono; marcar a lacuna |
| Linhagem estática única em código com SQL dinâmico | Emissão em tempo de execução e comparação declarado × observado |
| Ninguém sabe quantos eventos se perdem | Métricas de cobertura e canário por deploy |
| Aresta declarada há anos sem revisão | Prazo de reconfirmação; expirar ou rebaixar a confiança |
| Parâmetros e literais de consulta nos eventos | Identificadores de lista permitida; mascarar |
| Análise de impacto termina na última tabela | Incluir painéis, modelos e consumidores externos |
| Remoção de coluna sem consultar jusante | Verificação de impacto no CI e notificação de donos |
| Linhagem confundida com auditoria de acesso | Separar: linhagem é fluxo entre dados; auditoria é quem acessou |
| Linhagem de linha para tudo | Restringir a conjuntos regulados ou de investigação |

## Exemplo agnóstico

Evento de execução (pseudoformato neutro), tarefa que lê duas tabelas e escreve uma, com linhagem de coluna:

```
evento:
  tipo: conclusao
  instante: 2026-03-01T04:12:09Z
  execucao: { id: "r-018f...", pai: { tarefa: "orquestrador/diario", execucao: "r-018e..." } }
  tarefa:   { espaco: "pipeline-vendas", nome: "monta_receita_diaria",
              codigo: { repositorio: "vendas-dados", versao: "a1b2c3d" } }
  entradas:
    - { espaco: "dw", nome: "pedidos",  versao: "snap-1042", esquema: [pedido_id, cliente_id, valor, data, status] }
    - { espaco: "dw", nome: "clientes", versao: "snap-877",  esquema: [cliente_id, nome, regiao] }
  saidas:
    - espaco: "dw"
      nome: "receita_diaria"
      versao: "snap-1043"
      linhagem_coluna:
        receita:
          - { de: "pedidos.valor",       tipo: direta,   subtipo: agregacao }
          - { de: "pedidos.status",      tipo: indireta, subtipo: filtro }
        regiao:
          - { de: "clientes.regiao",     tipo: direta,   subtipo: identidade }
          - { de: "pedidos.cliente_id",  tipo: indireta, subtipo: juncao }
        dia:
          - { de: "pedidos.data",        tipo: direta,   subtipo: transformacao }
      linhagem_conjunto:
        - { de: "pedidos.data", tipo: indireta, subtipo: ordenacao }
  evidencia: { origem: "execucao", produtor: "integracao-motor/2.4", cobertura: "completa" }
```

Análise de impacto antes de mudar `clientes.regiao` (percurso a jusante por arestas de coluna, com profundidade limitada e consumidores como nós):

```
funcao impacto(coluna, max_saltos):
  visitados = {}; fila = [(coluna, 0)]; resultado = []
  enquanto fila:
    (c, d) = fila.pop()
    se c em visitados ou d > max_saltos: continuar
    visitados.add(c)
    para aresta em grafo.saidas_de(c):          # arestas diretas e indiretas
      resultado.add({alvo: aresta.alvo, tipo: aresta.tipo, evidencia: aresta.evidencia,
                     dono: dono_de(aresta.alvo)})
      fila.push((aresta.alvo, d + 1))
  retornar agrupar_por_dono(resultado), destacando evidencia != "execucao"
```

O relatório destaca arestas de evidência manual ou estática como "impacto possível, não confirmado", e notifica os donos dos nós alcançados, inclusive painéis.

Causa raiz: partir do valor incorreto em `receita_diaria`, obter a execução que produziu a versão `snap-1043` e a versão de código `a1b2c3d`, e subir pelas entradas versionadas (`snap-1042`, `snap-877`) até a primeira execução ou fonte cuja qualidade verificada falha.

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, capítulo sobre gestão de dados / correntes subjacentes (linhagem como registro de trilha dos dados) — https://www.google.com/books/feeds/volumes?q=%22data+lineage%22+%22Fundamentals+of+Data+Engineering%22 — embasa: definição de linhagem como registro de uma trilha do dado (somente metadados de catálogo e trecho curto abertos; texto do capítulo não aberto: citado por conhecimento consolidado; as regras de uso derivam das demais fontes abertas)
- Barr Moses, Lior Gavish e Molly Vorwerck, *Data Quality Fundamentals*, capítulo 7 (Building End-to-End Lineage) — não aberto: citado por conhecimento consolidado (a página da editora retornou acesso negado; confirmado apenas pelo resultado de busca) — embasa: uso de linhagem para impacto e causa raiz; ver também as fontes abertas abaixo

**Artigos/papers**

- Alon Halevy et al., *Goods: Organizing Google's Datasets*, SIGMOD 2016 — https://research.google/pubs/goods-organizing-googles-datasets/ — embasa: catálogo pós-fato com metadados e proveniência entre conjuntos de dados
- Peter Buneman, Sanjeev Khanna e Wang-Chiew Tan, *Why and Where: A Characterization of Data Provenance*, ICDT 2001 — não aberto (acesso negado ao repositório; resumo conhecido por resultado de busca) — embasa: distinção entre proveniência "por quê" e "onde"

**Blogs**

- Adrian Colyer, *Goods: organizing Google's datasets* — https://blog.acolyer.org/2016/07/12/goods-organizing-googles-datasets/ — embasa: proveniência inferida de logs amostrados, poucos saltos, usos (fluxo entre equipes, causa de problemas, efeito de mudanças, centralidade) e limites de certeza
- *How to Capture Runtime Data Lineage for Dynamic SQL That Static Parsers Miss*, OneUptime — https://oneuptime.com/blog/post/2026-09-07-runtime-lineage-dynamic-sql/view — embasa: limites da análise estática, captura onde os identificadores são resolvidos, campo de evidência, métricas de cobertura, canário e comparação declarado × observado

**Sites/guias de referência**

- OpenLineage, modelo de objetos — https://openlineage.io/docs/spec/object-model — embasa: entidades conjunto de dados, tarefa e execução, facetas, eventos de execução e de projeto
- OpenLineage, ciclo de vida da execução — https://openlineage.io/docs/spec/run-cycle — embasa: estados (início, em andamento, conclusão, aborto, falha, outro), eventos cumulativos, estados terminais, tarefas em lote versus contínuas
- OpenLineage, faceta de linhagem de coluna — https://openlineage.io/docs/spec/facets/dataset-facets/column_lineage_facet — embasa: dependência direta e indireta, subtipos, mascaramento, dependências no nível do conjunto
- W3C, PROV-DM — https://www.w3.org/TR/prov-dm/ — embasa: entidade, atividade, agente e relações de uso, geração e derivação
- W3C, PROV Overview — https://www.w3.org/TR/prov-overview/ — embasa: definição de proveniência
