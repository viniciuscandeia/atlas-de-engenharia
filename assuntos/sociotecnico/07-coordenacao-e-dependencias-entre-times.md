---
assunto: sociotecnico
topico: coordenacao-e-dependencias-entre-times
resumo: "Como medir e reduzir o custo de coordenar times: interface pública do time, mapa de dependências, filas de espera, contribuição entre fronteiras, comunidades de prática e acordos entre times."
quando_ler: "ao definir como um time pede, oferece ou espera trabalho de outro time, ao diagnosticar lentidão por dependências ou ao decidir se um time pode alterar código de outro"
relacionados: [sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/17-distribuicao-de-conhecimento-em-times, apis-e-contratos, decisoes-e-documentacao]
---
# Coordenação e dependências entre times

## Conceitos

**Custo de coordenação** é o tempo e a atenção gastos para alinhar trabalho que não pode ser feito de forma independente: reuniões, pedidos, esperas, retrabalho por mal-entendido, descoberta de quem sabe o quê. Não é trabalho de entrega de valor; é o imposto cobrado por cada acoplamento entre pessoas. O modelo clássico é o das vias de comunicação: se cada parte de uma tarefa precisa ser coordenada com todas as outras, o esforço cresce com n(n-1)/2, não com n. Isso é um modelo de crescimento, não uma lei empírica; serve para justificar partição com poucas dependências, não para prever números.

**Evidência empírica.** Em um estudo com dados de gestão de mudanças e questionários em uma empresa de telecomunicações, mudanças que envolviam mais de um local geográfico levaram cerca de 2,5 vezes mais tempo (12,7 dias contra ~5 em um departamento; 18 contra ~7 em outro). Os mecanismos observados: dificuldade de achar quem tem a expertise, menos comunicação informal, pouca consciência do que os outros estão fazendo e necessidade de envolver mais pessoas por mudança. A interdependência entre locais permaneceu alta por anos sem redução espontânea. Lição aplicável a times (distância organizacional se comporta como distância geográfica): fronteira de time com dependência frequente é uma condição crônica que precisa de projeto deliberado, não vai desaparecer sozinha.

**Interface pública de um time (Team API).** Descrição explícita e versionada do que o time oferece e de como interagir com ele, de modo que outros times consigam usá-lo sem reunião. Componentes usuais: identidade e foco do time; tipo de time; software e serviços que possui; versionamento e política de compatibilidade (a "promessa" de não quebrar consumidores); expectativas de nível de serviço; documentação e termos de busca para achá-la; canais de comunicação e horários; práticas e princípios; trabalho atual e roteiro; interações correntes e esperadas com outros times (modo, propósito, duração). É um instantâneo que muda com o tempo. Não é contrato técnico de API (ver [apis-e-contratos](../apis-e-contratos/)); é o contrato de relacionamento: o que pedir, como, em quanto tempo, por qual canal.

**Tipos de dependência entre times.**

| Tipo | O que bloqueia | Exemplo neutro |
|---|---|---|
| Conhecimento | Falta de informação que outro time detém | Como funciona uma regra de negócio legada |
| Tarefa/entrega | Um time precisa que outro entregue algo antes | Novo campo exposto por um serviço |
| Código/propriedade | Mudança em componente de outro time | Correção em biblioteca compartilhada |
| Recurso/capacidade | Pessoa, ambiente ou orçamento escasso e compartilhado | Ambiente de integração único |
| Aprovação/processo | Gate de outro time ou comitê | Revisão obrigatória de segurança |
| Release/versão | Acoplamento de implantação | Dois serviços que só sobem juntos |

**Filas entre times.** Cada dependência bloqueante é uma fila: o pedido espera até que o time dono tenha capacidade. A teoria de fluxo de desenvolvimento afirma que o custo do trabalho parado (atraso com valor econômico perdido) supera o custo de pessoas ociosas, que o tempo em fila costuma dominar o tempo total de ciclo, que utilização próxima de 100% gera filas longas e que reduzir lote e limitar trabalho em andamento são as alavancas mais fortes. Times que atendem muitos consumidores e operam sem folga tornam-se gargalos por construção.

