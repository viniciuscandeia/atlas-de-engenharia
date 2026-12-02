---
assunto: produto-ux-e-processo
topico: modelos-de-usuario-e-jornada
resumo: "Como sintetizar quem é o usuário e o que ele tenta fazer em artefatos rastreáveis a evidência: trabalhos a realizar, personas, mapas de empatia, mapas de jornada, blueprint de serviço e mapa de histórias."
quando_ler: "ao precisar alinhar a equipe sobre quem usa o sistema e em que contexto, antes de definir escopo, fluxos, processos de bastidor ou integrações entre componentes"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/05-pesquisa-quantitativa-e-questionarios, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/08-operacao-de-pesquisa-e-gestao-de-achados, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, planejamento-e-requisitos, decisoes-e-documentacao]
---
# Modelos de usuário, necessidades e jornada

## Conceitos

**Modelo de usuário** é um artefato que condensa o que se sabe sobre as pessoas que usam (ou usarão) o sistema, em forma que a equipe consiga consultar ao decidir. Existe porque dados brutos de pesquisa (transcrições, métricas, tickets) não são consumíveis por quem projeta e constrói: o artefato é uma síntese com um propósito de decisão. Sem esse propósito, vira decoração.

Os artefatos desta família respondem a perguntas diferentes:

| Artefato | Pergunta que responde | Eixo | Unidade |
|---|---|---|---|
| Trabalho a realizar (job) | O que a pessoa está tentando conseguir, em que circunstância? | Progresso desejado | Situação + motivação + resultado |
| Persona | Quem são os grupos relevantes e o que os diferencia? | Pessoas | Arquétipo derivado de segmentos |
| Mapa de empatia | O que sabemos hoje, de forma compartilhada, sobre este usuário? | Mentalidade (sem tempo) | Quatro quadrantes: diz, pensa, faz, sente |
| Mapa de jornada | O que a pessoa faz, pensa e sente ao longo do tempo neste cenário? | Cronologia | Fases, ações, emoções, pontos de contato |
| Blueprint de serviço | O que a organização e os sistemas precisam fazer, nos bastidores, para sustentar cada passo da jornada? | Cronologia + atores internos | Matriz atores x etapas |
| Mapa de histórias | O que o produto precisa cobrir de ponta a ponta e em que ordem entregar? | Fluxo de trabalho do usuário | Atividades, passos e fatias de entrega |

Termo guarda-chuva: **diagrama de alinhamento** é qualquer mapa que mostra, em uma única visão, a experiência do usuário de um lado e a criação de valor pela organização do outro. Mapas de jornada, blueprints, mapas de experiência e diagramas de modelo mental são casos. Os dois primeiros são cronológicos; o modelo mental é hierárquico.

**Trabalho a realizar (job).** O job é o progresso que a pessoa quer fazer em uma circunstância, independente da solução atual. A unidade de análise é a situação, não o perfil demográfico. O enunciado segue a gramática verbo + objeto + qualificador, e um teste de qualidade é perguntar se as pessoas formulariam o job do mesmo jeito décadas atrás: se a resposta for não, o enunciado embute uma solução. Há escolas distintas: uma centrada em entrevistas de troca de solução (por que a pessoa abandonou algo e adotou outro) e outra centrada em quantificar resultados desejados (outcomes) por importância e satisfação. Ambas compartilham a premissa de que clientes "contratam" um produto para um trabalho.

**Persona.** Descrição fictícia, mas realista, de um usuário típico ou alvo, ancorada em pesquisa. Cumpre dois papéis: tornar concreto o que seriam faixas de números e fornecer um nome-atalho para discussões de equipe. Três tipos, por base de evidência: proto-persona (suposições da equipe, rápida, é hipótese), persona qualitativa (cerca de 5 a 30 participantes de pesquisa agrupados por atitudes, objetivos e dores) e persona estatística (questionário com amostra grande, no mínimo 100 respondentes, idealmente 500 ou mais, e análise de agrupamentos).

