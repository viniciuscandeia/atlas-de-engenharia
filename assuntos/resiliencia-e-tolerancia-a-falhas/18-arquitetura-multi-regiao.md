---
assunto: resiliencia-e-tolerancia-a-falhas
topico: arquitetura-multi-regiao
resumo: Como distribuir um sistema por regiões geográficas (topologias, roteamento, afinidade, evacuação, capacidade de reserva, dependências globais, residência de dados) e como operar e testar o modelo.
quando_ler: ao decidir se o sistema precisa sobreviver à perda de uma região inteira, ao escolher entre ativo-passivo e ativo-ativo, ao desenhar roteamento por geografia ou ao atender exigência de residência de dados.
relacionados: [resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes, banco-de-dados/INDICE, sistemas-distribuidos-e-consistencia, multi-tenancy, infraestrutura-e-runtime, custo-e-eficiencia]
---
# Arquitetura multi-região

## Conceitos

**Região** é um conjunto de domínios de falha (zonas) em uma área geográfica, com separação lógica e física forte de outras regiões. Falhas de infraestrutura ou de serviço em uma região não deveriam causar falha correlacionada em outra. **Multi-região** é operar o mesmo sistema em duas ou mais regiões para obter um ou mais de três benefícios:

1. **Disponibilidade e continuidade**: tempo de recuperação limitado diante de um dano que atinge tudo o que está em uma região.
2. **Latência**: processar perto do usuário.
3. **Conformidade**: manter dados e processamento dentro de uma jurisdição.

Multi-região não é gratuito nem "mais disponibilidade por padrão". A maior parte dos sistemas atinge seus objetivos de resiliência com várias zonas em uma região (ver [15-redundancia-e-dominios-de-falha](./15-redundancia-e-dominios-de-falha.md)). Uma arquitetura multi-região mal construída pode reduzir a disponibilidade total, porque acrescenta partes móveis, replicação, roteamento e procedimentos que também falham.

### Topologias

| Topologia | Tráfego | Estado da região secundária | Tempo de recuperação típico | Complexidade |
|---|---|---|---|---|
| Backup e restauração | Só região primária | Apenas cópias de dados | Horas | Baixa |
| Núcleo mínimo ("luz piloto") | Só região primária | Dados replicados; computação desligada ou mínima | Dezenas de minutos a horas | Média-baixa |
| Espera aquecida | Só região primária | Versão reduzida e funcional, ligada | Minutos | Média |
| Ativo-passivo com capacidade plena | Só região primária | Réplica completa, ociosa | Minutos | Média |
| Ativo-ativo por partição de origem | Todas as regiões, cada usuário em sua região "dona" | Cada região é primária das suas partições e secundária das demais | Redirecionamento do tráfego das partições afetadas | Alta |
| Ativo-ativo com qualquer região atendendo qualquer usuário (nós geográficos intercambiáveis) | Todas | Todas as regiões leem e escrevem | Próximo de zero para leitura; depende do modelo de escrita | Muito alta |
| Unidades de implantação independentes por região ("carimbos") | Cada unidade atende um subconjunto fixo de usuários | Sem redundância entre regiões por si só | Usuários da unidade ficam sem serviço até migrar | Média |

Os tempos são ordens de grandeza; o RTO real só se conhece medindo (ver [19-recuperacao-de-desastre-rto-e-rpo](./19-recuperacao-de-desastre-rto-e-rpo.md)).

