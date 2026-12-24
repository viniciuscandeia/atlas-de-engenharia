---
assunto: integracao-e-legado
topico: padroes-de-integracao-empresarial
resumo: "Catálogo de padrões de integração (canais, construção de mensagens, roteamento, transformação, endpoints, gerenciamento) como vocabulário para compor fluxos entre sistemas, e critérios para usar ou evitar um mediador central."
quando_ler: "ao desenhar um fluxo que liga dois ou mais sistemas com roteamento, transformação, divisão/junção de mensagens ou monitoramento, ou ao decidir se a lógica de integração fica em um mediador central ou nas pontas"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/03-modelo-canonico-e-traducao-de-dados, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia, apis-e-contratos]
---
# Padrões de integração empresarial (EIP)

## Conceitos

**O que é o catálogo.** Conjunto de padrões de projeto, com nome e forma fixos, para ligar sistemas independentes. Cada padrão tem contexto, problema, forças e solução. O valor principal é o vocabulário: "coloque um divisor, um roteador por conteúdo e um agregador" descreve um fluxo inteiro em uma frase, sem ambiguidade. O catálogo nasceu no estilo de integração por mensagens, mas descreve problemas que existem em qualquer estilo (chamada remota, arquivo, lote).

**Os quatro estilos de integração** (contexto do catálogo; detalhe em [Fundamentos](./01-fundamentos-de-integracao-entre-sistemas.md)): transferência de arquivo, banco compartilhado ([tópico 05](./05-integracao-via-banco-compartilhado.md)), chamada remota síncrona e mensagens assíncronas. Redes são não confiáveis, lentas e as pontas mudam de forma independente. Por isso o objetivo central é acoplamento baixo: uma mudança em um sistema não deve se propagar.

**Modelo mental: pipes e filtros.** Um fluxo de integração é uma cadeia de passos pequenos e independentes (filtros) ligados por canais (pipes). Cada filtro tem uma entrada e uma saída com a mesma interface. Isso permite incluir, remover e reordenar passos sem alterá-los. Todo padrão de roteamento e transformação abaixo é um filtro especializado.

**Seis padrões-raiz:** canal de mensagem, mensagem, pipes e filtros, roteador de mensagem, tradutor de mensagem, endpoint de mensagem. Os demais refinam esses.

### Famílias e o problema que cada uma resolve

| Família | Problema | Padrões principais |
|---|---|---|
| Canais | Como transportar mensagens entre sistemas | canal ponto a ponto (um consumidor por mensagem), canal publicação-assinatura (cópia para cada interessado), canal por tipo de dado, canal de mensagem inválida, canal de mensagens não entregues, entrega garantida, adaptador de canal, ponte de mensagens, barramento de mensagens |
| Construção de mensagens | Qual a intenção, forma e conteúdo de uma mensagem | mensagem de comando, de documento, de evento, requisição-resposta, endereço de retorno, identificador de correlação, sequência de mensagens, expiração, indicador de formato |
| Roteamento | Levar a mensagem ao(s) destinatário(s) certo(s) | roteador por conteúdo, roteador dinâmico, filtro de mensagem, lista de destinatários, divisor, agregador, re-sequenciador, processador composto, dispersão e coleta, lista de roteamento (routing slip), gerente de processo, corretor de mensagens |
| Transformação | Adequar o conteúdo ao formato de cada lado | tradutor de mensagem, envelope, enriquecedor de conteúdo, filtro de conteúdo, verificação de bagagem (claim check), normalizador, modelo canônico de dados |
| Endpoints | Como uma aplicação produz ou consome mensagens | endpoint, gateway de mensagens, mapeador, cliente transacional, consumidor por polling, consumidor orientado a evento, consumidores concorrentes, receptor idempotente, ativador de serviço |
| Gerenciamento do sistema | Manter o fluxo operável | barramento de controle, desvio (detour), grampo de escuta (wire tap), histórico de mensagem, armazém de mensagens, proxy inteligente, mensagem de teste, purga de canal |

