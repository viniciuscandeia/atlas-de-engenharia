---
assunto: planejamento-e-requisitos
topico: atributos-de-qualidade/atributos-de-evolucao-e-operacao
resumo: Catálogo dos atributos que se manifestam ao mudar, testar, implantar e operar o sistema (manutenibilidade, modificabilidade, testabilidade, implantabilidade, observabilidade, operabilidade, portabilidade, integrabilidade, reusabilidade, eficiência de custo) e dos atributos que costumam ser esquecidos.
quando_ler: ao definir o que o sistema deve permitir em evolução e operação, ou ao verificar se o levantamento esqueceu implantabilidade, operabilidade, custo, conformidade ou auditabilidade.
relacionados: [planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, entrega-continua, observabilidade-e-operacao, testes-e-qualidade, custo-e-eficiencia, sociotecnico, design-de-codigo]
---
# Atributos de evolução e operação

Escopo: significado e exigência de cada atributo. Táticas e práticas detalhadas ficam nos assuntos próprios (links em cada item). Atributos de execução: [Atributos de execução](./02-atributos-de-execucao.md).

## Conceitos

**Qualidades de evolução** (ou "de não execução") não se medem observando o sistema rodar; medem-se ao **mudá-lo, construí-lo, testá-lo, integrá-lo e implantá-lo**: quanto tempo leva, quanto custa, quantos elementos são tocados. Exemplos de perguntas que as definem: quanto tempo leva para construir, para testar, para integrar, quanto custou, quão fácil será modificar. **Qualidades de operação** (implantar, observar, operar, sustentar) ficam entre os dois grupos: o operador as percebe no sistema em execução, mas elas dependem da estrutura.

**Princípio da localidade.** O atributo de evolução mais ligado à arquitetura é a modificabilidade, por causa da localidade: mudanças confinadas a um componente são mais fáceis que mudanças espalhadas. Como a arquitetura define os componentes, ela define **quais mudanças são locais**. Um sistema é modificável **para certas mudanças prováveis**, não em geral.

**Qualidade interna alta acelera a entrega.** Código e estrutura difíceis de entender ("cruft") atrasam toda mudança futura e aumentam defeitos; a evidência prática é que o retorno de manter qualidade interna aparece em semanas, não em meses. Por isso atributos de evolução são **investimento com retorno** e não "refinamento".

### Manutenibilidade

- **Definição.** Grau de eficácia e eficiência com que o produto pode ser modificado para melhorá-lo, corrigi-lo ou adaptá-lo a mudanças de ambiente e de requisitos.
- **Subcaracterísticas** (norma): **modularidade** (mudança em um componente tem pouco efeito sobre os outros), **reusabilidade** (serve como ativo em mais de um sistema), **analisabilidade** (avaliar impacto de mudança, diagnosticar falha, achar o que alterar), **modificabilidade** (mudar sem introduzir defeito nem degradar qualidade existente), **testabilidade**.
- **Tipos de mudança cobertos.** Corrigir falhas, melhorar desempenho ou outros atributos e adaptar a ambiente alterado (definição de padrão do IEEE). O que importa é o custo de cada tipo de mudança.
- **O que exige do sistema.** Fronteiras claras, baixo acoplamento, alta coesão, nomes e estrutura previsíveis, documentação das decisões, ausência de dependências ocultas.
- **Medidas típicas.** Tempo para alterar um módulo, número de componentes tocados por mudança típica, taxa de defeitos por mudança, métricas estruturais (acoplamento, complexidade, tamanho).
- Detalhes: [design de código](../../design-de-codigo/).

### Modificabilidade

- **Definição.** Facilidade com que o sistema acomoda mudanças; sistema modificável é aquele em que as mudanças tocam o menor número possível de elementos distintos. Há aspecto arquitetural (como a função é dividida) e não arquitetural (técnicas dentro do módulo).
- **Preocupações** (taxonomia do SEI): **extensibilidade** (adicionar, melhorar, corrigir função), **simplificação**, **reestruturação** (modularizar, criar componentes reutilizáveis), **tempo de implantação** (do requisito à disponibilidade da capacidade), **escalabilidade funcional** (ampliar ou reduzir em usuários, vazão, disponibilidade) e **flexibilidade funcional** (usar capacidade existente para novos usos, locais ou situações imprevistas).
- **Fatores.** Complexidade e tamanho do componente, escopo da modificação. Métodos: modularidade, encapsulamento, prática de software.
- **O que exige do sistema.** Decomposição consistente de função, ocultação de informação, camadas, desacoplamento de produtores e consumidores de dados, uso de poucos padrões repetidos, empacotamento consistente.
- **Pergunta de descoberta.** Quais as cinco mudanças mais prováveis nos próximos dois anos (regra de negócio, fornecedor, formato de dado, canal, volume) e quem as fará?
- **Medidas típicas.** Esforço e prazo por categoria de mudança, número de elementos alterados, risco de regressão (defeitos após mudança).

