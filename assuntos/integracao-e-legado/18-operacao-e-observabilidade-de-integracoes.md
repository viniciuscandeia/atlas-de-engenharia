---
assunto: integracao-e-legado
topico: operacao-e-observabilidade-de-integracoes
resumo: "Como operar integrações com parceiros: detectar o que não chegou, correlacionar identificadores, guardar trilha para disputa, reenviar e reprocessar com segurança, manter inventário vivo e medir saúde por parceiro."
quando_ler: "ao projetar a operação de uma integração nova, ao definir alarmes de arquivo, evento ou lote ausente, ao desenhar a trilha de mensagens trocadas, ao especificar ferramentas de reenvio para suporte ou ao montar o inventário de integrações"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/08-indisponibilidade-de-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, observabilidade-e-operacao, mensageria-e-processamento-assincrono, seguranca-por-design, componentes-comuns-de-produto]
---
# Operação e observabilidade de integrações

## Conceitos

**Por que integração exige operação própria.** Dentro de um sistema, falha costuma ser visível: exceção, processo parado, métrica fora do normal. Em integração, a falha mais comum e mais cara é a **ausência**: o arquivo que não chegou, o evento que o parceiro nunca enviou, o lote que rodou com metade das linhas, o campo que passou a vir vazio. Nenhum componente nosso falhou, então nenhum alarme de erro dispara. Os controles de observabilidade em geral (logs, métricas, traces, SLO, alertas, incidentes) estão em [observabilidade-e-operacao](../observabilidade-e-operacao/). Este tópico trata do que é específico de integrações: o outro lado é de terceiros, não controlamos o relógio, o formato nem o código dele, e a prova do que aconteceu precisa convencer uma pessoa de fora da nossa empresa.

**Cinco perguntas que a operação precisa responder a qualquer momento:**

1. O que deveria ter chegado e ainda não chegou? (ausência)
2. O que chegou, mas diferente do normal em volume, formato ou conteúdo? (mudança silenciosa)
3. O que exatamente foi trocado com o parceiro no caso X, e quando? (trilha e prova)
4. Como corrijo o caso X sem criar duplicidade nem inconsistência? (reenvio e reprocessamento)
5. Quem é o dono desta integração, qual o contrato, quem chamar do outro lado? (inventário)

**Pontos de integração são o maior risco de estabilidade.** Toda chamada para fora do processo pode degradar ou derrubar o sistema; por isso a integração precisa de monitoramento próprio, de limites de tempo e de isolamento (ver [08](./08-indisponibilidade-de-terceiros.md)). Operar é manter essa visão contínua, não só reagir a erros.

**Padrões de gerenciamento de sistema de integração.** O catálogo de padrões de integração define um pequeno vocabulário para isso (ver [02](./02-padroes-de-integracao-empresarial.md)):

- **Armazém de mensagens (Message Store):** um local central que guarda informação sobre cada mensagem trocada. A cópia chega ao armazém por um canal separado, disparada em modo "enviar e esquecer", para não atrasar o fluxo principal. Como guardar mensagens completas multiplica custo e tráfego, é comum guardar só campos-chave (identificador, canal, instante) mais uma referência ao conteúdo.
- **Derivação (Wire Tap):** componente que consome cada mensagem de um canal e a publica, sem alteração, no canal original e num canal secundário de análise. A análise vive fora do caminho principal, então não altera a solução existente.
- **Histórico da mensagem (Message History):** lista, no cabeçalho, de todos os componentes pelos quais a mensagem passou desde a origem; cada componente acrescenta uma entrada. Serve para analisar o fluxo e avaliar impacto de mudança de formato. Em agregação, o histórico pode ser árvore (linhagem completa) ou lista só da entrada dominante.
- **Barramento de controle (Control Bus):** canais dedicados ao gerenciamento dos componentes, separados dos canais de dados do negócio. Custo: cada componente passa a conectar-se a dois subsistemas.

Esses padrões são a base conceitual; a implementação real pode ser uma tabela de trocas, um índice de busca ou um repositório de objetos, desde que cumpra a função.

