---
assunto: infraestrutura-e-runtime
topico: descoberta-de-servicos
resumo: "Como um chamador encontra instâncias efêmeras: modelos de descoberta, registro e seus modos de preenchimento, defasagem, indisponibilidade do registro, nomenclatura e descoberta entre agrupamentos."
quando_ler: "ao projetar como serviços se localizam entre si, ao escolher entre descoberta nativa da plataforma e registro dedicado, ou ao dividir serviços entre agrupamentos, redes ou ambientes"
relacionados: [infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/26-segmentacao-de-rede, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance]
---
# Descoberta de serviços

## Conceitos

**Problema.** Em ambientes elásticos, instâncias nascem, morrem e mudam de endereço o tempo todo (autoescalonamento, reagendamento, atualização contínua). Endereço fixo em configuração deixa de funcionar. Descoberta de serviços é o mecanismo que traduz uma identidade estável (o nome lógico do serviço) no conjunto atual de endereços alcançáveis e aptos a atender.

**Peças.**

- **Nome lógico**: identidade estável do serviço, escolhida por quem o projeta e usada por quem o chama.
- **Registro de serviços**: base que mantém, para cada nome, as instâncias vivas, seus endereços, portas e metadados (versão, zona, estado). É um componente crítico: precisa estar altamente disponível e atualizado.
- **Registrante**: quem escreve no registro (a própria instância, um agente terceiro ou a plataforma).
- **Consumidor da descoberta**: quem lê o registro (o cliente da chamada ou um roteador intermediário).

**Dois modelos de leitura.**

- **Descoberta no lado do cliente**: o cliente consulta o registro, escolhe uma instância e a chama diretamente. Menos saltos de rede e menos componentes móveis; em troca, o cliente fica acoplado ao registro e a lógica precisa existir em cada linguagem e framework usados (normalmente embutida em uma biblioteca comum ou em um agente local).
- **Descoberta no lado do servidor**: o cliente chama um endereço estável de um roteador ou balanceador; ele consulta o registro (muitas vezes embutido nele) e encaminha. O cliente fica simples e agnóstico; em troca há um salto a mais e um componente a manter replicado, a menos que a plataforma o forneça. O roteador precisa entender o protocolo usado (ou operar na camada de transporte).

**Três modos de registro.**

- **Autorregistro**: a instância se registra ao subir, renova periodicamente um lease (batimento) e se remove ao encerrar. Vantagem: a instância conhece o próprio estado e pode publicar estados ricos (iniciando, disponível, drenando). Desvantagens: acopla o serviço ao registro e replica a lógica por linguagem; uma instância viva mas incapaz de atender raramente tem autoconsciência para se desregistrar.
- **Registro por terceiro**: um registrador separado observa o ciclo de vida das instâncias e escreve no registro. O serviço não conhece o registro. O registrador só enxerga o que consegue observar (processo rodando não significa apto a atender), então precisa de verificação de saúde ativa; e é mais um componente crítico se não fizer parte da infraestrutura.
- **Pela plataforma**: o orquestrador é registrador e registro ao mesmo tempo. Instâncias entram no conjunto de destinos quando seu rótulo casa com o seletor do serviço e a verificação de prontidão passa; saem ao falhar a prontidão ou ao iniciar o desligamento. É o registro por terceiro com a integração mais forte e o menor custo operacional.

**Endereço virtual estável versus nomes que resolvem para instâncias.**

- *Endereço virtual estável*: o nome resolve para um único endereço que não muda; um mecanismo de encaminhamento da plataforma distribui entre as instâncias reais. O cliente não vê a mudança de instâncias, nem cacheia endereço obsoleto de instância; o custo é o ponto de encaminhamento (que também é o lugar onde se faz o balanceamento).
- *Nome que resolve para o conjunto de instâncias* (variante "sem endereço virtual"): a resposta do sistema de nomes traz os endereços individuais; o cliente escolhe. Necessário quando o cliente precisa conhecer cada instância (cargas com estado, particionamento, afinidade, conexões longas distribuídas por conta do cliente). Sujeito ao cache de nomes (ver "Defasagem").
- *Consulta direta à API do registro*: o cliente assina mudanças e mantém lista local viva. Menos defasagem que cache por tempo de vida, mais acoplamento.