- **Ativo-passivo**: uma região recebe escritas; a outra segue por replicação assíncrona. Evita conflitos de escrita. O custo é RPO maior que zero, failover acionado por decisão e a dúvida permanente "a região de espera realmente funciona sob carga?".
- **Ativo-ativo, qualquer região atende qualquer usuário**: exige armazenamento de dados replicado em que toda região lê e escreve, convivência com defasagem de replicação e resolução de escritas concorrentes (tema de [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/)). Cada nó geográfico contém o que precisa para atender sem depender da camada de aplicação de outro.
- **Ativo-ativo por partição de origem**: cada usuário (ou locatário) tem uma **região de origem** que é a única autorizada a escrever seus dados. Todas as regiões recebem tráfego, mas a escrita de um usuário é encaminhada à região dona. É o meio-termo mais comum: elimina conflito multi-líder e preserva latência de leitura local. Se a região dona cai, as partições dela precisam ser promovidas em outra (decisão de failover por partição).
- **Unidades independentes (modelo celular em escala geográfica)**: cada unidade serve um subconjunto de usuários, com dados próprios. Dá isolamento e residência por construção, mas não dá redundância entre regiões sem trabalho adicional e mover usuários entre unidades é difícil. Pode ser combinada com o modelo de nós intercambiáveis: o componente que resolve "usuário → unidade" é, ele próprio, replicado em todas as regiões (ver [09-arquitetura-celular-e-reducao-do-raio-de-impacto](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md)).

### Roteamento geográfico do tráfego

Quatro mecanismos, combináveis:

- **Por nome (resolução de nomes)**: o servidor de nomes autoritativo responde com o endereço do ponto de entrada escolhido. Simples e anterior à conexão. Limitações: o servidor de nomes vê o resolvedor recursivo, não o usuário final (a extensão de sub-rede do cliente ajuda, mas não é universal); um resolvedor pode atender de um escritório a um continente inteiro; caches não podem ser invalidados remotamente, então o TTL precisa ser baixo, e mesmo assim alguns resolvedores o ignoram; o tamanho da resposta limita o número de endereços.
- **Por endereço compartilhado (anycast)**: o mesmo endereço é anunciado por várias localizações e a rede entrega ao ponto mais próximo no sentido topológico. A mudança de rota não depende de caches de nomes, então a convergência tende a ser mais rápida e previsível do que a troca de resposta de nomes. Proximidade de rede não é proximidade geográfica nem capacidade.
- **Por latência medida**: o roteador escolhe a região com menor latência observada para a rede de origem do cliente.
- **Por jurisdição (geolocalização com regra rígida)**: a regra não é "mais próximo", é "só esta região". Usado para residência de dados. Não pode falhar para outra jurisdição sem decisão explícita.

O melhor destino não é só o mais próximo: precisa ter capacidade livre e estar saudável. O roteador global deve receber saúde e capacidade das regiões (sinal de um plano de controle de tráfego), não apenas uma sondagem de disponibilidade.

### Afinidade e partição por região de origem

- **Afinidade de usuário** é a regra que fixa um usuário a uma região (por conta, locatário, contrato ou geografia de cadastro) para escrita. Sem afinidade, o ativo-ativo precisa de resolução de conflitos.
- A região de origem é **atributo do dado**, não do ponto de entrada. Um usuário em viagem entra pela região mais próxima, que encaminha a requisição à região dona (custo: latência extra, só nas escritas ou leituras exigentes).
- Para leitura de sua própria escrita após o redirecionamento, o cliente carrega um **marcador de versão/sessão** que a região de leitura respeita.

### Evacuação (drain) de uma região

**Evacuar** é retirar o tráfego de uma região inteira e redirecioná-lo para as outras, de forma deliberada, sem esperar a morte da região. Pontos que decidem se funciona:

- Serviços interdependentes não podem ser drenados em qualquer ordem: dependências e restrições de recurso (um serviço aguarda capacidade de outro) precisam estar codificadas, e a drenagem usa realimentação de saúde para respeitar essas restrições.
- A operação deve ser composta de primitivas reutilizáveis e paralelizar fontes de tráfego independentes; um procedimento manual e sequencial não atinge tempos aceitáveis.
- O retorno (restauração) é parte do procedimento, não um pós-escrito.
- A drenagem gradual reaproveita o mecanismo de saída graciosa: a unidade pede aos clientes que parem de enviar requisições novas, termina as em andamento e só então é encerrada.

### Capacidade de reserva