**Sinal de "pulso" (heartbeat) e alarme por ausência.** Em vez de vigiar a falha, vigia-se a falta do sucesso: o processo esperado emite um sinal ao terminar com êxito, e a ausência do sinal dentro de uma janela é o alarme. Isso cobre processo que nunca iniciou, agendamento removido, execução travada, parceiro que não enviou e agendador morto, casos em que não existe código de saída para inspecionar. É a técnica central deste tópico; aplicada a arquivos ver [12](./12-integracao-por-arquivo.md), a lotes ver [13](./13-integracao-em-lote.md), a polling ver [10](./10-polling-e-sincronizacao-incremental.md).

**Esperado versus recebido.** Detectar ausência exige saber o que era esperado. A fonte do esperado é um **calendário de expectativas** por integração: frequência, horário, janela de tolerância, volume típico, formato. Sem calendário não há como alarmar ausência; há apenas silêncio.

**Correlação.** Cada troca atravessa pelo menos dois sistemas com identificadores distintos. A operação só investiga se consegue ligar: o identificador interno, o identificador do parceiro, o identificador da mensagem ou arquivo e o identificador de lote ou de negócio.

## Regras

### Detecção de ausência

1. **DEVE** cadastrar, para cada integração de entrada, uma expectativa explícita: o que deve chegar, quando, com tolerância e volume típico. Porque: sem expectativa registrada, ausência é indistinguível de dia calmo.
2. **DEVE** alarmar pela ausência do sinal de sucesso dentro da janela, e não apenas pela presença de erro. Porque: a falha mais comum em integração é a que não produz nenhum evento.
3. **DEVE** calibrar a janela de tolerância pelo pior caso normal (fechamento de mês, feriado, execução longa), não pela média. Porque: janela pela média gera alarme falso recorrente, e a equipe aprende a ignorar o alarme.
4. **DEVERIA** tratar o calendário do parceiro como dado: dias úteis, feriados locais, janelas de manutenção e horário de verão. Porque: parceiro em outro fuso ou país não segue o nosso calendário, e a ausência "esperada" varia.
5. **DEVERIA** usar, para execuções frequentes, alarme na segunda ausência consecutiva, e para execuções diárias ou menos frequentes, alarme na primeira. Porque: a tolerância a jitter deve crescer com a frequência, enquanto um item diário perdido já custa um dia inteiro.
6. **DEVE** emitir o sinal de pulso apenas após o sucesso verificado (arquivo íntegro, contagem conferida, confirmação gravada), nunca ao simples término do processo. Porque: encerrar com código zero pode esconder sucesso parcial.
7. **DEVE** isolar a falha do próprio emissor de pulso: falha ao enviar o sinal não pode derrubar o trabalho de negócio. Porque: a observabilidade não deve criar uma nova causa de indisponibilidade.
8. **DEVERIA** emitir também sinal de início, para medir duração e detectar execução travada, e usar um identificador de série que pareie início e fim quando há execuções sobrepostas. Porque: sem o início, execução que trava e execução que não começou parecem iguais.
9. **DEVERIA** pedir ao parceiro um sinal ativo quando não há movimento esperado todos os dias (arquivo vazio de controle, mensagem de "nada a informar", evento de teste periódico). Porque: sem isso não se distingue "nada aconteceu" de "o canal quebrou".

### Mudança silenciosa de volume e de formato

10. **DEVE** registrar por execução métricas de conteúdo: contagem de registros, soma de controle de valores, tamanho, quantidade de rejeições. Porque: um arquivo ou lote pode chegar no horário e vir truncado.
11. **DEVE** comparar o volume de cada execução com uma linha de base própria da integração (mesmo dia da semana, mesmo ponto do mês) e alarmar queda ou salto fora da faixa. Porque: queda de 50% sem erro é o sintoma típico de parceiro com defeito ou filtro novo.
12. **DEVERIA** usar linha de base por parceiro e sazonalidade, e não limite único global. Porque: parceiros têm perfis de volume radicalmente diferentes.
13. **DEVE** validar o contrato a cada recebimento (estrutura, tipos, domínios de valores, campos obrigatórios) e tratar desvio como evento operacional visível, não como erro enterrado em log. Porque: o parceiro muda formato sem avisar e o dano aparece tarde, longe da origem.
14. **DEVERIA** medir a taxa de campos vazios, valores desconhecidos de domínio e campos novos não mapeados, por integração. Porque: mudança semântica (mesmo formato, significado diferente) só aparece em distribuição de valores.
15. **DEVERIA** registrar a versão do contrato ou formato declarada em cada troca. Porque: permite saber quais mensagens foram produzidas sob qual formato quando houver disputa.
16. **EVITAR** descartar silenciosamente registros inválidos. Porque: descarte sem contagem e sem alerta vira perda de dados invisível; conte, guarde em quarentena e alarme por taxa (ver [03](./03-modelo-canonico-e-traducao-de-dados.md) e [04](./04-camada-anticorrupcao.md)).

