---
assunto: planejamento-e-requisitos
topico: bounded-contexts
resumo: Bounded context é a fronteira explícita dentro da qual um modelo e sua linguagem são consistentes; o tópico ensina a encontrar, dimensionar, documentar, validar e redesenhar essas fronteiras.
quando_ler: ao decompor um domínio em partes antes de definir módulos, serviços, times ou esquemas de dados; ao suspeitar que um modelo "único" está ficando ambíguo ou que uma fronteira existente está errada.
relacionados: [planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio, planejamento-e-requisitos/09-context-mapping, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/04-analise-de-trade-offs, arquitetura-e-estilos, design-de-codigo, sociotecnico, sistemas-distribuidos-e-consistencia, integracao-e-legado]
---
# Bounded contexts: delimitação de fronteiras de modelo

## Conceitos

**Definição.** Bounded context (contexto delimitado) é a parte do software, e do conhecimento de negócio que ela representa, em que termos, definições e regras valem de forma consistente. Fora da fronteira o mesmo termo pode significar outra coisa. A fronteira é declarada de modo explícito em três planos: organização de times, uso em partes específicas da aplicação e manifestações físicas (bases de código, esquemas de dados).

**Por que existe.** Um modelo só funciona se for internamente consistente, pois serve de linguagem comum entre especialistas e desenvolvedores e de base do desenho do software. Em domínios grandes, grupos diferentes usam vocabulários sutilmente diferentes; unificar tudo num modelo único não é viável nem econômico. Vários modelos são inevitáveis; o defeito está em combinar código baseado em modelos distintos sem fronteira explícita. Cada contexto recebe então seu próprio modelo unificado, e as relações entre contextos são tornadas explícitas (ver [Context mapping](./09-context-mapping.md)).

**Polissemia.** Termos como "cliente", "produto", "conta" ou "medidor" têm significados distintos conforme quem fala. Na conversa a polissemia é tolerável; no software não. A fronteira resolve a ambiguidade dando a cada significado um lar. A mesma entidade do mundo real pode aparecer em vários contextos com atributos diferentes e mesma identidade (ex.: o mesmo drone com histórico de manutenção num contexto e só "disponibilidade + ETA" noutro). Cada modelo contém só o que seu contexto precisa.

**Modelo é ferramenta, não cópia da realidade.** Um modelo existe para resolver um problema específico. Sem declarar o propósito, não há como decidir o que entra e o que fica de fora; o propósito é a própria fronteira.

**Descoberto versus projetado.** Subdomínios são descobertos no negócio (ver [Subdomínios e destilação](./07-subdominios-e-destilacao-do-dominio.md)); bounded contexts são projetados: o time decide onde ficam os muros, com base na linguagem, na forma dos times, em restrições técnicas e em quais modelos precisam permanecer consistentes entre si. Idealmente contexto e subdomínio coincidem; na prática muitas vezes não. Um subdomínio pequeno e coeso pode ter um contexto; um subdomínio pode conter vários contextos quando modelar o mesmo conceito de formas diferentes tem valor real. Reorganizações do negócio mudam subdomínios sem mudar contextos, e os dois desalinham.

**Contexto, módulo, serviço, time.**

- *Contexto* é fronteira de modelo e linguagem (conceitual e de propriedade).
- *Módulo* é fronteira de código dentro de um processo; um contexto pode ser um módulo, vários módulos ou ser implantado como monolito.
- *Serviço* (inclusive microsserviço) é fronteira de implantação. Um contexto pode ser composto por vários serviços; o inverso, um serviço misturando modelos conflitantes, é o erro. Contexto é o maior limite válido para um monolito; microsserviço é o menor limite válido de serviço. Todo microsserviço bem desenhado cabe num contexto, mas nem todo contexto precisa ser um microsserviço. Equiparar os dois é simplificação excessiva.
- *Time* é fronteira de responsabilidade: a convenção dominante é um time por contexto, responsável por manter modelo e linguagem coerentes. Um time pode ter vários contextos; dois times mexendo livremente no mesmo contexto elevam o risco de bola de lama. A lei de Conway e as topologias de time ficam em [sociotecnico](../sociotecnico/).