**Mapa de empatia.** Visualização colaborativa do que a equipe sabe sobre um usuário ou segmento, em quatro quadrantes (diz, pensa, faz, sente). Não é cronológico. Pode ser individual (uma pessoa real) ou agregado (segmento), e o agregado é passo intermediário para personas, não substituto.

**Mapa de jornada.** Narrativa visualizada de uma experiência em linha do tempo. Tem três zonas: lente (qual persona, qual cenário), experiência mapeada (fases com ações, pensamentos, emoções, pontos de contato e canais) e saídas (insights, dores, oportunidades, donos). Um mapa de jornada mostra continuidade, lacunas entre canais e momentos de ruptura que uma lista de funcionalidades esconde, porque a lista descreve capacidades do sistema e a jornada descreve o que a pessoa atravessa, inclusive fora do sistema.

**Blueprint de serviço.** Diagrama de como pessoas, evidências físicas ou digitais e processos se relacionam nos pontos de contato de uma jornada específica. É a "parte dois" do mapa de jornada: as ações do cliente vêm do mapa, e o blueprint acrescenta camadas internas. Camadas, de cima para baixo: evidências, ações do cliente, ações visíveis (frontstage), ações de bastidor (backstage), processos de suporte. Linhas divisórias: linha de interação (cliente x organização), linha de visibilidade (o que o cliente vê x não vê) e linha de interação interna (equipe que atende x equipe de suporte). Papéis podem ser pessoas, departamentos, sistemas, máquinas ou componentes automatizados. Elementos opcionais: setas de dependência (simples: fluxo unidirecional; dupla: codependência), tempo de cada ação, regulamentos e políticas, emoção da equipe, métricas.

**Mapa de histórias.** Organiza histórias de usuário sobre o fluxo de trabalho do usuário, em vez de uma lista priorizada plana. A lista mostra o que fazer a seguir; o mapa mostra o todo, expõe lacunas e permite planejar entregas que fechem ciclos completos de valor. Eixo horizontal: sequência de atividades e passos do usuário. Eixo vertical: alternativas e detalhamento, com a prioridade de cima para baixo. O fatiamento em releases e os critérios de aceite pertencem a outro tópico (ver [planejamento-e-requisitos](../planejamento-e-requisitos/)); aqui o mapa é tratado apenas como visão de ponta a ponta.

**Rastreabilidade.** O critério que separa artefato útil de ficção: cada afirmação (uma citação, uma emoção, uma dor, uma etapa) deve apontar para uma evidência específica. O que não aponta é suposição e deve ser rotulado como tal.

## Regras

