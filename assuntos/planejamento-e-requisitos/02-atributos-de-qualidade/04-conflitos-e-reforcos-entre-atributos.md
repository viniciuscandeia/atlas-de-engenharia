---
assunto: planejamento-e-requisitos
topico: atributos-de-qualidade/conflitos-e-reforcos-entre-atributos
resumo: Quais atributos de qualidade tendem a entrar em conflito, quais se reforçam, por que isso acontece (mecanismo) e como usar o mapa de interações para antecipar trade-offs antes de escolher a estrutura.
quando_ler: ao priorizar atributos, ao suspeitar que dois requisitos são incompatíveis, ou ao preparar uma análise de trade-offs.
relacionados: [planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, arquitetura-e-estilos, sistemas-distribuidos-e-consistencia, custo-e-eficiencia]
---
# Conflitos e reforços entre atributos de qualidade

Escopo: mapa de **interações** entre atributos e o mecanismo de cada uma. O método de decisão sob conflito (ponderar, registrar, escolher) fica em [Análise de trade-offs arquiteturais](../04-analise-de-trade-offs.md). Catálogo dos atributos: [Atributos de execução](./02-atributos-de-execucao.md) e [Atributos de evolução e operação](./03-atributos-de-evolucao-e-operacao.md).

## Conceitos

**Atributos não se obtêm isoladamente.** Melhorar um atributo costuma afetar outros, às vezes de forma positiva e às vezes negativa. O exemplo canônico: **portabilidade** se obtém isolando dependências de plataforma, o que adiciona camadas e **custa desempenho**. A afirmação de que "quase todo atributo afeta negativamente o desempenho" reflete essa regra: indireção, verificação e instrumentação consomem tempo e recursos.

**Conflito é tendência, não lei.** Saber algo sobre um atributo não informa sobre os outros: depende do sistema. Dois atributos conflitam **quando disputam o mesmo recurso, a mesma decisão estrutural ou o mesmo orçamento** (tempo, dinheiro, complexidade, atenção da equipe). Se disputam, o conflito é real e exige escolha; se não, pode ser possível satisfazer ambos.

**Quatro mecanismos de conflito:**

| Mecanismo | Descrição | Exemplo |
|---|---|---|
| **Indireção** | Isolar para mudar/portar/testar adiciona camada e custo de execução | Modificabilidade e portabilidade x desempenho |
| **Verificação** | Proteger ou validar adiciona trabalho no caminho crítico | Segurança x desempenho e usabilidade |
| **Redundância** | Replicar para disponibilizar adiciona custo, estado a sincronizar e complexidade | Disponibilidade x custo, consistência, simplicidade |
| **Instrumentação** | Observar e testar consome recurso e expõe estado | Observabilidade e testabilidade x desempenho e segurança |

**Reforço ocorre por três vias:** (1) a mesma decisão estrutural serve a ambos (modularidade serve à modificabilidade, à testabilidade e ao isolamento de falhas); (2) um atributo é meio para outro (observabilidade encurta a recuperação e, com isso, melhora a disponibilidade); (3) simplicidade reduz a superfície de falha, de ataque e de mudança.

### Mapa de conflitos frequentes