### Correlação e trilha de mensagens

17. **DEVE** gerar, na entrada ou na saída de cada troca, um identificador de correlação nosso e propagá-lo em todos os registros internos relacionados. Porque: é a chave para reconstruir o percurso de uma troca em vários componentes.
18. **DEVE** guardar junto o identificador atribuído pelo parceiro (de mensagem, de arquivo, de lote, de protocolo de recebimento) e o identificador de negócio. Porque: o parceiro só reconhece os identificadores dele.
19. **DEVE** guardar, para cada troca: sentido (entrada ou saída), parceiro, canal, versão do contrato, instante de recebimento ou envio, tamanho, resumo criptográfico do conteúdo (hash), situação do processamento, resultado, tentativas e referência ao conteúdo bruto. Porque: com esse conjunto é possível investigar, provar e reprocessar.
20. **DEVE** guardar o conteúdo bruto original exatamente como trocado (antes de qualquer tradução) por um prazo definido, em armazenamento imutável por escrita única. Porque: sem o original não se contesta nem se reprocessa; a versão traduzida já perdeu informação.
21. **DEVE** guardar também as confirmações do parceiro (recibos, acks, códigos de resposta, assinaturas de recebimento) como parte da trilha. Porque: o recibo é a prova de entrega que encerra a maioria das disputas.
22. **DEVERIA** acrescentar um histórico de passagem à troca (quais etapas e componentes tocaram, com instantes). Porque: dá a linha do tempo da troca sem varrer logs de cada componente.
23. **DEVERIA** guardar o conteúdo completo apenas quando exigido por contrato, risco ou reprocessamento, e caso contrário somente campos-chave mais hash e referência. Porque: conteúdo completo multiplica custo e amplia a superfície de dados sensíveis.
24. **DEVE** aplicar à trilha as mesmas regras de dados pessoais e sigilo do conteúdo original: mascaramento onde couber, controle de acesso, retenção e descarte. Porque: a trilha duplica dados sensíveis (ver [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)).
25. **DEVE** sincronizar relógios e registrar instantes em formato universal com fuso explícito. Porque: disputa de "quem enviou antes" falha com relógios divergentes ou fusos implícitos (ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/)).
26. **EVITAR** que a trilha de integração seja o único registro de ação humana sensível. Porque: a trilha de auditoria de segurança é outro controle, tratado em [seguranca-por-design](../seguranca-por-design/); aqui a trilha é operacional e probatória da troca.

### Reenvio e reprocessamento manual

27. **DEVE** oferecer à operação ferramentas para: consultar trocas por qualquer identificador, ver conteúdo original e resultado, reenviar uma saída, reprocessar uma entrada, marcar como tratada e anotar motivo. Porque: sem elas, correção vira acesso direto a base de dados em produção.
28. **DEVE** garantir idempotência em todo reprocessamento e reenvio. O reenvio usa a chave de deduplicação original e é ignorado se já entregue. O reprocessamento converge: grava o resultado por chave de item com a versão da regra e substitui o anterior; repetir com a mesma versão não muda nada, e com versão nova corrige. Porque: "já vi, ignoro" faria o reprocessamento pular justamente os itens gravados com a regra errada, e o operador sob pressão repete a ação, e o parceiro pode receber duas vezes. Ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) para a mecânica de fila e de dead letter, que não é repetida aqui.
29. **DEVE** distinguir três operações com nomes e permissões diferentes: **reprocessar** (reaplicar a entrada original nas nossas regras), **reenviar** (mandar de novo ao parceiro o mesmo conteúdo) e **corrigir e reemitir** (gerar conteúdo novo e ligá-lo ao original). Porque: o efeito no parceiro é diferente, e confundir as três gera duplicidade ou perda de rastreabilidade.
30. **DEVE** exigir, para operações em lote ou de risco, pré-visualização do efeito (quantos itens, quais) e confirmação. Porque: reprocessar milhares de itens por engano é um incidente maior que o original.
31. **DEVE** registrar quem executou, quando, sobre o quê, com qual motivo e qual resultado. Porque: a ação manual altera o estado do negócio e precisa ser explicável.
32. **DEVERIA** permitir reprocessamento por critério (parceiro, intervalo, tipo de falha) com limite de taxa e possibilidade de interrupção. Porque: reprocessar em massa pode sobrecarregar o parceiro ou os nossos sistemas.
33. **DEVERIA** automatizar apenas ações seguras, idempotentes e reversíveis (nova tentativa de envio travado), com interruptor que desliga a repetição automática quando a taxa de sucesso cai abaixo de limite. Porque: repetição cega mascara problema maior e pode inundar o parceiro.
34. **DEVERIA** acompanhar a taxa de repetições e de entregas duplicadas por mil trocas. Porque: aumento indica degradação do parceiro ou defeito de idempotência.
35. **EVITAR** reprocessar a partir da versão traduzida ou editar o conteúdo original no lugar. Porque: destrói a prova e impede repetir o reprocessamento com regras corrigidas.

