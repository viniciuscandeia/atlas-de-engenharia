---
assunto: entrega-continua
topico: trunk-based-development-e-estrategias-de-ramificacao
resumo: "Como organizar ramos no controle de versão para integrar cedo e liberar sempre: desenvolvimento na linha principal, ramos curtos, ramos de release, custo de ramos longos e técnicas para integrar trabalho incompleto."
quando_ler: "ao definir ou revisar a política de ramos de um repositório, ao planejar uma mudança estrutural grande que levaria semanas, ou ao decidir se um produto precisa de ramos de release e manutenção"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/04-pipeline-de-implantacao, entrega-continua/06-gestao-de-releases, entrega-continua/07-feature-flags, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega]
---
# Trunk-based development e estratégias de ramificação

## Conceitos

**Ramo (branch)**: sequência de commits. Criar ramo é barato; o custo está em integrá-lo depois. Todo trabalho não integrado é, na prática, um ramo, inclusive alterações locais não enviadas e cópias do código modificadas à parte.

**Linha principal (trunk, mainline)**: o único ramo compartilhado que representa o estado corrente do código da equipe. É a fonte de verdade: o que está nela é o que será entregue. O nome é convenção.

**Integração** tem duas metades: trazer a linha principal para o seu trabalho e enviar o seu trabalho para a linha principal. Trabalho só está integrado quando chega à linha principal.

**Ramo saudável**: todo commit é compilado e testado automaticamente; se quebrar, corrigir ou reverter vem antes de qualquer outra coisa.

**Trunk-based development (TBD)**: modelo em que todos os desenvolvedores colaboram em uma única linha principal e evitam ramos de desenvolvimento de longa duração. É o modelo de ramificação que torna a integração contínua possível (ver [Integração contínua como prática](./02-integracao-continua.md)). Variantes:

- **Commit direto na linha principal**: aceitável para times muito pequenos, com verificação local completa antes do envio.
- **Ramos de curta duração**: ramos de um desenvolvedor (ou dupla) que duram horas a poucos dias, existem para revisão e verificação automática e são apagados ao integrar. É a forma de TBD para times maiores.

**Ramo de funcionalidade de longa duração (feature branch longo)**: ramo isolado onde uma funcionalidade inteira é feita e só integra ao final. Adia o risco de integração para o fim, onde ele é maior.

**Ramo de release**: ramo criado a partir da linha principal para estabilizar ou sustentar uma versão específica. Diferença essencial para o ramo de desenvolvimento: o ramo de release é destinado a ser abandonado, nunca a ser reintegrado como um todo. Correções chegam a ele por portabilidade seletiva (backport) vinda da linha principal.

**Ramo de manutenção**: ramo de release mantido vivo para corrigir uma versão antiga ainda suportada.

**Modelo de vários ramos permanentes**: política com ramo de desenvolvimento permanente, ramo de produção, ramos de funcionalidade, de release e de correção urgente. Foi desenhada para produtos com várias versões vivas; aplicada a serviço com uma só versão em produção, acrescenta complexidade sem benefício.

**Ramo de ambiente**: um ramo por ambiente (teste, homologação, produção) que difere apenas por configuração. É antipadrão: a configuração deve ser externalizada (ver [Implantação declarativa e entrega de configuração como mudança](./13-implantacao-declarativa-e-entrega-de-configuracao.md)).

**Técnicas para integrar trabalho incompleto sem expô-lo** (substituem o ramo longo):

- **Mudanças incrementais**: quebrar a mudança em passos pequenos, cada um implantável sozinho (preparar a estrutura, depois adicionar o comportamento, depois remover o antigo).
- **Ocultação por flag**: código novo entra na linha principal inerte, ativado por configuração em tempo de execução ou de build. Tipos, ciclo de vida e operação: [Feature flags](./07-feature-flags.md).
- **Interface-chave tardia (keystone interface)**: o ponto de entrada que expõe a funcionalidade (rota, botão, chamada) é a última peça a ser escrita; até lá todo o código está presente e inalcançável.
- **Branch by abstraction**: técnica para trocar um componente do qual muitas partes dependem (biblioteca, camada de persistência, mecanismo de interface) mantendo o sistema liberável o tempo todo. O ramo é substituído por uma camada de abstração dentro da linha principal. O conteúdo de refatoração como técnica de código é de [design de código](../design-de-codigo/); aqui interessa só como forma de integrar.

