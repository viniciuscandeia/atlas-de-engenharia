---
assunto: componentes-comuns-de-produto
topico: arquitetura-de-notificacoes
resumo: "Desenho de um serviço de notificações multicanal: evento, decisão de notificar e entrega separados, com modelos versionados, roteamento, fan-out, deduplicação, agrupamento, limites de frequência, prioridade, rastreamento de estado e provedores atrás de uma abstração."
quando_ler: "ao projetar ou revisar um serviço que avisa usuários por e-mail, push, SMS ou caixa de entrada, ou quando um produto começa a mandar notificação em excesso, duplicada ou atrasada"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes, componentes-comuns-de-produto/12-entregabilidade-de-email, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app, componentes-comuns-de-produto/17-eventos-de-analytics-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, mensageria-e-processamento-assincrono, apis-e-contratos, resiliencia-e-tolerancia-a-falhas, arquitetura-de-clientes]
---
# Arquitetura de um sistema de notificações multicanal

## Conceitos

**Notificação** é uma mensagem que o sistema inicia, endereçada a uma pessoa, para informar algo que o sistema considera relevante para ela. Não é resposta a uma ação síncrona do usuário.

**Três responsabilidades, três estágios.** Todo serviço de notificações maduro separa:

1. **Evento de negócio**: o fato ocorrido ("pedido enviado", "comentário criado"). Pertence ao domínio. O domínio publica o fato e não sabe quem será avisado nem por qual meio.
2. **Decisão de notificar**: dado o evento, quem deve ser avisado, se deve, quando, com que prioridade, por qual canal, agrupado ou não. Pertence ao serviço de notificações. É aqui que ficam preferências, limites, deduplicação, agrupamento e relevância.
3. **Entrega por canal**: transformar uma decisão em uma mensagem concreta (e-mail, push, SMS, item da caixa de entrada) via um provedor externo e acompanhar o resultado.

A separação existe porque cada estágio muda por razões diferentes e em velocidades diferentes: o domínio muda com o produto, as regras de decisão mudam com experimentos e com a tolerância do usuário, e a entrega muda com provedores, custos e regras de carriers e plataformas.

**Vocabulário.**

| Termo | Significado |
|---|---|
| Tipo de notificação | Entrada do catálogo: identifica uma categoria de aviso (ex.: `pedido.enviado`), com categoria, prioridade padrão, canais permitidos e modelo. |
| Categoria | Agrupamento de tipos para fins de preferência e política: transacional, de relacionamento (engajamento), promocional, de sistema/segurança. |
| Solicitação de notificação | Resultado da decisão para um destinatário: "enviar tipo T ao usuário U com estes dados, prioridade P, canais C, não antes de X, não depois de Y". |
| Mensagem de canal | Solicitação já renderizada para um canal específico. Uma solicitação pode gerar várias. |
| Tentativa de entrega | Uma chamada ao provedor para uma mensagem de canal. Há de zero a várias por mensagem. |
| Fan-out | Expansão de um evento ou campanha em muitos destinatários (1 evento para N solicitações). |
| Resumo (digest) | Agrupamento diferido de várias notificações em uma só mensagem, enviada em horário escolhido. |
| Limite de frequência | Teto de mensagens por usuário, por janela de tempo, por categoria e/ou canal. |
| Horário de silêncio | Janela local do destinatário em que notificações não urgentes ficam retidas. |

**Transacional versus promocional.** Transacional deriva de relação existente (pedido, conta, segurança, mudança de termos) e é esperada pelo usuário; promocional tenta gerar uma ação desejada pela empresa. A distinção não é cosmética: muda base de consentimento, obrigação de oferecer descadastro, tratamento de horário de silêncio, limites de frequência, reputação de remetente e canal adequado. Tratar a categoria como atributo de primeira classe do tipo de notificação, nunca do texto da mensagem. Detalhes de consentimento e descadastro em [11-preferencias-e-consentimento-de-notificacoes](./11-preferencias-e-consentimento-de-notificacoes.md).

**Visão de fluxo.**

```
Domínio --evento--> [Ingestão] --> [Decisão] --> [Planejamento/Agendamento] --> [Renderização] --> [Fila do canal] --> [Worker + adaptador de provedor] --> Provedor
                        |             |  consulta: preferências, catálogo,          |                                              |
                        |             |  histórico, limites, dispositivos          v                                              v
                        +--------> registro de notificações (estado por mensagem) <----- retornos/webhooks do provedor (entregue, falhou, devolvida)
```

Filas, retentativas e garantias de entrega do transporte são tema de [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); aqui só se descreve como o serviço de notificações usa esses recursos.

## Regras

### Separação e contrato de entrada

