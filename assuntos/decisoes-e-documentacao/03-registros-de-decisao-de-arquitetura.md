---
assunto: decisoes-e-documentacao
topico: registros-de-decisao-de-arquitetura
resumo: "Como registrar decisões arquiteturais em registros curtos, imutáveis e versionados (ADRs): estrutura, formatos, ciclo de vida, armazenamento, qualidade da escrita e antipadrões."
quando_ler: "ao tomar uma decisão arquiteturalmente significativa, ao criar ou padronizar o histórico de decisões de um sistema, ao revisar um registro existente ou ao precisar entender por que o sistema é como é"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura, decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao]
---
# Registros de decisão de arquitetura (ADRs)

## Conceitos

**Decisão arquitetural (AD)**: escolha justificada de projeto que responde a um requisito arquiteturalmente significativo, isto é, que afeta estrutura, características não funcionais, dependências, interfaces ou técnicas de construção. Ver [Fundamentos de decisões arquiteturais](./01-fundamentos-de-decisoes-arquiteturais.md).

**Registro de decisão de arquitetura (ADR)**: documento curto que captura **uma** decisão, o contexto que a motivou, as alternativas consideradas, a escolha, as razões e as consequências. O conjunto de ADRs de um sistema forma o **log de decisões**.

**Problema que resolve**: o código mostra *o que* foi construído, não *por que*. Sem o porquê, quem chega depois (pessoa nova, agente de IA, o próprio autor meses depois) escolhe entre dois erros: reverter a decisão sem entender a restrição que a causou, ou preservá-la por medo mesmo depois de a restrição desaparecer. O ADR torna o raciocínio recuperável e revisável.

**Modelo mental**: o ADR é um **diário de bordo** (registra o que foi decidido, quando e por quê), não um manual de implementação nem uma política. Ele descreve o *momento da decisão*. O estado atual do sistema vive na documentação do sistema; o ADR explica a trajetória até ele. Cada ADR é escrito como conversa com um futuro leitor que não estava na sala.

**Forças (forces)**: pressões técnicas, sociais, políticas e do projeto que puxam em direções diferentes. O contexto de um ADR descreve forças em tensão, de forma neutra, como fatos. A decisão é a resposta a essas forças.

**Camadas de decisões**: as consequências de um ADR frequentemente viram o contexto do seguinte. O log forma uma cadeia de dependências, não uma lista plana; por isso vínculos entre registros importam.

**Escopo de uso**: o formato serve também para decisões de projeto não arquiteturais, estratégicas e organizacionais ("qualquer registro de decisão"). A disciplina é a mesma; muda o critério de significância.

**Fora deste tópico**: a discussão que antecede a decisão (propostas, design docs, pedidos de comentários, comitês) está em [Processo de decisão e governança de arquitetura](./02-processo-de-decisao-e-governanca-de-arquitetura.md). A técnica de análise de trade-offs está em [planejamento-e-requisitos](../planejamento-e-requisitos/). A verificação automatizada do cumprimento da decisão está em [Fitness functions arquiteturais](./09-fitness-functions.md) e [Conformidade e erosão arquitetural](./10-conformidade-e-erosao-arquitetural.md).

### Estrutura canônica

| Seção | Conteúdo | Obrigatória |
|---|---|---|
| Título | Frase nominal curta que identifica a decisão, com número | Sim |
| Status | Proposto, aceito, rejeitado, depreciado, substituído por NNNN | Sim |
| Contexto | Forças em jogo, restrições, requisitos significativos; fatos, sem advogar | Sim |
| Direcionadores (critérios) | Qualidades e restrições usadas para comparar opções | Recomendada |
| Alternativas consideradas | Pelo menos duas opções reais, incluindo "não fazer nada" quando cabível | Sim |
| Decisão | A escolha, em voz ativa ("Vamos adotar X"), com a razão central | Sim |
| Consequências | Efeitos positivos, negativos e neutros; efeitos que viram contexto de novos registros | Sim |
| Confirmação / conformidade | Como se verifica que a decisão foi cumprida (revisão manual, teste, verificação automatizada) | Recomendada |
| Prós e contras por opção | Comparação detalhada | Opcional |
| Metadados | Data, responsáveis pela decisão, consultados, informados, versão do sistema a que se aplica, nível de confiança | Recomendada |
| Notas / mais informações | Links, evidências, gatilhos de reavaliação | Opcional |

