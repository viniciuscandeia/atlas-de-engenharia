---
assunto: infraestrutura-e-runtime
topico: conectividade-privada-e-trafego-de-saida
resumo: "Como interligar redes (concentrador, túneis, enlaces dedicados, pontos de acesso privados), como sair para a internet com tradução de endereços e seus limites, como obter endereço de saída estável e como lidar com faixas sobrepostas e DNS entre redes."
quando_ler: "ao desenhar a topologia entre redes ou nuvens, ao integrar com rede local ou de parceiro, ao ser exigido endereço de saída fixo para lista de permissão, ao acessar serviço gerenciado sem usar a internet, ou ao depurar falhas de conexão de saída"
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/26-segmentacao-de-rede, infraestrutura-e-runtime/17-organizacao-de-recursos-na-nuvem, seguranca-por-design, custo-e-eficiencia, integracao-e-legado, resiliencia-e-tolerancia-a-falhas]
---
# Conectividade privada e tráfego de saída

## Conceitos

**Rede privada** é um espaço de endereços (faixa de endereços privados, p. ex. as faixas reservadas para uso interno) cujos endereços só têm significado dentro dela. Interligar redes significa fazer rotas de uma rede apontarem para a outra. Toda interligação em nível de IP depende de que as faixas **não se sobreponham**: se duas redes usam o mesmo prefixo, o roteador não sabe para onde enviar o pacote.

**Opções de interligação** (da mais fraca à mais forte em acoplamento):

| Opção | O que expõe | Natureza |
|---|---|---|
| Ponto de acesso privado (endpoint de serviço) | Um serviço específico, de modo unidirecional (consumidor inicia, provedor responde) | Camada de serviço/porta; aceita faixas sobrepostas |
| Emparelhamento direto entre duas redes | Toda a faixa das duas redes | Camada 3; não transitivo; exige faixas disjuntas |
| Concentrador regional (hub-and-spoke) | Redes ligadas conforme tabelas de rota do concentrador | Camada 3; transitivo por política; ponto central de rota, inspeção e saída |
| Túnel cifrado sobre a internet (VPN site a site) | Rede local ou de parceiro ao concentrador | Camada 3; latência e disponibilidade seguem a internet |
| Enlace dedicado (circuito privado de operadora) | Idem, sem passar pela internet pública | Camada 3; desempenho previsível; prazo de provisionamento e contrato de operadora |
| Túnel cifrado sobre enlace dedicado | Idem, com cifragem fim a fim | Combina previsibilidade com confidencialidade na camada IP |

**Topologia concentrador e raios (hub-and-spoke).** Um concentrador hospeda os serviços compartilhados de rede: gateway para redes externas, ponto de saída para a internet, resolução de nomes, inspeção. Cada raio (spoke) é uma rede isolada de carga de trabalho ligada ao concentrador. O emparelhamento é **não transitivo**: A–Hub e Hub–B não implicam A–B. Raio a raio só ocorre se houver emparelhamento direto, ou se as rotas dos raios apontarem para um roteador/inspetor no concentrador, que encaminha. O concentrador é regional; carga em várias regiões tem um concentrador por região.

**Tradução de endereços de origem (SNAT) na saída.** Uma carga em rede privada sem endereço público só alcança a internet por um dispositivo que reescreve (endereço privado, porta de origem) para (endereço público do dispositivo, nova porta) e guarda a correspondência em uma tabela. A resposta volta pelo mesmo mapeamento. Consequências estruturais:

- Conexões só podem ser **iniciadas de dentro**. Não há entrada não solicitada.
- A tabela é limitada pelo espaço de portas de 16 bits: cada endereço público sustenta um número finito de conexões simultâneas **por destino** (combinação endereço de destino, porta de destino, protocolo). Esgotar portas faz novas conexões falharem enquanto as existentes seguem funcionando.
- Entradas inativas expiram. Uma conexão ociosa além do tempo de inatividade do tradutor é descartada, e o lado que tentar continuá-la recebe um reset.
- A tradução quebra protocolos que embutem endereços na carga útil, que dependem de fragmentação IP ou que não usam TCP/UDP/ICMP. Exigem encapsulamento (por exemplo, IPsec encapsulado em UDP).
- O tradutor é um recurso zonal ou de instância: se ele cai, toda carga que sai por ele perde a internet.