**Quatro formas de contexto com serviços.** (1) interno de um serviço, isolado e de um time autônomo; (2) API do serviço, que pode ter de se conformar a APIs de montante; (3) cluster de serviços co-projetados, que formam um só contexto e podem ter modelos internos diferentes do modelo exposto; (4) contexto de intercâmbio, que modela mensagens, esquemas e protocolos entre serviços e não contém serviços.

**Bola de lama.** Onde não há fronteiras, conceitos se misturam, definições ficam ambíguas ou contraditórias, dependências se cruzam e causa e efeito ficam difíceis de rastrear. Quando é impossível delimitar, a conduta é traçar fronteira em torno de toda a bagunça, rotulá-la como bola de lama, não aplicar modelagem sofisticada dentro dela e vigiar para que não se espalhe. Para acoplar nova funcionalidade a um legado sujo usa-se um "bubble context" (contexto-bolha) com tradução na borda; ver [integração e legado](../integracao-e-legado/).

**Linguagem acima de fronteira.** Fronteiras são "barreiras linguísticas": influência de fora entra por linguagem. Entender melhor a linguagem é a via principal para melhorar o entendimento das fronteiras (ver [Linguagem ubíqua](./06-linguagem-ubiqua.md)).

**Fora do escopo deste tópico:** relações entre contextos ([Context mapping](./09-context-mapping.md)); monolito modular versus microsserviços ([arquitetura-e-estilos](../arquitetura-e-estilos/)); agregados, entidades e repositórios ([design-de-codigo](../design-de-codigo/)); lei de Conway e topologias de time ([sociotecnico](../sociotecnico/)).

## Regras

