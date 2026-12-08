---
assunto: resiliencia-e-tolerancia-a-falhas
topico: redundancia-e-dominios-de-falha
resumo: Como eliminar pontos únicos de falha com cópias independentes, escolher o nível de domínio de falha, dimensionar a reserva e saber quando a redundância piora o sistema.
quando_ler: ao definir quantas instâncias, em quais zonas e com qual reserva um componente roda, ou ao revisar um diagrama em busca de pontos únicos de falha
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, banco-de-dados/INDICE]
---
# Redundância e domínios de falha

## Conceitos

**Redundância** é manter várias instâncias equivalentes de um componente para que a falha de uma não interrompa o serviço. Ela só protege contra falhas **independentes**: se uma única causa derruba todas as cópias, a redundância não rende nada.

**Ponto único de falha (SPOF)** é qualquer elemento cuja falha, sozinha, interrompe um fluxo crítico. Há quatro famílias:

- **Visíveis**: a instância única, o banco único, o balanceador único no diagrama.
- **Ocultos**: resolução de nomes, emissão e renovação de certificados, relógio e sincronização de tempo, serviço de identidade, repositório de artefatos e de configuração, sistema de segredos, o canal de deploy, a saída de rede (NAT, firewall), a cota de uma conta ou contrato, o domínio registrado, o fornecedor único.
- **Humanos**: uma única pessoa que sabe operar o sistema, uma única credencial de emergência, um único procedimento manual sem substituto, um único aprovador.
- **De capacidade e de dados**: o único local onde existe um segredo, um índice ou uma chave de criptografia; a única cópia de um dado.

**Domínio de falha** é o conjunto de componentes que falham juntos diante de uma causa comum. Os níveis típicos, do menor ao maior:

| Nível | Causa comum típica | Compartilha |
|---|---|---|
| Processo / contêiner | bug, vazamento de memória, entrada venenosa | memória, descritores, o binário |
| Instância / máquina | falha de hardware, reinício, manutenção | disco, CPU, hipervisor |
| Rack / bastidor | falha de energia do rack, switch de topo | alimentação, switch |
| Zona (datacenter ou setor independente) | energia, refrigeração, rede, incêndio, enchente | prédio, infraestrutura física |
| Região | desastre regional, falha de serviço regional, mudança errada em escala regional | planos de controle regionais, rede entre zonas |
| Fornecedor | falha de plano de controle global, cobrança, contrato, bloqueio de conta | contrato, identidade, rede global |
| **Lógicos** (cortam todos os níveis físicos) | mesma versão de software, mesma configuração, mesmo deploy, mesma biblioteca, mesmo certificado que expira, mesma cota | código e configuração |

Os domínios lógicos são os mais traiçoeiros: réplicas em zonas diferentes rodando o mesmo binário com o mesmo defeito falham juntas. Operadores e ferramentas de automação também são fonte de falha correlacionada, porque uma única ação pode atingir muitos servidores.

**Independência real versus aparente.** Duas réplicas são independentes quando nenhuma causa única, física, lógica ou humana, afeta as duas. Aparente é a independência que existe no diagrama mas não na causa: mesma fonte de energia por trás de dois "racks", mesmo provedor de DNS, mesma versão publicada no mesmo minuto, mesmo equipamento de rede, mesma dependência crítica oculta.

**Modelos de redundância.**

| Modelo | Estado da reserva | Tempo de recuperação | Custo | Observação |
|---|---|---|---|---|
| **Ativa (ativo-ativo)** | todas atendem tráfego | praticamente zero, o tráfego é redistribuído | maior (reserva ociosa distribuída) | a reserva está em uso e portanto testada diariamente |
| **Quente (hot standby)** | ligada, sincronizada, sem tráfego | segundos a minutos | alto | precisa de detecção e promoção |
| **Morna (warm)** | ligada com capacidade mínima, escalada na falha | minutos | médio | depende de escalar sob estresse |
| **Fria (cold)** | desligada ou inexistente, dimensionada mas parada | dezenas de minutos ou mais | baixo | depende de provisionar, restaurar dados e do plano de controle |