| Par | Mecanismo | Quando o conflito é agudo | Mitigação típica |
|---|---|---|---|
| Desempenho x segurança | Verificação, criptografia, auditoria no caminho crítico | Latência baixa em fluxo com dado sensível | Verificar na borda, cache de decisões de acesso com expiração curta, dimensionar o custo |
| Desempenho x modificabilidade | Indireção, abstração, contratos genéricos | Caminho quente com forte restrição de latência | Abstrair fora do caminho quente; medir antes de otimizar |
| Desempenho x portabilidade | Camada de independência de plataforma | Uso de capacidade específica de ambiente | Isolar só o que é de fato variável |
| Desempenho x observabilidade/testabilidade | Instrumentação consome recurso | Alta taxa de eventos | Amostragem, instrumentação ajustável em execução |
| Disponibilidade x custo | Redundância e capacidade ociosa | Requisito com mais noves do que o custo da parada justifica | Redundância seletiva por fluxo crítico |
| Disponibilidade x consistência | Replicação distribuída | Particionamento de rede inevitável | Escolher por fluxo o que sacrificar (ver [sistemas distribuídos e consistência](../../sistemas-distribuidos-e-consistencia/)) |
| Disponibilidade x manutenibilidade | Failover e redundância complicam mudança e atualização | Atualizações sem parada | Reduzir o número de modos de falha; automatizar reversão |
| Segurança x usabilidade | Autenticação, confirmações, mensagens opacas | Fluxos de alto volume ou usuários não técnicos | Autenticação adaptativa por risco, boa recuperação de erro |
| Segurança x disponibilidade | Bloqueios e limites podem negar serviço a legítimos | Ataque de esgotamento | Limites por origem, degradação graciosa |
| Segurança x interoperabilidade | Abertura aumenta superfície | Integração com muitos parceiros | Contrato mínimo, autenticação mútua, escopos |
| Segurança x observabilidade | Registros podem vazar dado sensível | Dados pessoais e financeiros | Mascarar e classificar o que é registrado |
| Escalabilidade x consistência | Partição de estado | Transações entre partições | Redesenhar fronteiras de consistência |
| Escalabilidade x custo | Capacidade extra e mais componentes | Crescimento sem controle de custo marginal | Elasticidade com teto, medição por fluxo |
| Escalabilidade x simplicidade | Distribuição introduz coordenação | Sistema pequeno com meta de grande escala | Escalar vertical antes; só distribuir quando a medida exigir |
| Implantabilidade x custo | Ambientes, automação e redundância de lançamento | Muitos ambientes ou clientes | Automatizar o essencial, ambientes efêmeros |
| Usabilidade x eficiência de uso | Confirmações reduzem erro e atrasam peritos | Operações destrutivas | Confirmar só o irreversível; permitir desfazer |
| Reuso x acoplamento | Componente compartilhado liga consumidores | Reuso entre equipes autônomas | Reuso por contrato, ou duplicar com consciência |
| Previsibilidade x média | Cache e especulação reduzem média e pioram pior caso | Sistemas com prazos | Reservar capacidade e medir pior caso |

### Mapa de reforços frequentes

| Decisão ou atributo | Reforça | Como |
|---|---|---|
| **Modularidade / baixo acoplamento** | Modificabilidade, testabilidade, implantabilidade, escalabilidade, isolamento de falha | Fronteiras claras permitem mudar, testar, implantar e escalar por partes |
| **Testabilidade** | Manutenibilidade, implantabilidade, confiabilidade | Confiança para mudar e implantar com frequência |
| **Implantabilidade** | Modificabilidade (tempo de ciclo), disponibilidade (correção rápida) | Pequenas mudanças e reversão reduzem risco e tempo de reparo |
| **Observabilidade** | Disponibilidade, operabilidade, desempenho, segurança | Detecção e diagnóstico rápidos reduzem tempo de reparo e revelam ataque e gargalo |
| **Isolamento de falha** | Disponibilidade, segurança (contenção), testabilidade | Falha ou invasão não se espalha |
| **Idempotência e reprocessamento seguro** | Confiabilidade, recuperabilidade, escalabilidade | Repetição e paralelismo sem efeito duplicado |
| **Simplicidade** | Confiabilidade, segurança, manutenibilidade, custo | Menos partes, menos modos de falha, menos superfície |
| **Separação entre configuração e código** | Implantabilidade, portabilidade, operabilidade | Mesmo artefato em vários ambientes |
| **Contratos explícitos e versionados** | Interoperabilidade, integrabilidade, modificabilidade | Parceiros evoluem sem quebrar |
| **Estado explícito e mínimo** | Escalabilidade, elasticidade, disponibilidade | Instâncias intercambiáveis |

### Aglomerados de atributos

- **Agilidade de entrega** = modificabilidade + testabilidade + implantabilidade (e boa analisabilidade). Costuma ser a tradução arquitetural de "tempo de chegada ao mercado": a necessidade de negócio raramente se reduz a um só atributo.
- **Robustez operacional** = disponibilidade + recuperabilidade + observabilidade + operabilidade.
- **Capacidade** = desempenho + escalabilidade + elasticidade + custo. São otimizados juntos porque custo e carga se ligam.
- **Confiança do usuário** = segurança + privacidade + confiabilidade + usabilidade.

Essa visão em aglomerados evita pedir um atributo isolado quando o objetivo é um efeito de negócio.

### Dependências entre atributos de execução e evolução

Atributos de evolução são, muitas vezes, **meios** dos de execução: a capacidade de corrigir rápido (implantabilidade, testabilidade, observabilidade) define quanto tempo uma falha dura. Já os de execução impõem **custos** à evolução: alta disponibilidade, distribuição e alta segurança aumentam o esforço de mudar. Por isso um conflito pode atravessar as duas classes.