Semântica de entrega, fila versus log, DLQ e retentativa no consumidor ficam em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Schema de evento como contrato fica em [apis e contratos](../apis-e-contratos/). Saga e outbox ficam em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Aqui só se usa o nome desses padrões quando necessário para compor o fluxo.

### Roteamento

- **Roteador por conteúdo.** Inspeciona campos da mensagem e escolhe o canal de saída. Resolve o caso "uma função lógica espalhada por vários sistemas, cada um responsável por parte dos itens". Ponto de manutenção frequente: a lógica de decisão deve ser fácil de alterar; em integrações grandes tende a virar tabela de regras. Não altera a mensagem. Variante **roteador dinâmico**: as regras mudam em tempo de execução, por exemplo quando os destinos se anunciam.
- **Filtro de mensagem.** Descarta mensagens que o destinatário não quer. É um roteador que só tem uma saída útil.
- **Lista de destinatários.** Determina em tempo de execução a lista de destinos e envia uma cópia a cada um (exemplo: pedido pequeno consulta uma agência de crédito, pedido grande consulta várias). Duas partes: calcular a lista e despachar. Não define o que fazer se um destinatário falhar: isso é decisão sua (ver Regras).
- **Divisor.** Quebra uma mensagem com elementos repetidos (itens de pedido) em uma mensagem por elemento, para tratamento independente. Cada parte deve carregar a correlação com o todo.
- **Agregador.** Filtro com estado: guarda mensagens relacionadas até o conjunto estar completo e publica uma mensagem combinada. Três decisões de projeto: **correlação** (quais mensagens pertencem juntas), **condição de completude** (quando publicar) e **algoritmo de agregação** (como combinar). Estratégias de completude: esperar todas (melhor base de decisão, mais lenta e frágil: uma ausente bloqueia tudo), expirar por tempo (decide com o que chegou), primeira melhor (rápida, descarta informação), expiração com sobrescrita (encerra antes se uma resposta for forte o bastante), evento externo (encerra por um evento de negócio). Em sistema assíncrono é difícil saber quanto esperar e distinguir "atrasada" de "perdida".
- **Re-sequenciador.** Guarda mensagens fora de ordem em buffer até completar a sequência e as publica ordenadas. Necessário quando roteadores enviam mensagens relacionadas por caminhos diferentes e um passo posterior exige ordem.
- **Dispersão e coleta (scatter-gather).** Difunde uma requisição a vários destinatários e reagrega as respostas em uma só (cotação com vários fornecedores). Variante **distribuição**: usa lista de destinatários, controla quem recebe, mas precisa conhecer cada canal. Variante **leilão**: publica em um canal comum e quem tiver interesse responde, com um só canal, mas sem controle de quem participa. Sempre precisa de um agregador com regra de completude e de política para respostas parciais.
- **Lista de roteamento (routing slip).** O primeiro componente calcula a lista de passos por mensagem e a anexa; cada passo, ao terminar, encaminha ao próximo da lista. Serve quando a sequência é desconhecida em tempo de projeto, mas é linear e fixada na entrada.
- **Gerente de processo.** Componente central guarda o estado da sequência e escolhe o próximo passo a partir de resultados intermediários, em estrela (hub-and-spoke). Cobre fluxos condicionais e paralelos. Custo: controle central e risco de virar gargalo. Workflows duráveis de longa duração são tratados em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
- **Processador composto.** Divisor, roteador e agregador compostos para tratar cada parte de uma mensagem de forma diferente e remontar o resultado.
- **Corretor de mensagens (broker).** Elemento central entre remetentes e destinatários: remetente não conhece o destino final e há controle central do fluxo. É um estilo arquitetural, construído a partir dos padrões acima. Riscos: gargalo de vazão (mitigar com várias instâncias sem estado, ou hierarquia de corretores locais e central) e ponto único de manutenção (dividir demais gera "espaguete de corretores").

### Transformação

