---
assunto: decisoes-e-documentacao
topico: processo-de-decisao-e-governanca-de-arquitetura
resumo: "Como propor, discutir, aprovar e encerrar decisões técnicas: documento de design, RFC, processo de aconselhamento, fóruns, princípios e calibragem do rigor."
quando_ler: "ao decidir se uma mudança exige documento de design ou RFC, ao desenhar o processo de decisão de uma organização, ao escrever ou revisar um documento de design, ou ao redigir princípios de arquitetura"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao]
---
# Processo de decisão e governança de arquitetura

## Conceitos

**Processo de decisão** é o conjunto de regras que define quem pode decidir, quem precisa ser ouvido, onde a proposta fica escrita, quanto tempo a discussão dura e como a decisão é registrada. **Governança de arquitetura** é o mecanismo que mantém as decisões de várias equipes coerentes entre si sem que uma instância central precise aprovar tudo.

Existem três modelos dominantes, em ordem crescente de descentralização:

| Modelo | Quem decide | Papel de quem não decide | Gargalo típico |
|---|---|---|---|
| Comitê de aprovação (comitê de revisão de arquitetura) | O comitê, por voto ou aval | Espera a fila e se adapta ao parecer | Agenda do comitê; decisões chegam tarde, depois do compromisso com a solução |
| Fórum consultivo | Quem tem a necessidade e responde pelo resultado | Aconselha; não veta | Pouco, se o fórum for aberto e curto; risco de virar comitê disfarçado |
| Processo de aconselhamento | Qualquer pessoa, consultando antes afetados e especialistas | Dá conselho com justificativa, que fica registrado | Disciplina de consulta; exige princípios e transparência para manter coerência |

**Documento de design** (design doc) é um texto informal, escrito antes de codificar, que descreve a estratégia de implementação e as decisões-chave, com ênfase nas alternativas e nos trade-offs. **RFC** (pedido de comentários, também chamado RFD, pedido de discussão) é a mesma ideia com ciclo de vida explícito: proposta pública, discussão aberta, desfecho (aceita, rejeitada, adiada) e arquivo permanente. A diferença prática é de alcance: o documento de design serve a um projeto ou equipe; a RFC serve a mudanças que afetam muitos consumidores ou fixam um contrato, uma política ou uma mudança de linguagem comum.

**Consentimento versus consenso.** Consenso exige que todos concordem; é lento e dá poder de veto a quem discorda. Consentimento exige apenas que ninguém tenha uma objeção forte e fundamentada; o decisor ainda pode seguir com uma proposta imperfeita. O processo de aconselhamento vai além: o conselho é obrigatório, a concordância não é. Quem decide escuta, registra e responde ao conselho, mas não fica preso a ele.

**Princípios de arquitetura** são regras curtas, escritas pelas equipes, que servem de critério testável para decisões descentralizadas. Um princípio só existe se ele puder reprovar uma opção. Práticas ("fazemos testes primeiro") e máximas gerais ("mantenha simples") não são princípios de arquitetura.

**Papéis de decisão.**

- **Decisor:** quem tem a necessidade e responde pelo resultado; idealmente quem implementa.
- **Conselheiro:** afetado ou especialista consultado; explica o porquê do conselho.
- **Arquiteto:** garante que as conversas certas aconteçam, orienta quem assume uma responsabilidade nova e vigia o próprio impulso de decidir pelos outros.
- **Mantenedor do processo:** dono do próprio documento que define o processo; mudar o processo segue o processo.

A reversibilidade calibra tudo: decisão fácil de desfazer pede pouco rigor e decisão cara de reverter pede documento, consulta ampla e prazo de comentários.

