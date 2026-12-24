---
assunto: "planejamento-e-requisitos"
topico: "atributos-de-qualidade/atributos-de-execucao"
resumo: "Catálogo dos atributos observáveis com o sistema rodando (desempenho, escalabilidade, elasticidade, disponibilidade, confiabilidade, segurança, proteção, usabilidade, interoperabilidade, compatibilidade, adequação funcional): definição precisa, o que cada um exige do sistema, perguntas de descoberta e medidas típicas."
quando_ler: "ao descobrir ou definir atributos de tempo de execução de um sistema novo, ou ao conferir se uma definição de requisito está precisa."
relacionados: [planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, seguranca-por-design, produto-ux-e-processo, apis-e-contratos]
---
# Atributos de execução

Escopo: o que cada atributo **significa** e **exige do sistema**. Táticas para alcançá-los ficam nos assuntos próprios (links em cada item). Como transformar em cenário mensurável: [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md). Atributos de evolução e operação: [Atributos de evolução e operação](./03-atributos-de-evolucao-e-operacao.md).

## Conceitos

**Qualidade de execução** é a que se mede com o sistema funcionando (possivelmente um número infinito de vezes): resposta, falha, ataque, uso. O estímulo vem do ambiente (carga, falha, ataque, usuário) e a resposta é observável.

### Desempenho (eficiência de desempenho)

- **Definição.** Resposta, utilização de recursos e vazão do sistema sob condições declaradas. Subcaracterísticas do modelo normativo: comportamento no tempo, utilização de recursos, capacidade.
- **Preocupações centrais** (taxonomia do SEI): **latência** (tempo para responder a um evento específico), **vazão** (número de eventos atendidos por intervalo), **capacidade** (demanda máxima suportada mantendo latência e vazão exigidas) e **modos** (mudança de demanda e recursos ao longo do tempo).
- **Fatores.** Externos (quanto de recurso cada requisição consome, padrão de chegada) e internos (recursos disponíveis, políticas de escalonamento e alocação).
- **O que exige do sistema.** Orçamento de latência por etapa do caminho crítico; controle de recursos compartilhados (filas, bloqueios, conexões); partição de função; mecanismos de monitoração e ajuste embutidos; modelo de carga declarado.
- **Confusão comum.** Desempenho **não é só velocidade**. Para sistemas com prazos, o que importa é **previsibilidade** (cumprir o limite de cada serviço, inclusive no pior caso), não a média. Técnicas que reduzem a média (cache, paralelismo especulativo) podem tornar o pior caso imprevisível. Medir sempre percentis, não só médias.
- **Pergunta de descoberta.** Qual a pior espera que um usuário (ou um sistema chamador) tolera, em que volume e em que horário?
- **Medidas típicas.** Latência em percentis (p50, p95, p99), vazão sustentada, utilização de recursos no pico, tamanho de fila.
- Detalhes: [escalabilidade e performance](../../escalabilidade-e-performance/).

### Escalabilidade

- **Definição.** Capacidade de tratar cargas **crescentes ou decrescentes**, incluindo a facilidade de ajustar a capacidade para variabilidade de carga. Na versão popular: absorver mais trabalho adicionando recursos.
- **O que exige do sistema.** Que o custo por unidade de trabalho não cresça de forma não linear: ausência de ponto único de serialização (um bloqueio global, um único escritor, um único nó coordenador), partição do estado, componentes sem afinidade de sessão.
- **Dimensões de crescimento a nomear.** Usuários simultâneos, volume de dados, taxa de eventos, número de clientes (inquilinos), número de integrações, tamanho de equipe. Escalar uma dimensão não escala as outras.
- **Pergunta de descoberta.** Em 12 e 36 meses, quanto de cada dimensão, e com que custo marginal aceitável?
- **Medidas típicas.** Carga máxima atendida dentro do objetivo de latência; custo por unidade de carga; eficiência de escala (ganho de vazão por recurso adicionado).