1. **DEVE** definir explicitamente, para cada contexto, o propósito do modelo, o nome, a linguagem (termos-chave com significado) e a fronteira física (código, dados) e organizacional (time dono). Porque: sem fronteira declarada não há como saber onde um modelo deixa de valer.
2. **DEVE** tratar divergência de significado do mesmo termo como o sinal primário de fronteira: onde o mesmo termo muda de sentido ou de regras, há dois contextos. Porque: o modelo é a linguagem ubíqua e ela só é ubíqua dentro de um perímetro.
3. **NÃO DEVE** forçar um modelo canônico único para todo o negócio nem unificar vocabulário entre especialistas de áreas diferentes. Porque: a unificação total é inviável e deixa todos os modelos estranhos para todos os especialistas.
4. **DEVE** atribuir um time dono a cada contexto e DEVE evitar que dois times alterem o mesmo modelo sem acordo sobre quem decide a linguagem. Porque: o modelo fragmenta quando ninguém responde por ele; basta três ou quatro pessoas para isso aparecer.
5. **DEVE** manter, dentro do contexto, integração contínua de código e artefatos, testes automatizados que denunciem fragmentação e uso incessante da linguagem ubíqua. Porque: a fronteira só protege se o interior for mantido coeso.
6. **DEVE** deixar o mesmo conceito ter modelos diferentes em contextos diferentes, com mesma identidade e atributos específicos de cada contexto, e traduzir nas fronteiras. Porque: cada modelo carrega só o necessário, reduz duplicação e define um dono para cada dado.
7. **DEVE** usar como critério de implantação: nenhum serviço mistura modelos de contextos diferentes; um contexto pode ter vários serviços. Porque: serviço que mistura modelos conflitantes volta a ser um modelo ambíguo, agora distribuído.
8. **DEVERIA** projetar fronteiras em torno de capacidades e políticas de negócio, não de camadas técnicas (acesso a dados, mensageria). Porque: camadas horizontais geram acoplamento por mudança, pois toda funcionalidade atravessa todas.
9. **DEVERIA** aplicar mais cautela a subdomínios centrais: respeitar o limite do subdomínio e decompor além dele só depois de ter conhecimento do domínio; subdomínios de suporte podem ser subdivididos cedo; genéricos devem ser comprados ou adotados, protegidos por camada anticorrupção. Porque: o custo de errar é maior onde a lógica é complexa e muda com frequência.
10. **DEVERIA** casar o estilo de comunicação entre partes com o requisito de consistência: controle de concorrência exige mesma unidade de implantação; leitura do último escrito exige chamada síncrona; consistência eventual admite comunicação assíncrona. Porque: fronteira que exige consistência forte entre os lados está no lugar errado (ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)).
11. **DEVERIA** partir de fronteiras mais grossas na dúvida. Porque: dividir um contexto ou serviço depois é mais fácil do que reorganizar funcionalidade espalhada em vários.
12. **DEVERIA** registrar suposições, perguntas em aberto e métricas de verificação junto de cada contexto (ver Canvas abaixo) e revisá-las. Porque: o desenho das fronteiras repousa em conhecimento incompleto e precisa ser testado contra a realidade.
13. **DEVERIA** tornar eventos públicos explícitos, com nomes específicos, e separá-los dos eventos internos do contexto. Porque: o conjunto de mensagens públicas é a interface do contexto e deve ser mínimo e deliberado.
14. **EVITAR** fronteiras que espelham o organograma por inércia. Porque: contextos "com a forma da empresa e não do problema" geram alto custo de integração; use o organograma conscientemente (alinhar times às fronteiras), não passivamente.
15. **EVITAR** discutir fronteiras só em termos de tamanho. Porque: tamanho não decide; o que decide é coerência de linguagem, autonomia e acoplamento.
16. **EVITAR** modelagem sofisticada em áreas sem fronteira clara; nomeie a bola de lama e contenha. Porque: sofisticação sem fronteira se dissolve.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O mesmo termo tem definições ou regras diferentes conforme a área de negócio | Separe em contextos e dê a cada um sua definição; traduza na borda | Mantenha um contexto |
| Dois grupos de especialistas discordam do significado de uma entidade e o prefixo só existe no código ("lead de marketing", "lead de vendas") | Dois contextos com nomes de negócio próprios; remova o prefixo do código | Mantenha um só e padronize o vocabulário |
| Uma parte muda por razões e ritmo diferentes do restante e pode ser desacoplada | Candidata a contexto próprio | Fique no mesmo contexto: mudam juntas |
| Uma parte precisa de requisitos de qualidade distintos (carga, disponibilidade, retenção, segurança) | Candidata a serviço ou unidade de implantação própria, dentro do mesmo contexto se o modelo for o mesmo | Mantenha junto |
| Duas partes exigem controle de concorrência ou invariante forte entre si | Mesma unidade de implantação e mesmo contexto | Admita consistência eventual e fronteira assíncrona |
| A divisão gera chamadas "tagarelas" ou joins frequentes entre os lados | Junte (fronteira errada) | Mantenha a divisão |
| Subdomínio genérico | Adote solução pronta; isole com camada anticorrupção | Construa só se virar diferencial |
| Subdomínio central ainda mal compreendido | Contexto grosso, uma fronteira só; subdivida quando o conhecimento amadurecer | Subdivida cedo se for de suporte e simples |
| Sistema legado sem fronteiras | Cercar como bola de lama; criar contexto novo ao lado com tradução (bubble) | Refatore por fatias se há testes e entendimento |
| Um time precisa dominar vários contextos sem relação, ou um contexto precisa de coordenação de muitos times | Revise fronteiras ou estrutura de times | Mantenha |
| Não há informação suficiente sobre uma seção do contexto | Registre como pergunta em aberto e investigue com outra técnica (ver [Event storming](./10-event-storming.md)) | Prossiga com a suposição registrada |
| Decidir entre fronteira por capacidade ou por processo | Por capacidade (estável); processos atravessam contextos e são orquestrados | Por processo só se o processo tem dono e linguagem próprios |

