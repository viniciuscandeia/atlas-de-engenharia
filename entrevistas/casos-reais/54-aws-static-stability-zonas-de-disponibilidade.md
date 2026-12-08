---
categoria: casos-reais
slug: aws-static-stability-zonas-de-disponibilidade
titulo: "AWS: estabilidade estática com AZs, separando control plane de data plane"
empresa: "Amazon (AWS)"
ano: 2019
dificuldade: staff
frequencia: media
atlas: [resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, escalabilidade-e-performance/23-elasticidade-e-autoscaling, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao]
---

# AWS: estabilidade estática com AZs, separando control plane de data plane

## Contexto e escala

O artigo "Static stability using Availability Zones" é da Amazon Builders' Library (2019) e descreve como a AWS projeta serviços, em especial o Amazon EC2, para continuar funcionando quando uma Availability Zone (AZ, um datacenter ou grupo de datacenters isolado dentro de uma região) fica comprometida. Os exemplos da fonte usam três AZs de uma região (eu-west-1). A fonte não traz números de escala de tráfego; os números do texto são de capacidade e de probabilidade.

## O problema

Uma AZ pode perder energia, rede ou ficar com falha parcial ("gray failure", como um bug que não aparece nos health checks do balanceador). Num serviço espalhado por três AZs, a perda de uma AZ tira um terço da frota. A pergunta de projeto: como o serviço continua atendendo **durante** o incidente?

## Por que a solução óbvia falhou

A resposta intuitiva é reagir: detectar a AZ ruim e pedir ao Auto Scaling para lançar instâncias novas nas AZs sãs. A fonte explica por que isso é frágil: o caminho de recuperação depende do control plane (a API que faz mudanças, como lançar instância) e de passos específicos da aplicação. Esse caminho é mais complexo e mais propenso a falhar justamente quando o sistema está comprometido; e o control plane de todos os clientes recebe pico de pedidos no mesmo momento (**inferência**: a fonte não cita esse efeito de pico). Além disso, o data plane (roteamento de pacotes, leitura e escrita em volumes) é mais simples e roda em volume muito maior que o control plane, então mira disponibilidade mais alta; depender do control plane para se recuperar rebaixa o data plane ao nível dele.

## Solução recomendada

A AWS chama o princípio de **estabilidade estática**: o sistema continua operando, com o estado que já tem, mesmo com uma dependência comprometida, e a recuperação é estática, sem mudanças dinâmicas disparadas pela falha. A lição da fonte: "esteja pronto para as falhas antes que aconteçam". Quatro peças:

1. **Sobreprovisionamento por AZ.** Com três AZs, a capacidade é sobreprovisionada em 50%, de modo que cada AZ roda a cerca de 66% do nível testado em carga. Perder uma AZ não exige escalar nada: as duas restantes absorvem a carga. Conta (minha, consistente com a fonte): capacidade total de 1,5 vez o pico, 0,5 por AZ; em operação normal cada AZ serve 1/3 do pico, ou 0,33/0,5 = 66%; sem uma AZ, 1/2 do pico em 0,5 de capacidade = 100% do nível testado. A fórmula geral para N AZs, 1/(N-1) de excesso, é **inferência** minha.
2. **Padrões por tipo de carga.** Stateless (active-active): Auto Scaling group em 3 ou mais AZs atrás de balanceador; health checks falhando tiram o tráfego da AZ ruim; o mesmo vale para frotas de workers que consomem SQS. Stateful (active-standby): primário e standby morno em AZs diferentes; no RDS o serviço gerencia o failover repontando o nome DNS ao novo primário; clusters elegem líder entre standbys já existentes em vez de lançar réplicas novas. Dados duráveis são replicados entre AZs (backups no S3, réplicas de leitura), mas essas réplicas não são necessárias para a AZ primária funcionar.
3. **Deploys alinhados às AZs.** Dentro do EC2, o calendário de implantação é zonal: duas AZs da mesma região recebem uma versão em dias diferentes, então um deploy ruim atinge uma AZ, é revertido e as outras ficam intactas. Fluxos de pacotes são projetados para ficar dentro da AZ.
4. **Serviços zonais na cadeia de chamadas.** Se um serviço regional chama outro regional, a chance de uma requisição evitar uma AZ comprometida é 2/3 × 2/3 = 4/9 (premissas simplificadoras da fonte), pior que cara ou coroa. Com N serviços regionais encadeados é (2/3)^N; com serviços zonais chamando zonais, fica constante em 2/3. Por isso o NAT gateway é um recurso zonal, não regional: está no caminho de dados. O custo é do cliente (um NAT gateway e uma tabela de rotas por AZ) e do time do EC2 (gerenciar ambientes zonais). Para a maioria dos serviços externos e muitos internos, regional chamando regional é mais simples e a fonte recomenda isso; zonal fica para componentes críticos do data plane.

O whitepaper de fault isolation da AWS acrescenta padrões complementares: inicialização independente (o serviço sobe degradado se a dependência estiver fora, evitando crash-loop circular), manter o estado existente (a configuração das instâncias fica no data plane como cópia somente leitura da do control plane) e interação assíncrona com filas limitadas.