## Regras

1. **DEVE** consultar o mapa de conflitos ao priorizar atributos. Porque: pedir pares conflitantes sem escolher leva a arquitetura medíocre em ambos (anti-padrão de "tudo é prioridade").
2. **DEVE** nomear o mecanismo de cada conflito (indireção, verificação, redundância, instrumentação) e o recurso disputado. Porque: o mecanismo indica a mitigação e se o conflito é real naquele sistema.
3. **DEVE** decidir o conflito **por fluxo ou componente**, não globalmente. Porque: o mesmo par pode ter pesos opostos em fluxos diferentes.
4. **DEVE** registrar cada conflito resolvido como decisão com o atributo sacrificado. Porque: quem mantiver o sistema precisa saber o que foi deliberadamente aceito (ver [decisões e documentação](../../decisoes-e-documentacao/)).
5. **DEVERIA** aproveitar reforços: priorizar atributos que se alimentam (testabilidade, implantabilidade, observabilidade). Porque: melhoram vários atributos de uma vez.
6. **DEVERIA** pensar em aglomerados ao traduzir objetivo de negócio. Porque: "chegar ao mercado rápido" depende de vários atributos simultâneos.
7. **DEVERIA** quantificar o custo do conflito antes de aceitá-lo (latência adicional, custo extra, esforço extra). Porque: a escolha só é racional se medida.
8. **EVITAR** tratar a lista de conflitos como lei. Porque: depende do sistema; teste com protótipo ou análise quando o conflito for crítico.
9. **EVITAR** resolver conflito aumentando o escopo (adicionar camada, componente) sem medir. Porque: indireção sem necessidade piora desempenho e simplicidade.
10. **EVITAR** esconder o conflito em requisito vago ("seguro e fácil de usar"). Porque: o conflito reaparece na implementação, sem dono.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dois atributos prioritários conflitam no mesmo fluxo | Escolher o dominante, registrar o sacrificado e o limite aceitável | Separar os fluxos para que cada um atenda a um atributo |
| O conflito afeta só parte do sistema | Decidir por componente | Decidir globalmente |
| Disponibilidade e consistência competem | Escolher por operação qual priorizar (ver [sistemas distribuídos](../../sistemas-distribuidos-e-consistencia/)) | Manter ambos em sistema único, se escala permitir |
| Segurança e usabilidade competem | Calibrar o controle ao risco do fluxo | Padronizar o controle máximo |
| Custo é teto rígido | Tratar custo como restrição e escolher o que cabe | Tratar custo como atributo negociável |
| Desempenho exige abrir mão de estrutura | Fazer a exceção localizada e documentada | Manter a estrutura e aceitar o custo medido |
| Há dúvida se o conflito é real | Medir com protótipo ou cenário | Assumir o conflito apenas para o orçamento crítico |
| Há reforço disponível | Investir primeiro nele (testabilidade, implantabilidade, observabilidade) | Tratar atributos separadamente |

> Nota (posição minoritária): parte dos praticantes sustenta que muitos conflitos são **falsos** e desaparecem com projeto melhor (por exemplo, segurança e usabilidade convergem com autenticação por risco), enquanto outra parte trata os conflitos como estruturais e inevitáveis ("a melhor arquitetura não existe, só a menos pior"). A posição dominante é a segunda para as grandes disputas (consistência, custo, latência) e a primeira para as menores; por isso o mapa serve para levantar hipóteses, não para encerrar discussão.

## Checklist

**Ao planejar**

- [ ] Cada atributo prioritário foi cruzado com os demais no mapa de conflitos.
- [ ] Para cada conflito há mecanismo, fluxo afetado e atributo que vence.
- [ ] Reforços aproveitáveis foram identificados e priorizados.
- [ ] Objetivos de negócio foram traduzidos em aglomerados de atributos.
- [ ] Conflitos críticos têm plano de verificação (protótipo, medição, cenário).

**Ao revisar**