1. **DEVE** separar evento, decisão e entrega em componentes (ou ao menos módulos) com contratos explícitos entre eles. Porque: quem produz o fato não pode depender de canal, texto ou provedor, e trocar um provedor não pode tocar o domínio.
2. **DEVE** receber do domínio um evento de negócio ou uma solicitação semântica ("tipo + destinatário(s) + dados"), nunca um texto pronto nem um canal. Porque: a escolha de canal, idioma, formato e agrupamento é do serviço de notificações; texto vindo do chamador impede localização, versionamento e deduplicação.
3. **DEVE** definir um modelo canônico de evento/solicitação independente do formato interno de cada produtor, com um tradutor por produtor. Porque: com N produtores e M canais, um modelo único evita N×M adaptações e isola mudanças.
4. **DEVE** responder à ingestão de forma assíncrona (aceitar, persistir, confirmar) e processar depois. Porque: o produtor não pode ficar bloqueado por provedor lento, e a persistência na entrada impede perda de pedido.
5. **DEVE** exigir chave de idempotência na ingestão (id do evento ou chave natural). Porque: produtores reenviam; sem chave, a mesma ocorrência vira vários avisos.
6. **DEVE** autenticar e restringir quem pode disparar notificações (API interna, credencial por produtor). Porque: um endpoint aberto vira canal de spam e phishing em nome da marca.
7. **EVITAR** que cada equipe de produto chame provedores ou envie mensagens por conta própria. Porque: múltiplos emissores independentes não enxergam uns aos outros, e o usuário recebe duplicatas, rajadas e mensagens que violam limites. Centralizar a decisão é o ganho principal de uma plataforma de notificações.

### Catálogo e modelos de mensagem

8. **DEVE** manter um catálogo de tipos de notificação com: identificador estável, categoria, prioridade padrão, canais permitidos e padrão, esquema dos dados de entrada, política de agrupamento, política de expiração e dono. Porque: o catálogo é o ponto onde produto, jurídico e engenharia decidem o comportamento de cada aviso, em vez de ficar espalhado em código.
9. **DEVE** versionar modelos (templates) de forma imutável: cada edição cria uma nova versão; a mensagem registra a versão usada. Porque: permite reproduzir exatamente o que foi enviado, reverter e testar variantes.
10. **DEVE** validar os dados de entrada contra o esquema declarado do tipo antes de renderizar, e falhar de forma explícita quando faltar variável obrigatória. Porque: variável vazia produz mensagem quebrada ("Olá , seu pedido  foi enviado") enviada a milhares de pessoas.
11. **DEVE** resolver o idioma por destinatário (preferência explícita, depois idioma do perfil, depois padrão do tipo) e manter uma variante do modelo por idioma, com idioma padrão como fallback. Porque: a ausência de tradução não pode impedir o aviso; a entrega no idioma errado é preferível a nenhuma, desde que registrada. Regras de plural, gênero e formatação de texto seguem [arquitetura-de-clientes](../arquitetura-de-clientes/).
12. **DEVE** manter um modelo por canal para o mesmo tipo (título curto para push, assunto e corpo para e-mail, texto curto para SMS), compartilhando as mesmas variáveis. Porque: cada canal tem limites de tamanho e formato distintos; um texto único serve mal a todos.
13. **DEVE** renderizar o mais tarde possível dentro do pipeline (depois da decisão e do roteamento) e a partir de dados, não de HTML pronto. Porque: renderizar cedo cria trabalho para mensagens que serão descartadas, agrupadas ou roteadas para outro canal.
14. **DEVERIA** manter modelos em armazenamento de dados com fluxo de revisão, publicação e pré-visualização com dados de exemplo, em vez de embutidos no código. Porque: textos mudam mais que código; revisão de conteúdo não deve exigir implantação.
15. **DEVERIA** colocar nos dados do evento apenas o necessário e identificadores, e buscar dados mutáveis (nome, preço) na renderização, ou fixar no evento um instantâneo quando o valor no momento do fato importa. Porque: dados desatualizados geram mensagens falsas; dados demais no evento vazam dados pessoais para logs e filas.

### Decisão: preferências, roteamento e fallback

16. **DEVE** executar a decisão numa sequência fixa e documentada de filtros e transformações, cada uma com resultado registrado (enviar, descartar, adiar, agrupar). Sequência recomendada: validar e deduplicar, resolver destinatário, avaliar preferências e consentimento, aplicar horário de silêncio, aplicar limite de frequência, decidir agrupamento, escolher canal, agendar, renderizar. Porque: ordem implícita gera comportamento imprevisível e inexplicável ("por que não recebi?").
17. **DEVE** registrar o motivo de cada descarte ou adiamento (código de motivo) no registro de notificações. Porque: suporte e produto precisam responder "por que enviou" e "por que não enviou" sem ler código.
18. **DEVE** consultar preferências e consentimento antes de enfileirar, nunca no worker no momento do envio apenas. Porque: mensagem de quem optou por sair não deve nem entrar na fila; o worker repete a checagem como segunda barreira para o caso de mudança entre enfileirar e enviar. O modelo de preferências é tema de [11-preferencias-e-consentimento-de-notificacoes](./11-preferencias-e-consentimento-de-notificacoes.md).
19. **DEVE** separar "o que o usuário quer ver" de "por qual meio é interrompido". Porque: o usuário pode querer o aviso na caixa de entrada sem receber push; modelar dois controles independentes (atividade e interrupção) reduz desligamentos totais.
20. **DEVE** tornar o roteamento de canal uma política declarativa por tipo e por destinatário: lista ordenada de canais, condições de elegibilidade (dispositivo registrado, telefone verificado, e-mail não suprimido) e regra de fallback. Porque: o roteamento muda mais que o código; ele precisa ser dado.
21. **DEVE** distinguir dois comportamentos de múltiplos canais: **cascata** (tenta o canal preferido; só tenta o seguinte se não houver entrega ou interação em um prazo ou se o canal for inelegível) e **simultâneo** (envia a todos os canais ao mesmo tempo). Porque: simultâneo é adequado só para segurança e urgência; para o resto, duplicar o aviso em todos os canais é a forma mais comum de excesso.
22. **DEVE** cancelar ou suprimir o fallback quando o usuário já agiu ou viu a notificação em outro canal (ex.: abriu a caixa de entrada, concluiu a ação no site). Porque: avisar sobre algo que o usuário acabou de ver é ruído puro.
23. **DEVERIA** aplicar a mesma lógica a "o usuário está ativo agora": reter push por alguns segundos quando há sessão ativa no cliente e enviar só se não houver leitura. Porque: evita o aviso duplicado entre a tela aberta e o dispositivo móvel.
24. **DEVE** tratar mensagens de segurança e de autenticação (códigos, alertas de acesso) como categoria que ignora agrupamento, resumo, limite de frequência de categoria comum e horário de silêncio, mas **não** ignora supressão legal nem canal inelegível. Porque: o atraso destrói o valor da mensagem; a exceção deve ser pequena, listada e auditável.
25. **EVITAR** decidir canal por texto livre ou por regra escrita dentro do produtor do evento. Porque: reintroduz acoplamento ao canal e impede mudança central.

