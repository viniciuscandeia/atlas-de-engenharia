---
assunto: integracao-e-legado
topico: strangler-fig
resumo: "Substituir um sistema legado aos poucos: interceptar na borda, rotear por funcionalidade, mover fatias pequenas e reversíveis, e remover o legado e a camada transitória até o fim."
quando_ler: "ao planejar a substituição de um sistema em produção sem parada longa, ao escolher entre reescrita total e migração incremental, ou ao desenhar a camada de roteamento entre sistema antigo e novo"
relacionados: [integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao]
---
# Strangler fig e substituição incremental

## Conceitos

**Substituição incremental** é trocar um sistema por outro em fatias pequenas, mantendo o sistema antigo em produção até a última fatia migrar. O sistema novo cresce ao lado do antigo, conectado a ele, e assume o comportamento aos poucos. Quando o antigo não atende mais nada, é desligado.

**Strangler fig (figueira estranguladora)** é o nome do padrão. Metáfora: a planta nasce no hospedeiro, cresce ao redor dele e, no fim, ocupa o lugar dele. Não é uma técnica única, e sim uma combinação de quatro atividades, que não formam uma sequência rígida:

1. Entender os resultados de negócio desejados.
2. Decidir como quebrar o problema em partes menores.
3. Entregar essas partes com sucesso.
4. Mudar a organização para que isso continue possível.

**Peças do mecanismo**

| Peça | Função |
|---|---|
| Interceptador (fachada, proxy reverso, roteador de mensagens, gateway) | Fica na borda entre os chamadores e o legado. Decide, por requisição ou evento, quem atende: legado ou novo. |
| Costura (seam) | Ponto onde se pode inserir o interceptador ou separar comportamento sem editar o legado em profundidade. Legados raramente têm costuras limpas; é preciso criá-las. |
| Fatia | Unidade de comportamento migrada de uma vez (capacidade de negócio, linha de produto, tipo de cliente, fluxo de valor). |
| Arquitetura transitória | Código que existe só para a coexistência (interceptadores, adaptadores, mímicos do legado). Tem data de remoção. |
| Mímico do legado | Componente novo que se comporta, diante do legado, como o sistema que ele substitui, para que o legado não perceba a mudança. |

**Três famílias de técnica, com escopos diferentes**

- **Interceptação na borda (nível de sistema).** Um ponto na frente do legado roteia por URL, cabeçalho, tipo de mensagem, produto ou cliente. É o strangler fig em sentido estrito. Todo strangler fig implica alguma forma de interceptação de eventos.
- **Ramificação por abstração (nível de código, dentro do mesmo processo ou base de código).** Cria-se uma abstração entre os clientes e um módulo/biblioteca a ser trocado; duas implementações convivem atrás dela; clientes migram um a um; remove-se a implementação antiga; a abstração sai também, ou fica se continuar útil como costura. Serve quando não há borda de rede para interceptar. Mantém o sistema compilando e entregável o tempo todo.
- **Decoração e captura de eventos do legado.** Decorar: envolver um colaborador existente para adicionar comportamento novo sem mexer nele. Capturar: copiar eventos ou mudanças de estado do legado (mensagens, gatilhos, leitura de log de alterações) para o componente novo, que os consome em paralelo. Captura de mudanças de dados não é interceptação estrita, pois só observa.

**Por que preferir à reescrita total.** A reescrita total (construir tudo e trocar de uma vez) concentra risco e atraso no final, não entrega valor até o corte, exige paridade completa de comportamento que ninguém consegue documentar, e o legado continua mudando enquanto se constrói o substituto. A fonte dominante relata que esse plano, na experiência do autor, falhou na maioria das vezes. A substituição incremental espalha investimento e retorno no tempo, torna o progresso visível, reduz o raio de impacto de cada erro e permite aprender e ajustar a cada fatia. O custo é construir e depois descartar a arquitetura transitória.

**Paridade de funcionalidades como armadilha.** "Faça o que o sistema atual faz" reproduz funcionalidade sem uso, transforma contornos de bugs em requisitos, torna o escopo difícil de fechar e adia o corte único. Só se justifica em exceções: interfaces de uso intensivo por especialistas, ou comportamento definido por especificação estável (por exemplo, cálculo regulado). Mesmo nesses casos, vale em escopo localizado.