- **Tradutor de mensagem.** Converte um formato de dados em outro entre dois filtros ou aplicações; é o equivalente em mensagens do padrão Adapter. Níveis típicos: estrutura/sintaxe, vocabulário (nomes e códigos) e semântica. Detalhe de modelo comum em [Modelo canônico e tradução](./03-modelo-canonico-e-traducao-de-dados.md); proteção do modelo interno em [Camada anticorrupção](./04-camada-anticorrupcao.md).
- **Envelope.** Embrulha o conteúdo com os cabeçalhos exigidos pelo meio de transporte e remove depois, sem alterar o payload.
- **Enriquecedor de conteúdo.** Completa a mensagem com dados que o remetente não tem, usando chaves presentes nela. Fontes do dado: cálculo, ambiente (horário), outro sistema (a mais comum). Cria dependência de leitura em tempo de execução: se a chave é inválida ou a fonte está fora, a mensagem sai incompleta ou não sai.
- **Filtro de conteúdo.** Remove campos desnecessários ou achata estruturas aninhadas, deixando só o que o receptor precisa. Também reduz exposição de dados sensíveis.
- **Verificação de bagagem (claim check).** Guarda o dado volumoso ou sensível em um repositório persistente sob uma chave única e faz a chave viajar no lugar. Um enriquecedor recupera o dado quando algum passo precisar. Custos: uma escrita e uma leitura extras, e o dado deve existir até ser reclamado (definir retenção e limpeza).
- **Normalizador.** Roteador mais um tradutor por formato de entrada, todos produzindo um único formato de saída. Para entradas sem indicador de tipo, o roteador usa heurísticas (nome do elemento raiz, número e tipo de campos, nome do arquivo ou pasta). Cresce um tradutor por parceiro e formato.
- **Modelo canônico de dados.** Representação comum para evitar traduções N×N. Trade-offs em [Modelo canônico](./03-modelo-canonico-e-traducao-de-dados.md).

### Construção de mensagens e endpoints (os que sustentam a composição)

- **Identificador de correlação.** A requisição leva um ID único; quem responde copia o ID na resposta, para o solicitante casar resposta e pergunta. É a base do agregador, do divisor e da dispersão e coleta.
- **Endereço de retorno.** A requisição informa para onde enviar a resposta.
- **Mensagem de comando, documento e evento.** Intenção distinta: pedir uma ação, transferir dados, notificar um fato.
- **Adaptador de canal.** Conecta uma aplicação que não fala mensagens ao canal, usando a API ou os dados dela; qualquer aplicação com adaptador entra na integração. É o ponto de contato com sistemas legados ([tópico 14](./14-encapsulamento-de-sistemas-legados.md)).
- **Gateway de mensagens.** Classe que encapsula o acesso à mensageria e expõe métodos de negócio (por exemplo "obter pontuação de crédito"); só o gateway conhece o transporte. Essa mesma ideia vale para APIs de terceiros ([tópico 06](./06-consumo-de-apis-de-terceiros.md)).
- **Receptor idempotente.** Processa a mesma mensagem duas vezes sem efeito duplicado. Semântica detalhada em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

### Gerenciamento do sistema

- **Grampo de escuta (wire tap).** Lista de destinatários fixa com duas saídas: copia cada mensagem, intacta, para o canal principal e para um canal secundário de inspeção. Instrumenta um canal sem risco para o fluxo principal.
- **Armazém de mensagens.** Captura em local central as informações de cada mensagem (cópia por grampo, envio fire-and-forget). Para limitar volume, guardar só campos-chave: ID da mensagem, canal, horário. Defina retenção e expurgo.
- **Histórico de mensagem.** Lista, no cabeçalho, de todos os componentes por onde a mensagem passou. Em agregações, escolha entre árvore (preserva todas as entradas) e lista simples (segue a mensagem principal).
- **Barramento de controle.** Usa o mesmo mecanismo de mensagens para administração (configuração, ligar/desligar, métricas), em canais separados dos de dados. Cada componente tem dois acoplamentos: fluxo de dados e controle.
- **Desvio (detour).** Roteador comutado pelo barramento de controle para passar mensagens por passos extras (validação, depuração) e que, diferentemente do grampo, pode modificar a mensagem.
- **Proxy inteligente.** Intercepta requisição, troca o endereço de retorno pelo seu e, quando a resposta chega, a repassa ao solicitante original, permitindo monitorar serviços que respondem ao endereço informado pelo cliente.
- **Mensagem de teste e purga de canal.** Sondam a saúde do fluxo e limpam canais em teste.

