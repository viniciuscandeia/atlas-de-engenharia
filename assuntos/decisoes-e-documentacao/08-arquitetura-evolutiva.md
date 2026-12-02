---
assunto: decisoes-e-documentacao
topico: arquitetura-evolutiva
resumo: "Arquitetura projetada para mudança guiada, incremental e em várias dimensões: princípios, envelhecimento do software, design antecipado versus emergente, o que favorece ou bloqueia a evolução e quando aceitar arquitetura descartável."
quando_ler: "ao definir o nível de design inicial de um sistema novo, ao avaliar se um sistema ainda consegue mudar, ou ao decidir entre evoluir, isolar ou substituir uma parte"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia, decisoes-e-documentacao/12-gestao-de-debito-tecnico, arquitetura-e-estilos, integracao-e-legado, planejamento-e-requisitos, design-de-codigo, entrega-continua, testes-e-qualidade]
---
# Arquitetura evolutiva

## Conceitos

**Definição.** Arquitetura evolutiva é a que suporta mudança guiada e incremental como princípio fundamental, em múltiplas dimensões. Cada termo tem consequência de projeto:

- **Incremental**: o sistema muda por passos pequenos e entregáveis, tanto na construção quanto na implantação. O objetivo é chegar rápido ao próximo incremento, não acertar o desenho final.
- **Guiada**: a mudança é dirigida por características arquiteturais escolhidas (desempenho, segurança, operabilidade, modificabilidade etc.) e protegida por verificações objetivas, de preferência automatizadas. Sem guia, evolução vira deriva. A definição e a automação dessas verificações estão em [Fitness functions arquiteturais](./09-fitness-functions.md).
- **Múltiplas dimensões**: a arquitetura muda em eixos técnico, de dados, de segurança, de operação e de domínio. Evoluir só o código e deixar o modelo de dados, a segurança ou a operação congelados bloqueia a evolução do conjunto.

**Acoplamento apropriado.** Unidades de mudança independentes exigem fronteiras onde o acoplamento é deliberado e mínimo. Acoplamento "apropriado" não é zero: é o que permite mudar uma unidade sem coordenar a mudança com outras. A unidade de implantação independente e a unidade de dados que ela possui definem o menor escopo de mudança segura.

**Opções e adiamento.** Arquitetura pode ser tratada como compra de opções: o direito, sem obrigação, de mudar uma decisão depois. A opção tem valor quando o custo futuro da mudança é previsível e próximo do custo atual. Opções valem mais sob incerteza alta e custam investimento em separação de responsabilidades. Decidir tarde só é vantagem se a decisão adiada puder ser tomada depois com informação melhor e custo conhecido.

**Por que sistemas envelhecem.** Dois mecanismos independentes, ambos presentes mesmo sem decisão errada:

1. **Falta de adaptação**: o ambiente, os usuários e os requisitos mudam; um sistema que não acompanha fica cada vez menos adequado.
2. **Dano causado pelas próprias mudanças**: quem altera sem entender o conceito de projeto original introduz exceções às regras do projeto. Depois de muitas mudanças, entender o sistema exige conhecer as regras e todas as exceções; ninguém mais o entende por inteiro.

As leis de evolução de software de Lehman (para sistemas incorporados a um ambiente real, tipo E) formalizam o mesmo quadro: mudança contínua obrigatória; complexidade crescente a menos que haja trabalho explícito para contê-la; crescimento funcional contínuo para manter a satisfação; qualidade aparentemente em declínio sem manutenção rigorosa; conservação da familiaridade (crescimento por versão tende a ser limitado pela capacidade humana de dominar o sistema); evolução como sistema de realimentação multinível. Consequência prática: evolução é o estado normal; estabilidade é transitória e custa trabalho.