**Endereço de saída estável.** Terceiros que impõem lista de permissão por IP precisam de um conjunto previsível de endereços públicos de origem. Esse conjunto é o dos endereços públicos atribuídos ao tradutor ou ao proxy de saída, e **não** o de cada carga. O conjunto vira contrato externo: mudá-lo exige coordenar com cada terceiro. O número de endereços também define o orçamento de portas (e portanto o teto de conexões simultâneas) para todos que saem por ali.

**Proxy de saída.** Intermediário de aplicação (camada 7) pelo qual as cargas são obrigadas a sair. Permite lista de destinos por nome, registro de cada chamada, autenticação da origem, limites e ponto único para mudar o endereço de saída. Difere do tradutor (camada 3/4), que não enxerga nomes nem conteúdo. Tópico de base: [21-proxies-e-proxy-reverso](./21-proxies-e-proxy-reverso.md). O uso do controle de saída como defesa contra requisições forjadas e exfiltração é tratado em [seguranca-por-design](../seguranca-por-design/); aqui interessa o aspecto operacional (ponto de controle, estabilidade de endereço, observabilidade).

**Ponto de acesso privado a serviço gerenciado.** Em vez de alcançar o serviço pelo endereço público (saindo por tradutor e internet), cria-se na própria rede uma interface com endereço privado que encaminha ao serviço. O nome público do serviço passa a resolver para esse endereço privado (DNS privado), de modo que a aplicação não muda. O tráfego não usa a internet pública, não consome portas do tradutor e pode ser restringido por política do ponto de acesso. Variante mais simples, quando o provedor oferece, é um "ponto de acesso por rota" (prefixo do serviço roteado a um alvo gerenciado, sem interface nem endereço próprio).

**Resolução de nomes entre redes interligadas.** Conectar rotas não conecta nomes. Cada rede tem seu resolvedor; resolver nomes privados do outro lado exige encaminhamento condicional (consultas para um domínio vão ao resolvedor da outra rede) em ambos os sentidos, preferencialmente centralizado no concentrador. Veja [19-dns](./19-dns.md).

**Faixas sobrepostas.** Quando não dá para renumerar, há três técnicas, em ordem de preferência: (1) renumerar uma das redes; (2) expor só o serviço necessário por ponto de acesso privado, em que o endereço do lado consumidor é alocado na faixa do consumidor; (3) tradução de endereços entre redes (NAT privado ou 1:1) usando faixas secundárias roteáveis e não sobrepostas em cada lado.

**Modos de falha da conectividade híbrida.** Túnel único ou enlace único sem alternativa; endpoint de túnel em manutenção; assimetria de rota (ida por um caminho, volta por outro e descartada por estado); MTU menor que o esperado por encapsulamento (conexões travam em transferências grandes); prefixos anunciados errados que desviam tráfego; resolvedor inalcançável após queda do enlace; saturação do gateway compartilhado (banda, pacotes por segundo, fluxos simultâneos); todos os raios dependentes de um único concentrador.

## Regras