**Por que existe**: ramos longos foram a resposta a testes fracos e a uma linha principal instável. A resposta mais barata é testes automatizados, integração contínua e revisão rápida, que removem a causa. A pesquisa de desempenho de entrega associa linha principal com ramos curtos a maior desempenho; ramos de longa duração não devem ser o padrão.

**Custo real de ramos longos** (o que acontece, em ordem de ocorrência):

1. Divergência cresce: merges ficam maiores e mais arriscados.
2. Conflitos semânticos surgem sem nenhum conflito textual (o merge passa, o comportamento quebra).
3. Cada pessoa ou ramo não vê o trabalho dos outros; problemas de design são detectados tarde.
4. Refatoração é desencorajada, porque mexer em código compartilhado agrava o merge de todos; a saúde do código se deteriora.
5. Correções aplicadas em um ramo são esquecidas nos outros, gerando regressões.
6. Após um merge grande é preciso ressincronizar e retestar tudo (puro retrabalho); mudanças de várias pessoas em lote dificultam atribuir regressões.
7. A organização reage com coordenação (reuniões de estratégia de merge, um "coordenador de merge") em vez de consertar a causa, e o custo não escala.
8. Mudanças em larga escala (renomear, migrar API) ficam muito mais difíceis, porque cada ramo oculto também precisa ser migrado.

Existe um ciclo de medo: integração rara gera merges grandes, que geram medo, que reduzem ainda mais a frequência.

**Como medir**:

| Indicador | Meta de referência |
|---|---|
| Ramos ativos por repositório | 3 ou menos |
| Idade do ramo mais antigo não integrado | menos de 2 dias (ideal: horas) |
| Fração de ramos integrados à linha principal por dia | todos os ramos de trabalho, pelo menos uma vez por dia por desenvolvedor |
| Quantidade e duração de congelamentos de código (code freeze) e fases de integração | zero |
| Tamanho do merge (linhas, arquivos) e número de conflitos por merge | tendência de queda |
| Tempo de espera de revisão (se assíncrona) | minutos a poucas horas; conta como vida do ramo |
| Tempo da linha principal quebrada | minutos |

## Regras

