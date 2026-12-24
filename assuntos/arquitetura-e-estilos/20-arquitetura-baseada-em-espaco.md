---
assunto: arquitetura-e-estilos
topico: arquitetura-baseada-em-espaco
resumo: Estilo que tira o banco central do caminho síncrono da transação, mantendo dados replicados em memória nas unidades de processamento e persistindo de forma assíncrona, para suportar picos extremos e imprevisíveis de concorrência.
quando_ler: ao avaliar um sistema cujo gargalo em picos de concorrência é o banco de dados e cache ou escala horizontal de serviços sem estado não bastam; ao revisar uma proposta que usa grade de dados em memória como fonte de verdade operacional.
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, escalabilidade-e-performance, sistemas-distribuidos-e-consistencia, concorrencia-e-estado, mensageria-e-processamento-assincrono]
---
# Arquitetura baseada em espaço

## Conceitos

**Problema que o estilo resolve.** Em uma arquitetura em camadas típica (ver [Arquitetura em camadas](./02-arquitetura-em-camadas.md)), a carga cresce em forma de funil: a camada web escala com facilidade, a camada de aplicação com mais esforço, e o banco de dados é o ponto mais difícil de escalar. Quando o pico de usuários simultâneos é muito alto e imprevisível (ordem de dezenas de milhares ou mais, subindo de centenas em segundos), o banco central vira gargalo síncrono: cada transação disputa conexões, bloqueios e I/O, e adicionar servidores de aplicação só aumenta a fila no banco. Serviços sem estado atrás de um banco não resolvem isso, porque o estado continua em um único ponto de contenção. O estilo baseado em espaço resolve removendo o banco do caminho síncrono: o estado operacional vive em memória, dentro das próprias unidades que processam as requisições, e é replicado entre elas.

**Definição.** Estilo distribuído em que a aplicação é dividida em **unidades de processamento** autossuficientes, cada uma com a lógica de negócio e uma fatia (ou cópia) dos dados em memória, coordenadas por uma camada de **middleware virtualizado** que roteia requisições, sincroniza dados e cria ou destrói unidades conforme a carga. O banco de dados continua existindo, mas só recebe atualizações de forma **assíncrona** e só é lido em situações excepcionais (partida a frio, recarga após falha total). O nome vem da noção de **espaço**: uma memória compartilhada lógica na qual as unidades leem e escrevem dados, sem depender de um repositório central síncrono.

**Origem: espaço de tuplas.** O estilo deriva do conceito de espaço de tuplas (modelo de comunicação generativa e memória associativa, metáfora do quadro-negro): produtores depositam tuplas em um espaço compartilhado; consumidores recuperam as tuplas que casam com um padrão. As primitivas clássicas são: escrever uma tupla (o chamador continua de imediato), retirar uma tupla que case com o padrão (bloqueia até existir uma; remove-a do espaço), ler uma tupla sem removê-la, e criar um processo cujo resultado vira tupla. O casamento é por conteúdo (valores concretos e variáveis livres no padrão), não por endereço. Duas propriedades importam: **desacoplamento no espaço** (qualquer processo em qualquer nó pode consumir a tupla) e **desacoplamento no tempo** (a tupla permanece até ser retirada, então emissor e receptor não precisam coexistir). O estilo arquitetural herda a ideia de "dados compartilhados em um espaço lógico, acessados por unidades intercambiáveis", mas na prática o espaço é implementado como grade de dados em memória replicada ou particionada, não como a API de tuplas original.

**Componentes.**

