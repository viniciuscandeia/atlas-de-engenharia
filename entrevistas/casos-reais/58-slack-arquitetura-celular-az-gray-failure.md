---
categoria: casos-reais
slug: slack-arquitetura-celular-az-gray-failure
titulo: "Slack: migração para arquitetura celular após falha cinzenta de rede entre AZs"
empresa: "Slack"
ano: 2023
dificuldade: staff
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, escalabilidade-e-performance/13-balanceamento-de-carga, infraestrutura-e-runtime/23-descoberta-de-servicos]
---

# Slack: migração para arquitetura celular após falha cinzenta de rede entre AZs

## Contexto e escala

O Slack, plataforma de mensagens corporativas, publicou em 22/08/2023 (Cooper Bethea, engenharia de nuvem) o primeiro post de uma série sobre a migração para uma arquitetura celular. A maior parte do Slack roda na região us-east-1 da nuvem pública, espalhada por várias zonas de disponibilidade (AZs). A frota é heterogênea: os serviços do caminho de requisição são escritos em Hack, Go, Java e C++, e há três sistemas de descoberta de serviços convivendo (Envoy xDS, Consul e DNS). O armazenamento principal é o Vitess (camada de sharding sobre MySQL), com consistência forte: cada escrita em um shard precisa de um primário disponível. O post não traz totais de hosts, serviços ou requisições, e o SLA citado é de 99,99%, que permite menos de 1 hora de indisponibilidade total por ano.

## O problema

Em 30/06/2021, às 11h45 PDT, um link de rede que conecta uma AZ a várias outras começou a falhar de forma intermitente. Às 12h33 o provedor retirou o link de serviço e tudo voltou; após verificações automáticas o link foi reinserido. Às 17h22 o mesmo link falhou do mesmo jeito e, às 17h31, o provedor o removeu em definitivo. Durante as falhas os usuários viram erros, embora o Slack já fosse multi-AZ.

O post chama isso de **falha cinzenta** (*gray failure*): componentes diferentes têm visões diferentes de quem está de pé. Sistemas dentro da AZ afetada enxergavam a própria AZ como saudável e as outras como mortas, e o inverso valia do lado de fora. O paper de Huang et al. (HotOS 2017) dá o nome técnico: *differential observability*, quando quem sofre a falha e quem a detecta enxergam coisas diferentes.

Por que um link ruim virava erro para o usuário: uma requisição de API pode se desdobrar em centenas de RPCs, e os frontends precisam registrar falhas antes de excluir um backend; com falha intermitente, a fração de requisições que tocava o caminho ruim ao menos uma vez era grande (**inferência**: probabilidade de falha cresce com o fan-out). Somado ao Vitess exigindo primário disponível por shard, a redundância entre AZs não protegia.

## Por que a solução óbvia falhou

**Solução óbvia: redundância multi-AZ com failover automático.** Espalhar réplicas por AZs e deixar health checks e retentativas excluírem backends ruins. Falhou por três motivos, todos dependentes do tipo da falha:

1. Detectores de falha pensam em "vivo ou morto". Num link intermitente cada observador tem uma opinião diferente, e a exclusão automática de backends vira ruído (o paper de Huang et al. diz que redundância e detecção podem até agravar a situação em falhas cinzentas).
2. Todo serviço conversando com todas as AZs significa que a degradação de uma AZ contamina o caminho de todas as requisições: o raio de impacto é a frota inteira.
3. Os autores avaliaram que remediação automática de falha cinzenta seria complexa demais e optaram por deixar a decisão com um humano, que precisa de um botão confiável: tirar uma AZ do ar, rápido e sem erros.

## Solução recomendada

O que o Slack fez: tratar **cada AZ como uma célula** e tornar as células drenáveis ("AZs are cells, and cells may be drained").

**Silo.** Um serviço é *siloed* quando só recebe tráfego da própria AZ e só envia tráfego upstream para servidores da própria AZ. Cada serviço vira N serviços virtuais, um por AZ. Consequência: ao desviar as requisições de usuário para fora de uma AZ, os serviços internos dela ficam sem trabalho e se aquietam sozinhos. O post diz que todos os serviços existem em todas as AZs, mas não lista as exceções ao silo; isso fica para o post seguinte.

**Drain.** Os balanceadores de borda migraram de HAProxy para Envoy ao longo de vários anos. A configuração vem do Rotor, plano de controle xDS interno. Para drenar uma AZ, o Rotor repondera os clusters por AZ nos Envoy de borda (clusters ponderados e pesos dinâmicos via RTDS); peso zero impede novas requisições, as em andamento terminam normalmente.

Requisitos declarados: (1) tirar o máximo de tráfego de uma AZ em até 5 minutos (meta de projeto, não medição); (2) sem erros visíveis ao usuário; (3) drain e undrain incrementais, até cerca de 1% do tráfego; (4) o mecanismo não pode depender de recursos dentro da AZ drenada. As bordas rodam em regiões separadas e o plano de controle é replicado regionalmente, sobrevivendo à perda de uma AZ.