**Design antecipado versus emergente.** Design totalmente antecipado falha porque não se prevêem todos os problemas, os requisitos mudam e o código se afasta do desenho. Design emergente sem disciplina degrada em "codifica e corrige" e torna cada mudança mais cara. A posição que se sustenta é intermediária: arquitetura inicial suficiente (as poucas decisões estruturais caras de reverter) mais um conjunto de práticas que mantém baixo o custo de mudar o resto: testes automatizados, integração contínua, refatoração, design simples (sem funcionalidade especulativa, sem duplicação, legível), reversibilidade das decisões e verificação cedo dos pontos de risco.

**Hipótese da resistência do design.** Investir em design mantém a produtividade ao longo do tempo; sem design, as primeiras entregas são mais rápidas e depois a deterioração desacelera cada mudança. Existe um ponto de cruzamento a partir do qual o projeto com bom design entrega mais acumulado. Evidência: é uma hipótese, não fato medido; a estimativa de que o ponto chega em semanas, não meses, é juízo de valor. Uso correto: abaixo do ponto vale sacrificar design por velocidade em pontos isolados; acima dele a economia é ilusória.

**Arquitetura sacrificial.** Escolha deliberada de construir sabendo que o sistema (ou parte) será substituído em alguns anos. É válida quando o domínio ainda é incerto, quando se espera crescimento que invalidará o desenho atual, ou para funcionalidades novas liberadas a subconjunto de usuários. Heurística de ordem de grandeza: projetar para cerca de 10x de crescimento e planejar a reescrita antes de 100x.

**Padrões de crescimento e seus riscos** (descritos para a "grande bola de lama"): código descartável que permanece em produção; crescimento aos poucos que erode a estrutura global se não houver refatoração contínua; manter o sistema sempre funcionando com mudanças pequenas e verificáveis; isolar atrás de interface uma área que não dá para limpar; reconstruir quando o código passou do ponto de reparo. Forças que empurram para a lama: pressão de prazo, domínio novo, mudança que corta a estrutura existente, rotatividade que apaga memória, e arquitetura invisível para quem decide.

**Quanto custa mudar.** Evolução viável depende de a curva de custo de mudança ser achatada: o custo de alterar não cresce de forma explosiva com o tempo. Tudo nas regras abaixo é uma forma de achatar essa curva ou de limitar o raio de uma mudança.

## Regras