### Pendências e tratamento

36. **DEVE** manter uma fila operacional de pendências (trocas rejeitadas, em quarentena, sem correspondência, aguardando parceiro), com estado, dono, prazo e motivo classificado. Porque: pendência sem dono envelhece até virar divergência contábil ou reclamação.
37. **DEVE** classificar falhas por tipo (conectividade, autenticação, formato, validação de negócio, divergência de dados, atraso do parceiro, nossa falha) e rotear ao responsável de cada tipo. Porque: o tipo define quem age e o que se diz ao parceiro.
38. **DEVERIA** medir idade e quantidade de pendências por parceiro e alarmar acúmulo e envelhecimento. Porque: a fila que cresce sem alarme é falha silenciosa.
39. **DEVERIA** fechar o ciclo com reconciliação periódica contra a visão do parceiro (ver [11](./11-reconciliacao-com-sistemas-externos.md)). Porque: a trilha mostra o que trocamos; só a reconciliação mostra o que o parceiro considera ter recebido.

### Saúde por parceiro

40. **DEVE** expor um painel por parceiro e por integração com, no mínimo: situação do pulso (último sucesso), atraso em relação ao esperado, taxa de sucesso, taxa de rejeição, volume versus linha de base, idade da pendência mais antiga e latência de confirmação. Porque: a saúde de integração é um conjunto pequeno e comparável, não uma única cor.
41. **DEVE** definir objetivos por integração derivados do contrato (por exemplo, percentual de entregas dentro da janela combinada) e medi-los por parceiro, tipo e janela móvel. Porque: o acordo com o parceiro é o critério de êxito, não a disponibilidade interna.
42. **DEVERIA** alarmar pelo risco de descumprir o acordo (sintoma visível ao negócio ou ao parceiro) e não por métrica de baixo nível; reservar métricas de causa para diagnóstico. Porque: alarme acionável e urgente evita fadiga. Ver [observabilidade-e-operacao](../observabilidade-e-operacao/) para a disciplina geral de alertas.
43. **DEVERIA** agrupar, deduplicar e inibir alarmes (uma indisponibilidade de parceiro gera um alarme, não cinquenta), com rótulos de parceiro, equipe e gravidade para roteamento. Porque: tempestade de alarmes esconde o sinal.
44. **DEVERIA** medir também o lado da dependência de sinais externos que não controlamos (códigos de resposta, tempo de resposta, limites de uso consumidos) por parceiro. Porque: degradação do parceiro costuma anteceder a falha (ver [06](./06-consumo-de-apis-de-terceiros.md), [08](./08-indisponibilidade-de-terceiros.md)).
45. **DEVERIA** monitorar em integrações com webhooks a taxa de recebimento, de duplicatas e de eventos fora de ordem, e a distância entre eventos recebidos e o estado visto por consulta (ver [09](./09-consumo-de-webhooks-de-terceiros.md)). Porque: webhook perdido não gera erro; só a comparação revela.

### Inventário e documentação