| Componente | Papel |
|---|---|
| **Unidade de processamento** | Unidade de escala e de failover. Contém lógica de negócio (web e/ou backend, às vezes fatiada por área de negócio) e um *cache* em memória da grade de dados, mais o motor de replicação. **Nunca acessa o banco diretamente** no caminho da transação. |
| **Middleware virtualizado** | Conjunto de componentes de infraestrutura que mantém o espaço coerente e as unidades vivas. Compõe-se de quatro partes abaixo. |
| **Grade de mensagens** | Recebe a requisição, mantém a sessão e a roteia para uma unidade disponível (alternância simples, próxima livre ou balanceador). |
| **Grade de dados** | Peça central. Sincroniza o estado em memória entre unidades que compartilham o mesmo conjunto de dados nomeado. Por padrão, replicada em cada unidade: uma unidade nova carrega seu estado a partir de uma unidade irmã, não do banco. |
| **Grade de processamento** | Opcional. Coordena requisições que atravessam vários tipos de unidade (ex.: pedido e pagamento), em padrão mestre/trabalhador. |
| **Gerente de implantação** | Observa tempos de resposta e carga; inicia unidades novas quando a carga sobe e as encerra quando cai. É o que torna o estilo elástico. |
| **Bomba de dados** | Canal de mensagens assíncrono, de entrega garantida e ordem FIFO, que leva atualizações da unidade de processamento até o lado do banco. Tipicamente uma por domínio ou subdomínio. |
| **Escritor de dados** | Consome mensagens da bomba e aplica as mudanças no banco. Junto com o leitor, forma uma camada de abstração de dados que isola as unidades do esquema físico. |
| **Leitor de dados** | Carrega dados do banco para as unidades por uma bomba reversa. Só é usado em casos restritos: todas as unidades de um conjunto caíram, todas foram reimplantadas, ou é preciso um dado arquivado que não está na memória. |

**Fluxo de uma escrita.** (1) a grade de mensagens entrega a requisição a uma unidade; (2) a unidade altera o estado em memória; (3) o motor da grade replica a alteração para as unidades irmãs (síncrona ou assincronamente, conforme a configuração, ver Regras); (4) a unidade publica na bomba de dados uma mensagem de mudança (inclusão, alteração, exclusão; alterações podem levar só os campos mudados, e então o escritor precisa aplicar todas, na ordem e sem lacuna, ou o registro completo, e então basta aplicar a versão maior); (5) o escritor de dados aplica no banco; (6) a resposta ao usuário sai sem esperar 5: depois do passo 3, com menor latência, ou depois do 4, para que o confirmado já esteja na bomba. O banco fica **eventualmente consistente** com a memória.

**Duas topologias de dados em memória.**

- **Replicada:** cada unidade tem cópia completa do conjunto de dados nomeado. Leitura local, muito rápida, sem servidor central que possa falhar. Cada escrita precisa chegar a todas as cópias, então o custo cresce com o número de unidades e com a taxa de escrita. Adequada a conjuntos pequenos (ordem de dezenas de megabytes), relativamente estáticos, com baixa taxa de atualização e alta tolerância a falhas.
- **Distribuída (particionada) com cópias de reserva:** cada chave pertence a uma partição; uma unidade (ou nó de dados) detém a partição primária e zero ou mais cópias de reserva a detêm como backup. Capacidade cresce com o número de nós; escrita é barata (só primário e backups atualizam); leitura pode custar um salto de rede. Quando o primário cai, uma cópia de reserva é promovida e as partições são rebalanceadas para restaurar o número de cópias. Se primário e todos os backups de uma partição caem juntos, os dados daquela partição se perdem da memória. Adequada a conjuntos grandes (centenas de megabytes ou mais), dados muito dinâmicos e alta taxa de escrita.

As duas podem coexistir: dados de referência pequenos replicados, contadores de alta escrita particionados. Há também uma variante em que a grade de dados é um serviço central consultado por todas as unidades; ganha consistência forte, mas perde a leitura local e vira ponto único de falha, aproximando-se de um cache distribuído comum.