1. **DEVE** planejar o espaço de endereços antes de criar redes: faixas contíguas, hierárquicas e disjuntas entre nuvem, rede local, parceiros e outros provedores, com registro central e verificação automática de sobreposição. Porque: sobreposição só se resolve depois com tradução ou renumeração, ambas caras e frágeis.
2. **DEVE** reservar faixas para crescimento (novas regiões, unidades, fusões) e dimensionar cada rede para não precisar ser expandida em emergência. Porque: dimensionar para baixo ou para cima demais gera escassez ou desperdício e força renumeração.
3. **DEVE** usar um concentrador por região, ligando só raios dessa região, quando houver mais de poucas redes a interligar. Porque: o emparelhamento direto em malha escala quadraticamente, tem limites de quantidade e espalha política de rota; o concentrador centraliza rota, saída e inspeção.
4. **DEVERIA** ter administração de rede (concentrador, rotas, tradução, resolução) sob um conjunto de contas dedicado da plataforma, compartilhado com as cargas (ver [17-organizacao-de-recursos-na-nuvem](./17-organizacao-de-recursos-na-nuvem.md)). Porque: separa quem muda a rede de quem a consome e limita o raio de erro de configuração.
5. **DEVE** tratar o emparelhamento como não transitivo e declarar explicitamente quais pares de redes se falam. Porque: transitividade implícita derruba o isolamento entre ambientes; a política de rota é o contrato.
6. **DEVERIA** limitar emparelhamento direto entre raios a redes do mesmo ambiente e da mesma carga de trabalho, para tráfego pesado e de baixo risco, e rotear o restante pelo concentrador. Porque: o caminho direto evita salto e custo de inspeção, mas remove o ponto de controle.
7. **DEVE** prover saída de cargas privadas por tradutor gerenciado ou proxy de saída, nunca atribuindo endereço público a cada carga. Porque: o endereço público por carga amplia a superfície exposta e dispersa o controle de saída.
8. **DEVE** instanciar um tradutor por zona de disponibilidade e rotear cada sub-rede ao tradutor da própria zona. Porque: tradutor zonal compartilhado faz a queda de uma zona cortar a saída das demais; roteamento entre zonas também gera custo de transferência (ver [custo-e-eficiencia](../custo-e-eficiencia/)).
9. **DEVE** monitorar o uso de portas de tradução, erros de alocação, conexões ociosas e pacotes descartados, com alarme antes do teto. Porque: esgotamento de portas aparece como falha intermitente de novas conexões, difícil de atribuir sem métrica.
10. **DEVE** dimensionar o número de endereços públicos de saída pelo pico de conexões simultâneas **por destino**, não pelo total. Porque: o limite se aplica por endereço de origem e por destino; um único destino muito acessado (um serviço de terceiros) esgota primeiro.
11. **DEVERIA** reutilizar conexões (pool, keep-alive HTTP, multiplexação) e habilitar keep-alive TCP com intervalo menor que o tempo de inatividade do tradutor. Porque: reduz consumo de portas e evita resets em conexões longas ociosas.
12. **DEVE** fornecer endereço de saída estável por meio de endereços públicos reservados e dedicados (preferencialmente um prefixo contíguo) atribuídos ao tradutor ou proxy, e comunicar ao terceiro o conjunto inteiro, incluindo reserva para crescimento. Porque: lista de permissão por IP é contrato externo; endereço efêmero ou conjunto parcial causa bloqueio intermitente.
13. **DEVERIA** documentar a propriedade dos endereços de saída (quem pediu, qual terceiro lista cada um) e tratar a troca como mudança coordenada. Porque: mudar endereços sem aviso derruba integrações.
14. **DEVERIA** preferir autenticação forte do cliente e filtragem por nome no proxy a depender apenas do IP de origem, quando o terceiro permitir. Porque: IP de origem identifica a rede, não a carga nem a pessoa.
15. **DEVE** acessar serviços gerenciados por ponto de acesso privado quando houver requisito de não usar a internet pública, volume alto ao mesmo serviço ou necessidade de política por serviço; habilitar DNS privado para que o nome público resolva ao endereço privado. Porque: elimina dependência de tradutor e internet e permite restringir a que recursos o ponto de acesso alcança.
16. **DEVE** criar o ponto de acesso privado em pelo menos duas zonas de disponibilidade e manter a carga que o usa nas mesmas zonas. Porque: um ponto de acesso de zona única corta todo o acesso quando essa zona falha.
17. **DEVE** usar DNS e política de acesso do ponto de acesso (quem pode usá-lo, para quais recursos) como controles; o endereço privado sozinho não autoriza. Porque: o ponto de acesso é um caminho de rede, não uma decisão de autorização.
18. **DEVE** conectar rede local ou de parceiro com ao menos dois caminhos independentes (dois túneis em equipamentos ou endpoints distintos; idealmente dois enlaces de operadoras ou rotas físicas diferentes), com roteamento dinâmico, e testar o failover. Porque: manutenção, falha de equipamento e de circuito são rotina; túnel único é ponto único de falha.
19. **DEVERIA** usar roteamento dinâmico (protocolo de roteamento de borda) em vez de rotas estáticas quando houver mais de um caminho ou mais de poucos prefixos, e filtrar prefixos aceitos e anunciados nos dois lados. Porque: o failover e a atualização de rotas ficam automáticos; filtros evitam vazamento e desvio de tráfego.
20. **DEVE** ajustar MTU e MSS dos túneis (descontando o cabeçalho de encapsulamento) e permitir mensagens de descoberta de MTU. Porque: pacotes grandes descartados silenciosamente travam conexões em transferências maiores.
21. **DEVERIA** usar túnel cifrado sobre o enlace dedicado quando o requisito for confidencialidade fim a fim ou conformidade, e não apenas privacidade de caminho. Porque: enlace dedicado é privado, não é cifrado por padrão.
22. **DEVE** dimensionar gateways compartilhados (banda agregada, pacotes por segundo, fluxos simultâneos, banda por fluxo) para o conjunto de raios, e escalar horizontalmente com mais concentradores quando o teto for alcançado. Porque: o gateway limita o tráfego independentemente da capacidade do circuito.
23. **DEVE** garantir que serviços de inspeção ou roteamento no concentrador usem o mesmo resolvedor de nomes que as cargas que atendem, se filtrarem por nome. Porque: resoluções diferentes para o mesmo nome fazem o filtro bloquear tráfego legítimo.
24. **DEVE** configurar resolução entre redes de forma centralizada: encaminhamento condicional de saída (domínios da outra rede ao resolvedor dela) e de entrada (resolvedor da outra rede consulta o concentrador), compartilhado com todos os raios. Porque: um resolvedor por raio multiplica custo e configuração e deixa nomes inconsistentes.
25. **DEVE** manter zonas de nomes privadas sem sobreposição dentro de uma mesma rede e tratar nomes de pontos de acesso privados como parte dessas zonas, associando-as ao concentrador quando a rede local também precisar resolvê-los. Porque: sem isso, a rede local resolve o endereço público do serviço e sai pela internet, anulando o ponto de acesso.
26. **EVITAR** tradução de endereços para resolver sobreposição quando renumerar é viável. Porque: a tradução esconde o endereço real, exige DNS diferente por lado (split-horizon), complica rastreio e depuração e vira dependência permanente.
27. **DEVE**, se a tradução for inevitável, alocar uma faixa secundária roteável e não sobreposta em cada lado, gerida pelo time de rede, traduzir a origem no lado que inicia e expor o destino por endereço roteável do outro lado, com DNS próprio para cada visão. Porque: apenas faixas únicas e roteáveis atravessam o concentrador.
28. **EVITAR** ponto de acesso privado quando a comunicação for bidirecional, usar muitas portas ou UDP, ou exigir afinidade a um servidor específico. Porque: o modelo é unidirecional, ancorado em um balanceador de camada 4 e orientado a cliente-servidor.
29. **DEVE** documentar topologia, tabelas de rota, domínios encaminhados, endereços de saída e prefixos anunciados como infraestrutura como código versionada. Veja [15-infraestrutura-como-codigo](./15-infraestrutura-como-codigo.md). Porque: rede configurada à mão diverge e é a causa mais comum de falhas difíceis de reproduzir.
30. **DEVERIA** coletar logs de fluxo e métricas de gateways, tradutor, túneis e resolvedores com filtros por origem, destino e porta, e manter sondas ativas de conectividade ponta a ponta. Porque: falha de conectividade tem muitas causas; é preciso saber onde o pacote morreu.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas redes precisam trocar IP livre, faixas disjuntas, poucas redes | Emparelhamento direto | Concentrador |
| Muitas redes, saída/entrada centralizadas, rede local conectada | Concentrador regional com tabelas de rota por segmento | Malha limitada de emparelhamentos |
| Spokes precisam se falar, mesmo ambiente, tráfego pesado | Emparelhamento direto raio a raio | Rotear pelo concentrador (inspeção, um salto a mais) |
| Um consumidor precisa de um serviço específico de outra rede | Ponto de acesso privado ao serviço | Emparelhamento ou concentrador com regras estritas |
| Faixas sobrepostas, serviço único, cliente-servidor TCP | Ponto de acesso privado | Se multiporta, UDP ou bidirecional: NAT privado com faixas secundárias |
| Faixas sobrepostas e renumeração viável | Renumerar | Ponto de acesso privado; depois NAT privado |
| Rede local com requisito de custo baixo, tolerância à variabilidade, urgência | Túnel cifrado sobre a internet, dois túneis, roteamento dinâmico | Enlace dedicado |
| Requisito de desempenho previsível, volume alto, latência estável | Enlace dedicado, redundante, com segundo caminho (túnel) de contingência | Túnel cifrado |
| Dedicado + confidencialidade exigida | Túnel cifrado sobre o enlace dedicado | Só o enlace |
| Banda de um túnel insuficiente | Mais túneis com divisão de carga por caminho de igual custo (ECMP) ou túneis de maior banda | Enlace dedicado |
| Carga privada precisa de internet, sem exigência de controle por nome | Tradutor gerenciado por zona | Proxy de saída |
| Necessidade de lista de destinos por nome, auditoria por chamada ou identidade da origem | Proxy de saída (com tradutor atrás para o IP) | Tradutor com regras de firewall por IP |
| Terceiro exige lista de permissão por IP | Endereços públicos reservados no tradutor/proxy, prefixo contíguo | Contratar saída dedicada ou publicar por ponto de acesso privado |
| Tradutor esgota portas para um destino | Mais endereços no tradutor, mais tradutores por sub-rede, pool de conexões | Ponto de acesso privado ao destino, se for serviço gerenciado |
| Serviço gerenciado com alto volume ou requisito de não usar a internet | Ponto de acesso privado com DNS privado em ≥2 zonas | Saída por tradutor |
| Rede local precisa resolver nomes de pontos de acesso e zonas privadas | Resolvedor de entrada centralizado + encaminhamento condicional de saída | Duplicar zonas na rede local (evitar) |