### Elasticidade

- **Definição.** Capacidade de ajustar a capacidade **de forma rápida e automática** a picos súbitos e aliviar depois. Difere de escalabilidade: escalabilidade trata crescimento sustentado; elasticidade trata variação brusca. Exigem abordagens distintas.
- **O que exige do sistema.** Componentes sem estado local relevante, inicialização rápida, descoberta dinâmica de instâncias, limites de custo para evitar escala descontrolada.
- **Pergunta de descoberta.** A carga tem picos imprevisíveis (campanhas, eventos, fechamento de mês) ou crescimento gradual?
- **Medidas típicas.** Tempo para atingir a capacidade-alvo após o pico; capacidade ociosa média; custo da faixa elástica.

### Disponibilidade

- **Definição.** Capacidade do produto de estar **operacional e acessível quando requerido**. Medida do tempo em que o sistema está no ar e correto; depende da frequência de falhas (tempo entre falhas) e da duração da recuperação.
- **Relação básica.** Disponibilidade = tempo médio até falha ÷ (tempo médio até falha + tempo médio de reparo). Disponibilidade sobe reduzindo falhas **ou** encurtando a recuperação. Detecção rápida costuma render mais que prevenção perfeita.
- **O que exige do sistema.** Detecção de falha, redundância de componentes e caminhos críticos, chaveamento ao vivo, estratégia sistêmica de recuperação de erro, reinício rápido, degradação controlada.
- **Tabela de referência (orçamento anual de indisponibilidade).**

| Disponibilidade | Indisponibilidade por ano | Por mês (30 dias) |
|---|---|---|
| 99% | ~3,65 dias | ~7,2 h |
| 99,9% | ~8,8 h | ~43 min |
| 99,99% | ~52,6 min | ~4,3 min |
| 99,999% | ~5,3 min | ~26 s |

- **Pergunta de descoberta.** Quanto custa uma hora fora do ar em cada fluxo, e a qualquer hora ou só em janelas de negócio?
- **Medidas típicas.** Percentual de tempo disponível, tempo de detecção, tempo de recuperação, janelas de manutenção planejada contadas ou não.
- Detalhes: [resiliência e tolerância a falhas](../../resiliencia-e-tolerancia-a-falhas/).

### Confiabilidade, tolerância a falhas e recuperabilidade

- **Definição.** **Confiabilidade**: capacidade de executar funções especificadas, em condições especificadas, por um período especificado; na linguagem de dependabilidade, **continuidade do serviço**. Compõe-se de ausência de falhas, disponibilidade, tolerância a falhas e recuperabilidade.
  - **Tolerância a falhas**: operar como pretendido apesar de falhas de hardware ou software.
  - **Recuperabilidade**: após interrupção ou falha, recuperar os dados afetados e restaurar o estado desejado.
- **Vocabulário de dependabilidade** (taxonomia do SEI): **falha** (o sistema se afasta do comportamento esperado), **erro** (estado que pode levar a falha se não corrigido), **falta** (causa suposta do erro). Meios: prevenção, remoção, previsão e tolerância a faltas.
- **Disponibilidade x confiabilidade.** Disponibilidade é prontidão para uso; confiabilidade é continuidade sem interrupção. Um sistema que cai por 1 ms a cada hora tem disponibilidade acima de 99,9999% e, mesmo assim, baixa confiabilidade para uma sessão que dura horas e não tolera interrupção.
- **O que exige do sistema.** Modelo de falhas declarado (o que pode falhar e como), tratamento explícito de cada modo, idempotência de operações repetíveis, estado recuperável (dados e fluxo), limites de dano (isolamento de falha).
- **Medidas típicas.** Tempo médio até falha, tempo médio de reparo, objetivo de ponto de recuperação (quanto dado se aceita perder) e objetivo de tempo de recuperação (quanto tempo parado se aceita), taxa de erro por operação.