### Fan-out e prioridade

26. **DEVE** distinguir três formas de fan-out e tratar cada uma de modo diferente: (a) **pessoal** (um evento, um destinatário: "sua fatura venceu"); (b) **por relacionamento** (um evento, destinatários derivados de assinaturas ou seguidores: "novo post de quem você segue"); (c) **difusão/campanha** (lista ou segmento previamente definido). Porque: as três têm volumes, latências aceitáveis e riscos distintos, e misturá-las numa só fila faz a campanha atrasar o aviso pessoal.
27. **DEVE** expandir destinatários fora do caminho de ingestão, em lotes paginados, com cursor persistido, de forma retomável e idempotente por (evento, destinatário). Porque: um evento com milhões de destinatários não cabe em uma transação, e a retomada após falha não pode duplicar nem perder trechos.
28. **DEVE** isolar tráfego por prioridade com filas ou faixas de capacidade separadas (no mínimo: crítica, alta, normal, baixa/em massa), com consumidores dedicados por faixa, e não apenas ordenar dentro de uma fila única. Porque: ordenação dentro de uma fila única ainda deixa o lote em massa consumir a capacidade e atrasar o crítico; o isolamento garante piso de capacidade para o crítico.
29. **DEVE** garantir piso de capacidade para faixas baixas (ou limitar o teto das altas) quando houver risco de inanição. Porque: priorização estrita faz a faixa baixa nunca ser consumida em dias de pico.
30. **DEVE** isolar canais e provedores entre si (fila e consumidores por canal; por provedor quando houver mais de um). Porque: lentidão ou queda de um provedor não pode travar os demais canais.
31. **DEVE** limitar a taxa de saída por provedor para ficar abaixo da cota contratada e modular o ritmo do fan-out com isso. Porque: o gargalo real costuma ser o provedor, e estourar a cota gera erros em cascata ou bloqueios. Os algoritmos de limitação de taxa estão em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
32. **DEVE** associar a cada solicitação um prazo de validade (expiração) e descartar, em vez de enviar, o que venceu. Porque: um "seu motorista chegou" entregue 40 minutos depois é pior que nenhum aviso; backlog drenado em massa após uma falha não pode despejar mensagens obsoletas.
33. **DEVERIA** espalhar campanhas no tempo (janelas por fuso do destinatário, ritmo constante) em vez de disparar tudo de uma vez. Porque: reduz picos no provedor, melhora a entregabilidade e evita derrubar o produto com a onda de acessos causada pelo aviso.
34. **DEVERIA** escalar consumidores pela profundidade e pela idade do item mais antigo de cada faixa, não por CPU. Porque: a profundidade e a idade medem o atraso que o usuário percebe.
35. **EVITAR** resolver fan-out "por relacionamento" com leitura ingênua da lista completa de seguidores num único processo. Porque: contas com muitos seguidores viram hot spots; paginar e distribuir o trabalho por partições.

### Deduplicação, agrupamento e resumo