> Nota (posição minoritária): parte das referências de ponto de acesso privado aceita o endpoint de zona única em ambientes não críticos para reduzir custo (cobrança por ponto por zona). A posição dominante para produção é duas ou mais zonas.

> Nota (posição minoritária): o concentrador gerenciado pelo provedor reduz operação, enquanto o concentrador mantido pelo cliente dá mais controle (aparelhos virtuais próprios, custo, limites de assinatura) e é preferido quando há requisitos que o gerenciado não cobre. A escolha é custo operacional versus flexibilidade; ambas são válidas.

## Checklist

**Ao planejar**

- [ ] Existe um plano de endereçamento único e hierárquico, com ferramenta de registro, cobrindo nuvem, rede local, parceiros e outros provedores.
- [ ] Faixas das redes a interligar foram comparadas; sobreposições estão listadas e têm decisão (renumerar, ponto de acesso privado ou NAT privado).
- [ ] A topologia (emparelhamento, concentrador, quantidade de concentradores por região) e as tabelas de rota por segmento estão definidas.
- [ ] Cada conexão com rede local ou parceiro tem pelo menos dois caminhos independentes e plano de failover testável.
- [ ] Tipo de enlace (túnel, dedicado, dedicado com túnel) escolhido contra requisitos de desempenho, confidencialidade, prazo e custo.
- [ ] Saída para a internet: tradutor por zona ou proxy; endereços reservados; conjunto de endereços e orçamento de portas calculados pelo pico de conexões por destino.
- [ ] Lista de terceiros que exigem lista de permissão, com os endereços a comunicar e o processo de mudança.
- [ ] Serviços gerenciados que terão ponto de acesso privado, em quais zonas, com DNS privado e política.
- [ ] Resolução de nomes entre redes desenhada (encaminhamento condicional nos dois sentidos, centralizado).
- [ ] Limites de gateways (banda, pacotes por segundo, fluxos) comparados à demanda agregada.
- [ ] Alarmes e logs de fluxo definidos antes da entrada em produção.