> Nota (posição minoritária): parte da literatura de microsserviços trata "um contexto = um serviço" como regra de partida. A posição dominante em DDD é que contexto é o limite superior válido para um serviço, não uma equivalência. Outra divergência: alguns autores dão peso decisivo ao tamanho pequeno ("quanto menor, melhor"); a posição dominante é que tamanho não é o critério e que a granularidade se ajusta iterativamente com o conhecimento do domínio. Há ainda quem ponha a ênfase quase inteira em linguagem e minimize a fronteira formal (Tune): o tópico adota fronteira explícita, mas com linguagem como evidência primária.

## Heurísticas para encontrar fronteiras

Nenhuma é mecânica; use várias e confronte os resultados. O resultado é hipótese a validar.

| Heurística | Como aplicar | Evidência de fronteira |
|---|---|---|
| Divergência de linguagem | Liste termos e peça definição a cada área | Definições diferentes para o mesmo termo, ou termos diferentes para o mesmo conceito |
| Capacidade de negócio | Agrupe funções por o que o negócio faz, não por tela ou tabela | Funções fortemente relacionadas e coesas; poucas dependências para fora |
| Fluxo de processo / mensagens | Mapeie eventos de domínio, comandos e quem os emite ou consome ([Event storming](./10-event-storming.md)) | Pontos em que o vocabulário dos eventos muda; grupos de eventos coesos |
| Políticas e regras | Agrupe por política de negócio (quem decide o quê) | Conjunto de regras que mudam juntas pela mesma decisão |
| Ritmo e motivo de mudança | Pergunte se partes mudam pelas mesmas razões e na mesma cadência | Cadências diferentes que podem ser desacopladas |
| Autonomia de decisão | Quem decide sobre este conceito? | Donos diferentes, ciclos de aprovação diferentes |
| Requisitos de qualidade distintos | Compare carga, latência, consistência, retenção, sensibilidade de dados | Perfis que não cabem na mesma solução (ver [Atributos de qualidade](./02-atributos-de-qualidade/INDICE.md)) |
| Classificação do subdomínio | Central, suporte, genérico | Genéricos e suporte podem sair; centrais merecem contexto dedicado |
| Consistência exigida | Onde a invariante precisa ser forte | Fronteira de consistência forte envolve o que precisa ser atômico |
| Forma e história dos times | Quem trabalha com quem; relações históricas | Fronteiras por razões históricas ou humanas existem e podem ser legítimas |
| Análise do código existente | Agrupe o código em pacotes candidatos a contextos, mova, e olhe o que sobra e as dependências entre pacotes | O código que não cabe em nenhum pacote revela contextos esquecidos; dependências que contradizem a interação real entre as áreas do negócio indicam fronteira errada |

Candidato a fronteira que só tem apoio de uma heurística é fraco; apoiado por linguagem, capacidade e autonomia é forte. Um receituário útil de descoberta: visão ampla de eventos, candidatos a contexto, fluxo de mensagens entre eles, canvas por contexto, exploração refinada; ver [Event storming](./10-event-storming.md) e [Modelagem colaborativa](./11-domain-storytelling-e-modelagem-colaborativa.md).

## Dimensionamento

Não existe número alvo. O critério é funcional.