### Formatos, do mais enxuto ao mais detalhado

| Formato | Forma | Quando usar |
|---|---|---|
| **Declaração em uma frase** (estilo "Y") | Uma frase: "No contexto de <caso de uso/componente>, diante de <qualidade/preocupação>, decidimos por <opção> e descartamos <alternativas>, para alcançar <benefício>, aceitando que <custo>." Variante longa acrescenta "porque <razão adicional>" | Decisões menores, logs que precisam ser escaneados rápido, resumo no topo de um registro maior |
| **Mínimo clássico** (título, status, contexto, decisão, consequências) | Cinco seções em prosa | Padrão para a maioria das equipes; decisões com alternativas óbvias |
| **Modelo com opções e critérios** (problema, direcionadores, opções, resultado, consequências, confirmação, prós e contras) | Seções para comparação explícita, com variantes completa, mínima e "nua" | Decisões com várias opções reais, equipes que precisam de rastro de comparação |
| **Modelo de padrão da norma de descrição de arquitetura** (nove itens de informação) | Itens formais de uma norma internacional | Ambientes regulados ou com exigência de conformidade formal |
| **Decisão em seção dedicada de documento de arquitetura** | Lista ou tabela ordenada por importância, com detalhes em seções separadas | Quando a organização já mantém um documento de arquitetura vivo e as decisões são poucas |

Regra de escolha: **adote um único modelo por repositório de decisões e mantenha-o**. O valor está na consistência, não no modelo.

## Regras

