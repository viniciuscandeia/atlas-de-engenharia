---
assunto: observabilidade-e-operacao
topico: logs-estruturados
resumo: "Log como evento estruturado com esquema estável: campos obrigatórios, correlação, níveis com ação associada, evento largo por unidade de trabalho, redação de dados sensíveis e controle de volume."
quando_ler: "ao definir o formato e a política de logs de um serviço novo, ao revisar logs que não ajudam a diagnosticar falhas, ou ao decidir níveis, amostragem e o que nunca registrar"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes]
---
# Logs estruturados e eventos

## Conceitos

**Evento de log.** Registro imutável de algo que aconteceu em um instante, emitido por um processo. Em vez de uma frase para humanos, o evento é um conjunto de pares chave-valor com nomes e tipos previsíveis. A frase continua existindo, mas como um campo (a mensagem), não como o veículo dos dados.

**Log estruturado.** Evento serializado em formato que máquinas leem sem expressão regular (objeto chave-valor em texto, uma linha por evento). O ganho não é estético: é poder filtrar, agrupar e agregar por campo, sem depender de extração frágil de texto.

**Esquema.** Contrato implícito ou explícito sobre nomes, tipos e significado dos campos. Dashboards, alertas e consultas de incidente dependem dele. Renomear ou mudar o tipo de um campo quebra consumidores, como quebraria uma API.

**Mensagem estável.** Texto fixo que identifica *o tipo* do evento; tudo que varia (identificadores, valores, durações) vai em campos. Mensagem estável permite contar, agrupar e buscar por tipo de evento. Mensagem com valores interpolados gera uma cauda infinita de textos distintos.

**Evento largo (linha canônica).** Um único evento por unidade de trabalho (requisição, mensagem consumida, execução de tarefa em segundo plano), emitido ao final, contendo dezenas de campos: identidade, resultado, duração, contadores de dependências, versão do código. Contrasta com o modelo de "rastro narrativo", em que a mesma unidade de trabalho produz muitas linhas pequenas que precisam ser reunidas na hora da consulta. O evento largo é uma camada intermediária entre métricas (agregadas e pré-definidas) e rastro bruto (completo e ruidoso): responde perguntas novas sobre dimensões de alta cardinalidade sem exigir que a pergunta tenha sido prevista.

**Nível (severidade).** Rótulo ordenado que declara a urgência e a ação esperada. Só é útil se cada nível implicar uma resposta diferente de quem lê ou de quem é notificado.

**Log como fluxo.** O processo escreve seu fluxo de eventos na saída padrão, sem reter eventos além de frações de segundo; o ambiente de execução captura, roteia e armazena. A aplicação não conhece destino, rotação nem retenção. Isso separa a emissão (responsabilidade da aplicação) do transporte e armazenamento (ver [pipeline de telemetria](./09-pipeline-de-telemetria.md)).

**Log de diagnóstico × log de auditoria operacional.** Diagnóstico responde "por que o sistema se comportou assim?" e pode ser descartado, amostrado e rotacionado. Auditoria operacional responde "quem fez o quê, quando e com que resultado" para ações de operadores e mudanças de configuração; exige completude, integridade e retenção definida, e não pode sofrer amostragem. A trilha de auditoria de segurança em si é outro tópico (ver [segurança por design](../seguranca-por-design/)); aqui só se separa o fluxo para que as duas políticas não se contaminem.

**Por que a técnica existe.** Falhas graves em produção costumam passar por código de tratamento de erro pouco testado, e o log de erro costuma ser o principal registro do que ocorreu e do que disparou o erro. Logs só ajudam se tiverem contexto suficiente e forem consultáveis em minutos durante um incidente.

## Regras

### Formato e esquema

