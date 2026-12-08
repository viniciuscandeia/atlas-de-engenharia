---
categoria: casos-reais
slug: aws-s3-outage-2017-comando-e-celulas
titulo: "AWS S3 us-east-1 2017: input errado remove capacidade e acelera o particionamento em células"
empresa: "Amazon (AWS)"
ano: 2017
dificuldade: pleno
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, entrega-continua/14-governanca-de-mudancas]
---

# AWS S3 us-east-1 2017: input errado remove capacidade e acelera o particionamento em células

## Contexto e escala

Em 28 de fevereiro de 2017, o Amazon S3 (serviço de armazenamento de objetos da AWS) teve uma interrupção na região Norte da Virgínia (US-EAST-1). O relato oficial descreve a arquitetura mínima necessária: o subsistema de **index** guarda os metadados e a localização de todos os objetos da região e é necessário para atender GET, LIST, PUT e DELETE; o subsistema de **placement** aloca armazenamento para novos objetos nas requisições PUT e depende do index funcionando. A nota não traz números de escala (objetos, requisições, servidores), só diz que o S3 cresceu muito nos últimos anos. Os horários da fonte estão em PST.

## O problema

A equipe do S3 investigava por que o sistema de faturamento (billing) estava lento. Às 9:37, um membro autorizado da equipe executou, a partir de um **playbook** estabelecido, um comando para remover um pequeno número de servidores de um subsistema usado pelo faturamento. Uma das entradas do comando foi digitada errada e um conjunto bem maior de servidores foi removido. Esses servidores sustentavam também os subsistemas index e placement.

Perder uma fatia grande de capacidade obrigou os dois a um **restart completo**, e durante os restarts o S3 não atendeu requisições. Efeito dominó, citado na fonte: o console do S3, o lançamento de novas instâncias EC2, volumes EBS que precisavam de dados de snapshots no S3 e o AWS Lambda foram afetados enquanto as APIs do S3 estavam indisponíveis. Depois, serviços com trabalho acumulado precisaram de tempo extra para se recuperar.

Cronologia da fonte: 12:26 o index já servia GET, LIST e DELETE; 13:18 o index estava totalmente recuperado; o placement terminou às 13:54 e o S3 voltou ao normal. Conta minha, a partir desses horários: 9:37 até 13:54 dá **4h17** até a normalização completa; a recuperação parcial de leitura começou 2h49 depois do comando. O relato não usa "4h17", é derivação.

## Por que a solução óbvia falhou

1. **"Remover capacidade é operação de rotina e o sistema tolera."** A fonte confirma a premissa: os subsistemas são projetados para suportar a remoção ou falha de capacidade significativa com pouco ou nenhum impacto, e repor capacidade é processo central desde o lançamento. O que falhou foi o limite: a ferramenta permitiu remover capacidade demais, rápido demais.
2. **"Reiniciar é o plano de recuperação."** Não se reiniciava por completo index ou placement nas regiões maiores havia muitos anos. Com o crescimento do S3, o restart e as verificações de integridade dos metadados demoraram mais do que o esperado. Um caminho de recuperação que não é exercitado apodrece com a escala.
3. **Playbook e operador autorizado.** O procedimento era estabelecido e quem o executou era autorizado. O erro de input humano não foi barrado por validação da própria ferramenta.
4. **Painel de status.** O console de administração do Service Health Dashboard (SHD) dependia do S3, então a AWS não conseguiu atualizar o status individual dos serviços do início do evento até 11:37. Usou o feed do Twitter @AWSCloud e um banner no SHD. A ferramenta de comunicar a falha caiu com a falha.

## Solução recomendada

O que a AWS declarou que faria, em três frentes:

1. **Remoção mais lenta e com piso de capacidade.** A ferramenta passou a remover capacidade mais devagar e a recusar remoções que levem qualquer subsistema abaixo do nível mínimo exigido, de modo que um input errado não provoque o mesmo evento. Auditoria das outras ferramentas operacionais para checagens parecidas.
2. **Particionar em células.** A AWS descreve células como pequenas partições em que os serviços são quebrados; assim as equipes avaliam e testam a fundo os processos de recuperação até do maior serviço ou subsistema, e o raio de impacto é menor. O index já estava sendo refatorado em células; o particionamento adicional, planejado para mais tarde naquele ano, foi reprioritizado para começar imediatamente.
3. **Tirar a dependência circular do painel de status.** O console do SHD passou a rodar em múltiplas regiões.

```mermaid
flowchart TD
    A["Comando do playbook com um input errado"] --> B["Mais servidores removidos que o planejado"]
    B --> C["Capacidade do index cai"]
    B --> D["Capacidade do placement cai"]
    C --> E["Restart completo do index e verificação dos metadados"]
    D --> F["Restart do placement, depende do index"]
    E --> G["S3 indisponível: GET, LIST, PUT, DELETE"]
    F --> G
    G --> H["Console S3, novas instâncias EC2, EBS com snapshots, Lambda"]
    subgraph Correcao["Correções declaradas"]
      I["Remoção gradual e piso de capacidade por subsistema"]
      J["Index em mais células: restart de parte, não do todo"]
      K["Painel de status multi-região"]
    end
    B -.->|"barra input errado"| I
    E -.->|"restart menor, testável"| J
    G -.-> K
```