36. **DEVE** deduplicar em duas camadas: na entrada, pela chave de idempotência do evento; e antes do envio, por uma chave de negócio (tipo, destinatário, objeto, janela), com tempo de retenção igual ou maior que a janela de reentrega do transporte. Porque: o transporte entrega pelo menos uma vez; reentregas e produtores repetidos são esperados, e entrega exatamente uma vez ponta a ponta com provedores externos é inatingível.
37. **DEVE** registrar a chave de deduplicação antes de chamar o provedor e liberá-la ou marcá-la como "falha" se a chamada falhar de forma comprovada. Porque: marcar só depois do sucesso permite duplicata em corrida; marcar e nunca liberar perde mensagem após falha transitória.
38. **DEVE** preferir duplicar a perder para notificações importantes, e deduplicar com mais rigor para promocionais e de engajamento. Porque: o custo de perda difere do custo de repetição conforme a categoria.
39. **DEVE** definir por tipo se há **agrupamento (coalescência)**: várias solicitações do mesmo tipo e objeto em uma janela viram uma. Exemplos: "11 curtidas" em vez de 11 avisos; atualizações sucessivas do mesmo documento. Porque: rajadas irritam e levam o usuário a desligar tudo. Regra prática: acima de aproximadamente cinco avisos simultâneos, combinar em uma mensagem única.
40. **DEVE** escolher quais nomes ou itens aparecem num agrupamento por relevância para o destinatário, não por recência. Porque: mostrar as pessoas mais próximas aumenta a atenção ao aviso.
41. **DEVE** implementar agrupamento com uma janela de atraso explícita e limitada por tipo (ex.: espera de poucos minutos, com teto máximo de espera), mantendo estado por (destinatário, tipo, objeto). Porque: sem teto, uma atividade contínua adia o aviso para sempre; sem estado, não há o que agrupar.
42. **DEVE** tornar agrupamento e resumo configuráveis por tipo e proibir ambos em categorias críticas. Porque: um código de verificação ou alerta de fraude não pode esperar a janela.
43. **DEVERIA** oferecer **resumo periódico** (diário, semanal) para tipos de baixa urgência, enviado em horário local favorável e contendo itens ordenados por relevância, com limite de itens e link para o restante. Porque: é o principal mecanismo de reduzir volume sem perder informação.
44. **DEVE** alimentar o resumo com itens já aprovados pelo filtro de decisão (preferências, expiração, deduplicação), marcando itens que o usuário já viu para não repeti-los. Porque: resumo com itens já vistos ou vencidos destrói a confiança.
45. **DEVE** deixar o resumo vazio sem envio. Porque: mensagem vazia é spam.

### Limite de frequência e horário de silêncio

46. **DEVE** aplicar limite de frequência por usuário em múltiplas dimensões: total por janela, por categoria e por canal, com valores padrão conservadores. Porque: a maioria dos usuários nunca altera as configurações, então os padrões definem a experiência de fato.
47. **DEVE** definir o que acontece ao estourar o limite por tipo: descartar, adiar até a próxima janela, ou converter em resumo. Porque: "bloquear" sem política perde informação importante; o padrão recomendado para engajamento é converter em resumo.
48. **DEVE** isentar de limites comuns (mas contar) as categorias de segurança e transacionais essenciais, e ter um teto absoluto de proteção contra defeito (ex.: laço de eventos). Porque: um bug no produtor não pode gerar milhares de avisos por usuário; o teto é a última defesa.
49. **DEVE** limitar também a taxa **por produtor** (cota por equipe/serviço). Porque: protege o serviço contra emissor com defeito e contra envio acidental em massa.
50. **DEVE** guardar contadores de frequência em armazenamento rápido, com janelas deslizantes ou por buckets, particionados pelo destinatário. Porque: a decisão acontece por mensagem e precisa de leitura em milissegundos; particionar por destinatário mantém o estado do usuário em um só lugar.
51. **DEVE** avaliar horário de silêncio no fuso horário local do destinatário, guardando o fuso no perfil, e **reter** a mensagem até o fim da janela (com a validade da mensagem respeitada), em vez de descartá-la. Porque: o horário de silêncio é uma questão de momento, não de relevância; mensagens vencidas durante a janela são descartadas, não enviadas atrasadas. Tratamento de fusos em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
52. **DEVERIA** escolher o horário de envio de resumos e de promocionais por destinatário (horário em que costuma interagir), com padrão fixo quando faltar histórico. Porque: o mesmo conteúdo rende mais e irrita menos no horário certo.
53. **DEVERIA** medir volume por usuário como métrica de produto e acompanhar cancelamentos de inscrição, denúncias de spam e desligamento de canal ao lado de cliques. Porque: cliques sozinhos recompensam excesso; o equilíbrio é entre engajamento e reclamações.

### Estado de entrega e rastreamento

54. **DEVE** persistir um registro por mensagem de canal com máquina de estados explícita: `aceita → agendada → renderizada → enfileirada → enviada ao provedor → entregue | falhou | devolvida | suprimida | expirada | descartada`, mais eventos de interação (`aberta`, `clicada`) quando o canal os suporta. Porque: "enviado" não significa "entregue"; sem estado por mensagem não há suporte, auditoria nem métrica.
55. **DEVE** tratar os retornos assíncronos do provedor (confirmação, falha permanente, devolução, denúncia) como eventos de entrada do serviço, idempotentes e tolerantes a ordem trocada: o estado só avança conforme a precedência da máquina de estados. Porque: retornos chegam duplicados, atrasados e fora de ordem.
56. **DEVE** diferenciar falha transitória (tentar de novo com espera crescente e jitter, com teto de tentativas e de tempo) de falha permanente (token inválido, endereço inexistente, número não verificado), e reagir à permanente atualizando o cadastro (remover dispositivo, suprimir endereço). Porque: insistir em endereço inválido prejudica a reputação do remetente. A mecânica de retentativa e fila de mensagens mortas fica em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
57. **DEVE** manter um registro de notificações com política de retenção por finalidade e minimização de dados pessoais (referenciar dados em vez de copiar o corpo inteiro quando possível). Porque: o registro serve a suporte e conformidade, mas o corpo da mensagem pode conter dado sensível.
58. **DEVERIA** propagar um identificador de correlação do evento de origem até o retorno do provedor, e expor consulta "linha do tempo da notificação" para o suporte. Porque: reduz o tempo de diagnóstico de "recebi/não recebi".
59. **DEVERIA** emitir eventos de ciclo de vida (enviada, entregue, aberta, clicada) para a camada de analytics em vez de escrever métricas diretamente. Porque: mantém um único registro de fatos; ver [17-eventos-de-analytics-de-produto](./17-eventos-de-analytics-de-produto.md).
60. **EVITAR** interpretar abertura de e-mail como prova de leitura. Porque: bloqueio de imagens e pré-carregamento por clientes de e-mail distorcem o sinal; use-o como indicador agregado, nunca como gatilho de decisão crítica.