Operação, métricas e rastreio de ponta a ponta em [Operação e observabilidade de integrações](./18-operacao-e-observabilidade-de-integracoes.md).

## Regras

1. **DEVE** nomear cada passo do fluxo pelo padrão do catálogo (divisor, agregador, tradutor) na documentação e no código. Porque: o vocabulário comum torna o desenho revisável e evita reinventar variantes sem nome.
2. **DEVE** compor o fluxo como cadeia de filtros com interface uniforme, cada um com uma única responsabilidade. Porque: permite incluir, remover e reordenar passos sem tocar nos demais.
3. **DEVE** definir, em todo agregador, as três decisões explícitas (correlação, completude, algoritmo) e uma regra de tempo limite com destino definido para o que chegar tarde ou nunca. Porque: esperar para sempre bloqueia o fluxo e fechar cedo perde dados sem aviso.
4. **DEVE** propagar um identificador de correlação em toda mensagem que possa ser dividida, dispersa ou respondida. Porque: sem ele não há como juntar partes, casar respostas nem rastrear um caso.
5. **DEVE** definir, em lista de destinatários e dispersão e coleta, o comportamento para falha parcial (todos ou nenhum, continuar com os que responderam, compensar). Porque: o padrão não decide isso e o padrão silencioso é perder entregas.
6. **DEVE** tratar o roteador por conteúdo e o normalizador como pontos de manutenção: regras em dados ou em uma tabela versionada, testadas, com rota padrão para tipo desconhecido que leve a um canal de mensagens inválidas. Porque: parceiro novo e formato novo são o caso comum, e mensagem sem destino não pode sumir.
7. **DEVE** tornar os receptores idempotentes quando houver retentativa ou entrega repetida. Porque: retentativa em passos posteriores a divisores e dispersões multiplica duplicatas.
8. **DEVE** limitar o enriquecedor a dados que podem ser lidos de forma confiável e definir o comportamento quando a chave ou a fonte falhar. Porque: ele cria dependência de tempo de execução de outro sistema.
9. **DEVE** usar verificação de bagagem para dados grandes ou sensíveis que só alguns passos precisam, com retenção e expurgo definidos. Porque: reduz o tamanho das mensagens, facilita depuração e limita onde o dado trafega.
10. **DEVE** instrumentar todo fluxo de produção com ao menos um meio de observação sem efeito colateral (grampo de escuta ou equivalente) e um identificador para rastrear. Porque: o acoplamento baixo esconde o comportamento dinâmico.
11. **DEVE** separar o canal de controle do canal de dados. Porque: administrar o fluxo não pode competir com o tráfego de negócio nem depender dele.
12. **DEVERIA** manter a lógica de negócio nas pontas e deixar o mediador só com roteamento, transformação de formato e monitoramento. Porque: regra de negócio no meio vira gargalo de mudança e de equipe (ver Decisões).
13. **DEVERIA** usar lista de roteamento quando a sequência for linear e conhecida na entrada, e gerente de processo só quando houver condições, paralelismo ou estado de processo. Porque: o gerente de processo concentra controle e risco de gargalo.
14. **DEVERIA** preferir enviar só os campos necessários (filtro de conteúdo) a cada destinatário. Porque: reduz acoplamento ao esquema do remetente e exposição de dados.
15. **DEVERIA** guardar no armazém de mensagens apenas campos-chave, com retenção definida. Porque: copiar tudo aumenta tráfego, custo e superfície de dados sensíveis.
16. **EVITAR** um corretor ou barramento único que acumule regras de negócio, orquestração de todos os processos e transformações de todos os parceiros. Porque: vira gargalo de vazão, de mudança e ponto único de falha.
17. **EVITAR** modelo canônico único e grande como pré-requisito do fluxo. Porque: o custo de consenso e de evolução costuma superar o ganho; veja [Modelo canônico](./03-modelo-canonico-e-traducao-de-dados.md).
18. **EVITAR** adotar o padrão por existir no catálogo. Porque: cada padrão adiciona um componente a operar; use só se o problema nomeado existe.
19. **EVITAR** esperar ordem entre mensagens que passam por roteadores ou consumidores paralelos sem um re-sequenciador ou chave de ordenação. Porque: caminhos diferentes reordenam.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma mensagem contém lista de itens que vão a destinos ou tratamentos diferentes | Divisor, depois roteador por conteúdo; agregador se precisar de resultado único | Trate a mensagem inteira em um passo |
| O destino depende de campo da mensagem | Roteador por conteúdo com regras em dados e rota padrão para canal de mensagens inválidas | Canal por tipo de dado, se o remetente puder escolher o canal |
| O remetente não deve conhecer destinatários e vários querem a mesma mensagem | Canal publicação-assinatura | Lista de destinatários se o remetente deve controlar a lista |
| Precisa consultar vários provedores e consolidar | Dispersão e coleta com agregador, tempo limite e política de resposta parcial | Chamada sequencial se há só um provedor por vez |
| Uma resposta só vale se todas chegarem | Agregador "esperar todas" com tempo limite e compensação | Tempo limite ou "primeira melhor" quando resposta parcial é aceitável |
| Os passos são os mesmos e em ordem, definidos na entrada | Lista de roteamento | Gerente de processo se há condição, paralelismo ou espera por evento |
| O fluxo tem estado, condições e espera por respostas | Gerente de processo (estado persistido, correlação) | Pipes e filtros simples |
| O receptor precisa de dado que o remetente não tem | Enriquecedor, com tratamento de falha da fonte | Faça o remetente enviar o dado, se for dele |
| Mensagens carregam dado grande ou sensível que poucos passos usam | Verificação de bagagem | Filtro de conteúdo se o dado pode ser descartado |
| Muitos parceiros enviam o mesmo significado em formatos diferentes | Normalizador (roteador + tradutores) para um formato interno | Um tradutor, se só há um formato |
| Sistema não fala o protocolo do fluxo | Adaptador de canal | Gateway de mensagens se a aplicação é sua |
| Quer observar um canal sem risco | Grampo de escuta para armazém de mensagens | Desvio, se precisa modificar ou validar |
| Quer reconstruir o caminho de uma mensagem | Histórico de mensagem e armazém de mensagens | Correlação por ID nos logs, se o custo do cabeçalho pesa |
| Muitas equipes, regras de negócio mudam por domínio | Lógica nas pontas, canal simples, coreografia por eventos | Mediador central só para roteamento e transformação |
| Um processo de negócio único, explícito e auditável, com poucos participantes | Orquestrador (gerente de processo) com estado visível | Coreografia, se os participantes são muitos e mudam de forma independente, e ninguém precisa da visão única do processo |
| Muitos sistemas legados com protocolos distintos, sem time para mudá-los | Mediador com adaptadores e tradutores, mantendo regras de negócio fora dele | Faça adaptação na ponta quando a equipe controla o sistema |