46. **DEVE** manter um inventário de integrações com registro por integração: nome, sentido, parceiro, finalidade de negócio, dono interno e substituto, contato técnico e de negócio no parceiro, protocolo e formato, versão do contrato, ambientes e endereços, credenciais (apenas referência ao cofre), calendário de execução e de manutenção, SLA acordado, dados trocados e sua classificação, painel e alarmes ligados, runbook e data da última revisão. Porque: no incidente, a primeira pergunta é de quem é isto e quem chamar.
47. **DEVE** tornar o inventário parte do fluxo de entrega: criar, alterar ou desligar integração exige atualizar o registro. Porque: inventário em planilha paralela apodrece em semanas.
48. **DEVERIA** derivar parte do inventário da própria configuração e da telemetria (o que realmente trocou mensagens nos últimos N dias) e comparar com o cadastro manual. Porque: a diferença revela integração sem dono e cadastro de integração morta.
49. **DEVERIA** exigir revisão periódica de dono, contato e contrato, e sinalizar registros vencidos. Porque: pessoas e parceiros mudam.
50. **DEVERIA** guardar o contrato técnico e comercial e o histórico de mudanças acordadas (quem avisou, quando, o quê). Porque: sustenta a contestação quando o parceiro altera algo sem aviso.
51. **DEVERIA** manter para cada integração um runbook: sintomas, primeiras verificações, quem acionar, como reenviar e reprocessar, quando desligar o envio automático, o que comunicar. Porque: o incidente à noite é conduzido por quem não escreveu a integração.
52. **EVITAR** depender de uma pessoa como único detentor do conhecimento ou do contato do parceiro. Porque: é o fator de risco mais comum em legado.

### Comunicação com o parceiro durante incidentes

53. **DEVE** ter canal e contato de operação acordados com cada parceiro crítico antes do incidente, incluindo horário de atendimento e escalonamento. Porque: procurar contato durante a falha estende a indisponibilidade.
54. **DEVE** abrir a comunicação com dados que o parceiro consegue verificar: identificadores dele, instantes com fuso, hashes, trecho da trilha, recibos e a descrição do sintoma. Porque: relato vago gera ida e volta; evidência encerra a discussão.
55. **DEVERIA** definir modelos de mensagem de incidente (detecção, impacto, ação, previsão, resolução) e um registro cronológico único do incidente. Porque: reduz o tempo de decisão e preserva o histórico para o pós-incidente.
56. **DEVERIA** avisar o parceiro antes de reprocessar ou reenviar em massa, combinando janela, volume e tratamento de duplicatas. Porque: o parceiro pode ter efeitos colaterais não idempotentes.
57. **DEVERIA** prever avisos aos nossos clientes internos e, quando houver obrigação contratual ou regulatória, aos externos. Porque: o impacto de uma integração parada atinge quem não conhece o parceiro.
58. **DEVE** tratar a gestão do incidente e o postmortem conforme [observabilidade-e-operacao](../observabilidade-e-operacao/), acrescentando a ação de integração: atualizar expectativas, alarmes, inventário e acordo com o parceiro. Porque: o incidente de integração só termina quando o controle que faltou existe.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Integração de entrada com cadência previsível (arquivo, lote, evento periódico) | Calendário de expectativa + alarme por ausência do sinal de sucesso | Peça ao parceiro um sinal ativo periódico para criar cadência verificável |
| Integração de entrada sem cadência (evento esporádico) | Alarmar por queda de volume em janela móvel contra linha de base e por silêncio prolongado | Reconciliação periódica com o parceiro como rede de segurança (ver [11](./11-reconciliacao-com-sistemas-externos.md)) |
| Integração de saída | Exigir recibo do parceiro e alarmar por recibo ausente dentro do prazo | Se não há recibo, reconciliação por consulta ou relatório do parceiro |
| Execução pode durar muito mais em dias especiais | Janela pelo pior caso normal + sinal de início para medir duração | Calendário de exceções por data |
| Execuções mais de uma vez por hora | Alarme na segunda ausência consecutiva | Execução diária ou rara: alarme na primeira ausência |
| Contrato exige prova de conteúdo ou há disputas frequentes | Guardar conteúdo bruto completo, hash e recibo, com imutabilidade e retenção definida | Guardar só campos-chave, hash e referência |
| Conteúdo é sensível ou pessoal | Trilha com mascaramento, acesso restrito e retenção mínima | Se a prova exige o conteúdo, cofre separado com acesso auditado |
| Falha é transitória e a ação é idempotente | Nova tentativa automática com limite e interruptor por taxa de sucesso | Fila de pendência para decisão humana |
| Ação afeta muitos itens ou o parceiro | Pré-visualização, confirmação, limite de taxa e aviso ao parceiro | Ação unitária com confirmação simples |
| Erro é de formato do parceiro | Quarentena + alarme por taxa + contato com o parceiro com evidência | Ajustar a tradução só se o contrato permitir a variação |
| Erro é nosso (regra, mapeamento) | Corrigir, reprocessar a partir do original com a nova versão da regra, registrar o lote reprocessado | Se o original foi perdido, reconstruir do parceiro e registrar a lacuna |
| Integração sem dono ou sem contato | Tratar como risco: atribuir dono e contato antes de qualquer outra melhoria | Se o parceiro não responde, tratar a integração como fornecedor de risco (ver [17](./17-dependencia-de-fornecedores-e-multiplos-provedores.md)) |
| Muitas integrações com perfis parecidos | Painel e alarmes por modelo, parametrizados por integração | Poucas integrações heterogêneas: painel por integração desenhado à mão |
| Integração via plataforma de integração com monitoramento embutido | Usar a visão da plataforma e ainda manter os controles de ausência, volume e conteúdo | Monitoramento próprio mínimo conforme as Regras |

