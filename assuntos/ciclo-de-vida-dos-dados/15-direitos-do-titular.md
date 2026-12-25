---
assunto: ciclo-de-vida-dos-dados
topico: 15-direitos-do-titular
resumo: "Como atender pedidos de acesso, correção, eliminação, portabilidade, oposição, restrição e revogação de consentimento como um fluxo de engenharia com prazo, verificação de identidade proporcional, orquestração entre serviços e evidência."
quando_ler: "ao projetar o canal e o workflow de pedidos do titular, ao decidir como localizar os dados de uma pessoa em todos os armazenamentos, ou ao definir o formato de exportação e a política de exceções à eliminação"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/09-auditoria-de-dados, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento, ciclo-de-vida-dos-dados/16-encerramento-de-conta-e-devolucao-de-dados, seguranca-por-design, identidade-e-acesso, componentes-comuns-de-produto]
---
# Direitos do titular como fluxo de engenharia

## Conceitos

**Titular** é a pessoa natural a quem os dados pessoais se referem. **Controlador** decide finalidades e meios do tratamento; **operador** (ou processador) trata dados em nome do controlador. Os direitos são exercidos perante o controlador, que responde por orquestrar operadores e terceiros com quem compartilhou os dados.

**Regimes usados como exemplo.** A LGPD (Brasil) e o GDPR (União Europeia) têm catálogos parecidos. Este tópico trata a obrigação como requisito de sistema; o texto legal vigente na jurisdição de operação prevalece e a validação jurídica é obrigatória.

| Direito | Efeito técnico | Observação de regime |
|---|---|---|
| Confirmação de tratamento | Responder sim/não: há dados desta pessoa? | LGPD: resposta imediata em formato simplificado. |
| Acesso | Entregar cópia dos dados e informações sobre o tratamento (finalidades, categorias, destinatários, origem, prazo de guarda, critérios de decisão automatizada) | LGPD: declaração completa em até 15 dias. GDPR: um mês. |
| Correção | Alterar dado inexato, incompleto ou desatualizado em todas as cópias | Propagar a quem recebeu o dado. |
| Eliminação | Remover dados quando cabível (consentimento revogado, finalidade cumprida, tratamento ilícito, oposição procedente) | Exceções legítimas de guarda (ver Decisões). |
| Anonimização, bloqueio ou eliminação de dados excessivos ou ilícitos | Tornar o dado inutilizável ou irreversível | LGPD art. 18, IV. |
| Portabilidade | Exportar dados em formato estruturado, de uso comum e legível por máquina; opcionalmente transmitir a outro controlador | Escopo menor que o de acesso (ver adiante). |
| Oposição | Cessar tratamento fundado em base que não seja consentimento (ex.: interesse legítimo) | Marketing direto: oposição prevalece no GDPR. |
| Restrição de tratamento (GDPR) / bloqueio (LGPD) | Reter o dado sem usá-lo para nada além de guarda | Hipóteses: exatidão contestada, tratamento ilícito sem eliminação desejada, litígio. |
| Revogação de consentimento | Cessar o tratamento ancorado nesse consentimento; eliminar o que dependia só dele | Deve ser tão fácil quanto conceder. |
| Revisão de decisão automatizada | Reavaliação da decisão e explicação dos critérios | LGPD art. 20: direito à revisão, sem exigir que seja feita por pessoa (o § 3º, que o previa, foi vetado). GDPR art. 22(3): direito a intervenção humana. |
| Saber com quem houve compartilhamento | Listar entidades destinatárias | LGPD art. 18, VII. |

**Modelo mental.** Um pedido é uma instância de workflow com estado, prazo e dono. Entra por um canal, tem a identidade verificada de forma proporcional, é classificado por tipo de direito, expandido em tarefas por sistema (fan-out), consolidado, revisado por pessoa quando há julgamento (exceção, dado de terceiro) e respondido com evidência. A viabilidade de todo o fluxo depende de uma capacidade anterior: **localizar os dados de uma pessoa em todos os armazenamentos**. Sem inventário e sem chave de correlação, o atendimento vira busca manual e estoura o prazo.