**Defasagem (staleness).** Qualquer visão do registro está atrasada em relação à realidade. Fontes de atraso somadas: detecção da morte (tempo até o lease expirar ou a verificação falhar), propagação entre réplicas do registro, propagação até o consumidor (cache, assinatura, proxy local). Esse total é a janela em que chamadas podem ir a instâncias mortas. O projeto deve **assumir** a janela e mitigá-la no chamador, não tentar eliminá-la.

**Consistência do registro.** Descoberta tolera dados ligeiramente antigos bem melhor do que tolera indisponibilidade: sem resposta, nenhuma chamada acontece; com resposta antiga, quase todas acertam, e as que nem chegam a abrir conexão falham rápido e podem ser repetidas. Por isso as implementações dominantes privilegiam disponibilidade (leituras podem ser respondidas por qualquer réplica, mesmo sem líder) e oferecem leitura forte apenas como opção. Os detalhes de replicação e consenso estão em [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/).

**Escopo.** Este tópico não explica algoritmos de escolha de instância ([../escalabilidade-e-performance/](../escalabilidade-e-performance/)), associação ao grupo por protocolos epidêmicos nem consenso ([../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/)), detecção de falhas e failover ([../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/)), a malha de serviços ([./25-malha-de-servicos.md](./25-malha-de-servicos.md)) nem a mecânica de resolução de nomes ([./19-dns.md](./19-dns.md)).

## Regras