**N+1 e N+2.** N é o número de unidades necessárias para atender a carga de pico. N+1 sobrevive à perda de uma unidade; N+2 sobrevive à perda de duas (ou de uma durante a manutenção de outra, ou durante uma falha em andamento). N+M se aplica a unidades do mesmo domínio: o que importa é **perder um domínio inteiro**, não uma instância.

**Estabilidade estática.** Estratégia de preparar a reserva antes da falha para que a recuperação não exija ações dinâmicas (lançar instâncias, mudar configuração, acionar o plano de controle) no momento em que o ambiente está comprometido. O sistema opera em um único modo, normal e sob falha. O oposto é o comportamento **bimodal**: depender de criar capacidade só depois da falha. O detalhe do conceito está em [14-estabilidade-estatica-e-planos-de-controle-e-de-dados](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).

**Por que a redundância custa complexidade.** Cada cópia exige distribuição de carga, sincronização de estado, detecção de falha, mecanismo de troca, coordenação de deploys e testes. Esses mecanismos também falham, e uma redundância mal projetada pode ter disponibilidade menor que o componente único.

**Disponibilidade composta (modelo mental).**

- Dependências críticas em série multiplicam: `A = a1 × a2 × ... × an`. O serviço não pode ser mais disponível que a interseção de suas dependências críticas.
- Réplicas independentes em paralelo: `A = 1 − (1 − a)^n`. Duas réplicas de 99% dão 99,99% **somente** se forem de fato independentes.
- Com causa comum de probabilidade `c`, o teto passa a ser aproximadamente `1 − c`, não importa quantas réplicas existam.
- Regra prática de grandes operadores: dependências críticas devem ter cerca de um "9" a mais que o serviço que dependem delas, porque um serviço costuma ter várias.

**Fora do escopo (ver outros tópicos).** Replicação de banco e réplicas de leitura: [banco-de-dados](../banco-de-dados/INDICE.md). Quóruns e consenso: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Balanceamento de carga como técnica: [escalabilidade-e-performance](../escalabilidade-e-performance/). Redundância entre regiões: [18-arquitetura-multi-regiao](./18-arquitetura-multi-regiao.md). Custo da capacidade redundante: [custo-e-eficiencia](../custo-e-eficiencia/).

## Regras