1. **DEVE** emitir cada evento como registro estruturado de uma linha, com chaves e tipos consistentes. Porque: consulta por campo substitui extração por texto e sobrevive a mudanças de redação.
2. **DEVE** manter um esquema versionado e compatível para trás: campo publicado não muda de significado nem de tipo; para revisar, crie nome novo. Porque: consultas, alertas e painéis dependem dos nomes.
3. **DEVE** usar um mesmo nome para o mesmo conceito em todos os serviços (um só nome para identificador de requisição, um só para duração). Porque: consulta transversal entre serviços falha quando cada equipe nomeia de um jeito.
4. **DEVE** usar tipos corretos (número para duração e contagem, booleano para flag, texto para identificador) e unidades no nome ou na convenção (por exemplo, duração em milissegundos, sempre). Porque: agregação sobre texto ou unidades misturadas produz resultado errado em silêncio.
5. **DEVE** manter mensagem fixa por tipo de evento, com variáveis em campos. Porque: agrupar e buscar por tipo exige texto estável.
6. **DEVERIA** nomear o tipo de evento com um identificador curto e estável (campo próprio, além da mensagem legível). Porque: a mensagem pode ser reescrita para ficar mais clara; o identificador do tipo não.
7. **DEVERIA** limitar o tamanho de cada valor e o número de itens de listas. Porque: valor sem limite estoura armazenamento, derruba o transporte e abre vetor de abuso.

### Campos obrigatórios

8. **DEVE** incluir em todo evento: instante de ocorrência em formato internacional não ambíguo com fuso (UTC), nível, mensagem/tipo, nome e versão do serviço, instância ou réplica de origem, ambiente. Porque: sem isso não há ordenação, filtro por componente nem associação com um release.
9. **DEVE** incluir identificadores de correlação em todo evento emitido durante uma unidade de trabalho: um por unidade de trabalho. Havendo rastro distribuído, ele é o identificador de rastro (mais o de trecho); identificador de requisição separado só em sistema sem rastro. Identificador enviado pelo cliente entra, validado, em campo à parte, nunca como chave. Porque: reunir os eventos de uma mesma falha é a operação mais frequente em investigação, e dois identificadores em paralelo duplicam a propagação (ver [propagação de contexto e correlação](./07-propagacao-de-contexto-e-correlacao-de-sinais.md)).
10. **DEVE** distinguir o instante em que o evento ocorreu do instante em que foi observado/coletado quando o sistema de coleta os atribui separadamente. Porque: atraso de transporte distorce a linha do tempo de um incidente.
11. **DEVERIA** incluir, quando aplicável: identificador do ator (usuário, cliente, locatário) em forma já protegida contra exposição, operação ou rota, resultado (sucesso/falha) e código de motivo, duração. Porque: são as dimensões pelas quais se fatia um problema.
12. **DEVERIA** incluir identificador do release/revisão do código. Porque: correlaciona regressão com implantação.

### Níveis e semântica

13. **DEVE** definir, por escrito, a ação associada a cada nível e aplicar a mesma definição em todos os serviços (ver tabela em Decisões). Porque: nível sem ação vira ruído e todos aprendem a ignorá-lo.
14. **DEVE** reservar *erro* para falha que exige atenção humana ou automação, e que não foi tratada de modo a ser invisível ao usuário ou ao sistema. Porque: erro registrado para condição esperada (entrada inválida do cliente, tentativa que será repetida) contamina taxas e alertas.
15. **DEVE** tratar falha causada por entrada externa inválida como informação ou aviso conforme o impacto, não como erro do serviço. Porque: falha do cliente não é falha do sistema; misturar as duas ensurdece o diagnóstico.
16. **DEVERIA** permitir alterar o nível em tempo de execução, por escopo (global, por componente, por unidade de trabalho marcada), com expiração automática. Porque: ativar detalhe só quando necessário evita custo permanente e evita reimplantar durante um incidente.
17. **EVITAR** nível de diagnóstico detalhado ligado por padrão em produção. Porque: custo e risco de vazamento crescem sem retorno rotineiro.
18. **EVITAR** usar nível para transmitir importância de negócio ("importante", "crítico") que não corresponda à ação operacional. Porque: níveis são operacionais; negócio vai em campos.

### Evento largo