**Ao revisar**

- [ ] Nenhuma carga privada possui endereço público próprio sem justificativa.
- [ ] Cada zona usa o tradutor da própria zona; métrica de alocação de portas e conexões ociosas existe e tem alarme.
- [ ] Conexões longas têm keep-alive menor que o tempo de inatividade do tradutor; clientes reutilizam conexões.
- [ ] O conjunto de endereços de saída está documentado, é estável e coincide com o que cada terceiro permitiu.
- [ ] O failover do túnel ou do enlace foi exercitado, com medição do tempo de convergência.
- [ ] MTU/MSS ajustados; transferência grande testada ponta a ponta pelo túnel.
- [ ] Rede local resolve o nome do serviço gerenciado para o endereço privado, não o público.
- [ ] Prefixos anunciados e aceitos estão filtrados; nenhum vazamento de rotas.
- [ ] Rede, rotas, resolvedores e pontos de acesso estão em código versionado.
- [ ] Segmentação interna e políticas de controle de saída (consulte [26-segmentacao-de-rede](./26-segmentacao-de-rede.md) e [seguranca-por-design](../seguranca-por-design/)) foram aplicadas em cima da conectividade.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Redes de ambientes ou unidades com o mesmo prefixo "porque era o padrão" | Registro central de faixas com validação de sobreposição; renumerar antes de interligar |
| Tabela de faixas mantida em planilha manual | Ferramenta de gestão de endereços com alocação automática |
| Malha de emparelhamentos entre dezenas de redes | Concentrador regional com rotas por segmento |
| Rota pelo concentrador a todos os raios sem política: "tudo fala com tudo" | Tabelas de rota por segmento e regras explícitas de quem fala com quem |
| Um único tradutor para todas as zonas | Um por zona, roteamento por zona |
| Falhas aleatórias de novas conexões a um mesmo destino em horários de pico | Medir erros de alocação de portas; mais endereços de saída, mais tradutores, pool de conexões |
| Conexões longas (consultas, streaming) quebram após alguns minutos ociosos | Keep-alive TCP menor que o tempo de inatividade; reconexão tratada |
| Terceiro bloqueia a integração depois de uma troca de infraestrutura | Endereços de saída reservados e documentados; mudança coordenada |
| Saída fixa baseada em um endereço de uma máquina específica | Endereço reservado no tradutor ou proxy, independente de instâncias |
| Chamadas a serviço gerenciado saem pelo tradutor, consomem portas e passam pela internet | Ponto de acesso privado com DNS privado |
| Ponto de acesso privado em uma só zona em produção | Duas ou mais zonas, carga co-localizada |
| Rede local acessa o serviço gerenciado pelo endereço público apesar do ponto de acesso | Encaminhamento de DNS de entrada ao resolvedor do concentrador |
| Túnel único para a rede local | Dois túneis, roteamento dinâmico, segundo caminho |
| Transferências grandes pelo túnel travam, pequenas funcionam | Ajustar MTU/MSS; liberar mensagens de descoberta de MTU |
| Enlace dedicado sem cifragem em ambiente com requisito de confidencialidade | Túnel cifrado sobre o enlace |
| NAT entre redes sobrepostas "por enquanto" há anos | Plano de renumeração com data; reduzir a tradução a casos isolados |
| Resolvedor próprio em cada raio, zonas duplicadas | Resolvedor central compartilhado, regras de encaminhamento por domínio |
| Filtro por nome no concentrador bloqueia tráfego legítimo | Mesmo resolvedor para o filtro e para as cargas |
| Gateway do concentrador saturado enquanto o circuito tem folga | Aceleração por caminho alternativo ao gateway, ou mais concentradores na região |
| Todas as regiões dependem de um concentrador | Um concentrador por região, regionalmente isolados (veja [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)) |