```mermaid
flowchart TB
    CP["Control plane<br/>(lançar instância, mudar config)"]
    LB["Balanceador + health checks"]
    subgraph AZ1["AZ 1 (~66% da carga testada)"]
        A1["frota"]
    end
    subgraph AZ2["AZ 2 (~66%)"]
        A2["frota"]
    end
    subgraph AZ3["AZ 3 (falha)"]
        A3["frota"]
    end
    LB --> A1
    LB --> A2
    LB -. "health check falha:<br/>tráfego sai" .-> A3
    CP -. "NÃO está no caminho<br/>de recuperação" .-> LB
    A1 -->|"absorve 1/2 do pico<br/>(~100% do testado)"| OK["Serviço segue atendendo"]
    A2 --> OK
```

## Resultados

A fonte não apresenta métrica medida (disponibilidade ou tempo de recuperação) para o conjunto; os números são de projeto: 50% de sobreprovisionamento, cada AZ a ~66%, chance de 2/3 contra (2/3)^N. O que ela afirma de forma qualitativa: com a estratégia, perder uma AZ não depende de nenhuma operação de control plane, e deploys zonais limitam o raio de impacto de uma versão ruim a uma AZ.

## Lição reaproveitável

Padrão: **pré-provisionar capacidade para a falha que você espera, em vez de depender de escalar durante o incidente**, e manter dependências de gerenciamento fora do caminho de recuperação. Complementos: alinhar deploys às mesmas fronteiras de falha e preferir isolamento zonal onde o caminho é crítico.

**Quando aplicar:** serviços com requisito de disponibilidade alto, em que o control plane (ou a API de provisionamento) pode estar degradado durante o incidente; frotas stateless atrás de balanceador; failover de dados com standby morno.

**Quando não aplicar:** cargas tolerantes a indisponibilidade, em que o custo permanente de 50% de capacidade ociosa não se paga (a conta de custo é do projeto, a fonte só cita o custo dos NAT gateways); e quando o número de AZs é 2, em que a fórmula exige 100% de excesso (**inferência**: 1/(N-1) com N=2). Não confunda com autoscaling: ele cobre crescimento de demanda, não substituição durante o incidente.

## Como usar numa entrevista

Cite em: "projete um serviço altamente disponível em multi-AZ", "como sobreviver à queda de uma AZ/região", "autoscaling resolve falha de zona?", "estratégia de deploy seguro" e "control plane vs data plane".

Frase pronta: "Eu não contaria com escalar durante o incidente, porque o control plane está no caminho e também está sob estresse. Com três AZs, sobreprovisiono 50%: cada AZ roda a uns 66% do testado e a perda de uma é absorvida sem nenhuma chamada de API. É o que a AWS chama de estabilidade estática."

Aprofundamentos prováveis: quanto custa e como justificar a capacidade ociosa; como o balanceador detecta a AZ ruim (health checks, e o que fazer com gray failure); por que deploy por AZ em dias diferentes; o que fazer com estado (standby morno e replicação síncrona entre AZs).

## Ligações com o Atlas

- [Estabilidade estática e planos de controle e de dados](../../assuntos/resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md): o conceito geral por trás do caso.
- [Redundância e domínios de falha](../../assuntos/resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha.md): AZ como domínio de falha e quanto de redundância comprar.
- [Arquitetura celular e redução do raio de impacto](../../assuntos/resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto.md): deploys e serviços zonais como forma de limitar o raio de impacto.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): health checks e eleição de líder entre standbys.
- [Elasticidade e autoscaling](../../assuntos/escalabilidade-e-performance/23-elasticidade-e-autoscaling.md): por que escalar reativamente não cobre perda de zona.
- [Elasticidade e capacidade ociosa sob ótica de custo](../../assuntos/custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md): o custo do sobreprovisionamento.
- [Entrega progressiva e verificação pós-implantação](../../assuntos/entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md): o calendário de deploy por AZ.
- Perguntas relacionadas: [Deploy quebrou parte dos usuários](../incidentes/07-deploy-quebrou-parte-dos-usuarios.md), [Circuit breaker](../conceituais/19-circuit-breaker.md).

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: exemplo de planejamento de capacidade N+2 (clusters que quebram a 5.000 QPS, pico de 19.000 QPS, cerca de seis clusters) como contraponto ao sobreprovisionamento por AZ; é outra empresa, não a AWS

**Artigos/papers**
- AWS, *Fault isolation boundaries*, seção "Static stability" — https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/static-stability.html — embasa: definição de estabilidade estática, pré-provisionamento, manter estado existente, inicialização independente e interação assíncrona (fonte primária da empresa)

**Blogs**
- Amazon Builders' Library, *Static stability using Availability Zones* — https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones — embasa: 50% de sobreprovisionamento, ~66% por AZ, deploys zonais, 2/3 contra (2/3)^N, NAT gateway zonal (fonte primária da empresa)