1. **DEVE** listar os SPOFs de cada fluxo crítico percorrendo o caminho de uma requisição de ponta a ponta, inclusive o que acontece antes (nomes, certificados, identidade, configuração) e durante (rede de saída, cotas, segredos), e depois (deploy, observabilidade). Porque: os SPOFs que derrubam sistemas raramente estão no diagrama de componentes.
2. **DEVE** tratar pessoas, credenciais e procedimentos como componentes na análise de SPOF. Porque: um único detentor de conhecimento ou de acesso de emergência é um ponto único de falha com tempo de reposição longo.
3. **DEVE** declarar, para cada componente crítico, o domínio de falha contra o qual ele precisa sobreviver, derivado da meta de disponibilidade do fluxo. Porque: redundância sem domínio declarado vira cópias que falham juntas.
4. **DEVE** espalhar as réplicas de modo que a perda de qualquer domínio do nível escolhido deixe capacidade suficiente para a carga de pico. Porque: N+1 em instâncias dentro de uma única zona não sobrevive a falha da zona.
5. **DEVE** dimensionar a reserva pelo **domínio**, não pela instância: com `D` domínios iguais e perda tolerada de `k`, cada domínio deve operar a no máximo `(D − k) / D` da sua capacidade validada (ver exemplo). Porque: a carga do domínio perdido é absorvida pelos restantes.
6. **DEVE** pré-provisionar a reserva que a recuperação exige em vez de depender de criar capacidade no momento da falha. Porque: a criação de capacidade usa o plano de controle, que é o mais propenso a estar degradado durante uma falha de grande escala, e a corrida de todos os clientes por capacidade piora o cenário.
7. **DEVE** verificar a independência por causa comum: energia, rede, plano de controle, versão de software, configuração, calendário de deploy, certificados, cotas, fornecedor. Porque: independência aparente é a principal razão de redundância falhar na prática.
8. **DEVE** implantar mudanças em um domínio de falha por vez, com intervalo e verificação de saúde entre eles, e fazer a automação respeitar as fronteiras de zona e de célula. Porque: um deploy simultâneo transforma domínios físicos independentes em um único domínio lógico.
9. **DEVE** testar a perda de um domínio periodicamente (drenar tráfego, desligar a zona, derrubar a réplica primária) e medir se a capacidade restante atende a carga. Porque: reserva nunca exercitada tende a estar quebrada, subdimensionada ou desatualizada quando necessária. Evacuar uma zona em incidente (e quando não fazê-lo) está em [estabilidade estática](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).
10. **DEVE** manter o estado duro (dados) replicado entre domínios no nível protegido, mesmo que a operação normal não use todas as cópias. Porque: a recuperação de capacidade sem estado não substitui a perda do dado.
11. **DEVERIA** preferir reserva ativa (todas as réplicas atendendo tráfego) a reserva passiva sempre que o componente for sem estado. Porque: a reserva em uso é validada continuamente e o failover vira apenas redistribuição.
12. **DEVERIA** usar três ou mais domínios quando o orçamento permitir. Porque: quanto mais domínios, menor a capacidade adicional necessária para sobreviver à perda de um (2 domínios exigem 100% de reserva; 3 exigem 50%; 4 exigem 33%).
13. **DEVERIA** aplicar a regra de uma "casa decimal" a mais: cada dependência crítica deve ter disponibilidade acima da meta do serviço que a consome. Porque: a disponibilidade do serviço é limitada pela interseção das dependências críticas.
14. **DEVERIA** reduzir dependências críticas (tornar não críticas com fallback, cache ou degradação) antes de multiplicá-las com réplicas. Porque: uma dependência removida do caminho crítico não falha.
15. **DEVERIA** introduzir variação deliberada (jitter em rotinas de manutenção, atrasos de retentativa, validade de caches e credenciais; sorteio estável por servidor) para evitar sincronização entre réplicas idênticas. Porque: componentes idênticos com o mesmo relógio falham e se recuperam juntos.
16. **DEVERIA** combinar redundância com partição da carga (células, shuffle sharding), de modo que uma entrada ou cliente nocivo afete só um subconjunto. Porque: redundância trata falha do componente, mas não protege contra uma entrada que derruba qualquer réplica que a receba; ver [09-arquitetura-celular-e-reducao-do-raio-de-impacto](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md) e [08-bulkhead-e-isolamento-de-recursos](./08-bulkhead-e-isolamento-de-recursos.md).
17. **DEVERIA** proteger contra remoção acidental os recursos que fornecem redundância (dados, zona de nomes, camada de roteamento) com travas e controle de acesso. Porque: a exclusão acidental colapsa a redundância de uma vez e força recuperação completa.
18. **DEVERIA** diversificar fornecedor ou implementação apenas para as dependências onde a falha correlacionada de um único fornecedor excede a meta, e aceitar o custo. Porque: diversidade real é cara e reduz o benefício de padronização.
19. **EVITAR** o modo bimodal: caminho de código, configuração ou escala que só é ativado quando a falha acontece. Porque: o caminho raramente exercitado é o que falha.
20. **EVITAR** redundância cujo mecanismo de troca é mais complexo, ou menos confiável, do que o componente protegido. Porque: o mecanismo vira o novo ponto único e a disponibilidade final pode cair.
21. **EVITAR** deixar o cliente ou a reserva sem limite quando um domínio cai (reconexões em massa, bypass de cache, recriação de sessões). Porque: a carga extra pode derrubar os domínios saudáveis; ver [03-falhas-em-cascata-sobrecarga-e-metaestabilidade](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md).
22. **EVITAR** aplicar o mesmo nível de redundância a todos os fluxos. Porque: fluxos com metas diferentes justificam custos diferentes; o excesso apenas cria complexidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A meta de disponibilidade do fluxo tolera perder uma instância ou uma máquina | Redundância em instâncias com distribuição entre racks | Suba o nível do domínio de falha |
| A meta exige sobreviver a falha de energia, rede ou refrigeração de um datacenter | Espalhe réplicas por pelo menos 2 zonas, de preferência 3 | Réplicas em uma única zona bastam |
| A meta exige sobreviver a evento regional ou falha de serviço regional | Passe para redundância entre regiões: [18-arquitetura-multi-regiao](./18-arquitetura-multi-regiao.md) | Mantenha a redundância dentro da região |
| O componente é sem estado | Reserva ativa distribuída por 3+ domínios com sobreprovisionamento pelo domínio | Reserva quente ou morna com estado replicado |
| O componente tem estado e a perda de dados é inaceitável | Replicação síncrona no domínio protegido e reserva quente; ver [banco-de-dados](../banco-de-dados/INDICE.md) | Replicação assíncrona com reserva morna e RPO explícito |
| O RTO é de segundos | Reserva ativa ou quente, pré-provisionada | Reserva morna |
| O RTO é de minutos e há orçamento limitado | Reserva morna com escala automática testada | Reserva fria só se o RTO for de horas |
| O RTO é de horas e a carga é pouco crítica | Reserva fria com automação de provisionamento testada | Reserva morna |
| Há 2 domínios apenas | Sobreprovisione 100% (cada um a 50%) ou aceite degradação explícita com descarte de carga | Adicione um terceiro domínio |
| O custo de reserva total é inaceitável | Aceite degradação planejada: preserve o fluxo crítico e descarte o restante ([12-load-shedding](./12-load-shedding.md), [13-degradacao-graciosa-e-fallbacks](./13-degradacao-graciosa-e-fallbacks.md)) | Reserva total no domínio |
| Chamadas entre camadas atravessam domínios regionais e a probabilidade de falha se acumula | Mantenha as chamadas dentro do mesmo domínio (zonal) para componentes de caminho de dados fundamentais | Chamadas entre domínios para componentes simples |
| Uma dependência crítica tem disponibilidade menor ou igual à meta do serviço | Remova-a do caminho crítico, replique-a ou reduza a meta publicada | Mantenha |
| Duas réplicas compartilham versão, configuração ou calendário de deploy | Escalone os deploys e introduza variação | Considere-as um único domínio lógico |
| O mecanismo de failover não pode ser testado com frequência | Prefira reserva ativa sem failover | Automatize e teste o failover: [16-deteccao-de-falhas-e-failover](./16-deteccao-de-falhas-e-failover.md) |
| O fluxo não é crítico | Aceite o SPOF documentado com plano de reconstrução | Torne redundante |