**Lei da trivialidade (bikeshedding).** C. Northcote Parkinson (*Parkinson's Law*, 1957): em reuniões, o tempo dedicado a cada item da pauta tende a ser inversamente relacionado ao dinheiro envolvido, porque todos entendem o item trivial e se sentem qualificados para opinar, enquanto o item complexo passa sem escrutínio (no exemplo de Parkinson, um comitê gasta pouco tempo com um reator caro e muito com o abrigo de bicicletas). Poul-Henning Kamp popularizou o rótulo "bikeshed" na comunidade BSD em 1999, num e-mail sobre uma discussão acalorada em torno de um detalhe pequeno de um comando. Aplicada a revisão de arquitetura: o debate converge para o que todos entendem (nomes, formatação, cor, escolha de biblioteca de pouca consequência) e deixa de fora a decisão cara de reverter. Ressalva: o comitê do exemplo é fictício e a proporção inversa é afirmação retórica, não medida; a Wikipedia cita pesquisa comportamental recente que sustenta um padrão parecido (deliberar demais em decisões pequenas e de menos nas grandes), que não foi aberta aqui.

## Regras

1. **DEVE** escrever um documento de design quando o problema ou a solução for ambígua, quando a decisão for cara de reverter ou quando afetar várias equipes. Porque: o valor está em achar falhas cedo, quando mudar custa pouco.
2. **DEVE** dispensar documento quando a solução for óbvia ou quando o documento seria só um manual de "como vamos construir" sem alternativas. Nesse caso, escrever o código ou um registro curto basta. Porque: documento sem trade-off é custo sem revisão útil.
3. **DEVE** incluir no documento de design, nesta ordem: contexto e escopo, objetivos e não objetivos, o design, alternativas consideradas, preocupações transversais, perguntas em aberto. Porque: é o núcleo comum a todos os modelos de empresas maduras e é o que dá ao revisor material para discordar.
4. **DEVE** descrever o contexto como fatos objetivos do cenário, não como requisitos. Porque: o revisor precisa separar o que é restrição do que é escolha.
5. **DEVE** listar não objetivos que sejam coisas razoáveis deixadas de fora de propósito, não negações de objetivos. Exemplo útil: "garantia transacional completa". Exemplo inútil: "o sistema não deve falhar". Porque: não objetivos evitam discussões de escopo na revisão.
6. **DEVE** documentar as alternativas reais com seus trade-offs e explicar por que a escolhida atende melhor aos objetivos. Porque: é a seção que mais gera boa revisão; sem alternativas, a decisão é imposta e não aconselhada.
7. **DEVE** tratar segurança, privacidade, observabilidade, custo, migração e operação como seções explícitas, mesmo quando a resposta for "não se aplica, porque...". Porque: são as preocupações mais esquecidas e mais caras de corrigir depois.
8. **DEVE** definir, em cada decisão, o decisor nominal. Porque: decisão sem dono vira discussão sem fim.
9. **DEVE** consultar antes de decidir os afetados significativamente e os especialistas da área, e registrar os conselhos recebidos com nome e data. Porque: o conselho registrado é o que torna a decisão descentralizada auditável e aprendível.
10. **DEVE** procurar ativamente quem tende a discordar. Porque: quem não precisa concordar engaja de forma mais séria.
11. **DEVE** limitar o prazo de discussão no próprio processo: janela de comentários com data de fim (referência prática: de 3 a 5 dias úteis para propostas comuns; período final de comentários de cerca de 10 dias corridos para mudanças de alcance público). Porque: sem prazo, a discussão que não converge nunca termina.
12. **DEVE** encerrar a discussão por decisão explícita do decisor ou do grupo responsável: aceitar, rejeitar ou adiar, com a justificativa quando não for evidente no histórico. Porque: o silêncio não pode ser lido como aprovação nem como rejeição.
13. **DEVE** registrar a discordância que sobrou (quem discordou, o argumento, o risco aceito) no registro da decisão ([03-registros-de-decisao-de-arquitetura](./03-registros-de-decisao-de-arquitetura.md)). Porque: a discordância registrada permite revisitar a decisão quando o risco se materializar.
14. **DEVE** escrever princípios que sejam específicos, testáveis, alinhados à estratégia e acompanhados de consequências, em conjunto pequeno o bastante para ser lembrado (referência: de 8 a 15). Porque: princípio vago ou numeroso não filtra opção alguma.
15. **DEVE** exigir, para violar um princípio, uma justificativa escrita e revisada, e tratar violações recorrentes como sinal para revisar o princípio. Porque: exceção documentada preserva a coerência; exceção silenciosa corrói o princípio.
16. **DEVERIA** dimensionar a decisão pela lista de consultados: se a lista é muito longa, reduzir o escopo ou dividir em decisões menores. Porque: decisão menor é mais rápida e mais fácil de reverter.
17. **DEVERIA** usar versão curta do documento (de 1 a 3 páginas) para mudanças incrementais, mantendo as mesmas seções de forma resumida; documentos grandes ficam na faixa de 10 a 20 páginas, e acima disso dividir. Porque: o rigor deve acompanhar o porte.
18. **DEVERIA** atualizar o documento enquanto o sistema não foi entregue e ligar emendas posteriores ao original. Porque: o documento é a primeira fonte de quem aprende o sistema.
19. **DEVERIA** discutir as propostas em um fórum aberto e recorrente (por exemplo semanal, de uma hora, com um delegado por equipe e representantes de produto, experiência de uso e operação), com pauta fixa: novas investigações, propostas em discussão, revisões de status de decisões antigas e métricas de custo. Porque: a conversa em grupo espalha conhecimento e normaliza a discordância.
20. **DEVERIA** pedir revisão individual dos principais conselheiros antes de levar a proposta ao fórum. Porque: reduz surpresa e economiza o tempo do grupo.
21. **DEVERIA** manter um mapa de consulta (tipo de decisão → quem consultar, por exemplo segurança → responsável de segurança; mudança de contrato → líderes dos consumidores). Porque: o decisor novato não precisa adivinhar quem é afetado.
22. **EVITAR** que o fórum consultivo vire comitê de aprovação: o fórum só aconselha ou sugere mais pessoas a consultar. Porque: a aprovação central devolve o gargalo e retira a responsabilidade de quem implementa.
23. **EVITAR** revisar decisões de design em revisão de código. Porque: o debate de design pertence ao documento, antes do código; ver [testes-e-qualidade](../testes-e-qualidade/).
24. **EVITAR** exigir unanimidade. Porque: unanimidade quase nunca é alcançável e premia quem bloqueia.
25. **EVITAR** que o arquiteto decida em silêncio por outros ou anule o processo. Porque: é a falha mais perigosa; cria arquitetura paralela que ninguém escreveu.
26. **DEVERIA** ordenar a pauta de revisão e de fórum por impacto e reversibilidade (decisões caras de reverter primeiro) e limitar o tempo de cada item de forma proporcional a esse custo, com caixa de tempo curta para itens triviais e reversíveis (nomes, formatação, escolhas locais) e encaminhamento deles ao decisor nominal. Porque: sem isso o tempo se distribui pelo que todos entendem (lei da trivialidade), e a decisão que mais exigia escrutínio recebe o menos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Solução óbvia, reversível e local | Decida e siga; no máximo um registro curto | Avalie a linha seguinte |
| Ambígua, ou exige opinião sênior, ou toca privacidade/segurança | Documento de design com alternativas e revisão | Registro curto da decisão |
| Mudança incremental em sistema já documentado | Versão curta (1 a 3 páginas) | Documento completo |
| Afeta vários consumidores, contrato público ou política da organização | RFC com janela de comentários e período final de comentários | Documento de design interno |
| Precisa de pesquisa antes de saber a solução | Investigação limitada por tempo, depois proposta | Proposta direta |
| Decisão cara de reverter (dados, contrato, fornecedor) | Rigor alto: consulta ampla, prazo de comentários, revisão de especialistas | Rigor baixo: consulta pontual, registro curto |
| Equipes autônomas, entrega contínua, arquitetos poucos para cobrir tudo | Processo de aconselhamento + fórum aberto + princípios | Comitê, se a organização exige aprovação formal por regulação |
| Regulação exige aprovação formal de alguma classe de decisão | Comitê restrito a essa classe, com prazo máximo de resposta | Aconselhamento para o resto |
| Lista de consultados longa demais | Reduzir o escopo ou dividir a decisão | Seguir a consulta |
| Discussão não converge no prazo e não há fato novo | Decisor ou subgrupo responsável decide, resume os trade-offs e registra a discordância | Ver próxima linha |
| Argumentos materialmente novos aparecem no período final | Reabrir uma única vez, com motivo escrito e novo prazo; ao fim dele, decidir | Encerrar conforme o prazo |
| Decisão fere um princípio | Registro com justificativa e princípios conflitantes; revisar o princípio se repetir | Seguir o princípio |
| Decisão tomada sem registro nem consulta | Tratar como aprendizado: registrar depois, sem punição | Nada a corrigir |

> Nota (posição minoritária): parte das organizações mantém comitê de aprovação de arquitetura, justificado por regulação, risco ou necessidade de padronização rígida. A posição dominante nas fontes é que o comitê central gera fila e atraso; quando inevitável, restrinja-o a uma classe de decisão e imponha prazo de resposta.

> Nota (posição minoritária): alguns processos de RFC decidem por consenso aproximado ("sem forte oposição") em vez de aconselhamento. Ambos aceitam que unanimidade é impossível; a diferença é que no aconselhamento o decisor é uma pessoa nominal, e na RFC o decisor é um grupo responsável.

> Nota (posição minoritária): algumas equipes não exigem documento algum em estágio inicial, por velocidade. Isso funciona com poucas pessoas muito experientes e contexto compartilhado; não se transfere a equipes remotas, assíncronas ou em crescimento.

## Checklist

**Ao planejar**

- [ ] A decisão é ambígua, cara de reverter ou afeta várias equipes? Se não, dispensar o documento.
- [ ] O decisor nominal está definido?
- [ ] Os afetados e os especialistas foram listados, incluindo quem provavelmente discorda?
- [ ] A lista de consultados está curta o bastante? Se não, dividir a decisão.
- [ ] O prazo de comentários e o critério de encerramento estão escritos?
- [ ] Os princípios aplicáveis foram identificados, e algum conflito foi marcado?
- [ ] O rigor (versão curta, completa ou RFC) foi calibrado pelo porte e pela reversibilidade?

**Ao revisar**

- [ ] O contexto é fato objetivo, e não requisito disfarçado?
- [ ] Objetivos e não objetivos são específicos, e os não objetivos são coisas razoáveis deixadas de fora?
- [ ] Há pelo menos uma alternativa real, com trade-off, e a escolha é justificada pelos objetivos?
- [ ] Segurança, privacidade, observabilidade, custo, migração e operação estão tratados?
- [ ] Os conselhos recebidos estão registrados, com nome e data, e respondidos?
- [ ] A discordância remanescente e o risco aceito estão registrados?
- [ ] O documento nomeia o que deixaria a decisão ser revisitada (gatilho ou data)?
- [ ] O resultado foi gravado no registro da decisão ([03-registros-de-decisao-de-arquitetura](./03-registros-de-decisao-de-arquitetura.md))?
- [ ] Os princípios violados têm justificativa escrita?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento sem seção de alternativas | Exigir alternativas reais; sem elas, é manual de implementação e deve virar código ou registro curto |
| Documento de dezenas de páginas para mudança pequena | Versão curta de 1 a 3 páginas |
| Documento escrito depois do código pronto | Escrever antes, ou registrar como decisão retroativa e dizer isso |
| Fila de espera por reunião de comitê para aprovar cada escolha | Trocar por aconselhamento; limitar o comitê a classes de decisão com obrigação formal |
| Fórum consultivo que vota ou veta | Reafirmar que o fórum só aconselha; decisor mantém a decisão |
| Sempre os mesmos poucos participantes opinando | Amplificar vozes quietas; equilibrar influência independentemente de senioridade |
| Decisões tomadas sem documento nem fórum | Tratar como aprendizado; reforçar o mapa de consulta |
| Arquitetos decidem em silêncio ou anulam decisões | Pedir que os outros apontem; devolver a decisão a quem responde pelo resultado |
| Discussão sem prazo que se arrasta | Janela fixa de comentários, encerramento explícito |
| Revisão gasta a maior parte do tempo em nomes, formatação ou escolha trivial e passa rápido pela decisão cara de reverter (bikeshedding) | Pauta ordenada por impacto e reversibilidade, caixa de tempo por item, trivialidades resolvidas pelo decisor nominal fora da reunião |
| Exigência de consenso total | Trocar por consentimento ou aconselhamento |
| Comentários de design durante a revisão de código | Mover para o documento; revisão de código só trata de qualidade do código |
| Princípios vagos ("seja escalável") ou práticas listadas como princípios | Reescrever como regra testável com consequências, ou removê-la |
| Princípios demais para lembrar | Reduzir a um conjunto de 8 a 15 |
| Exceções aos princípios sem registro | Exigir justificativa escrita; revisar o princípio se a exceção repetir |
| Princípios escritos só pela cúpula | Construir em oficina com as equipes que os aplicam |
| Discordância some após a decisão | Registrar o argumento, quem discordou e o risco aceito |
| Documento nunca atualizado nem relido | Atualizar até a entrega; ligar emendas; reler depois de um ou dois anos |

## Exemplo agnóstico

Estrutura mínima de um documento de design, com prazo e desfecho explícitos.

```
DOCUMENTO DE DESIGN: <título curto>
Decisor:        <nome>             Estado: rascunho | em discussão | aceito | rejeitado | adiado
Autores:        <nomes>            Revisores: <afetados + especialistas>
Janela de comentários: <data início> até <data fim>   Revisitar em: <data ou gatilho>

1. CONTEXTO E ESCOPO
   Fatos do cenário atual. Sem requisitos. Sem solução.

2. OBJETIVOS
   - O sistema deve <resultado mensurável>.
   NÃO OBJETIVOS
   - Fora do escopo, de propósito: <coisa razoável>.

3. DESIGN
   Visão geral, diagrama de contexto, esboço de contratos (só o relevante),
   forma geral do armazenamento (sem esquema completo).

4. ALTERNATIVAS CONSIDERADAS
   A (escolhida): ganhos, custos. Por que atende melhor aos objetivos.
   B: ganhos, custos. Por que não.
   C: ganhos, custos. Por que não.

5. PREOCUPAÇÕES TRANSVERSAIS
   Segurança | Privacidade | Observabilidade | Custo | Migração | Operação

6. PRINCÍPIOS APLICÁVEIS
   P3 atendido. P7 violado: justificativa <texto>.

7. PERGUNTAS EM ABERTO

8. CONSELHOS RECEBIDOS
   <nome>, <data>: <conselho e porquê>. Resposta do decisor: <seguido | não seguido, motivo>.

9. DISCORDÂNCIA REGISTRADA
   <nome>: <argumento>. Risco aceito: <texto>.
```

Fluxo de decisão em pseudocódigo.

```
função decidir(proposta):
    se não precisa_documento(proposta.ambiguidade, proposta.custo_reversão, proposta.alcance):
        registrar_curto(proposta); retornar

    consultados = afetados(proposta) + especialistas(proposta) + prováveis_discordantes(proposta)
    se tamanho(consultados) > LIMITE: proposta = dividir_ou_reduzir(proposta)

    rigor = calibrar(proposta.custo_reversão, proposta.alcance)   // curto | completo | rfc
    abrir_comentários(proposta, prazo = PRAZO[rigor])

    quando prazo_esgotado:
        se surgiram_argumentos_novos_relevantes e ainda_não_reaberta:
            reabrir_uma_vez(motivo_escrito, novo_prazo)
        senão:
            decisor.decide(aceitar | rejeitar | adiar)
            registrar(decisão, conselhos, discordância_restante, gatilho_de_revisão)
```

Princípio bem escrito (nome, enunciado, justificativa, consequências):

```
PRINCÍPIO: Independência de equipe acima de reuso.
ENUNCIADO: Quando reuso exigir coordenação de lançamento entre equipes, duplicar.
JUSTIFICATIVA: O objetivo estratégico é lançar de forma independente por equipe.
CONSEQUÊNCIAS: Aceitar duplicação de código e consistência eventual entre domínios.
TESTE: A opção exige lançamento coordenado? Se sim, viola o princípio.
```

Princípios e decisões se encaixam com [fundamentos de decisões arquiteturais](./01-fundamentos-de-decisoes-arquiteturais.md), o formato do registro fica em [ADRs](./03-registros-de-decisao-de-arquitetura.md), a seleção de tecnologia em [avaliação e seleção de tecnologia](./13-avaliacao-e-selecao-de-tecnologia.md), a aderência no tempo em [conformidade e erosão arquitetural](./10-conformidade-e-erosao-arquitetural.md) e [arquitetura evolutiva](./08-arquitetura-evolutiva.md). Governança de mudanças em produção fica em [entrega-continua](../entrega-continua/); fronteiras e ownership de times em [sociotecnico](../sociotecnico/); revisão de prontidão para produção em [observabilidade-e-operacao](../observabilidade-e-operacao/).

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 9 "Code Review" — https://abseil.io/resources/swe-book/html/ch09.html — embasa: design exige revisão própria antes do código, revisão de código não reabre decisão de design, consenso não é exigido para aprovação, dono do diretório como porteiro.
- Andrew Harmel-Law, *Facilitating Software Architecture* (não aberto: citado por conhecimento consolidado; cap. sobre processo de aconselhamento e fórum consultivo) — embasa: papéis de decisor, conselheiro e arquiteto; confirmado pelo artigo do mesmo autor listado abaixo.
- Gregor Hohpe, *The Software Architect Elevator* (não aberto: citado por conhecimento consolidado; capítulos sobre decisões) — embasa: arquitetos geram mais impacto decidindo menos; confirmado pelo site do autor listado abaixo.
- C. Northcote Parkinson, *Parkinson's Law and Other Studies in Administration* (1957) (não aberto: citado por conhecimento consolidado; a obra e o ano foram lidos na Wikipedia e no e-mail de Kamp, listados abaixo) — embasa: o exemplo do reator e do abrigo de bicicletas e a relação inversa entre tempo de pauta e valor envolvido.

**Artigos/papers**

- Andrew Harmel-Law, "Scaling the Practice of Architecture, Conversationally" — https://martinfowler.com/articles/scaling-architecture-conversationally.html — embasa: processo de aconselhamento, papéis, registro de conselhos, fórum consultivo (pauta e formato), princípios construídos pelas equipes, modos de falha.

**Blogs**

- Malte Ubl, "Design Docs at Google" — https://www.industrialempathy.com/posts/design-docs-at-google/ — embasa: quando escrever, seções (contexto, objetivos e não objetivos, design, alternativas, preocupações transversais), tamanho de 10 a 20 páginas e versão curta, ciclo de vida.
- Gergely Orosz, "RFCs and Design Docs" (The Pragmatic Engineer) — https://blog.pragmaticengineer.com/rfcs-and-design-docs/ — embasa: núcleo comum de modelos de documento, uso de registro curto versus documento longo, aprovadores no topo, risco de copiar processos sem contexto.
- Gregor Hohpe, The Architect Elevator — https://architectelevator.com/ — embasa: "fazer menos decisões" e custo de indecisão.
- Poul-Henning Kamp, e-mail de 2 de outubro de 1999 às listas de desenvolvedores do FreeBSD (excerto publicado na página abaixo) — https://bikeshed.com/ — embasa: origem do rótulo "bikeshed" no meio de software, discussão longa sobre detalhe pequeno de um comando, pessoas opinam sobre o simples para mostrar engajamento, apoio em Parkinson.
- Oxide Computer, "RFD 1: Requests for Discussion" — https://rfd.shared.oxide.computer/rfd/0001 — embasa: estados da proposta, quando escrever, janela de comentários de 3 a 5 dias úteis, rigor proporcional à urgência, dono da proposta escolhe quais comentários aceitar e quando fundir, não fundir sem que outra pessoa tenha lido, o processo como RFD de si mesmo.

**Sites/guias de referência**

- Wikipedia, "Law of triviality" — https://en.wikipedia.org/wiki/Law_of_triviality — embasa: enunciado de Parkinson (1957), exemplo do reator e do abrigo de bicicletas, rótulo popularizado por Kamp em 1999, ressalvas (exemplo fictício, proporção inversa retórica, pesquisa comportamental posterior).
- Rust RFC Book, "0002 RFC process" — https://rust-lang.github.io/rfcs/0002-rfc-process.html — embasa: quando uma RFC é necessária e quando não, passos do processo, status ativo.
- Rust RFC Book (índice e processo) — https://rust-lang.github.io/rfcs/ — embasa: período final de comentários de dez dias, encerramento sem exigir unanimidade, resumo de debates longos, cancelamento do período por argumento novo.
- TOGAF Standard (princípios de arquitetura): página de origem exige autenticação e não foi aberta; o formato nome, enunciado, justificativa e consequências é conhecimento consolidado e coincide com a prática descrita no artigo de Harmel-Law.