### Segurança

- **Definição.** Grau em que o produto se defende de ataques de agentes maliciosos e protege informação, de modo que cada pessoa ou sistema tenha o acesso correspondente à sua autorização. Na formulação clássica: resistir a tentativas não autorizadas de uso ou alteração de comportamento **sem deixar de atender usuários legítimos**.
- **Subcaracterísticas.**

| Subcaracterística | Garante |
|---|---|
| Confidencialidade | dado acessível só a quem está autorizado |
| Integridade | dado e sistema não alterados ou apagados sem autorização, por ação maliciosa ou erro de máquina |
| Não repúdio | ações e eventos podem ser provados, não negados depois |
| Responsabilização | cada ação rastreável a uma entidade única |
| Autenticidade | identidade de sujeito ou recurso pode ser provada |
| Resistência | o sistema continua operando sob ataque |

- **Particularidade.** Segurança é **relativa à ameaça**: o sistema é mais ou menos seguro conforme quem ataca e com que meios. Por isso o requisito começa por **modelo de ameaça** (ativos, atacantes, superfícies), não por lista de controles. Segurança tem aspecto de disponibilidade (negação de serviço) e de integridade, e conflita com usabilidade e com desempenho.
- **O que exige do sistema.** Minimizar pontos de entrada, separar privilégios, autenticar e autorizar em toda fronteira, registrar de forma inviolável, proteger dados em trânsito e em repouso, detectar atividade anômala.
- **Pergunta de descoberta.** Quais dados e ações, se expostos ou forjados, causam o pior dano, e quem tem motivo para tentar?
- **Medidas típicas.** Resultado de revisão de ameaças e testes de intrusão, tempo de detecção e de contenção, cobertura de registro de auditoria, percentual de dados classificados e protegidos.
- Detalhes: [segurança por design](../../seguranca-por-design/).

### Proteção (safety)

- **Definição.** Capacidade do produto, sob condições definidas, de **evitar estado que ponha em perigo vida, saúde, bens ou meio ambiente**. Subcaracterísticas: restrição operacional, identificação de risco, falha segura, aviso de perigo, integração segura. Vem da tradição de análise de perigos e engenharia de segurança de sistemas (safety), distinta de segurança contra ataque (security).
- **O que exige do sistema.** Análise de perigos antes do projeto, estado seguro definido para cada falha, intertravamentos, validação de limites físicos, rastreabilidade de certificação.
- **Quando importa.** Dispositivos médicos, veículos, indústria, energia, qualquer sistema cujo erro fere pessoas. Em sistemas de informação puros, aparece como risco a pessoas por decisão automatizada (crédito, saúde, moderação).
- **Medidas típicas.** Taxa de perigo por hora de operação, cobertura de análise de perigos, comportamento na falha (para onde vai o sistema).

### Usabilidade (capacidade de interação)

- **Definição.** Facilidade com que o usuário aprende a operar o sistema, prepara entradas e interpreta saídas. Na edição de 2023 da norma, chama-se **capacidade de interação** e inclui reconhecibilidade de adequação, aprendizado, operabilidade, proteção contra erro do usuário, engajamento, inclusividade, assistência ao usuário e autodescrição.
- **Cinco componentes clássicos** (Nielsen): facilidade de aprendizado, eficiência de uso, memorização, baixa taxa de erro e satisfação. Distinga **usabilidade** (quão bem o usuário usa a função) de **utilidade** (a função faz o que se precisa).
- **Parte arquitetural.** Cancelar, desfazer, reaproveitar entrada, resposta imediata a ação, indicação de progresso: exigem cooperação de vários elementos. A parte não arquitetural (layout, rótulos, tipografia) depende de projeto de interface e validação com usuários.
- **Inclusividade e acessibilidade.** Permitir o uso por pessoas de capacidades, idades, idiomas e culturas variados. Em muitos mercados é requisito legal.
- **Particularidade.** Frequentemente conflita com segurança e eficiência: confirmações extras reduzem erro e eficiência; esconder dicas sobre credenciais inválidas sacrifica aprendizado por segurança.
- **Medidas típicas.** Tempo para concluir tarefa-chave, taxa de erro, taxa de conclusão, tempo até produtividade de um novo usuário, resultado de auditoria de acessibilidade.
- Detalhes: [produto, UX e processo](../../produto-ux-e-processo/).