> Nota (posição minoritária): a abordagem reativa (escalar automaticamente depois da falha de uma zona) é mais barata e ainda é adotada. As fontes dominantes recomendam a estática (reserva pré-provisionada) para falhas de zona inteira, porque a reativa depende do plano de controle justamente quando ele pode estar prejudicado. Para fluxos não críticos, a abordagem reativa pode ser uma troca aceitável de custo por risco.

> Nota (posição minoritária): uma fonte de planejamento de capacidade em grande escala trata N+2 como requisito de um serviço entre outros, que pode ser priorizado e até relaxado em favor de outros requisitos, e questiona se N+2 é sempre a escolha certa. Adote N+1 por domínio como padrão e N+2 quando houver manutenção concorrente, falha correlacionada plausível ou meta muito alta.

## Checklist

**Ao planejar**

- [ ] Cada fluxo crítico tem meta de disponibilidade e o domínio de falha contra o qual deve sobreviver.
- [ ] O caminho completo de uma requisição foi percorrido para achar SPOFs visíveis, ocultos, humanos e de dados.
- [ ] Dependências críticas externas e internas foram listadas com sua disponibilidade e plano (redundância, fallback, remoção do caminho crítico ou meta reduzida).
- [ ] O número de domínios e a reserva por domínio foram calculados com a fórmula `(D − k)/D` e documentados.
- [ ] A reserva é pré-provisionada e não depende do plano de controle para a recuperação.
- [ ] A independência foi verificada para: energia, rede, versão, configuração, calendário de deploy, certificados, cotas, fornecedor.
- [ ] O modelo de reserva (ativa, quente, morna, fria) foi escolhido segundo RTO e custo.
- [ ] Os dados duros têm cópias em domínios independentes.
- [ ] Há plano de substituição para pessoas e credenciais críticas.
- [ ] O mecanismo de troca (health check, roteamento, promoção) é mais simples e disponível que o componente protegido.