1. **DEVE** manter uma única linha principal como fonte de verdade, sempre em estado liberável. Porque: sem uma fonte única não se sabe o que entra em cada release.
2. **DEVE** integrar à linha principal pelo menos uma vez por dia por desenvolvedor. Porque: frequência reduz dificuldade; merge pequeno e diário raramente conflita.
3. **DEVE** limitar ramos de trabalho a um desenvolvedor (ou dupla) e a no máximo cerca de dois dias de vida, contando a espera por revisão. Porque: acima disso o ramo vira ramo longo com todos os custos acima.
4. **DEVE** apagar o ramo de trabalho ao integrá-lo. Porque: ramo remanescente é convite para reuso e divergência.
5. **DEVE** executar verificação completa antes de integrar (compilar do zero, testes unitários e de integração localmente ou no pipeline por pedido de integração). Porque: a linha principal só permanece saudável se o que chega foi verificado antes.
6. **DEVE** corrigir ou reverter imediatamente uma linha principal quebrada, preferindo reverter se a correção não sair em poucos minutos. Porque: uma linha quebrada bloqueia todos e esconde novas falhas.
7. **DEVE** garantir que cada commit integrado possa ir a produção sem expor trabalho incompleto (código inerte, flag desligada ou interface ainda não conectada). Porque: é o que permite integrar cedo sem entregar cedo.
8. **DEVE** quebrar uma história em vários ramos pequenos e sequenciais, não em um pedido de integração por história. Porque: a unidade de integração é o passo implantável, não a funcionalidade.
9. **DEVE** corrigir defeitos primeiro na linha principal e portar a correção seletivamente para ramos de release, nunca no sentido contrário. Porque: esquecer a portabilidade de volta gera regressões.
10. **DEVE** tratar um ramo de release como destinado a ser descartado: sem merge de volta à linha principal, sem desenvolvimento de funcionalidades nele. Porque: ramo de release que recebe funcionalidade vira ramo de desenvolvimento paralelo.
11. **DEVE** marcar com rótulo imutável o commit liberado antes de apagar um ramo de release. Porque: sem o rótulo os commits podem ser coletados e a versão se perde.
12. **DEVE** decidir como o merge será feito antes de criar qualquer ramo que viva além de um dia. Porque: ramificar é fácil, mesclar é o custo.
13. **DEVERIA** usar branch by abstraction ou mudanças incrementais para trocas estruturais grandes, em vez de ramo longo. Porque: mantém o sistema liberável durante semanas de trabalho.
14. **DEVERIA** fazer revisão síncrona e priorizada (revisão em dupla, ou revisão que interrompe o que o revisor está fazendo). Porque: revisão assíncrona e lenta é a principal causa de ramos que envelhecem.
15. **DEVERIA** liberar diretamente da linha principal (com marcador de versão) e fazer nela a correção definitiva quando houver uma só versão em produção e implantação contínua. Porque: elimina ramo de release e o pipeline duplicado dele. Em incidente, a mitigação vem antes da correção: desligar a flag ou reverter o artefato (ver [12](./12-rollback-e-roll-forward.md)).
16. **DEVERIA** criar o ramo de release no último momento útil, a partir de um commit conhecido e bom (não necessariamente a ponta), ou retroativamente a partir do marcador da versão liberada. Porque: ramo criado cedo acumula divergência sem ganho.
17. **DEVERIA** designar uma pessoa (ou dupla, em rodízio) responsável por portar correções aos ramos de release e registrar o que chegou a cada ramo. Porque: portabilidade seletiva sem dono é esquecida; trilha de auditoria evita regressão.
18. **DEVERIA** limitar a quantidade de ramos de manutenção suportados e adotar "não" como resposta padrão a portabilidades, com exceção de correções de segurança. Porque: cada ramo suportado multiplica o custo de teste e de pipeline.
19. **DEVERIA** impor um limite de idade de versão em produção (todo serviço reconstruído e reimplantado dentro de um horizonte fixo). Porque: limita a distorção entre versões e a vida útil dos ramos de manutenção.
20. **EVITAR** ramos de ambiente. Porque: configuração diferente por ambiente deve ser dado externo, não código versionado em ramo.
21. **EVITAR** ramo de desenvolvimento permanente entre os ramos de trabalho e a produção em serviços de versão única. Porque: adiciona uma etapa de merge e atraso sem proteger nada que testes e flags não protejam.
22. **EVITAR** vários desenvolvedores escrevendo código de produção no mesmo ramo de trabalho, além da dupla. Porque: reproduz o custo de um ramo de equipe longo.
23. **EVITAR** que o commit sobre a linha principal dependa de versões fixas de componentes internos quando eles vivem no mesmo repositório lógico. Porque: o desenvolvedor passa a escolher versão, e a escolha produz incompatibilidades em tempo de execução e de build (regra de versão única).
24. **EVITAR** integrar trabalho incompleto sem inertização. Porque: transforma a linha principal em ramo instável e quebra a premissa de estar sempre liberável.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time muito pequeno (poucos desenvolvedores), alta confiança, testes rápidos | Commit direto na linha principal com verificação local completa | Ramos de curta duração com verificação automática por pedido de integração |
| Time médio ou grande, muitas pessoas integrando por dia | Ramos curtos (até ~2 dias) + verificação e revisão por pedido de integração; considerar fila de integração em escala muito grande | Commit direto, se o ritmo de commits ainda não gera colisões |
| Uma só versão em produção, implantação contínua | Liberar da linha principal; em defeito, mitigar primeiro ([12](./12-rollback-e-roll-forward.md)) e corrigir nela | Ramo de release criado no último momento útil |
| Cadência fixa de release com estabilização necessária | Ramo de release curto, a partir da linha principal; correções vão para a linha principal e são portadas | Voltar a investir em testes e flags até a linha principal ficar liberável |
| Várias versões suportadas por clientes (produto instalado, firmware, API com contrato por versão) | Um ramo de manutenção por versão suportada, só com correções portadas da linha principal | Se só uma versão está viva, um único ramo de release reutilizável ou nenhum |
| Mudança estrutural grande (trocar componente com muitos clientes) | Branch by abstraction com abstração, migração de clientes, novo fornecedor e remoção do antigo | Se os clientes não podem migrar um a um, trocar tudo de uma vez, mas em passos pequenos sob flag; dividir o fornecedor em subcomponentes |
| Funcionalidade que levará semanas | Fatiar em passos implantáveis + flag ou interface-chave tardia | Ramo experimental descartável, se a intenção é explorar e não integrar |
| Contribuidores externos ou de baixa confiança, sem acesso de escrita | Ramo de funcionalidade com revisão antes da integração, mantido pelo contribuinte | Equipe com tempo integral: ramos curtos e revisão rápida |
| Equipe grande dividida em subequipes com ritmos diferentes | Ramo de integração de subequipe, curto e saudável, integrando à linha principal ao menos diariamente | Linha principal única com módulos bem delimitados |
| Pressão para criar ramo de longa duração | Perguntar qual falha de teste, modularidade ou pipeline ele esconde; tentar abstração, flag ou marcador antes | Se inevitável (compatibilidade de formato por longo prazo), limitar a poucos ramos, com dono e prazo |