1. **DEVE** definir, antes de produzir qualquer artefato, a decisão que ele vai informar e quem vai consumi-lo. Porque: todo mapa precisa servir a um objetivo de negócio conhecido; sem isso os insights não são aplicáveis.
2. **DEVE** basear cada artefato em pesquisa com usuários reais ou rotulá-lo explicitamente como hipótese. Porque: artefatos feitos de memória registram crenças da equipe e reforçam seus vieses.
3. **DEVE** tornar cada elemento rastreável a uma evidência (nota de entrevista, ticket, observação, dado de uso). Porque: o que não tem origem é suposição indistinguível de fato para quem lê depois.
4. **DEVE** manter um único ponto de vista por mapa de jornada ou de empatia (uma persona ou segmento, um cenário). Porque: misturar personas com objetivos distintos gera contradições que não se resolvem e enfraquece a narrativa.
5. **DEVE** incluir nos mapas de jornada e blueprints os insights, oportunidades e um dono interno para cada um. Porque: sem dono ninguém tem poder de mudar o ponto de contato.
6. **DEVE** concluir a síntese dos dados antes de desenhar o visual. Porque: visual precoce produz mapas bonitos com falhas de análise.
7. **DEVE** incluir em cada artefato data, versão, fontes de evidência e prazo de revisão. Porque: usuários, produto e mercado mudam, e um artefato sem data não pode ser avaliado quanto à validade.
8. **DEVE** incluir em cada persona apenas atributos que afetem decisões de design ou de sistema. Porque: detalhes irrelevantes ofuscam os relevantes e atrapalham a memorização.
9. **DEVE** escrever jobs como situação + motivação + resultado, sem embutir solução, e testar o enunciado contra o critério "formulável sem a solução atual". Porque: job que descreve a solução fixa o design antes da descoberta.
10. **DEVERIA** construir os artefatos em equipe, com participação de quem vai usá-los (produto, design, engenharia, operação). Porque: quem participa da síntese tende a acreditar no resultado e a usá-lo.
11. **DEVERIA** gerar as notas de síntese individualmente antes de compartilhar com o grupo. Porque: evita que as primeiras opiniões ancorem todo mundo.
12. **DEVERIA** registrar, em mapas de empatia, contradições entre quadrantes (ação positiva com emoção negativa) como pontos de investigação. Porque: a contradição aponta onde a equipe ainda não entende.
13. **DEVERIA** derivar as ações do cliente de um blueprint a partir de um mapa de jornada já validado, não do zero. Porque: mantém uma só descrição da experiência e evita dois relatos divergentes.
14. **DEVERIA** vincular cada oportunidade do mapa a um item rastreável de backlog, hipótese ou decisão registrada. Porque: artefato sem ligação com decisão vira entregável arquivado.
15. **DEVERIA** usar o nome da persona ou o enunciado do job como atalho nas discussões e nos critérios de revisão de design. Porque: é assim que o artefato entra no trabalho diário.
16. **EVITAR** personas, jornadas ou empatia geradas sem evidência (inclusive por ferramenta automática de geração de texto). Porque: ferramentas podem organizar evidência existente, mas não criam evidência; o resultado é ficção plausível.
17. **EVITAR** tratar o mapa como entrega final enviada como imagem. Porque: a atividade de mapear (conversas, síntese conjunta) costuma ser a parte mais valiosa, e uma imagem solta gera pouco engajamento.
18. **EVITAR** usar o blueprint como ferramenta de ideação. Porque: ele serve para analisar e alinhar um serviço existente ou bem definido, não para inventar um.
19. **EVITAR** substituir teste de usabilidade com usuários reais por revisão guiada por persona. Porque: persona orienta julgamento, não o valida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "por que as pessoas adotam, abandonam ou trocam esta solução?" | Trabalhos a realizar (entrevistas de troca, job map) | Se a pergunta é "quem são os segmentos?", persona |
| O contexto de uso varia mais que o perfil do usuário (mesma pessoa, situações diferentes) | Priorizar jobs e circunstâncias; descrever a situação, não o perfil | Persona qualitativa com seção de contextos |
| A equipe precisa de um rosto comum para discussões, recrutamento e revisão | Persona qualitativa (5 a 30 participantes) | Jobs, se o objetivo é priorizar oportunidades |
| Não há tempo ou orçamento para pesquisa, mas a equipe discute sem referência comum | Proto-persona em oficina curta, rotulada como hipótese, com plano de validação | Não fazer persona sem plano de validar |
| Há acesso a muitos respondentes e a análise estatística, e é preciso dimensionar segmentos | Persona estatística (questionário com 100 ou mais, ideal 500 ou mais) | Persona qualitativa |
| Existe um volume de pesquisa qualitativa a organizar e lacunas a achar | Mapa de empatia (individual, depois agregado) | Ir direto à síntese se a equipe já tem consenso |
| O cenário é uma sequência de eventos com vários pontos de contato e canais | Mapa de jornada de uma persona e um cenário | Se o foco é mentalidade e não sequência, mapa de empatia |
| Quer entender como as pessoas pensam sobre um domínio, sem sequência | Diagrama de modelo mental (hierárquico) | Mapa de jornada |
| O problema é de bastidor: processos, dependências entre áreas ou sistemas, filas, políticas | Blueprint de serviço sobre a jornada já mapeada | Se só importa o lado do cliente, mapa de jornada basta |
| Serviço é simples, um só canal, sem coordenação interna relevante | Mapa de jornada sem blueprint | Blueprint quando há mais de um departamento ou sistema na entrega |
| O objetivo é decidir o que construir primeiro, sem perder o fluxo completo | Mapa de histórias sobre a jornada ou o job map | Lista priorizada simples só para produtos muito pequenos |
| Há mais de uma persona com objetivos distintos no mesmo cenário | Um mapa por persona e consolidar o que é comum à parte | Nunca um mapa único misturado |
| Os artefatos existem há mais que o prazo de revisão ou o produto mudou | Revisar contra dados novos ou marcar como obsoleto | Manter só se a data e a evidência ainda se sustentam |

