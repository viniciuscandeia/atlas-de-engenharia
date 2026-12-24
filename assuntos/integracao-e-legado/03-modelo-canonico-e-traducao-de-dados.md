---
assunto: integracao-e-legado
topico: modelo-canonico-e-traducao-de-dados
resumo: "Como traduzir dados entre sistemas com modelos diferentes: ponto a ponto versus modelo canônico, tabelas de correspondência de identificadores, tratamento de enumerações e campos desconhecidos, perda semântica e versionamento dos mapeamentos."
quando_ler: "ao integrar dois ou mais sistemas com modelos de dados distintos, ao decidir se cria um formato comum de mensagens, ou ao desenhar o mapeamento de identificadores, enumerações e campos entre sistemas"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, apis-e-contratos, erros-e-validacao, tempo-dinheiro-e-identificadores, engenharia-de-dados-e-analitica]
---
# Modelo canônico e tradução de dados entre sistemas

## Conceitos

**Tradução de dados** é a conversão de uma representação de informação do modelo de um sistema para o modelo de outro. Ocorre em quatro níveis, e erros costumam estar no nível que ninguém mapeou explicitamente:

1. **Transporte e codificação**: protocolo, codificação de caracteres, serialização (texto delimitado, documento hierárquico, binário).
2. **Formato**: nomes de campos, tipos, separadores, formato de data e de número.
3. **Estrutura**: aninhamento, cardinalidade (um endereço versus lista), granularidade (pedido com itens versus itens soltos).
4. **Semântica**: o que o dado significa (o "status ativo" de um sistema pode ser "não bloqueado" no outro; "cliente" pode ser pessoa, conta ou contrato).

Os níveis 1 a 3 são mecânicos e automatizáveis. O nível 4 exige decisão de negócio e é onde ocorre perda de informação.

**Tradutor** (message translator): componente que converte dados de um formato para outro, posicionado entre dois sistemas ou entre etapas de um fluxo. É o bloco básico; todo o restante do tópico trata de onde colocá-lo e quantos criar.

**Tradução ponto a ponto**: cada par de sistemas que conversa tem seu próprio tradutor, em uma ou duas direções. Para *n* sistemas totalmente conectados, o número de tradutores cresce com *n*·(*n*−1) (um por direção).

**Modelo canônico** (canonical data model): um formato de dados comum, que nenhum sistema participante possui. Cada sistema traduz entre o seu modelo interno e o canônico; adicionar um sistema exige apenas um tradutor (duas direções), independentemente de quantos já existam. Troca-se crescimento quadrático de tradutores por crescimento linear, ao custo de projetar, publicar e governar o formato comum.

Pontos de equilíbrio por contagem de tradutores unidirecionais, conforme o catálogo de padrões de integração: com 2 aplicações, ponto a ponto precisa de 2 tradutores e o canônico de 4; com 3, ambos precisam de 6; com 6, são 30 contra 12. Abaixo de 3 sistemas o canônico é custo puro; a partir de 4 a 5 passa a compensar em contagem, mas só compensa de fato se a governança do modelo for sustentável (ver Decisões).

**Normalizador** (normalizer): variante em que várias origens enviam mensagens semanticamente equivalentes em formatos diferentes; um roteador detecta o tipo da mensagem e a envia ao tradutor específico daquele tipo, e todas as saídas convergem para um formato único. Útil quando muitos parceiros externos enviam o mesmo conteúdo em formatos próprios e você não controla nenhum deles.

**Linguagem publicada** (published language): modelo de intercâmbio bem documentado e independente dos modelos internos de qualquer lado, usado como meio comum entre contextos. É a forma disciplinada de modelo canônico: nasce para a conversa entre contextos, não para ser o modelo interno de ninguém. Se um dos modelos internos serve de linguagem de intercâmbio, ele congela, porque deixa de poder evoluir sem quebrar os demais.

**Modelos canônicos múltiplos**: em vez de um modelo corporativo único e abrangente, vários modelos canônicos pequenos, possivelmente sobrepostos, cada um cobrindo apenas o que os sistemas realmente trocam. As partes sobrepostas entre modelos exigem tradução entre eles, mas cada modelo é pequeno o bastante para ser compreendido e governado. Um modelo único para a empresa inteira tende a ser grande, abstrato ou ambos, e poucas pessoas conseguem construí-lo bem.