1. **DEVE** registrar uma decisão quando ela for arquiteturalmente significativa: afeta estrutura, qualidades não funcionais, dependências externas relevantes, interfaces publicadas ou técnica de construção, **e** é cara ou difícil de desfazer. Porque: registrar tudo dilui o log e o torna ilegível; registrar nada devolve o problema da amnésia de decisões.
2. **DEVE** escrever um registro por decisão. Porque: um registro com várias decisões não pode ser substituído parcialmente, e o status deixa de ser verdadeiro.
3. **DEVE** incluir contexto, alternativas consideradas, decisão e consequências. Porque: sem alternativas e consequências o registro é só uma afirmação; o leitor futuro não consegue avaliar se a decisão ainda vale.
4. **DEVE** listar consequências negativas e neutras junto com as positivas. Porque: o custo aceito é o que o leitor futuro mais precisa e o que mais se esconde; um registro só com benefícios não é registro, é propaganda.
5. **DEVE** tratar um registro aceito como imutável quanto à decisão e à justificativa. Mudança de decisão gera **novo** registro que substitui o anterior; o antigo recebe status "substituído por NNNN" e permanece. Porque: o log mostra quanto tempo cada decisão governou e por que mudou; editar apaga a história e destrói a confiança no log.
6. **DEVE** numerar registros em sequência crescente e nunca reutilizar um número. Porque: o número é identificador estável usado em links, código e conversas.
7. **DEVE** armazenar os registros em arquivos de texto simples, um por registro, em repositório versionado. Porque: versionamento dá datação, autoria e revisão gratuitas, e o texto pode ser lido por pessoas e por agentes.
8. **DEVE** registrar o status em cada ADR e manter links bidirecionais entre o substituído e o substituto. Porque: o leitor precisa distinguir em segundos o que vale hoje do que é história.
9. **DEVE** datar cada registro e indicar a que sistema, componente ou versão ele se aplica. Porque: uma decisão correta em um contexto de dois anos atrás pode ser incorreta hoje, e o leitor precisa dessa âncora.
10. **DEVE** escrever o contexto como fatos neutros e a justificativa com evidência verificável (requisito, medição, prova de conceito, experiência anterior com contexto similar, restrição legal ou orçamentária). Porque: "todo mundo faz assim" e "ficaria bom no currículo" não resistem à revisão futura.
11. **DEVE** escrever para um leitor de 5 a 10 anos depois, com outra formação e sem o contexto da sala. Porque: siglas internas, nomes de pessoas e "como discutimos" não sobrevivem.
12. **DEVERIA** limitar cada registro a uma ou duas páginas e adotar estrutura de pirâmide invertida (decisão e razão central primeiro, detalhes depois). Porque: registro longo não é lido nem mantido; detalhe de projeto vai em artefato separado referenciado.
13. **DEVERIA** declarar o nível de confiança e os gatilhos de reavaliação (o que, se mudar, obriga a rever a decisão). Porque: transforma o registro em instrumento de revisão, não em dogma.
14. **DEVERIA** registrar como a decisão será confirmada (revisão, teste, verificação automatizada) quando for verificável. Porque: decisão sem confirmação vira sugestão; ver [Fitness functions arquiteturais](./09-fitness-functions.md).
15. **DEVERIA** escrever o registro **antes** de a decisão ser implementada e, no máximo, logo após tomá-la. Porque: a escrita expõe lacunas e vieses; escrita tardia distorce o contexto e faz consequências reais passarem por previstas.
16. **DEVERIA** nomear quem decidiu, quem foi consultado e quem foi informado. Porque: dá responsabilização e diz a quem perguntar.
17. **DEVERIA** vincular registros relacionados (depende de, substitui, restringe, relacionado a). Porque: consequências de uma decisão são contexto de outra.
18. **DEVERIA** colocar o ADR em revisão por pares antes do aceite (ao menos um revisor fora do autor), com prazo curto e tempo dedicado de leitura. Porque: revisão pega justificativa fraca, alternativa de fachada e consequência omitida.
19. **DEVERIA** decidir em etapas quando o problema é difícil: curto, médio e longo prazo em registros separados, revisitados a cada etapa. Porque: evita comprometer o longo prazo com informação do curto.
20. **EVITAR** registrar decisões triviais, rotineiras ou reversíveis sem custo. Porque: log com centenas de entradas é difícil de manter e improvável de ser lido.
21. **EVITAR** transformar o ADR em manual de implementação, política ou documento de projeto detalhado. Porque: detalhe de implementação envelhece rápido; o ADR registra o porquê, que envelhece devagar.
22. **EVITAR** apagar registros rejeitados ou substituídos. Porque: alternativas já descartadas e razões do descarte evitam rediscussões.
23. **EVITAR** registrar decisão apenas para legitimar algo já implantado, ocultando que não houve avaliação. Porque: perde-se o valor de aprendizado e o leitor futuro é enganado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A decisão é cara de reverter, afeta várias equipes ou componentes, ou responde a um requisito de qualidade significativo | Escreva um ADR completo | Não escreva ADR; registre no código, no PR ou no changelog |
| A decisão é pequena mas recorrente e já houve debate duplicado | Escreva ADR de uma frase (estilo "Y") | Deixe a convenção na documentação de estilo |
| Há duas ou mais opções reais e a comparação importa | Use o modelo com opções e critérios | Use o mínimo clássico |
| A decisão é reversível em horas, tem escopo local e baixo custo | Não registre | Se hesitar, registre como uma frase e siga |
| A decisão muda uma decisão aceita | Crie novo ADR; marque o antigo como substituído; linke ambos | Se for esclarecimento sem mudar a escolha, acrescente nota datada de errata ao antigo (sem alterar a decisão) ou crie ADR novo que complementa |
| ADR ainda em discussão | Status proposto; mantenha-o editável apenas pelo dono até o aceite | Após aceito, congelar |
| Equipe aceita a ideia mas não há consenso | Registre a decisão tomada por quem tem autoridade e as discordâncias nas alternativas | Não deixe o registro em proposto indefinidamente; rejeite ou decida |
| A decisão vale para uma única base de código | Guarde o ADR no repositório do próprio sistema, junto ao código | Se vale para vários sistemas, guarde em repositório central do domínio ou da organização |
| Há dezenas de sistemas com decisões compartilhadas | Use níveis: organização (princípios e padrões), domínio/plataforma, sistema; sistemas apontam para ADRs de nível superior | Em equipe única, um nível basta |
| Decisões do passado nunca foram registradas | Registre retroativamente apenas as vigentes e significativas, marcadas como retroativas e datadas | Não tente reconstruir todo o passado |
| Decisão incerta, com poucos dados | Registre com baixo nível de confiança e gatilho de reavaliação datado | Se há tempo e a decisão é reversível, adie (momento mais responsável) |