### Abstração de provedores

61. **DEVE** esconder cada provedor atrás de um adaptador com interface mínima e estável: `enviar(mensagem de canal) → resultado` e `interpretar(retorno do provedor) → evento normalizado`. Porque: o domínio e o pipeline só enxergam o contrato; trocar ou somar provedor é escrever um adaptador.
62. **DEVE** normalizar no adaptador: classes de erro (transitório, permanente, limite excedido), identificadores de mensagem do provedor, estados de entrega e limites de tamanho do canal. Porque: cada provedor usa vocabulário próprio; vazamento desses detalhes no pipeline destrói a portabilidade.
63. **DEVE** guardar o identificador do provedor em cada tentativa. Porque: casar retornos assíncronos e abrir chamados com o fornecedor exige esse vínculo.
64. **DEVERIA** suportar mais de um provedor por canal com política explícita: primário e reserva (failover por taxa de erro ou latência), divisão por região, por categoria (promocional em pool separado do transacional) ou por custo. Porque: provedores caem e variam por região; separar pools protege a reputação das mensagens transacionais contra problemas causados por promocionais.
65. **DEVE** fazer o failover entre provedores apenas quando for seguro: a mensagem não pode ter sido aceita pelo primeiro, ou a deduplicação precisa cobrir ambos os provedores. Porque: failover cego produz mensagem duplicada.
66. **EVITAR** estender a abstração ao mínimo denominador comum de recursos quando um recurso importante existe só num provedor. Porque: abstração que anula valor vira inútil; prefira capacidades opcionais declaradas pelo adaptador.

### Operação

67. **DEVE** monitorar: profundidade e idade por fila e faixa de prioridade, taxa de erro e latência por provedor, tempo ponta a ponta do evento à entrega por categoria (alvo por prioridade), taxa de descarte por motivo e crescimento da fila de mensagens mortas. Porque: são os sintomas de excesso, atraso e falha silenciosa.
68. **DEVE** ter um mecanismo de contenção (kill switch) por tipo, canal e produtor, e um modo "teste/sombra" que renderiza e registra sem enviar. Porque: um modelo com erro ou um laço de eventos precisa ser parado em segundos, e mudanças de regra precisam ser validadas sem atingir usuários.
69. **DEVERIA** permitir ambientes de teste com destinatários restritos (lista de permissão) e provedores simulados. Porque: impede que testes enviem a usuários reais.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O aviso é consequência direta de ação do usuário e precisa de resposta em segundos (código de verificação, confirmação de pagamento) | Prioridade crítica, sem agrupamento, sem horário de silêncio, canal durável (SMS, push de alta prioridade) com fallback rápido | Seguir a decisão normal, preferindo caixa de entrada e e-mail |
| Várias ocorrências do mesmo tipo e objeto em curto intervalo | Agrupar com janela curta e teto de espera | Enviar individualmente |
| Tipo de baixa urgência com muitos eventos por dia | Resumo periódico no horário local favorável | Enviar em tempo quase real, sujeito a limite de frequência |
| O limite de frequência foi atingido | Converter em resumo se o tipo permite; senão adiar até a janela seguinte | Descartar só se o tipo declarar expiração curta |
| O usuário está ativo no cliente agora | Entregar na caixa de entrada/tela e reter o push por poucos segundos | Enviar push imediatamente |
| O canal preferido é inelegível (sem dispositivo, telefone não verificado, endereço suprimido) | Usar o próximo canal da lista de roteamento | Registrar "sem canal elegível" e não enviar |
| Mensagem urgente, canal preferido sem confirmação em um prazo curto | Cascata para o canal seguinte, cancelando se o usuário agiu | Aguardar e não escalar |
| A mensagem é de segurança | Enviar por mais de um canal ao mesmo tempo, sem limite comum | Aplicar cascata |
| Evento com destinatários derivados (seguidores, assinantes) | Fan-out assíncrono paginado, em faixa normal/baixa, com expiração | Resolver destinatário único no caminho síncrono |
| Campanha para segmento grande | Faixa em massa, ritmo limitado pela cota do provedor, espalhada por fuso | Disparo imediato só se o volume couber folgadamente na cota e não competir com críticas |
| Há risco de a faixa crítica ser atrasada por tráfego em massa | Filas e consumidores separados por prioridade | Fila única com ordenação (aceitável só em volume pequeno) |
| Um único provedor por canal e a indisponibilidade dele é inaceitável | Segundo provedor atrás do mesmo adaptador, com deduplicação cobrindo o failover | Alertar e acumular com expiração |
| Produto pequeno, um canal, poucos tipos | Módulo único com os três estágios separados por interface, mas implantado junto | Serviço independente quando houver vários produtores e equipes |
| Texto é controlado por conteúdo/marketing | Modelos em dados com revisão e versão | Modelos no repositório com revisão por código |
| Idioma do destinatário sem tradução | Cair no idioma padrão do tipo e registrar | Bloquear o envio apenas se o texto for de natureza legal que exige idioma específico |
| Notificação em tempo real dentro de uma sessão aberta ou webhook de saída para clientes da API | Fora do escopo: ver [apis-e-contratos](../apis-e-contratos/) | Usar a caixa de entrada como canal do serviço (ver [13-notificacoes-push-sms-e-in-app](./13-notificacoes-push-sms-e-in-app.md)) |