### Quando o mediador central ajuda e quando atrapalha

Ajuda: padroniza adaptação de sistemas que você não controla (legado, pacote, parceiro), concentra transformação de formatos, dá um ponto único de monitoramento, desacopla remetente do destino final e permite trocar um destino sem alterar os remetentes.

Atrapalha: quando acumula regra de negócio e vira fila de pedidos de mudança de todas as equipes, quando o desenho vira um corretor monolítico (ou um enxame de corretores, "espaguete"), quando é ponto único de falha ou limite de vazão, e quando times passam a depender de uma equipe central para qualquer alteração.

Regra prática: o mediador cuida do **como** (formato, rota, transporte, observação) e as pontas cuidam do **o quê** (regra de negócio). Em estilos de microsserviços a prática dominante é "pontas inteligentes, canais simples": os serviços detêm a lógica e se coordenam por protocolos leves, não por uma ferramenta central de orquestração.

> Nota (posição minoritária): defensores de orquestração central argumentam que ela dá visibilidade e controle explícitos do processo, e que coreografia pura se torna ininteligível quando o número de casos de uso cresce além de poucos. A posição dominante prefere coreografia com pontas inteligentes, mas aceita orquestração onde o processo precisa ser explícito. A escolha é por processo, não global.

### Padrões fora de plataformas de mensageria