> Nota (posição minoritária): a maioria das fontes pede registros de uma ou duas páginas em prosa; uma corrente defende a frase única (estilo "Y") como formato principal para manter o log escaneável. Adote a posição dominante (prosa curta) e use a frase única como resumo ou para decisões menores. Há também divergência sobre guardar ADRs de ecossistema (vários sistemas) em repositório de código: a posição dominante é guardar junto ao código para decisões locais e em repositório central ou site publicado para decisões transversais, aceitando o atrito de acesso para quem não usa o sistema de versionamento.

### Ciclo de vida e estados

```
proposto --(revisão aprova)--> aceito --(nova decisão altera)--> substituído por NNNN
    |                            |
    |                            +--(deixa de valer sem substituto)--> depreciado
    +--(revisão reprova)--> rejeitado (com motivo)
```

| Estado | Significado | Editável? |
|---|---|---|
| Proposto | Em revisão; stakeholders não concordaram ainda | Sim, pelo dono (alterações antes do aceite passam pelo dono) |
| Aceito | Vigente | Não (decisão e justificativa); apenas status, links e metadados |
| Rejeitado | Revisado e não adotado; guarda o motivo para evitar rediscussão | Não |
| Depreciado | Deixou de valer sem decisão que o substitua (o problema desapareceu ou a prática foi abandonada) | Apenas status e nota de depreciação |
| Substituído | Uma decisão posterior aceita o altera; aponta para o substituto | Apenas status e link |

Ao aceitar o ADR, o dono acrescenta data, versão e lista de partes interessadas. Quando o novo ADR for aceito, o dono do anterior (ou o do novo) atualiza o status do antigo para "substituído por NNNN" e o novo ADR cita o que substitui e por quê.

## Onde guardar, descobrir e indexar

- **Local padrão**: diretório dedicado no repositório do sistema (por exemplo, `docs/decisoes/`), arquivos `NNNN-titulo-com-hifens.<ext>`, numeração com zeros à esquerda para ordenação lexical.
- **Subpastas por categoria** (por exemplo, por componente) são aceitáveis em sistemas grandes; nesse caso o número é único **dentro** da categoria e o identificador completo inclui a categoria.
- **Índice**: mantenha um arquivo de índice (ou gere-o) com número, título, status, data e links de substituição. O índice é a porta de entrada de pessoas e agentes; sem ele o log vira cemitério.
- **Publicação**: gere um site navegável a partir dos arquivos quando houver leitores sem acesso ao repositório. O repositório continua sendo a fonte da verdade.
- **Decisões transversais** (vários sistemas): repositório central da organização ou do domínio; os sistemas referenciam o ADR central por identificador estável em vez de copiá-lo.
- **No código**: cite o número do ADR em comentário, descrição de PR ou teste de conformidade quando o código existir por causa da decisão. Isso cria o caminho do código para o porquê.
- **Em revisão de código**: o revisor que encontra violação aponta o ADR; se o ADR estiver errado, o caminho é um novo ADR, não ignorar o antigo.