**Leitor tolerante** (tolerant reader): consumidor que extrai apenas os campos de que precisa, ignora o restante e assume o mínimo possível sobre a estrutura. Permite que o provedor evolua sem quebrar o consumidor. Aplica-se na borda de leitura de qualquer tradutor.

**Tabela de correspondência de identificadores** (cross-reference): tabela que associa, para um mesmo objeto do mundo real, o identificador em cada sistema e, opcionalmente, uma chave comum. Exemplo: cliente `C-1001` no CRM equivale a `88217` no faturamento. Duas variantes:

- **Com chave canônica**: uma coluna de chave comum, gerada pela integração, mais uma linha por (sistema, identificador nativo). Traduzir A→B passa pela chave comum. Escala para *n* sistemas sem aumentar o número de colunas.
- **Pareada**: uma coluna por sistema, uma linha por objeto. Mais simples para 2 ou 3 sistemas; adicionar sistema exige alterar o esquema.

**Mapa de valores** (value map, de-para de domínio): tabela de tradução de valores enumerados (`US`→`USA`, status `A`→`ATIVO`). Diferença para a tabela de identificadores: o mapa de valores é conhecimento estável, versionado com o código; a tabela de identificadores é dado operacional, preenchida em tempo de execução conforme objetos são criados nos sistemas.

**Perda semântica**: informação do modelo de origem que não tem lugar no modelo de destino (campo sem equivalente, enumeração mais granular, precisão menor) ou significado que muda na conversão. Pode ser deliberada (decisão documentada) ou acidental (descoberta tarde, em produção).

## Regras