Com N regiões idênticas e a perda de uma, cada região restante precisa absorver 1/(N−1) do tráfego total em vez de 1/N. Em termos de provisionamento:

- N = 2: cada região deve suportar 100% do pico global (sobra de 100%).
- N = 3: cada região deve suportar 50% do pico global (utilização normal de até ~67% do que foi testado).
- N = 4: cada região deve suportar ~33% do pico global (utilização normal de até 75%).

Mais regiões reduzem a reserva ociosa por região, mas aumentam complexidade e superfície de falha. A capacidade útil é limitada pela instância mais carregada, não pela média; desbalanceamento interno exige margem adicional. A reserva deve existir **antes** da falha (ver [14-estabilidade-estatica-e-planos-de-controle-e-de-dados](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md)): depender de escalar sob demanda depende do plano de controle e das cotas justamente quando todas as regiões vizinhas também estão pedindo capacidade.

### Dependências e serviços globais

Uma dependência é **global** quando uma região a usa e ela está concentrada em outra (ou em um único lugar). Categorias:

- Serviços cujo plano de controle fica em uma única região e cujo plano de dados é distribuído (identidade, nomes, certificados, entrega de borda).
- Operações específicas com escopo global (criar recursos com nome único global, criar registros de nome).
- Endpoints "globais" hospedados em uma região, com versão regional equivalente.
- Serviços disponíveis em uma única região.

Um desses no caminho de **recuperação** (criar, alterar, emitir) anula a independência entre regiões: a região viva não consegue se reconfigurar porque o plano de controle está na região morta. A regra é: o plano de dados pode ser global; o plano de controle não pode estar no caminho do failover.

Outros candidatos a ponto único: o próprio serviço que decide o roteamento, o mapa usuário→região, o repositório de configuração/segredos/chaves, a pipeline de implantação, a observabilidade e os canais de comunicação da equipe de incidente.

### Residência de dados (visão de arquitetura)

Aqui só a ótica de arquitetura; obrigações legais estão em [../seguranca-por-design/](../seguranca-por-design/) e [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/).

- Classificar dados em **regionais** (fixos a uma jurisdição) e **globais** (sem restrição). A fronteira é uma decisão de modelagem, não de infraestrutura.
- Fixar **dados e processamento**: não basta armazenar na região; o processamento, os caches, índices de busca, logs, métricas, backups, filas e rastreamentos também carregam o dado.
- O sistema continua sendo **uma instalação**: mesma versão de código, mesmos contratos, implantação coordenada; só os dados regionais e o processamento deles são fixos. O que deve ser global (catálogo, configuração, identificadores) contém só dados sem restrição ou pseudonimizados de forma aceita.
- A região de origem do dado regional é a mesma da afinidade; failover entre jurisdições é **proibido por padrão**: a falha de uma região com dado fixo degrada o serviço dessa população em vez de levar os dados para fora. Quando a jurisdição tiver mais de uma região, o failover ocorre dentro dela.
- Chaves de criptografia seguem a mesma fixação.

### Operação e teste

Um mecanismo de failover não exercitado deve ser tratado como inexistente. Testar inclui: drenar tráfego de produção de uma região inteira e restaurá-lo (exercício rotineiro), carga real deslocada para medir gargalos de recursos, falha de dependências compartilhadas e retorno (failback). Cada exercício mede RTO e RPO reais e verifica se a capacidade de reserva realmente atende o pico.

## Regras