**Colisões de dados.** Em topologia replicada, duas unidades podem alterar o mesmo registro quase ao mesmo tempo; a replicação cruzada faz uma alteração sobrescrever a outra e as memórias divergem. Exemplo: estoque 500; a unidade A baixa 10, a B baixa 5; cada uma vê o próprio resultado (490, 495) e replica; o correto seria 485. A taxa esperada de colisões pode ser estimada pela relação heurística:

```
taxa_colisao = N * (TA^2 / S) * LR
  N  = número de instâncias que compartilham o mesmo conjunto nomeado
  TA = taxa de atualização (atualizações por segundo, usar o pico)
  S  = tamanho do conjunto em linhas
  LR = latência de replicação (em segundos)
```

Exemplo-base: N=5, TA=20/s, S=50.000 linhas, LR=0,1 s dá 0,004 colisões/s, ou cerca de 14,4 por hora em 72.000 atualizações (≈0,02%). Sensibilidade: LR de 1 ms cai para 0,144/h (fator 100); 2 instâncias em vez de 5 dá 5,76/h; conjunto de 10.000 linhas sobe para 72/h (≈0,1%). Leituras: a taxa **sobe** com mais instâncias, com mais atualizações (quadraticamente), com menor tamanho do conjunto e com maior latência. Sem medição, assumir latência de 100 ms para planejamento. Calcular três cenários (mínimo, normal, pico) e decidir pelo pico. É uma estimativa de ordem de grandeza, não um modelo exato: as fontes usam unidades inconsistentes para TA e o resultado depende de distribuição real das chaves.

**Falhas, aquecimento a frio e recarga.** A **janela de perda** são as alterações aceitas na memória e ainda não publicadas na bomba: se todas as unidades que detêm esses dados caem nesse intervalo, elas somem. O que já está em uma bomba durável sobrevive e será aplicado; se a bomba não é durável, o que ela ainda não entregou também entra na janela. Atraso da bomba, por si só, é defasagem do banco, não perda. Falha de uma unidade isolada não perde dados (as irmãs têm o estado); falha de todo o conjunto força recarga a partir do banco pelo leitor de dados, caminho que o estilo foi desenhado para evitar e que é lento: um bloqueio elege uma instância temporária como dona do cache, ela espera a bomba daquele conjunto esvaziar, carrega os dados com suas versões, e as demais aguardam a liberação. Carregar antes de a bomba esvaziar traz estado antigo e faz a memória divergir do banco quando as mensagens pendentes são aplicadas. Partida a frio (primeira implantação ou reimplantação total) usa o mesmo caminho. Unidades novas em um sistema saudável **não** vão ao banco: copiam o estado de uma irmã.

**Relação com o modelo de atores.** Ator é uma entidade com estado privado que só interage por mensagens e, ao receber uma, pode enviar mensagens, criar atores e definir o comportamento para a próxima. Não há estado global compartilhado nem bloqueios entre atores. É uma alternativa de estado em memória distribuído que resolve o mesmo problema (tirar o estado do banco central e do caminho síncrono) por um caminho diferente: em vez de dados replicados em um espaço comum com colisões possíveis, **cada entidade tem um dono único que serializa o acesso a ela**. Colisões de dados desaparecem por construção, ao custo de rotear toda mensagem ao dono da entidade e de tratar a persistência por entidade (frequentemente com registro de eventos, ver [Event sourcing](./16-event-sourcing/INDICE.md)). O estilo baseado em espaço é "dados em primeiro plano, unidades intercambiáveis"; o de atores é "entidade em primeiro plano, dono único". O princípio de sistemas reativos (comunicação por mensagens, elasticidade, resiliência, sem pontos centrais de contenção) é comum às duas abordagens.

**Por que o estilo é raro.** Custo alto (memória replicada multiplica o consumo pelo número de unidades, mais infraestrutura de grade, mensageria e implantação), complexidade de teste (cenários de pico, colisões, perda de nó e recarga são difíceis de reproduzir), complexidade de operação e de modelagem de dados (camada de abstração, consistência eventual, resolução de colisões), e aplicabilidade restrita a domínios com pico extremo. A maioria dos sistemas atende bem com serviços sem estado, cache e escala do banco (ver [escalabilidade-e-performance](../escalabilidade-e-performance/)).