> Nota (posição minoritária): parte dos autores recomenda que cada produtor chame o serviço de notificações já com canal e texto definidos, para simplicidade inicial. A posição dominante em plataformas maduras é a oposta: o produtor envia o fato, e o serviço decide. A posição minoritária é razoável apenas num produto com um canal e poucos tipos, e ainda assim deve manter o modelo por tipo para permitir migração.

> Nota (posição minoritária): alguns sistemas decidem agrupamento, canal e envio com modelos de aprendizado de máquina por destinatário. É eficaz em grande escala e exige dados de interação e pipeline de experimentação; abaixo desse porte, regras declarativas com limites e resumos entregam a maior parte do ganho. Os modelos, quando existirem, devem ser apenas mais um estágio do filtro de decisão, preservando os limites duros (consentimento, segurança, teto).

## Checklist

**Ao planejar**

- [ ] O catálogo de tipos de notificação existe, com categoria, prioridade, canais, esquema de dados, agrupamento, expiração e dono por tipo.
- [ ] Os estágios evento, decisão e entrega têm contratos separados, e o domínio nunca escolhe canal nem texto.
- [ ] A distinção transacional/promocional/segurança está no catálogo e determina consentimento, limites, horário de silêncio e pool de envio.
- [ ] A ingestão é assíncrona, autenticada e idempotente.
- [ ] O fan-out de cada tipo foi classificado (pessoal, por relacionamento, campanha) e tem faixa de prioridade, cota e expiração.
- [ ] Existem faixas de prioridade isoladas, com piso de capacidade para as baixas e meta de latência por faixa.
- [ ] A política de roteamento e fallback por tipo está definida, incluindo cancelamento quando o usuário já agiu.
- [ ] Padrões de limite de frequência, janela de agrupamento, resumo e horário de silêncio estão definidos e conservadores.
- [ ] A máquina de estados da mensagem e o tratamento de retornos do provedor estão especificados.
- [ ] Cada provedor tem adaptador com erros normalizados; há plano de reserva para canais críticos.
- [ ] Estratégia de localização e idioma de fallback definida; modelos versionados e imutáveis.
- [ ] Métricas, alertas e mecanismo de contenção por tipo/canal/produtor planejados.

**Ao revisar**

- [ ] Nenhum produtor chama provedor ou monta texto final diretamente.
- [ ] Todo descarte, adiamento e agrupamento grava um motivo consultável.
- [ ] A chave de deduplicação é registrada antes da chamada ao provedor, com retenção maior que a janela de reentrega.
- [ ] Mensagens vencidas são descartadas, não enviadas após drenagem de fila.
- [ ] Campanha em massa não compartilha fila nem consumidores com notificações críticas.
- [ ] Limite de frequência por usuário, por categoria e por produtor, com teto absoluto contra laço de eventos.
- [ ] Horário de silêncio usa o fuso do destinatário e retém, não descarta, mensagens ainda válidas.
- [ ] Falhas permanentes atualizam o cadastro (dispositivo, endereço) e não são tentadas de novo.
- [ ] Failover de provedor não duplica mensagens.
- [ ] Resumo vazio não é enviado; itens já vistos não reaparecem.
- [ ] Existe forma de parar um tipo, canal ou produtor em segundos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada equipe chama o provedor de e-mail ou push diretamente | Centralizar em um serviço de notificações com ingestão semântica; migrar emissores um a um. |
| O mesmo aviso chega por e-mail, push e SMS ao mesmo tempo | Cascata com cancelamento por interação; simultâneo só para segurança. |
| Usuário recebe 10 avisos em 2 minutos sobre o mesmo objeto | Agrupamento com janela e teto de espera; mensagem consolidada. |
| Campanha atrasa código de verificação ou alertas | Filas e consumidores por prioridade; faixa em massa com ritmo limitado. |
| Texto da mensagem vem do chamador ou está em código sem versão | Modelos em dados, versionados, com variantes por idioma e canal. |
| Mensagem sai com variável vazia | Validar esquema do tipo antes de renderizar; falhar e alertar. |
| "Não recebi" não tem resposta | Registro por mensagem, motivos de descarte e linha do tempo por correlação. |
| Reentrega do transporte gera e-mail duplicado | Deduplicar por chave antes do envio e registrar antes de chamar o provedor. |
| Fila drenada após incidente envia avisos de horas atrás | Expiração por solicitação; descartar vencidos com motivo. |
| Notificações às 3h da madrugada no fuso do usuário | Horário de silêncio por fuso do destinatário com retenção. |
| Ao exceder o limite, mensagens importantes somem em silêncio | Política por tipo: resumo, adiamento ou descarte registrado. |
| Todos os eventos de um laço de produtor chegam ao usuário | Cota por produtor e teto absoluto por usuário, com alerta. |
| Trocar de provedor exige alterar código de domínio | Adaptador com erros e estados normalizados; pipeline só conhece o contrato. |
| Usuário desliga todas as notificações porque não consegue filtrar | Controle separado de atividade e interrupção; padrões conservadores; resumo como meio-termo. |
| Resumo reaparece com itens já vistos ou vazio | Filtrar por estado de visualização; não enviar resumo vazio. |
| Abertura de e-mail dispara lógica crítica | Usar abertura só como sinal agregado. |
| Failover duplica mensagens | Deduplicação global por chave de negócio; failover só sem aceitação confirmada. |