### Testabilidade

- **Definição.** Facilidade com que o software pode ser levado a **demonstrar suas falhas** (SEI). Na norma: eficácia e eficiência com que critérios de teste podem ser estabelecidos e testes executados para verificar se foram cumpridos.
- **O que exige do sistema.** **Controlabilidade** (levar o componente a um estado e fornecer entradas à vontade), **observabilidade das saídas e do estado** (ver o resultado e os efeitos), ambientes de execução isolados, simuladores e substitutos de dependências, esquema consistente de tratamento de erro, mecanismos de captura e reprodução.
- **Medidas típicas.** Tempo para montar um cenário de teste, cobertura, tempo de execução da suíte, proporção de defeitos achados antes de produção, determinismo (testes sem intermitência).
- Detalhes: [testes e qualidade](../../testes-e-qualidade/).

### Implantabilidade

- **Definição.** Propriedade do software de poder ser **alocado a um ambiente de execução em tempo e esforço previsíveis e aceitáveis**; se a implantação não atender à especificação, poder ser **revertida em esforço igualmente limitado** (Bass et al., 2021).
- **Por que é separada.** Em prática de entrega contínua, a capacidade de implantar pequeno, frequente e reversível domina o tempo de ciclo, o risco e a capacidade de reagir a defeitos. Costuma ser **esquecida** porque o requisito não aparece na especificação funcional.
- **O que exige do sistema.** Artefatos imutáveis e autocontidos, configuração separada do código, migrações de dados compatíveis com versões consecutivas, mecanismos de lançamento gradual (liberação por estágios, chave de funcionalidade, troca entre ambientes), verificação pós-implantação, reversão testada.
- **Medidas típicas.** Frequência de implantação, tempo entre a decisão de mudar e a mudança em produção, taxa de falha de mudança, tempo de reversão.
- Detalhes: [entrega contínua](../../entrega-continua/).

### Observabilidade

- **Definição de trabalho.** Capacidade de inferir o estado interno do sistema a partir de suas saídas externas (registros, métricas, rastros, eventos): permite responder **perguntas novas** sobre o comportamento sem alterar o código (não aberto: citado por conhecimento consolidado).
- **Distinção.** Monitoração responde a perguntas **previstas** (o painel de uma métrica conhecida). Observabilidade permite investigar o **imprevisto**. A observabilidade é pré-requisito de disponibilidade e de operabilidade: não se recupera o que não se detecta.
- **O que exige do sistema.** Identificador de correlação entre componentes, registro estruturado, métricas por fluxo de negócio, rastreamento distribuído, saúde e prontidão expostas, registros com contexto suficiente e sem dados sensíveis.
- **Medidas típicas.** Tempo de detecção, tempo de diagnóstico, proporção de incidentes diagnosticados sem alterar código, cobertura de fluxos críticos com sinais.
- Detalhes: [observabilidade e operação](../../observabilidade-e-operacao/).

### Operabilidade e suportabilidade

- **Definição.** Capacidade do produto de ter facilidades e atributos que o tornam **fáceis de operar e controlar** (na norma de 2023 é subcaracterística de capacidade de interação, mas serve também ao operador). Em FURPS+, **suportabilidade** reúne manutenibilidade, testabilidade, configurabilidade, instalabilidade e localizabilidade.
- **O que exige do sistema.** Procedimentos automatizáveis (iniciar, parar, reconfigurar, recuperar), configuração com valores seguros por padrão, controles de emergência (parar de aceitar carga, desligar função), alertas acionáveis, documentação operacional versionada, ferramentas de diagnóstico.
- **Pergunta de descoberta.** Quem opera (equipe própria, terceiro, cliente) e o que essa pessoa precisa fazer às três da manhã?
- **Medidas típicas.** Tempo para executar cada procedimento operacional, intervenções manuais por semana, tempo de resposta a incidente, carga de chamados por usuário.

### Portabilidade, instalabilidade e substituibilidade

