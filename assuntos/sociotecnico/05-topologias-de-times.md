---
assunto: sociotecnico
topico: topologias-de-times
resumo: "Os quatro tipos fundamentais de time, os três modos de interação, critérios de escolha, evolução por sensoriamento organizacional, comparação com outros modelos de organização e antipadrões."
quando_ler: "ao desenhar ou reorganizar times de engenharia, ao decidir como dois times devem se relacionar, ao decidir se um componente ganha time próprio ou ao diagnosticar lentidão causada por filas e handoffs entre times"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/09-evolucao-da-estrutura-de-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos]
---
# Topologias de times: tipos de time e modos de interação

Tópicos vizinhos: [fundamentos](./01-fundamentos-de-sistemas-sociotecnicos.md), [lei de Conway](./02-lei-de-conway.md), [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md), [carga cognitiva](./04-carga-cognitiva-de-times.md), [coordenação e dependências](./07-coordenacao-e-dependencias-entre-times.md), [plataforma interna como produto](./08-plataforma-interna-como-produto.md) (a plataforma em profundidade fica lá), [evolução da estrutura de times](./09-evolucao-da-estrutura-de-times.md) e [antipadrões sociotécnicos](./22-antipadroes-e-criterios-de-escolha-sociotecnicos.md). Cadência e processo ágil dentro do time e escalas de on-call estão fora do escopo deste tópico (ver [produto, UX e processo](../produto-ux-e-processo/) e [on-call](../observabilidade-e-operacao/17-on-call.md)).

## Conceitos

**Topologia de times** é o desenho da organização como um conjunto pequeno e deliberado de tipos de time, cada um com responsabilidade definida, ligados por um conjunto igualmente pequeno de modos de interação. O modelo parte de três premissas: (1) o time, e não o indivíduo, é a menor unidade de entrega; (2) a estrutura de comunicação da organização molda a arquitetura do sistema ([Conway](./02-lei-de-conway.md)); (3) a [carga cognitiva](./04-carga-cognitiva-de-times.md) que um time consegue sustentar limita o escopo que ele pode possuir. O objetivo é **fluxo rápido de mudança** com segurança, minimizando handoffs e dependências.

**Time**, neste modelo: grupo estável de cerca de 5 a 9 pessoas que trabalha como unidade para um objetivo comum. Trabalho é atribuído a times, nunca a indivíduos. Times devem ser de vida longa, porque o desempenho pleno leva semanas ou meses para surgir.

**Os quatro tipos fundamentais**

| Tipo | Responsabilidade | Característica |
|---|---|---|
| Alinhado a fluxo (stream-aligned) | Entregar de ponta a ponta um fluxo de trabalho: uma fatia do domínio de negócio, jornada de usuário, produto ou capacidade | Tipo predominante. Full-stack e full-lifecycle (constrói, opera e evolui). Longevo |
| Plataforma | Oferecer serviços internos consumíveis com autonomia, que reduzem a carga dos times alinhados a fluxo | Trata os times internos como clientes. Pode ser um agrupamento de vários times de plataforma (fractal) |
| Habilitador (enabling) | Capacitar times alinhados a fluxo em uma competência que lhes falta e detectar lacunas de capacidade | Temporário por engajamento. Especialistas que ensinam, não executam pelo outro time |
| Subsistema complicado | Possuir um componente que exige conhecimento matemático, científico ou técnico muito profundo | Exceção, não regra. Justifica-se mesmo com um único time consumidor |

Regra de ouro do modelo: o time alinhado a fluxo é o tipo majoritário; os outros três existem para **reduzir a carga cognitiva e as dependências** dele. Não inventar tipos híbridos: eles criam ambiguidade de responsabilidade.

**Os três modos de interação** (os únicos que o modelo reconhece):

| Modo | O que é | Propósito | Custo de coordenação |
|---|---|---|---|
| Colaboração | Dois times trabalham juntos, com fronteira difusa, por período definido | Descobrir: nova API, prática, tecnologia ou limite correto | Alto. Máximo de um parceiro de colaboração por vez, por time |
| Serviço consumido de forma autônoma (X-as-a-Service) | Um time provê e outro consome com interação mínima, via interface bem definida | Executar com previsibilidade | Baixo. Modo-alvo de plataformas e subsistemas complicados |
| Facilitação | Um time ajuda, ensina ou orienta outro a superar um obstáculo | Transferir capacidade e reduzir dependência futura | Médio. Modo principal dos habilitadores |