1. **DEVE** justificar multi-região por requisito explícito (RTO/RPO que várias zonas não atingem, jurisdição, latência) antes de adotá-la. Porque: o custo e a complexidade são altos e uma implementação incorreta pode reduzir a disponibilidade.
2. **DEVE** esgotar a resiliência de várias zonas na região antes de ir a multi-região. Porque: resolve a maior parte dos casos com muito menos complexidade.
3. **DEVE** escolher a topologia pelo RTO/RPO medido pelo negócio, da mais barata que cumpra o objetivo. Porque: cada degrau (espera aquecida, ativo-ativo) multiplica custo e risco operacional.
4. **DEVERIA** preferir ativo-passivo ou ativo-ativo com região de origem por usuário a ativo-ativo com escrita livre em todas as regiões. Porque: elimina resolução de conflitos multi-líder e mantém o modelo de dados compreensível.
5. **DEVE** tornar a região de origem um atributo persistido do dado e do usuário, com um único caminho de escrita por partição. Porque: sem dono único, a mesma entidade recebe escritas concorrentes em regiões diferentes.
6. **DEVE** garantir que todo componente na região opere sem chamar a camada de aplicação de outra região no caminho normal de requisição. Porque: dependência síncrona entre regiões transforma duas regiões em uma só falha.
7. **DEVE** rastrear e eliminar dependências globais do caminho de recuperação, usando só o plano de dados de serviços globais e pré-provisionando o necessário em cada região. Porque: o plano de controle global pode estar na região que falhou.
8. **DEVE** tratar o mecanismo de roteamento como componente crítico: replicado, com sinal de saúde de verdade (dependências incluídas) e testado. Porque: se o roteador falha, todas as regiões saudáveis ficam inalcançáveis.
9. **DEVE** definir TTL e estratégia de roteamento compatíveis com o RTO exigido e assumir que parte dos clientes ignora o TTL. Porque: a mudança de roteamento por nome não é instantânea.
10. **DEVE** dimensionar cada região para o pico global dividido por (N−1) e manter essa capacidade provisionada, não prometida. Porque: escalar sob demanda no meio de uma falha regional compete por capacidade e depende do plano de controle.
11. **DEVE** ter um procedimento de evacuação automatizado, com dependências entre serviços codificadas, ordem de drenagem, realimentação de saúde e restauração. Porque: procedimento manual não é confiável nem rápido sob pressão.
12. **DEVE** exercitar a evacuação de uma região de forma rotineira em produção ou em ambiente equivalente e medir o RTO real. Porque: procedimento não testado falha na primeira vez em que é necessário.
13. **DEVE** classificar dados em regionais e globais e fixar dados e processamento regionais à jurisdição, incluindo logs, backups, filas, caches, métricas e chaves. Porque: uma cópia esquecida em outra região viola a exigência.
14. **EVITAR** failover automático de dados regionais para fora da jurisdição. Porque: a violação é irreversível; a degradação do serviço é recuperável.
15. **DEVERIA** manter versão, contratos e implantação únicos entre regiões (uma instalação, vários locais) com implantação progressiva região a região. Porque: instalações independentes por região multiplicam o custo de evolução e geram deriva de configuração.
16. **DEVERIA** limitar a mudança simultânea: nunca implantar o mesmo artefato ou configuração em todas as regiões de uma vez. Porque: uma mudança ruim vira falha global e anula a redundância.
17. **DEVERIA** usar o endpoint regional de qualquer serviço que ofereça um endpoint "global". Porque: evita dependências inadvertidas de outra região.
18. **DEVERIA** ter ao menos duas unidades ao adotar o modelo de unidades independentes. Porque: com uma só, suposições "de unidade única" ficam embutidas no código.
19. **EVITAR** decisão de failover que dependa de console, runbook em sistema hospedado na região afetada ou pessoa específica. Porque: o plano de ação precisa existir no estado de falha.
20. **EVITAR** medir sucesso do failover só por sondagem simples. Porque: a sondagem pode estar verde enquanto o fluxo de negócio completo falha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O objetivo de disponibilidade é atingível com várias zonas e não há exigência de jurisdição ou latência | Ficar em uma região com redundância entre zonas | Avaliar multi-região |
| RTO de horas é aceitável e o dado cabe em cópias | Backup e restauração em outra região | Subir um degrau |
| RTO de dezenas de minutos e custo mínimo | Núcleo mínimo (dados replicados, computação mínima) | Espera aquecida |
| RTO de minutos e escrita em uma só região basta | Ativo-passivo com espera aquecida ou capacidade plena | Ativo-ativo |
| Latência de leitura global importa e a escrita pode ter um dono por usuário | Ativo-ativo por região de origem | Qualquer região escreve só se o modelo de dados tolera conflitos |
| Qualquer região precisa atender qualquer usuário, inclusive escrever, com estado tolerante a convergência eventual | Nós geográficos intercambiáveis com resolução de conflitos | Voltar à partição por origem |
| Existem dados que não podem sair de uma jurisdição | Unidades/partições fixas por jurisdição com roteador consciente de dados e catálogo global só com dados irrestritos | Nós intercambiáveis (se nada for fixo) |
| Só alguns usuários podem ser atendidos por certa região | Roteamento consciente de dados; não usar nós intercambiáveis | — |
| Roteamento por nome não cumpre o tempo de redirecionamento | Endereço compartilhado (anycast) ou camada de entrada global com sinais de saúde | Nome com TTL baixo e aceitar cauda de clientes lentos |
| Duas regiões | Cada uma com 100% do pico (reserva de 100%) | Mais regiões reduzem a reserva por região |
| Três ou mais regiões | Cada uma com pico/(N−1) provisionado | — |
| Dependência global está no caminho de recuperação | Replicar ou pré-provisionar; usar só plano de dados | Aceitar apenas se degradar graciosamente |
| A região perdida tinha partições de escrita | Promover as partições em outra região conforme política (dentro da jurisdição) | Servir leitura somente |