**Ao revisar**

- [ ] Os deploys percorrem um domínio por vez, com pausa e verificação.
- [ ] A perda de um domínio foi testada em produção ou em ambiente equivalente, com medição da capacidade restante.
- [ ] A utilização por domínio em operação normal permanece abaixo do limite `(D − k)/D`; alertas existem para o excesso.
- [ ] Não há comportamento bimodal: a recuperação não exige criar capacidade, mudar configuração ou acionar um plano de controle.
- [ ] Reconexões, retentativas e recarga de caches após a falha de um domínio têm limites e jitter.
- [ ] Certificados, segredos e cotas têm renovação e alertas independentes por domínio.
- [ ] Recursos que sustentam a redundância estão protegidos contra exclusão acidental.
- [ ] Toda redundância nova tem custo operacional estimado (sincronização, testes, monitoramento) e dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Temos 3 réplicas" mas todas na mesma zona, rack ou host físico | Distribuir por domínios; impor regras de anti-afinidade na implantação |
| Duas réplicas a 60% de carga cada: "tem folga" | Com perda de uma, a restante precisa de 120%; reduzir a utilização normal para no máximo 50% ou adicionar uma terceira |
| Failover que só funciona com criação de instâncias na hora | Pré-provisionar a reserva e fazer a recuperação ser apenas redistribuição |
| Redundância de dados sem teste de restauração ou de promoção | Exercitar promoção e restauração periodicamente |
| Todos os domínios recebem o mesmo deploy ao mesmo tempo | Escalonar por domínio com verificação de saúde |
| Serviço de nomes, certificados, identidade ou configuração único e fora da análise | Incluir no inventário de SPOFs e replicar ou tornar não crítico |
| Mesmo defeito de software em todas as réplicas | Variação de versão em rollouts graduais, partição da carga, feature flags e rollback rápido |
| Reserva fria "existe" mas ninguém a provisionou desde a criação | Automatizar e testar o provisionamento; medir o tempo real de recuperação |
| Mecanismo de troca complexo (coordenação, eleição, scripts) com mais incidentes que o componente | Simplificar, usar reserva ativa, ou remover a redundância |
| Divisão de cérebro: duas réplicas se julgam primárias | Fenceamento, quórum ou arbitragem externa; ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) |
| Clientes reconectam todos de uma vez à reserva e a derrubam | Backoff com jitter, limite de admissão: [05-retentativas-backoff-e-jitter](./05-retentativas-backoff-e-jitter.md), [12-load-shedding](./12-load-shedding.md) |
| Um único detentor do conhecimento operacional ou da credencial de emergência | Documentar, treinar substitutos, ter credencial de emergência dividida e auditada |
| Réplicas "independentes" do mesmo fornecedor tratadas como diversidade de fornecedor | Reconhecer que o fornecedor é um domínio; diversificar só onde o risco justificar |
| Redundância em todos os componentes, sem ligação com a meta | Calcular a disponibilidade composta e concentrar a redundância nos fluxos e dependências que limitam a meta |
| Cache ou rotina que o cliente pode ignorar em falha, aumentando a carga | Remover o caminho de bypass; manter o mesmo modo de operação |