**API do time (team API)**: a superfície pela qual outros times interagem com um time. Inclui código e endpoints, política de versionamento, documentação, práticas de trabalho, canais de comunicação e visibilidade do que o time faz agora e a seguir. Um time com API clara é consumível de forma autônoma.

**Sensoriamento organizacional**: tratar atrito recorrente entre times (filas, retrabalho, colaboração que não termina, sobrecarga) como sinal de que a topologia ou as fronteiras de software precisam mudar. A topologia é um **retrato de um momento**, não um estado final.

**Contexto de uso**: a topologia só funciona com práticas de engenharia sólidas (integração e entrega contínuas, testes automatizados). Desenho de times sem essas práticas não entrega fluxo.

## Regras

1. **DEVE** usar o time como unidade de atribuição de trabalho e de ownership, com 5 a 9 pessoas e vida longa. Porque: confiança e contexto compartilhado se formam ao longo de meses, e reorganizações frequentes destroem essa base.
2. **DEVE** fazer do time alinhado a fluxo o tipo majoritário e dar a ele responsabilidade de ponta a ponta (construir, entregar, operar). Porque: cada handoff para outro time é fila e perda de contexto no fluxo de mudança.
3. **DEVE** definir para cada time uma missão explícita, o que ele possui e o que não possui, e sua API de time. Porque: sem fronteira declarada, a responsabilidade vaza e as dependências viram negociação ad hoc.
4. **DEVE** definir, para cada par de times que interagem, qual dos três modos vale, por quanto tempo e com que critério de saída. Porque: interação sem modo explícito degenera em reuniões permanentes e em dependência implícita.
5. **DEVE** tratar colaboração como modo temporário e limitado a um parceiro por vez, com meta de transição para serviço consumido de forma autônoma ou para facilitação. Porque: colaboração perene indica fronteira mal desenhada e custa a velocidade dos dois times.
6. **DEVE** dimensionar o escopo de cada time pela carga cognitiva sustentável (domínios, tecnologias, operação), não pela estrutura do componente nem pela conveniência do organograma. Porque: time sobrecarregado decide pior e fica lento, e a culpa recai erradamente sobre o time. Ver [carga cognitiva](./04-carga-cognitiva-de-times.md).
7. **DEVE** alinhar as fronteiras de software às fronteiras de time e vice-versa, desenhando os dois em conjunto. Porque: a decomposição do sistema e a decomposição da organização acabam espelhadas; ver [alinhamento](./03-alinhamento-entre-times-e-arquitetura.md).
8. **DEVE** definir times habilitadores com prazo e objetivo de transferência de capacidade e encerrar o engajamento quando o time atendido ganhar autonomia. Porque: habilitador sem fim vira silo de especialistas e gargalo.
9. **DEVERIA** criar time de subsistema complicado apenas quando o conhecimento exigido é tão profundo que mantê-lo dentro de times alinhados a fluxo estouraria a carga cognitiva deles. Porque: dividir por componente sem essa justificativa recria dependências em cadeia.
10. **DEVERIA** manter a plataforma na menor extensão viável (“just big enough”): somente o que reduz a carga dos consumidores e é adotado voluntariamente, tratada como produto com clientes internos. Porque: plataforma inchada vira nova dependência e novo gargalo. Detalhes em [plataforma interna como produto](./08-plataforma-interna-como-produto.md).
11. **DEVERIA** medir sinais de acoplamento entre times (esperas por outro time, deploys coordenados, mudanças que exigem aprovação externa, horas semanais de coordenação) e usá-los como gatilho de revisão da topologia. Porque: sem sensoriamento a estrutura envelhece e a reorganização vira evento traumático.
12. **DEVERIA** evoluir a topologia em passos pequenos e frequentes, acompanhados de feedback, em vez de grandes reorganizações. Porque: arquitetura rígida resiste a mudança rápida de times e reorganizações grandes geram atrito.
13. **DEVERIA** permitir que times negociem entre si ajustes de fronteira e de modo de interação, com um mecanismo leve de arbitragem. Porque: quem sente o atrito é quem melhor sabe corrigi-lo, e decisões top-down chegam tarde.
14. **EVITAR** hierarquia de tipos híbridos (por exemplo, “time de plataforma que também faz features de produto e também habilita”). Porque: mistura responsabilidades, esconde a carga real e impede escolher o modo de interação.
15. **EVITAR** reorganizações periódicas por conveniência de gestão ou corte de custos. Porque: destroem equipes de alto desempenho e confiança acumulada sem melhorar o fluxo.
16. **EVITAR** copiar um desenho de organização de outra empresa como framework pronto. Porque: o desenho foi resposta a um contexto específico e pode nem ter sido praticado como descrito; adote os princípios, não o vocabulário.
17. **EVITAR** ferramentas de comunicação e de trabalho uniformes para todos os times sem considerar o relacionamento entre eles. Porque: ferramenta compartilhada favorece colaboração; ferramentas separadas reforçam fronteira. Escolha conforme o modo de interação desejado.