### Níveis de registro

| Nível | Escopo | Exemplo de decisão | Quem decide |
|---|---|---|---|
| Time/componente | Uma base de código | Estratégia de persistência de um serviço | Time |
| Sistema/produto | Vários componentes de um produto | Estilo de integração entre serviços do produto | Arquitetos do produto |
| Domínio/plataforma | Vários produtos | Contrato de eventos comum | Arquitetura de domínio |
| Organização | Todos | Princípios, tecnologias aprovadas, política de dependências | Governança de arquitetura |

Decisões de nível inferior **referenciam** as de nível superior e só podem divergir com registro explícito de exceção que cite o ADR superior. Ver [Processo de decisão e governança de arquitetura](./02-processo-de-decisao-e-governanca-de-arquitetura.md).

## Escrita de qualidade

- **Contexto**: fatos, números, restrições datadas, requisitos significativos com identificador; nada de adjetivos. Deixe o leitor julgar o que é vantagem ou desvantagem.
- **Alternativas**: pelo menos duas, cada uma viável. Registre por que cada uma foi descartada no cenário concreto, não em abstrato. Inclua "manter como está" quando for opção real.
- **Decisão**: voz ativa, nome da equipe ou papel que decidiu. Uma razão central de uma ou duas frases; se precisar de longa justificativa, o contexto está incompleto.
- **Racional verificável**: cada razão aponta para evidência (requisito, medição, prova de conceito, experiência anterior similar, disponibilidade de competência no mercado, custo). Razões fracas: "todo mundo usa", "sempre foi assim", "não houve tempo para avaliar", "fica bem no currículo".
- **Consequências**: separe positivas, negativas e neutras. Inclua o custo operacional, o acoplamento criado, o que ficou mais difícil, o débito aceito e as decisões futuras forçadas. Consequências de longo prazo são as mais omitidas.
- **Critérios de revisão**: escreva o que invalidaria a decisão (limite de carga, mudança de preço, fim de suporte, novo requisito legal) e, se possível, uma data de reavaliação.
- **Honestidade**: registre as razões reais, inclusive políticas, de prazo ou de competência disponível. Disfarçá-las dá ao leitor futuro um mapa errado.
- **Confiança**: declare se é hipótese a validar ou decisão com evidência.
- **Tom**: sem culpa e sem marketing; assuma boa-fé nas decisões passadas.
- **Verificação final**: o leitor consegue responder, só com o registro, (a) qual era o problema, (b) o que foi escolhido, (c) o que foi descartado e por quê, (d) o que se aceitou perder, (e) quando rever?

## Checklist

**Ao planejar**

- [ ] A decisão passa no teste de significância (estrutura, qualidade, dependência, interface, construção) e é cara de reverter?
- [ ] Existe um modelo de ADR único no repositório e um índice?
- [ ] Há dono do registro e revisores definidos?
- [ ] Os requisitos significativos que motivam a decisão estão identificados e referenciados?
- [ ] Há pelo menos duas alternativas reais para comparar?
- [ ] Decisão que não pode esperar está sendo tomada no momento mais responsável, sem pressa nem adiamento indevido?
- [ ] Há registros anteriores relacionados a linkar ou substituir?

**Ao revisar**