> Nota (posição minoritária): parte da literatura defende ativo-ativo pleno (nós intercambiáveis) como padrão para sistemas globais de grande escala, porque elimina failover e reduz o tempo de recuperação a quase zero. A posição dominante em guias de arquitetura é mais cautelosa: ativo-ativo só quando o requisito de recuperação ou latência o exigir, preferindo partição por origem, porque as escritas concorrentes e o custo operacional aumentam muito.

> Nota (posição minoritária): a reserva "pico/(N−1)" assume perda de uma região por vez. Quem exige sobreviver a duas perdas simultâneas precisa de pico/(N−2), o que torna N pequeno proibitivo.

## Checklist

**Ao planejar**

- [ ] O requisito que motiva multi-região está escrito (disponibilidade, latência ou jurisdição) com RTO/RPO numéricos.
- [ ] Foi demonstrado que várias zonas em uma região não bastam.
- [ ] Topologia escolhida, com custo e complexidade explícitos.
- [ ] Região de origem definida por usuário/locatário, com regra de atribuição e regra de mudança.
- [ ] Dados classificados em regionais e globais, incluindo logs, backups, filas, caches e chaves.
- [ ] Inventário de dependências globais (plano de controle, nomes, identidade, certificados, configuração, segredos, pipeline de implantação, observabilidade) e plano para cada uma.
- [ ] Mecanismo de roteamento escolhido, com TTL/convergência compatível com o RTO.
- [ ] Capacidade de reserva calculada como pico/(N−1) e provisionada.
- [ ] Procedimento de evacuação e restauração definido, com ordem de dependências.
- [ ] Política de implantação progressiva por região.
- [ ] Calendário de exercícios de evacuação e failback.

**Ao revisar**