1. **DEVE** usar nomes lógicos estáveis nas chamadas entre serviços, nunca endereços ou portas fixas em configuração. Porque: endereços de instância são efêmeros por definição.
2. **DEVE** preferir a descoberta nativa da plataforma de execução quando ela existe e atende ao escopo (um agrupamento, um ambiente). Porque: é registro, registrador e roteamento prontos, sem componente extra para tornar altamente disponível.
3. **DEVE** só admitir uma instância no registro quando ela está apta a atender, e retirá-la antes de parar de atender. Porque: registrar na criação do processo manda tráfego a quem ainda carrega dependências, e remover só na morte manda tráfego a quem já recusa conexões. Ver [./10-verificacoes-de-saude-e-prontidao.md](./10-verificacoes-de-saude-e-prontidao.md) e [./11-desligamento-gracioso.md](./11-desligamento-gracioso.md).
4. **DEVE** garantir remoção de instâncias mortas por mecanismo independente da cooperação da instância (lease com expiração, verificação ativa ou observação do ciclo de vida pela plataforma). Porque: instância que morre abruptamente não executa a rotina de desregistro.
5. **DEVE** retirar a instância do registro no início do desligamento e continuar atendendo durante o intervalo de propagação (propagação mais consulta do consumidor) antes de encerrar. Porque: chamadores ainda a enxergarão por um tempo após a remoção.
6. **DEVE** projetar o chamador para tolerar endereço obsoleto: timeout curto de conexão, remoção local da instância que falhou e nova tentativa em outra instância **somente** quando a conexão não chegou a ser estabelecida ou quando a operação é idempotente, com limite e orçamento definidos em [retentativas](../resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md). Porque: a defasagem é inevitável; mas tempo esgotado depois do envio é resultado desconhecido, e repetir pode duplicar o efeito.
7. **DEVE** manter cópia local do último estado conhecido no consumidor e continuar usando-a quando o registro estiver indisponível. Porque: a falha do registro não pode derrubar chamadas entre serviços que já estavam funcionando.
8. **DEVE** definir limite de atualização e de reinício em frio: o consumidor que sobe com o registro fora do ar precisa de lista inicial (semente) ou de falha explícita, não de lista vazia silenciosa. Porque: cache só protege quem já tinha estado.
9. **DEVE** tratar o registro como componente crítico: replicado, em endereços conhecidos e estáveis, com acesso de escrita restrito e autenticado. Porque: quem escreve no registro redireciona todo o tráfego.
10. **DEVE** escopar a descoberta por ambiente (produção, homologação) e impedir que nomes de um ambiente resolvam instâncias de outro. Porque: vazamento entre ambientes envia tráfego real a sistemas de teste e vice-versa. Ver [./14-ambientes-e-paridade.md](./14-ambientes-e-paridade.md).
11. **DEVERIA** publicar metadados no registro (versão, zona, capacidade, estado) apenas se houver consumidor que os use para decidir. Porque: cada atributo extra aumenta a taxa de escrita e o acoplamento.
12. **DEVERIA** priorizar instâncias da mesma zona de disponibilidade e usar outras como reserva. Porque: reduz latência, custo de tráfego entre zonas e raio de impacto.
13. **DEVERIA** usar o registro apenas para localizar, não para configuração arbitrária ou coordenação de negócio. Porque: confunde papéis, sobrecarrega a base crítica e cria dependência de latência alta.
14. **DEVERIA** padronizar uma única biblioteca ou agente de descoberta por linguagem, mantido pela equipe de plataforma. Porque: descoberta no lado do cliente replicada por equipe vira inconsistência (cache, nova tentativa, remoção).
15. **EVITAR** o autorregistro como único mecanismo de saída quando a instância pode ficar viva e doente. Porque: ela precisa ser removida por observação externa.
16. **EVITAR** modo de preservação que bloqueia a expiração de leases sem limite e sem sinalização. Porque: durante queda em massa o registro entrega instâncias inexistentes; o chamador precisa saber que a visão pode estar parada (ver Decisões).
17. **EVITAR** cache de resposta de nomes com tempo de vida longo para instâncias efêmeras. Porque: clientes continuam a usar endereços de instâncias já removidas, e alguns clientes ignoram o tempo de vida.
18. **EVITAR** nomes que embutem localização física, versão ou ambiente do implantador (`servico-v2-host17`). Porque: o nome é contrato; mudar o nome quebra todos os chamadores. Versão e zona vão em metadados ou em um segundo nível controlado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todos os serviços rodam em uma plataforma de orquestração com descoberta embutida e o escopo é um agrupamento | Use a descoberta nativa (nome estável para o endereço virtual do serviço) | Avalie registro dedicado (linha abaixo) |
| Há cargas fora da plataforma (máquinas virtuais, legado, mais de uma plataforma) ou vários agrupamentos/regiões que precisam de uma visão única | Registro dedicado com agente local ou verificação de saúde, ou federação de registros por agrupamento | Fique com o nativo e exponha serviços de fora por entradas explícitas |
| Muitas linguagens, equipes sem biblioteca comum, clientes que não controlamos | Descoberta no lado do servidor (roteador, endereço virtual) | Descoberta no lado do cliente, com biblioteca única |
| Latência por salto importa, cliente precisa de decisão própria (afinidade, hashing consistente) | Descoberta no lado do cliente, preferindo agente local sidecar/host | Lado do servidor |
| Carga com estado ou conexões longas onde o cliente deve escolher a réplica | Nome que resolve para as instâncias individuais (sem endereço virtual) e nomes estáveis por réplica | Endereço virtual estável |
| Quer evitar que o serviço conheça o registro | Registro por terceiro ou pela plataforma | Autorregistro (aceita acoplamento em troca de estado rico) |
| Instância pode subir mas não atender | Registro condicionado à prontidão verificada por quem observa | Autorregistro apenas após a própria checagem interna |
| Registro indisponível | Continuar com a cópia local do último estado; só falhar em consumidores sem estado local | Não trate indisponibilidade como lista vazia |
| Leitura do registro precisa ser fortemente consistente (raro: decisão de liderança, não de roteamento) | Leitura forte no caminho específico, aceitando latência e dependência do líder | Leitura permitida a qualquer réplica (padrão para roteamento) |
| Queda em massa suspeita (muitas instâncias param de renovar ao mesmo tempo) | Preferir pausar expirações com limite de tempo e alerta, e deixar o chamador tolerar endereços mortos | Expirar imediatamente (risco de esvaziar o registro por uma partição) |
| Serviço precisa ser alcançado de outro agrupamento ou rede | Exportar o serviço e importar no consumidor com mesmo nome (ver "Entre agrupamentos") ou expor por entrada de borda | Replicar registros manualmente (evitar) |
| Descoberta precisa de políticas de segurança, retentativas e telemetria uniformes entre todos os serviços | Considerar a malha de serviços ([./25-malha-de-servicos.md](./25-malha-de-servicos.md)) | Biblioteca ou agente simples |