## Regras

1. **DEVE** alinhar os resultados de negócio esperados antes de escolher fatias, e revisá-los periodicamente. Porque: grupos diferentes querem coisas diferentes, e sem alvo comum a ordem das fatias vira disputa.
2. **DEVE** colocar um único ponto de interceptação na frente do legado antes de migrar a primeira fatia, com todo o tráfego passando por ele (100% para o legado no início). Porque: o roteamento por funcionalidade só é reversível se o caminho já existe e já foi exercitado.
3. **DEVE** tornar cada passo reversível por configuração do roteamento, sem novo deploy do legado, até o legado ser desligado para aquela fatia. Porque: o ganho de risco do padrão vem de poder voltar à fatia anterior rapidamente.
4. **DEVE** manter o contrato externo estável para os chamadores durante a migração. Porque: os clientes não devem rastrear qual sistema atende qual funcionalidade.
5. **DEVE** definir, para cada fatia, critério de avanço e critério de conclusão antes de começar (ver Decisões). Porque: sem critério objetivo a migração fica em "quase pronto" para sempre.
6. **DEVE** incluir a remoção do código do legado e da arquitetura transitória no escopo de cada fatia, não como tarefa futura. Porque: o que não é removido na fatia vira novo legado e acumula dependências ocultas.
7. **DEVE** tratar um só sistema como dono (fonte de verdade) de cada dado e de cada capacidade em cada momento. Detalhes de dados em [Coexistência e migração de dados](./16-coexistencia-e-migracao-de-dados-do-legado.md). Porque: dois donos geram divergência silenciosa.
8. **DEVE** isolar o modelo do sistema novo do modelo do legado com uma camada de tradução quando os dois se chamam mutuamente. Ver [Camada anticorrupção](./04-camada-anticorrupcao.md). Porque: sem ela, o novo herda a semântica e as convenções do legado.
9. **DEVE** descobrir o contrato implícito do legado (efeitos colaterais, relatórios derivados, consumidores não documentados) antes de desviar uma fatia. Porque: o mímico precisa honrar o que o legado entrega de fato, e dados que alimentam relatórios são o caso típico esquecido.
10. **DEVERIA** começar por fatia pequena, de baixo risco e valor visível. Porque: reduz o custo do erro e ensina o time a executar fatias maiores.
11. **DEVERIA** escolher fatias por capacidade de negócio, fluxo de valor, linha de produto ou segmento de clientes, não por camada técnica. Porque: fatia por camada não entrega valor completo nem permite desligar nada do legado.
12. **DEVERIA** comparar o resultado do novo com o do legado (execução em paralelo com decisão pelo legado, ou chamada sombra sem uso do resultado) antes de dar autoridade ao novo. Sombra só em operação sem efeito colateral, ou com saídas externas desligadas e destino isolado (ver [16](./16-coexistencia-e-migracao-de-dados-do-legado.md), regra 13). Porque: encontra divergência sem impacto no usuário. Ver [Entrega contínua](../entrega-continua/).
13. **DEVERIA** migrar leituras antes de escritas quando a fatia permitir. Porque: leitura é idempotente e fácil de reverter; escrita exige decidir quem é dono do dado.
14. **DEVERIA** medir o roteador (latência adicionada, taxa de erro, saturação) e dimensioná-lo como componente crítico. Porque: ele passa a estar no caminho de todas as requisições.
15. **DEVERIA** medir progresso por processo de negócio de ponta a ponta concluído e por tráfego/dados efetivamente servidos pelo novo, não por número de telas ou tabelas copiadas. Porque: percentual de código escrito não prova que algo foi desligado.
16. **DEVERIA** acompanhar o uso real do legado (quais funcionalidades têm tráfego) antes de decidir o que migrar. Porque: parte do legado não tem uso e não deve ser reconstruída.
17. **DEVERIA** deixar a equipe do novo sistema operar o que entregou desde a primeira fatia. Porque: mudar a organização é parte do padrão, e sistemas novos sob a mesma cultura reproduzem os mesmos problemas.
18. **EVITAR** reconstruir funcionalidades por paridade total antes de rotear qualquer tráfego. Porque: reintroduz a reescrita total e adia o valor e o aprendizado.
19. **EVITAR** deixar o roteador acumular regras de negócio, transformações extensas ou estado próprio. Porque: ele vira o novo legado, difícil de testar e de remover.
20. **EVITAR** mudar comportamento e migrar a mesma fatia ao mesmo tempo, salvo decisão explícita. Porque: a divergência observada não se separa em defeito de migração ou mudança intencional. Se precisar mudar, migrar primeiro e mudar depois, ou o inverso, em passos distintos.
21. **EVITAR** deixar o legado crescer em funcionalidades que estão na fila de migração. Porque: o alvo se move e a conclusão nunca chega. Congelar funcionalidade nova na área prestes a migrar, e construir o novo direto no sistema novo.
22. **EVITAR** migração sem acesso a nenhum ponto de interceptação ou modificação do legado. Porque: sem borda interceptável e sem ponto de integração mutável (por exemplo, a base de dados), o padrão não se aplica; considerar outra abordagem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O legado tem borda interceptável (HTTP, fila, arquivo, ponto de entrada de UI) | Interceptar na borda com roteador e migrar por rota/tipo de evento | Usar ramificação por abstração dentro do código, ou interceptar mais fundo (gatilhos, captura de mudanças) |
| Os chamadores são vários e você controla o código deles | Avaliar trocar o chamador para apontar direto ao novo, sem infraestrutura de roteamento | Manter o interceptador único para não distribuir a lógica de seleção |
| O que se quer trocar é um módulo, biblioteca ou dependência interna | Ramificação por abstração: abstração, migrar clientes, nova implementação, remover a antiga | Se o módulo é uma capacidade de negócio com borda de rede, interceptar na borda |
| Não dá para migrar só parte dos clientes de um módulo | Trocar tudo de uma vez atrás da abstração, com a nova implementação exercitada antes em ambiente de teste | Dividir o módulo em subcomponentes e aplicar os passos a cada um |
| O legado não pode ser alterado e só se consegue observar | Capturar eventos (mensagens copiadas, leitura de log de alterações) e construir o novo em paralelo; introduzir mímico para manter relatórios e consumidores | Se nem observar é possível, replanejar: reescrita com paralelo total costuma ser a única via, com risco alto |
| O sistema é pequeno e a substituição total é simples e rápida | Substituir de uma vez | Aplicar o padrão |
| É preciso desligar o legado rapidamente | Priorizar fatias que permitam desligar partes cedo; avaliar reescrita se o prazo for incompatível com a coexistência | Seguir o plano incremental por valor e risco |
| A primeira fatia | Escolher a de menor acoplamento, baixo risco de negócio, tráfego mensurável e valor visível | Se todas são acopladas, criar a costura antes (extrair a capacidade dentro do legado, ou usar abstração) |
| Ordem das fatias seguintes | Priorizar por retorno: maior ganho de negócio por esforço, e dependências já resolvidas; deixar as mais acopladas e de maior risco para depois de o time dominar o processo | Se há prazo de fim de vida de tecnologia, subir a prioridade do que depende dela |
| Fatia com escrita em dado compartilhado | Definir dono do dado, sincronizar e reconciliar; ver [Coexistência e migração de dados](./16-coexistencia-e-migracao-de-dados-do-legado.md) | Se não se consegue separar o dado, migrar a fatia junto com seu dado ou adiar |
| Divergência entre legado e novo acima do limite acordado | Reverter o roteamento, corrigir, repetir em volume menor | Se a divergência é mudança intencional, registrar e aprovar |
| Tráfego da fatia chega a 100% no novo e estável por período combinado | Remover o código legado da fatia e as regras do roteador dessa fatia | Manter o legado como reserva por tempo limitado e datado |
| Todas as fatias migradas e sem dependências do legado | Desligar o legado, remover a arquitetura transitória; remover o roteador, ou mantê-lo deliberadamente como adaptador de clientes antigos | Se sobrar resíduo (um relatório, um cliente), tratá-lo como fatia com dono e prazo, não como exceção permanente |
| Ainda há comportamento que ninguém sabe se é usado | Medir uso por período que cubra ciclos de negócio (fechamento mensal, anual) e descontinuar o que não for usado | Se não há como medir, aprovar a descontinuação com os donos do processo |
| O time pede paridade total antes de qualquer corte | Questionar a premissa e propor extração de linha de produto ou fluxo de valor | Se paridade for exigida (especificação estável), investir em suíte de testes como especificação executável e acompanhar por processo de ponta a ponta |