- [ ] Nenhuma chamada síncrona entre regiões no caminho normal de requisição.
- [ ] Nada no caminho de failover exige o plano de controle de um serviço global ou da região afetada.
- [ ] Endpoints regionais usados em vez de endpoints globais onde existirem.
- [ ] Sondagem de saúde cobre o fluxo de negócio e as dependências.
- [ ] Cada entidade tem uma única região que escreve por vez.
- [ ] Failover entre jurisdições está bloqueado por padrão.
- [ ] O último exercício de evacuação tem data, RTO medido e capacidade observada.
- [ ] O roteador, o mapa usuário→região e o repositório de configuração são replicados em todas as regiões.
- [ ] Mudanças de configuração não são aplicadas a todas as regiões ao mesmo tempo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas regiões, mas a segunda nunca recebeu tráfego real | Rotina de tráfego em ambas ou exercício regular de evacuação |
| A região de espera tem 20% da capacidade da primária e não há plano de escala prévio | Provisionar a capacidade necessária antes da falha |
| O failover exige criar recursos ou registros na região que falhou | Pré-provisionar tudo; usar só plano de dados |
| Serviço da região B chama serviço da região A a cada requisição | Replicar dado necessário ou mover a lógica para a região B |
| O mapa usuário→região existe em uma só região | Replicar o mapa em todas as regiões |
| Failover baseado apenas em checagem de porta ou eco | Sondagem de fluxo ponta a ponta e de dependências |
| TTL de nome baixo, mas clientes demoram horas para mudar | Medir a cauda real; usar endereço compartilhado ou entrada global |
| Escritas livres nas duas regiões, sem estratégia de conflito | Região de origem por entidade ou tipos de dados com fusão definida |
| Dados pessoais de uma jurisdição aparecem em logs, backups ou índices de outra região | Fixar todas as cópias derivadas; revisar telemetria |
| Cada região é uma instalação separada, com versões diferentes | Uma instalação com dados regionais fixos |
| Implantação simultânea em todas as regiões | Implantação em ondas, começando por uma região pequena |
| Runbook de evacuação guardado na região que será evacuada | Local de runbook e ferramentas independentes das regiões |
| Evacuação nunca foi desfeita em teste | Incluir restauração e failback nos exercícios |
| Reserva calculada pela capacidade nominal | Calcular pela capacidade efetiva, limitada pela instância mais carregada |
| Autenticação ou emissão de credenciais dependem de uma só região | Usar endpoint regional ou replicar |
| Meta de "ativo-ativo" sem requisito que a exija | Voltar à pergunta de requisito; escolher topologia mais simples |

## Exemplo agnóstico

Roteador global + regiões com afinidade por região de origem + evacuação por fases.

