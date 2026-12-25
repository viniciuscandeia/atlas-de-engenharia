---
assunto: infraestrutura-e-runtime
topico: malha-de-servicos
resumo: "Malha de serviços move a comunicação entre serviços para a infraestrutura (plano de dados com proxies, plano de controle que os configura): o que entrega, modelos de implantação, custos, falhas próprias, adoção incremental e quando não vale a pena."
quando_ler: "ao decidir se a comunicação entre serviços (criptografia, política, telemetria uniforme, gestão de tráfego) deve sair do código da aplicação para a plataforma, ao escolher o modelo de implantação do proxy, ou ao operar e atualizar uma malha existente"
relacionados: [infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/26-segmentacao-de-rede, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso]
---
# Malha de serviços

## Conceitos

**Malha de serviços** é uma camada de infraestrutura dedicada à comunicação serviço-a-serviço (tráfego leste-oeste). Em vez de cada aplicação embutir código de rede (descoberta, retentativa, criptografia, métricas), a plataforma intercepta ou intermedia as conexões e aplica essas funções de modo uniforme, sem mudar o código de negócio.

Dois planos:

- **Plano de dados**: os proxies que efetivamente recebem, inspecionam e encaminham cada requisição ou conexão. Estão no caminho crítico de toda chamada. Aplicam roteamento, balanceamento, criptografia mútua, autorização local, limites, retentativas e emitem telemetria.
- **Plano de controle**: serviços que **não** tocam o tráfego. Mantêm o modelo de serviços (descoberta), traduzem política e regras de roteamento de alto nível em configuração de proxy e a distribuem, e atuam como autoridade certificadora que emite e rotaciona certificados de identidade de carga de trabalho. Ele é um configurador, não um intermediário.

Consequência central: o plano de dados deve continuar funcionando com a última configuração conhecida quando o plano de controle estiver indisponível. A indisponibilidade do plano de controle impede mudanças, emissão de novos certificados e registro de novas instâncias, mas não deve derrubar de imediato o tráfego em curso. Com criptografia mútua exigida, essa tolerância tem prazo: dura no máximo a validade restante dos certificados já emitidos e vale só para instâncias existentes, porque instância nova não recebe certificado.

### Origem do problema

Cada geração de sistemas distribuídos reabsorveu preocupações de rede na aplicação: com muitos serviços pequenos, descoberta, tolerância a falhas e métricas voltaram para o código, normalmente como bibliotecas por linguagem. Isso exige integração em cada serviço, restringe linguagens e plataformas e torna a governança de versões cara (corrigir uma falha numa biblioteca exige reimplantar toda a frota). A malha é a resposta arquitetural: processo auxiliar acoplado (padrão auxiliar de lado, *sidecar*) mais coordenação central.

### Modelos de implantação do plano de dados

| Modelo | Onde roda o proxy | Interceptação | Pontos fortes | Pontos fracos |
|---|---|---|---|---|
| **Proxy acoplado por instância** | Um proxy L4+L7 ao lado de cada instância de carga, no mesmo ambiente de agendamento | Redirecionamento transparente de rede no ambiente da instância | Isolamento por carga; falha ou atualização afeta uma instância; funções L7 completas em toda carga; maturidade | Custo de CPU e memória multiplicado pelo número de instâncias; dois saltos por chamada; ciclo de vida atado ao da aplicação (atualizar exige reciclar a carga); ordem de inicialização e término com a aplicação; mudança no desenho de agendamento |
| **Proxy por nó (compartilhado)** | Um agente de camada 4 por nó, mais proxies L7 **opcionais** em pontos separados (por serviço ou por escopo) | Redirecionamento no nó para o agente local, túnel autenticado entre nós | Custo fixo por nó; adoção em camadas (primeiro só criptografia e identidade L4, L7 apenas onde necessário); ciclo de vida do proxy independente da aplicação | Falha do agente afeta todas as cargas do nó (raio de explosão maior); isolamento de recursos e de segurança mais delicado em ambiente compartilhado; caminho L7 tem salto extra de rede; menos maduro |
| **Sem proxy (núcleo do sistema ou biblioteca)** | Lógica de rede no núcleo do sistema operacional (filtros de pacote programáveis no kernel) e/ou biblioteca na aplicação consumindo configuração do plano de controle | Kernel ou biblioteca no processo | Sem salto de proxy; menor latência e consumo | Kernel cobre bem L3/L4, pouco L7 rico; biblioteca reintroduz acoplamento por linguagem e versão; depende de versão do kernel e privilégio elevado |