**Escopos diferentes.** Acesso cobre todos os dados pessoais da pessoa, inclusive inferidos e imprecisos, no estado em que existiam no momento do recebimento do pedido. Portabilidade cobre só os dados fornecidos pelo titular (ativos e observados pelo uso do serviço), nunca os derivados ou inferidos pelo controlador (ex.: pontuação de crédito). Eliminação e oposição dependem de base legal e de exceções.

**Pedido não é só o do titular.** Representante legal, procurador e responsável por criança podem agir em nome do titular; o canal precisa comprovar a representação.

## Regras

1. **DEVE** manter um inventário de dados pessoais que mapeie cada categoria a sistema, armazenamento, chave de identificação e responsável (ver [02-inventario-e-classificacao-de-dados](./02-inventario-e-classificacao-de-dados.md)). Porque: sem saber onde os dados estão, o atendimento completo é impossível e o prazo legal é violado.
2. **DEVE** definir um identificador de correlação do titular (ID de pessoa) ligando todos os identificadores locais (conta, e-mail, telefone, documento, dispositivo, cookie) em um mapa consultável por serviço. Porque: dados indexados por chaves diferentes só são achados se o mapa existir.
3. **DEVE** tratar o pedido como workflow persistido, com identificador único, tipo, estado, data de recebimento, prazo calculado, responsável e histórico. Porque: o prazo corre desde o recebimento pelo canal oficial, ainda que ninguém tenha lido o pedido.
4. **DEVE** aceitar pedidos por canal de fácil uso e também reconhecer pedidos enviados a qualquer ponto de contato oficial (suporte, e-mail geral, encarregado), redirecionando-os ao workflow. Porque: o titular não é obrigado a usar o formulário específico e a lei não exige forma.
5. **DEVE** verificar identidade de forma proporcional ao risco, reaproveitando a autenticação existente quando o titular já tem conta. Porque: entregar dados à pessoa errada é um vazamento, e exigir demais é obstáculo ao exercício do direito.
6. **EVITAR** exigir cópia de documento de identidade quando o titular já está autenticado; quando exigido por necessidade comprovada, permitir ocultar campos irrelevantes e descartar a imagem após a verificação. Porque: a cópia cria um novo acervo sensível e é considerada inadequada como regra.
7. **DEVE** usar o dado coletado para verificar identidade apenas para essa verificação e eliminá-lo (ou reduzir a um registro de resultado) após concluir. Porque: finalidade estrita e minimização.
8. **DEVE** distinguir o que a pessoa pede: confirmar, acessar, corrigir, eliminar, portar, opor-se, restringir, revogar. Um pedido ambíguo gera pedido de esclarecimento, sem suspender o relógio por mais tempo que o necessário. Porque: o escopo errado gera resposta errada.
9. **DEVE** orquestrar o atendimento por tarefas assíncronas e idempotentes por sistema, com confirmação de cada uma, reentrada em caso de falha e consolidação final (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)). Porque: dezenas de sistemas falham de forma independente.
10. **DEVE** incluir operadores e terceiros com contrato no fan-out, com interface de pedido e prazo acordado, e comunicar-lhes correção, eliminação, anonimização ou bloqueio. Porque: o controlador responde pelo dado que compartilhou, salvo comprovada impossibilidade ou desproporção.
11. **DEVE** entregar a resposta de acesso em um só ponto, de forma completa e inteligível, sem mandar o titular procurar em outras fontes. Porque: o direito é de receber, não de caçar.
12. **DEVERIA** usar entrega em camadas quando o volume for grande: primeira camada com informações sobre o tratamento e os dados mais relevantes; segunda com o restante, acessível sem novo pedido e com descrição prévia do conteúdo de cada camada. Porque: legibilidade sem limitar o direito.
13. **DEVE** exportar portabilidade em formato estruturado, aberto e legível por máquina, preservando metadados e significado dos campos, com esquema documentado. Porque: formato que impede reuso (ex.: imagem de caixa de entrada) não cumpre o requisito.
14. **DEVE** excluir da portabilidade segredos de autenticação, dados de pagamento sensíveis, padrões biométricos e dados inferidos pelo controlador, salvo se também forem objeto do pedido de acesso. Porque: portabilidade cobre dados fornecidos e a exportação não pode criar risco novo.
15. **DEVE** proteger os dados de terceiros misturados (mensagens, contatos, transações com outras pessoas): omitir ou tarjar apenas o trecho que prejudique terceiros, nunca negar o pedido inteiro; documentar a ponderação. Porque: os direitos de outros limitam a resposta, mas a recusa total não se justifica.
16. **DEVE** entregar o resultado por canal seguro e autenticado, com cifragem em trânsito e em repouso, link de uso único com expiração curta, e sem anexar dados sensíveis em canal aberto. Porque: o pacote de exportação concentra o perfil completo da pessoa e é alvo de interceptação.
17. **DEVE** aplicar as exceções à eliminação (obrigação legal de guarda, exercício de direitos em processo, interesse público, pesquisa, liberdade de expressão) por regra explícita, com decisão registrada, e informar o titular do motivo e da possibilidade de reclamação. Porque: recusa sem motivação é infração, e eliminação cega destrói provas e obrigações de guarda (ver [04-retencao-legal-e-suspensao-de-descarte](./04-retencao-legal-e-suspensao-de-descarte.md)).
18. **DEVE** executar a eliminação cobrindo bancos transacionais, índices, cache, filas, data lakes, logs com dados pessoais, ferramentas de terceiros e arquivos; para cópias derivadas e backup, aplicar o tópico de propagação (ver [07-propagacao-da-exclusao-e-eliminacao-definitiva](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: eliminar só na tabela principal deixa o dado vivo.
19. **DEVE** registrar evidência do atendimento sem reter o dado eliminado: tipo, data de recebimento, data da resposta, sistemas tocados, resultado por sistema, decisão e responsável. Porque: o controlador precisa demonstrar conformidade (ver [09-auditoria-de-dados](./09-auditoria-de-dados.md)).
20. **DEVE** preservar o dado sob pedido de acesso, confirmação ou portabilidade em aberto até a resposta, ainda que a retenção vença nesse intervalo: suspensão do tipo próprio no ponto central ([04](./04-retencao-legal-e-suspensao-de-descarte.md), regra 24), com vencimento, encerrada na resposta. Ela barra o descarte por prazo, não a eliminação que o próprio titular pediu; havendo os dois pedidos, responda o acesso primeiro. Porque: política de retenção curta não pode eliminar o dado antes da entrega.
21. **DEVE** calcular o prazo no recebimento, acompanhar com alertas antes do vencimento e escalar; a extensão permitida só vale se o titular for informado dentro do prazo original, com motivo. Porque: a extensão tardia não tem efeito.
22. **DEVE** limitar abuso do canal sem negar direito: rate limit por identidade e origem, detecção de pedidos em lote automatizados, CAPTCHA acessível, e tratamento de pedido manifestamente infundado ou excessivo por critério documentado, com ônus de demonstração do controlador. Porque: o canal é vetor de engenharia social e de negação de serviço operacional.
23. **EVITAR** cobrar pelo atendimento: a regra geral é gratuidade. Cobrança ou recusa só em pedido manifestamente infundado ou excessivo, interpretado de forma restrita. Porque: cobrança indevida inviabiliza o exercício do direito.
24. **DEVERIA** automatizar atendimento de ponta a ponta nos fluxos de baixo risco (autoatendimento de acesso e exportação para titular logado, correção de cadastro) e manter revisão humana nos de alto risco (eliminação com exceção, dado de terceiros, litígio). Porque: automação sem revisão em casos de julgamento produz decisões erradas.
25. **DEVE** projetar a pesquisa de dados do titular para não criar novo risco: o mecanismo de busca por pessoa tem controle de acesso, trilha de auditoria e não indexa mais dados do que o necessário. Porque: uma função "ache tudo sobre fulano" é, em si, uma superfície de abuso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Titular está autenticado no canal de autoatendimento | Aceite a sessão como verificação; para ações destrutivas (eliminação) peça reautenticação | Use verificação por código de uso único para o contato já cadastrado |
| Titular sem conta e dados não-identificados (ex.: identificador de dispositivo) | Peça apenas o identificador necessário para ligar ao registro (ex.: o identificador do dispositivo) | Informe a impossibilidade de identificar e registre a recusa motivada |
| Verificação de identidade fraca e dado de alto risco | Eleve o fator (código no contato já cadastrado, depois documento redigido) | Mantenha o mínimo; não colete documento por padrão |
| Pedido de acesso muito genérico sobre acervo grande | Entregue em camadas e ofereça ao titular refinar o escopo, sem condicionar a resposta | Entregue tudo de uma vez |
| Pedido de portabilidade | Exporte dados fornecidos e observados em formato aberto; excluir inferidos | Se o titular quer tudo, combine com a resposta de acesso |
| Titular pede transmissão direta a outro controlador | Ofereça API autenticada com consentimento explícito, se tecnicamente viável | Entregue o arquivo e deixe o titular enviar |
| Dado sujeito a obrigação legal de guarda | Recuse a eliminação desse dado, restrinja o uso a guarda, defina data de descarte e informe o titular | Elimine |
| Litígio em curso ou ordem de preservação | Suspenda a eliminação, bloqueie o uso e registre a razão | Siga o fluxo normal |
| Dado de terceiros misturado no pacote | Tarje o trecho de terceiros, entregue o restante, registre a ponderação | Se não separável, avaliar caso a caso com apoio jurídico |
| Dado existe só em backup | Siga a política de backup: marque para descarte no ciclo de rotação, impeça restauração do dado sem reaplicar a eliminação, informe o titular | Elimine na hora se a mídia permitir |
| Pedido repetido pelo mesmo titular | Responda de novo se houve mudança relevante nos dados; cobrança ou recusa só se excessivo, com prova | Atenda gratuitamente |
| Prazo não será cumprido | Informe o titular antes do vencimento, com motivo e nova data, dentro do que a lei permite | Responda no prazo |
| Revogação de consentimento | Cesse o tratamento fundado nele; elimine dados que dependiam só dele; mantenha os que têm outra base e informe qual | Se a revogação é de consentimento de marketing, aplique a supressão imediata |
| Oposição a tratamento por interesse legítimo | Avalie a prevalência de motivo legítimo e registre; marketing direto cessa sempre | Se procedente, cesse e elimine quando cabível |
| Decisão automatizada contestada | Reavalie e explique os critérios (resguardados segredos). Revisão por pessoa é exigida no GDPR e é a recomendação deste projeto também sob a LGPD | Mantenha o registro da decisão original |

> Nota (posição minoritária): parte da literatura de engenharia de privacidade defende que a verificação por documento oficial é o padrão mais seguro para pedidos de acesso sem conta. A posição dominante das autoridades europeias é a contrária: proporcionalidade e reaproveitamento da autenticação existente, com documento só por necessidade. O estudo de Di Martino et al. mostra que verificação frágil (identidade forjada com informação falsa ou pública conseguiu acesso completo em 15 de 55 organizações) vaza dados, o que reforça escalonar o fator por risco, sem fixar o mínimo nem o máximo como padrão único.

> Nota (prazos): GDPR fixa um mês, prorrogável por até dois meses com aviso motivado dentro do primeiro mês. LGPD fixa resposta imediata para confirmação e acesso simplificado e 15 dias para a declaração completa, e remete outros prazos à regulamentação da autoridade. Como meta de projeto, use o mais curto aplicável e meça o SLA internamente.

## Checklist

**Ao planejar**

- [ ] Existe inventário por sistema com chave de identificação do titular e responsável.
- [ ] Há ID de pessoa ou mapa de correlação entre identificadores, com acesso restrito e auditado.
- [ ] O canal de entrada está definido; pedidos por outros canais redirecionam ao workflow.
- [ ] Os tipos de pedido, estados, prazos e responsáveis do workflow estão modelados.
- [ ] A verificação de identidade foi desenhada por nível de risco e reaproveita a autenticação existente.
- [ ] Cada sistema e cada operador expõe uma interface de busca, exportação, correção e eliminação do titular, idempotente.
- [ ] O formato de exportação (esquema, metadados, exclusões) está documentado.
- [ ] As exceções à eliminação estão codificadas como regras com base legal, validade e revisão.
- [ ] A integração com retenção legal e suspensão de descarte impede eliminar dado sob pedido em aberto.
- [ ] A política de backup define como o dado eliminado deixa de ser restaurável.
- [ ] A evidência registrada não retém o conteúdo eliminado.
- [ ] Há proteção contra abuso do canal e contra o uso do pedido como vetor de coleta.

**Ao revisar**

- [ ] Todo armazenamento do inventário aparece na execução de um pedido de teste, inclusive logs, filas, cache, lake e terceiros.
- [ ] Um pedido de acesso para uma pessoa de teste devolve dados de todos os sistemas e nada de outra pessoa.
- [ ] A verificação não coleta mais dados do que o necessário e descarta o que coletou.
- [ ] O pacote de exportação é cifrado, de uso único e expira.
- [ ] Dados de terceiros foram tratados, com a decisão registrada.
- [ ] A eliminação deixou cópia derivada ou cache com dado vivo? Um teste busca o titular depois do atendimento.
- [ ] O pedido de eliminação só é respondido como concluído depois de todos os sistemas concluírem ou declararem isenção, e a suspensão criada pelo pedido de acesso termina.
- [ ] Prazo e extensão são medidos; alerta antes do vencimento funciona.
- [ ] Recusas e exceções têm motivo registrado e comunicação ao titular com a via de reclamação.
- [ ] Contratos com operadores prevêem prazo e interface para pedidos do titular.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Atendimento por planilha e e-mail, com cada equipe buscando "no seu sistema" | Workflow único com fan-out, inventário e consolidação |
| Pedido de cópia de documento para toda requisição | Reaproveitar login; escalar o fator só quando o risco exigir |
| Resposta de acesso só com dados do cadastro principal | Varrer todos os armazenamentos do inventário, incluindo logs, analytics e terceiros |
| "Veja seus dados no painel" como resposta a pedido de acesso | Entregar cópia completa e informações do tratamento em um só lugar |
| Exportação em imagem ou documento paginado | Formato estruturado, aberto, com esquema e metadados |
| Exportação inclui hash de senha ou dados de pagamento | Lista de exclusão explícita no gerador de exportação |
| Eliminação marca flag e o dado segue em índice, cache e lake | Orquestrar eliminação em todas as cópias e verificar depois |
| Eliminação executada apesar de litígio ou guarda obrigatória | Consultar suspensão e regras de guarda antes de executar |
| Dado eliminado volta com a restauração do backup | Registro de eliminações reaplicado a restaurações |
| Pedido de acesso respondido sem verificação a quem pede por e-mail com o nome | Verificação por contato previamente cadastrado ou fator equivalente |
| Fila de pedidos sem prazo nem dono; ninguém vê o vencimento | Estado, prazo e dono no modelo; alerta e escalonamento |
| Prorrogação comunicada após o mês | Aviso motivado dentro do prazo original |
| Recusa total por haver dado de terceiros no pacote | Tarjar só o trecho de terceiros |
| Evidência do pedido guarda o dado eliminado | Registrar metadados e resultado, não o conteúdo |
| Canal sem limites vira fonte de enumeração de contas ("existe cadastro?") | Resposta uniforme antes da verificação, rate limit, sem revelar existência |
| Pesquisa interna "tudo sobre a pessoa" aberta a toda a equipe | Acesso por função, justificativa e trilha de auditoria |

## Exemplo agnóstico

Modelo mínimo de pedido e orquestração, em pseudocódigo.

```
tabela pedido_titular(
  id, tipo,            -- CONFIRMACAO | ACESSO | CORRECAO | ELIMINACAO | PORTABILIDADE
                       -- | OPOSICAO | RESTRICAO | REVOGACAO | REVISAO_DECISAO
  canal, recebido_em, prazo_em, estado,   -- RECEBIDO | VERIFICANDO | EM_EXECUCAO
                                          -- | AGUARDANDO_ACESSO | REVISAO_HUMANA | RESPONDIDO | RECUSADO | DUPLICADO
  id_pessoa,           -- nulo até a verificação
  nivel_verificacao, representante_de,
  codigo_expira_em, id_original, id_suspensao,
  decisao, motivo, responsavel, respondido_em)

tabela tarefa_pedido(
  id, id_pedido, sistema, operacao, estado, tentativas, resultado_resumo, concluida_em)

-- Evidência: sem conteúdo do dado, apenas metadados
tabela evidencia_pedido(id_pedido, sistema, operacao, resultado, quando, quem)
```

```
funcao receber(canal, conteudo):                          # repetível por id da mensagem de entrada
  p = criar pedido(tipo = classificar(conteudo), recebido_em = agora())
  p.prazo_em = calcular_prazo(regime_aplicavel, tipo, p.recebido_em)
  se ja existe pedido aberto do mesmo titular alegado, tipo e janela: p.id_original = ele   # confirmado após verificar
  responder_ao_titular("pedido recebido", p.id)         -- resposta uniforme, sem revelar cadastro
  enfileirar(verificar_identidade, p.id)

funcao verificar_identidade(id):
  p = carregar(id)
  nivel = nivel_exigido(p.tipo, sensibilidade_dos_dados_alcancaveis)
  se titular autenticado no canal e nivel <= BAIXO: p.id_pessoa = sessao.pessoa ; expandir(p)
  senao: enviar_codigo_para_contato_cadastrado(p)       -- reenviável
         p.estado = VERIFICANDO ; p.codigo_expira_em = agora() + prazo_curto   -- estado gravado; ninguém fica esperando
  -- projete com o relógio correndo; se ele pode parar durante a verificação depende do regime

ao receber codigo(p, codigo):
  se p.estado = VERIFICANDO e valido(codigo) e agora() < p.codigo_expira_em:
    p.id_pessoa = dono do contato ; expandir(p)

funcao expandir(p):                                             -- repetível
  se p.id_original é pedido aberto da mesma pessoa e tipo: p.estado = DUPLICADO ; retornar
  se p.tipo em {CONFIRMACAO, ACESSO, PORTABILIDADE}:
    p.id_suspensao = criar_hold(tipo = pedido_titular, titular = p.id_pessoa,
                                vence_em = prazo máximo com prorrogação + folga)       -- tópico 04, regra 24
  se p.tipo == ELIMINACAO:
    se ha ACESSO ou PORTABILIDADE aberto da mesma pessoa:
      p.estado = AGUARDANDO_ACESSO ; retornar                   -- consolidar do outro pedido, ou monitorar, retoma
    abrir_pedido(ordem_id = p.id, p.id_pessoa)                  -- tópico 07 executa, com guarda, isenções e registro
  senao:
    para cada sistema em inventario.sistemas_com(p.id_pessoa):  -- tópico 02
      chaves = mapa_correlacao.chaves(p.id_pessoa, sistema)
      criar tarefa(sistema, operacao_para(p.tipo), chaves)      -- única por (pedido, sistema)
  p.estado = EM_EXECUCAO

funcao consolidar(p):                                           -- a cada tarefa concluída, quando o pedido do tópico 07 fecha, e por monitorar; repetível
  se p.estado != EM_EXECUCAO: retornar
  se p.tipo == ELIMINACAO:
    e = pedido de exclusao(ordem_id = p.id)
    se e.estado nao em {CONCLUIDO, CONCLUIDO_COM_ISENCAO, CANCELADO}: retornar
    resposta = o que foi eliminado, o que ficou retido, por que e ate quando, e o prazo dos backups
  senao:
    se existe tarefa nao concluida: retornar
    se p.tipo em {ACESSO, PORTABILIDADE}:
      pacote = montar(resultados, esquema_publicado, excluir = lista_de_exclusao(p.tipo))
      pacote = aplicar_protecao_de_terceiros(pacote)            -- tarja só o trecho afetado
      se p.tipo == PORTABILIDADE: restringir a dados fornecidos e observados
      resposta = publicar_cifrado(pacote, uso_unico = verdadeiro, expira_em = curto)
    senao: resposta = resultado por sistema
  registrar evidencia sem conteudo
  notificar(contato verificado de p, resposta)                  -- na eliminação, guardado só até este envio
  p.respondido_em = agora() ; p.estado = RESPONDIDO             -- só depois da notificação aceita
  liberar(p.id_suspensao)
  para cada pedido AGUARDANDO_ACESSO da mesma pessoa: expandir(pedido)

funcao monitorar():
  para cada p em VERIFICANDO com codigo_expira_em vencido:
    reenviar uma vez ; depois recusar(p, "identidade não verificada")   -- informa a via de reclamação
  para cada p em AGUARDANDO_ACESSO sem acesso aberto: expandir(p)
  para cada p em EM_EXECUCAO: consolidar(p)             -- recupera chamada perdida
  para cada p com estado aberto:
    se agora() > p.prazo_em - margem: alertar(p.responsavel) ; escalar se necessario
    se prazo prorrogavel e tarefas pendentes: notificar_titular_da_extensao(p) antes do prazo original
```

Formato de exportação sugerido: um arquivo por categoria (cadastro, contatos, transações, histórico de uso, preferências e consentimentos), em formato textual estruturado, com um manifesto que lista os arquivos, o esquema de cada campo, a data de geração e as exclusões declaradas.

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers*, Manning, 2022, capítulos 7 (exclusão de dados) e 8 (exportação de dados do usuário e DSAR) — https://www.manning.com/books/data-privacy — embasa: tratamento de exclusão e exportação para titular como capacidades técnicas de engenharia (a página aberta traz apenas descrição e escopo; texto do capítulo não aberto: citado por conhecimento consolidado, e as regras correspondentes estão confirmadas nas fontes abertas abaixo).

**Artigos/papers**

- EDPB, *Guidelines 01/2022 on data subject rights – Right of access*, versão 2.1, adotada em 28/03/2023, com correção de 30/05/2024 — https://www.edpb.europa.eu/system/files/2023-04/edpb_guidelines_202201_data_subject_rights_access_v2_en.pdf — embasa: verificação proporcional, uso de autenticação existente, cópia de documento inadequada, busca em todos os sistemas e operadores, dados de terceiros, camadas, prazos e suspensão do relógio durante a verificação de identidade pedida sem demora (§ 159), backup, pedidos excessivos.
- Article 29 Working Party, *Guidelines on the right to data portability* (WP 242 rev.01), 2017 — https://ec.europa.eu/newsroom/article29/redirection/document/45685 — embasa: escopo (dados fornecidos e observados, não inferidos), formato estruturado e legível por máquina, interoperabilidade, metadados, dados de terceiros, API, segurança na entrega.
- Di Martino et al., *Personal Information Leakage by Abusing the GDPR Right of Access*, SOUPS 2019 — https://www.usenix.org/conference/soups2019/presentation/dimartino — embasa: o canal de acesso como vetor de engenharia social (15 de 55 organizações vazaram dados com identidade forjada) e a necessidade de política de verificação.

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- GDPR, art. 12 — https://gdpr-info.eu/art-12-gdpr/ — embasa: forma, prazo de um mês e extensão, recusa motivada, verificação de identidade, gratuidade, pedido manifestamente infundado ou excessivo.
- GDPR, art. 17 — https://gdpr-info.eu/art-17-gdpr/ — embasa: hipóteses de eliminação, dever de informar terceiros e exceções.
- GDPR, art. 22 — https://gdpr-info.eu/art-22-gdpr/ — embasa: direito a intervenção humana na decisão automatizada (22(3)).
- Lei nº 13.709/2018 (LGPD), arts. 15 a 22 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: catálogo de direitos, prazos de confirmação e acesso, gratuidade, comunicação a agentes com quem houve compartilhamento, exceções de conservação do art. 16, revisão de decisão automatizada (art. 20, com o § 3º vetado).