> Nota (posição minoritária): parte das referências trata a descoberta no lado do cliente como padrão preferido por ser mais simples e ter menos saltos; a maioria das plataformas modernas, porém, entrega a descoberta no lado do servidor (endereço virtual) por baixo, e a posição dominante para quem já usa orquestração é aceitá-la. Outra posição minoritária mantém o autorregistro como padrão por permitir estados ricos; a leitura dominante o combina com verificação externa de prontidão.

### Entre agrupamentos, redes e ambientes

- **Mesmo nome, dois níveis de escopo.** Nomes curtos resolvem dentro do próprio escopo (agrupamento e espaço de nomes do chamador); referência a outro escopo exige nome qualificado. Isso evita captura acidental entre equipes, mas obriga a convenção explícita para chamadas entre escopos.
- **Exportar e importar.** Para um serviço em outro agrupamento, o produtor marca o serviço como exportado; um controlador cria no consumidor uma entrada de serviço importado, que agrega as instâncias de todos os agrupamentos participantes. O consumidor usa um nome do conjunto de agrupamentos, não o nome local. A premissa é "igualdade de espaço de nomes": um nome significa a mesma coisa em todos os agrupamentos do conjunto; conflitos (mesmo nome, configurações incompatíveis) precisam de regra de resolução definida de antemão.
- **Federação de registros.** Um registro por região ou datacenter, com consulta entre eles somente quando necessário (failover ou serviço global). Registro que replica entre regiões aumenta latência de escrita e acopla falhas; a divisão por região mantém cada região autônoma. Roteamento entre regiões costuma ficar no sistema de nomes global e na borda, não no registro.
- **Conectividade antes de nome.** Descobrir um endereço inalcançável é pior que não descobrir. Entre redes, planeje sobreposição de faixas de endereço, rotas e regras de segmentação ([./26-segmentacao-de-rede.md](./26-segmentacao-de-rede.md)) antes de compartilhar nomes.
- **Entrada explícita para o que está fora.** Para dependências externas ou legado sem registro, publique uma entrada que aponta para o endereço externo sob um nome interno estável; assim o chamador não muda quando a dependência migra.

## Checklist

**Ao planejar**

- [ ] Nome lógico de cada serviço definido, estável e independente de infraestrutura, versão e ambiente.
- [ ] Modelo de descoberta escolhido (cliente ou servidor) e justificado; descoberta nativa avaliada primeiro.
- [ ] Modo de registro definido (autorregistro, terceiro, plataforma) e quem remove a instância que está viva mas doente.
- [ ] Orçamento de defasagem calculado: detecção da morte + propagação entre réplicas + propagação até o consumidor.
- [ ] Sequência de entrada (prontidão antes de registrar) e de saída (retirada antes do encerramento e espera da propagação).
- [ ] Comportamento com registro indisponível definido: cache local, semente de reinício e alerta.
- [ ] Requisitos de alta disponibilidade, endereços estáveis e controle de escrita do registro definidos.
- [ ] Escopo de nomes entre ambientes, agrupamentos e redes decidido, incluindo conflitos.
- [ ] Clientes não controlados (parceiros, linguagens sem biblioteca) identificados para decidir o lado da descoberta.