1. **DEVE** escolher, antes de evoluir, as características arquiteturais a proteger (por exemplo: tempo de resposta, isolamento de falhas, capacidade de implantar uma parte sozinha) e expressá-las como verificações objetivas. Porque: mudança sem alvo verificável é deriva, e sem medida não se sabe se a arquitetura piorou.
2. **DEVE** mudar em incrementos pequenos, implantáveis e reversíveis, com o sistema funcionando a cada passo. Porque: mudança pequena limita o raio do erro, acelera o feedback e permite rejeitar a mudança que quebra algo.
3. **DEVE** ter testes automatizados e integração contínua antes de depender de design emergente. Porque: sem eles refatorar é arriscado, e design evolutivo sem refatoração segura degrada.
4. **DEVE** fazer o design inicial suficiente: identificar as decisões estruturais caras de reverter (fronteiras de dados, modelo de segurança, contratos externos, estilo de implantação) e decidi-las conscientemente, registrando-as ([ADRs](./03-registros-de-decisao-de-arquitetura.md)). Porque: o custo de reverter decisão estrutural cresce com o uso, e o restante pode emergir.
5. **DEVE** confinar atrás de interfaces estáveis as decisões com maior chance de mudar (tecnologia de armazenamento, fornecedor externo, mecanismo de autenticação, formato de integração). Porque: mudança que cabe em área pequena tem custo previsível, e isso é o que dá valor à opção.
6. **DEVE** definir fronteiras de mudança independentes: uma unidade que possa ser alterada e implantada sem coordenar com outras, com seus dados sob posse única. Porque: acoplamento a dados compartilhados e implantação conjunta fazem toda mudança virar mudança coordenada.
7. **DEVE** tratar evolução como trabalho planejado e contínuo, com capacidade reservada para contenção de complexidade, atualização e remoção do que sobrou. Porque: a complexidade cresce por natureza a menos que se gaste esforço para reduzi-la; ver [gestão de débito técnico](./12-gestao-de-debito-tecnico.md).
8. **DEVE** preservar e comunicar o conceito de projeto (regras, interfaces, razões) a quem altera o sistema; mudanças em área fora do domínio do autor passam por revisão de quem conhece as regras. Porque: dano por mudança sem entendimento é uma das duas causas de envelhecimento.
9. **DEVE** isolar código descartável e marcar sua data ou condição de substituição. Porque: descartável sem fronteira e sem prazo vira núcleo permanente.
10. **DEVERIA** adiar decisões enquanto houver incerteza redutível e o custo futuro de decidir for previsível e semelhante ao atual; decidir quando o custo de esperar (bloqueio de outras decisões, custo crescente) superar o ganho de informação. Porque: adiar sem custo conhecido apenas acumula risco.
11. **DEVERIA** manter simplicidade: sem funcionalidade especulativa, sem duplicação, nomes e estrutura legíveis; na dúvida, um pouco mais simples que o necessário. Porque: simplicidade reduz o custo de mudar o que não foi previsto.
12. **DEVERIA** evoluir módulos individuais em vez de substituir o sistema inteiro, exigindo fronteiras bem definidas para isso. Porque: reescrita total concentra risco, congela entrega e perde conhecimento embutido no sistema atual.
13. **DEVERIA** evoluir as várias dimensões em conjunto: dados, segurança, operação e código com a mesma cadência, cada uma com sua verificação. Porque: a dimensão congelada vira o gargalo de todas.
14. **DEVERIA** usar a primeira versão de um sistema ou funcionalidade incerta para descobrir a estrutura modular certa e reaproveitar esse conhecimento na substituição. Porque: o que se aprende sobre as fronteiras é o ativo mais valioso de uma arquitetura sacrificial.
15. **EVITAR** sacrificar qualidade interna, em especial a modularidade, mesmo em sistema que será substituído. Porque: o preço da má estrutura chega antes da data de substituição.
16. **EVITAR** design antecipado detalhado de partes cujos requisitos ainda não estão estáveis. Porque: o desenho se afasta do código e envelhece antes de ser usado.
17. **EVITAR** tratar diagramas e documentos de arquitetura como artefatos permanentes e sem dono. Porque: sem manutenção contradizem o sistema e geram mudança baseada em modelo falso; ver [documentação viva](./07-documentacao-viva-e-docs-como-codigo.md).
18. **EVITAR** que quem não escreveu o código decida substituí-lo sem entender o contexto. Porque: a rejeição reflexiva de código alheio produz reescritas que repetem os erros originais.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Domínio incerto, produto em descoberta | Arquitetura mínima suficiente, simples e modular; aceite sacrificar partes; revise as fronteiras a cada ciclo | Domínio estável e bem conhecido: invista mais no design antecipado das fronteiras |
| A decisão é cara ou lenta de reverter (modelo de dados compartilhado, contrato público, modelo de segurança) | Decida antes, com análise e [ADR](./03-registros-de-decisao-de-arquitetura.md) | Decisão barata de reverter: decida rápido e deixe emergir |
| Há incerteza redutível e o custo futuro da mudança é previsível | Adie, confinando a decisão atrás de interface estável | Custo de mudar cresce com o tempo ou bloqueia outras decisões: decida agora |
| Sistema ainda não cruzou o ponto em que design compensa e a parte é isolada | Aceite atalho de design localizado e registre-o | Já cruzou o ponto, ou a parte não tem fronteira: não aceite o atalho |
| Parte do sistema degradou, mas tem fronteira definida | Substitua ou reescreva só essa parte, mantendo o resto em operação | Sem fronteira: primeiro crie a fronteira (isole atrás de interface) e depois substitua |
| Sistema inteiro além de reparo e compreensão | Reconstrução planejada, reaproveitando domínio aprendido, em partes migráveis | Se ainda é compreensível: refatoração contínua e contenção da complexidade |
| Funcionalidade nova com demanda incerta | Versão descartável para subconjunto de usuários, com critério de promoção ou descarte | Demanda comprovada: construa com a qualidade de longo prazo |
| Crescimento esperado de uma ordem de grandeza | Projete para cerca de 10x e registre o gatilho de reavaliação | Crescimento muito além: planeje substituição antes de cerca de 100x |
| Evolução depende de várias equipes ao mesmo tempo | Redesenhe fronteiras e propriedade de dados para reduzir coordenação | Mantenha a mudança coordenada só se for rara e o custo estiver aceito |