## Exemplo agnóstico

Esquema neutro e pseudocódigo do núcleo.

```text
-- catálogo
tipo_notificacao(
  id, categoria,                -- transacional | relacionamento | promocional | seguranca
  prioridade,                   -- critica | alta | normal | baixa
  canais_permitidos[], roteamento{modo: cascata|simultaneo, ordem[], prazo_fallback},
  esquema_dados,                -- campos obrigatórios e tipos
  agrupamento{ativo, chave[], janela, espera_maxima, limite_itens},
  resumo{permitido, periodicidade},
  expiracao, dono)

modelo(id, tipo_id, canal, idioma, versao, status, conteudo)   -- imutável por versão

-- registro
solicitacao(id, evento_id, destinatario_id, tipo_id, estado, motivo, criada_em, nao_antes_de, expira_em)
                                                               -- único (evento_id, destinatario_id)
expansao(evento_id, cursor, concluida)                         -- progresso do fan-out
envio(chave, estado, prazo)                                    -- chave única; em_envio | enviado | falhou | desconhecido
mensagem_canal(id, solicitacao_id, canal, modelo_id, modelo_versao, provedor, id_no_provedor,
               estado, tentativas, ultimo_erro, atualizada_em)
evento_entrega(mensagem_id, tipo_evento, ocorrido_em, bruto)   -- entregue, devolvida, aberta...
```

```text
funcao decidir(evento):
    exp = obter_ou_criar_expansao(evento.id); se exp.concluida: retornar
    -- cada página em uma transação: solicitações, tarefas agendadas e avanço do cursor juntos;
    -- queda no meio retoma do cursor, e a unicidade (evento, destinatário) barra repetição
    para cada destinatario em resolver_destinatarios(evento, a_partir_de = exp.cursor):
        tipo = catalogo[evento.tipo]
        sol  = nova_solicitacao(evento, destinatario, tipo)

        se nao valida(sol.dados, tipo.esquema_dados):          registrar(sol, DESCARTADA, "DADOS_INVALIDOS"); continuar
        se chave_negocio_ja_vista(sol, tipo):                  registrar(sol, DESCARTADA, "DUPLICADA");       continuar
        se nao consentimento_permite(destinatario, tipo):      registrar(sol, SUPRIMIDA,  "SEM_CONSENTIMENTO"); continuar

        se tipo.categoria != "seguranca":
            se em_horario_de_silencio(destinatario, agora):
                sol.nao_antes_de = fim_do_silencio(destinatario)
            se estourou_limite(destinatario, tipo):            -- por total, categoria, canal
                se tipo.resumo.permitido: encaminhar_ao_resumo(sol); continuar
                senao: sol.nao_antes_de = max(sol.nao_antes_de, proxima_janela(destinatario, tipo))
            se tipo.agrupamento.ativo:
                agrupar(sol, chave=tipo.agrupamento.chave, janela=tipo.agrupamento.janela,
                        teto=tipo.agrupamento.espera_maxima)    -- libera a consolidada depois
                continuar

        agendar(sol, faixa = tipo.prioridade)

funcao entregar(sol):                                           -- worker da faixa
    se agora > sol.expira_em:  registrar(sol, EXPIRADA); retornar
    -- a espera pode ter durado horas: reler consentimento e preferência agora
    se nao consentimento_permite(sol.destinatario, tipo): registrar(sol, SUPRIMIDA, "CONSENTIMENTO_RETIRADO"); retornar
    canais = canais_elegiveis(sol.destinatario, tipo.roteamento)   -- cadastro ok e canal permitido pelo destinatário
    se vazio(canais):          registrar(sol, SUPRIMIDA, "SEM_CANAL_ELEGIVEL"); retornar
    alvo = (tipo.roteamento.modo == "simultaneo") ? canais : [primeiro(canais)]

    para cada canal em alvo:
        msg = renderizar(sol, canal, idioma_do(sol.destinatario))   -- usa modelo versionado
        k = chave_envio(sol, canal)
        v = reservar_envio(k, tipo)                                 -- ANTES de chamar, atômico
        se v == FEITO:   continuar
        se v == OCUPADA: reagendar(sol, canal, apos = prazo da reserva); continuar
        r = adaptador[canal].enviar(msg, chave = k)                 -- erros normalizados
        se r.classe == TRANSITORIO:      liberar_envio(k); reagendar(com espera crescente e jitter)
        senao se r.classe == PERMANENTE: concluir_envio(k, falhou); atualizar_cadastro(sol.destinatario, canal); registrar(msg, FALHOU)
        senao se r.classe == DESCONHECIDO: reagendar(sol, canal, apos = prazo da reserva)   -- decide reservar_envio
        senao:                           concluir_envio(k, enviado); registrar(msg, ENVIADA_AO_PROVEDOR, r.id_no_provedor)

    se tipo.roteamento.modo == "cascata":
        agendar_verificacao(sol, apos = tipo.roteamento.prazo_fallback,
                            acao = "tentar proximo canal se nao houve interacao")

funcao reservar_envio(k, tipo):
    se inserir_se_ausente(envio(k, em_envio, prazo = agora + tempo limite do provedor + folga)): retornar ENVIAR
    e = ler envio(k)
    se e.estado != em_envio: retornar FEITO
    se agora < e.prazo:      retornar OCUPADA
    -- reserva vencida: o worker caiu e não se sabe se a mensagem saiu
    se tipo é importante:    retornar (renovar prazo se ainda for e.prazo) ? ENVIAR : OCUPADA    -- prefere duplicar
    concluir_envio(k, desconhecido); retornar FEITO                                              -- promocional: prefere perder

funcao ao_receber_retorno_do_provedor(bruto):                   -- idempotente e tolerante a ordem
    ev = adaptador[bruto.provedor].interpretar(bruto)           -- evento normalizado
    msg = localizar_por_id_no_provedor(ev.id_no_provedor)
    se precedencia(ev.estado) > precedencia(msg.estado):  atualizar(msg, ev.estado)
    gravar(evento_entrega(msg.id, ev.tipo, ev.ocorrido_em, bruto))
```