**Ao revisar**

- [ ] Nenhum endereço, porta ou nome de instância fixo em configuração ou código de chamada.
- [ ] Chamador tem timeout de conexão curto, remoção local da instância que falhou e nova tentativa em outra só se nada foi enviado ou se a operação é idempotente.
- [ ] Instância sai do registro antes de parar de atender e permanece atendendo durante a propagação.
- [ ] Instância morta abruptamente deixa o registro dentro do orçamento (lease ou verificação independente).
- [ ] Teste com registro indisponível: chamadas existentes continuam; serviço novo falha de forma explícita.
- [ ] Teste de reinício em frio do consumidor com registro fora do ar.
- [ ] Respostas de nomes não são cacheadas além do limite aceito pelo orçamento.
- [ ] Escrita no registro exige identidade e é limitada ao serviço dono do nome.
- [ ] Metadados publicados têm consumidor real.
- [ ] Métricas: tamanho do registro por serviço, idade da última atualização, taxa de falha por instância descoberta, tempo de convergência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Efeito duplicado (cobrança, pedido) após queda de instância | O chamador repetiu depois do envio: só repetir se a conexão não abriu ou se a operação é idempotente |
| Endereços ou nomes de máquina em arquivos de configuração entre serviços | Nome lógico resolvido pela descoberta |
| Picos de erro de conexão a cada implantação ou redução de escala | Remover do registro antes de encerrar, esperar a propagação e drenar conexões |
| Instância "viva mas doente" continua recebendo tráfego | Registrar só com prontidão; remoção por verificação externa |
| Todas as chamadas falham quando o registro cai | Cópia local do último estado no consumidor |
| Consumidor reiniciado com registro fora do ar sobe sem destinos e falha em silêncio | Lista semente persistida ou falha explícita e nova tentativa |
| Registro esvazia durante partição de rede (muitas expirações de uma vez) | Pausa limitada de expiração com alerta, ou verificação ativa antes de remover |
| Registro único, sem réplicas, sem endereço estável | Replicar, fixar endereços e tratá-lo como crítico |
| Cada equipe implementa sua própria descoberta com regras de cache e nova tentativa diferentes | Biblioteca ou agente único mantido pela plataforma, ou descoberta no lado do servidor |
| Cliente cacheia resposta de nome por minutos e chama instâncias mortas | Reduzir o tempo de vida, usar endereço virtual ou ouvir mudanças |
| Nome contém versão ou ambiente do implantador | Nome estável; versão e zona como metadados |
| Registro usado como repositório de configuração ou fila de coordenação | Usar serviço de configuração ([./13-configuracao-em-runtime.md](./13-configuracao-em-runtime.md)) ou coordenação dedicada |
| Registro compartilhado entre produção e homologação | Um registro (ou escopo) por ambiente |
| Qualquer cliente escreve no registro | Escrita autenticada e restrita ao dono do nome |
| Registro dedicado adotado em ambiente que já traz descoberta nativa, sem necessidade de multiplataforma | Remover o componente extra e usar o nativo |
| Falha de entrada em outro agrupamento porque nome resolveu, mas a rota não existe | Planejar rotas e segmentação antes de publicar o nome |

## Exemplo agnóstico

Autorregistro com lease e consumidor que tolera defasagem e indisponibilidade do registro (pseudocódigo):