```
# Dados
tabela usuario_regiao(usuario_id PK, regiao_origem, jurisdicao, epoca)   # replicada em TODAS as regiões (somente leitura nas demais)
tabela conta(usuario_id, ...)  # dado regional: gravado só na regiao_origem; réplicas só em regiões da mesma jurisdição

# Entrada (cada região)
funcao tratar(req):
  usuario = usuario_regiao.buscar(req.usuario_id)
  origem = usuario.regiao_origem
  fora_da_jurisdicao = dado_regional(req) e jurisdicao(REGIAO_LOCAL) != usuario.jurisdicao
  se req.é_escrita ou req.exige_leitura_própria ou fora_da_jurisdicao:
      se origem == REGIAO_LOCAL: processar_local(req)
      senão:                      encaminhar(origem, req)        # custo de latência só aqui; não registra nem guarda o corpo
  senão:
      processar_local(req)        # dado global, ou regional com réplica na mesma jurisdição; carrega marcador de versão do cliente

# Roteador global
funcao escolher_regiao(req, estado):
  permitidas = regioes que não estão em evacuação
  se req.jurisdicao_fixa:
      permitidas = permitidas ∩ regioes_da_jurisdicao(req.usuario)   # nunca cruza jurisdição
  saudaveis = permitidas onde saudavel[r]
  se saudaveis vazio e permitidas não vazio:                         # todas reprovadas: a causa provável é comum
      alertar; retornar ultima_distribuicao_valida(req, permitidas)  # falha aberto, dentro da jurisdição
  candidatas = saudaveis onde capacidade_livre[r] > limite
  retornar a de menor latência_medida(req.rede_origem, candidatas)   # vazio => degradação, não desvio

# Capacidade
reserva_por_regiao = pico_global / (N - 1)        # provisionada, não "sob demanda"

# Evacuação de região R
funcao evacuar(R):
  grafo = dependencias_entre_servicos()           # codificado
  para cada fase em ordem_topologica(grafo):      # fontes independentes em paralelo
      reduzir_peso_roteamento(R, fase, passos=[100%,50%,10%,0%])
      aguardar saude_e_capacidade_das_demais(R) dentro do limite   # realimentação
      se violou: pausar e alertar
  para cada partição p com origem em R: transferir_dono(p, R, destino(p))   # mesma jurisdição; sem destino: fica em R e alerta

funcao transferir_dono(p, R, D):                  # passos gravados; após queda, retoma do último
  bloquear_escrita(R, p)                          # cerca confirmada por R; escritas recebem "tente após N"
  aguardar posicao_replicada(D, p) == posicao_final(R, p)
  se não drenou no prazo: desbloquear_escrita(R, p); pausar e alertar; retornar   # R continua dona
  # daqui em diante só avança: desbloquear R criaria dois donos
  promover(D, p, epoca = epoca_atual(p) + 1)      # o armazenamento recusa escrita de época anterior
  atualizar usuario_regiao de p: regiao_origem = D, nova época
  liberar_escrita(D, p)                           # R segue bloqueada para p e encaminha a D o que chegar atrasado

# Se R já morreu, não há como drenar: cercar R sem a cooperação dela (concessão expirada, acesso revogado)
# e promover aceitando a perda declarada no RPO (regras 22 a 24 do tópico 16)
funcao restaurar(R): inverter a ordem, com os mesmos controles

# Exercício periódico
agendar mensal: evacuar(R_sorteada); medir RTO, RPO, erro, capacidade; restaurar(R); registrar
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. "Load Balancing at the Frontend" — https://sre.google/sre-book/load-balancing-frontend/ — embasa: balanceamento por nome, anycast, limitações de resolvedores e de TTL, escolha de destino por capacidade e saúde.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. "Load Balancing in the Datacenter" — https://sre.google/sre-book/load-balancing-datacenter/ — embasa: capacidade efetiva limitada pela instância mais carregada, saída graciosa com drenagem e margem para desbalanceamento.

**Artigos/papers**

- Veeraraghavan et al., "Maelstrom: Mitigating Datacenter-level Disasters by Draining Interdependent Traffic Safely and Efficiently" (OSDI 2018), página de resumo — https://research.facebook.com/publications/maelstrom-mitigating-datacenter-level-disasters-by-draining-interdependent-traffic-safely-and-efficiently/ — embasa: evacuação com dependências codificadas, primitivas reutilizáveis, paralelismo, realimentação de saúde e testes de drenagem em produção.

**Blogs**

- Amazon Builders' Library, "Static stability using Availability Zones" — https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones — embasa: capacidade pré-provisionada, separação entre plano de controle e plano de dados, sobre-provisionamento de 50% para três domínios, não depender de plano de controle durante a falha.

**Sites/guias de referência**

- AWS, "AWS multi-Region fundamentals" (Prescriptive Guidance) — https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-multi-region-fundamentals/aws-multi-region-fundamentals.html — embasa: três motivações para multi-região, resiliência de várias zonas bastando na maioria dos casos, risco de reduzir disponibilidade se mal construída.
- AWS, "Fault Isolation Boundaries: Global services" — https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/global-services.html — embasa: planos de controle globais em uma região, operações de escopo global, endpoints globais, serviços de região única e a regra de não colocá-los no caminho de recuperação.
- Azure Architecture Center, "Geode pattern" — https://learn.microsoft.com/azure/architecture/patterns/geodes — embasa: nós geográficos intercambiáveis, consistência entre regiões, dimensionamento da capacidade restante, teste de failover e failback, quando não usar (residência de dados, estado preso a uma região).
- Azure Architecture Center, "Deployment Stamps pattern" — https://learn.microsoft.com/azure/architecture/patterns/deployment-stamp — embasa: unidades independentes, roteamento usuário→unidade replicado, mínimo de duas unidades, ausência de redundância regional automática, residência de dados e combinação com nós intercambiáveis.