Variação comum do modelo acoplado: o proxy é declarado como contêiner auxiliar com ciclo de vida próprio (sobe antes e termina depois da aplicação), o que atenua problemas de ordem de inicialização e término. Ver [Inicialização do processo, sinais e processo raiz](./09-inicializacao-do-processo-e-sinais.md) e [Desligamento gracioso](./11-desligamento-gracioso.md).

### Funções entregues

1. **Gestão de tráfego**: roteamento por cabeçalho, caminho ou peso, divisão percentual, espelhamento, injeção de falhas, deslocamento entre versões. A **estratégia** de entrega progressiva pertence a [Entrega contínua](../entrega-continua/); a malha fornece o mecanismo.
2. **Criptografia e autenticação mútua transparentes**: o proxy estabelece canal criptografado entre cargas e atesta a identidade de cada lado por certificado de curta duração. A aplicação fala texto puro com o proxy local. Modelo de identidade e autorização: [Identidade e acesso](../identidade-e-acesso/) e [Segurança por design](../seguranca-por-design/). Gestão de certificados em operação: [TLS e gestão de certificados](./20-tls-e-gestao-de-certificados.md).
3. **Política de comunicação**: quem pode falar com quem, por identidade, método e caminho. Controle em L4 (identidade e porta) ou L7 (método, rota, claim).
4. **Telemetria uniforme**: taxa de requisições, taxa de erro e latência (sinais dourados) por serviço e por rota, mais logs de acesso e mapa de dependências, sem instrumentar cada aplicação. Tracing e propagação de contexto continuam sendo da aplicação: [Observabilidade e operação](../observabilidade-e-operacao/).
5. **Resiliência no transporte**: timeout, retentativa, circuit breaker, limite de conexões, detecção de instâncias anômalas. Os **padrões** e seus limites estão em [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); a malha só os aplica de modo uniforme. O balanceamento em si: [Escalabilidade e performance](../escalabilidade-e-performance/).
6. **Descoberta e balanceamento no cliente**: o proxy conhece os destinos pelo plano de controle. Ver [Descoberta de serviços](./23-descoberta-de-servicos.md).

### O que a malha NÃO resolve

- Lógica de negócio e conteúdo das mensagens.
- Decidir o que responder ao usuário quando uma dependência está totalmente fora (degradação, valores padrão, fila): é decisão da aplicação.
- Instrumentação interna da aplicação (métricas de domínio, spans internos).
- Segurança fora do transporte: criptografia em repouso, autorização de dados por usuário, validação de entrada.
- Tráfego norte-sul de clientes externos: pertence a [Entrada de tráfego e borda](./22-entrada-de-trafego-e-borda.md) e ao [Gateway de API](./24-gateway-de-api.md).
- Comunicação assíncrona por mensageria: só parte das funções se aplica (criptografia e identidade na conexão com o broker), não semântica de entrega.
- Arquiteturas monolíticas ou com poucos serviços: não há tráfego leste-oeste suficiente para justificar a camada.

### Gateway de API e malha de serviços

São complementares, não substitutos. O gateway é **ponto de entrada** de clientes externos: autenticação do consumidor, cotas, transformação, produto de API, contrato público. A malha cuida da comunicação **interna** entre serviços: identidade de carga, política de comunicação, telemetria. Os dois usam proxy, e produtos convergem (o gateway pode ser um proxy da própria malha), mas as responsabilidades diferem: o gateway gerencia consumidores e contratos; a malha gerencia chamadas internas. Fronteira: tráfego que entra pela borda passa pelo gateway e, ao ingressar na malha, passa a ser sujeito às políticas internas. Ver [Gateway de API](./24-gateway-de-api.md) e [Proxies](./21-proxies-e-proxy-reverso.md).

### Malha entre agrupamentos (multi-cluster)