> Nota (posição minoritária): a hipótese da resistência do design não tem medição empírica sólida; é premissa de trabalho. Quem aceita atalhos de design em escala deve tratar a posição "bom design paga em semanas" como aposta, não como fato, e medir o próprio tempo de entrega.

> Nota (posição minoritária): a tradição de design totalmente antecipado ainda é defendida em contextos de alto risco e mudança lenta (sistemas críticos para a vida, hardware embarcado, contratos regulados). Aí a regra 16 deve ser relaxada, com a ressalva de que o custo de mudança tardia é maior e a verificação precisa ser mais forte.

> Nota (posição minoritária): parte da literatura trata decisões de monólito versus serviços distribuídos como a principal alavanca de evolução. A posição dominante aqui é que um monólito modular costuma ser boa arquitetura sacrificial e que distribuição pode ser introduzida depois, aos poucos, porque acrescenta complexidade; a seleção de estilos está em [arquitetura e estilos](../arquitetura-e-estilos/).

## Checklist

**Ao planejar**

- [ ] Lista de características arquiteturais a proteger, cada uma com verificação objetiva (ver [fitness functions](./09-fitness-functions.md)).
- [ ] Decisões caras de reverter identificadas, tomadas conscientemente e registradas em ADR.
- [ ] Decisões com alta chance de mudar confinadas atrás de interface estável.
- [ ] Fronteiras de mudança independentes definidas, com posse única dos dados de cada uma.
- [ ] Testes automatizados e integração contínua presentes antes de depender de design emergente.
- [ ] Ciclo de entrega curto o bastante para incrementos pequenos e reversíveis.
- [ ] Partes descartáveis marcadas, com data ou condição de substituição e dono.
- [ ] Gatilhos de reavaliação definidos (crescimento, mudança de domínio, mudança de tecnologia).
- [ ] Capacidade reservada para contenção de complexidade e remoção de código obsoleto.
- [ ] As dimensões de dados, segurança e operação incluídas no plano, não só o código.

**Ao revisar**