19. **DEVE** emitir, por unidade de trabalho, um evento largo ao final contendo os fatos centrais (entrada identificadora, saída/resultado, duração total e por dependência, contagem de chamadas a dependências, falha com causa). Porque: perguntas transversais passam a ser uma consulta em um só evento, sem reunir linhas.
20. **DEVE** garantir que o evento largo seja emitido mesmo em falha ou exceção (bloco de finalização) e que falha ao emitir nunca derrube a unidade de trabalho. Porque: perder a linha durante um incidente equivale a ficar às cegas, e log não pode causar indisponibilidade.
21. **DEVE** montar o evento largo acumulando campos ao longo do caminho (um objeto no contexto da unidade de trabalho, preenchido por camadas inferiores). Porque: evita acoplar o ponto de emissão ao conhecimento de todos os campos.
22. **DEVERIA** manter, ao lado do evento largo, apenas as linhas intermediárias que tenham valor próprio (decisões raras, avisos, erros com pilha). Porque: o evento largo substitui o rastro narrativo; duplicar tudo dobra custo sem informação nova.
23. **DEVERIA** ter o esquema do evento largo formalizado em contrato de dados. Porque: ele alimenta painéis e análises e muitas pessoas dependem dos nomes.

### Erros úteis

24. **DEVE** registrar em erro: tipo do erro, mensagem da causa, o que a operação tentava fazer, identificadores da entrada (já protegidos), nome da dependência envolvida, tentativa atual e limite, e o resultado da decisão (repetir, desistir, degradar). Porque: o log precisa permitir entender e reproduzir a falha sem acesso ao processo.
25. **DEVE** registrar a pilha de chamadas **uma única vez**, no ponto onde o erro é tratado de fato, e propagar a causa encadeada pelo caminho sem logar de novo. Porque: log-e-relança em cada camada multiplica linhas, dobra contagens de erro e esconde a ocorrência original.
26. **DEVE** preservar a causa original ao envolver o erro em outro (encadeamento), nunca substituí-la por mensagem genérica. Porque: perder a causa original custa horas de investigação.
27. **DEVERIA** registrar também os eventos de entrada que antecederam o erro quando forem poucos e determinantes. Porque: erro sem a entrada que o provocou raramente é reproduzível.
28. **EVITAR** logar e depois propagar o mesmo erro. Porque: um problema aparece como N eventos em N camadas.
29. **EVITAR** capturar erro e engoli-lo sem nenhum registro. Porque: tratamento vazio ou apenas "ignorado" está entre as causas recorrentes de falhas graves em produção.

### Dados sensíveis

30. **DEVE** definir uma lista de dados proibidos em logs: credenciais, segredos, chaves de criptografia, tokens de acesso e identificadores de sessão, dados de pagamento completos, cadeias de conexão, documentos de identificação e dados pessoais não necessários ao diagnóstico. Porque: log é copiado para muitos sistemas, retido por muito tempo e lido por mais gente do que o dado original.
31. **DEVE** aplicar proteção no ponto de emissão (antes de sair do processo), combinando: não coletar o campo, omitir, mascarar parcialmente, substituir por identificador interno opaco (preferido) ou por *hash* **com chave** mantida em cofre fora do pipeline de telemetria. Nunca usar *hash* simples nem com sal fixo: documento e telefone são reversíveis por enumeração. Porque: depender só de limpeza posterior deixa o dado exposto durante o trânsito e no armazenamento intermediário.
32. **DEVE** tornar campos sensíveis não registráveis por construção: tipos de dado com representação textual redigida por padrão, em vez de lembrar cada desenvolvedor de filtrar. Porque: redação manual falha com o tempo.
33. **DEVE** tratar o objeto inteiro como suspeito: nunca registrar requisição, resposta, cabeçalhos ou objeto de domínio completos; escolher campos permitidos (lista de permissão). Porque: lista de bloqueio esquece o campo novo; lista de permissão falha seguro.
34. **DEVE** neutralizar quebras de linha e caracteres de controle em valores vindos de fora antes de gravar, preferindo serialização estruturada que escape o conteúdo. Porque: valor externo com quebra de linha forja entradas falsas de log.
35. **DEVERIA** usar identificador interno opaco em vez de dado pessoal para correlacionar um titular entre eventos. Ele continua sendo dado pessoal enquanto existir a tabela de correspondência ou a chave, com a retenção e a eliminação de [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md). Porque: permite investigar sem expor a pessoa.
36. **DEVERIA** ter teste automatizado que alimenta valores sentinela sensíveis pelo sistema e falha se qualquer um aparecer na saída de log. Porque: converte a política em verificação contínua.
37. **DEVERIA** classificar campos (público, interno, sensível) no esquema e deixar o pipeline descartar ou redigir por classe. Porque: segunda barreira independente da aplicação (ver [pipeline de telemetria](./09-pipeline-de-telemetria.md)). Retenção legal e direitos do titular estão em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).