## Exemplo agnóstico

**1. Reserva por domínio.**

```
funcao reserva_necessaria(D, k):
    # D domínios iguais, tolera perda de k
    # fator de sobreprovisionamento sobre a carga de pico
    retorna D / (D - k)

utilizacao_maxima_por_dominio(D, k) = (D - k) / D

D=2, k=1  ->  fator 2,00 (cada domínio a no máximo 50%)
D=3, k=1  ->  fator 1,50 (66,7%)
D=4, k=1  ->  fator 1,33 (75%)
D=5, k=1  ->  fator 1,25 (80%)
D=3, k=2  ->  fator 3,00 (33,3%)   # N+2 por domínio
```

Exemplo: pico de 900 requisições/s, capacidade validada de 400 req/s por instância, 3 zonas, perda de 1 zona.

- Instâncias para o pico: 900 / 400 = 2,25, arredonda para 3 (N).
- Com 3 zonas e tolerância a 1 zona: duas zonas devem atender o pico, então cada zona precisa de `ceil(2,25 / 2) = 2` instâncias. Total: 6 instâncias; utilização normal de 900 / (6 × 400) = 37,5%; após perder uma zona, 900 / (4 × 400) = 56%.
- Com 2 zonas: a zona restante deve atender 900, então cada uma precisa de 3 instâncias. Total: 6, igual ao caso de 3 zonas neste arredondamento, mas sem margem para manutenção simultânea. Sem o arredondamento (carga contínua), 3 zonas custam 3,4 instâncias-equivalentes contra 4,5 de 2 zonas.

**2. Disponibilidade composta.**

```
serie(a1, a2, ..., an)      = a1 * a2 * ... * an
paralelo_indep(a, n)        = 1 - (1 - a)^n
paralelo_com_causa_comum(a, n, c) ~= (1 - c) * paralelo_indep(a, n)

# dependência crítica de 99,9% limita um serviço a 99,9%
serie(0,999, 0,9999, 0,9999)  = 0,9988      # a meta de 99,99% não é viável
paralelo_indep(0,99, 2)       = 0,9999
paralelo_com_causa_comum(0,99, 2, c=0,001) ~= 0,9989   # a causa comum domina
```

**3. Inventário de SPOFs (esquema de tabela).**

```
fluxo: "pagamento"
meta: 99,95%
caminho: cliente -> nomes -> borda -> serviço -> identidade -> dados -> fila -> terceiro

componente        tipo       domínio protegido   redundância        SPOF residual         ação
nomes             oculto     fornecedor          2 provedores       registro do domínio   trava e 2 contatos
borda             visível    zona                3 zonas, ativa     config global         deploy por zona
identidade        oculto     zona                3 zonas, ativa     cota                  alerta de cota
dados             visível    zona                síncrono em 3      promoção              teste trimestral
terceiro          externo    fornecedor          fallback em fila   —                     degradar, enfileirar
pessoas           humano     —                   2 plantonistas     1 detentor de chave   dividir credencial
```

**4. Planejamento de um teste de perda de domínio.**

```
passos:
  1. registrar utilização e latência por domínio
  2. drenar o tráfego do domínio X (sem desligar o estado)
  3. verificar: erro < meta, utilização dos demais <= 100% da capacidade validada
  4. restaurar e comparar com a linha de base
  5. registrar tempo de convergência e qualquer ação manual necessária
falha do teste se: houve criação de capacidade, ação manual ou aumento de erro acima da meta
```

## Referências

**Livros**