> Nota (posição minoritária): parte da literatura considera a ramificação por funcionalidade com revisão antes da integração, e o modelo com ramo de desenvolvimento permanente, legítimos em contextos específicos (colaboração aberta de baixa confiança, produtos com várias versões). A posição dominante nas fontes de pesquisa de desempenho é que, para equipes de tempo integral com uma versão em produção, ramos curtos ou commit direto são superiores. Também diverge o tamanho a partir do qual ramos curtos compensam: não há número fixo, depende do número de escritores simultâneos e da frequência de commits (incluindo agentes automatizados).

> Nota (posição minoritária): corrigir primeiro na linha principal é a regra; alguns guias admitem corrigir no ramo de release e portar de volta apenas quando o defeito não se reproduz na linha principal, aceitando maior risco de regressão.

## Checklist

**Ao planejar**

- [ ] A política de ramos está escrita: ramo único de referência, vida máxima de ramo de trabalho, quem cria ramos de release.
- [ ] Verificação automática por pedido de integração e na linha principal existe e roda em poucos minutos.
- [ ] Há mecanismo de inertização de trabalho incompleto (flag, interface-chave tardia, abstração) definido antes de começar a mudança grande.
- [ ] A mudança grande foi fatiada em passos implantáveis; o primeiro passo tem prazo de horas ou poucos dias.
- [ ] Está decidido se haverá ramo de release e por quê (várias versões suportadas, estabilização obrigatória, produto instalado); caso contrário, liberar da linha principal.
- [ ] Para cada ramo de manutenção planejado: dono, lista de versões suportadas, prazo de fim de suporte, pipeline próprio.
- [ ] Indicadores de ramificação (ramos ativos, idade, congelamentos) estão coletados.

**Ao revisar**