> Nota (posição minoritária): parte da prática de operação recomenda alarmes baseados em detecção de anomalia estatística em vez de limites explícitos e calendário de expectativa. A posição dominante, adotada aqui, é começar por expectativa explícita (calendário e faixas por integração) por ser compreensível e auditável, e acrescentar detecção de padrão onde a sazonalidade for complexa demais para regras manuais.

> Nota (posição minoritária): alguns defendem guardar sempre a mensagem completa de toda troca. A posição dominante é guardar completo só quando contrato, risco ou reprocessamento exigem, porque o custo de armazenamento, de tráfego e de exposição de dados é real.

## Checklist

**Ao planejar**

- [ ] Cada integração de entrada tem expectativa registrada (frequência, horário, tolerância, volume típico, formato) e alarme por ausência.
- [ ] Cada integração de saída tem prazo esperado de recibo e alarme por recibo ausente.
- [ ] Janelas de tolerância calibradas pelo pior caso normal e calendário do parceiro (feriados, fusos, manutenção) modelado.
- [ ] Pulso emitido só após sucesso verificado; sinal de início previsto; falha de emissão do pulso não derruba o negócio.
- [ ] Métricas de conteúdo definidas (contagem, soma de controle, rejeições) e linha de base por parceiro.
- [ ] Validação de contrato a cada recebimento, com quarentena e contagem, sem descarte silencioso.
- [ ] Identificadores de correlação definidos: nosso, do parceiro, do lote ou arquivo, de negócio.
- [ ] Esquema da trilha definido (campos, conteúdo bruto imutável, recibos, hash, retenção, mascaramento, acesso).
- [ ] Ferramentas de operação especificadas: busca, visualização, reenvio, reprocessamento, quarentena, anotação.
- [ ] Idempotência e chave de deduplicação definidas para reenvio e reprocessamento.
- [ ] Permissões separadas para reprocessar, reenviar e corrigir e reemitir; pré-visualização e confirmação para lote.
- [ ] Painel por parceiro e objetivos derivados do contrato definidos.
- [ ] Registro de inventário preenchido: dono, substituto, contatos, contrato, calendário, runbook, alarmes.
- [ ] Canal e contato de incidente acordados com o parceiro, com horário e escalonamento.

**Ao revisar**