- **Definição.** **Portabilidade**: capacidade de rodar sob diferentes ambientes computacionais (hardware, software ou ambos). Na norma de 2023 foi incorporada a **flexibilidade** (adaptar-se a mudanças de requisitos, contextos de uso ou ambiente), com adaptabilidade, escalabilidade, **instalabilidade** (instalar e desinstalar com sucesso em ambiente especificado) e **substituibilidade** (um produto substituir outro para o mesmo fim).
- **O que exige do sistema.** Camada de independência de plataforma e de rede, uso de padrões de interface, isolamento das dependências de ambiente. É conquistada **isolando dependências**, o que adiciona indireção e custa desempenho.
- **Quando é requisito.** Quando há saída planejada de fornecedor, implantação em ambientes de clientes, múltiplos ambientes de nuvem ou dispositivos, ou obrigação regulatória de reversibilidade. Fora disso, tende a ser **especulação cara** (generalidade prematura).
- **Medidas típicas.** Esforço para migrar a outro ambiente, quantidade de código dependente de plataforma, tempo de instalação.

### Integrabilidade e reusabilidade

- **Integrabilidade.** Capacidade de fazer componentes desenvolvidos separadamente funcionarem corretamente juntos. Exige poucas suposições sobre interface e poucos mecanismos de interação. É o análogo, em tempo de construção, da interoperabilidade (que é de execução).
- **Reusabilidade.** Grau em que componentes existentes servem em novas aplicações; reduz tempo de chegada ao mercado e custo de sistemas futuros. Exige regularidade e poucos padrões, e pode exigir estrutura de aplicação comum ou arquitetura de linha de produtos. Só vale quando há **mais de um consumidor real**.

### Eficiência de custo e eficiência energética

- **Definição.** Custo total de construir, operar e evoluir o sistema em relação ao valor entregue; inclui custo de infraestrutura por unidade de trabalho, custo de equipe para mudar e operar, e consumo de energia. É qualidade de **negócio** (custo e cronograma, vida útil projetada, uso de legado) além de técnica.
- **O que exige do sistema.** Custo observável por fluxo ou cliente, relação entre carga e custo (marginal), teto de gasto como restrição, escolhas que evitam custo fixo desproporcional.
- **Por que conflita com outros.** Disponibilidade, escalabilidade, segurança e desempenho extra elevam o custo; mantê-lo baixo é restrição ativa de projeto.
- **Medidas típicas.** Custo por transação, custo por cliente, custo por unidade de carga, energia por operação, custo de mudança.
- Detalhes: [custo e eficiência](../../custo-e-eficiencia/).

### Atributos costumeiramente esquecidos

| Atributo | Por que é esquecido | Sinal de que importa |
|---|---|---|
| **Implantabilidade** | Não aparece em requisito funcional; vira problema só no primeiro incidente de lançamento | Lançamentos adiados, janelas de fim de semana, medo de implantar |
| **Operabilidade** | A equipe que especifica não é quem opera | Operação manual, procedimentos tribais, alta carga de plantão |
| **Observabilidade** | Parece detalhe técnico | Incidentes longos, diagnóstico por tentativa e erro |
| **Custo** | Tratado como orçamento, não como atributo | Fatura de infraestrutura cresce mais que a receita |
| **Auditabilidade e responsabilização** | Só importa quando há disputa ou auditoria | Não se prova quem fez o quê |
| **Conformidade legal e privacidade** | Considerada "do jurídico" | Retenção, consentimento, localização de dado, direito de exclusão |
| **Acessibilidade e localização** | Considerada refinamento | Mercado ou lei exige; retrofit caro |
| **Arquivabilidade e ciclo de vida do dado** | Pensa-se só no dado ativo | Volume ilimitado, retenção legal violada |
| **Atualizabilidade** | Parece resolvida por "atualizar" | Dependências obsoletas sem caminho de upgrade |
| **Previsibilidade** | Confundida com velocidade | Cauda de latência, pior caso inaceitável |

### Quando uma qualidade de evolução é requisito

Qualidades de evolução só valem o custo quando há **mudança esperada** que as exercite. Perguntar: que mudança, com que frequência, feita por quem, com que prazo? Sem resposta, o atributo vira especulação. Com resposta, ele vira **cenário de mudança** (ver [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md)).

## Regras