### Interoperabilidade

- **Definição.** Capacidade de dois ou mais sistemas **trocarem informação e usarem a informação recebida**; em termos de execução, cooperarem durante a operação. É subcaracterística de compatibilidade na norma.
- **O que exige do sistema.** Contratos de interface explícitos e versionados, poucos mecanismos de interação e protocolos, esquema de nomes comum, tratamento de diferenças de formato e semântica, tolerância a evolução do parceiro.
- **Pergunta de descoberta.** Com quais sistemas, de quem, em que formato e com que garantias de entrega e de ordem?
- **Medidas típicas.** Número de integrações suportadas sem alteração de código, tempo para integrar um novo parceiro, taxa de falha de troca.
- Detalhes: [APIs e contratos](../../apis-e-contratos/), [integração e legado](../../integracao-e-legado/).

### Compatibilidade e coexistência

- **Definição.** Compatibilidade = **coexistência** (cumprir funções de forma eficiente compartilhando ambiente e recursos com outros produtos, sem prejudicá-los) + **interoperabilidade**.
- **O que exige do sistema.** Limites de consumo de recurso compartilhado, isolamento de nome e de porta, ausência de efeitos colaterais globais, compatibilidade retroativa em versões de contrato e de dados.
- **Medidas típicas.** Defeitos de convivência por versão de ambiente, matriz de versões suportadas, interferência medida entre vizinhos.

### Adequação funcional

- **Definição.** Completude (funções cobrem as tarefas), correção (resultado correto com precisão necessária) e adequação (funções ajudam o usuário a atingir objetivos).
- **Posição neste catálogo.** Presente no modelo normativo, mas é **quase ortogonal à estrutura**: o mesmo conjunto de funções pode ser entregue por estruturas muito diferentes. Pertence à especificação funcional; entra aqui só para completar o modelo. Veja [Casos de uso e especificação funcional](../12-casos-de-uso-e-especificacao-funcional.md).

## Regras