## Decisões

**Qual tipo de time criar**

| Se | Faça | Senão |
|---|---|---|
| Há um fluxo de valor (jornada, produto, capacidade de negócio) que pode ser entregue e operado de ponta a ponta | Time alinhado a fluxo | Revise a fronteira: talvez o fluxo ainda não esteja bem identificado |
| Vários times alinhados a fluxo repetem o mesmo trabalho não diferenciador (entrega, observabilidade, provisionamento) e isso consome sua carga | Time de plataforma com serviços consumidos de forma autônoma | Mantenha como prática local ou biblioteca compartilhada até a repetição justificar |
| Times alinhados a fluxo precisam adquirir uma competência (segurança, testes, nova tecnologia) por tempo limitado | Time habilitador em facilitação, com prazo | Treinamento pontual ou documentação, sem criar time |
| Existe um componente cuja competência (cálculo, algoritmo, protocolo especializado) estoura a carga de qualquer time de fluxo | Time de subsistema complicado, consumido como serviço | Mantenha o componente dentro do time de fluxo mais próximo |
| O componente é “grande” mas não exige conhecimento raro | Mantenha em um time de fluxo (possivelmente após dividir o fluxo) | Não crie time de componente |

**Qual modo de interação usar**

| Se | Faça | Senão |
|---|---|---|
| Há alta incerteza: API nova, fronteira ainda desconhecida, tecnologia nova ou plataforma imatura | Colaboração, com prazo, parceiro único e meta de saída | Se a incerteza é baixa, passe a serviço consumido |
| O requisito é estável e o consumidor precisa de algo que “simplesmente funciona” | Serviço consumido de forma autônoma, com API de time clara e suporte definido | Se o serviço não é autônomo, corrija o produto antes de aumentar contato |
| Um time precisa aprender, ou superar um obstáculo recorrente | Facilitação por um habilitador ou por quem tem a competência | Se o obstáculo é falta de capacidade permanente, redesenhe responsabilidade |
| Colaboração dura mais que o previsto | Reavalie a fronteira entre os times: mova responsabilidade, funda ou separe | Mantenha apenas se a descoberta continua gerando valor |
| Serviço consumido gera muitos pedidos e esperas | Trate como defeito do produto de plataforma (interface, documentação, autosserviço) ou do modo (talvez deva voltar a colaboração temporária) | Mantenha o modo |

**Como a topologia evolui com a maturidade**

| Se | Faça | Senão |
|---|---|---|
| Sistema e organização pequenos (um produto, poucos times) | Poucos times alinhados a fluxo; evite plataforma e habilitadores formais | Crie especialização só quando a carga justificar |
| Sistema cresce e times alinhados a fluxo se sobrecarregam com o mesmo trabalho comum | Extrair capacidades comuns para plataforma, começando por colaboração e migrando para serviço consumido | Aguarde |
| Plataforma amadurece e estabiliza | Passar a interação com consumidores de colaboração para serviço consumido | Continue em colaboração enquanto a incerteza for real |
| Um fluxo cresce além da carga de um time | Dividir o time ao longo de plano de fratura do domínio, mantendo ownership claro | Não divida; se o time passar de 9 pessoas, siga a [tabela de tamanho](./04-carga-cognitiva-de-times.md) |
| Uma competência nova se espalha pela organização | Habilitador temporário e depois dissolução ou realocação | Treinamento interno |
| Colaboração permanente entre dois times | Fundir os times, ou redesenhar a fronteira para torná-la um serviço | Mantenha temporariamente com prazo |