**Fora do escopo deste tópico** (consultar os respectivos assuntos): cache em camadas, invalidação e *stampede*, escala horizontal e balanceamento ([escalabilidade-e-performance](../escalabilidade-e-performance/)); replicação, quóruns e resolução de conflitos ([sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)); concorrência em memória e bloqueios distribuídos ([concorrencia-e-estado](../concorrencia-e-estado/)); brokers e filas ([mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)).

## Regras

1. **DEVE** justificar o estilo por medição ou projeção de pico de concorrência que o banco (mesmo escalado e com cache) não suporta. Porque: é um dos estilos mais caros e complexos; adotá-lo sem o problema é prejuízo certo.
2. **DEVE** tirar o banco do caminho síncrono da transação: a unidade de processamento responde com base em memória e nunca consulta o banco no fluxo normal. Porque: manter a leitura ou a escrita síncrona no banco reintroduz o gargalo que o estilo existe para remover.
3. **DEVE** persistir por bomba de dados assíncrona, com entrega garantida e ordem FIFO por entidade, e escritores idempotentes. Porque: reentregas após falha são esperadas, e a ordem preserva o estado final correto.
4. **DEVE** declarar e aceitar explicitamente a janela de perda (alterações na memória ainda não publicadas na bomba, mais o conteúdo da bomba se ela não for durável) e a consistência eventual entre memória e banco. Porque: se o negócio não tolera perder nenhuma transação aceita, este estilo (ou esta configuração de persistência) não serve.
5. **DEVE** estimar colisões de dados antes de escolher topologia replicada, usando taxa de pico e latência medida (ou 100 ms por padrão). Porque: colisão silenciosa corrompe estado sem erro visível.
6. **DEVE** escolher topologia por conjunto de dados, não pelo sistema inteiro: replicada para dados pequenos, estáveis e de leitura intensiva; particionada com cópias de reserva para dados grandes ou de alta escrita. Porque: cada topologia otimiza um eixo diferente (leitura local e tolerância a falhas contra consistência e capacidade).
7. **DEVE** garantir que uma unidade nova obtenha estado de uma unidade irmã, e que a recarga completa pelo leitor de dados seja um caminho raro, protegido por bloqueio de dono único, iniciado só com a bomba do conjunto vazia, e testado. Porque: recarga simultânea por várias unidades sobrecarrega o banco, e recarga com mensagens pendentes ressuscita estado antigo.
8. **DEVE** isolar as unidades do esquema físico por uma camada de leitores e escritores de dados. Porque: mudanças de esquema do banco não devem exigir reimplantar as unidades.
9. **DEVE** automatizar a criação e a destruição de unidades pelo gerente de implantação com base em métricas, e antecipar picos conhecidos com escala programada. Porque: o pico começa mais rápido do que a reação reativa.
10. **DEVERIA** manter conjuntos replicados abaixo de algumas dezenas a poucas centenas de megabytes e limitar o número de réplicas por conjunto. Porque: tamanho e número de réplicas multiplicam custo de sincronização, de memória e de partida de unidades novas.
11. **DEVERIA** particionar os dados por chave de afinidade de negócio (ex.: por leilão, por show) e rotear a requisição à unidade dona. Porque: reduz colisões (um único escritor por chave) e mantém dados locais.
12. **DEVERIA** definir, por conjunto de dados, quantas cópias de reserva e qual política de perda de partição se aplicam. Porque: a perda simultânea de primário e backups é um modo de falha previsível.
13. **DEVERIA** testar de forma automatizada: pico, falha de unidade, falha de todo o conjunto, atraso da bomba, colisão induzida e recarga a frio. Porque: são os cenários que justificam o estilo e os mais difíceis de reproduzir ad hoc.
14. **DEVERIA** manter dados analíticos, relatórios e consultas históricas no banco e fora da grade. Porque: a memória é cara e o espaço é desenhado para estado operacional quente.
15. **EVITAR** transações atômicas entre conjuntos de dados em unidades diferentes. Porque: o estilo não oferece transação distribuída barata; usar processo coordenado (grade de processamento) ou compensação.
16. **EVITAR** usar o banco como canal de sincronização entre unidades. Porque: recria o acoplamento síncrono e o gargalo.
17. **EVITAR** grade de dados central compartilhada como solução padrão quando o motivo da adoção é elasticidade e tolerância a falhas. Porque: vira ponto único de falha e adiciona latência de rede em toda leitura.
18. **EVITAR** adotar o estilo para o sistema inteiro quando só uma parte tem pico extremo. Porque: o custo se justifica só no subconjunto crítico, que deve ser combinado com outros estilos (ver [Seleção, combinação e evolução de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Pico de concorrência é extremo, imprevisível, e o banco (escalado, com cache) não suporta a carga síncrona | Considere o estilo baseado em espaço para o subsistema afetado | Serviços sem estado, cache e escala do banco (ver [escalabilidade-e-performance](../escalabilidade-e-performance/)) |
| O gargalo é leitura repetida | Cache em frente ao banco | Estilo baseado em espaço só se escrita também for o gargalo |
| Não se tolera perder nenhuma atualização aceita | Persistência síncrona (descartar o estilo no caminho crítico) ou publicação na bomba durável antes de responder | Aceitar a janela de perda, mensurada e documentada |
| Conjunto de dados pequeno, estável, leitura intensiva, taxa de escrita baixa | Topologia replicada | Particionada com cópias de reserva |
| Conjunto grande ou taxa de escrita alta | Particionada com cópias de reserva e roteamento por chave | Replicada só se a estimativa de colisões e o custo de memória forem aceitáveis |
| Estimativa de colisões no pico é inaceitável | Reduzir réplicas, particionar por chave, reduzir latência de replicação, ou trocar para dono único por entidade | Aceitar colisões e definir regra de reconciliação (ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)) |
| Cada entidade tem dono natural e a lógica é por entidade | Modelo de atores ou particionamento com dono único | Espaço replicado compartilhado |
| Carga é estável e previsível | Estilo mais simples (camadas, monolito modular, serviços) | — |
| Só uma parte do sistema tem pico | Aplicar o estilo à parte e integrar via eventos ([Arquitetura orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md)) | Estilo único se tudo tem o mesmo perfil |
| Equipe sem experiência com grades de dados e consistência eventual | Não adotar, ou começar por prova de conceito em um domínio isolado | Seguir, com orçamento para testes de carga e falha |
| Escalar equipes e serviços independentes é a necessidade | [Microsserviços](./09-microsservicos.md) | Este estilo trata escala de carga, não de organização |

> Nota (posição minoritária): parte das fontes trata a grade de dados como *cache* distribuído central e descreve a topologia replicada como padrão; implementações comerciais reais costumam usar grades particionadas com primário e backup, e esse é o mecanismo que garante escala de capacidade. A posição dominante em literatura de arquitetura (replicada como padrão, distribuída como alternativa) é adotada aqui por clareza didática, mas na prática a escolha é por conjunto de dados. Outra divergência: uma fonte inclui a grade de processamento (mestre/trabalhador) como componente central, enquanto outras a descrevem como opcional; adota-se a segunda.

## Checklist

**Ao planejar**

- [ ] O pico projetado de concorrência foi medido ou estimado e comparado com o limite do banco escalado e com cache?
- [ ] Foi descartada, com número, a alternativa de serviços sem estado com cache e escala do banco?
- [ ] A perda máxima aceitável (alterações não publicadas na bomba) foi acordada com o negócio?
- [ ] Cada conjunto de dados tem topologia (replicada ou particionada), tamanho estimado e taxa de escrita no pico?
- [ ] A taxa de colisões foi calculada para mínimo, normal e pico, com latência medida ou 100 ms?
- [ ] Existe chave de afinidade para roteamento e partição?
- [ ] A bomba de dados tem contrato de mensagem, ordem por entidade, entrega garantida e escritor idempotente?
- [ ] O caminho de recarga a frio (espera da bomba, leitor de dados, bloqueio de dono único) está desenhado e dimensionado?
- [ ] Gerente de implantação tem métricas de escala e escala programada para picos conhecidos?
- [ ] Custo de memória (réplicas x tamanho x unidades) está orçado?
- [ ] Há estratégia de teste de pico, falha e recarga, e ambiente capaz de executá-la?
- [ ] Consultas analíticas e históricas ficam fora da grade?

**Ao revisar**

- [ ] Nenhuma unidade consulta o banco no fluxo normal da transação?
- [ ] Atualizações concorrentes da mesma chave têm regra definida (dono único, versão ou reconciliação)?
- [ ] A fila da bomba é monitorada (atraso, tamanho, mensagens mortas)?
- [ ] Reentrega de mensagem não duplica efeito no banco?
- [ ] Unidade nova copia estado de irmã, e o tempo de partida está medido?
- [ ] Perda total do conjunto foi testada e o tempo de recarga é conhecido?
- [ ] Partição com primário e todos os backups perdidos tem política definida?
- [ ] Tamanho dos conjuntos replicados está dentro do orçamento?
- [ ] Transações entre conjuntos usam coordenação ou compensação, não suposição de atomicidade?
- [ ] Mudança de esquema do banco passa só pela camada de leitores e escritores?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Unidade de processamento faz consulta ou escrita síncrona ao banco no fluxo da requisição | Servir da memória e enviar a escrita pela bomba; mover leituras raras ao leitor de dados |
| Adoção do estilo sem pico extremo medido; justificativa é "escalabilidade" genérica | Voltar ao dimensionamento: cache, serviços sem estado, escala do banco |
| Conjunto replicado de vários gigabytes com dezenas de réplicas | Particionar com cópias de reserva; reduzir o que é replicado |
| Contadores ou saldos atualizados por várias unidades sem dono único | Rotear por chave a uma unidade dona; usar operações comutativas ou dono por entidade |
| Valores divergentes entre unidades que ninguém explica | Medir colisões; reduzir réplicas, latência ou concorrência por chave |
| Bomba de dados sem monitoramento; atraso crescente passa despercebido | Alertas de atraso e tamanho da fila; reaplicação idempotente |
| Banco tratado como fonte de verdade em tempo real por relatórios operacionais | Aceitar defasagem, ou ler do espaço; deixar claro o contrato de atualidade |
| Todas as unidades reiniciam juntas e derrubam o banco com carga de recarga | Eleger um dono temporário com bloqueio; carregar em lote; reimplantação em ondas |
| Nova unidade demora minutos e não ajuda no pico | Pré-aquecer; escala programada; reduzir o volume replicado por unidade |
| Grade central única que todas as unidades consultam | Voltar à leitura local (replicada ou particionada com afinidade) |
| Ambiente de teste não consegue simular pico, falha e recarga | Construir testes de carga e de caos antes de ir para produção |
| Estilo aplicado ao sistema inteiro, incluindo módulos de baixa concorrência | Restringir ao subsistema com o problema e integrar por eventos |
| Equipe escreve lógica de resolução de conflitos ad hoc em cada serviço | Centralizar a política por conjunto de dados; considerar dono único |

## Exemplo agnóstico

Cenário: venda de ingressos com abertura simultânea para dezenas de milhares de compradores. Dois conjuntos de dados: `evento` (pequeno, estável, replicado) e `assento` (grande, alta escrita, particionado por `id_evento`).

```text
// Topologia
grade_de_mensagens   -> roteia por id_evento a uma unidade dona
unidade_de_processamento[N]
    dados replicados:   evento{id, nome, preco_base}
    dados particionados: assento{id_evento, id_assento, estado, id_cliente, reserva_ate,
                                 versao, publicada_ate}
                         primario + 1 backup por particao
bomba_de_dados[assento] -> escritor_de_dados -> banco_relacional
leitor_de_dados          -> usado só em recarga a frio
gerente_de_implantacao   -> escala N por latencia p95 e por agenda (antes da abertura)

// Reserva de assento (caminho sincrono, sem banco)
funcao reservar(id_evento, id_assento, id_cliente):
    unidade = rotear(id_evento)                  // dono da particao; processa um pedido por vez por assento
    assento = unidade.memoria.assento[id_evento, id_assento]
    vencida = assento.estado == "reservado" e assento.reserva_ate < agora()
    se assento.estado == "reservado" e nao vencida e assento.id_cliente == id_cliente:
        // repeticao do mesmo cliente: nao cria outra reserva, so garante a publicacao abaixo
    senao se assento.estado == "livre" ou vencida:
        novo = copia de assento com {estado: "reservado", id_cliente, reserva_ate: agora() + 10min,
                                     versao: assento.versao + 1}   // publicada_ate continua a antiga
        se nao backup.copiar(novo, epoca_da_particao): retornar "tente de novo"
                                                 // backup promovido recusa epoca antiga;
                                                 // na mesma epoca, a copia nova substitui a anterior
        unidade.memoria.assento[id_evento, id_assento] = novo; assento = novo   // so vale depois de aceito pelo backup
    senao:
        retornar "indisponivel"
    se nao publicar(assento): retornar "tente de novo"    // resultado incerto; a reserva fica e a
                                                          // repeticao do cliente termina o caminho
    retornar "ok"                                         // "ok" implica alteracao na bomba duravel

funcao publicar(assento):
    se assento.publicada_ate >= assento.versao: retornar verdadeiro
    confirmou = bomba_de_dados.publicar({chave: [id_evento, id_assento], versao: assento.versao,
                                         registro: {estado, id_cliente, reserva_ate}})   // registro completo
    se confirmou: assento.publicada_ate = assento.versao
    retornar confirmou

// Queda do primario: o backup assume com epoca maior e, antes de atender, publica todo assento com
// publicada_ate < versao. Mensagem repetida nao faz mal ao escritor.

// Escritor (idempotente; o registro completo permite pular versoes)
funcao aplicar(msg):
    gravar msg.registro e msg.versao onde chave == msg.chave e versao < msg.versao   // uma so operacao

// Estimativa de colisao antes de replicar um conjunto
N=5, TA=20/s (pico), S=50000, LR=0.1s
taxa = N * (TA^2 / S) * LR = 0.004/s  (~14.4/h)
// aceitavel? se nao: reduzir N, particionar por chave ou usar dono unico

// Recarga a frio (nenhuma copia do conjunto em memoria)
funcao recarregar(conjunto):
    se obter_bloqueio(conjunto, com_validade):   // uma instancia vira dona temporaria
        recusar reservas do conjunto             // "tente de novo" ate terminar
        aguardar bomba_de_dados[conjunto] vazia e aplicada pelo escritor
        dados = leitor_de_dados.carregar(conjunto)        // com as versoes gravadas
        memoria.popular(dados, epoca = nova_epoca(conjunto))
        liberar_bloqueio(conjunto)               // so agora volta a aceitar reservas
    senao:
        aguardar_liberacao(conjunto); copiar_de_irma(conjunto)
```

Neste desenho a reserva nunca toca o banco no caminho síncrono, e todo "ok" já está na bomba durável. Se primário e backup caírem juntos, somem só reservas que não chegaram a ser confirmadas ao cliente. O preço é somar ao tempo de resposta a cópia no backup e a publicação. Responder antes de publicar é mais rápido e abre a janela de perda, que o negócio deve aceitar de forma explícita.

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo "Space-Based Architecture Style" (cap. 15 na 1ª edição, 16 na 2ª) — https://www.oreilly.com/library/view/fundamentals-of-software/9781492043447/ch15.html — (não aberto: citado por conhecimento consolidado; a página da editora retornou 403) — embasa: componentes, topologia replicada versus distribuída, colisões de dados, quando usar. Confirmado pela fonte aberta de resumo do capítulo em https://romerogabriel.github.io/mastering-software-architecture/arch_styles/space_based_arch (aberta) — embasa: componentes, bomba/escritor/leitor de dados, fórmula e exemplos de colisão, comparação replicada x distribuída, armadilhas.
- Vaughn Vernon, *Reactive Messaging Patterns with the Actor Model*, caps. 1 a 3 — https://www.infoq.com/articles/reactive-messaging-patterns-with-actor-model-book-review — (resenha técnica aberta; texto do livro não aberto) — embasa: modelo de atores como alternativa de estado em memória distribuído, atores como fronteiras transacionais (agregados), relação com orientação a eventos e event sourcing.

**Artigos/papers**

- David Gelernter, *Generative Communication in Linda*, ACM TOPLAS 7(1), 1985 — https://www.cs.unc.edu/~stotts/COMP590-059-f21/slides/lindaGenerative.pdf — (PDF aberto mas ilegível, imagem escaneada; conteúdo confirmado pelo resumo em https://blog.acolyer.org/2015/02/17/generative-communication-in-linda/, aberto) — embasa: espaço de tuplas, primitivas de escrita, retirada e leitura, casamento por conteúdo, desacoplamento no espaço e no tempo.
- Carl Hewitt, Peter Bishop, Richard Steiger, *A Universal Modular ACTOR Formalism for Artificial Intelligence*, IJCAI 1973 — (não aberto: citado por conhecimento consolidado; confirmado pela página aberta https://en.wikipedia.org/wiki/Actor_model) — embasa: definição de ator, respostas a uma mensagem, ausência de estado global.

**Blogs**

- Adrian Colyer, *The Morning Paper: Generative Communication in Linda* — https://blog.acolyer.org/2015/02/17/generative-communication-in-linda/ — embasa: operações do espaço de tuplas, estrutura de nomeação por casamento, desacoplamento, limites.
- *Understanding Space Based Architecture* (Coding Interviews Made Simple) — https://codinginterviewsmadesimple.substack.com/p/understanding-space-based-architecture — embasa: componentes do estilo, vantagens e desvantagens, domínios de uso.

**Sites/guias de referência**

- The Reactive Manifesto, v2.0 — https://www.reactivemanifesto.org/ — embasa: princípios responsivo, resiliente, elástico e orientado a mensagens; transparência de localização; ausência de pontos centrais de contenção.
- Wikipédia, *Tuple space* — https://en.wikipedia.org/wiki/Tuple_space — embasa: definição de espaço de tuplas, memória associativa, metáfora do quadro-negro, origem (Gelernter e Carriero, Yale), implementações em várias linguagens.
- Wikipédia, *Space-based architecture* — https://en.wikipedia.org/wiki/Space-based_architecture — embasa: definição do estilo como troca de entradas em espaços compartilhados, unidade de escala, middleware virtualizado, container orientado a SLA.
- Wikipédia, *Actor model* — https://en.wikipedia.org/wiki/Actor_model — embasa: atores, estado privado, comunicação só por mensagens, sem estado global.
- Apache Ignite, *Data Partitioning* — https://ignite.apache.org/docs/ignite2/latest/data-modeling/data-partitioning — embasa: modo particionado versus replicado, cópias de reserva, promoção de backup, rebalanceamento, perda de partição quando primário e backups caem.