**Contribuição entre fronteiras (código aberto interno, ou inner source).** Aplicar práticas de projetos abertos dentro da organização: qualquer time pode propor mudanças ao componente de outro, seguindo diretrizes de contribuição, revisão e responsabilidade publicadas pelo time dono (mantenedores). Transforma "abrir chamado e esperar" em "propor a mudança e ser revisado".

**Comunidades de prática e guildas.** Grupos voluntários, transversais aos times, em torno de uma disciplina (testes, observabilidade, acessibilidade). Compartilham prática e produzem padrões sem comando hierárquico e sem compromisso de entrega. Complementam, não substituem, a responsabilidade de cada time sobre o seu trabalho.

**Acordos entre times.** Registro curto e revisável do que dois ou mais times prometem um ao outro (prazo de resposta, formato de pedido, política de mudança, quem decide o quê). Decisões que atravessam fronteiras seguem o processo de decisão arquitetural descrito em [decisoes-e-documentacao](../decisoes-e-documentacao/); aqui interessa só o acordo operacional entre times.

## Regras

1. **DEVE** publicar uma interface pública para todo time que é dependência de outro (o que oferece, como pedir, canais, expectativas de resposta, política de versão). Porque: sem ela cada consumidor redescobre por conversa, e o custo de coordenação cresce com cada novo consumidor.
2. **DEVE** manter a interface pública em local pesquisável, versionado e com data da última revisão. Porque: documento desatualizado é pior que nenhum, pois induz decisões erradas.
3. **DEVE** mapear dependências entre times em um inventário (quem depende de quem, tipo, bloqueante ou não, frequência, tempo médio de espera). Porque: o que não está visível não é reduzido nem priorizado.
4. **DEVE** tratar dependência bloqueante recorrente como defeito de estrutura: reduzir por mudança de fronteira, autonomia, self-service ou contribuição, em vez de só gerenciar por reunião. Porque: reunião reduz atrito, mas mantém o acoplamento e o custo de espera.
5. **DEVE** medir tempo de espera entre times (do pedido à entrega, separando tempo em fila de tempo de trabalho ativo). Porque: sem medida, a discussão sobre "dependência" é opinião e não evidência.
6. **DEVE** definir, para cada interação entre times, o modo e a duração esperados (colaboração com prazo, serviço consumido sem interação, facilitação temporária). Porque: colaboração permanente é alto custo disfarçado; os modos em si são tratados em [05-topologias-de-times](./05-topologias-de-times.md).
7. **DEVE** publicar diretrizes de contribuição antes de abrir um componente a contribuições externas ao time: como rodar, padrões de código, testes exigidos, como propor, prazo de revisão, quem aprova. Porque: contribuição sem regras gera revisão cara e rejeição, o que mata a confiança.
8. **DEVE** reservar capacidade de revisão no time dono para contribuições externas, e declará-la na interface pública. Porque: contribuição sem revisor vira fila nova.
9. **DEVERIA** oferecer o caminho de contribuição como alternativa ao pedido na fila sempre que o time dono for gargalo e o contribuinte tiver conhecimento suficiente. Porque: remove a fila central e distribui capacidade.
10. **DEVERIA** acordar uma garantia pós-entrega para código contribuído (o contribuinte corrige defeitos da própria contribuição por período definido após entrar em produção). Porque: reduz o medo do dono de herdar manutenção de código alheio.
11. **DEVERIA** reconhecer contribuintes frequentes como mantenedores com escopo documentado, com revisão periódica do papel. Porque: escala o suporte ao componente e cobre lacunas quando mantenedores mudam de foco.
12. **DEVERIA** limitar o trabalho em andamento e manter folga de capacidade em times que são dependência de muitos. Porque: alta utilização cria filas longas e imprevisíveis para os consumidores.
13. **DEVERIA** priorizar pedidos entre times por custo de atraso dividido pela duração, e tornar o critério público. Porque: ordem implícita gera escalonamento político e disputa por prioridade.
14. **DEVERIA** registrar acordos entre times em texto curto com responsável e data de revisão, e revisá-los em cadência fixa. Porque: acordos orais se perdem com a rotatividade de pessoas.
15. **DEVERIA** criar comunidades de prática voluntárias para práticas compartilhadas, com dono de facilitação, canal e pauta públicos. Porque: padroniza por adesão, sem criar comitê central.
16. **DEVERIA** tornar padrões produzidos por comunidades de prática opt-in com caminho pavimentado (ferramenta, modelo, exemplo) antes de torná-los obrigatórios. Porque: obrigação sem facilitação vira burocracia; ver [08-plataforma-interna-como-produto](./08-plataforma-interna-como-produto.md).
17. **EVITAR** resolver dependência recorrente adicionando um intermediário (gerente de programa, comitê) como único canal. Porque: cria um gargalo central e esconde o acoplamento.
18. **EVITAR** compartilhar componente editável por todos sem dono nem regras de mudança. Porque: ninguém responde por qualidade, e toda mudança vira negociação ad hoc.
19. **EVITAR** copiar o vocabulário de estruturas de outras empresas (esquadrões, tribos, guildas) sem as condições que as sustentam. Porque: a forma sem as condições culturais produz apenas rótulos.
20. **EVITAR** guildas com papel de aprovação obrigatória de trabalho dos times. Porque: transformam a comunidade em gate e recriam o gargalo central.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time recebe o mesmo tipo de pedido de vários consumidores | Publicar interface pública, formulário de pedido padronizado e transformar o pedido em self-service quando possível | Atender caso a caso, mas registrar frequência para reavaliar |
| Dependência é de conhecimento, pontual | Sessão de pareamento ou documentação, com prazo | Tornar o conhecimento parte da interface pública |
| Dependência bloqueante aparece em mais de ~1 de cada 4 entregas de um time (limiar de partida, calibrar) | Rever fronteiras (ver [03-alinhamento-entre-times-e-arquitetura](./03-alinhamento-entre-times-e-arquitetura.md)) ou mover capacidade para o time bloqueado | Manter e monitorar o tempo de espera |
| Fila no time dono é o gargalo e o solicitante tem conhecimento | Contribuição com regras (inner source) | Fila com prioridade explícita e limite de trabalho em andamento |
| Componente é crítico e frágil, com baixa cobertura de teste | Contribuição apenas com par do time dono ou via facilitação | Contribuição normal com revisão |
| Contribuinte é eventual | Garantia pós-entrega e revisão pelo dono | Contribuinte recorrente: oferecer papel de mantenedor |
| Prática precisa ser consistente entre times | Comunidade de prática + caminho pavimentado opt-in | Se há risco regulatório ou de segurança: padrão obrigatório, definido e verificado automaticamente, não por comitê manual |
| Mudança afeta muitos consumidores de uma vez | Mudança em larga escala coordenada por quem muda, com ferramental automático e uma única versão do componente em uso | Compatibilidade com depreciação por prazo, comunicada na interface pública |
| Várias partes precisam entregar juntas | Time único ou colaboração com prazo fechado | Acordo de interface e entrega independente por versionamento |