- **Limite superior:** o contexto cresce enquanto a linguagem permanece coerente para quem a fala e o time dono consegue mantê-la. Quando o modelo vira filtro permanente ("em qual sentido?"), está grande demais. Um modelo único para tudo é difícil de navegar e manter consistente.
- **Limite inferior:** contextos cada vez menores perdem integração e coerência e multiplicam a tradução. Se os dois lados precisam mudar juntos, trocar muitas mensagens ou unir dados para operações típicas, estão separados demais.
- **Bom tamanho:** poucas relações fortes com outros modelos; operações típicas não exigem juntar informação de vários modelos; autonomia suficiente para trabalhar sem trocar de contexto o tempo todo; cabe a um time pequeno trabalhando de forma independente.
- **Serviços dentro do contexto:** microsserviço é "micro" relativo aos casos de uso do sistema; não distribua objetos além do necessário, porque distribuição adiciona complexidade que precisa se pagar.
- A granularidade se ajusta iterativamente conforme o conhecimento do domínio aumenta; encontrar o tamanho certo não é um passo único.

> Nota (posição minoritária): há fontes que preferem várias linguagens pequenas a uma grande; outras preferem fronteiras grossas no início. Ambas concordam em ajustar com evidência; a primeira favorece corte cedo quando há conflito de linguagem, a segunda favorece corte tardio quando o conhecimento ainda é fraco. Aplique corte cedo para conflito comprovado de linguagem e corte tardio para subdivisões motivadas só por tamanho ou por suposição.

## Bounded context canvas

Instrumento de oficina para projetar e documentar **um** contexto. Torna as escolhas visíveis para serem desafiadas; mover um elemento para outro contexto é um bom teste de como o desenho muda. Fixe primeiro o nome e o propósito (1 a 2 frases); depois preencha em qualquer ordem, de fora para dentro (comunicação de entrada primeiro) ou de dentro para fora (regras e linguagem primeiro).

| Campo | O que registrar | Dica |
|---|---|---|
| Nome | Nome acordado pelo time | Nomear enquadra o desenho |
| Propósito | Por que existe e o que faz, em linguagem de negócio, sem detalhe técnico; atores beneficiados | Se não cabe em poucas frases, tem mais de um propósito |
| Classificação estratégica | Tipo de domínio (central, suporte, genérico); papel no modelo de negócio (gerador de receita, criador de engajamento, garantidor de conformidade); evolução (gênese, sob medida, produto, commodity) | Ligue à [destilação](./07-subdominios-e-destilacao-do-dominio.md) |
| Papéis de domínio | Comportamento do contexto (ex.: analisa dados, executa fluxo, enforça regra) | Evita acoplar responsabilidades sem relação |
| Comunicação de entrada | Mensagens (comando, consulta, evento), colaboradores, tipo de relação | Mensagens independem de implementação |
| Comunicação de saída | Idem, iniciada pelo contexto | Revise coerência de nomes e se o tipo da mensagem está certo; interface grande demais ou expondo internos é sinal de fronteira ruim |
| Linguagem ubíqua | Termos-chave e significados | Fonte para o glossário do contexto |
| Decisões de negócio | Regras e políticas principais | Úteis para testar candidatos a fronteira |
| Suposições | O que se assumiu por falta de conhecimento | Torna visível o que pode invalidar a fronteira |
| Métricas de verificação | Medidas de que a fronteira serve (pipelines, rastreador de tarefas, sistema em produção) | Alimenta o ciclo construir-medir-aprender |
| Perguntas em aberto | O que ninguém na sala soube responder | Muitas perguntas indicam alta incerteza |

Formato alternativo: organizar a comunicação por sequência (mensagem de entrada, decisões tomadas, mensagens de saída). A versão do canvas evolui; use a corrente.

## Sinais de fronteira errada e como redesenhar

**Sinais** (também listados em Antipadrões): modelo que absorve conceitos novos sem parar; ninguém é dono; uma mudança de negócio simples exige alterar vários contextos ou serviços; implantações precisam ser coordenadas; chamadas síncronas "tagarelas" entre contextos; joins ou cópias de dados frequentes entre contextos; prefixos de termo só no código; dois times alterando o mesmo modelo; fronteira que repete o organograma e causa custo de integração.