- [ ] Simular a ausência (parar o envio de teste) e confirmar que o alarme dispara no prazo e vai ao dono certo.
- [ ] Simular queda de volume e mudança de formato e confirmar detecção.
- [ ] Escolher uma troca real e reconstruir o percurso completo só com a trilha, incluindo recibo.
- [ ] Reprocessar duas vezes o mesmo caso e confirmar que não duplica.
- [ ] Verificar que alarmes são acionáveis, agrupados e sem tempestade em indisponibilidade do parceiro.
- [ ] Verificar que o inventário bate com a telemetria (nenhuma integração ativa sem registro, nenhum registro de integração morta).
- [ ] Verificar retenção, mascaramento e acesso da trilha.
- [ ] Verificar que cada ação manual deixa registro de quem, quando, o quê e por quê.
- [ ] Verificar que o runbook foi testado por alguém que não o escreveu.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Descobre-se a falta do arquivo ou do evento quando o parceiro ou o cliente reclama | Calendário de expectativa e alarme por ausência do sinal de sucesso |
| Alarmes só para erro, nunca para silêncio | Inverter o modelo: alarmar a falta de sucesso na janela |
| Pulso emitido ao fim do processo, mesmo com sucesso parcial | Emitir só após verificação de contagem e integridade |
| Janela de tolerância pela média; alarmes falsos recorrentes e ignorados | Calibrar pelo pior caso normal e tratar exceções por calendário |
| Arquivo chega no horário, mas com metade das linhas, e ninguém vê | Métricas de conteúdo e comparação com linha de base |
| Parceiro muda formato e o erro aparece semanas depois em outro sistema | Validação de contrato na entrada, quarentena e alarme por taxa |
| Registros inválidos descartados sem contagem | Quarentena, contagem e alarme por taxa |
| Só existe o dado traduzido; o original foi perdido | Guardar o conteúdo bruto imutável com retenção definida |
| Disputa com o parceiro resolvida por troca de mensagens e opiniões | Trilha com identificadores dele, hash, instantes com fuso e recibo |
| Correlação impossível: cada sistema usa seus identificadores sem ligação | Identificador de correlação propagado + identificador do parceiro guardado |
| Suporte corrige acessando diretamente a base de produção | Ferramentas de reenvio e reprocessamento com idempotência, confirmação e registro |
| Reenvio duplica pagamentos, pedidos ou notificações | Chave de deduplicação e reprocessamento idempotente; aviso ao parceiro |
| Repetição automática infinita mascara o problema e inunda o parceiro | Limite, espera crescente e interruptor por taxa de sucesso |
| Fila de pendências sem dono nem prazo | Estado, dono, prazo, classificação por tipo e alarme de envelhecimento |
| Painel mostra só disponibilidade do nosso sistema, tudo verde com dados incorretos | Saúde por parceiro: atraso, volume, rejeição, conteúdo e confirmação |
| Uma indisponibilidade do parceiro gera dezenas de alarmes | Agrupamento, deduplicação e inibição por parceiro |
| Inventário em planilha sem atualização; ninguém sabe quem é o dono | Inventário no fluxo de entrega, derivado da telemetria e revisado periodicamente |
| Único contato do parceiro é um colega que saiu da empresa | Contato de operação e escalonamento registrados e revisados |
| Incidente: descobre-se tarde quem chamar e o que dizer | Runbook por integração e modelos de comunicação |
| Trilha guarda dados pessoais sem controle e para sempre | Mascaramento, acesso restrito, retenção mínima |

## Exemplo agnóstico

Esquema neutro: expectativa, troca registrada e pendência.

```
-- Expectativa: o que deve chegar, quando, com que tolerância
expectativa_integracao(
  id_expectativa, id_integracao, id_parceiro, tipo_item,   -- 'arquivo', 'evento', 'lote'
  regra_agenda,           -- ex.: "dias úteis às 06:00 (fuso do parceiro)"
  tolerancia_minutos,     -- pior caso normal, não a média
  alarme_apos_ausencias,  -- 1 para diário; 2 para frequência alta
  volume_minimo, volume_maximo,   -- faixa da linha de base
  versao_contrato, dono, ativo)

-- Troca: cada item enviado ou recebido
troca_integracao(
  id_troca, id_correlacao,           -- nosso
  id_externo_parceiro, id_negocio,   -- dele e do negócio
  id_integracao, id_parceiro, sentido,   -- 'entrada' | 'saida'
  versao_contrato, recebida_em, tamanho, hash_conteudo,
  ref_conteudo_bruto,                -- armazenamento imutável
  situacao,         -- 'recebida','validada','processada','rejeitada','quarentena','reprocessada'
  motivo_rejeicao, qtd_registros, soma_controle,
  recibo_parceiro, recibo_em, tentativas)

-- Ação manual: quem fez o quê
acao_operacao(
  id_acao, id_troca, tipo,       -- 'reprocessar' | 'reenviar' | 'corrigir_e_reemitir' | 'anotar'
  executada_por, executada_em, motivo, resultado, id_troca_derivada)
```

Verificação periódica de ausência (pseudocódigo):

