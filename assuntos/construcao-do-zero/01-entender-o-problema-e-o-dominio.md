---
assunto: "construcao-do-zero"
topico: "entender-o-problema-e-o-dominio"
resumo: "Fase 01 da construção do zero: o foco é entender o problema, quem o sente e o vocabulário do domínio, e sair com problema declarado, glossário, subdomínios classificados e contextos candidatos, sem escrever código de produto."
quando_ler: "ao receber a ideia ou o pedido de um sistema novo, antes de listar funcionalidades, escolher tecnologia ou abrir repositório"
relacionados: [construcao-do-zero/02-requisitos-e-atributos-de-qualidade, construcao-do-zero/03-riscos-e-escopo-minimo, planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/11-domain-storytelling-e-modelagem-colaborativa, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios]
---
# Fase 01: entender o problema e o domínio

## Conceitos

**Foco desta fase.** Responder três perguntas, nesta ordem: qual é o problema e quem o sente, como o trabalho acontece hoje, e com que palavras o negócio descreve esse trabalho. Nada mais. A fase existe porque o erro mais caro de um sistema novo é construir bem a coisa errada, e esse erro não aparece em teste nem em revisão de código.

**Por que vem primeiro.** Todas as fases seguintes consomem o que sai daqui: os cenários de qualidade da fase 02 precisam de atores e fluxos reais, o corte de escopo da fase 03 precisa saber qual parte do domínio é o diferencial, e os módulos da fase 04 seguem as fronteiras de linguagem encontradas agora. Fronteira de módulo desenhada sem conhecer o domínio é a decisão cara de reverter mais comum.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Declaração do problema | Uma frase com quem, o que dói, com que frequência e quanto custa hoje; a solução pedida reescrita como problema |
| Evidência | Episódios reais observados ou relatados, com fonte; não opinião sobre uma ideia |
| Fluxo atual | Linha do tempo dos eventos do processo de ponta a ponta, com pontos de dor marcados |
| Glossário | Termos do negócio com uma definição cada; sinônimos e homônimos resolvidos ou marcados como fronteira |
| Subdomínios classificados | Núcleo, suporte e genérico, como hipótese revisável |
| Contextos candidatos | Lista de fronteiras de linguagem; hipótese, não decisão |
| Fora do problema | O que foi explicitamente excluído |

**O que não é desta fase.** Lista de funcionalidades, telas, modelo de tabelas, escolha de tecnologia e estimativa. Aparecer um desses itens na saída indica que a fase pulou para a solução.

**Fios que começam aqui.** Segurança: anotar que dados sensíveis o processo manipula (pessoais, financeiros) e que obrigação legal incide; isso alimenta as restrições da fase 02 e o modelo de ameaças iniciado na fase 03. Testes: os episódios reais coletados viram os exemplos dos critérios de aceite na fase 09. Operação: registrar o horário em que o negócio funciona e o que acontece quando o processo atual para.

**Iteração.** A fase tem prazo fixo e termina por critério, não por completude. Volta-se a ela sempre que uma fase posterior revelar termo com dois sentidos, ator desconhecido ou regra que ninguém soube explicar. Descoberta continua depois do lançamento, em ritmo menor.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Entrevista sobre episódios passados, observação, perguntas sem viés | [pesquisa qualitativa com usuários](../produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios.md) |
| Resultado desejado, árvore de oportunidades, premissas | [descoberta contínua](../produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades.md) |
| Oficina de eventos de domínio numa linha do tempo | [event storming](../planejamento-e-requisitos/10-event-storming.md) |
| Oficinas alternativas e escolha por objetivo e público | [domain storytelling e modelagem colaborativa](../planejamento-e-requisitos/11-domain-storytelling-e-modelagem-colaborativa.md) |
| Vocabulário único por contexto, glossário vivo | [linguagem ubíqua](../planejamento-e-requisitos/06-linguagem-ubiqua.md) |
| Núcleo, suporte e genérico; construir ou comprar | [subdomínios e destilação](../planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio.md) |
| Encontrar e dimensionar fronteiras de modelo | [bounded contexts](../planejamento-e-requisitos/08-bounded-contexts.md) |
| Classificação de requisitos e restrições (entrada da fase 02) | [fundamentos de requisitos](../planejamento-e-requisitos/01-fundamentos-de-requisitos.md) |

## Regras