1. **DEVE** tratar a tradução como componente próprio, isolado da lógica de negócio de cada sistema: um módulo por sistema externo (ou por par), com entrada e saída em modelos explícitos. Porque: tradução espalhada pela lógica de negócio faz o modelo de um sistema vazar para o outro e torna a mudança em um lado uma mudança em todos.
2. **DEVE** manter a tradução na borda do sistema que está do lado "consumidor" do contrato, ou em um componente de integração dedicado, nunca dentro do sistema de origem quando você não o controla. Porque: o dono do modelo é quem sabe o que a tradução significa; traduzir no domínio alheio acopla você a decisões internas dele.
3. **DEVE** explicitar o mapeamento campo a campo em artefato legível por humanos (tabela de mapeamento: campo de origem, campo de destino, regra, perda aceita, dono da decisão). Porque: o nível semântico é decisão de negócio e precisa de revisão por quem entende o domínio, não só por quem escreve o código.
4. **DEVE** escolher a estratégia de tradução pelo número de sistemas e pela capacidade de governança, não por preferência de padrão (ver Decisões). Porque: modelo canônico em 2 sistemas é custo sem retorno; ponto a ponto em 8 sistemas é explosão de tradutores.
5. **DEVE** restringir o modelo canônico ao que é efetivamente trocado entre sistemas, derivado de integrações reais, não de um levantamento abrangente do domínio. Porque: modelos canônicos corporativos "completos" nunca terminam, são abstratos demais para uso e viram gargalo político.
6. **DEVE** versionar o modelo canônico e cada mapeamento, e tratar mudanças no canônico com as mesmas regras de compatibilidade de uma API pública (apenas adições opcionais em versão compatível; remoção ou mudança de significado em versão nova). Porque: o modelo canônico é um contrato com *n* consumidores; quebra nele quebra todos de uma vez. Compatibilidade de esquema em si: ver [apis-e-contratos](../apis-e-contratos/).
7. **DEVE** ter no modelo canônico um dono nomeado e um processo leve de mudança (proposta, revisão por consumidores afetados, prazo). Porque: modelo que ninguém possui acumula campos de uso único até virar a união de todos os sistemas.
8. **DEVE** manter, para cada identificador externo, a correspondência em tabela persistente e transacional, com chave única por (sistema, identificador nativo), e gravá-la na mesma transação (ou com a mesma garantia de atomicidade) que cria ou vincula o objeto. Porque: objeto criado no destino sem a correspondência registrada gera duplicata na próxima sincronização.
9. **DEVE** tratar o identificador externo como opaco: armazenar como texto, sem interpretar, sem truncar, sem converter para número, preservando zeros à esquerda e caixa. Porque: o formato do identificador pertence ao outro sistema e pode mudar. Identificadores como tipos próprios: ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
10. **DEVE** definir, para toda enumeração mapeada, um valor de destino para "valor desconhecido" e um comportamento para valores novos: registrar, preservar o valor original e sinalizar, sem falhar o lote inteiro e sem escolher um valor existente arbitrariamente. Porque: o outro sistema adiciona valores sem avisar; mapear o desconhecido para um valor válido corrompe o significado em silêncio.
11. **DEVE** ler do sistema externo como leitor tolerante: ignorar campos desconhecidos, não depender de ordem de campos, não gerar código rígido a partir do esquema do parceiro para o fluxo principal de dados, isolar a leitura em um ponto único que produz um objeto interno estável. Porque: provedores adicionam campos; o consumidor que rejeita o que não conhece quebra em mudança compatível.
12. **DEVE** preservar o que não consegue mapear, em vez de descartar: guardar a mensagem original (ou o campo bruto) junto ao resultado traduzido, ou em área de retenção ligada pelo identificador de correlação. Porque: sem o original não é possível reprocessar quando o mapeamento melhora, nem auditar a perda.
13. **DEVE** registrar perda de informação como evento observável: contador e registro por regra de mapeamento que descartou, truncou, arredondou ou aproximou um valor, com identificador do registro e valor original. Porque: perda aceita em desenho ainda precisa ser mensurável; sem isso, não se sabe se a premissa "raro" continua verdadeira.
14. **DEVE** diferenciar valor ausente de valor nulo de valor vazio de valor padrão na tradução, e documentar o que cada um significa em cada lado. Porque: "campo não enviado" (não alterar), "campo enviado nulo" (limpar) e "texto vazio" têm efeitos distintos em atualização parcial; colapsá-los apaga dados ou deixa dados obsoletos.
15. **DEVE** normalizar codificação e formato de forma explícita no ponto de entrada: codificação de caracteres declarada e validada, normalização de texto consistente (por exemplo, uma única forma de composição Unicode), espaços de borda, tamanho e precisão numérica. Porque: dois sistemas "iguais" divergem em acentuação, quebra de linha e arredondamento, e a divergência só aparece em comparação ou chave de busca. Tipos de data e moeda: ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
16. **DEVERIA** fazer a tradução ser função pura e determinística de (entrada, versão do mapeamento, tabelas de apoio), separando a parte pura da parte que consulta correspondências. Porque: função pura é testável sem infraestrutura e reexecutável para reprocessamento.
17. **DEVERIA** testar a tradução com casos de ouro: pares (entrada de um sistema, saída esperada no outro) versionados com o código, cobrindo cada regra, valores nulos, ausentes, desconhecidos, extremos de tamanho e caracteres especiais; e teste de ida e volta (A→canônico→A) para medir perda. Porque: o teste de ida e volta é a forma mais barata de revelar perda semântica.
18. **DEVERIA** gerar ou validar o mapeamento a partir de uma única fonte declarativa quando houver muitas regras simples (tabela campo-a-campo), mantendo código à mão para regras com lógica. Porque: reduz divergência entre documentação e implementação.
19. **DEVERIA** compartilhar com o provedor externo o seu leitor e os casos de ouro, quando o relacionamento permitir. Porque: o provedor passa a detectar mudança que quebraria você antes de publicá-la (contratos dirigidos pelo consumidor).
20. **EVITAR** modelo canônico como modelo interno de domínio de qualquer sistema. Porque: o canônico é intersecção negociada; o modelo interno é feito para as regras do próprio contexto. Usar um como outro empobrece o domínio e engessa o canônico.
21. **EVITAR** que o modelo canônico seja a união de todos os campos de todos os sistemas. Porque: gera mensagens enormes, majoritariamente vazias, e acopla todos a campos que só um usa. Campos de uso único ficam em extensão opcional claramente rotulada ou fora do canônico.
22. **EVITAR** traduzir identificadores por regra de formatação (prefixo, subtração, hash) no lugar de tabela de correspondência. Porque: a regra funciona até o primeiro objeto migrado, mesclado ou recriado no outro sistema.
23. **EVITAR** corrigir dado dentro do tradutor de forma silenciosa (trocar valor inválido por padrão, truncar texto longo sem registro). Porque: correção silenciosa esconde defeito na origem; o que não é traduzível deve ser rejeitado, quarentenado ou marcado. Validação de forma e semântica: ver [erros-e-validacao](../erros-e-validacao/).
24. **EVITAR** duplicar a lógica de tradução do mesmo par em vários consumidores. Porque: cada cópia diverge; centralize em um componente ou biblioteca única com versão.
25. **DEVE**, antes de ligar a sincronização entre sistemas que já têm dados, carregar a correspondência dos objetos preexistentes por chave natural validada (documento, e-mail verificado). Casamento único vincula; mais de um candidato, ou chave natural ausente, vai para fila manual; só se cria no destino o que a carga comprovou não existir lá. Porque: sem o pareamento inicial, todo objeto que já existia nos dois lados é criado de novo no primeiro dia (carga em [coexistência e migração](./16-coexistencia-e-migracao-de-dados-do-legado.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dois ou três sistemas, estáveis, sem previsão de novos | Tradução ponto a ponto, um tradutor por direção, isolado em módulo próprio | Avalie modelo canônico restrito se houver previsão de crescimento |
| Quatro ou mais sistemas que trocam as mesmas entidades, ou muitos parceiros externos enviando o mesmo conteúdo | Modelo canônico pequeno, só do que é trocado, com dono e versionamento | Se não há dono nem capacidade de governar, fique em ponto a ponto e aceite o custo linear por par |
| Muitos produtores externos, cada um com formato próprio, que você não controla | Normalizador: detecção de tipo, um tradutor por tipo, saída em formato único | Se são poucos e estáveis, tradução direta em cada borda |
| Um sistema tem modelo confuso ou legado que você não quer replicar | Isole com camada anticorrupção e traduza para o modelo do seu contexto ([04](./04-camada-anticorrupcao.md)) | Se o modelo do outro é bom e a equipe coopera, pode adotá-lo (conformista) e dispensar a tradução |
| Um serviço é consumido por muitos clientes | Publique um protocolo aberto (linguagem publicada) e deixe cada cliente traduzir para o seu modelo | Se um cliente tem necessidade idiossincrática, tradutor específico dele sem poluir o protocolo comum |
| Existem vários domínios com vocabulário diferente (vendas, logística, fiscal) | Modelos canônicos múltiplos, um por fronteira de troca, com tradução entre as sobreposições | Modelo corporativo único só se um grupo com autoridade real o mantém e o escopo é pequeno |
| Objeto existe em dois ou mais sistemas e precisa ser vinculado | Tabela de correspondência de identificadores, com chave comum a partir do terceiro sistema | Chave natural estável e confiável compartilhada por todos pode dispensar a tabela, mas confirme antes que não é reutilizada nem reformatada |
| Valores enumerados estáveis (países, unidades, tipos de documento) | Mapa de valores versionado com o código | Valores que mudam com frequência ou por tenant: tabela em dado, com interface de manutenção e auditoria |
| O outro lado adiciona valores de enumeração com frequência | Valor "desconhecido" no destino, preservação do original e alerta | Se o destino exige um valor fechado, rejeite para quarentena e trate manualmente |
| O mapeamento perde informação | Decida e registre: aceitar a perda, estender o destino, ou guardar o bruto em área auxiliar | Se a informação é obrigatória por lei ou regra de negócio, a integração não pode prosseguir até haver destino para ela |
| O sistema externo muda formato com frequência | Leitor tolerante, casos de ouro compartilhados e alerta de campo novo ou ausente | Se a mudança é rara e anunciada, validação estrita com versão de esquema pode bastar |
| O mapeamento precisa de dados de outro sistema para completar (enriquecimento) | Etapa de enriquecimento separada da tradução, com tratamento explícito de falha da consulta | Se o dado extra é opcional, traduza sem ele e marque como incompleto |
| Dados de entrada precisam virar análise (limpeza, deduplicação de entidades) | Fora deste tópico; veja [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/) | Mantenha aqui apenas a tradução operacional entre sistemas |

> Nota (posição minoritária): parte da literatura de integração e de arquitetura corporativa defende um modelo de dados corporativo único como fundação sólida, e muitos modeladores de dados resistem a modelos múltiplos. A posição dominante na prática e aqui adotada é que o modelo único não escala em governança e que modelos pequenos, derivados das integrações reais, são preferíveis. Um modelo corporativo único é defensável quando o escopo é estreito (um domínio regulado com padrão setorial já existente) e há uma autoridade com poder de impor mudanças.

> Nota (posição minoritária): há quem prefira que cada consumidor leia o formato do produtor diretamente (conformista) e traduza sozinho, sem canônico, mesmo com muitos sistemas, aceitando duplicação para evitar o ponto único de governança. Funciona quando os consumidores são poucos e o produtor é estável e bem documentado.

## Checklist

**Ao planejar**

- [ ] Listei os sistemas envolvidos, a direção de cada fluxo e as entidades trocadas.
- [ ] Contei quantos tradutores cada estratégia (ponto a ponto, canônico) exige hoje e em dois anos.
- [ ] Defini dono, processo de mudança e política de versão do modelo canônico, se houver um.
- [ ] Produzi a tabela de mapeamento campo a campo e a revisei com quem entende a semântica de negócio de cada lado.
- [ ] Para cada campo sem equivalente exato, registrei a decisão: perda aceita, extensão ou guarda do bruto.
- [ ] Defini o tratamento de valores ausentes, nulos, vazios, desconhecidos e fora de faixa.
- [ ] Defini onde mora a tabela de correspondência de identificadores, quem a escreve, e como se trata objeto mesclado, apagado ou recriado.
- [ ] Defini a codificação de caracteres, a normalização de texto e os limites de tamanho e precisão em cada lado.
- [ ] Defini onde a tradução executa (borda do consumidor ou componente dedicado) e como reprocessar mensagens antigas.
- [ ] Planejei os casos de ouro e o teste de ida e volta.

**Ao revisar**

- [ ] A tradução está isolada da lógica de negócio e existe uma única implementação por par ou por canônico.
- [ ] Enumerações têm destino para valor desconhecido; nenhum `default` mapeia o desconhecido para valor válido.
- [ ] A leitura ignora campos desconhecidos e não quebra com campo novo ou ordem diferente.
- [ ] Identificadores externos são guardados como texto opaco, com chave única (sistema, identificador).
- [ ] A criação do objeto e do registro de correspondência é atômica, ou a reexecução é idempotente.
- [ ] Perdas (truncamento, arredondamento, descarte) geram registro e métrica, não apenas comentário no código.
- [ ] O original da mensagem é recuperável a partir do resultado traduzido.
- [ ] Mapeamentos e modelo canônico têm versão, e a versão usada fica registrada no resultado.
- [ ] Os testes cobrem nulo, ausente, vazio, desconhecido, acentuação e tamanhos limite.
- [ ] O modelo canônico contém só campos usados por pelo menos duas integrações, ou extensão rotulada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| O "modelo canônico" tem centenas de campos, a maioria nula em cada mensagem | Reduzir ao que é trocado por pelo menos dois sistemas; mover o resto para extensão ou remover |
| Cada mudança no canônico exige reunião com todos os times e demora semanas | Dividir em modelos menores por fronteira de troca; dar dono e prazo de revisão; permitir adições compatíveis sem reunião |
| O canônico é uma cópia do modelo interno do sistema mais antigo ou mais importante | Redesenhar como intersecção negociada; o sistema dominante também passa a traduzir |
| Dois sistemas, um canônico no meio, com quatro tradutores | Voltar a tradução direta enquanto não houver terceiro sistema |
| Tradução com condicionais por sistema espalhadas pelo código de negócio (`se origem == X`) | Extrair um tradutor por sistema; o negócio só vê o modelo interno |
| Identificador do outro sistema convertido por prefixo, concatenação ou número inteiro | Tabela de correspondência persistente; identificador opaco |
| Registros duplicados no destino após reexecução da sincronização | Gravar a correspondência atomicamente com a criação, usar chave de idempotência e consultar a tabela antes de criar |
| Enumeração nova no outro sistema aparece como valor errado no destino sem erro nenhum | Valor "desconhecido" explícito, alerta de valor novo, quarentena |
| Parser gerado do esquema do parceiro quebra quando ele adiciona um campo | Leitor tolerante escrito à mão no ponto de leitura, com objeto interno estável |
| Campo longo truncado, número arredondado ou texto sem acento sem que ninguém saiba | Registrar perda por regra, medir a taxa, ajustar o destino ou rejeitar |
| Atualização parcial apaga campos porque "ausente" virou "nulo" | Distinguir ausente de nulo no modelo traduzido; só limpar campo com nulo explícito |
| Texto com acentos diferentes não casa em busca ou chave (formas de composição distintas) | Normalizar codificação e forma de composição na entrada |
| A mesma tradução existe em três serviços, com resultados diferentes | Centralizar em um módulo ou serviço versionado |
| Mapeamento alterado em produção sem versão; dados antigos e novos misturados | Versionar mapeamentos, gravar a versão no resultado, planejar reprocessamento |
| Não há como saber o que o sistema de origem enviou originalmente | Guardar o bruto (ou referência a ele) com a correlação |
| Tabela de de-para de valores editada direto no banco de produção, sem histórico | Dado de referência versionado, com autoria e data de vigência |

## Exemplo agnóstico

Cenário: três sistemas (CRM, faturamento, logística) trocam "cliente". Modelo canônico pequeno `ClienteCanonico v2`, só com o que é trocado.

```text
# Tabela de correspondência (chave canônica)
tabela correspondencia_cliente
  chave_canonica   texto   -- gerada pela integração
  sistema          texto   -- 'crm' | 'faturamento' | 'logistica'
  id_nativo        texto   -- opaco, nunca convertido
  chave_natural    texto   -- normalizada e validada; usada só para parear
  atualizado_em    instante
  unico(sistema, id_nativo)

# Mapa de valores versionado com o código (v3)
mapa situacao_cliente:
  crm.'A'        -> canonico.ATIVO
  crm.'B'        -> canonico.BLOQUEADO
  crm.'X'        -> canonico.INATIVO
  *              -> canonico.DESCONHECIDO   # nunca um valor "parecido"

# Resolve a chave antes de traduzir. A carga inicial passa todos os objetos preexistentes por aqui
# e termina antes de a sincronização ligar.
funcao resolver_chave(sistema, id_nativo, chave_natural):
  transacao, em série por chave_natural:           # duas mensagens do mesmo cliente não criam duas chaves
      chave = correspondencia.buscar(sistema, id_nativo)
      se chave existe: retornar chave
      se chave_natural ausente ou inválida: retornar fila_manual(sistema, id_nativo)
      candidatos = chaves canônicas já vinculadas a essa chave_natural
      se mais de um, ou o candidato já tem outro id neste sistema: retornar fila_manual(sistema, id_nativo)
      chave = o candidato único, ou uma nova se não há nenhum
      correspondencia.vincular(chave, sistema, id_nativo, chave_natural)   # unico(sistema, id_nativo)
      retornar chave
# fila_manual devolve PENDENTE: a mensagem espera a decisão, não segue sem chave

# Tradutor CRM -> canônico (função pura; a chave já vem resolvida)
funcao traduzir_crm_para_canonico(msg, chave):
  # leitura tolerante: só os campos usados
  nome     = normalizar_texto(msg.pegar('nome'))
  situacao = msg.pegar('situacao')
  telefone = msg.pegar_opcional('telefone')   # ausente != nulo != vazio

  perdas = []

  se situacao nao esta em mapa situacao_cliente.chaves:
      perdas.adicionar(regra='situacao', original=situacao, motivo='valor_novo')

  se tamanho(nome) > LIMITE_NOME_CANONICO:
      perdas.adicionar(regra='nome', original=nome, motivo='truncado')
      nome = cortar(nome, LIMITE_NOME_CANONICO)

  canonico = ClienteCanonico(
      versao        = 2,
      chave         = chave,
      nome          = nome,
      situacao      = mapa_situacao_cliente(situacao),
      telefone      = Ausente se telefone e ausente
                      senao Nulo se telefone e nulo
                      senao Valor(telefone),
      origem        = { sistema:'crm', versao_mapeamento:'crm->c2 v3',
                        referencia_bruto: guardar_bruto(msg) }
  )
  retornar (canonico, perdas)

# Registro de perdas: métrica e evento por regra, não só log
para p em perdas:
    registrar_evento('perda_traducao', regra=p.regra, motivo=p.motivo,
                     chave=chave, original=p.original)
    incrementar_contador('perda_traducao', regra=p.regra)

# Casos de ouro (versionados junto ao código)
caso: crm{id:'0042', nome:'José', situacao:'Z'}
  espera: canonico{situacao:DESCONHECIDO, nome:'José'} + perda(situacao,valor_novo)
caso: crm{id:'0042', nome:'José', telefone:nulo}
  espera: canonico.telefone == Nulo   # diferente de Ausente
teste ida-e-volta: crm -> canonico -> crm
  falha se algum campo muda sem perda registrada
```

O tradutor canônico → faturamento é o espelho: consulta `correspondencia_cliente` por `(chave, 'faturamento')`; se não existe, procura o cliente no faturamento pela chave natural. Achou um, vincula; achou mais de um, fila manual; não achou, cria com a chave canônica como chave de idempotência e grava a correspondência com o identificador devolvido. Repetir após queda entre a criação e a gravação não cria outro. Ao evoluir o canônico para v3 com campo opcional novo, os tradutores v2 continuam válidos porque leem de forma tolerante e ignoram o campo desconhecido.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo de transformação de mensagens (Message Translator, Normalizer, Canonical Data Model, Content Enricher, Content Filter, Envelope Wrapper, Claim Check) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ — embasa: catálogo de transformação, contagem de tradutores no canônico, normalizador. (Página oficial do catálogo do livro; o texto integral do capítulo não foi aberto, apenas as páginas oficiais de cada padrão listadas em Sites.)
- Eric Evans, *Domain-Driven Design*, capítulo de contextos delimitados e integração (Anticorruption Layer, Open Host Service, Published Language, Context Map) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: linguagem publicada como meio comum, risco de congelar um modelo interno como linguagem de intercâmbio, camada de tradução defensiva. (Referência resumida oficial do autor, não o livro completo.)

**Artigos/papers**

- Gregor Hohpe e Bobby Woolf, página do padrão Correlation Identifier — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CorrelationIdentifier.html — embasa: ligar resposta e original por um identificador de correlação, base para vincular o resultado traduzido ao bruto.

**Blogs**

- Martin Fowler, "Tolerant Reader" — https://martinfowler.com/bliki/TolerantReader.html — embasa: leitura que extrai só o necessário, ignora o desconhecido, centraliza o parse e evita código gerado rígido a partir de esquema.
- Martin Fowler, "Multiple Canonical Models" — https://martinfowler.com/bliki/MultipleCanonicalModels.html — embasa: modelos canônicos múltiplos e pequenos em vez de modelo corporativo único; tradução nas sobreposições; posição minoritária dos modeladores de dados.

**Sites/guias de referência**

- enterpriseintegrationpatterns.com, "Canonical Data Model" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CanonicalDataModel.html — embasa: definição, custo, tabela de contagem de tradutores.
- enterpriseintegrationpatterns.com, "Message Translator" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageTranslator.html — embasa: tradutor como filtro entre sistemas, analogia com adaptador. (A página aberta estava truncada; a divisão em quatro níveis de tradução é síntese do autor deste tópico, não citação da página.)
- enterpriseintegrationpatterns.com, "Normalizer" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Normalizer.html — embasa: roteador de tipo mais tradutor por tipo, detecção de tipo.
- Documentação de produto de barramento de serviços (Oracle Service Bus), "Mapping Data with Cross-References" — https://docs.oracle.com/en/middleware/soa-suite/service-bus/12.2.1.4/develop/mapping-data-cross-references.html — embasa: tabelas de correspondência de identificadores, populadas em tempo de execução, distintas de mapas de valores estáticos; exclusões preservadas em tabela própria.