- Beyer et al., *Site Reliability Engineering*, cap. 3 "Embracing Risk" — https://sre.google/sre-book/embracing-risk/ — embasa: custo crescente de cada "9" a mais, redundância como custo, disponibilidade como ceiling e não só floor, camadas com redundância diferente.
- Beyer et al., *Site Reliability Engineering*, cap. 18 "Software Engineering in SRE" — https://sre.google/sre-book/software-engineering-in-sre/ — embasa: N+2 como requisito de redundância priorizável, planejamento de capacidade por intenção, redundância sujeita a restrições de posicionamento.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 1 "Reliable, Scalable, and Maintainable Applications" e cap. 8 "The Trouble with Distributed Systems" (não aberto: citado por conhecimento consolidado) — embasa: falhas de hardware tendem a ser independentes, mas erros de software e de operação são correlacionados; a redundância de hardware não protege contra defeitos sistemáticos. Confirmado pelas fontes abertas abaixo sobre falha correlacionada e causa comum.
- Michael T. Nygard, *Release It!*, 2ª ed., cap. "Stability Antipatterns" (Single Points of Failure, Unbalanced Capacities, Cascading Failures) (não aberto: citado por conhecimento consolidado) — embasa: SPOFs ocultos e capacidades desbalanceadas; ver também o ponto de dependência crítica das fontes abertas.

**Artigos/papers**

- AWS, *Fault Isolation Boundaries* (whitepaper), seção "Static stability" — https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/static-stability.html — embasa: pré-provisionamento, evitar dependência do plano de controle na recuperação, manter o estado existente, interação assíncrona com filas limitadas, inicialização independente.
- Treynor, Dahlin, Rau, Beyer, *The Calculus of Service Availability*, ACM Queue, 2017 — https://sre.google/static/pdf/calculus_of.pdf — embasa: regra de uma casa "9" a mais para dependências críticas e o limite da disponibilidade pela interseção das dependências (conteúdo obtido por resumo de busca; o PDF baixado não pôde ser lido como texto).
- Jim Gray, *Why Do Computers Stop and What Can Be Done About It?*, 1985 (não aberto: tentativa de acesso falhou; citado por conhecimento consolidado) — embasa: operação e software como causas principais de parada, falhas independentes de hardware e modularidade com pares de processos.

**Blogs**

- Amazon Builders' Library, *Static stability using Availability Zones* — https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones — embasa: conta de 3 zonas com cerca de 50% de sobreprovisionamento, ativo-ativo e ativo-standby pré-provisionados, plano de controle versus plano de dados, chamadas zonais versus regionais (probabilidade de evitar a zona ruim), implantação alinhada às zonas.
- Amazon Builders' Library, *Minimizing correlated failures in distributed systems* — https://builder.aws.com/content/3Ev2H7t3l2eZa9xBXiZcAjz12JK/minimizing-correlated-failures-in-distributed-systems — embasa: redundância depende de independência, causas comuns (energia, rede, DNS, lote de hardware, ações de operadores), implantação escalonada por zona, limites de velocidade nas ferramentas, células, software idêntico como fraqueza compartilhada, shuffle sharding, jitter com semente estável.

**Sites/guias de referência**

- AWS Well-Architected Framework, Reliability Pillar, REL11-BP05 *Use static stability to prevent bimodal behavior* — https://docs.aws.amazon.com/en_us/wellarchitected/2022-03-31/framework/rel_withstand_component_failures_static_stability.html — embasa: definição de comportamento bimodal, provisionar o suficiente em cada zona para perder uma, mais zonas reduzem a capacidade adicional, não permitir que clientes contornem o cache em falha.
- Azure Architecture Center / Well-Architected, *Designing for redundancy* (RE:05) — https://learn.microsoft.com/en-us/azure/well-architected/reliability/redundancy — embasa: redundância em níveis, exemplo de duas réplicas a 60% (sobrecarga de 120% na falha), reserva morna versus fria, ativo-ativo em capacidade versus sobreprovisionado, carimbos de implantação, trade-offs de custo, desempenho e complexidade, proteção contra exclusão.