> Nota (posição minoritária): parte da literatura de métodos defende persona estatística como padrão para reduzir viés de agrupamento; a posição dominante entre praticantes é que persona qualitativa dá o melhor equilíbrio entre esforço e valor, e a estatística só compensa com orçamento e especialista, pois costuma chegar a resultado parecido e nem todo padrão encontrado importa para o design. Também há crítica de que persona estatística reintroduz viés na etapa de tradução dos agrupamentos em personagem.

> Nota (posição minoritária): uma escola de trabalhos a realizar separa o job em dimensões funcional, social e emocional; outra recomenda entender primeiro as circunstâncias e só depois os aspectos emocionais. Ambas são compatíveis com o formato situação + motivação + resultado.

## Checklist

**Ao planejar**

- [ ] A decisão que o artefato informa está escrita em uma frase, com o consumidor identificado.
- [ ] O tipo de artefato foi escolhido pela pergunta a responder (tabela de Conceitos e de Decisões).
- [ ] Existe pesquisa qualitativa ou quantitativa a usar; se não existe, o artefato está marcado como hipótese e há plano de validar.
- [ ] Ponto de vista único: uma persona ou segmento, um cenário, um começo e um fim.
- [ ] Participantes da síntese definidos, incluindo engenharia e operação quando houver blueprint.
- [ ] Local de armazenamento versionado e prazo de revisão definidos.
- [ ] Coleta de dados fica no tópico de pesquisa: ver [04](./04-pesquisa-qualitativa-com-usuarios.md) e [05](./05-pesquisa-quantitativa-e-questionarios.md).

**Ao revisar**

- [ ] Cada nota, citação, emoção e dor aponta para uma evidência; o que não aponta está rotulado como suposição.
- [ ] Citações são literais e específicas, não genéricas.
- [ ] O quadrante "faz" registra comportamento observado, não só o que o usuário relata.
- [ ] Cada insight tem um dono interno e liga a uma hipótese, item de backlog ou decisão.
- [ ] A persona não contém atributo que nenhuma decisão usa; não há humor que faça parecer brincadeira.
- [ ] Jobs não nomeiam solução e passam no teste de formulação sem a solução atual.
- [ ] No blueprint, cada ação visível tem sua ação de bastidor, e dependências, tempos e políticas estão explícitos onde importam.
- [ ] O artefato mostra data, versão e fontes, e não passou do prazo de revisão.
- [ ] A síntese foi concluída antes do visual, e o mapa está acessível como documento vivo, não só como imagem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Persona com nome, foto e hobbies, mas nenhuma decisão de projeto cita seus atributos | Remover atributos sem efeito em decisão; manter metas, contexto, dores e citações |
| Persona escrita em workshop sem pesquisa e apresentada como fato | Rotular como proto-persona (hipótese) e planejar validação com dados |
| Persona "usuário médio" que cobre todos os segmentos | Separar por atitudes e objetivos; descartar segmentos irrelevantes para o negócio |
| Um único mapa de jornada para várias personas | Um mapa por persona; extrair comum à parte |
| Mapa de jornada sem dono, sem oportunidades, só visual | Adicionar insights, oportunidades e dono interno por ponto de contato |
| Visual bonito pronto antes da síntese | Voltar à síntese; refazer o visual a partir dela |
| Emoções e pensamentos inventados porque "é óbvio" | Substituir por citações e observações ou marcar como hipótese |
| Mapa de jornada resumido a imagem enviada por mensagem e esquecido | Manter como documento vivo; usar em reuniões de decisão e revisão |
| Mapa "do estado atual" nunca atualizado | Datar, versionar, definir prazo de revisão e dono do artefato |
| Job escrito como "usar a função X" | Reescrever como progresso desejado em uma situação, sem a solução |
| Mapa de empatia com quadrante vazio preenchido por palpite | Tratar o vazio como lacuna de pesquisa e planejar coleta |
| Blueprint sem a camada de sistemas, só pessoas | Incluir sistemas e automações como atores de bastidor, com dependências |
| Mapa de histórias que vira só lista plana de tarefas | Recolocar no fluxo de trabalho do usuário; verificar lacunas no eixo horizontal |
| Artefato gerado por ferramenta de texto sem fonte | Descartar ou usar só como rascunho de hipótese; exigir rastreabilidade |
| Persona usada no lugar de testes de usabilidade | Manter testes com usuários reais; persona só orienta triagem e recrutamento |