## Exemplo agnóstico

Topologia de uma região, em pseudocódigo declarativo:

```
plano_de_enderecos:
  raiz: 10.0.0.0/8
  rede_local:           10.10.0.0/16
  parceiro_A:           10.20.0.0/24
  regiao_1:             10.100.0.0/14      # resumo anunciado; contém os três blocos abaixo
    concentrador:       10.100.0.0/20
    raio_prod:          10.101.0.0/16
    raio_nao_prod:      10.102.0.0/16
  reservado_regiao_2:   10.104.0.0/14      # crescimento; não cruza com a região 1

concentrador regiao_1:
  gateway_externo: [tunel_cifrado(rede_local, caminhos=2), tunel_cifrado(parceiro_A, caminhos=2)]
  roteamento: dinamico, filtro_aceita=[10.10.0.0/16, 10.20.0.0/24], filtro_anuncia=[10.100.0.0/14]
  tabela_rota "producao":  [raio_prod -> concentrador, rede_local -> gateway_externo]
  tabela_rota "nao_prod":  [raio_nao_prod -> concentrador]    # sem rota para prod
  saida_internet:
    tradutor por zona: {zona_a, zona_b, zona_c}
    enderecos_publicos_reservados: prefixo 203.0.113.0/28      # lista de permissao de terceiros
    sub_rede(zona_x) -> tradutor(zona_x)
  resolucao_de_nomes:
    entrada:  resolvedor_central aceita consultas da rede_local
    saida:    dominio "interno.exemplo" -> resolvedores da rede_local
    compartilhado com todos os raios

raio_prod:
  pontos_de_acesso_privados:
    - servico_gerenciado_fila:   zonas=[a,b], dns_privado=ligado, politica=[somente_fila_X]
    - servico_gerenciado_objetos: zonas=[a,b], dns_privado=ligado
  saida: via concentrador (proxy de saida com lista de destinos por nome)
```