Estender a malha por vários agrupamentos de orquestração, regiões ou nuvens exige: raiz de confiança comum (ou federação de domínios de confiança) para que identidades sejam verificáveis entre agrupamentos; descoberta de serviços remotos; pontos de entrada dedicados (gateways leste-oeste) quando as redes não são roteáveis entre si; e roteamento por localidade (preferir zona e região locais, falhar para remota). Topologias: plano de controle único (compartilhado) ou um por agrupamento com troca de descoberta. Plano de controle por agrupamento limita o raio de explosão e é a escolha segura; compartilhado simplifica, mas cria dependência entre agrupamentos. Custo: tráfego entre zonas e regiões é cobrado e adiciona latência; o roteamento por localidade é função de custo tanto quanto de desempenho. Ver [Conectividade privada e tráfego de saída](./27-conectividade-privada-e-trafego-de-saida.md).

### Malha versus biblioteca na aplicação

| Aspecto | Malha | Biblioteca |
|---|---|---|
| Linguagens | Qualquer, inclusive binários legados | Uma implementação por linguagem; lacunas e divergências |
| Atualização | Troca de proxy, desacoplada da aplicação, mas exige reciclar cargas (modelo acoplado) | Reconstruir e reimplantar cada serviço |
| Custo de latência | Salto(s) de proxy local, serialização extra | Chamada em processo, sem salto |
| Custo de recursos | Proxy por instância ou por nó, mais plano de controle | Dentro do processo |
| Visibilidade de domínio | Só vê o que passa pela rede (cabeçalhos, status) | Acessa exceções, tipos e contexto da aplicação |
| Complexidade operacional | Camada nova a operar, depurar e atualizar | Dependência de código mantida pelos times |
| Governança | Política central aplicada sem negociação com cada time | Convenção e revisão de código |
| Falha | Modos de falha de infraestrutura | Bugs de biblioteca em cada processo |

## Regras