- [ ] Uma única decisão por registro, com título que a identifica?
- [ ] Contexto neutro, datado e com fatos verificáveis?
- [ ] Alternativas reais, cada uma com motivo de descarte?
- [ ] Razões apontam para evidência, não para autoridade ou moda?
- [ ] Consequências negativas e custos de longo prazo explícitos?
- [ ] Status, data, responsáveis e escopo (sistema/versão) preenchidos?
- [ ] Gatilhos de reavaliação e forma de confirmação descritos?
- [ ] Links de substituição/relacionamento nos dois sentidos?
- [ ] Tamanho de uma a duas páginas; detalhe de projeto movido para outro artefato?
- [ ] Registro aceito anterior foi mantido intacto (apenas status/links alterados)?
- [ ] O índice foi atualizado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| ADR só com vantagens, adjetivos de venda e sem custos (conto de fadas, propaganda, cupom de almoço grátis) | Exigir consequências negativas e evidência para cada afirmação; remover adjetivos sem suporte |
| Uma só alternativa listada, ou alternativas absurdas que só realçam a escolhida (alternativa de fachada) | Listar opções reais que a equipe considerou seriamente; incluir "manter como está" |
| ADR escrito semanas depois da implantação, com consequências "previstas" que coincidem exatamente com o ocorrido (justificativa posterior) | Marcar como retroativo e datado; separar o que se sabia na época do que se aprendeu depois |
| Decisão considerada só pelo ângulo de quem a propõe (visão de túnel) | Incluir operação, manutenção, clientes e segurança no contexto e nas consequências |
| Registro que descreve arquitetura detalhada, diagramas e código (mega-ADR, romance) | Mover o projeto detalhado para documento próprio; manter no ADR só decisão e razão |
| Registro em tom de lei ou receita (política disfarçada) | Reescrever como descrição de escolha e razões; políticas vão em guia próprio |
| Contexto divaga para temas laterais (labirinto) | Cortar ou mover para anexo |
| Urgência inventada ou solução que não responde ao problema declarado (falsa urgência, descompasso problema-solução) | Revisar o contexto à luz de requisitos e evidências reais |
| Pontuação ponderada com precisão numérica sem base (pseudo-precisão) | Usar comparação qualitativa ancorada em critérios; números só com fonte |
| Múltiplas decisões no mesmo ADR | Dividir em registros; cada um com status próprio |
| ADR aceito editado para "corrigir" a decisão | Reverter a edição; criar ADR novo substituindo |
| Pasta com centenas de registros sem índice, sem status coerente, nunca consultada (cemitério de registros) | Podar: marcar depreciados, consolidar índice por status e tema, reduzir critério de entrada, vincular ADR ao código |
| Registros que ninguém cita em PR, em revisão nem em onboarding | Referenciar ADR em PRs e testes de conformidade; incluir no roteiro de integração |
| ADR com status "proposto" há meses | Dar prazo; aceitar, rejeitar ou retirar |
| Decisão tomada sem registrar e rediscutida a cada trimestre (amnésia de decisões) | Registrar a decisão vigente e, se necessário, a rejeição com motivo |
| Ausência de data/versão | Preencher; o leitor precisa saber o contexto temporal |
| Registro centralizado fora do código que se afasta da realidade | Aproximar do código; ou vincular cada ADR central a verificações no repositório do sistema |
| Registro escrito por uma pessoa isolada e aceito sem revisão | Exigir revisão por pares e tempo dedicado de leitura |

## Introdução em sistema existente

1. **Não reconstrua tudo.** Identifique as 10 a 20 decisões vigentes que mais restringem o sistema (estilo de arquitetura, persistência, integração, autenticação, implantação, dependências críticas).
2. **Entreviste e leia.** Use histórico de versionamento, documentos de projeto e quem estava presente. Cada registro retroativo deve conter nota "registrado em <data>, decisão original em <data aproximada>" e quem forneceu o contexto.
3. **Separe fato de reconstrução.** Onde as razões originais são desconhecidas, escreva "razão original não documentada; hipóteses: ..." em vez de inventar.
4. **Comece pelas decisões em disputa ou que causam surpresa** a quem chega: são as de maior retorno.
5. **A partir de agora**: toda decisão nova significativa gera ADR no mesmo PR (ou antes) que a implementa; o modelo de PR pergunta "esta mudança contradiz ou cria decisão arquitetural?".
6. **Crie o índice no primeiro dia** e a convenção de numeração, mesmo com três registros.

## Consumo por agentes de IA e novos integrantes