> Nota (posição minoritária): parte dos praticantes prefere forte padronização central (equipe de arquitetura ou governança que aprova padrões) por considerar a adesão voluntária lenta e desigual. A posição dominante nas fontes é reduzir a necessidade de aprovação por meio de interfaces claras, caminho pavimentado e comunidade de prática, reservando gate central a riscos regulatórios e de segurança. Também há ceticismo quanto à contribuição entre times: seu custo de revisão pode superar o ganho se o time dono não reservar capacidade; por isso as regras 7 e 8.

> Nota (limite das fontes): o estudo empírico citado envolve dispersão geográfica, não times de uma mesma localidade; a transposição para fronteira organizacional é inferência razoável, não resultado medido.

## Checklist

**Ao planejar**

- [ ] Cada time que é dependência tem interface pública com: o que oferece, como pedir, canal, expectativa de resposta, versão e data de revisão.
- [ ] Existe inventário de dependências entre times com tipo, bloqueante ou não, frequência e dono.
- [ ] Cada dependência bloqueante recorrente tem plano de redução (fronteira, self-service, contribuição, capacidade).
- [ ] Modo e duração de cada interação entre times estão definidos.
- [ ] Componentes abertos a contribuição têm diretrizes, revisor com capacidade reservada e prazo de revisão.
- [ ] Há métrica de tempo de espera entre times (fila e trabalho ativo separados).
- [ ] Critério de priorização de pedidos entre times é público.
- [ ] Comunidades de prática têm facilitador, canal, pauta e escopo (compartilhar, não aprovar).
- [ ] Acordos entre times têm responsável, data de revisão e local conhecido.