**Comparação com outros modelos de organização**

| Modelo | Quando faz sentido | Principal problema |
|---|---|---|
| Times por fluxo de valor (cross-functional, ponta a ponta) | Produto de software com mudança contínua e necessidade de fluxo rápido | Exige arquitetura com módulos independentes e investimento em práticas e plataforma |
| Times por componente | Componente realmente especializado (equivale a subsistema complicado) | Uma feature atravessa vários times: filas, coordenação de entrega, responsabilidade difusa pelo resultado ao cliente |
| Times por função (desenvolvimento, teste, operação, banco de dados, arquitetura) | Rotinas padronizadas e de baixa variação; compliance fortemente centralizado | Handoffs entre silos bloqueiam o fluxo; ninguém é dono do resultado ponta a ponta |
| Times por projeto | Trabalho de duração limitada e escopo fechado | Dissolve contexto ao fim do projeto; ninguém opera o que foi construído; incentiva entrega, não evolução |
| Organização matricial | Compartilhar especialistas escassos entre muitas frentes | Dois chefes, prioridades conflitantes, escalonamento lento e baixa responsabilização por entrega |
| Times alinhados a fluxo + plataforma + habilitadores + subsistemas | Contexto de fluxo rápido com sistema complexo | Requer disciplina para manter poucos tipos e interações explícitas |

> Nota (posição minoritária): o modelo recomenda times estáveis e de vida longa. Parte da literatura sobre reteaming dinâmico defende trocar pessoas entre times com mais frequência para espalhar conhecimento; o modelo dominante aqui aceita movimentação, desde que o time-base permaneça e a movimentação seja deliberada, e não rotineira por conveniência de gestão. Outra ressalva: o próprio modelo é um metamodelo; mapear times reais em quatro tipos exige interpretação, plataformas grandes não cabem em um time pequeno (por isso o agrupamento de plataforma), e plataformas criadas apenas para padronizar ou cortar custo levam a decisões diferentes das criadas para reduzir carga cognitiva.

> Nota (posição minoritária): alguns autores veem a ideia de separar times de negócio e times de suporte tecnológico como antiga; a contribuição diferenciada do modelo é a carga cognitiva como critério de dimensionamento e a restrição a poucos tipos e modos.

## Checklist

**Ao planejar**

- [ ] Os fluxos de valor estão identificados e cada um tem candidato a time alinhado a fluxo?
- [ ] Cada time tem missão, escopo possuído, escopo não possuído e API de time publicada?
- [ ] A carga cognitiva estimada de cada time (domínios, tecnologias, operação, dependências) é sustentável para 5 a 9 pessoas?
- [ ] Todo time não alinhado a fluxo (plataforma, habilitador, subsistema) tem justificativa em carga cognitiva dos times de fluxo?
- [ ] Cada interação entre times tem modo declarado, prazo (se colaboração ou facilitação) e critério de saída?
- [ ] As fronteiras de software coincidem com as fronteiras de time (ownership de código, serviços e dados)? Ver [ownership](./06-ownership-de-codigo-e-servicos.md).
- [ ] Existe um mecanismo de sensoriamento (indicadores de acoplamento e rito de revisão da topologia) com dono definido?
- [ ] As práticas de engenharia necessárias para autonomia (entrega contínua, testes automatizados, operação própria) existem ou estão planejadas?

**Ao revisar**