### Volume e custo

38. **DEVE** tratar volume de log como orçamento, com dono e meta por serviço. Porque: custo de armazenamento cresce linearmente com requisições; em 1.000 requisições/s, uma linha extra de 200 bytes por requisição soma cerca de 15 a 20 GB por dia.
39. **DEVE** aplicar limitação de taxa a eventos repetitivos idênticos (por tipo de evento e chave): emitir os primeiros, depois um contador de suprimidos por janela. Porque: laço de erro em dependência fora do ar gera milhões de linhas iguais e esconde o resto.
40. **DEVERIA** amostrar eventos de sucesso rotineiro e reter erros, requisições lentas e unidades de trabalho marcadas para depuração até um teto por tipo; acima dele, amostrar com a taxa gravada e manter a contagem exata em métrica. Porque: o que importa no diagnóstico é a cauda de falhas e lentidão, não a média saudável. Registrar a taxa de amostragem em cada evento que a sofreu, para que contagens possam ser reconstruídas (ver [amostragem e controle de volume](./08-amostragem-e-controle-de-volume-de-telemetria.md)).
41. **DEVERIA** decidir a amostragem **ao final** da unidade de trabalho (com o resultado conhecido), não no início. Porque: só ao final se sabe se a unidade foi lenta ou falhou.
42. **EVITAR** reduzir volume apagando campos de correlação ou de resultado. Porque: sem eles o evento restante não responde nada.
43. **EVITAR** logar dentro de laços quentes, por item de lote ou por tentativa de baixo nível. Porque: volume proporcional a itens, não a unidades de trabalho; agregue em contadores e emita um resumo.

### Fluxo e infraestrutura

44. **DEVE** escrever logs no fluxo de saída do processo, sem buffer que retenha eventos além de frações de segundo (a fila limitada da regra 45 fica entre a unidade de trabalho e a escrita), e deixar roteamento, rotação e retenção ao ambiente. Porque: a aplicação não conhece destinos e arquivo local some com o contêiner.
45. **DEVE** garantir que log não bloqueie a unidade de trabalho: se o consumidor do fluxo estiver lento ou cheio, descartar ou usar fila limitada com política declarada. Porque: observabilidade não pode causar indisponibilidade.
46. **DEVERIA** gerar a saída legível por humanos apenas em desenvolvimento local, com o mesmo esquema por baixo. Porque: formato distinto por ambiente esconde erros de esquema.

### Auditoria operacional