Os padrões descrevem problemas, não tecnologia. Equivalentes em outros estilos:

| Estilo | Padrões que continuam úteis |
|---|---|
| Chamada remota (API síncrona) | Gateway (isola o cliente do transporte), tradutor, enriquecedor, filtro de conteúdo, roteador por conteúdo em um gateway de API, dispersão e coleta (chamadas paralelas e consolidação com tempo limite), correlação por ID de requisição, grampo de escuta e histórico como logs e rastros, receptor idempotente por chave de idempotência |
| Arquivo ([tópico 12](./12-integracao-por-arquivo.md)) | Normalizador (tipo detectado por nome, pasta ou número de campos), divisor (arquivo em registros), agregador (registros em arquivo de saída), verificação de bagagem (arquivo grande e referência), canal de mensagem inválida (diretório de rejeitados), canal de mensagens não entregues, adaptador de canal (leitor de arquivo) |
| Lote ([tópico 13](./13-integracao-em-lote.md)) | Divisor, agregador, tradutor, enriquecedor, re-sequenciador, armazém de mensagens como trilha de auditoria |
| Banco compartilhado ([tópico 05](./05-integracao-via-banco-compartilhado.md)) | Adaptador de canal sobre tabelas, tradutor, filtro de conteúdo |
| Terceiros ([tópico 06](./06-consumo-de-apis-de-terceiros.md)) | Gateway, tradutor, enriquecedor, normalizador, proxy inteligente |

## Checklist

**Ao planejar**

- [ ] Cada passo do fluxo tem um nome de padrão e uma responsabilidade única.
- [ ] Definido quais sistemas são controlados e quais exigem adaptador de canal.
- [ ] Decidido o que fica no mediador (formato, rota, observação) e o que fica nas pontas (regra de negócio).
- [ ] Todo divisor, dispersão e coleta e agregador tem identificador de correlação, regra de completude e tempo limite.
- [ ] Definido o comportamento para falha parcial em listas de destinatários e dispersões.
- [ ] Definida a rota para mensagem inválida ou de tipo desconhecido.
- [ ] Definidos os pontos de observação (grampo de escuta, histórico, armazém) e a retenção do que for guardado.
- [ ] Definido canal e política de controle (configuração, liga/desliga) separados do canal de dados.
- [ ] Escolhido orquestração ou coreografia por processo, com justificativa registrada.
- [ ] Dados grandes ou sensíveis avaliados para verificação de bagagem.
- [ ] Idempotência definida em cada receptor que pode receber a mesma mensagem duas vezes.

**Ao revisar**