1. **DEVE** justificar a malha por problema concreto e mensurável (exigência de criptografia e identidade entre todas as cargas, política de comunicação por identidade, telemetria uniforme faltante, frota poliglota, gestão de tráfego sem mexer no código), antes de adotá-la. Porque: a malha troca complexidade da aplicação por complexidade de plataforma; sem problema que a pague, é só custo.
2. **DEVE** tratar o plano de dados como parte do caminho crítico de todo pedido, dimensionar seu orçamento de latência e recursos e medi-los em carga realista antes de generalizar. Porque: cada chamada atravessa pelo menos dois proxies (origem e destino) no modelo acoplado, e o custo cresce com o número de instâncias.
3. **DEVE** garantir que o plano de dados continue operando com a última configuração quando o plano de controle estiver fora, e testar isso em ambiente de teste, por tempo maior que o intervalo de rotação dos certificados e criando uma instância nova durante a queda. Registrar por quanto tempo a malha aguenta: a menor validade restante da frota. Porque: dependência síncrona do plano de controle por chamada transformaria um configurador em ponto único de falha.
4. **DEVE** operar o plano de controle em alta disponibilidade (múltiplas réplicas, espalhadas por nós e zonas) e tratar o componente que injeta proxies nas cargas como crítico para agendamento. Porque: se a injeção falha com política de rejeição, nenhuma carga nova sobe; se a política for permissiva, cargas sobem sem proxy e sem proteção.
5. **DEVE** planejar a validade e a rotação de certificados de identidade e a raiz de confiança (quem a guarda, como roda, alerta pelo menor tempo restante da frota). Renovar cedo o bastante para que a validade restante cubra o tempo de recuperar o plano de controle. Porque: expiração de certificado intermediário ou raiz derruba a comunicação criptografada de toda a malha de uma vez.
6. **DEVE** adotar de forma incremental: instalar sem efeito, incluir cargas por escopo (um grupo de cargas por vez), começar em modo permissivo (aceita texto puro e criptografado), observar, e só então exigir criptografia e aplicar política restritiva. Porque: ativar tudo e de uma vez produz quebras de difícil diagnóstico.
7. **DEVE** limitar o escopo de configuração enviada a cada proxy às dependências que ele realmente usa. Porque: por padrão cada proxy recebe configuração de todos os serviços da malha, e memória do proxy e carga do plano de controle crescem com esse volume.
8. **DEVE** atualizar o plano de controle por versões paralelas (nova revisão ao lado da antiga), migrar cargas por escopo, validar e só então remover a antiga, com rollback ensaiado. Porque: atualização no lugar não oferece volta segura; proxies já injetados só mudam quando a carga é reciclada, então a malha convive com várias versões de proxy.
9. **DEVE** declarar pelo menos limites de recursos, verificações de saúde e comportamento de término do proxy acoplado junto com a carga, e coordenar o término do proxy com o da aplicação (proxy encerra por último, aplicação espera o proxy iniciar). Porque: aplicação que inicia antes do proxy falha nas primeiras chamadas; proxy que termina antes recusa as conexões de drenagem. Ver [Verificações de saúde e prontidão](./10-verificacoes-de-saude-e-prontidao.md).
10. **DEVE** definir um único dono para timeout, retentativa e circuit breaker de cada chamada (aplicação **ou** malha), documentado. Porque: retentativas empilhadas em duas camadas multiplicam carga em falhas parciais (retentativa em cascata) e timeouts desencontrados geram erros enganosos.
11. **DEVERIA** começar pelas funções de menor risco e maior retorno (telemetria L4/L7 e criptografia mútua) e adiar roteamento sofisticado e injeção de falhas. Porque: cada função ativada amplia superfície de erro de configuração.
12. **DEVERIA** versionar toda configuração da malha como código, revisar por pedido de mudança e validar antes da aplicação (verificação estática e simulação). Porque: erro de roteamento ou de política afeta a comunicação de todos os serviços que o regra alcança. Ver [Infraestrutura como código](./15-infraestrutura-como-codigo.md).
13. **DEVERIA** preferir o modelo em camadas (L4 por nó, L7 só onde precisa) quando a necessidade dominante for criptografia e identidade, e o modelo acoplado quando houver necessidade L7 ampla e isolamento forte por carga. Porque: o custo de L7 em todo lugar é raramente necessário.
14. **DEVERIA** exportar métricas do próprio plano de dados e de controle (latência de propagação de configuração, rejeições de configuração, erros de certificado, menor validade restante entre os certificados em uso, versões de proxy em uso) e alarmar sobre elas. Porque: a malha falha de modos próprios que a aplicação não vê.
15. **EVITAR** colocar lógica de negócio, transformação de payload complexa ou extensão pesada no proxy. Porque: acopla regra de negócio ao ciclo de vida da infraestrutura e consome CPU do caminho crítico.
16. **EVITAR** malha em ambiente sem automação de implantação e atualização em massa de proxies. Porque: operar centenas ou milhares de proxies à mão é inviável; o retorno cai muito fora de plataformas de orquestração.
17. **EVITAR** tratar a malha como substituta de segmentação de rede, de gateway de API ou de resiliência na aplicação. Porque: ela é uma camada complementar; ver [Segmentação de rede](./26-segmentacao-de-rede.md).
18. **EVITAR** escolher a malha por modismo ou para "ficar pronto" para uma escala que não existe. Porque: custo operacional imediato, benefício hipotético.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos serviços (menos de algumas dezenas), uma ou duas linguagens, requisitos de criptografia atendidos pela plataforma de rede | Não adote malha; use biblioteca padronizada e recursos da plataforma | Avalie malha quando a dor for mensurável |
| Exigência de criptografia e identidade entre todas as cargas, incluindo legadas e poliglotas | Malha (preferir modelo em camadas se L7 não for necessário) | Criptografia na rede da plataforma ou na biblioteca |
| Só precisa de criptografia em trânsito e filtragem simples por rede | Rede da plataforma, política de rede, criptografia na camada de rede | Malha se precisar de identidade por carga e política L7 |
| Precisa de política L7 (método, rota), divisão de tráfego, telemetria por rota em toda a frota | Malha com proxy L7 | Biblioteca ou gateway por serviço |
| Orçamento de latência muito apertado ou cargas de altíssima taxa | Medir; preferir modelo sem proxy ou em camadas; ou isolar essas cargas fora da malha | Modelo acoplado com ajuste de recursos |
| Frota monolíngue com biblioteca madura e disciplina de atualização | Manter biblioteca; reavalie se a divergência de versões aparecer | Malha |
| Muitas cargas, densidade alta por nó, custo de memória de proxy por instância dói | Modelo por nó com L7 opcional | Modelo acoplado |
| Isolamento forte entre cargas e raio de falha pequeno é prioridade | Proxy acoplado por instância | Modelo por nó, com proteções adicionais |
| Cargas fora do orquestrador (máquinas virtuais, legado) precisam participar | Malha com suporte a cargas externas (agente na máquina) | Gateway entre o legado e a malha |
| Vários agrupamentos ou regiões com chamadas entre si | Malha multi-cluster com raiz de confiança comum e plano de controle por agrupamento | Gateway de API ou conectividade privada entre agrupamentos |
| Tráfego de clientes externos | Gateway de API e borda, depois malha internamente | — |
| Equipe de plataforma inexistente ou muito pequena | Adiar; considerar serviço gerenciado de malha | Montar capacidade de operação antes |
| Tráfego predominantemente assíncrono por broker | Malha só para criptografia e identidade na conexão, se necessário | Segurança nativa do broker |