**Ao revisar**

- [ ] A interface pública foi revisada no período combinado e reflete o que o time faz hoje.
- [ ] Tempo de espera por dependência caiu ou está estável; itens acima do limite têm ação.
- [ ] Pedidos antigos na fila foram tratados, convertidos ou descartados explicitamente.
- [ ] Contribuições externas foram revisadas dentro do prazo prometido.
- [ ] Houve defeitos em contribuições externas e a garantia foi honrada.
- [ ] Padrões das comunidades de prática têm caminho pavimentado e adesão medida.
- [ ] Acordos vencidos foram renovados, alterados ou encerrados.
- [ ] Novas dependências bloqueantes foram registradas no inventário.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidores perguntam as mesmas coisas ao time por chat ou reunião | Responder uma vez na interface pública e apontar para ela |
| Pedidos sem formato, sem dono e sem prazo acumulados em chat | Formulário padrão, fila visível, prioridade pública |
| Time dono com utilização perto de 100% e fila crescente | Folga de capacidade, limite de trabalho em andamento, contribuição externa |
| Todo trabalho de um time espera o retorno de outro | Rever fronteiras ou transferir competência; ver [06-ownership-de-codigo-e-servicos](./06-ownership-de-codigo-e-servicos.md) |
| Reunião de sincronização semanal entre muitos times para "alinhar dependências" | Reduzir o acoplamento; manter reunião só enquanto a dependência existir, com data de fim |
| Intermediário (gerente de programa) como único ponto de contato entre times | Contato direto via interface pública; o intermediário trata exceções |
| Contribuição externa rejeitada ou parada por meses | Diretrizes de contribuição, revisor reservado, garantia pós-entrega |
| Componente "de todos" que ninguém corrige | Atribuir dono e regras de mudança |
| Padrão imposto sem ferramenta nem modelo | Caminho pavimentado antes de obrigação |
| Guilda que vira comitê de aprovação | Voltar a escopo de compartilhamento; gates só para risco regulatório e de segurança, automatizados |
| Interface pública desatualizada | Data de revisão, dono, revisão na cadência de planejamento do time |
| Dois times em "colaboração" há anos | Definir resultado e prazo; ou fundir competências, ou consolidar como serviço consumido |
| Acordo entre times só na memória de quem o fez | Registro curto versionado com responsável |

## Exemplo agnóstico

Interface pública de um time (esquema neutro, texto estruturado):

```
team_api:
  atualizado_em: 2026-11-30
  revisar_ate:   2027-02-28
  time: "Pagamentos"
  tipo: "plataforma de domínio"
  oferece:
    - nome: "serviço de cobrança"
      contrato_tecnico: "ver catálogo de APIs"
      versionamento: "versões compatíveis; depreciação anunciada com 90 dias"
    - nome: "biblioteca de cálculo de taxas"
      contribuicao: "aceita; ver CONTRIBUINDO"
  como_pedir:
    mudanca_pequena: "enviar proposta de alteração seguindo diretrizes de contribuição"
    mudanca_grande: "abrir pedido no formulário padrão (problema, urgência, custo de atraso por semana)"
    duvida: "canal público do time; resposta em 1 dia útil"
  expectativas:
    revisao_de_contribuicao: "primeira resposta em 2 dias úteis"
    pedido_na_fila: "triagem semanal; prioridade por custo de atraso / duração"
    incidentes: "plantão; ver política de severidade"
  garantia_contribuicao: "contribuinte corrige defeitos da própria mudança por 30 dias após produção"
  interacoes_atuais:
    - com: "Checkout"
      modo: "serviço consumido"
      proposito: "cobrar pedidos"
      duracao: "contínua"
    - com: "Antifraude"
      modo: "colaboração"
      proposito: "novo sinal de risco"
      duracao: "6 semanas"
  interacoes_esperadas:
    - com: "Plataforma de dados"
      modo: "facilitação"
      proposito: "pipeline de conciliação"
```