- [ ] Nenhum ramo de trabalho com mais de ~2 dias ou com mais de um escritor.
- [ ] Contagem de ramos ativos por repositório é 3 ou menos.
- [ ] Cada commit na linha principal é implantável e não expõe trabalho incompleto.
- [ ] Nenhum ramo de ambiente; nenhum ramo de desenvolvimento permanente sem justificativa de várias versões.
- [ ] Ramos de release recebem apenas correções portadas da linha principal, sem merge de volta; commits liberados têm rótulo imutável.
- [ ] Ramos de release antigos foram apagados após o fim do uso em produção.
- [ ] Nenhum congelamento de código ou fase de integração antes de release.
- [ ] Linha principal quebrada é revertida em minutos, e a causa é registrada.
- [ ] Revisão de código não é o gargalo que faz ramos envelhecerem (tempo médio de espera medido). A prática de revisão em si é de [testes e qualidade](../testes-e-qualidade/).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ramo de funcionalidade com semanas de vida, com merge "grande" ao final | Fatiar em passos implantáveis; flag ou interface-chave tardia; integrar diariamente |
| Merge de ramo longo passa sem conflito textual, mas quebra comportamento | Reduzir a janela de divergência; testes automatizados na linha principal; conflito semântico só some com integração frequente |
| Congelamento de código antes de release e fase de "estabilização" de equipe inteira | Criar ramo de release curto só para estabilizar, ou tornar a linha principal liberável; eliminar congelamento |
| Reuniões de estratégia de merge ou "coordenador de merge" permanente | Atacar a causa: testes, modularidade, frequência; reduzir vida dos ramos |
| Um pedido de integração por história, com vários dias de vida | Dividir a história em passos pequenos, cada um integrado e apagado |
| Ramo por ambiente com diferenças apenas de configuração | Externalizar configuração; mesmo artefato em todos os ambientes |
| Ramo de release recebendo funcionalidades novas | Funcionalidade vai à linha principal; ramo de release recebe só correções portadas |
| Correção feita só no ramo de release e esquecida na linha principal | Corrigir na linha principal primeiro, depois portar; registrar a portabilidade |
| Muitos ramos de manutenção, cada um com pipeline e testes próprios | Reduzir versões suportadas, política "não" por padrão, liberar por marcador de versão |
| Trocar um componente "em um ramo" por meses | Branch by abstraction: camada de abstração, migração de clientes, novo fornecedor, remoção do antigo |
| Ramo de desenvolvimento permanente que acumula divergência em relação à produção | Fundir os dois ou eliminar um; liberar da linha principal |
| Desenvolvedores escolhem versões de componentes internos | Versão única: dependências internas sempre na ponta da linha principal |
| Revisão assíncrona e lenta; ramo espera dias | Revisão síncrona, prioridade máxima, dupla; limite de tempo de espera |
| Linha principal quebrada por horas | Reverter em minutos; bloquear integração se o pipeline falhar |
| Muitos ramos locais abertos por pessoa | Um ramo de trabalho por desenvolvedor por vez; apagar descartados |

## Exemplo agnóstico

Trocar o componente de armazenamento de relatórios (muitos clientes) sem ramo longo, em pseudocódigo:

```
# Passo 1: introduzir a abstração (cada item abaixo é um ramo curto, integrado e liberável)
interface RepositorioRelatorios { salvar(r); buscar(id); listar(filtro) }
class RepositorioAntigo implements RepositorioRelatorios { ... }   # envolve o código existente

# Passo 2: migrar clientes um a um
cliente_A.usa(RepositorioRelatorios)    # commit 1
cliente_B.usa(RepositorioRelatorios)    # commit 2
testes_de_contrato(RepositorioRelatorios) roda contra RepositorioAntigo

# Passo 3: novo fornecedor atrás da mesma interface, inerte
class RepositorioNovo implements RepositorioRelatorios { ... }     # implementa só o que o cliente_A usa
fabrica():
    if flag("repositorio_novo") and contexto.eh_cliente_A: return RepositorioNovo
    return RepositorioAntigo
# Comparação em sombra opcional: grava nos dois, lê do antigo, compara e registra divergências

# Passo 4: ligar a flag por ambiente, depois por percentual, depois para todos
# Passo 5: remover RepositorioAntigo e a flag; manter ou remover a abstração
```