```
// --- lado da instância (autorregistro) ---
ao_iniciar():
    carregar_dependencias()
    se nao aguardar(prontidao_ok(), limite = prazo_de_partida): sair(1)   // só entra depois de estar apta
    se encerrando: retornar
    registro.registrar(nome="pagamentos", endereco=meu_ip, porta=meu_porta,
                       estado="disponivel", lease_ttl=30s)
    se encerrando: registro.remover(lease); retornar        // o sinal chegou durante o registro
    batimento = agendar_a_cada(10s):            // lease perdido (pausa longa): registrar de novo
        se registro.renovar(lease) = nao_encontrado e nao encerrando: registrar de novo

ao_receber_sinal_de_termino():
    encerrando = verdadeiro
    cancelar_e_aguardar(batimento, limite=2s)   // se já existe; senão uma renovação recoloca a instância na lista
    registro.remover(lease, limite=2s)          // se falhar, o lease vence sozinho
    dormir(propagacao + consulta)               // continua atendendo enquanto consumidores atualizam
    drenar_conexoes(limite = prazo_de_drenagem)
    encerrar()

// --- lado do registro ---
a_cada(5s):
    se renovacoes_recebidas < 85% do esperado e nao pausado_neste_episodio:   // partição suspeita
        pausar_expiracao_por(max=10min); alertar()                            // antes de remover
    se expiracao_pausada(): continuar
    para cada lease com ultima_renovacao < agora - lease_ttl:
        remover(lease)

// --- lado do consumidor (descoberta no cliente) ---
estado_local = { }            // nome -> lista de instancias, com carimbo de data
assinar(registro, mudancas -> estado_local.atualizar())   // ou consultar a cada N s

chamar(nome, requisicao, prazo):
    instancias = estado_local[nome] ou semente[nome]
    se vazio: falhar("sem destinos conhecidos")           // falha explícita
    tentadas = { }
    para tentativa em 1..2:                                // limite por requisição
        se restante(prazo) <= 0: parar
        se tentativa > 1 e nao orcamento_de_retentativa.consumir(): parar
        candidatas = instancias - tentadas - suspeitas
        se vazio: candidatas = instancias - tentadas       // todas suspeitas: tentar mesmo assim
        se vazio: parar
        i = escolher(candidatas); tentadas.incluir(i)      // algoritmo: outro tópico

        con = conectar(i, limite = min(200ms, restante(prazo)))
        se con falhou:                                     // nada foi enviado: repetir é seguro
            marcar_suspeita(i, por=30s); continuar         // remoção local imediata

        r = con.enviar_e_receber(requisicao, limite = min(limite_por_tentativa, restante(prazo)))
        se r é resposta: retornar r                        // inclusive erro da aplicação: a instância está viva
        se r é conexao_perdida: marcar_suspeita(i, por=30s)
        // tempo esgotado ou conexão perdida após o envio: a operação pode ter sido feita
        se nao requisicao.idempotente: falhar("resultado desconhecido")   // idempotente: repete com a mesma chave
    falhar("resultado desconhecido" se algo foi enviado, senão "destinos esgotados")

// registro indisponível: assinatura reconecta em segundo plano;
// estado_local continua sendo usado, com alerta se idade > limite.
```

Dois pontos que o esquema acima torna explícitos: (1) na morte abrupta, a defasagem é aproximadamente `lease_ttl` + varredura do registro + propagação + consulta do consumidor; na saída graciosa a remoção é explícita, e a espera no término cobre só propagação + consulta; (2) a defesa final contra endereço obsoleto está no consumidor (timeout curto de conexão, suspeita local e nova tentativa quando nada foi enviado), não no registro. Repetir depois do envio exige idempotência ([06](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md)), e a repetição fica em uma única camada da pilha.

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, capítulo sobre comunicação entre serviços (descoberta de serviços), complementado pelo catálogo de padrões do autor — https://microservices.io/book — embasa: o conjunto de padrões (cliente, servidor, registro, autorregistro, registro por terceiro) e sua organização. (Página do livro aberta; texto do capítulo não aberto: citado por conhecimento consolidado; a regra é confirmada pelas páginas de padrões do mesmo autor listadas em Sites.)
- Sam Newman, *Building Microservices*, 2ª edição, capítulo sobre comunicação entre microsserviços e DNS (não aberto: citado por conhecimento consolidado; página da editora devolveu acesso negado) — embasa: uso de nomes como endereço estável e limites do cache de nomes, confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- Mike Burrows, *The Chubby lock service for loosely-coupled distributed systems* (OSDI 2006) — https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf — embasa: serviço de nomes de alta disponibilidade usado como registro, cache de cliente com invalidação, sessões e batimentos (keepalive) como lease, e o problema de escolher tempo de vida de cache em nomes (carga e defasagem).