**Critérios de avanço entre etapas de uma fatia** (todos explícitos antes de começar):

1. Novo implementado e testado contra a suíte de comportamento da fatia.
2. Execução em paralelo ou sombra sem divergência acima do limite acordado, por período combinado.
3. Roteamento para uma parcela pequena (segmento de clientes, produtos, percentual) sem aumento de erros ou latência.
4. Parcela ampliada em degraus até 100%.
5. Período de observação em 100%, com o legado ainda apto a reassumir.
6. Código legado da fatia removido (conclusão da fatia).

**Critérios de conclusão da migração:** nenhum tráfego ou dado servido pelo legado; nenhum consumidor dependendo dele (incluindo relatórios, integrações e processos manuais); arquitetura transitória removida ou aceita formalmente como componente permanente com dono; desligamento realizado ([Descomissionamento](../entrega-continua/)).

> Nota (posição minoritária): parte da prática recomenda manter o roteador após a migração, como adaptador para clientes antigos, enquanto os clientes novos falam direto com o sistema novo. A fonte dominante trata a remoção da fachada como o passo final natural, e aceita a permanência apenas como decisão explícita, com custo conhecido.

> Nota (posição minoritária): para sistemas pequenos, de baixo risco, ou com prazo curto de desligamento, a reescrita direta pode ser mais barata do que construir a arquitetura transitória. A regra geral continua sendo incremental quando o sistema é crítico e grande.