- [ ] A mudança é pequena, implantável sozinha e reversível?
- [ ] O raio da mudança coube na fronteira prevista? Se não, por quê (acoplamento oculto, dados compartilhados)?
- [ ] A mudança respeita o conceito de projeto ou cria exceção às regras? Exceção está justificada e registrada?
- [ ] As verificações das características protegidas continuam passando, e continuam medindo o que importa?
- [ ] Alguma decisão adiada passou do ponto em que deveria ter sido tomada?
- [ ] Código descartável passou da data? Foi promovido sem fronteira ou testes?
- [ ] O tempo médio de uma mudança típica está subindo? É sinal de envelhecimento (ver [erosão](./10-conformidade-e-erosao-arquitetural.md)).
- [ ] O sistema ainda é compreendido por quem o mantém, sem depender de uma só pessoa?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Toda mudança pequena exige alterar e implantar várias unidades ao mesmo tempo | Redesenhar fronteiras para uma unidade por mudança; eliminar dependência de implantação conjunta |
| Várias unidades leem e escrevem as mesmas tabelas ou o mesmo esquema | Dar posse única dos dados a uma unidade e expor acesso por contrato |
| Integrações ponto a ponto rígidas, com formato e cadência fixos | Interpor contrato versionado ou camada de adaptação; tornar o consumidor tolerante a campos novos |
| Medo de mexer: ninguém sabe o que quebra | Criar testes de caracterização, isolar a área e refatorar sob proteção |
| Ciclo de entrega de semanas ou meses; mudanças acumuladas em lotes grandes | Encurtar o ciclo, automatizar implantação, reduzir tamanho do lote |
| Sistema sem testes automatizados evoluindo por "design emergente" | Instalar testes e integração contínua antes; sem isso é codifica-e-corrige |
| Design antecipado detalhado que ninguém atualiza | Reduzir ao suficiente: decisões caras de reverter e contratos; o resto vira código e testes |
| Código "temporário" em produção há anos, usado por outros | Isolar em módulo próprio, definir prazo e dono, substituir ou promover com qualidade |
| Atalhos de design em série "para entregar" depois do ponto em que o design compensa | Recusar o atalho; pagar o custo de design agora e medir o ganho em entrega |
| Reescrita total proposta por equipe que não conhece o domínio | Preferir substituição por módulo com fronteira; exigir levantamento do conhecimento embutido |
| Reescrita em paralelo que nunca alcança o sistema atual | Migrar por partes, em produção, com corte progressivo |
| Complexidade crescente sem trabalho de contenção | Reservar capacidade fixa de refatoração e remoção; acompanhar métrica de complexidade |
| Decisão adiada indefinidamente, ou adiada sem custo futuro conhecido | Definir prazo e critério de decisão; registrar o custo de esperar |
| Alteração por quem não conhece o conceito de projeto, gerando exceções | Documentar regras de projeto, exigir revisão de quem as conhece, treinar antes de alterar |
| Só o código evolui; dados, segurança e operação ficam congelados | Planejar e verificar evolução das demais dimensões na mesma cadência |
| Arquitetura sacrificial sem data nem gatilho de troca | Registrar prazo, gatilho e dono; reservar orçamento para a substituição |
| Decisão estrutural cara tomada "de passagem" e nunca registrada | Registrar em ADR com alternativas e consequências |

## Exemplo agnóstico

Cenário: produto novo, domínio incerto, crescimento esperado alto. Plano de evolução em pseudocódigo declarativo.

```
sistema: plataforma-de-pedidos
caracteristicas_protegidas:
  - id: implantacao-independente
    verificacao: "para cada unidade U, existe pipeline que implanta U sem implantar outra"
  - id: posse-de-dados
    verificacao: "nenhuma unidade acessa o armazenamento de outra; só por contrato"
  - id: tempo-de-resposta
    verificacao: "p95 do fluxo de pedido <= 400 ms em teste de carga semanal"

decisoes_iniciais:                       # caras de reverter: decididas agora, com ADR
  - fronteira de dados por contexto de negócio (pedidos, catalogo, pagamentos)
  - contratos externos versionados
  - modelo de autenticação centralizado, atrás de interface "Identidade"
decisoes_adiadas:                        # baratas de reverter: confinadas atrás de interface
  - tecnologia_de_armazenamento_de_catalogo: interface "RepositorioCatalogo"
    prazo_para_decidir: "quando o volume passar de 5M itens ou o p95 de busca exceder 200 ms"
    custo_de_trocar_hoje: ~3 pessoas-semana   # previsível => a opção tem valor

partes_descartaveis:
  - nome: recomendacoes-v1
    prazo: 2027-06
    gatilho_de_substituicao: "uso > 20% dos pedidos"
    dono: equipe-de-catalogo
    fronteira: "só se comunica por evento 'PedidoFinalizado' e consulta 'Recomendar(cliente)'"

regras_de_mudanca:
  tamanho_maximo_do_incremento: "1 unidade, implantável sozinha, reversível"
  se_mudanca_toca_mais_de_uma_unidade: "tratar como sinal de acoplamento; abrir item de redesenho de fronteira"
  capacidade_reservada: "15% do ciclo para contenção de complexidade e remoção de obsoletos"

gatilhos_de_reavaliacao:
  - "crescimento de 10x sobre a linha de base de projeto"   # planejar substituição antes de ~100x
  - "tempo mediano de uma mudança típica subir 50% em dois trimestres"
  - "mudança de domínio (novo mercado, nova regulação)"
```