**Blogs**

- Chris Richardson, *Service Discovery in a Microservices Architecture* (blog do NGINX/F5) — https://www.f5.com/company/blog/nginx/service-discovery-in-a-microservices-architecture — embasa: descoberta no cliente versus no servidor, registro como base replicada e atualizada, autorregistro versus registro por terceiro, exemplos de registros e descoberta embutida na plataforma.

**Sites/guias de referência**

- microservices.io, Client-side Discovery — https://microservices.io/patterns/client-side-discovery.html — embasa: modelo, vantagens (menos saltos) e desvantagens (acoplamento ao registro, lógica por linguagem).
- microservices.io, Server-side Discovery — https://microservices.io/patterns/server-side-discovery.html — embasa: roteador em endereço conhecido, simplificação do cliente, salto adicional e necessidade de alta disponibilidade do roteador.
- microservices.io, Self Registration — https://microservices.io/patterns/self-registration.html — embasa: ciclo de registro, renovação e remoção; estados ricos; limite quando a instância está viva mas incapaz de atender.
- microservices.io, 3rd Party Registration — https://microservices.io/patterns/3rd-party-registration.html — embasa: registrador externo, verificação de saúde, conhecimento superficial do estado da instância.
- microservices.io, Service Registry — https://microservices.io/patterns/service-registry.html — embasa: registro como componente crítico de alta disponibilidade, endereços estáveis, cache do cliente que fica obsoleto quando o registro cai.
- Documentação do Kubernetes, Service — https://kubernetes.io/docs/concepts/services-networking/service/ — embasa: endereço virtual estável, seletor, controlador que mantém o conjunto de destinos, descoberta por API, serviço sem endereço virtual e serviço sem seletor.
- Documentação do Kubernetes, EndpointSlices — https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/ — embasa: condições de destino (pronto, em atendimento, em terminação), tratamento de destinos em terminação para evitar perda de tráfego e custo de propagação a todos os nós.
- Documentação do Kubernetes, DNS para Services e Pods — https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ — embasa: nomes qualificados por espaço de nomes, escopo de nomes curtos, resolução para conjunto de instâncias em serviço sem endereço virtual, registros de porta e presença de instâncias não prontas.
- Documentação do Kubernetes SIG Multicluster, Multi-Cluster Services API — https://multicluster.sigs.k8s.io/concepts/multicluster-services-api/ — embasa: exportação e importação de serviço entre agrupamentos e igualdade de espaço de nomes.
- Documentação do Consul, Service discovery — https://developer.hashicorp.com/consul/docs/concepts/service-discovery — embasa: catálogo como fonte única, registro com verificação de saúde, remoção de instâncias não saudáveis.
- Documentação do Consul, Consistency modes — https://developer.hashicorp.com/consul/api-docs/features/consistency — embasa: leitura permitida a qualquer réplica (defasagem sem limite garantido) versus leitura forte via líder, e a escolha por leitura defasada para consultas de nomes.
- Wiki do Eureka (Netflix), Eureka at a glance — https://github.com/Netflix/eureka/wiki/Eureka-at-a-glance — embasa: batimento/lease, cache no cliente que sobrevive à queda do registro, registro por região e uma réplica por zona.
- Wiki do Eureka (Netflix), Understanding Eureka Peer-to-Peer Communication — https://github.com/Netflix/eureka/wiki/Understanding-Eureka-Peer-to-Peer-Communication — embasa: priorização de disponibilidade, visões divergentes entre clientes, modo de preservação que suspende expirações e pode entregar instâncias inexistentes, e a recomendação de clientes resilientes.