> Nota (posição minoritária): parte da comunidade defende modelos sem proxy (biblioteca com plano de controle, ou lógica no kernel) como destino final, por eliminarem o salto e o custo por instância. A posição dominante em 2026 é: proxy acoplado continua a opção mais completa e madura; modelo em camadas por nó é a alternativa crescente quando L4 basta; modelo sem proxy fica restrito a casos de latência crítica ou a ecossistemas de linguagem única.

> Nota (posição minoritária): fornecedores de malha enfatizam que o ganho organizacional (a equipe de plataforma aplica segurança e telemetria sem negociar com cada time) já justifica a adoção. Isso vale apenas quando há muitos times e serviços; em organização pequena o mesmo ganho é obtido por biblioteca padrão.

## Checklist

**Ao planejar**

- [ ] O problema que a malha resolve está escrito e é medido (cobertura de criptografia, tempo para aplicar uma correção de política, percentual de serviços sem telemetria).
- [ ] Alternativas avaliadas: biblioteca padronizada, rede da plataforma, gateway, política de rede.
- [ ] Modelo de implantação escolhido por critério (função L7 necessária, densidade, isolamento, maturidade) e orçamento de latência e recursos definido.
- [ ] Teste de carga com perfil real mediu latência de cauda, CPU e memória por proxy com e sem malha.
- [ ] Plano de controle em alta disponibilidade, com política de injeção definida e testada.
- [ ] Raiz de confiança, validade e rotação de certificados definidas; dono e alerta de expiração.
- [ ] Plano de adoção por etapas: escopo piloto, modo permissivo, métricas de sucesso, critério para endurecer e para voltar atrás.
- [ ] Estratégia de atualização por versões paralelas e rollback ensaiada.
- [ ] Decisão registrada de quem é dono de timeout, retentativa e circuit breaker por chamada.
- [ ] Cargas incompatíveis (portas especiais, protocolos não suportados, latência crítica) identificadas e tratadas por exceção explícita.
- [ ] Capacidade de operação existe (equipe, runbooks, diagnóstico de proxy, acesso aos logs do proxy).

**Ao revisar**