```mermaid
flowchart TD
    U[Usuários] --> E[Envoy de borda<br/>fora da AZ drenada]
    R[Rotor<br/>plano de controle xDS] -- "pesos por AZ via RTDS" --> E
    OP[Operador decide drenar] --> R
    E -- "peso 33%" --> A[AZ-a: célula]
    E -- "peso 33%" --> B[AZ-b: célula]
    E -- "peso 0%: drenada" --> C[AZ-c: célula com falha]
    subgraph Silo
      A --> A2[serviços internos só da AZ-a]
      B --> B2[serviços internos só da AZ-b]
      C --> C2[serviços internos só da AZ-c<br/>ficam sem trabalho]
    end
```

## Resultados

O post não reporta tempos de drain medidos, taxa de erros nem resultado de incidentes após a migração. O único dado mostrado é um gráfico de consultas por segundo por AZ, em que o tráfego de uma AZ migra para duas outras em três degraus, convergindo para divisão uniforme; os autores leem os "joelhos" do gráfico como evidência de baixo tempo de propagação e granularidade fina. A meta de 5 minutos é objetivo, não resultado. Quem citar este caso numa entrevista não deve inventar ganho numérico.

## Lição reaproveitável

Padrão: **domínio de falha como unidade operacional + alavanca única de desvio de tráfego na borda**.

1. Quando a falha é parcial e ambígua, detecção automática perde; invista em um *drain* rápido, gradual e independente do que está quebrado, acionado por julgamento humano.
2. Para o drain funcionar, o tráfego interno precisa ser alinhado à célula (silo); senão desviar a borda não alivia nada.
3. O plano de controle do drain não pode morar na célula que se quer drenar.

**Quando aplicar:** sistema multi-AZ com muitos serviços e fan-out alto, SLA apertado, histórico de falhas parciais de rede ou de dependência.

**Quando não aplicar:** sistema pequeno, sem fan-out relevante, onde multi-AZ simples basta; ou quando o estado compartilhado (banco com primário único) não cabe no silo: o primário do Vitess, por exemplo, só ocupa uma AZ por vez (**inferência**), então a célula não é totalmente independente e esse caso precisa de tratamento à parte. Silo também custa capacidade: cada AZ restante precisa absorver a carga da drenada (**inferência**: dimensionar com folga N+1 por AZ).

## Como usar numa entrevista

Cite em: "como tolerar a queda de uma AZ", "como reduzir o raio de impacto", "falha parcial/intermitente de rede", "multi-região vs multi-AZ", "como você faria um failover seguro" e perguntas de staff sobre degradação sem alerta claro.

Frase pronta: "Em falha cinzenta o health check não decide: o Slack viu um link intermitente derrubar um sistema multi-AZ. A resposta deles foi tratar cada AZ como célula, com serviços siloed, e ter um botão que repondera os clusters no Envoy via plano de controle, com meta de tirar o tráfego em 5 minutos. Eu faria igual: silo por AZ, drain gradual na borda e plano de controle fora da célula."

## Ligações com o Atlas

- [Arquitetura celular e redução do raio de impacto](../../assuntos/resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto.md): o padrão geral de células, roteador de células e blast radius.
- [Estabilidade estática e planos de controle e de dados](../../assuntos/resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md): por que o plano de controle do drain não pode depender da célula afetada.
- [Redundância e domínios de falha](../../assuntos/resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha.md): AZ como domínio de falha e limite da redundância ingênua.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): por que detectores binários falham em falhas parciais.
- [Modos de falha em sistemas distribuídos](../../assuntos/resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos.md): falha cinzenta e visões divergentes entre observadores.
- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): balanceamento ponderado na borda.
- [Descoberta de serviços](../../assuntos/infraestrutura-e-runtime/23-descoberta-de-servicos.md): xDS, Consul e DNS e a dificuldade de ter AZ-awareness em cada um.
- Perguntas relacionadas: [Erro 502 intermitente](../incidentes/06-erro-502-intermitente.md), [Balanceador L4 vs L7](../conceituais/10-balanceador-l4-vs-l7.md).

## Referências

**Artigos/papers**
- Peng Huang et al., *Gray Failure: The Achilles' Heel of Cloud-Scale Systems*, HotOS 2017 — https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/paper-1.pdf — embasa: definição de falha cinzenta e *differential observability*; redundância e detecção podem agravar o problema

**Blogs**
- Cooper Bethea, *Slack's Migration to a Cellular Architecture*, Slack Engineering, 2023 — https://slack.engineering/slacks-migration-to-a-cellular-architecture/ — embasa: incidente de 30/06/2021, definição de célula e silo, mecanismo de drain com Rotor e Envoy, meta de 5 minutos, desafios (fonte primária da empresa)

**Sites/guias de referência**
- AWS Well-Architected, *What is a cell-based architecture?* — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html — embasa: definição geral de célula (instância isolada, sem estado compartilhado) e do roteador de células
- Envoy, *Load balancing overview* — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/overview — embasa: planos de controle podem ajustar pesos de endpoints ou localidades (afirmação mínima; a página não detalha clusters ponderados nem RTDS)