- [ ] Não há regra de negócio acumulada no mediador.
- [ ] Todo tradutor tem teste com amostras reais de cada formato de origem.
- [ ] Todo roteador tem teste para cada rota e para o caso "sem rota".
- [ ] Agregadores têm teste de mensagem atrasada, duplicada e ausente.
- [ ] Enriquecedores têm tratamento de chave inválida e de fonte indisponível.
- [ ] Armazém e verificação de bagagem têm expurgo definido e acesso restrito.
- [ ] Gerente de processo não é obrigatório para fluxos lineares que cabem em lista de roteamento.
- [ ] Um caso real pode ser rastreado da entrada à saída por ID de correlação.
- [ ] Não há padrão no desenho sem problema correspondente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mediador central com regras de negócio de vários domínios; toda mudança passa pela mesma equipe | Mover regra para as pontas; deixar no mediador só formato, rota e observação |
| Um único modelo canônico enorme, com meses de negociação | Tradutores por par ou modelo mínimo por contexto ([tópico 03](./03-modelo-canonico-e-traducao-de-dados.md)) |
| Agregador que espera para sempre uma mensagem que nunca vem | Tempo limite com destino definido, evento externo ou "esperar todas" com compensação |
| Mensagens sem identificador de correlação; casamento por horário ou ordem de chegada | ID único propagado por todos os passos |
| Roteador por conteúdo com regras no código, cada parceiro novo exige deploy | Regras em tabela versionada, com rota padrão para mensagem inválida |
| Mensagem sem rota é descartada em silêncio | Canal de mensagens inválidas com alerta |
| Lista de destinatários sem política de falha parcial; alguns sistemas ficam sem a mensagem | Definir tudo ou nada, retentativa por destinatário ou compensação |
| Gerente de processo usado para toda integração, inclusive as lineares | Lista de roteamento ou pipes e filtros simples |
| Corretor único de todos os fluxos; gargalo de vazão e de mudança | Instâncias sem estado, corretores locais e central, ou coreografia onde couber |
| Muitos corretores pequenos, ninguém sabe por onde passa cada mensagem | Histórico de mensagem, armazém central, catálogo de fluxos |
| Mensagens carregam arquivos inteiros por todos os passos | Verificação de bagagem |
| Armazém de mensagens com cópia completa, sem retenção | Guardar só campos-chave e definir expurgo |
| Enriquecedor falha e a mensagem segue incompleta sem sinal | Rejeitar ou marcar e enviar para tratamento |
| Canal de controle e de dados misturados; reiniciar um componente exige parar o tráfego | Canal de controle separado |
| Fluxo que presume ordem sem re-sequenciador, após roteamento paralelo | Re-sequenciador ou chave de ordenação |
| Cada padrão do catálogo aplicado "por completude" | Remover o componente sem problema correspondente |

## Exemplo agnóstico

Fluxo: pedido de cotação com vários itens, fornecedores diferentes e tradução de formatos.

```
canal entrada: pedido_cotacao
  -> [adaptador de canal]            traduz do sistema de origem para mensagem de pedido
  -> [filtro de mensagem]            descarta pedidos de teste
  -> [enriquecedor]                  chave=cliente_id -> acrescenta segmento_cliente
                                     se fonte falha: encaminha a canal_pendentes (não segue incompleto)
  -> [divisor]                       uma mensagem por item; cada uma recebe
                                     correlacao = pedido_id, total_itens = N
  -> [roteador por conteúdo]         regras em tabela: categoria -> grupo de fornecedores
                                     sem regra -> canal_invalidas
  -> [dispersão e coleta]            por item, envia a cada fornecedor do grupo
        cada resposta passa por [normalizador] (tradutor por formato do fornecedor)
  -> [agregador por item]            correlação = (pedido_id, item_id)
                                     completude = todos os fornecedores do grupo OU 5 s
                                     algoritmo = lista das respostas recebidas, sem escolher
                                     resposta tardia: chave fechada fica marcada por um prazo maior
                                     que o maior atraso; vai a canal_tardias, não abre agregado novo
  -> [agregador por pedido]          correlação = pedido_id
                                     completude = N itens recebidos OU 30 s
                                     item faltante marcado como "sem cotação"; tardia, idem
  -> [filtro de conteúdo]            remove dados internos
  -> [tradutor]                      formato do sistema de destino
canal saída: cotacao_consolidada

observação
  grampo de escuta em cada canal -> armazém de mensagens
    (guarda: id, canal, horário, correlacao)
  cabeçalho carrega histórico de passagem
  canal de controle separado: pausa fornecedor, altera tabela de rotas, altera tempos limite
```