## Exemplo agnóstico

Cadeia mínima de artefatos para um cenário "pessoa solicita e acompanha uma análise cadastral", com rastreabilidade. Pseudocódigo de esquema neutro.

```
job:
  id: J-07
  versao: 2
  situacao: "quando preciso decidir hoje se aprovo um cliente e faltam documentos"
  motivacao: "quero saber o que falta e quanto tempo leva para completar"
  resultado: "para decidir sem retrabalho nem espera"
  teste_sem_solucao: aprovado
  evidencias: [E-12, E-19, E-31]            # notas de entrevista
  revisar_ate: 2027-03-31

persona:
  id: P-02
  tipo: qualitativa                          # proto | qualitativa | estatistica
  base: {participantes: 14, metodo: entrevista, periodo: 2026-09..2026-10}
  atributos_usados_em_decisao: [frequencia_de_uso, nivel_de_experiencia, canal_preferido]
  jobs: [J-07, J-09]

mapa_jornada:
  lente: {persona: P-02, cenario: "solicitar e acompanhar analise"}
  fases:
    - nome: "solicitar"
      acoes: ["preenche pedido", "anexa documentos"]
      pensa:  {texto: "nao sei se o anexo foi aceito", evidencia: E-12}
      sente:  {adjetivo: "inseguro", porque: "sem confirmacao visivel", evidencia: E-19}
      contatos: [formulario, mensagem_de_confirmacao]
    - nome: "acompanhar"
      ...
  saidas:
    - insight: "ninguem confirma recebimento de anexo"
      oportunidade: O-04
      dono: equipe_de_cadastro
      liga_a: {hipotese: H-11, decisao: D-23}

blueprint:                                    # derivado do mapa, mesma lente
  etapas: [solicitar, validar_documentos, analisar, comunicar_resultado]
  linhas:
    evidencias:       [formulario, mensagem_de_confirmacao, painel_de_status]
    cliente:          [preenche, anexa, consulta_status]
    ---linha_de_interacao---
    frontstage:       [exibe_formulario, exibe_status]
    ---linha_de_visibilidade---
    backstage:        [recebe_arquivo, enfileira_validacao]
    ---linha_de_interacao_interna---
    processos_e_sistemas:
      - servico_de_armazenamento_de_arquivos
      - servico_de_validacao_documental   # dependencia: fila (tempo: ate 4h)
      - politica: "documento vencido e rejeitado"
  dependencias: [{de: enfileira_validacao, para: servico_de_validacao_documental, tipo: simples}]

mapa_historias:
  atividades: [solicitar, acompanhar, decidir]
  passos_sob_solicitar: [preencher, anexar, receber_confirmacao]  # lacuna achada pelo mapa: confirmacao
```

Uso: a lacuna "receber_confirmacao" nasceu de evidência E-12 e E-19, virou oportunidade O-04 com dono, hipótese H-11 e decisão D-23. A fila de validação, visível só no blueprint, vira requisito de sistema (estado intermediário, tempo máximo, notificação), levado a [planejamento-e-requisitos](../planejamento-e-requisitos/) e à validação com protótipo em [07](./07-prototipacao-e-validacao-de-hipoteses.md).