Leitura do plano: o que custa caro reverter está decidido e registrado; o que é barato fica atrás de interface com prazo e custo conhecido; o que é descartável tem fronteira, dono e gatilho; as características importantes têm verificação objetiva.

## Referências

**Livros**

- Neal Ford, Rebecca Parsons, Patrick Kua, *Building Evolutionary Architectures*, definição e conceitos centrais (página oficial da editora de origem dos autores) — https://www.thoughtworks.com/en-sg/insights/books/building-evolutionary-architectures — embasa: definição de arquitetura evolutiva como suporte a mudança guiada e incremental em múltiplas dimensões; proteção das características importantes durante a mudança.
- Ford, Parsons, Kua, *Building Evolutionary Architectures*, cap. 1 e 3 (não aberto: citado por conhecimento consolidado; texto bloqueado ao acesso automático) — embasa: acoplamento apropriado e unidades de mudança independentes; confirmado quanto à definição e aos três ingredientes pelo site do livro e pela página da editora acima.
- Gregor Hohpe, *The Software Architect Elevator*, cap. 9 "Architecture Is Selling Options" (versão em artigo do autor, ver Blogs) — embasa: arquitetura como opções e adiamento de decisões.

**Artigos/papers**

- M. M. Lehman, leis da evolução de software (resumo enciclopédico das oito leis) — https://en.wikipedia.org/wiki/Lehman%27s_laws_of_software_evolution — embasa: leis de mudança contínua, complexidade crescente, crescimento contínuo, qualidade em declínio, conservação da familiaridade e sistema de realimentação.
- David Parnas, "Software Aging" (ICSE, 1994), resumo comentado — https://blog.acolyer.org/2014/10/14/software-aging/ — embasa: duas causas do envelhecimento (falta de adaptação e dano por mudança sem entendimento) e remédio de projetar para mudança confinando decisões mutáveis. O PDF original foi aberto, mas não teve texto extraível; a leitura se apoia no resumo.
- Brian Foote e Joseph Yoder, "Big Ball of Mud" — http://www.laputan.org/mud/ — embasa: forças que levam à lama, padrões de código descartável, crescimento aos poucos, manter funcionando, isolar atrás de interface e reconstrução.
- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: design planejado versus evolutivo, práticas habilitadoras (testes, integração contínua, refatoração), design simples, reversibilidade e papel da arquitetura inicial.

**Blogs**

- Martin Fowler, "Sacrificial Architecture" — https://martinfowler.com/bliki/SacrificialArchitecture.html — embasa: quando aceitar arquitetura descartável, regra de 10x/100x, não sacrificar modularidade, substituir módulos, monólito como boa arquitetura sacrificial.
- Martin Fowler, "Design Stamina Hypothesis" — https://martinfowler.com/bliki/DesignStaminaHypothesis.html — embasa: ponto de cruzamento do design, caráter de hipótese e limite do atalho de design.
- Gregor Hohpe, "Architecture: Selling Options" — https://architectelevator.com/architecture/architecture-options/ — embasa: opções, custo futuro previsível, valor maior sob incerteza.

**Sites/guias de referência**

- evolutionaryarchitecture.com — https://evolutionaryarchitecture.com — embasa: os três ingredientes (incremental, funções de fitness, múltiplas dimensões).
- continuousarchitecture.com — https://continuousarchitecture.com — embasa: contexto de arquitetura contínua em ambientes ágeis e de entrega contínua (página de apresentação; sem detalhe de princípios).