- [ ] Algum time depende de outro para entregar a maior parte das suas mudanças?
- [ ] Alguma colaboração passou do prazo combinado sem decisão?
- [ ] Algum habilitador atende o mesmo time há muito tempo sem aumento de autonomia?
- [ ] A plataforma é adotada voluntariamente e reduz a carga dos consumidores, ou é imposta?
- [ ] Existem times de componente que não atendem ao critério de subsistema complicado?
- [ ] Alguma pessoa pertence a vários times e atende pedidos de todos?
- [ ] A estrutura mudou na última reorganização por razão técnica de fluxo, e não de gestão?
- [ ] Os gatilhos de evolução (crescimento de carga, fila, colaboração prolongada, nova tecnologia) foram revistos no último ciclo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Silos funcionais: desenvolvimento, teste, operação, banco de dados e arquitetura em times separados e trabalho passando de mão em mão | Reunir as competências no time de fluxo; deixar o especialista como habilitador ou serviço consumido |
| Time de operações ou de entrega “intermediário” entre desenvolvimento e produção, que só empurra o gargalo | Mover a responsabilidade operacional para o time de fluxo; manter o time como plataforma ou habilitador com prazo |
| Time “DevOps” que vira mais um silo, ou ferramenta renomeada sem mudança de estrutura | Dar a ele missão explícita de tornar-se desnecessário (habilitador) ou de prover plataforma consumida de forma autônoma |
| Times por componente ou por camada (interface, serviços, dados) em que cada feature exige várias equipes | Reorganizar por fluxo de valor; restringir times de componente aos subsistemas realmente complicados |
| Times por projeto que se dissolvem no fim da entrega e não operam o que construíram | Times estáveis donos de produto ou serviço; projetos viram iniciativas dentro dos times |
| Time de arquitetura isolado que decide e entrega documentos sem ownership do resultado | Arquitetos viram habilitadores ou participam dos times de fluxo; decisão com quem possui o sistema; ver [papéis de liderança técnica](./10-papeis-de-lideranca-tecnica.md) |
| Time de banco de dados (ou de qualquer recurso compartilhado) que aprova toda mudança | Embutir competência de dados nos times de fluxo; especialistas como serviço ou facilitação |
| Colaboração permanente entre dois times, com reuniões recorrentes sem fim | Reavaliar a fronteira: fundir, mover responsabilidade ou definir contrato de serviço consumido |
| Habilitador que executa o trabalho no lugar do time atendido, sem transferir competência | Redefinir como facilitação: ensinar, medir autonomia, encerrar |
| Plataforma obrigatória, inchada, que vira novo gargalo e gera fila de pedidos | Reduzir à menor extensão viável; tratar como produto, ouvir os consumidores; adoção por valor, não por decreto |
| Times sobrecarregados, com muitos domínios, e pessoas desmotivadas pela quantidade de contexto | Reduzir escopo possuído, extrair para plataforma ou dividir o fluxo; medir carga cognitiva |
| Matriz em que o mesmo engenheiro responde a vários chefes e a várias frentes | Atribuir pessoa a um time; separar gestão de pessoas (se necessário) do ownership de trabalho, com prioridades únicas |
| Copiar vocabulário e estrutura de outra empresa como framework, com dependências entre times crescendo | Retornar aos princípios (carga cognitiva, ownership, modos de interação) e adaptar ao contexto |
| Reorganizações frequentes por motivos de gestão | Estabilizar times; mudar apenas por gatilho de fluxo, com passos pequenos |
| Times que precisam de aprovação externa para quase toda mudança ou de deploy coordenado | Tratar como sinal de acoplamento: reforçar fronteiras de software, contrato versionado e testes de contrato |

## Exemplo agnóstico

Organização hipotética de uma plataforma de pedidos, com 6 times. Descrição declarativa da topologia, em pseudocódigo neutro:

```
topologia (revisão trimestral)

times:
  catalogo:        tipo=fluxo       missão="descoberta e oferta de itens"       possui=[servico_catalogo, dados_catalogo]
  checkout:        tipo=fluxo       missão="compra ponta a ponta"               possui=[servico_checkout, dados_pedido]
  pos_venda:       tipo=fluxo       missão="entrega, troca e devolução"         possui=[servico_pos_venda]
  plataforma_dx:   tipo=plataforma  missão="entrega e operação autônomas"       possui=[pipeline, runtime, observabilidade]
  motor_precos:    tipo=subsistema  missão="cálculo de preço e promoções"       possui=[servico_precos]   # exige matemática e otimização
  habilita_dados:  tipo=habilitador missão="competência de dados em times"      validade=2 trimestres

interações:
  checkout    -> plataforma_dx : serviço_autônomo
  catalogo    -> plataforma_dx : serviço_autônomo
  pos_venda   -> plataforma_dx : colaboração  prazo=1 trimestre  saída="autosserviço de provisionamento estável"
  checkout    -> motor_precos  : serviço_autônomo   # contrato versionado, sem reunião de rotina
  habilita_dados -> catalogo   : facilitação prazo=1 trimestre  saída="catálogo mede seu próprio uso sem ajuda"

sensoriamento (indicadores por time, por trimestre):
  esperas_por_outro_time       # tickets bloqueados em outro time
  deploys_coordenados_pct      # fração de deploys que dependem de outro time
  horas_coordenacao_semana
  carga_cognitiva_autoavaliada # escala simples de 1 a 5

gatilhos:
  se deploys_coordenados_pct(checkout, pos_venda) > 30% por 2 trimestres:
      avaliar mover responsabilidade ou fundir
  se colaboração passou do prazo:
      exigir decisão: renovar com justificativa, mudar para serviço, ou redesenhar fronteira
  se carga_cognitiva(time) >= 4 por 2 trimestres:
      reduzir escopo ou extrair para plataforma
  se habilitador atingiu validade:
      encerrar ou renovar com novo objetivo e novo time atendido
```