```
para cada expectativa ativa:
    // janelas com fim + tolerância já passados, desde a última verificada; respeita calendário do parceiro
    para cada janela em ocorrencias_vencidas(expectativa, agora):
        chegadas  = trocas(id_integracao, janela)
        recebidas = chegadas com situacao em ('processada','validada','reprocessada')
        se vazio(recebidas) e não vazio(chegadas):
            alarmar(dono(expectativa), "chegou e não foi aceito", janela, situacoes(chegadas))
        senao se vazio(recebidas):
            registrar_ausencia_se_nova(expectativa, janela.inicio)    // única por (expectativa, janela.inicio)
            se ausencias_consecutivas(expectativa, até janela) >= expectativa.alarme_apos_ausencias:
                alarmar(dono(expectativa), "item esperado não chegou", janela, contato_parceiro)
        senao se contagem(recebidas) fora de [volume_minimo, volume_maximo]:
            alarmar(dono(expectativa), "volume fora da faixa", contagem, faixa)
        marcar_verificada(expectativa, janela)     // só agora; alarme deduplicado por (expectativa, janela, motivo)
```

Reprocessamento seguro (pseudocódigo):

```
funcao reprocessar(id_troca, usuario, motivo):
    troca = buscar(id_troca)
    exigir permissao(usuario, 'reprocessar', troca.id_integracao)
    original = ler_imutavel(troca.ref_conteudo_bruto)        // nunca a versão traduzida
    verificar hash(original) == troca.hash_conteudo
    previa = simular(original)                                // quantos itens, quais efeitos
    confirmar(usuario, previa)
    para cada item em original:
        // grava só se (versao_do_dado, versao_regra) for maior que a gravada: repetir não muda nada,
        // regra nova corrige, e dado antigo não sobrescreve dado mais novo.
        // efeito externo já emitido não é repetido: gera ajuste com chave (chave do item, versao_regra)
        aplicar_convergente(chave = troca.id_integracao + troca.id_parceiro + item.id_negocio,
                            versao_regra = atual, versao_do_dado = item.versao)
    registrar acao_operacao(id_troca, 'reprocessar', usuario, motivo, resultado)
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo "System Management" (Message Store, Wire Tap, Message History, Control Bus) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageStore.html — embasa: armazém central de mensagens, campos-chave em vez de mensagem completa, cópia por canal separado.
- Betsy Beyer, Chris Jones, Jennifer Petoff e Niall Murphy (orgs.), *Site Reliability Engineering*, capítulo 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: alarmar por sintomas acionáveis e urgentes, separar sintoma de causa, monitoramento caixa-preta e caixa-branca, evitar ruído de alarme.
- Michael T. Nygard, *Release It!*, capítulo "Integration Points" (não aberto: citado por conhecimento consolidado) — embasa: pontos de integração como principal risco de estabilidade e necessidade de limites de tempo e isolamento; a regra aparece também na regra de monitoramento contínuo das fontes abertas acima.

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- "Your cron job did not fail. It never ran." — https://dev.to/dcwiklik/your-cron-job-did-not-fail-it-never-ran-31o — embasa: modelo de pulso, falhas que não geram erro, sinais de início, sucesso e falha, janela pelo pior caso, alarme na segunda ausência para alta frequência, duração por mediana móvel, contagem de linhas contra sucesso parcial.
- "Monitoring, Alerting, and Incident Response for Enterprise MFT Platforms" — https://dev.to/beefedai/monitoring-alerting-and-incident-response-for-enterprise-mft-platforms-o7k — embasa: entrega no prazo por parceiro, alarme por risco de descumprir SLA, agrupamento e inibição, ações automáticas seguras e idempotentes com interruptor por taxa, runbooks, aviso e comunicação com parceiro.

**Sites/guias de referência**

- enterpriseintegrationpatterns.com, padrões Message History, Wire Tap e Control Bus — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageHistory.html , https://www.enterpriseintegrationpatterns.com/patterns/messaging/WireTap.html , https://www.enterpriseintegrationpatterns.com/patterns/messaging/ControlBus.html — embasa: histórico de passagem no cabeçalho, derivação não intrusiva para análise, canais de controle separados.
- Documentação de monitoramento de tarefas agendadas por pulso — https://hc.mmto.arizona.edu/docs/monitoring_cron_jobs — embasa: tempo de tolerância acima da duração esperada, pulso só após sucesso, sinal de início para duração.