Verificação de orçamento de portas (aritmética neutra):

```
portas_por_endereco_por_destino  ~ 55.000
pico_conexoes_simultaneas_para_destino D = 120.000
uso_maximo = 50%                              # folga para espera final e picos; mesma conta do tópico 18
com 3 zonas e uma fora: 120.000 / 2 = 60.000 por tradutor
enderecos_por_zona = ceil(60.000 / (0,5 * 55.000)) = 3
total reservado = 3 zonas * 3 = 9 endereços   # cabe no /28 (16)
```

Solução para sobreposição de faixas (serviço de A consumido por B, ambos em 10.5.0.0/16):

```
opcao 1: renumerar B
opcao 2: ponto_de_acesso_privado
    provedor A publica servico S atras de balanceador L4
    consumidor B cria interface com IP na faixa de B (ex.: 10.5.9.20) e nome local s.b.interno
    B inicia as conexoes; A nao inicia nenhuma
opcao 3: NAT privado
    A e B recebem faixas secundarias roteaveis (172.20.1.0/24 em A; 172.20.2.0/24 em B)
    origem de B e traduzida para 172.20.2.x ao sair; destino em A e publicado como 172.20.1.10
    DNS de B resolve s.a para 172.20.1.10
```

## Referências

**Livros**

- James Kurose, Keith Ross, *Computer Networking: A Top-Down Approach*, cap. 4 (camada de rede, seção 4.3: endereçamento IPv4 e NAT) — https://www.sfu.ca/~ljilja/ENSC833/News/Kurose_Ross/Chapter_4_v9.0.pdf (slides do capítulo, publicados pelos autores e hospedados em material de curso; aberto) — embasa: funcionamento do NAT (tabela de tradução, reescrita de endereço de origem e porta), vantagens, críticas (violação do princípio fim a fim, travessia de NAT) e o limite das portas.
- Evan Gilman, Doug Barth, *Zero Trust Networks*, cap. 1–2 (modelo de ameaça, rede não confiável) (não aberto: citado por conhecimento consolidado) — embasa: não presumir que a rede privada interligada seja confiável; reforçado por fontes abertas acima (políticas de ponto de acesso e filtros de rota).