Regras de negócio (como escolher o menor preço, política de desconto) ficam nas pontas: o serviço de cotação recebe a lista consolidada e escolhe. O fluxo só roteia, traduz, junta e observa.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulos 1 a 8 (introdução, sistemas de mensagens, canais, construção de mensagens, roteamento, transformação, endpoints, gerenciamento do sistema) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Introduction.html — embasa: estilos de integração, seis padrões-raiz, estrutura do catálogo. Texto lido por meio das páginas oficiais de padrão publicadas pelos autores (resumos e trechos), não do livro completo; o livro foi usado como fonte pelo seu excerto oficial.

**Artigos/papers**

- Martin Fowler e James Lewis, "Microservices", seção "Smart endpoints and dumb pipes" — https://martinfowler.com/articles/microservices.html — embasa: crítica a barramento de serviços com lógica no meio, coordenação por protocolos leves e lógica nas pontas.

**Blogs**

- Gregor Hohpe, "Starbucks Does Not Use Two-Phase Commit" — https://www.enterpriseintegrationpatterns.com/ramblings/18_starbucks.html — embasa: correlação, finalização fora de ordem, retentativa e compensação no lugar de transação distribuída, mistura de passo síncrono curto com processamento assíncrono.

**Sites/guias de referência**

- Catálogo de padrões, enterpriseintegrationpatterns.com — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ — embasa: famílias e lista de padrões.
- Roteador por conteúdo — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ContentBasedRouter.html — embasa: problema, solução e custo de manutenção do roteador.
- Agregador — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Aggregator.html — embasa: correlação, completude, estratégias e dificuldade de tempo limite.
- Dispersão e coleta — https://www.enterpriseintegrationpatterns.com/patterns/messaging/BroadcastAggregate.html — embasa: variantes distribuição e leilão.
- Verificação de bagagem — https://www.enterpriseintegrationpatterns.com/patterns/messaging/StoreInLibrary.html — embasa: guardar dado grande sob chave e reidratar com enriquecedor.
- Gerente de processo — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ProcessManager.html — embasa: estado central, hub-and-spoke e risco de gargalo.
- Lista de roteamento — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RoutingTable.html — embasa: sequência calculada na entrada.
- Corretor de mensagens — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageBroker.html — embasa: vantagens e riscos do mediador central.
- Grampo de escuta — https://www.enterpriseintegrationpatterns.com/patterns/messaging/WireTap.html — embasa: inspeção sem risco ao canal principal.
- Armazém de mensagens — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageStore.html — embasa: volume e campos-chave.
- Barramento de controle — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ControlBus.html — embasa: administração em canais separados.
- Desvio — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Detour.html — embasa: diferença entre desvio e grampo.
- Histórico de mensagem — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageHistory.html — embasa: rastreio por cabeçalho e agregação.
- Proxy inteligente — https://www.enterpriseintegrationpatterns.com/patterns/messaging/SmartProxy.html — embasa: monitorar respostas por endereço de retorno.
- Divisor — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Splitter.html — embasa: divisão por elemento.
- Re-sequenciador — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Resequencer.html — embasa: restaurar ordem.
- Lista de destinatários — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RecipientList.html — embasa: destinatários em tempo de execução.
- Normalizador — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Normalizer.html — embasa: detecção de tipo e tradutores por formato.
- Tradutor de mensagem — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageTranslator.html — embasa: tradução entre formatos.
- Enriquecedor de conteúdo — https://www.enterpriseintegrationpatterns.com/patterns/messaging/DataEnricher.html — embasa: fontes do dado e dependências.
- Filtro de conteúdo — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ContentFilter.html — embasa: remoção e achatamento.
- Pipes e filtros — https://www.enterpriseintegrationpatterns.com/patterns/messaging/PipesAndFilters.html — embasa: composição por filtros.
- Identificador de correlação — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CorrelationIdentifier.html — embasa: casamento de resposta e pedido.
- Gateway de mensagens — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessagingGateway.html — embasa: encapsular o acesso à mensageria.
- Adaptador de canal — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ChannelAdapter.html — embasa: conectar aplicações que não falam mensagens.
- Barramento de mensagens — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageBus.html — embasa: modelo comum, conjunto de comandos e adaptadores.