1. **DEVE** levantar explicitamente as mudanças prováveis (regra, fornecedor, formato, canal, volume) antes de pedir modificabilidade. Porque: modificabilidade só existe relativa a mudanças específicas.
2. **DEVE** tratar implantabilidade, operabilidade e observabilidade como atributos de primeira classe do levantamento. Porque: são a causa mais comum de incidente longo e de lançamento arriscado, e ninguém as pede.
3. **DEVE** exigir reversão testada junto com a implantação. Porque: implantação sem caminho de volta transforma defeito em incidente.
4. **DEVE** definir testabilidade como capacidade de controlar entradas e observar saídas de cada componente crítico. Porque: sem controle e visibilidade, testes automatizados dependem do sistema inteiro e ficam lentos e instáveis.
5. **DEVE** vincular cada atributo de evolução a um custo e a uma medida (tempo, esforço, elementos tocados). Porque: evita pedido genérico de "código limpo".
6. **DEVERIA** declarar a persona do operador e as tarefas operacionais críticas. Porque: operabilidade depende de quem opera e do que precisa fazer sob pressão.
7. **DEVERIA** tratar custo como atributo com meta e teto, não só como orçamento de projeto. Porque: custo marginal por carga dirige decisões de arquitetura.
8. **DEVERIA** registrar conformidade legal, privacidade, auditabilidade e retenção desde o levantamento. Porque: mudar estrutura de dados e fluxo depois, para atender lei, é cara.
9. **EVITAR** portabilidade e reusabilidade por especulação. Porque: o custo (indireção, generalidade, desempenho) é imediato e o benefício incerto; exija consumidor ou migração concretos.
10. **EVITAR** tratar manutenibilidade como sinônimo de legibilidade do código. Porque: ela depende também de fronteiras, acoplamento e documentação de decisões.
11. **EVITAR** deixar observabilidade para depois da primeira falha. Porque: acrescentar correlação e sinais em um sistema distribuído em produção é difícil e arriscado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há mudança frequente e previsível de regra de negócio | Isolar a regra em módulo próprio e investir em modificabilidade ali | Não generalizar |
| Há ambiente de cliente ou saída de fornecedor planejada | Tratar portabilidade e substituibilidade como requisito, com camada de isolamento | Aceitar acoplamento ao ambiente atual e registrar o risco |
| A equipe entrega pequeno e com frequência | Tornar implantabilidade e reversão atributos prioritários | Planejar janelas e investir mais em teste pré-lançamento |
| Sistema é distribuído | Tratar observabilidade como driver desde o início | Monitoração básica pode bastar em sistema único simples |
| Equipe de operação é diferente da de desenvolvimento | Especificar operabilidade com o operador, procedimentos e alertas acionáveis | Desenvolvedor opera; menor formalidade |
| Há obrigação legal sobre dado (retenção, localização, exclusão) | Incluir conformidade como restrição estrutural | Tratar como atributo desejável |
| O custo marginal por carga ameaça a margem | Fixar meta de custo por unidade e medir por fluxo | Acompanhar o custo agregado |
| Só há um consumidor para um componente | Não criar reuso; manter local | Extrair como componente quando surgir o segundo consumidor real |

> Nota (posição minoritária): parte da literatura trata observabilidade como parte de manutenibilidade (analisabilidade) ou de testabilidade, e outra a trata como atributo próprio de operação. Aqui é tratada como próprio porque é verificável de forma independente e exige decisões estruturais (correlação, sinais) distintas.

## Checklist

**Ao planejar**

- [ ] As cinco mudanças mais prováveis estão listadas, com frequência e responsável.
- [ ] Meta de implantação (frequência, tempo, reversão) está definida.
- [ ] Persona do operador e tarefas operacionais críticas estão levantadas.
- [ ] Requisitos de observabilidade por fluxo crítico existem (detecção e diagnóstico).
- [ ] Há meta de custo por unidade de carga ou por cliente.
- [ ] Obrigações legais sobre dado (retenção, privacidade, auditoria) foram levantadas.
- [ ] Portabilidade e reuso só aparecem com consumidor ou migração concreta.

**Ao revisar**

- [ ] Nenhum atributo de evolução está sem cenário de mudança ou medida.
- [ ] Implantabilidade, operabilidade e observabilidade estão no levantamento.
- [ ] A reversão de cada implantação é testável.
- [ ] Custo aparece como atributo com meta, não só no orçamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "O sistema deve ser manutenível" sem mudança descrita | Transformar em cenários de mudança prováveis |
| Implantação manual com lista de passos em documento | Automatizar, versionar e testar a reversão |
| Operação depende de uma pessoa que "sabe como funciona" | Documentar procedimentos, automatizar e criar controles |
| Observabilidade pedida só depois do primeiro incidente grave | Incluir correlação e sinais no projeto inicial |
| Camadas de abstração "para trocar de banco um dia" sem plano de troca | Remover ou justificar com migração concreta |
| Componente "reutilizável" com um único uso | Manter local até surgir o segundo consumidor |
| Custo de infraestrutura só visto na fatura mensal | Atribuir custo por fluxo ou cliente e acompanhar |
| Requisito de conformidade descoberto após construir | Levantar obrigações legais no início e refletir na estrutura de dados |