47. **DEVE** separar eventos de auditoria operacional (ação de operador, mudança de configuração, intervenção manual) do fluxo de diagnóstico, com esquema próprio, sem amostragem e com retenção definida. Porque: políticas de descarte do diagnóstico não podem apagar evidência.
48. **DEVERIA** registrar nesses eventos ator, ação, alvo, resultado, motivo/ticket e instante. Porque: responde "quem alterou isso" durante o incidente (ver [intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A unidade de trabalho tem começo e fim claros (requisição, mensagem, tarefa) | Emita um evento largo ao final, com campos acumulados | Para processos de longa duração sem fim, emita eventos periódicos de estado e eventos por transição |
| Um fato só é conhecido no meio do caminho e é raro e importante | Adicione-o ao evento largo e, se necessário, emita linha própria no nível adequado | Não emita linha por passo rotineiro |
| É uma contagem ou taxa agregada em que a dimensão é pequena e conhecida | Use métrica (ver [métricas](./04-metricas-tipos-modelo-e-cardinalidade.md)) | Se precisa fatiar por identificador de alta cardinalidade, use campo do evento |
| Precisa ver a ordem e a duração de etapas entre serviços | Use rastro distribuído (ver [tracing](./06-tracing-distribuido.md)) e correlacione por identificador | Para um único processo, duração por etapa como campos do evento largo |
| Falha foi causada por entrada do cliente | Nível informativo ou de aviso, com código de motivo | Falha do próprio sistema ou de dependência: erro |
| Operação foi repetida e teve sucesso | Registre a tentativa como aviso com contagem, ou só no evento largo (número de tentativas) | Esgotou tentativas: erro, uma vez |
| Precisa de mais detalhe para um caso específico | Eleve o nível para o escopo estreito (usuário, rota, requisição marcada), com expiração | Não eleve globalmente em produção |
| Volume ameaça o orçamento | Limite taxa de repetições, amostre sucessos, remova campos de baixo valor | Nunca amostre auditoria operacional; erros, só acima do teto por tipo, com contagem exata |
| Campo contém ou pode conter dado sensível | Omita, ou substitua por identificador opaco ou hash com chave | Se há dúvida, não registre |
| Precisa correlacionar um titular entre eventos | Use identificador interno opaco | Evite dado pessoal direto |
| O mesmo erro passa por várias camadas | Encadeie a causa e registre uma vez no ponto de tratamento | Camadas intermediárias só acrescentam contexto ao erro |

### Semântica dos níveis (cada um com ação)

| Nível | Significa | Ação esperada | Notifica pessoa? |
|---|---|---|---|
| Fatal / crítico | Processo não consegue continuar | Reinício automático ou intervenção imediata | Sim, conforme alerta sobre o sintoma |
| Erro | Operação falhou por causa do sistema ou de dependência e não foi absorvida | Investigar; contar em taxa de erro | Não diretamente por linha; por taxa agregada |
| Aviso | Condição anômala absorvida ou que pode virar falha se persistir | Revisar tendência; tratar se frequente | Não |
| Informação | Fato operacional normal e de baixa frequência (início, fim, mudança de estado, evento largo) | Nenhuma; serve a consulta e análise | Não |
| Depuração | Detalhe para diagnóstico de um componente | Ligado sob demanda e com expiração | Não |
| Rastro fino | Passo a passo intra-função | Só em desenvolvimento ou sessão curta marcada | Não |

Regra prática: se ninguém faria nada de diferente ao ver a linha, ela está no nível errado ou não deveria existir. Notificação humana nasce de alertas sobre sintomas e taxas (ver [princípios de alertas](./13-principios-de-alertas.md)), não de linhas individuais.

> Nota (posição minoritária): parte dos praticantes defende que o evento largo estruturado deve ser a *única* forma de dado de telemetria, gerando métricas e rastros a partir dele em tempo de consulta, dispensando logs narrativos e métricas pré-agregadas. A posição dominante em guias de operação é mais conservadora: evento largo por unidade de trabalho como base de análise, mais métricas para alerta barato e estável, mais rastro para estrutura de chamadas. Adote a combinação, e trate o "só eventos" como opção quando a plataforma de armazenamento suportar consulta de alta cardinalidade a custo aceitável.

> Nota (posição minoritária): alguns guias de segurança recomendam registrar o máximo de eventos possível; a recomendação dominante de segurança e operação é registrar proporcionalmente ao risco, definido no projeto, porque registrar tudo cria "névoa de alarmes" que esconde o que importa.

## Checklist

**Ao planejar**

- [ ] Esquema base definido: nomes, tipos, unidades, campos obrigatórios e versionamento.
- [ ] Unidades de trabalho identificadas e evento largo desenhado para cada tipo (requisição, consumo de mensagem, tarefa agendada).
- [ ] Identificadores de correlação gerados na borda e propagados a todo evento.
- [ ] Tabela de níveis com ação por nível acordada e documentada.
- [ ] Lista de dados proibidos e lista de permissão de campos definidas; classificação de campos no esquema.
- [ ] Orçamento de volume por serviço e política de limitação de taxa e amostragem.
- [ ] Mecanismo de alteração dinâmica de nível, por escopo e com expiração.
- [ ] Fluxo de auditoria operacional separado do de diagnóstico.
- [ ] Saída pelo fluxo padrão do processo; destino e retenção deixados ao ambiente.
- [ ] Falha no log nunca afeta a unidade de trabalho.

**Ao revisar**

- [ ] Cada evento tem instante, nível, tipo/mensagem estável, serviço, versão e correlação.
- [ ] Nenhum valor variável interpolado na mensagem.
- [ ] Erros registrados uma única vez, com causa encadeada, pilha, operação tentada e identificadores da entrada.
- [ ] Nenhum objeto completo de requisição, resposta ou domínio é registrado.
- [ ] Teste com valores sentinela confirma que segredos e dados pessoais não vazam.
- [ ] Valores externos escapados; sem quebra de linha crua.
- [ ] Nenhuma linha em laço quente ou por item de lote.
- [ ] Níveis coerentes: erro só para falha do sistema; entrada inválida do cliente fora do nível de erro.
- [ ] Taxa de amostragem registrada nos eventos amostrados; erros e lentidão retidos até o teto por tipo, com contagem exata em métrica.
- [ ] Nenhum tratamento de exceção vazio ou que engole falha sem registro.
- [ ] Evento largo emitido também no caminho de falha.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Linhas de texto livre que só se consultam com expressão regular | Registro estruturado com campos nomeados |
| Mensagens como "falha ao processar pedido 123 do cliente X" | Mensagem fixa; identificadores em campos |
| Mesma unidade de trabalho gera 15 linhas pequenas que precisam ser reunidas na consulta | Evento largo ao final, linhas intermediárias só se tiverem valor próprio |
| Evento sem identificador de correlação | Gerar na borda, propagar por contexto e incluir automaticamente em todo evento |
| Pilha repetida em várias camadas para o mesmo erro | Registrar uma vez onde o erro é tratado; demais camadas encadeiam |
| Erro genérico "algo deu errado" sem causa nem entrada | Incluir causa, operação, dependência, identificadores e tentativa |
| Erro registrado para validação de entrada do cliente; taxa de erro sempre alta | Reclassificar como informação/aviso com código de motivo |
| Todo log em nível informativo "para garantir" | Aplicar tabela de níveis com ação |
| Depuração ligada permanentemente em produção | Nível dinâmico por escopo, com expiração |
| Objeto de requisição ou resposta completo no log | Lista de permissão de campos |
| Token, senha, cartão ou documento visível em busca de log | Remover da origem, redigir por tipo, teste sentinela; rotacionar o segredo exposto |
| Valor de usuário com quebra de linha forjando entradas | Serializar com escape; sanitizar valores externos |
| Laço de repetição gera milhões de linhas idênticas | Limitação de taxa com contador de suprimidos |
| Corte de custo removendo campos de correlação | Amostrar sucessos rotineiros; manter erros e lentidão |
| Logs gravados em arquivo local gerenciado pela aplicação, com rotação própria | Fluxo de saída; ambiente roteia |
| Aplicação lenta porque o log bloqueia a escrita | Escrita não bloqueante, fila limitada e política de descarte |
| Campos renomeados sem aviso; painéis quebram | Esquema versionado; novo nome para revisão |
| Mesmo conceito com três nomes (`req_id`, `requestId`, `rid`) | Dicionário de campos único e verificação em revisão |
| Exceção capturada e ignorada sem registro | Registrar com contexto ou propagar; nunca vazio |
| Auditoria operacional misturada ao diagnóstico e perdida na rotação | Fluxo separado, sem amostragem, retenção própria |
| Log usado como fila ou banco de eventos de negócio | Usar mensageria ou armazenamento adequado (ver [mensageria](../mensageria-e-processamento-assincrono/)) |

## Exemplo agnóstico

Pseudocódigo de evento largo por requisição, com acumulação de contexto, emissão garantida e decisão de retenção ao final.

```text
func tratar_requisicao(req):
    ev = novo_evento()                       # objeto no contexto da unidade de trabalho
    ev.tipo        = "requisicao.concluida"  # identificador estável do tipo
    ev.mensagem    = "requisicao concluida"  # texto fixo
    ev.servico     = CONFIG.servico
    ev.versao      = CONFIG.revisao_codigo
    ev.instancia   = CONFIG.instancia
    ev.ambiente    = CONFIG.ambiente
    ev.id_rastro   = contexto_rastro.id     # gerado na borda; é o identificador de correlação
    ev.id_externo  = validar_formato_e_tamanho(req.id_correlacao)   # do cliente: só consulta, nunca chave
    ev.rota        = req.rota_normalizada   # nunca o caminho cru com identificadores
    ev.metodo      = req.metodo
    ev.ator_opaco  = pseudonimo(req.ator)   # nunca dado pessoal direto
    inicio = relogio_monotonico()
    contexto.evento = ev                    # camadas inferiores adicionam campos
    tente:
        resp = processar(req)               # chama ev.adicionar("db_ms", ...), ev.somar("db_chamadas", 1)
        ev.status    = resp.status
        ev.resultado = "sucesso"
        ev.nivel     = "info"
    capture erro e:
        ev.resultado    = "falha"
        ev.nivel        = nivel_do_erro(e)  # entrada invalida -> info/aviso; sistema -> erro
        ev.erro_tipo    = e.tipo
        ev.erro_causa   = causa_original(e).mensagem_redigida
        ev.erro_pilha   = e.pilha           # unica vez, aqui, onde o erro e tratado
        ev.operacao     = "criar_pedido"
        ev.tentativa    = e.tentativa
        ev.dependencia  = e.dependencia
        resp = resposta_de_erro(e)
    finalmente:                              # emitido mesmo em falha
        ev.duracao_ms = (relogio_monotonico() - inicio) em ms
        contar_metrica(ev.rota, ev.resultado, ev.erro_tipo)   # contagem exata, antes de amostrar
        taxa = politica_amostragem(ev)       # 1.0 para erro, lento ou marcado, ate o teto por tipo
        se decide_reter(taxa):
            ev.taxa_amostragem = taxa
            emitir_sem_bloquear(ev)          # so enfileira; falha aqui nunca propaga
    retorne resp

func emitir_sem_bloquear(ev):
    ev = redigir(ev, lista_de_permissao_de_campos)   # remove/mascara sensiveis
    ev = escapar_valores_externos(ev)
    ev = truncar_valores(ev, LIMITE_TAMANHO)
    se nao fila_de_log.tentar_enfileirar(ev):        # fila limitada; retorna na hora se cheia
        contador_logs_descartados.incrementar()

tarefa emissora:                                     # unica que escreve na saida padrao
    para cada ev em fila_de_log:
        saida_padrao.escrever_linha(serializar(ev))  # pode bloquear se o leitor atrasar: so ela espera
    # no desligamento, esvaziar a fila com prazo; morte abrupta perde a fila e o contador
    # (a perda aparece na reconciliacao de contagens do pipeline, topico 09)

func politica_amostragem(ev):
    se ev.marcado_depuracao: retorne 1.0
    se ev.resultado == "falha" ou ev.duracao_ms > LIMITE_LENTO:
        se teto_por_tipo.permite(ev.erro_tipo ou "lento"): retorne 1.0
        retorne TAXA_ACIMA_DO_TETO                   # ex.: 0.01
    retorne TAXA_SUCESSO_ROTINEIRO                   # ex.: 0.1
```

Esquema mínimo de campos (nomes ilustrativos):

```text
timestamp (UTC)  nivel  tipo  mensagem  servico  versao  instancia  ambiente
id_rastro  id_trecho  id_externo  rota  metodo  status  resultado  duracao_ms
ator_opaco  erro_tipo  erro_causa  erro_pilha  operacao  dependencia  tentativa
taxa_amostragem
```

Consulta que o evento largo permite (SQL neutro):

```sql
SELECT rota, percentil(duracao_ms, 0.99) AS p99, COUNT(*) AS n
FROM eventos
WHERE tipo = 'requisicao.concluida' AND resultado = 'falha' AND timestamp > :inicio
GROUP BY rota ORDER BY n DESC;
```

Com amostragem, ponderar a contagem por `1 / taxa_amostragem`.

## Referências

**Livros**

- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering*, cap. 5 ("Structured Events Are the Building Blocks of Observability") — (não aberto: citado por conhecimento consolidado; texto do capítulo retornou 403; a tese de evento estruturado largo como unidade básica é confirmada por https://www.honeycomb.io/blog/structured-events-are-the-basis-of-observability e https://www.honeycomb.io/blog/time-to-version-observability-signs-point-to-yes) — embasa: evento largo como unidade, alta cardinalidade e dimensionalidade, consulta por fatiamento arbitrário.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures* (OSDI 2014) — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan — embasa: falhas graves ligadas a código de tratamento de erro; log de erro registra erro e eventos de entrada que permitem diagnóstico; tratamento vazio ou ignorado é causa recorrente.

**Blogs**

- Brandur Leach, *Using Canonical Log Lines for Online Visibility* — https://brandur.org/canonical-log-lines — embasa: linha canônica por requisição como camada intermediária entre métricas e rastro, campos recomendados, emissão em camada inicial da pilha, custo de volume (estimativa de 15 a 20 GB/dia a 1.000 req/s com 200 bytes por linha).
- Stripe, *Fast and flexible observability with canonical log lines* — https://stripe.com/blog/canonical-log-lines — embasa: emissão garantida mesmo com exceção, falha de log não derruba requisição, estabilidade de nomes de campos, esquema formal, armazenamento em *warehouse* para retenção longa, cuidado com distorções (respostas 4xx rápidas) em análise de latência.
- Honeycomb, *Structured events are the basis of observability* — https://www.honeycomb.io/blog/structured-events-are-the-basis-of-observability — embasa: eventos estruturados com alta cardinalidade e dimensionalidade, eventos ligados em rastros (material de fornecedor, tratado como posição minoritária).
- Honeycomb, *Time to version observability: signs point to yes* — https://www.honeycomb.io/blog/time-to-version-observability-signs-point-to-yes — embasa: posição de "só eventos largos" com agregação em tempo de leitura (posição minoritária, de fornecedor).

**Sites/guias de referência**

- The Twelve-Factor App, *XI. Logs* — https://12factor.net/logs — embasa: logs como fluxo de eventos, aplicação sem gerenciar arquivos, saída padrão sem buffer, roteamento pelo ambiente.
- OWASP, *Logging Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — embasa: atributos quando/onde/quem/o quê, dados a excluir ou proteger, injeção em logs e sanitização, "névoa de alarmes", configurabilidade do nível sem desligar eventos obrigatórios.
- OpenTelemetry, *Logs Data Model* — https://opentelemetry.io/docs/specs/otel/logs/data-model/ — embasa: campos de registro (instante, instante observado, identificadores de rastro e trecho, corpo, atributos, recurso), faixas numéricas de severidade (TRACE, DEBUG, INFO, WARN, ERROR, FATAL), comparação por número e não por texto.
- IETF, *RFC 5424: The Syslog Protocol* — https://www.rfc-editor.org/rfc/rfc5424 — embasa: oito níveis de severidade com semântica de ação, dados estruturados com identificadores, significado de campo publicado imutável (criar nome novo para revisão).