- [ ] Toda carga relevante tem proxy ou cobertura do agente de nó; nenhuma está fora da malha por acidente.
- [ ] Criptografia exigida (modo estrito) onde a política diz, sem exceções esquecidas em modo permissivo.
- [ ] Configuração de cada proxy tem escopo limitado às suas dependências.
- [ ] Proxy acoplado tem recursos reservados e limitados, saúde, ordem de inicialização e término tratadas.
- [ ] Sem retentativa em duas camadas para a mesma chamada; timeouts coerentes de ponta a ponta.
- [ ] Mapa de versões de proxy em uso; nenhuma versão fora de suporte ou com falha de segurança conhecida.
- [ ] Plano de controle testado sob falha (parado, lento, rede particionada) e o tráfego continuou.
- [ ] Alarmes para expiração de certificado, rejeição de configuração e atraso de propagação.
- [ ] Mudanças de configuração da malha passam por revisão e validação automatizada.
- [ ] Custo medido (CPU, memória, tráfego entre zonas) e comparado ao orçamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Malha adotada com 5 serviços de uma só linguagem | Remover; usar biblioteca padrão e rede da plataforma |
| Latência de cauda sobe após ativar a malha e ninguém mediu antes | Medir antes e depois; revisar número de saltos, filtros de telemetria, threads do proxy; considerar modelo em camadas |
| Memória dos proxies cresce com o número de serviços na malha | Limitar o escopo da configuração por carga |
| Aplicação falha nos primeiros segundos após subir | Garantir que a aplicação espere o proxy (ordem de inicialização) |
| Conexões cortadas durante o término da carga | Coordenar término: proxy continua vivo enquanto a aplicação drena; ajustar período de graça |
| Retentativas somadas na aplicação e na malha disparam carga em falha parcial | Escolher um dono; desligar a outra camada; limitar orçamento de retentativas |
| Todas as cargas falham ao mesmo tempo ao expirar certificado | Rotação automatizada, alerta antecipado, ensaio de rotação da raiz |
| Cargas novas sobem sem proxy e ficam sem proteção | Política de injeção rejeitando (com injetor em HA) e verificação contínua de cobertura |
| Criptografia "ligada" mas aceitando texto puro indefinidamente | Medir tráfego em texto puro e passar para modo estrito por escopo com prazo |
| Atualização no lugar do plano de controle derruba tráfego sem volta | Versões paralelas, migração por escopo, rollback ensaiado |
| Plano de controle único compartilhado entre agrupamentos cai e afeta todos | Plano de controle por agrupamento; falha isolada |
| Lógica de negócio e transformação pesada em extensões do proxy | Mover para a aplicação ou serviço dedicado |
| Equipe depura erro de rede sem saber se a causa é aplicação, proxy ou configuração | Documentar o caminho de uma chamada, ter painel por salto, ferramentas de inspeção do proxy |
| Malha usada como gateway de API para clientes externos | Separar: gateway na borda, malha internamente |
| Proxy sem limites de recursos disputa CPU com a aplicação (vizinho barulhento) | Reservas e limites para o proxy; ver [Gestão de recursos do processo](./07-gestao-de-recursos-do-processo.md) |
| Cargas fora do orquestrador ficam sem identidade e viram brecha | Agente na máquina, ou gateway com política explícita |
| Adotar a malha "para a segurança" e deixar de segmentar a rede | Manter segmentação e política de rede como defesa em profundidade |

## Exemplo agnóstico

Pseudocódigo de uma adoção incremental com decisão por métrica, em dois planos.

```
# Plano de controle (configurador): mantém o modelo de serviços e distribui configuração
controlPlane:
  replicas: 3, espalhadas por >= 3 nós e >= 2 zonas
  ca: raiz offline; intermediária com validade 1 ano; certificado de carga com validade 24 h, rotação automática a cada 12 h
  injecao: ao agendar carga marcada, adiciona proxy à carga
           falha do injetor => agendamento rejeita (injetor em HA)
  versoes: revisao "r1" ativa; "r2" instalada ao lado; cargas escolhem pela marca do escopo

# Plano de dados (proxies): atende cada chamada
proxy.aoReceberChamadaDeSaida(chamada):
  destino = tabelaDeDescoberta.resolver(chamada.servico)      # vem do plano de controle, em cache local
  se politica.proibe(chamada.origem.identidade, destino, chamada.metodo): rejeitar 403
  canal = abrirCanalCriptografado(destino, identidadeLocal)   # certificado de carga
  resposta = enviar(canal, chamada, timeout = politica.timeout(destino))
  registrarMetricas(origem, destino, status, latencia)
  devolver resposta

# se o plano de controle cair: proxies seguem com a última tabela enquanto o certificado valer
# renovando a cada 12 h, a primeira instância expira de 12 a 24 h depois da queda
# instância nova não recebe certificado e não entra na malha; endereço de destino fica desatualizado
# teste: queda de mais de 12 h com criação de instância; alarme: menor validade restante < 12 h

# Adoção por etapas
etapa 0: instalar plano de controle; nenhuma carga incluída
etapa 1: incluir escopo piloto; modo permissivo; apenas telemetria
         critério para avançar: sobrecarga de latência p99 <= X ms; erros inalterados
etapa 2: criptografia mútua em modo permissivo; medir percentual de tráfego ainda em texto puro
etapa 3: exigir criptografia estrita no escopo; política de comunicação "negar por padrão" + permissões explícitas
etapa 4: repetir para o próximo escopo; só então roteamento avançado (divisão de tráfego, falhas injetadas)
rollback: remover a marca do escopo e reciclar as cargas; tráfego volta ao caminho direto
```