**Quando redesenhar.** Fronteiras não são fixas. Redesenhe quando: o conhecimento do domínio mudou; a linguagem mudou ou divergiu; o negócio se reorganizou; uma métrica de verificação mostra custo de mudança ou integração acima do esperado; requisitos de qualidade novos separam ou unem partes; um subdomínio mudou de classificação (genérico que virou diferencial). Um subdomínio central não é estável para sempre.

**Como redesenhar.**

1. Reúna evidência (métricas, mudanças que atravessaram contextos, termos em conflito) antes de mexer.
2. Reabra a linguagem: confirme com especialistas onde os significados divergem.
3. Proponha a nova fronteira no canvas dos contextos afetados e simule mover elementos; compare comunicação, regras e suposições.
4. Faça a mudança incremental dentro do código: separe primeiro por módulos e pacotes, depois por dados, depois por implantação, se necessário. Dividir um contexto é mais barato que juntar partes espalhadas.
5. Mantenha tradução na borda durante a transição (camada anticorrupção, contexto-bolha).
6. Alinhe propriedade: o time dono acompanha a fronteira.
7. Atualize mapa de contextos, glossários e métricas; registre a decisão ([decisões e documentação](../decisoes-e-documentacao/)).

Contextos maduros construídos sobre conceitos centrais ultrapassados são caros de mudar; mudar suas suposições básicas costuma quebrá-los. Prefira isolar e substituir por fatias a reescrever o núcleo de uma vez.

## Checklist

**Ao planejar**

- [ ] O propósito do modelo de cada contexto está escrito em linguagem de negócio.
- [ ] Termos polissêmicos foram listados e atribuídos a contextos.
- [ ] Cada candidato a contexto tem apoio de pelo menos três heurísticas independentes (linguagem, capacidade, autonomia, ritmo de mudança, qualidade, consistência).
- [ ] Cada contexto tem time dono nomeado; nenhum time possui contextos sem relação entre si.
- [ ] Classificação (central, suporte, genérico) feita; genéricos têm plano de adoção e proteção.
- [ ] Requisitos de consistência entre partes foram identificados e a fronteira respeita invariantes fortes.
- [ ] Requisitos de qualidade distintos foram mapeados e decidiu-se se justificam serviço próprio.
- [ ] Suposições, perguntas em aberto e métricas de verificação registradas por contexto.
- [ ] Na dúvida, escolhida a fronteira mais grossa, com plano de subdivisão.
- [ ] Contextos legados sujos foram cercados e rotulados.

**Ao revisar**

- [ ] Nenhum serviço ou módulo mistura modelos de contextos distintos.
- [ ] O mesmo termo não tem dois significados dentro do contexto; prefixos de contexto não existem só no código.
- [ ] Operações típicas não exigem juntar dados de vários contextos.
- [ ] Não há chamadas tagarelas nem implantações obrigatoriamente conjuntas entre contextos.
- [ ] A interface pública (mensagens) é mínima, com nomes específicos, separada de eventos internos.
- [ ] As dependências entre pacotes refletem a interação real entre as áreas do negócio.
- [ ] Os mesmos dois times não alteram o mesmo modelo sem dono de linguagem.
- [ ] As métricas de verificação foram medidas e as suposições revisadas.
- [ ] A fronteira ainda corresponde à linguagem falada pelos especialistas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um modelo canônico único para toda a empresa, com campos opcionais e flags por área | Dividir por linguagem; um modelo por contexto; traduzir na borda |
| Entidade "Cliente" gigante usada por vendas, cobrança e suporte | Modelo próprio por contexto com mesma identidade e atributos específicos |
| Um microsserviço por entidade ou por tabela | Reagrupar por contexto e capacidade; serviço pertence a um contexto, não a uma entidade |
| Um serviço por contexto aplicado mecanicamente, resultando em monolito distribuído | Medir acoplamento de mudança; juntar o que muda e implanta junto |
| Contexto igual a subdomínio por padrão, sem verificar | Verificar linguagem e propriedade; aceitar vários contextos por subdomínio ou o inverso |
| Fronteira decidida só pelo organograma | Partir de linguagem e capacidade; alinhar times depois |
| Fronteira por camada técnica (contexto de dados, contexto de mensageria) | Refazer por capacidade de negócio |
| Dois times no mesmo contexto sem dono de linguagem | Definir dono ou dividir o contexto e definir a relação |
| Prefixos nos nomes de classes e campos (`MarketingLead`, `SalesLead`) sem correspondência na fala dos especialistas | Ou existem dois contextos com nomes de negócio, ou o prefixo some |
| Fronteira cortada onde há invariante forte, com transações distribuídas ou compensações complexas | Juntar o que precisa de consistência forte |
| Dependência pesada de um contexto genérico externo vazando o esquema dele para dentro | Camada anticorrupção; modelo local |
| Divisão prematura de um subdomínio central ainda mal compreendido | Voltar a uma fronteira grossa; subdividir quando o conhecimento amadurecer |
| Contexto sem nome, propósito ou dono ("módulo comum", "core", "utils") | Nomear, descrever o propósito, atribuir dono ou desfazer |
| Bola de lama tratada como se tivesse modelo | Cercar, rotular, impedir expansão, extrair por fatias |
| Canvas preenchido uma vez e esquecido | Revisitar métricas e suposições a cada ciclo; atualizar após mudança de fronteira |