1. **DEVE** definir cada atributo de execução com estímulo e medida, ligando-o a um fluxo ou componente. Porque: atributos só têm significado em relação a um estímulo específico.
2. **DEVE** distinguir escalabilidade de elasticidade quando houver picos. Porque: crescimento sustentado e variação brusca pedem mecanismos diferentes.
3. **DEVE** distinguir disponibilidade de confiabilidade e usar a definição certa no requisito. Porque: um sistema pode estar quase sempre no ar e ainda assim quebrar sessões longas.
4. **DEVE** expressar desempenho em percentis e com carga declarada, nunca só em média. Porque: a média esconde a cauda que o usuário percebe, e previsibilidade vale mais que velocidade.
5. **DEVE** declarar o modelo de falhas e o objetivo de recuperação (tempo e perda de dado aceitos) para cada fluxo crítico. Porque: sem eles, redundância e backup são dimensionados no escuro.
6. **DEVE** partir de modelo de ameaça para requisitos de segurança. Porque: segurança é relativa a quem ataca; lista de controles sem ameaça gera falsa sensação de proteção.
7. **DEVE** tratar proteção (safety) como atributo à parte quando o erro puder ferir pessoas. Porque: exige análise de perigos e certificação, não só testes.
8. **DEVERIA** declarar as dimensões de crescimento (usuários, dados, eventos, parceiros) e o horizonte. Porque: escalar uma dimensão não escala as demais.
9. **DEVERIA** fixar contratos de interoperabilidade como requisito, com política de versão. Porque: integração é a primeira fonte de acoplamento e de falha em cadeia.
10. **DEVERIA** separar a parte arquitetural de usabilidade (desfazer, cancelar, feedback) da parte de projeto de interface. Porque: só a primeira vira restrição estrutural.
11. **EVITAR** pedir um nove a mais sem declarar o custo da indisponibilidade e o custo de atendê-lo. Porque: cada nove adicional multiplica redundância, complexidade operacional e custo.
12. **EVITAR** declarar "tempo real" quando o requisito é "rápido". Porque: tempo real é cumprir prazos individuais com previsibilidade; confundir os dois leva a soluções erradas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há picos súbitos e imprevisíveis de carga | Trate elasticidade como atributo, com limite de custo | Trate só escalabilidade planejada |
| O sistema tem usuários em sessões longas | Especifique confiabilidade (continuidade), além de disponibilidade | Basta disponibilidade percentual |
| Há dano a pessoas possível pelo erro | Aplique análise de perigos e atributo de proteção | Segurança contra ataque e confiabilidade bastam |
| Fluxo tolera indisponibilidade em janela conhecida | Excluir janela planejada do cálculo, declarando | Contar toda indisponibilidade |
| Dado perdido tem custo alto | Fixar objetivo de ponto de recuperação próximo de zero e pagar a replicação | Aceitar perda de minutos e simplificar |
| Parceiro externo muda sem aviso | Isolar por camada de anticorrupção e versionar contrato | Acoplamento direto ao formato do parceiro |
| Mercado ou lei exige acessibilidade | Tratar inclusividade como requisito verificável | Tratar como melhoria desejável |
| Latência crítica, mas a média é boa | Passar a especificar p99 e limites de cauda | Média pode bastar em lote |

> Nota (posição minoritária): alguns autores incluem **segurança dentro de dependabilidade** (como confidencialidade e integridade), reunindo disponibilidade, confiabilidade, proteção, integridade e manutenibilidade num único grande atributo. A posição dominante em requisitos de arquitetura separa segurança, confiabilidade e proteção, porque as táticas, os especialistas e os testes são distintos.

## Checklist

**Ao planejar**

- [ ] Para cada atributo de execução relevante há fluxo, estímulo, resposta e medida.
- [ ] A carga esperada (volume, picos, crescimento) está declarada.
- [ ] O modelo de falhas e os objetivos de tempo e de perda de dado estão definidos por fluxo crítico.
- [ ] O modelo de ameaça lista ativos, atacantes e superfícies.
- [ ] Interoperabilidade tem lista de parceiros, formatos e política de versão.
- [ ] Usuários, perfis de acessibilidade e idiomas estão levantados.
- [ ] Há avaliação de risco a pessoas para decidir se proteção (safety) é atributo.

**Ao revisar**

- [ ] Nenhum requisito usa "rápido", "disponível" ou "seguro" sem medida.
- [ ] Desempenho aparece em percentis e com condição de carga.
- [ ] Disponibilidade e confiabilidade não estão confundidas.
- [ ] Escalabilidade e elasticidade foram tratadas conforme o padrão de carga.
- [ ] O alcance de cada atributo (sistema ou fluxo) está explícito.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "O sistema deve ser escalável e de alto desempenho" | Reescrever com dimensão, carga, percentil e limite de custo |
| Requisito de disponibilidade global quando só um fluxo é crítico | Declarar disponibilidade por fluxo |
| Disponibilidade "99,99%" sem dizer como é medida | Definir janela, o que conta como falha e a fonte da medida |
| Só a média de latência é monitorada | Acompanhar percentis e cauda |
| Segurança tratada como checklist de controles ao final | Fazer modelo de ameaça no início e derivar requisitos |
| Backup sem objetivo de tempo nem de perda de dado | Definir os dois objetivos e testar a restauração |
| Integração com parceiro sem contrato versionado | Definir contrato, versão e tratamento de incompatibilidade |
| Usabilidade tratada só como estética | Separar parte estrutural (desfazer, cancelar, feedback) da parte visual e testar com usuários |