Orçamento de custo (ordem de grandeza, a validar em teste de carga próprio): custo por instância do proxy acoplado ≈ fração de núcleo e dezenas de MB; custo por nó do agente L4 ≈ ordem de grandeza menor por carga; proxy L7 compartilhado entre os dois. O número a levar para a decisão é o medido na carga real.

## Referências

**Livros**

- Christian Posta, Rinor Maloku, *Istio in Action*, Manning, 2022 — https://www.manning.com/books/istio-in-action — embasa: por que e quando usar malha, papel do proxy de dados, entrada norte-sul, roteamento, resiliência de rede, telemetria, segurança por padrão, cargas legadas em máquinas virtuais, multi-cluster (a página oficial foi aberta e descreve o conteúdo; o texto dos capítulos não foi aberto: citado por conhecimento consolidado, caps. 1, 6 a 9 e 11 a 13; as regras de custo e falha estão confirmadas pelas fontes abertas abaixo)
- Sam Newman, *Building Microservices*, 2ª ed., O'Reilly, 2021, cap. sobre comunicação entre serviços e malha (não aberto: citado por conhecimento consolidado, cap. 5 e 11; confirmado pelas fontes abertas abaixo) — embasa: malha versus biblioteca, custo de acoplar infraestrutura à comunicação

**Artigos/papers**

- Brendan Burns, David Oppenheimer, *Design patterns for container-based distributed systems*, HotCloud 2016 — https://files.usenix.org/s3fs-public/cdn/hotcloud16_burns.pdf — embasa: padrões de auxiliar acoplado (*sidecar*), embaixador e adaptador; benefícios de separar em contêiner (unidade de contabilidade de recursos, empacotamento, reuso, contenção de falha, implantação)

**Blogs**

- Phil Calçado, *Pattern: Service Mesh* — https://philcalcado.com/2017/08/03/pattern_service_mesh.html — embasa: evolução de rede básica a bibliotecas e a proxies auxiliares, definição de malha, plano de dados e de controle, problemas resolvidos, mudança de custo para a plataforma
- William Morgan (Buoyant), *The Service Mesh Manifesto / What's a service mesh? And why do I need one?* — https://buoyant.io/service-mesh-manifesto — embasa: o que a malha resolve e o que não resolve, custos de latência, recursos e operação, retorno pior fora de orquestrador (texto de fornecedor de uma malha; afirmações de benchmark devem ser verificadas de modo independente)

**Sites/guias de referência**

- Documentação do Istio, *Architecture* — https://istio.io/latest/docs/ops/deployment/architecture/ — embasa: plano de dados com proxy acoplado, plano de controle como configurador e autoridade certificadora, funções
- Documentação do Istio, *Ambient mode overview* — https://istio.io/latest/docs/ambient/overview/ — embasa: modelo por nó em camadas (L4 por nó, L7 opcional), adoção incremental, convivência com o modelo acoplado
- Documentação do Istio, *Ambient data plane* — https://istio.io/latest/docs/ambient/architecture/data-plane/ — embasa: agente de nó, túnel autenticado, proxy L7 opcional, interoperação entre modelos
- Documentação do Istio, *Performance and scalability* — https://istio.io/latest/docs/ops/deployment/performance-and-scalability/ — embasa: ordem de grandeza de CPU e memória por proxy acoplado, de nó e L7; escopo de configuração; escala do plano de controle
- Documentação do Istio, *Canary upgrades* — https://istio.io/latest/docs/setup/upgrade/canary/ — embasa: atualização por revisões paralelas, migração por escopo, rollback, proxies só atualizam ao reciclar a carga
- Documentação do Linkerd, *Architecture* — https://linkerd.io/2.16/reference/architecture/ — embasa: componentes do plano de controle (descoberta, identidade, injetor), proxy por carga, interceptação por redirecionamento de rede
- Documentação do Linkerd, *Features* — https://linkerd.io/2.16/features/ — embasa: lista de funções (mTLS automático, retentativas, divisão de tráfego, política de autorização, multi-cluster)
- Documentação do Linkerd, *High availability* — https://linkerd.io/2.16/features/ha/ — embasa: alta disponibilidade do plano de controle, injetor como ponto crítico, política de falha do webhook
- CNCF Cloud Native Glossary, *Service Mesh* — https://glossary.cncf.io/service-mesh/ — embasa: definição, modelo com proxy acoplado e modelo sem proxy via kernel