- [ ] Não há requisitos contraditórios sem decisão registrada.
- [ ] Cada decisão de conflito indica o que foi sacrificado e o limite aceitável.
- [ ] Nenhuma camada ou componente foi acrescentado "para garantir" atributo sem medida.
- [ ] A decisão vale por fluxo ou componente, não só globalmente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todos os atributos marcados como "crítico" | Forçar a seleção dos três a cinco dominantes ([Seleção](./05-selecao-dos-atributos-prioritarios.md)) |
| Requisitos "99,999% disponível, zero perda de dado, baixo custo, simples" ao mesmo tempo | Expor o conflito e escolher por fluxo, ou aumentar orçamento |
| Camadas "genéricas" em caminho quente sem medida | Medir; remover indireção onde custo é visível |
| Instrumentação desligada em produção para ganhar desempenho | Reduzir por amostragem em vez de desligar |
| Autenticação máxima em todo fluxo, inclusive de baixo risco | Calibrar controle por risco |
| Conflito resolvido "por convenção" sem registro | Registrar decisão com o atributo sacrificado |
| Redundância extra em componente que não é crítico | Aplicar redundância só ao caminho crítico |

## Exemplo agnóstico

Registro de resolução de conflito (pseudo-esquema):

```
conflito:
  par: "segurança x usabilidade"
  fluxo: "alterar dado de pagamento"
  mecanismo: "verificação"
  recurso_disputado: "atenção e tempo do usuário"
  decisão:
    vence: "segurança"
    sacrifica: "fluidez do fluxo (autenticação reforçada)"
    limite_aceitável: "<= 1 passo adicional; <= 10 s de acréscimo"
  mitigação: "reforço só quando o risco é alto; recuperação de erro simples"
  verificação: "teste de usabilidade com 8 usuários antes do lançamento"
  revisar_quando: "taxa de abandono do fluxo passar de 5%"

reforço_aproveitado:
  decisão: "observabilidade por fluxo de pagamento desde o início"
  efeito: "reduz tempo de recuperação (disponibilidade) e revela abuso (segurança)"
```

## Referências

**Livros**

- Bass, Clements, Kazman, *Software Architecture in Practice*, capítulo 4 (material de aula oficial do SEI) — https://people.computing.clemson.edu/~johnmc/courses/cpsc881/Chap04.pdf — embasa: atributos não se obtêm isoladamente; saber um atributo não informa outro; localidade e relação entre decisões e atributos.
- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., sumário — https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: capítulo "Working with Other Quality Attributes" e capítulo de avaliação de arquitetura (ATAM) no sumário (conteúdo dos capítulos não aberto: citado por conhecimento consolidado).
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, prévia da editora com sumário — https://api.pageplace.de/preview/DT0400.9781492043423_A49444423/preview-9781492043423_A49444423.pdf — embasa: seção "Trade-Offs and Least Worst Architecture" no capítulo 4 (apenas o sumário foi aberto; o conteúdo vem das notas de leitura abaixo).

**Artigos/papers**

- Mario Barbacci, *Software Quality Attributes and Architecture Tradeoffs*, material do SEI (2003) — https://ewh.ieee.org/r2/southern_nj/BarbacciOct03.pdf — embasa: comunidades distintas com métodos distintos; trade-offs de usabilidade (aprendizado x eficiência, eficiência x erro, aprendizado x segurança).

**Blogs**

- Wiki de arquitetura de software, "Architecture Characteristics" — https://synchronium.github.io/software-architecture-wiki/concepts/architecture-characteristics.html — embasa: segurança x desempenho, implantabilidade e escalabilidade x custo, "menos pior", lista curta de características.
- Notas de leitura sobre Richards e Ford, capítulos 4 e 5 — https://github.com/pkardas/notes/blob/master/books/fundamentals-of-architecture.md — embasa: características se afetam; "a menos pior"; mapeamento de preocupação de negócio para vários atributos (tempo de chegada ao mercado = agilidade, testabilidade, implantabilidade).
- Martin Fowler, página de arquitetura — https://martinfowler.com/architecture/ — embasa: benefícios de microsserviços e outros estilos vêm com custos de distribuição, consistência e maturidade operacional.

**Sites/guias de referência**

- Modelo de qualidade arc42, dimensões — https://quality.arc42.org/dimensions — embasa: dimensões de qualidade se sobrepõem por desenho; uma qualidade tem várias etiquetas.
- Wikipedia, List of system quality attributes — https://en.wikipedia.org/wiki/List_of_system_quality_attributes — embasa: subconjuntos usuais de atributos e agregados (dependabilidade, agilidade).
- Matriz de conflitos e mecanismos: síntese própria, consolidada de conhecimento comum da área (não aberta como fonte única); cada par é plausível e confirmável por análise de cenário.