## Checklist

**Ao planejar**

- [ ] Resultados de negócio definidos e acordados entre as partes interessadas, com revisão periódica.
- [ ] Há ponto de interceptação viável (borda, mensagens, abstração no código, gatilhos) e acesso ao legado para desativar o que migrou.
- [ ] Inventário do uso real do legado (funcionalidades, jobs, relatórios, consumidores, processos manuais).
- [ ] Fatias definidas por capacidade, fluxo de valor, produto ou segmento, com dependências mapeadas.
- [ ] Primeira fatia escolhida por baixo risco e valor visível; ordem seguinte justificada por retorno e dependências.
- [ ] Para cada fatia: dono do dado, critério de avanço, critério de conclusão, plano de reversão e plano de remoção do legado.
- [ ] Custo e remoção da arquitetura transitória estimados e aprovados.
- [ ] Política para funcionalidade nova pedida durante a migração (construir no novo; congelar no legado).
- [ ] Mudança organizacional prevista: quem opera o novo, quem mantém o legado, quem decide a ordem.
- [ ] Roteador com requisitos de disponibilidade, latência e observabilidade definidos.
- [ ] Prazo e dono para o desligamento final.

**Ao revisar**

- [ ] O roteamento de cada fatia pode ser revertido por configuração, e a reversão foi testada.
- [ ] O roteador não contém regra de negócio nem estado de negócio.
- [ ] Nenhum dado tem dois donos ao mesmo tempo; sincronizações e reconciliações têm monitoramento.
- [ ] Contrato externo preservado; chamadores não precisam saber qual sistema atende.
- [ ] Comparação legado × novo executada antes de ampliar tráfego; divergências registradas e resolvidas.
- [ ] Código legado e regras de roteamento de fatias concluídas foram removidos.
- [ ] Componentes transitórios têm dono, data de remoção e registro de dependentes.
- [ ] O progresso é medido por processos de negócio completos e tráfego servido, não por código escrito.
- [ ] O legado não ganhou funcionalidade nova na área em migração.
- [ ] Relatórios, integrações e cargas que dependiam do legado continuam funcionando ou foram migrados.
- [ ] O roteador não virou ponto único de falha nem gargalo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A migração está em "90%" há muitos ciclos e o legado ainda roda. | Definir critério de conclusão por fatia com remoção do código; tratar o resíduo como fatia com dono e prazo; levar a decisão de desligar à gestão. |
| Dois sistemas para sempre: novas funcionalidades entram em ambos. | Congelar funcionalidade nova no legado; mudar a prioridade para migrar a área antes de evoluí-la. |
| O roteador tem regras de negócio, transformações extensas ou banco próprio. | Mover lógica para o sistema novo; deixar no roteador só seleção de destino; documentar contrato. |
| O roteador é difícil de remover e todos dependem dele. | Registrar dependentes, definir prazo, migrar chamadores aos poucos para o destino final; decidir explicitamente se permanece como adaptador de clientes antigos. |
| Roteador único falha e derruba tudo; sua latência pesa. | Torná-lo redundante, medir, simplificar; manter o caminho de fallback. |
| Equipe exige paridade total antes do primeiro corte. | Questionar a premissa; extrair linha de produto ou fluxo de valor; medir uso; reconstruir apenas o que tem uso. |
| O novo copia bugs e contornos do legado como requisitos. | Separar o que é comportamento exigido do que é defeito; decidir com o dono do processo; registrar mudanças intencionais. |
| Migração por camada técnica (primeiro banco, depois serviços, depois telas). | Refatiar por capacidade de negócio de ponta a ponta, para que cada fatia desligue algo do legado. |
| Fatia migrada, mas o legado ainda recebe escritas e o novo também. | Definir dono do dado, impedir escrita dupla, reconciliar; ver [Coexistência e migração de dados](./16-coexistencia-e-migracao-de-dados-do-legado.md). |
| Corte sem comparação prévia e sem caminho de volta. | Introduzir execução paralela ou sombra e reversão por roteamento antes de ampliar tráfego. |
| Relatórios, integrações ou processos manuais quebram após o desligamento. | Inventariar consumidores implícitos; usar mímico para manter o contrato até migrar quem consome. |
| Muda comportamento e migra a mesma fatia no mesmo passo. | Separar em dois passos; migrar com comportamento idêntico primeiro. |
| Componentes transitórios esquecidos (mímicos, adaptadores, regras de roteamento antigas). | Registro de arquitetura transitória com dono e data; removê-los no fechamento de cada fatia. |
| A nova equipe replica a cultura e os problemas do legado. | Mudar processos, propriedade e práticas junto com o código; operar o que entrega. |
| Interceptação tardia demais (só na base de dados). | Subir a interceptação para a borda ou para o ponto onde ainda há contexto de negócio; usar gatilhos ou captura só quando não houver alternativa. |
| Fatia grande demais, com meses sem entrega ao tráfego real. | Fatiar de novo até caber em um ciclo; rotear por segmento pequeno. |