1. **Ler antes de alterar.** Antes de propor mudança estrutural, ler o índice, filtrar por status "aceito" e por componente afetado, abrir os ADRs relevantes e seus vínculos.
2. **Respeitar o status.** Só decisões aceitas e vigentes são restrições. Substituídos e rejeitados são contexto histórico: explicam o que não fazer e por quê.
3. **Quando o pedido contradiz um ADR vigente**, não contornar silenciosamente: apontar o ADR, resumir a restrição e propor novo ADR que o substitua, com consequências, para aprovação humana.
4. **Não editar ADR aceito.** Agentes só criam registros novos em estado "proposto"; o aceite é humano.
5. **Citar o ADR** em PRs, comentários e mensagens de commit quando o código existir por causa dele.
6. **Seguir links de substituição** até o registro vigente; nunca tratar o primeiro resultado de busca como verdade sem checar o status.
7. **Roteiro de integração de pessoas**: leitura do índice, dos ADRs de nível organização e domínio, e dos 5 a 10 ADRs mais restritivos do sistema; depois os substituídos recentes, que mostram a direção da evolução.
8. **Formato legível por máquina**: manter cabeçalho com campos estruturados (número, status, data, substitui, substituído por, escopo, tags) para filtragem confiável.

## Exemplo agnóstico

Estrutura de diretório:

```
docs/decisoes/
  INDICE.md                          # número | título | status | data | substitui / substituído por
  0001-sessao-no-servidor.md         # status: substituído por 0014
  0014-tokens-assinados-sem-estado.md
  0015-fila-para-notificacoes.md
```

Registro completo (modelo com opções e critérios):

```
---
numero: 0015
titulo: Notificações por fila de mensagens
status: aceito            # proposto | aceito | rejeitado | depreciado | substituído por NNNN
data: 2026-03-12
escopo: servico-pedidos, v3.x
decisores: [arquitetura-pedidos]
consultados: [operacao, seguranca]
informados: [produto]
substitui: []
relacionado: [0007, 0014]
confianca: media          # hipótese a validar | media | alta
reavaliar_se: "volume de notificações > 5 milhões/dia ou custo mensal da fila > X"
---
# 0015: Notificações por fila de mensagens

## Contexto
- O serviço envia notificações de forma síncrona dentro da transação do pedido (medido: p95 de 1,8 s, 40% do tempo é o envio).
- Falha do provedor de notificação causa falha de pedido (12 incidentes no último trimestre).
- A equipe tem experiência operacional com filas; não tem com fluxo de eventos distribuído.
- O requisito RNF-09 exige criação de pedido com p95 < 600 ms.

## Direcionadores
Isolamento de falha, latência da criação, simplicidade operacional, custo.

## Alternativas consideradas
1. Manter síncrono, com repetição e prazo curto: simples; não isola falha nem cumpre RNF-09.
2. Fila de mensagens com consumidor dedicado: isola falha; adiciona componente e entrega duplicada possível.
3. Fluxo de eventos distribuído com retenção: máxima flexibilidade; excede o necessário e a competência atual.

## Decisão
Vamos adotar a alternativa 2. Razão central: cumpre RNF-09 e remove a dependência
síncrona do provedor, com custo operacional que a equipe já domina.

## Consequências
Positivas: criação de pedido deixa de depender do provedor; p95 estimado < 400 ms (prova de conceito).
Negativas: novo componente a operar; entrega pelo menos uma vez exige consumidor idempotente;
notificação deixa de ser imediata (atraso de segundos aceito pelo produto).
Neutras: monitoramento da profundidade da fila passa a ser requisito operacional (vira ADR 0016).

## Confirmação
Teste de contrato do consumidor idempotente; alerta de profundidade da fila; revisão na data de reavaliação.
```

Registro em uma frase (estilo "Y"):

```
No contexto da criação de pedidos, diante do requisito de latência p95 < 600 ms,
decidimos por fila de mensagens para notificações e descartamos o envio síncrono
e o fluxo de eventos distribuído, para isolar falhas do provedor,
aceitando um componente adicional e entrega duplicada tratada por idempotência.
```