Evolução ilustrada: no início só existem `catalogo` e `checkout`, sem plataforma. Quando ambos repetem trabalho de entrega e operação, surge `plataforma_dx`, primeiro em colaboração temporária com `pos_venda` (que descobre os requisitos) e depois como serviço autônomo para todos. `motor_precos` nasce quando o cálculo de preço se mostra pesado demais para qualquer time de fluxo.

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies: Organizing Business and Technology Teams for Fast Flow* (IT Revolution, 2019), prefácio e capítulos 1 a 3 (amostra oficial da editora, aberta) — https://itrevolution.com/wp-content/uploads/2022/06/TTOP_excerpt.pdf — embasa: tipos e modos como estrutura do livro; time de 5 a 9 pessoas, longevo; atribuição de trabalho a times; API do time; uso ingênuo da lei de Conway (times por componente, reorganizações frequentes); ferramenta compartilhada versus separada conforme o modo de interação; influências de cibernética (sensoriamento). Os capítulos 4 a 8 (tipos, modos, sensoriamento, gatilhos) não constam da amostra: (não aberto: citado por conhecimento consolidado, caps. 5, 7 e 8), confirmados por teamtopologies.com e martinfowler.com abaixo.
- Matthew Skelton e Manuel Pais, *Team Topologies* — página oficial do livro (2ª edição, 2025) — https://teamtopologies.com/book — embasa: carga cognitiva como princípio central, “agrupamento de plataforma” (natureza fractal) e modelo como processo em evolução.

**Artigos/papers**

- Jeremiah Lee, “Spotify’s Failed #SquadGoals” — https://www.jeremiahlee.com/posts/failed-squad-goals/ — embasa: a organização por squads/tribos/capítulos/guildas foi aspiracional, gerou dependências e problemas de matriz; não copiar como framework. (O artigo original de Kniberg e Ivarsson, 2012, não foi aberto: o PDF não foi legível.)
- Entrevista com Matthew Skelton e Manuel Pais, InfoQ — https://www.infoq.com/articles/book-review-team-topologies — embasa: silos funcionais e handoffs como bloqueio de fluxo; times de vida longa; plataforma como fractal; habilitador temporário; subsistema complicado opcional.

**Blogs**

- Martin Fowler, “Team Topologies” — https://martinfowler.com/bliki/TeamTopologies.html — embasa: definição dos quatro tipos e três modos; colaboração temporária; ressalvas (metamodelo, plataformas grandes, motivação de padronização versus carga cognitiva).
- Martin Fowler, “Conway’s Law” — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: times por camada ou por atividade versus times por capacidade de negócio; manobra inversa de Conway; evolução conjunta de arquitetura e organização em passos pequenos.

**Sites/guias de referência**

- Team Topologies, conceitos-chave — https://teamtopologies.com/key-concepts — embasa: quatro tipos, três modos, “não inventar híbridos”, plataforma mínima viável, topologia como retrato e fronteiras flexíveis.
- DevOps Topologies — https://web.devopstopologies.com/ — embasa: catálogo de tipos e antitipos (silos dev/ops, time DevOps como silo, equipe de ferramentas, ops embutido, silo de DBA, time com data de validade).
- Guia de DevOps da AWS, OA.TI.10 — https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.ti.10-choose-interaction-modes-for-optimal-efficiency-and-cost-savings.html — embasa: custo relativo dos modos (serviço autônomo, facilitação, colaboração) e escolha por caso de uso.
- DORA, capacidade “loosely coupled teams” — https://dora.dev/capabilities/loosely-coupled-teams/ — embasa: indicadores de autonomia e de coordenação (deploys coordenados, aprovações externas, horas de coordenação) usados como sinais de sensoriamento.