## Exemplo agnóstico

Cenário: sistema de pedidos legado, com cadastro, cálculo de preço, emissão de pedido e relatórios. O novo sistema assume primeiro o cálculo de preço (leitura, sem estado), depois a emissão (escrita).

Roteador na borda (pseudocódigo):

```
// configuração do roteamento (dados, não código; editável sem deploy)
rotas:
  - casar: caminho começa com "/precos"
    regra_novo: segmento in {"clientes_piloto"} ou faixa(cliente) < P_PRECO   // P_PRECO: 0 -> 100
    destino: NOVO se regra_novo, senão LEGADO
    sombra: true               // chama também o outro lado e compara; só em operação sem efeito colateral
    fallback_em_erro: LEGADO   // apenas para leitura
  - casar: caminho começa com "/pedidos"
    destino: LEGADO            // ainda não migrado
  - casar: qualquer outro
    destino: LEGADO

funcao tratar(req):
  rota = escolher_rota(rotas, req)           // sem lógica de negócio
  resp = chamar(rota.destino, req)
  se resp é erro técnico ou tempo esgotado, rota.destino == NOVO e rota.fallback_em_erro existe:
    registrar_fallback(rota)                 // conta como erro do NOVO no critério de avanço
    retornar chamar(rota.fallback_em_erro, req)
  se rota.sombra:                            // fora do caminho da resposta, com limite de tempo próprio
    em segundo plano: comparar(resp, chamar(o outro lado, req))      // registra divergência
  retornar resp
```

Ramificação por abstração dentro do código (para trocar um módulo de cálculo):