## Referências

**Livros**

- Jim Kalbach, *The Jobs To Be Done Playbook*, capítulos de conceitos centrais e descoberta — https://www.uxmatters.com/mt/archives/2020/05/book-excerpt-the-jobs-to-be-done-playbook.php — embasa: formato de outcome statement (direção, métrica, objeto, contexto), job map, pontuação de oportunidade por importância e satisfação.
- Jim Kalbach, *The Jobs To Be Done Playbook*, resenha técnica detalhada — https://www.uxmatters.com/mt/archives/2020/07/book-review-the-jobs-to-be-done-playbook.php — embasa: gramática do job statement (verbo, objeto, qualificador), teste "formularia assim décadas atrás", escolas distintas de JTBD, plays e quando usar cada abordagem.
- Jeff Patton, *User Story Mapping*, página do autor sobre o método — https://www.jpattonassociates.com/user-story-mapping/ — embasa: mapa de histórias como visão do sistema inteiro, versus backlog plano, e planejamento de entregas que fecham fluxos.
- Jim Kalbach, *Mapping Experiences*, capítulos sobre diagramas de alinhamento (não aberto: citado por conhecimento consolidado; capítulos de introdução aos diagramas de alinhamento e de enquadramento do mapeamento). Regras de ponto de vista, escopo e dois lados (experiência do usuário e criação de valor) confirmadas pelo blueprint e pelo mapa de jornada do mesmo site de pesquisa abaixo.

**Artigos/papers**

- Clayton Christensen, Taddy Hall, Karen Dillon, David Duncan, *Know Your Customers' Jobs to Be Done*, Harvard Business Review, 2016 — https://hbr.org/2016/09/know-your-customers-jobs-to-be-done — embasa: apenas a premissa (a página aberta traz só a introdução); o restante do conteúdo sobre jobs vem do consolidado e das fontes de blog acima.

**Blogs**

- A List Apart, *Jobs To Be Done* — https://alistapart.com/article/jobs-to-be-done/ — embasa: formato "quando, quero, para poder" de job story, foco em situação em vez de persona, 3 a 8 job stories por projeto, níveis (aspiração, job principal, sub-jobs, micro-jobs) e uso em críticas de design.
- Nielsen Norman Group, *Customer Journey Mapping 101* — https://www.nngroup.com/articles/customer-journey-mapping/ — embasa: três zonas do mapa, ponto de vista único, uso por objetivo de negócio, sequência de construção, armadilhas (visual precoce, sem donos, sem pesquisa).
- Nielsen Norman Group, *Service Blueprints* — https://www.nngroup.com/articles/service-blueprints-definition/ — embasa: camadas, linhas de interação, de visibilidade e de interação interna, elementos secundários e relação "parte dois" com o mapa de jornada.
- Nielsen Norman Group, *Personas* — https://www.nngroup.com/articles/persona/ — embasa: construção com dados, cada detalhe com função, personas como documento vivo, uso para recrutamento e analytics.
- Nielsen Norman Group, *Persona Types* — https://www.nngroup.com/articles/persona-types/ — embasa: proto, qualitativa e estatística, tamanhos de amostra, custo e quando usar cada.
- Nielsen Norman Group, *Empathy Mapping* — https://www.nngroup.com/articles/empathy-mapping/ — embasa: quadrantes, rastreabilidade de notas, mapa agregado, limitações e cuidado com geração automática.

**Sites/guias de referência**

- Service Design Tools, *Service Blueprint* — https://www.servicedesigntools.org/tools/service-blueprint — embasa: construção por matriz atores x etapas, linha de visibilidade, atores incluindo sistemas, uso para análise e não ideação.
- Resultado de busca sobre personas orientadas a dados (resumo de literatura acadêmica; abertos só os resumos, não os papers): evidência da crítica ao viés de agrupamento e da necessidade de amostras grandes — embasa apenas a nota minoritária sobre personas estatísticas.