## Referências

**Livros**

- Alex Xu, *System Design Interview – An Insider's Guide, Volume 1*, cap. 10 (Design a Notification System) — https://lastminutelecture-study.pages.dev/books/system-design-interview-an-insider-s-guide-volume-1-2nd-edition/chapters/design-a-notification-system-overview/ — embasa: filas por canal, isolamento entre canais, deduplicação por identificador de evento, modelos, preferências por categoria, limite de frequência, retentativas, registro de notificações, rastreamento de eventos e troca de provedores. (Resumo por capítulo de terceiros; o texto do livro não foi aberto.)
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Canonical Data Model — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CanonicalDataModel.html — embasa: modelo canônico de evento/solicitação com um tradutor por produtor e por adaptador, evitando adaptações pareadas.

**Artigos/papers**

- Nenhum aberto neste tópico.

**Blogs**

- LinkedIn Engineering, "Air Traffic Controller: Member-First Notifications at LinkedIn" — https://www.linkedin.com/blog/engineering/messaging-notifications/air-traffic-controller-member-first-notifications-at-linkedin — embasa: gateway central de decisão, etapas (decoração, seleção de canal, agregação, horário de entrega, lembretes, filtragem, relevância), partição por destinatário, estado local, tolerância a duplicatas e reordenação, classes de tráfego.
- LinkedIn Engineering, "Less Is More: Optimizing Email Volume, Part 1" — https://www.linkedin.com/blog/engineering/archive/less-is-more-optimizing-email-volume-part-1 — embasa: volume como compromisso entre engajamento e reclamações e custo de descadastros.
- Slack Engineering, "How Slack Rebuilt Notifications" — https://slack.engineering/how-slack-rebuilt-notifications/ — embasa: separar o que se vê (atividade) de como se é interrompido (push) e a importância de padrões e de compatibilidade em mudanças de preferências.
- Sophie Alpert, "Everyone is wrong about that Slack flowchart" — https://sophiebits.com/2024/10/30/everyone-is-wrong-about-that-slack-flowchart — embasa: a decisão de notificar é uma sequência de checagens de preferências, e vale linearizá-la para ser compreensível.
- Spawn08, "Notification System" (guia de design de sistemas) — https://spawn08.github.io/system-design-interview/software_system_design/notification_system — embasa: gateway síncrono vs. filas por canal e prioridade, deduplicação em duas camadas, limites por usuário/categoria/provedor, fan-out em lotes, tipos de falha e estado de entrega.
- KodeKloud Notes, "Notification System: Bottlenecks and the Real World" — https://notes.kodekloud.com/docs/System-Design-for-Interview-Prep/Fan-Out-One-Event-Many-Readers/Notification-System-Bottlenecks-and-the-Real-World/page — embasa: isolamento por canal e por prioridade, gateway central para múltiplos produtores, preferência por duplicar a perder.

**Sites/guias de referência**

- Nielsen Norman Group, "Push Notification Guidelines" — https://www.nngroup.com/articles/push-notification/ — embasa: tipos de notificação (acionáveis e passivas), agrupamento acima de cerca de cinco avisos, evitar rajadas, padrões restritos, controles em app.
- Nielsen Norman Group, "Transactional Notifications" — https://www.nngroup.com/articles/transactional-notifications/ — embasa: definição de transacional, escolha de canal por urgência, envio sem demora, restrição a conteúdo não promocional.