**Artigos/papers**

- AWS, *REL02-BP05 Enforce non-overlapping private IP address ranges in all private address spaces where they are connected* (Well-Architected, pilar de confiabilidade) — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_network_topology_non_overlap_ip.html — embasa: regras 1–2 e 26 (faixas disjuntas, gestão central, anti-padrões, alternativas NAT privado e ponto de acesso privado).

**Blogs**

- AWS Networking & Content Delivery Blog, *Connecting Networks with Overlapping IP Ranges* — https://aws.amazon.com/blogs/networking-and-content-delivery/connecting-networks-with-overlapping-ip-ranges (aberto, mas o texto retornou truncado: usado só para confirmar existência e título; o conteúdo técnico vem do whitepaper abaixo) — embasa: as três técnicas para sobreposição (apoiado pelo whitepaper e pela busca que resumiu o artigo).

**Sites/guias de referência**

- Microsoft, *Hub-spoke network topology in Azure* (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/networking/architecture/hub-spoke — embasa: conceito de concentrador/raio, não transitividade do emparelhamento, saída centralizada, SNAT e orçamento de portas pelos endereços públicos, prefixo de endereços públicos, DNS central, concentrador por região, limites de gateway, comunicação raio a raio direta ou via aparelho, mesmo resolvedor para filtro por nome.
- AWS, *NAT gateways* e *NAT gateway basics* (Amazon VPC User Guide) — https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html e https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html — embasa: tradutor público e privado, iniciação só de dentro, limite de 55.000 conexões simultâneas por endereço e destino, até 8 endereços por tradutor, tradutor zonal e resiliência por zona, banda e pacotes por segundo, MTU, ausência de IPsec/fragmentação.
- AWS, *Troubleshoot NAT gateways* — https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html — embasa: queda por inatividade em 350 s com reset, keep-alive, remédios para esgotamento de conexões, IPsec via NAT-T.
- AWS, *What are VPC endpoints?* (PrivateLink whitepaper) e *Access AWS services through AWS PrivateLink* — https://docs.aws.amazon.com/whitepapers/latest/aws-privatelink/what-are-vpc-endpoints.html e https://docs.aws.amazon.com/vpc/latest/privatelink/privatelink-access-aws-services.html — embasa: ponto de acesso privado sem internet/tradutor, DNS privado, múltiplas zonas, serviço não inicia conexão, resolução a partir da rede local via resolvedores.
- AWS, *Building a Scalable and Secure Multi-VPC AWS Network Infrastructure* (whitepaper; páginas de introdução e planejamento de endereços, Transit Gateway, PrivateLink, Private NAT Gateway e DNS) — https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/welcome.html ; /transit-gateway.html ; /aws-privatelink.html ; /private-nat-gateway.html ; /dns.html — embasa: planejamento de IP, concentrador regional, escolha entre emparelhamento, concentrador e ponto de acesso privado, NAT privado com faixas secundárias roteáveis, DNS híbrido com resolvedores de entrada e saída centralizados, lista de IPs aprovados com NAT privado.
- AWS, *Network-to-Amazon VPC connectivity options* — https://docs.aws.amazon.com/whitepapers/latest/aws-vpc-connectivity-options/network-to-amazon-vpc-connectivity-options.html — embasa: matriz de opções (túnel, enlace dedicado, túnel sobre dedicado, SD-WAN), vantagens e limitações, redundância sob responsabilidade do cliente.
- AWS, *Tunnel options for your Site-to-Site VPN connection* — https://docs.aws.amazon.com/vpn/latest/s2svpn/VPNTunnels.html — embasa: dois túneis por conexão, falha de um túnel, limites de banda por túnel, ECMP para escalar, MTU de 1500.
- Google Cloud, *Hybrid and multicloud patterns and practices* — https://docs.cloud.google.com/architecture/hybrid-multicloud-patterns-and-practices — embasa: apenas o enquadramento de domínios de falha em ambientes híbridos (a página aberta não detalha conectividade; o detalhamento veio das demais fontes).