## Exemplo agnóstico

Ficha de atributos de execução para um fluxo de pagamento (pseudo-esquema, valores ilustrativos):

```
fluxo: "confirmar pagamento"
desempenho:
  estímulo: "pedido de confirmação"
  resposta: "resultado da confirmação"
  medida: "p95 <= 800 ms e p99 <= 2 s com 300 pedidos/s"
escalabilidade:
  dimensão: "pedidos por segundo"
  horizonte: "x4 em 12 meses sem refatorar a arquitetura"
elasticidade:
  pico: "datas promocionais, até 10x por 2 h"
  tempo_para_capacidade: "<= 5 min"
disponibilidade:
  alvo: "99,95% mensal, janelas planejadas não contam"
  detecção: "<= 1 min"
recuperação:
  objetivo_de_tempo: "<= 15 min"
  objetivo_de_ponto: "0 operações confirmadas perdidas"
segurança:
  ativos: ["dado de pagamento", "autorização de confirmação"]
  requisito: "nenhum dado de pagamento em claro fora do perímetro; toda confirmação auditável por 5 anos"
interoperabilidade:
  parceiros: ["adquirente A", "adquirente B"]
  contrato: "versionado; compatível com a versão anterior por 6 meses"
usabilidade:
  requisito: "recuperar-se de falha de rede sem pagar em duplicidade"  # parte arquitetural
```

## Referências

**Livros**

- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., sumário (capítulos 3 a 14: disponibilidade, implantabilidade, eficiência energética, integrabilidade, modificabilidade, desempenho, proteção, segurança, testabilidade, usabilidade) — https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: a lista de atributos como capítulos próprios, incluindo proteção (safety) e eficiência energética.
- Bass, Clements, Kazman, *Software Architecture in Practice*, capítulo 4 (material de aula oficial do SEI) — https://people.computing.clemson.edu/~johnmc/courses/cpsc881/Chap04.pdf — embasa: definições de desempenho, segurança, disponibilidade (tempo até falha, tempo de reparo), usabilidade (cinco aspectos), interoperabilidade e as medidas e mecanismos associados.

**Artigos/papers**

- Mario Barbacci, *Software Quality Attributes and Architecture Tradeoffs*, material do SEI (2003) — https://ewh.ieee.org/r2/southern_nj/BarbacciOct03.pdf — embasa: taxonomias de desempenho (latência, vazão, capacidade, modos), dependabilidade (falta, erro, falha; confiabilidade como continuidade) e usabilidade; "desempenho não é velocidade, previsibilidade vem primeiro"; atributos relativos à ameaça.

**Blogs**

- Wiki de arquitetura de software, "Architecture Characteristics" — https://synchronium.github.io/software-architecture-wiki/concepts/architecture-characteristics.html — embasa: escalabilidade não é elasticidade.

**Sites/guias de referência**

- ISO/IEC 25010, iso25000.com — https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 (e `?start=1`, `?start=2`) — embasa: definições e subcaracterísticas de desempenho, compatibilidade, capacidade de interação, confiabilidade e segurança.
- Modelo de qualidade arc42, disponibilidade — https://quality.arc42.org/qualities/availability — embasa: definição de disponibilidade da edição 2023 e qualidades relacionadas.
- Modelo de qualidade arc42, escalabilidade — https://quality.arc42.org/qualities/scalability — embasa: definição de escalabilidade da edição 2023.
- Modelo de qualidade arc42, proteção — https://quality.arc42.org/tag-safe — embasa: definição de proteção (safety) da edição 2023 e suas subqualidades.
- Tabela de indisponibilidade por nível de disponibilidade, aritmética direta (não aberto: cálculo próprio sobre 365,25 dias).