## Exemplo agnóstico

**1. Cenário.** Um negócio de entregas usa o termo "pedido" em vendas, logística e financeiro. Em vendas é uma intenção de compra negociável; em logística é uma carga a ser roteada; no financeiro é um título a receber.

```text
termo "pedido"
  vendas:      {id, itens, preço negociado, desconto, status: rascunho|confirmado}
  logistica:   {id, volumes, peso, janela de entrega, endereço, status: alocado|em rota|entregue}
  financeiro:  {id, valor devido, vencimento, status: aberto|pago|inadimplente}

mesma identidade: id comum, propagada por mensagens
cada contexto guarda só seus atributos
```

**2. Canvas resumido do contexto "Logística de entrega".**

```text
Nome:                Logística de entrega
Propósito:           Planejar e acompanhar a entrega física de cargas confirmadas.
Classificação:       domínio central | gerador de receita indireto | sob medida
Papéis:              execução de fluxo; análise de rotas
Entrada:             evento PedidoConfirmado (de vendas)
                     comando CancelarEntrega (de atendimento)
Saída:               evento EntregaConcluída
                     evento EntregaFalhou
Linguagem:           carga, volume, janela, rota, parada, tentativa
Decisões:            cargas acima do limite exigem veículo de porte maior;
                     3 tentativas falhas devolvem a carga
Suposições:          endereço é validado em vendas
Verificação:         % de mudanças que tocam só este contexto;
                     nº de chamadas síncronas de saída por entrega;
                     tempo de ciclo para mudar regra de janela
Perguntas abertas:   quem decide reentrega parcial?
Time dono:           Time de Logística
```

**3. Teste de fronteira (pseudocódigo).**

```text
para cada mudança de negócio M nos últimos N ciclos:
    contextos_tocados = contextos cujo código ou dados M alterou
    registrar |contextos_tocados|

para cada par de contextos (A, B):
    mudanças_juntas = mudanças que tocaram A e B
    chamadas_sincronas = chamadas de A para B por operação típica
    se mudanças_juntas é alta ou chamadas_sincronas > 1 por operação:
        candidato a reunir A e B ou a rever a fronteira
    se o mesmo termo em A e B tem definições distintas e nenhum tradutor:
        candidato a camada de tradução

para cada contexto C:
    se há mais de um time com permissão de escrita sem dono de linguagem:
        corrigir propriedade
    se há termo com prefixo só no código:
        rever linguagem
```