## Resultados

A fonte descreve as mudanças, mas **não traz ganho medido** depois delas (nenhum tempo de restart novo, nenhuma taxa de disponibilidade). Os números que ela dá são do evento: 9:37 comando; 12:26 index serve GET, LIST e DELETE; 13:18 index recuperado; 13:54 S3 normal; painel sem atualização até 11:37.

## Lição reaproveitável

Padrão: **ferramentas operacionais com limites de segurança embutidos + partições pequenas, testáveis e reiniciáveis + caminho de recuperação ensaiado + comunicação independente.**

1. **A ferramenta é a última barreira antes do humano errar.** Valide entrada contra um piso (capacidade mínima por subsistema), limite a taxa de remoção, exija confirmação para lotes grandes. Playbook sozinho não protege de digitação.
2. **Células reduzem o raio de impacto e o tempo de recuperação.** Quando a unidade que reinicia é pequena, o restart termina rápido e dá para testá-lo sempre. Um subsistema monolítico por região cresce até o restart completo virar uma interrupção de horas.
3. **Exercite o pior caso de recuperação** (restart a frio de um componente) em escala real ou proporcional, não só a falha de um nó.
4. **Mantenha o canal de comunicação de incidente fora do que pode cair** (painel, página de status, ferramentas de chamado): inferência de boa prática, a fonte relata apenas que o painel dependia do S3 e foi movido para multi-região.

**Quando aplicar:** serviços com um plano de dados grande por região, operações de manutenção que removem capacidade, qualquer sistema com estado centralizado cujo restart é demorado. **Quando não aplicar:** sistemas pequenos em que um restart completo leva minutos e a complexidade de roteamento entre células custa mais do que o ganho; células também exigem uma camada de roteamento própria, que vira ponto de falha crítico (**inferência**, a fonte não aborda).

## Como usar numa entrevista

Cite em: "como reduzir o raio de impacto de uma falha", "como projetar operações de manutenção seguras", "o que fazer quando um componente central precisa reiniciar", "o que você aprende com um postmortem" e "projete um armazenamento de objetos".

Frase pronta: "O caso clássico é o S3 de 2017: um input errado num comando de playbook removeu servidores do index e do placement e os dois precisaram de restart completo, algo que não faziam havia anos. A AWS passou a remover capacidade mais devagar com um piso mínimo por subsistema, auditou outras ferramentas e acelerou o particionamento do index em células, para o restart ser de uma parte pequena e testável."

Aprofundamentos que o entrevistador pode puxar: como escolher o tamanho de uma célula; como rotear para células sem criar ponto único de falha; como testar um restart a frio; dependências circulares entre ferramentas de operação e o sistema que operam.

## Ligações com o Atlas

- [Arquitetura celular e redução do raio de impacto](../../assuntos/resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto.md): o padrão central da correção.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): isolamento como contenção de falha.
- [Estabilidade estática e planos de controle e de dados](../../assuntos/resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md): o painel que dependia do sistema que monitorava.
- [Recuperação rápida e software crash-only](../../assuntos/resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only.md): por que reiniciar precisa ser rápido e ensaiado.
- [Runbooks e automação operacional](../../assuntos/observabilidade-e-operacao/19-runbooks-e-automacao-operacional.md): playbooks e a necessidade de salvaguardas na automação.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): o formato do relato público e as ações corretivas.
- [Governança de mudanças](../../assuntos/entrega-continua/14-governanca-de-mudancas.md): validação de entrada e limites em mudanças operacionais.
- Pergunta relacionada: [Dependência externa lenta ou fora](../incidentes/11-dependencia-externa-lenta-ou-fora.md).

## Referências

**Blogs**
- AWS, *Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region* — https://aws.amazon.com/message/41926/ — embasa: cronologia, subsistemas index e placement, restart completo, correções (remoção gradual com piso, auditoria, células) e dependência do painel de status (fonte primária da empresa)
- Mike Furr (AWS), *Static stability using Availability Zones*, Amazon Builders' Library — https://aws.amazon.com/builders-library/static-stability-using-availability-zones/ — embasa: a definição de plano de controle e plano de dados e o princípio de sistema que continua funcionando com a dependência prejudicada (aplicado à lição do painel de status)

**Sites/guias de referência**
- AWS, *Reducing the Scope of Impact with Cell-Based Architecture*, whitepaper do Well-Architected — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/reducing-scope-of-impact-with-cell-based-architecture.html — embasa: a AWS usa arquitetura celular há mais de uma década para ganhar isolamento de falhas, previsibilidade e testabilidade