Política de ramos para um serviço de versão única:

```
linha_principal: sempre liberável
ramo_de_trabalho: 1 dev (ou dupla), <= 2 dias, apagado ao integrar
integrar:
    sincronizar(linha_principal); compilar_do_zero(); testar()
    pedido_de_integracao -> verificação automática -> revisão síncrona -> integrar -> apagar ramo
liberar: marcador_de_versao(commit_da_linha_principal) -> pipeline de implantação
defeito em produção: mitigar (desligar flag ou reverter o artefato) -> reproduzir na linha principal -> corrigir com teste -> liberar de novo
```

Política para produto com duas versões suportadas:

```
release/1.4, release/1.5: criados do marcador da versão liberada, só aceitam correções portadas
corrigir(defeito):
    reproduzir na linha_principal; corrigir com teste; integrar
    para cada ramo suportado afetado: portar_commit(correção); rodar pipeline do ramo; liberar ponto
registro: tabela (correção, ramos que a receberam, data, aprovador)
fim de suporte: marcar rótulo imutável e apagar o ramo
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 16 "Version Control and Branch Management" — https://abseil.io/resources/swe-book/html/ch16.html — embasa: custo de ramos de desenvolvimento, release branches como ramos descartáveis, regra de versão única, linha principal verde com flags para trabalho incompleto, pouquíssimos ramos longos mesmo em escala muito grande.
- Jez Humble, David Farley, *Continuous Delivery*, cap. 14 "Advanced Version Control" (não aberto: citado por conhecimento consolidado; só a página bibliográfica foi vista, em busca de livros) — embasa: integração frequente na linha principal, ramos de release apenas para liberar e ramos de funcionalidade curtos; a regra é confirmada pelas fontes abertas abaixo.

**Artigos/papers**

- Martin Fowler, "Patterns for Managing Source Code Branches" — https://martinfowler.com/articles/branching-patterns.html — embasa: mainline, ramo saudável, frequência de integração, ramos de release, de manutenção, de ambiente (antipadrão), trem de release, quando cada padrão se justifica.
- Martin Fowler, "Branch By Abstraction" — https://martinfowler.com/bliki/BranchByAbstraction.html — embasa: passos da técnica (abstração, migrar clientes, novo fornecedor, remover o antigo) e quando usar.
- Martin Fowler, "Feature Branch" — https://martinfowler.com/bliki/FeatureBranch.html — embasa: custos de integração tardia e desestímulo à refatoração.

**Blogs**

- Paul Hammant, "What is Trunk Based Development" — https://paulhammant.com/2013/04/05/what-is-trunk-based-development/ — embasa: definição de TBD, branch by abstraction para mudanças grandes, release branches só com portabilidade seletiva a partir da linha principal, diferenças em relação a outros modelos.

**Sites/guias de referência**

- trunkbaseddevelopment.com, página inicial — https://trunkbaseddevelopment.com/ — embasa: prática de TBD, escala, integração em 24h, build verde, liberar da linha principal.
- trunkbaseddevelopment.com, "Short-Lived Feature Branches" — https://trunkbaseddevelopment.com/short-lived-feature-branches/ — embasa: vida máxima ~2 dias, um dev por ramo, fatiar história em vários ramos, tamanho do time.
- trunkbaseddevelopment.com, "Branch for Release" — https://trunkbaseddevelopment.com/branch-for-release/ — embasa: criação tardia, direção única da portabilidade, rótulo antes de apagar, responsável pelas portabilidades, política restritiva de backports.
- DORA, "Trunk-based development" — https://dora.dev/capabilities/trunk-based-development/ — embasa: limites (3 ou menos ramos ativos, integração diária, sem congelamento), armadilhas de revisão pesada e assíncrona, métricas.