1. **DEVE** reescrever toda solução pedida ("quero um aplicativo que...") como problema observável, com quem sofre e com que frequência. Porque: solução pedida esconde o problema e fixa o escopo antes de haver evidência.
2. **DEVE** basear a declaração do problema em episódios passados específicos, colhidos com quem executa o trabalho, e não em intenção declarada nem na opinião do patrocinador. Porque: opinião não prevê comportamento. Ver [pesquisa qualitativa](../produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios.md).
3. **DEVE** mapear o fluxo atual de ponta a ponta com especialistas do domínio na sala, em oficina, antes de qualquer modelo de dados. Porque: o modelo certo descende dos eventos do negócio, não das telas imaginadas. Ver [event storming](../planejamento-e-requisitos/10-event-storming.md).
4. **DEVE** registrar o glossário e tratar termo com dois sentidos como candidato a fronteira, não como detalhe a padronizar à força. Porque: o mesmo termo com dois sentidos é o sinal mais forte de dois contextos. Ver [linguagem ubíqua](../planejamento-e-requisitos/06-linguagem-ubiqua.md).
5. **DEVE** classificar os subdomínios em núcleo, suporte e genérico e marcar o genérico como candidato a comprar ou adotar. Porque: essa classificação decide onde vai o esforço de modelagem nas fases 03 e 04. Ver [subdomínios](../planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio.md).
6. **DEVE** fixar prazo para a fase e encerrá-la pelo critério de avanço, mesmo com perguntas abertas registradas. Porque: descoberta sem prazo vira análise infinita e adia o contato com a realidade.
7. **DEVE** listar o que está fora do problema e as restrições já conhecidas (lei, contrato, sistema existente, prazo externo). Porque: o que não foi excluído por escrito volta como escopo implícito.
8. **DEVERIA** aceitar "não construir" como saída legítima da fase, quando a evidência não sustenta o problema ou uma solução pronta já o resolve. Porque: parar aqui é o corte de custo mais barato do projeto.
9. **EVITAR** escrever código de produto nesta fase. Porque: código antes do problema ancora a solução; protótipo descartável para explorar uma pergunta é permitido, rotulado como descartável.
10. **EVITAR** tratar contextos candidatos como módulos ou serviços decididos. Porque: subdomínio é espaço do problema e a decisão de estrutura pertence à fase 04. Ver [bounded contexts](../planejamento-e-requisitos/08-bounded-contexts.md).

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| ninguém do time viu o trabalho acontecer | Observar ou entrevistar quem executa, antes de qualquer oficina | Ir direto à oficina de fluxo |
| o domínio tem mais de um departamento ou papel envolvido | Oficina de eventos com todos os papéis na sala | Entrevistas e um fluxo desenhado a quatro mãos bastam |
| dois grupos usam a mesma palavra com sentidos diferentes | Registrar os dois sentidos e marcar fronteira candidata | Uma definição no glossário |
| um subdomínio é genérico (identidade, pagamento, notificação) | Marcar para comprar ou adotar; decidir na fase 04 | Manter como suporte ou núcleo e modelar |
| o prazo da fase acabou e restam perguntas | Registrar as perguntas como premissas e levá-las à fase 03 | Avançar sem pendência |
| o problema já é conhecido pelo time por experiência direta e recente | Encurtar para a declaração do problema e o glossário | Fase completa |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Modelo de dados e regras detalhadas | Entrada na fase 05, depois de módulos definidos |
| Detalhe dos subdomínios de suporte e genéricos | Fatia vertical que toque o subdomínio (fase 09 em diante) |
| Pesquisa quantitativa de mercado | Hipótese de mercado virar o maior risco na fase 03 |
| Mapa de relações entre contextos | Existir mais de um time ou integração com sistema de terceiro |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Declaração do problema e a pergunta que o protótipo responde; horas |
| Produto pequeno (1 a 3 pessoas) | Artefatos da tabela em versão de uma página cada; 2 a 5 dias |
| Sistema crítico ou regulado | Tudo acima, mais levantamento formal de obrigações legais e participação de especialista de conformidade; semanas |

## Checklist

**Ao planejar**

- [ ] A fase tem prazo e dono?
- [ ] Há acesso a pessoas que executam o trabalho hoje, e não só ao patrocinador?
- [ ] As perguntas tratam de episódios passados, não de intenção?
- [ ] A oficina de fluxo tem especialistas de todos os papéis envolvidos?

**Ao revisar (critério para avançar)**