```
interface CalculadoraDePreco { calcular(item, cliente) -> Preco }

classe CalculadoraAntiga implementa CalculadoraDePreco { ... }   // existente
classe CalculadoraNova  implementa CalculadoraDePreco { ... }    // nova

// 1) extrair a interface e fazer todos os clientes usarem somente ela
// 2) implementar CalculadoraNova atrás da mesma interface
// 3) selecionar a implementação por configuração, cliente a cliente
funcao escolher(cliente) -> CalculadoraDePreco:
  se config.usa_nova(cliente): retornar CalculadoraNova
  retornar CalculadoraAntiga
// 4) quando ninguém usa CalculadoraAntiga: remover a classe; a interface sai junto só se não servir mais como costura
```

Ordem e critérios (esquema neutro):

```
fatia 1: preços (leitura)         -> critério de avanço: divergência <= 0,1% em 2 ciclos de fechamento
fatia 2: emissão de pedido (escrita) -> dono do dado do pedido passa ao novo; legado recebe cópia via mímico
fatia 3: relatórios               -> consumidores migram para fonte nova; mímico removido
fechamento: tráfego legado = 0 por N dias -> remover regras do roteador, desligar o legado
```

Estado do roteamento ao longo do tempo:

```
t0: tudo -> LEGADO       (roteador já em produção, sem efeito)
t0,5: /precos 100% -> LEGADO, sombra no NOVO, até divergência <= 0,1% em 2 ciclos
t1: /precos 1% -> NOVO   (sombra no LEGADO)
t2: /precos 100% -> NOVO (legado de reserva)
t3: código de preço do legado removido; regra da rota removida
...
tN: todas as rotas -> NOVO; legado desligado; roteador removido ou mantido por decisão
```

## Referências

**Livros**

- Sam Newman, *Monolith to Microservices*, cap. 3 (Splitting the Monolith: Strangler Fig Applications, Branch by Abstraction, Parallel Run, Decorating Collaborator, Change Data Capture) e cap. 2 (Planning a Migration) — https://samnewman.io/books/monolith-to-microservices/ — embasa: lista dos padrões de migração e a ordem do livro (aberto apenas o sumário da página do autor; o detalhe dos capítulos é "(não aberto: citado por conhecimento consolidado)", confirmado nas demais fontes abertas abaixo).

**Blogs**

- Martin Fowler, *Strangler Fig Application* — https://martinfowler.com/bliki/StranglerFigApplication.html — embasa: origem da metáfora, as quatro atividades, começar pequeno, costuras, arquitetura transitória, mudança organizacional, comparação com a reescrita.
- Martin Fowler, *Branch By Abstraction* — https://martinfowler.com/bliki/BranchByAbstraction.html — embasa: passos da ramificação por abstração, variações e convivência de duas implementações.
- Martin Fowler (organização), *Patterns of Legacy Displacement* — https://martinfowler.com/articles/patterns-legacy-displacement/ — embasa: catálogo de padrões (interceptação de eventos, mímico do legado, arquitetura transitória, fatiamento por produto, paridade de funcionalidades, desvio de fluxo).
- *Event Interception* — https://martinfowler.com/articles/patterns-legacy-displacement/event-interception.html — embasa: alvos de interceptação (mensagens, proxy reverso, gateway, aprimoramento progressivo, gatilhos), alternativas e riscos.
- *Transitional Architecture* — https://martinfowler.com/articles/patterns-legacy-displacement/transitional-architecture.html — embasa: justificativa, custos e remoção planejada da arquitetura transitória.
- *Legacy Mimic* — https://martinfowler.com/articles/patterns-legacy-displacement/legacy-mimic.html — embasa: mímico que fornece ou consome serviço do legado, contrato implícito.
- *Feature Parity* — https://martinfowler.com/articles/patterns-legacy-displacement/feature-parity.html — embasa: crítica à paridade de funcionalidades, exceções e alternativas.

**Sites/guias de referência**

- Microsoft Learn, *Strangler Fig pattern* (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig — embasa: fachada e fases do roteamento, remoção ou permanência da fachada, dependências cruzadas com camada anticorrupção, quando usar e quando não usar, exemplo aplicado a dados com reversão até a remoção dos objetos legados.