Os limiares são decisões de cada organização; registrá-los na seção de métricas de verificação do canvas.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, parte IV (Maintaining Model Integrity) e parte I (Bounded Context), via a versão de referência do autor — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definição de bounded context, fronteiras em termos de time, aplicação e manifestação física, integração contínua, risco de fragmentação com três ou quatro pessoas, perda de coerência com contextos cada vez menores, bola de lama e contenção.
- Vlad Khononov, *Learning Domain-Driven Design*, caps. 3 e 4 — https://www.web-developpeur.com/en/library/learning-domain-driven-design/ (resumo por capítulo; texto do livro não aberto) — embasa: contexto como fronteira de língua, "subdomínios são descobertos, contextos são projetados", um time por contexto, não há regra de tamanho, contexto versus subdomínio, anticorruption e open host. (Livro não aberto no texto integral; regra confirmada por Evans, Fowler e Microsoft.)
- Sam Newman, *Building Microservices*, cap. sobre divisão do monólito (amostra oficial da editora) — https://www.thoughtworks.com/content/dam/thoughtworks/documents/books/bk_building-microservices-chapter-5_en.pdf — embasa: bounded context como costura de serviço, agrupar código em pacotes por contexto, código que sobra revela contextos esquecidos, análise de dependências entre pacotes.

**Artigos/papers**

- Eric Evans (palestra reportada), "bounded context", InfoQ — https://www.infoq.com/news/2019/06/bounded-context-eric-evans — embasa: definição como parte do software onde termos e regras valem de forma consistente, contexto versus subdomínio, quatro formas de contexto com microsserviços, riscos de contexto compartilhado e de legado.
- Nick Tune (palestra reportada), "Bounded contexts" em DDD Europe, InfoQ — https://www.infoq.com/news/2020/02/bounded-contexts-ddd-europe/ — embasa: fronteiras evoluem, linguagem acima de fronteira, domínios central e genérico mudam.
- Microsoft, "Use domain analysis to model microservices" — https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis — embasa: mesma entidade com modelos diferentes por contexto, passos de análise, alinhamento de times e fronteiras, revisão quando um time possui contextos sem relação.
- Microsoft, "Identify microservice boundaries" — https://learn.microsoft.com/en-us/azure/architecture/microservices/model/microservice-boundaries — embasa: serviço não ultrapassa um contexto, critérios de validação (sem chamadas tagarelas, implantação independente, consistência), começar grosso na dúvida.
- Microsoft, "Identifying domain-model boundaries for each microservice" — https://learn.microsoft.com/dotnet/architecture/microservices/architect-microservice-container-applications/identify-microservice-domain-model-boundaries — embasa: não unificar termos, mesma identidade com atributos diferentes, critério de tamanho por autonomia e poucas relações, tamanho como processo iterativo.

**Blogs**

- Martin Fowler, "Bounded Context" — https://martinfowler.com/bliki/BoundedContext.html — embasa: necessidade de modelo unificado dentro do contexto, inviabilidade da unificação total, polissemia, linguagem como fator dominante, fronteiras por razões históricas ou humanas, "bubble context".
- Vladik Khononov, "Bounded Contexts, Microservices, and Everything In Between" (slides) — https://speakerdeck.com/vladikk/bounded-contexts-microservices-and-everything-in-between — embasa: contexto como fronteira de consistência do modelo, "maior monolito válido", heurísticas sobre subdomínios, consistência, razões de mudança e interface mínima.
- Autor não identificado na página, "Managing Domain Complexity with Bounded Contexts" — https://ralch.com/blog/managing-domain-complexity-with-bounded-contexts/ — embasa: sinais de fronteira errada, contexto não exige serviço separado, um subdomínio com vários contextos.

**Sites/guias de referência**

- DDD Crew, "Bounded Context Canvas" — https://github.com/ddd-crew/bounded-context-canvas — embasa: campos do canvas, classificação estratégica, dicas de oficina, teste de mover elemento, métricas de verificação e perguntas em aberto.