## Exemplo agnóstico

Cenários de evolução e operação resumidos (pseudo-esquema, valores ilustrativos):

```
modificabilidade:
  estímulo: "nova regra de cálculo de tarifa definida pelo negócio"
  artefato: "módulo de regras de preço"
  resposta: "regra publicada sem alterar outros módulos"
  medida:   "<= 2 elementos alterados; <= 3 dias de esforço"

implantabilidade:
  estímulo: "equipe decide publicar uma versão"
  resposta: "versão em produção por liberação gradual"
  medida:   "<= 30 min até 100% do tráfego; reversão <= 5 min"

observabilidade:
  estímulo: "aumento de erros no fluxo de pedido"
  resposta: "operador identifica o componente causador"
  medida:   "<= 10 min, sem alterar código"

operabilidade:
  estímulo: "dependência externa fica instável"
  resposta: "operador desliga a função afetada e mantém o resto"
  medida:   "<= 2 min, sem implantação"

custo:
  restrição: "custo de infraestrutura <= 4% da receita por pedido"
```

## Referências

**Livros**

- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., sumário (capítulos Implantabilidade, Eficiência Energética, Integrabilidade, Modificabilidade, Testabilidade) — https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: implantabilidade e eficiência energética como atributos próprios e a existência de capítulos de integrabilidade, modificabilidade e testabilidade.
- Bass, Clements, Kazman, *Software Architecture in Practice*, capítulo 4 (material de aula oficial do SEI) — https://people.computing.clemson.edu/~johnmc/courses/cpsc881/Chap04.pdf — embasa: definições de modificabilidade (localidade), portabilidade, reusabilidade, integrabilidade, testabilidade e qualidades de negócio (custo, prazo, vida útil, equipe).

**Artigos/papers**

- Mario Barbacci, *Software Quality Attributes and Architecture Tradeoffs*, material do SEI (2003) — https://ewh.ieee.org/r2/southern_nj/BarbacciOct03.pdf — embasa: taxonomia de modificabilidade (extensibilidade, simplificação, reestruturação, tempo de implantação, escalabilidade e flexibilidade funcionais) e definições de manutenibilidade e flexibilidade.

**Blogs**

- Martin Fowler, página de arquitetura — https://martinfowler.com/architecture/ — embasa: alta qualidade interna acelera a entrega; arquitetura como "as partes importantes".
- Wiki de arquitetura de software, "Architecture Characteristics" — https://synchronium.github.io/software-architecture-wiki/concepts/architecture-characteristics.html — embasa: implantabilidade e custo como trade-offs, métricas de governança.
- Notas de leitura sobre Richards e Ford, capítulos 4 e 5 — https://github.com/pkardas/notes/blob/master/books/fundamentals-of-architecture.md — embasa: características estruturais (configurabilidade, atualizabilidade, suportabilidade) e transversais (arquivabilidade, legal, privacidade).

**Sites/guias de referência**

- ISO/IEC 25010, iso25000.com — https://iso25000.com/index.php/en/iso-25000-standards/iso-25010?start=3 — embasa: manutenibilidade e suas cinco subcaracterísticas.
- Modelo de qualidade arc42, implantabilidade — https://quality.arc42.org/qualities/deployability — embasa: definição de implantabilidade (tempo e esforço previsíveis, reversão limitada) e qualidades relacionadas.
- Modelo de qualidade arc42, operabilidade — https://quality.arc42.org/qualities/operability — embasa: definição de operabilidade da edição 2023.
- Modelo de qualidade arc42, flexibilidade — https://quality.arc42.org/tag-flexible — embasa: definição de flexibilidade e lista de qualidades a ela associadas (adaptabilidade, instalabilidade, substituibilidade).
- Wikipedia, FURPS — https://en.wikipedia.org/wiki/FURPS — embasa: suportabilidade e sua composição.
- Observabilidade como capacidade de inferir estado interno a partir de saídas: citada por conhecimento consolidado (não aberta); o catálogo arc42 de operabilidade (acima) não a trata.