- [ ] A declaração do problema cabe em uma frase e cita quem, o quê, frequência e custo atual?
- [ ] Cada afirmação do problema aponta para pelo menos um episódio real registrado?
- [ ] O fluxo atual cobre do primeiro ao último evento, com as dores marcadas?
- [ ] Todo termo do fluxo está no glossário com uma definição, ou marcado como fronteira?
- [ ] Os subdomínios estão classificados e o núcleo foi nomeado?
- [ ] Existe a lista do que está fora e das restrições conhecidas?
- [ ] Um especialista do domínio leu a saída e confirmou que descreve o trabalho dele?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A saída da fase é uma lista de funcionalidades | Reescrever cada item como problema e evidência; funcionalidade é hipótese da fase 03 |
| Só o patrocinador foi ouvido | Entrevistar e observar quem executa o trabalho |
| "Os usuários disseram que usariam" como evidência | Trocar por episódios passados e comportamento observado |
| Semanas de descoberta sem data para acabar | Fixar prazo e critério; levar o que falta como premissa |
| Glossário escrito pelo time técnico sem o negócio | Validar cada termo com especialista; usar as palavras dele |
| Diagrama de tabelas ou de serviços produzido na fase | Guardar como rascunho; a decisão é das fases 04 e 05 |
| Tudo classificado como núcleo | Forçar a pergunta "isto diferencia o negócio?"; o resto é suporte ou genérico |
| Fase pulada porque "o problema é óbvio" | Fazer a versão curta: declaração, glossário e validação por um especialista |

## Exemplo agnóstico

Sistema de exemplo que atravessa as doze fases: locação de equipamentos para obras, vendido a locadoras pequenas. A ficha completa está no [índice](./INDICE.md).

```
fase: 01 (dias 1 e 2 de 30)
pedido original: "um sistema para controlar a locadora"
trabalho de campo: 6 entrevistas em 4 locadoras, 1 manhã de observação no balcão
declaracao_do_problema:
  quem: atendente de locadora com 1 a 3 lojas
  dor_1: o mesmo equipamento é prometido a dois clientes (reserva dupla), cerca de 3 vezes por semana por loja
  dor_2: fechar um contrato na planilha leva 15 minutos
fluxo_atual (eventos): equipamento cadastrado -> período reservado -> caução combinada
                       -> equipamento retirado -> equipamento devolvido -> diárias cobradas
glossario: 9 termos; 2 homônimos resolvidos
  reserva  = promessa de um equipamento para um período, ainda sem retirada
  contrato = locação efetivada na retirada, com diárias e caução
subdominios:
  nucleo:   disponibilidade e reservas
  suporte:  contratos e cobrança
  generico: identidade, pagamento, notificações
contextos_candidatos: catálogo, reservas, contratos, cobrança (4)
fora_do_problema: contabilidade da locadora, manutenção dos equipamentos, venda de peças
dados_sensiveis: documento e telefone do cliente da locadora; dados de pagamento ficam com terceiro
perguntas_abertas (viram premissas na fase 03): locadoras aceitam trocar a planilha?
```

Critério para avançar, verificado: dois donos de locadora leram a declaração e o glossário e confirmaram os termos.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* (2015), seções de linguagem ubíqua, bounded context e destilação — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: contexto como fronteira dentro da qual um modelo é definido e aplicável (PDF oficial do autor, sob licença aberta; texto extraído do arquivo).
- Ryan Singer, *Shape Up*, cap. 3 ("Set Boundaries") — https://basecamp.com/shapeup/1.2-chapter-03 — embasa: estreitar o problema perguntando o que realmente está dando errado em vez de o que poderia ser construído (capítulo lido na íntegra no site da editora).

**Blogs**

- Martin Fowler, "BoundedContext" — https://martinfowler.com/bliki/BoundedContext.html — embasa: o mesmo termo com sentidos diferentes entre grupos como sinal de contextos distintos; um modelo por contexto.

**Sites/guias de referência**

- DDD Crew, *Domain-Driven Design Starter Modelling Process* — https://github.com/ddd-crew/ddd-starter-modelling-process — embasa: ordem entender, descobrir, decompor e classificar o núcleo antes de conectar, organizar e codificar; aviso de que o processo não é sequência linear.
- GOV.UK Service Manual, "How the discovery phase works" — https://www.gov.uk/service-manual/agile-delivery/how-the-discovery-phase-works — embasa: aprender usuários, problema e restrições; não construir o serviço na descoberta; reescrever solução como problema; parar é saída legítima; saber como medir sucesso antes de avançar.