Substituição:

```
# 0001 (antes)  status: aceito
# 0001 (depois) status: substituído por 0014   <- única alteração permitida
# 0014          status: aceito, substitui: [0001], motivo: requisito de escala horizontal
```

## Referências

**Livros**

- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre decisões de arquitetura (ADRs: título, status, contexto, decisão, consequências, conformidade, notas) — (não aberto: citado por conhecimento consolidado) — a lista de escopo (estrutura, requisitos não funcionais, dependências, interfaces, técnicas de construção) foi confirmada pela página de orientação da AWS aberta abaixo — embasa: escopo de significância, estrutura do ADR e seção de conformidade.
- Michael Keeling, *Design It! From Programmer to Software Architect*, capítulo sobre registro de decisões e racional (não aberto: citado por conhecimento consolidado) — a prática de registrar decisões com contexto e alternativas é confirmada por Nygard e Fowler abaixo — embasa: registrar decisões como parte do trabalho de arquitetura.
- Paul Clements et al., *Documenting Software Architectures: Views and Beyond* — https://www.google.com/books/feeds/volumes?q=%22Documenting+Software+Architectures%22+Clements+rationale+decision (listagem aberta; sem acesso ao texto) — embasa: racional como parte da documentação de arquitetura (apenas indício; regras vêm das demais fontes).

**Artigos/papers**

- Olaf Zimmermann, "How to create Architectural Decision Records (ADRs) — and how not to" — https://ozimmer.ch/practices/2023/04/03/ADRCreation.html — embasa: antipadrões, boas práticas de criação, "pledge" do autor, ADR como diário/resumo/contrato.
- Olaf Zimmermann, "Architectural Decision Making" (formato Y e quando registrar) — https://ozimmer.ch/practices/2020/04/27/ArchitectureDecisionMaking.html — embasa: formato em uma frase, quando registrar, justificativas fortes e fracas, limite de ~100 entradas.
- Olaf Zimmermann, "Any Decision Records" — https://ozimmer.ch/practices/2021/04/23/AnyDecisionRecords.html — embasa: registros além de arquitetura, triagem, teste de significância e "momento mais responsável".

**Blogs**

- Michael Nygard, "Documenting Architecture Decisions" — https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions — embasa: estrutura de cinco partes, status, imutabilidade, numeração, tamanho, tom.
- Martin Fowler, "Architecture Decision Record" — https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html — embasa: imutabilidade pós-aceite, armazenamento no repositório e limite para decisões de ecossistema, pirâmide invertida.
- TechTarget, "8 best practices for creating architecture decision records" — https://www.techtarget.com/it-infrastructure/tip/8-best-practices-for-creating-architecture-decision-records — embasa: uma decisão por ADR, status, versão/data, revisão, armazenamento no repositório.
- Joe Reed, "ADR tips" — https://github.com/joe-reed/adr-tips — embasa: escrita retroativa, contexto neutro, escrita para leitor de 5 a 10 anos, honestidade sobre razões reais.

**Sites/guias de referência**

- ADR GitHub organization — https://adr.github.io — embasa: definições (AD, ADR, log de decisões, gestão do conhecimento arquitetural).
- ADR templates — https://adr.github.io/adr-templates — embasa: catálogo de formatos (MADR, Nygard, Y, norma de descrição de arquitetura).
- MADR — https://adr.github.io/madr/ — embasa: seções do modelo completo, status, campos de metadados, nomeação de arquivos, subpastas por categoria.
- arc42, seção 9 — https://docs.arc42.org/section-9/ — embasa: o que documentar, formatos alternativos, decisões locais versus centrais.
- AWS Prescriptive Guidance, "ADR process" — https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html — embasa: ciclo proposto/aceito/rejeitado/substituído, donos, revisão, uso de ADR em revisão de código.