Inventário e medição de espera (esquema neutro):

```
dependencia(id, de_time, para_time, tipo, bloqueante, frequencia_por_mes, aberta_em)
pedido(id, dependencia_id, criado_em, aceito_em, iniciado_em, entregue_em)

espera_em_fila   = iniciado_em - criado_em      -- tempo parado
trabalho_ativo   = entregue_em - iniciado_em
fracao_em_fila   = soma(espera_em_fila) / soma(entregue_em - criado_em)

-- priorizar:  custo_atraso_por_semana / duracao_estimada_em_semanas
-- agir quando: fracao_em_fila alta e persistente, ou dependencia bloqueante
--              presente em parcela relevante das entregas de um time
```

## Referências

**Livros**

- Frederick Brooks, *The Mythical Man-Month*, capítulo 2 ("The Mythical Man-Month"), trecho em material de curso — https://courses.cs.duke.edu/compsci408/fall16/readings/mythical_man_month.pdf — embasa: modelo n(n-1)/2 de comunicação, tarefas particionáveis e não particionáveis, treinamento e intercomunicação como custos.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, capítulo 16 (Version Control and Branch Management), edição aberta online — https://abseil.io/resources/swe-book/html/ch16.html — embasa: regra da versão única, vantagens de repositório único para mudanças entre times e mudanças em larga escala.
- Donald Reinertsen, *The Principles of Product Development Flow* — https://www.scrum.org/node/101842 (resumo secundário aberto; o livro não foi aberto, citado por conhecimento consolidado, capítulos sobre filas, utilização, tamanho de lote e custo de atraso) — embasa: custo de filas, utilização e folga, limite de trabalho em andamento, priorização por custo de atraso dividido pela duração.
- Matthew Skelton e Manuel Pais, *Team Topologies*, capítulos sobre Team API e modos de interação (não aberto: citado por conhecimento consolidado; confirmado pelas fontes abertas de sites abaixo) — embasa: interface pública do time e modos de interação.

**Artigos/papers**

- James Herbsleb e Audris Mockus, "An Empirical Study of Speed and Communication in Globally Distributed Software Development", IEEE Transactions on Software Engineering, 29(6), 2003 — https://www.st.cs.uni-saarland.de/edu/empirical-se/2006/PDFs/herbsleb03.pdf — embasa: mudanças entre locais levam cerca de 2,5 vezes mais tempo; mecanismos (informalidade, expertise, consciência do trabalho alheio); interdependência persistente.

**Blogs**

- Martin Fowler, "Conway's Law" — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: fronteiras de time e de módulo evoluem juntas; times organizados por camada ou atividade geram repasses e coordenação por funcionalidade; interfaces estreitas entre times que não conversam.

**Sites/guias de referência**

- Team Topologies, modelo de Team API (repositório de modelo) — https://github.com/TeamTopologies/Team-API-template — embasa: seções de uma interface pública de time (identidade, serviços, expectativas, propriedade, versionamento, canais, interações correntes e esperadas).
- Team Topologies, conceitos-chave — https://teamtopologies.com/key-concepts — embasa: três modos de interação (colaboração, serviço consumido, facilitação) como instantâneo que muda com o tempo.
- InnerSource Commons, padrão "Trusted Committer" — https://patterns.innersourcecommons.org/p/trusted-committer — embasa: reconhecer contribuintes frequentes como mantenedores com escopo documentado.
- InnerSource Commons, padrão "30 Day Warranty" — https://patterns.innersourcecommons.org/p/30-day-warranty — embasa: garantia pós-entrega do contribuinte e diretrizes de contribuição para destravar aceitação.
- InnerSource Commons, introdução aos padrões — https://patterns.innersourcecommons.org/ — embasa: estrutura dos padrões (problema, contexto, forças, solução) e adaptação ao contexto da organização.
