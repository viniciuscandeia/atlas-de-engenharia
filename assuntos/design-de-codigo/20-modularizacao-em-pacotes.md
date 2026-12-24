---
assunto: design-de-codigo
topico: modularizacao-em-pacotes
resumo: Critérios para agrupar código em pacotes (coesão), regras para as dependências entre eles (acoplamento), organização por camada, funcionalidade ou componente, superfície pública mínima, ciclos, código compartilhado, granularidade de build e verificação automática.
quando_ler: ao definir a estrutura de pacotes de uma base de código nova, ao decidir onde um código novo mora, ao enfrentar ciclos de dependência, build lento, pacote utilitário inchado ou erosão da estrutura de módulos.
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/06-principios-solid, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Modularização em pacotes

## Conceitos

**Pacote** (ou módulo, componente de código) é a unidade de agrupamento maior que a classe: um conjunto de tipos e funções com um nome, uma superfície pública e uma lista de dependências para outros pacotes. A classe é granular demais para organizar uma base grande; o pacote é o nível em que se raciocina sobre mudança, reúso, teste e build. Neste tópico "pacote" cobre qualquer dessas unidades dentro de um mesmo repositório ou sistema: pacote de namespace, módulo de linguagem, módulo de build. Vale tanto para a unidade só lógica quanto para a que vira artefato separado.

O que um pacote **não** é: um diretório com nome bonito. Se todos os tipos são visíveis para todos, o pacote é só uma pasta e a "arquitetura" existe apenas no diagrama.

**Duas perguntas independentes** governam a modularização:

1. *O que fica dentro de cada pacote?* Resposta: os três princípios de coesão de pacote.
2. *Como os pacotes dependem uns dos outros?* Resposta: os três princípios de acoplamento entre pacotes.

### Princípios de coesão (o que agrupar)

- **Equivalência de reúso e liberação (REP):** a unidade de reúso é a unidade de liberação. O que é reutilizado precisa ter identidade, versão e histórico de mudanças; quem consome só consegue reutilizar de fato o que é entregue como produto com contrato estável. Dentro de uma base única, isso se traduz em: um pacote deve ter propósito coerente e uma "história de mudanças" que um consumidor consiga acompanhar.
- **Fechamento comum (CCP):** reúna no mesmo pacote o que muda pelas mesmas razões e ao mesmo tempo. É o princípio de responsabilidade única aplicado ao pacote. Se uma mudança de requisito tende a tocar um único pacote, o custo de mudar, revalidar e liberar fica localizado. O fechamento é estratégico: nenhum pacote é fechado contra todas as mudanças; escolhe-se contra quais.
- **Reúso comum (CRP):** não force consumidores a depender do que não usam. Tipos reutilizados juntos ficam juntos; tipos que quase nunca são usados juntos ficam separados. Depender de um pacote é depender de todo ele: qualquer mudança nele obriga o consumidor a revalidar, mesmo que a mudança seja em tipo que ele não toca.

**Tensão entre os três.** Dois juntam e um separa. REP junta o que é lançado e reutilizado junto; CCP junta o que muda junto; os dois levam a pacotes maiores. CRP separa o que nem todo consumidor usa e leva a pacotes menores. Não há solução fixa. No início de um sistema pesa o CCP (manutenção e localidade de mudança); com o crescimento e o surgimento de consumidores distintos, passam a pesar REP e CRP (reúso). Pacotes que privilegiam só o CCP viram blocos que misturam consumidores; os que privilegiam só o CRP fragmentam a mudança por muitos pacotes.

### Princípios de acoplamento (como os pacotes se ligam)

- **Dependências acíclicas (ADP):** o grafo de dependências entre pacotes deve ser um grafo direcionado sem ciclos. Um ciclo funde, na prática, todos os pacotes envolvidos em um só: não se constrói, testa ou libera um deles sem os demais, e o isolamento para teste unitário desaparece.
- **Dependências estáveis (SDP):** dependa na direção da estabilidade. Um pacote só deve depender de pacotes mais estáveis que ele. "Estável" aqui significa *difícil de mudar* (muitos dependentes, poucas dependências), não "que raramente muda por acaso".
- **Abstrações estáveis (SAP):** um pacote deve ser tão abstrato quanto é estável. Pacotes muito estáveis devem ser majoritariamente abstratos (contratos, interfaces, tipos de dados puros) para que possam ser estendidos sem modificação; pacotes instáveis devem ser concretos (implementação), pois mudam fácil.

SDP + SAP juntos equivalem ao princípio de inversão de dependência aplicado a pacotes: as dependências apontam na direção da abstração. Ver [./06-principios-solid/INDICE.md](./06-principios-solid/INDICE.md) e [./09-injecao-de-dependencia.md](./09-injecao-de-dependencia.md).

### Métricas de pacote

Para um pacote P:

- **Ca** (acoplamento aferente): número de tipos fora de P que dependem de tipos dentro de P.
- **Ce** (acoplamento eferente): número de tipos dentro de P que dependem de tipos fora de P.
- **Instabilidade** `I = Ce / (Ca + Ce)`, de 0 (máxima estabilidade: muito dependido, nada depende dele para fora) a 1 (máxima instabilidade). Pacote sem dependências nem dependentes: defina `I` por convenção (ex.: 1) e trate como candidato a remoção ou fusão.
- **Abstração** `A = tipos abstratos / total de tipos` no pacote, de 0 a 1. Métrica grosseira; em linguagens sem tipos abstratos explícitos ou com contratos estruturais, adapte (conte interfaces, tipos somente de contrato).
- **Sequência principal:** a reta `A + I = 1`. Pacotes sobre ela têm abstração proporcional à estabilidade.
- **Distância** `D' = |A + I − 1|` (normalizada de 0 a 1). Quanto maior, mais longe do equilíbrio.

Zonas de exclusão: `(A=0, I=0)` é a **zona de dor** (concreto e muito dependido: rígido, mudança cara); `(A=1, I=1)` é a **zona de inutilidade** (abstrato que ninguém usa). Exceção da zona de dor: pacote concreto muito dependido **e não volátil** (ex.: utilitário de texto, tipos primitivos do domínio) é inofensivo. A métrica serve para apontar candidatos a revisão, não é meta numérica (ver [./25-metricas-e-analise-estatica-de-codigo.md](./25-metricas-e-analise-estatica-de-codigo.md)).

### Critério de decomposição: o que um módulo esconde

A base conceitual de tudo isto é a ocultação de informação: dividir um sistema não por etapas do fluxo de processamento, e sim por **decisões de projeto difíceis ou prováveis de mudar**, cada módulo escondendo uma decisão das demais. Decomposição por fluxo (um módulo por passo do processamento) tende a espalhar uma decisão de representação de dados por todos os módulos. Ver [./01-fundamentos-de-design-de-codigo.md](./01-fundamentos-de-design-de-codigo.md) e [./02-coesao-e-acoplamento.md](./02-coesao-e-acoplamento.md).

### Organização: camada × funcionalidade × componente

- **Por camada (tipo técnico):** pacotes `apresentação`, `domínio`, `dados`. Reduz o escopo de atenção ao trabalhar numa camada. Estrutura de topo não diz nada sobre o negócio; uma mudança de funcionalidade atravessa todos os pacotes (viola CCP); costuma levar à visibilidade pública generalizada.
- **Por funcionalidade (fatia vertical):** um pacote por conceito de negócio ou caso de uso, contendo todas as camadas dele. Estrutura de topo revela o propósito do sistema; mudanças ficam localizadas. Risco: tudo dentro do pacote visível entre si; fatias passam a depender umas das outras pelos detalhes internos.
- **Por componente:** variante que trata cada capacidade de negócio como um componente de granularidade grossa: uma **interface pública única** à frente, e atrás dela lógica de negócio e acesso a dados encapsulados e invisíveis para fora. A interface de entrada (web, linha de comando, mensageria) é só mais um consumidor. As camadas podem existir *dentro* do componente.

Em todas, o que decide a qualidade é o encapsulamento real (visibilidade), não o estilo de pastas.

## Regras

1. **DEVE** definir o critério de decomposição do pacote como "que decisão ou que razão de mudança ele esconde", nunca como "que passo do fluxo ele executa". Porque: decomposição por fluxo espalha decisões de projeto por todos os módulos.
2. **DEVE** manter o grafo de dependências entre pacotes sem ciclos. Porque: um ciclo une os pacotes em uma unidade indivisível de build, teste e liberação e destrói o isolamento para teste.
3. **DEVE** agrupar no mesmo pacote os tipos que mudam juntos pelos mesmos motivos (fechamento comum). Porque: localiza o custo de mudança e de revalidação.
4. **DEVE** separar em pacotes distintos tipos que mudam por razões diferentes ou que consumidores distintos usam em conjuntos diferentes. Porque: evita que mudança irrelevante obrigue consumidor a revalidar.
5. **DEVE** fazer as dependências apontarem na direção da estabilidade: o pacote instável depende do estável, nunca o contrário. Porque: pacote volátil dependido por pacote estável torna o estável volátil.
6. **DEVERIA** concentrar contratos (interfaces, tipos de dados puros, eventos) em pacotes estáveis e abstratos, e implementações em pacotes concretos e instáveis que dependem dos contratos. Porque: é o único modo de um pacote ser estável e ainda extensível.
7. **DEVE** expor, por pacote, a menor superfície pública possível: uma API pequena e nomeada; todo o resto com visibilidade restrita ao pacote. Porque: cada tipo público é uma dependência possível; menos tipos públicos, menos acoplamento acidental.
8. **DEVE** fazer o compilador (ou o carregador de módulos, ou a regra de visibilidade da linguagem) impor as fronteiras sempre que a linguagem permitir. Porque: disciplina e revisão de código cedem sob prazo; a regra imposta mecanicamente não cede.
9. **DEVE** quebrar um ciclo de dependência com uma de duas técnicas: inverter a dependência (o pacote que precisa define o contrato; o outro o implementa) ou extrair o código comum para um novo pacote do qual ambos dependem. Porque: são as duas saídas gerais; remendos (cópia de código, referência por texto) só escondem o ciclo.
10. **DEVE** verificar automaticamente as regras de dependência no pipeline de integração, falhando o build em violação nova. Porque: sem verificação, a estrutura se degrada de forma monotônica.
11. **DEVERIA** nomear os pacotes de topo pelo vocabulário do negócio (capacidades, casos de uso) quando o sistema crescer além de um punhado de classes. Porque: a estrutura passa a comunicar o propósito e a localizar mudança de requisito.
12. **DEVERIA** deixar o pacote de topo organizado por funcionalidade/componente e aplicar camadas **dentro** dele quando fizer sentido. Porque: camada no topo espalha cada mudança de funcionalidade por todos os pacotes.
13. **DEVERIA** tratar a estrutura de pacotes como evolutiva: começar com poucos pacotes, dividir e criar pacotes quando ciclos, mudança dispersa ou consumidores distintos aparecerem. Porque: não se conhece cedo o bastante o que muda junto; a estrutura "pula" com o crescimento.
14. **DEVERIA** manter pacotes pequenos o bastante para que um engenheiro entenda sua API e dependências de uma vez, e grandes o bastante para que a maioria das mudanças toque um só pacote. Porque: o equilíbrio entre CCP e CRP é a medida de utilidade.
15. **DEVERIA** medir a distância da sequência principal e a instabilidade como sinal para revisão, não como meta. Porque: a métrica é uma régua arbitrária; o autor da métrica mesmo adverte contra transformá-la em dogma.
16. **EVITAR** o pacote "utilitários", "comum", "helpers" ou "base" com conteúdo heterogêneo. Porque: reúne tipos sem razão de mudança comum, é dependido por todos (estável por dependentes) e muda por motivos de todos (volátil por conteúdo): zona de dor.
17. **EVITAR** compartilhar tipos de domínio ou de persistência entre pacotes de negócio distintos por conveniência. Porque: o tipo compartilhado vira acoplamento de todos; prefira cada pacote com seu modelo e contratos explícitos entre eles.
18. **EVITAR** tornar tudo público "para facilitar". Porque: a visibilidade padrão larga transforma pacotes em pastas e permite que chamadores contornem a API do pacote (ex.: ir direto ao acesso a dados e pular a regra de autorização).
19. **EVITAR** projetar a árvore de pacotes inteira antes de existir código. Porque: sem conhecer o que muda junto nem o que se reutiliza, o resultado costuma ter ciclos e fronteiras erradas.
20. **EVITAR** módulos de build por classe ou por camada fina "por pureza". Porque: o custo fixo de cada módulo (configuração, resolução, passos de build) cresce sem benefício de isolamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas classes sempre mudam juntas | Mesmo pacote (CCP) | Pacotes separados |
| Parte do pacote é usada por consumidores que ignoram o resto | Dividir o pacote em dois (CRP) | Manter junto |
| Sistema pequeno, equipe pequena, domínio ainda incerto | Poucos pacotes; camada simples no topo é aceitável; refinar depois | Passe para funcionalidade/componente quando uma camada crescer |
| Uma camada ficou grande e cada funcionalidade atravessa todas | Reorganizar o topo por funcionalidade ou componente; camadas dentro | Manter camadas no topo |
| Funcionalidade tem fronteira clara e outras partes a consomem | Pacote por componente: interface única, implementação oculta | Por funcionalidade com visibilidade restrita ao pacote |
| Ciclo A → B → A | Inverter a dependência (contrato no pacote que precisa) | Se há código comum, extrair para um terceiro pacote do qual ambos dependem |
| Ciclo causado por um tipo de dados usado por ambos | Mover o tipo para pacote de contrato abaixo dos dois | Duplicar apenas se o tipo for trivial e sem regra |
| Ciclo é entre muitos pacotes (componente fortemente conexo grande) | Escolher a aresta "contra a corrente" de menor custo, inverter essa; repetir | Se a estrutura é inviável, reagrupar em um pacote maior e refatorar por dentro |
| Pacote estável (muito dependido) é concreto e volátil | Extrair contrato abstrato; deixar a parte volátil como implementação instável | Se é concreto e realmente não muda (utilitário puro), aceitar |
| Pacote instável é dependido por pacote estável | Inverter a dependência: estável define contrato, instável implementa | Mover o código volátil para o lado instável |
| Código usado por 2 pacotes de negócio | Duplicar se for pequeno e a semelhança é acidental; contrato explícito se for regra de negócio | Pacote compartilhado **coeso** e pequeno, com dono e razão de mudança única |
| Pacote utilitário cresce | Dividir por razão de mudança; mover cada parte para quem a usa ou para pacotes pequenos e nomeados | Se genuinamente genérico e estável (tipos básicos), manter e congelar |
| Mudança em um pacote força rebuild do mundo | Reduzir arestas de entrada: depender de contrato, não de implementação | Dividir o pacote por consumidor |
| Build lento e módulos de build grandes | Dividir por fronteira de pacote existente (ganho de incremental e paralelismo) | Se o build é lento por outro motivo, não crie módulos |
| Linguagem permite visibilidade por pacote ou por módulo | Impor a API pública pelo compilador | Impor por teste de arquitetura no pipeline |
| Regras de dependência importantes | Verificar no pipeline com regras declaradas | Se não há ferramenta, teste que carrega o grafo e afirma as regras |

> Nota (posição minoritária): a fonte original dos princípios afirma que a estrutura de pacotes **não deve ser projetada de cima para baixo**; ela emerge e "pula" com o crescimento, e é um mapa de build, não uma decomposição funcional. Outras fontes (Simon Brown, Martin Fowler) defendem que a estrutura de topo reflita o domínio desde cedo. A reconciliação prática adotada aqui: começar o topo pelo vocabulário do negócio com poucos pacotes, e refinar a composição interna por CCP/CRP e ciclos conforme o código cresce.

> Nota (posição minoritária): a disciplina de projeto físico de grandes sistemas (levelização, "o que depende do quê") impõe acíclico também no nível do arquivo-componente, com níveis numerados que permitem testar cada componente isoladamente. É mais estrita que a regra de pacotes acíclicos e se justifica em bases muito grandes ou com custo de compilação alto.

> Nota (posição minoritária): pacote por funcionalidade puro é defendido como suficiente por muitos; a variante por componente argumenta que ele ainda deixa tudo visível dentro do pacote e acopla à apresentação. A escolha depende de quanto a linguagem permite esconder e de quanto a equipe aceita disciplina como substituto.

## Checklist

**Ao planejar**

- [ ] Listei as decisões prováveis de mudar e atribuí cada uma a um pacote que a esconde.
- [ ] O topo da estrutura comunica o propósito do sistema (capacidades ou casos de uso), não só o framework ou as camadas.
- [ ] Defini para cada pacote: propósito em uma frase, API pública, dependências permitidas.
- [ ] Desenhei o grafo de dependências esperado e ele é acíclico.
- [ ] As setas apontam do instável para o estável e do concreto para o abstrato.
- [ ] Contratos compartilhados estão em pacotes de contrato pequenos, estáveis e sem implementação.
- [ ] Decidi o mecanismo de imposição: visibilidade da linguagem, módulos de build, teste de arquitetura.
- [ ] Escolhi a granularidade dos módulos de build com base em ganho medido (incremental, paralelismo, isolamento), não em estética.
- [ ] Não criei pacote "utilitários" sem dono; todo código compartilhado tem pacote nomeado e coeso.

**Ao revisar**

- [ ] Nenhum ciclo entre pacotes foi introduzido (a ferramenta de análise passou).
- [ ] Nenhum tipo novo é público sem consumidor externo real.
- [ ] A mudança tocou um só pacote, ou os pacotes tocados são os que deveriam mudar juntos; se não, reavalie o CCP.
- [ ] Nenhuma dependência nova do estável para o instável.
- [ ] Nenhum acesso a tipo interno de outro pacote (contorno da API pública).
- [ ] O pacote compartilhado não ganhou conteúdo heterogêneo nem dependência de pacote de negócio.
- [ ] Dependência nova apontando para implementação, quando existia contrato: trocar pelo contrato.
- [ ] A regra de dependência que esta mudança precisaria está declarada e verificada no pipeline.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Para testar um pacote é preciso montar quase todo o sistema | Procurar ciclos e dependências de implementação; inverter com contratos |
| Dois pacotes se importam mutuamente (direta ou transitivamente) | Inverter a dependência ou extrair o comum para um terceiro pacote |
| Cada funcionalidade nova toca todos os pacotes de camada | Reorganizar o topo por funcionalidade ou componente |
| Pacote `util`/`common`/`shared` com centenas de tipos e dependido por todos | Dividir por razão de mudança; realocar para os consumidores; congelar o resto |
| Tudo público; chamadores usam diretamente acesso a dados ou tipos internos de outros pacotes | Restringir visibilidade; expor só a API do pacote; o compilador impõe |
| Mudança trivial num pacote força revalidação de muitos consumidores | Reduzir a superfície; consumidores dependem de contratos; dividir por CRP |
| Pacote com todas as dependências para fora e nenhuma para dentro, mas que muita gente tenta reaproveitar | Provavelmente é pacote de aplicação (instável); extrair a parte reutilizável para pacote próprio |
| Pacote concreto, estável e volátil ao mesmo tempo (muito dependido e mudando toda semana) | Extrair contrato estável; isolar o volátil atrás dele |
| Pacote só de interfaces que ninguém consome | Remover ou fundir; abstração sem consumidor é peso |
| Estrutura de pacotes copia o diagrama de fluxo ("lê", "valida", "grava") | Reagrupar por decisão escondida e razão de mudança |
| Modelo único de dados (entidades persistentes) usado por todos os pacotes de negócio | Cada pacote com seu modelo; contratos explícitos nas fronteiras |
| Muitos módulos de build minúsculos; configuração maior que o código | Fundir por fronteira de coesão; manter módulo só se ganha isolamento ou paralelismo |
| Um módulo de build gigante: toda mudança recompila tudo | Dividir ao longo de fronteiras de pacote já acíclicas |
| Regras de dependência existem só em documento e wiki | Transformar em regra executável no pipeline |
| Violação "temporária" tolerada que cresce | Registrar violações existentes como linha de base congelada; falhar em qualquer violação nova; reduzir a linha de base por sprint |
| Árvore de pacotes definida inteira antes do primeiro código | Começar com poucos pacotes e refatorar guiado por ciclos e mudança |

## Exemplo agnóstico

### 1. Critério de agrupamento: CCP e CRP

```
Pacote "pedidos"      : Pedido, ItemDePedido, RegrasDePreco, ServicoDePedidos   (mudam juntos: regra de pedido)
Pacote "pagamentos"   : Cobranca, Estorno, ServicoDePagamentos                  (mudam por regra financeira)
Pacote "pagamentos-contrato": InterfaceDeCobranca, ResultadoDeCobranca          (estável, abstrato)
```
`pedidos` depende de `pagamentos-contrato`; `pagamentos` implementa esse contrato. `pedidos` não enxerga a implementação.

### 2. Quebrando um ciclo por inversão

```
Antes:   catalogo  --usa-->  precos  --usa-->  catalogo      (ciclo)
         precos precisa do tipo Produto, que mora em catalogo.
         catalogo chama CalculadoraDePreco, que mora em precos.

Depois:  catalogo define  interface CalculadoraDePreco
         precos   implementa CalculadoraDePreco
         precos  --depende-->  catalogo     (única seta)
         catalogo recebe a implementação por injeção na composição
```
Alternativa quando ambos precisam do mesmo tipo: mover `Produto` para um novo pacote `produto-base`; `catalogo` e `precos` dependem dele; nenhum depende do outro.

### 3. Detectar ciclos (componentes fortemente conexos)

```
funcao encontrar_ciclos(grafo):         # grafo: pacote -> conjunto de pacotes
    sccs = componentes_fortemente_conexos(grafo)   # algoritmo de Tarjan
    retornar [c para c em sccs se tamanho(c) > 1]  # cada um é um ciclo a quebrar

# Condição de falha no pipeline:
se encontrar_ciclos(grafo_atual) - encontrar_ciclos(linha_de_base) nao vazio:
    falhar("ciclo novo entre pacotes: " + listar)
```
O grafo se extrai das importações/referências dos arquivos; ferramentas de análise de dependências fazem isso e também desenham o grafo.

### 4. Regras de dependência como dados verificáveis

```
camadas/regras (declarativo):
  pacote "dominio.*"        nao pode depender de "infra.*", "web.*"
  pacote "web.*"            so acessa "aplicacao.*" (nunca "infra.*" diretamente)
  pacote "*.interno.*"      so visivel dentro do proprio componente
  pacote "contrato.*"       nao depende de nenhum outro pacote do sistema
  pacote "pedidos"          pode depender de {"pagamentos-contrato", "catalogo-contrato"}

teste_de_arquitetura():
  para cada regra: afirmar(nenhum arquivo viola a regra)
  afirmar(sem ciclos entre pacotes)
  afirmar(I_pacote_estavel <= I_pacote_dependente  para toda aresta)  # SDP
```

### 5. Cálculo das métricas

```
Pacote P: 3 tipos externos dependem de P  -> Ca = 3
          1 tipo de P depende de externo  -> Ce = 1
I = Ce / (Ca + Ce) = 1/4 = 0.25
P tem 5 tipos, 3 abstratos  -> A = 0.6
D' = |A + I - 1| = |0.6 + 0.25 - 1| = 0.15      (próximo da sequência principal: aceitável)
```

### 6. Superfície pública mínima

```
pacote "clientes":
    publico: ComponenteDeClientes (interface: buscar, cadastrar, bloquear)
             ClienteDto (dados de leitura)
    privado ao pacote: RepositorioDeClientes, RegrasDeBloqueio, ClienteEntidade, MapeadorSql

Chamadores externos só enxergam ComponenteDeClientes e ClienteDto.
Contornar para o repositorio nao compila.
```

## Referências

**Livros**

- Robert C. Martin, *Clean Architecture: A Craftsman's Guide to Software Structure and Design*, caps. 13 (Component Cohesion) e 14 (Component Coupling) — https://www.oreilly.com/library/view/clean-architecture-a/9780134494272/ch13.xhtml — (não aberto: citado por conhecimento consolidado; o acesso retornou 403) — embasa: REP, CCP, CRP, ADP, SDP, SAP, métricas; confirmado por Martin, "Granularity" e "Stability" (abertos abaixo).
- John Lakos, *Large-Scale C++ Software Design* (caps. 3 a 7: componentes, hierarquia física, levelização, pacotes) — https://www.informit.com/title/0201633620 — aberto: página da editora com descrição e sumário; o texto dos capítulos não foi aberto — embasa: dependências físicas acíclicas, níveis, técnicas de levelização (escalonamento, rebaixamento, ponteiros opacos, callbacks, classes gerenciadoras), custo de compilação e teste em isolamento.
- Kirk Knoernschild, *Java Application Architecture: Modularity Patterns with Examples Using OSGi*, partes I e II — (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram 403) — embasa: padrões de relacionamentos acíclicos, reúso de módulo, coesão e módulos de build por fronteira de pacote; a regra concorda com Martin (aberto) e Lakos (sumário aberto).
- Simon Brown, "The Missing Chapter", em Robert C. Martin, *Clean Architecture*, cap. 34 — (não aberto como texto de editora; os pontos sobre pacote por camada, funcionalidade, hexagonal e componente foram confirmados no post do próprio autor listado em Blogs) — embasa: visibilidade como mecanismo real de encapsulamento.

**Artigos/papers**

- Robert C. Martin, "Granularity", C++ Report, 1996 — https://staff.cs.utu.fi/~jounsmed/doos_06/material/Granularity.pdf — embasa: REP, CRP, CCP, ADP, efeito dos ciclos, quebra por inversão ou novo pacote, estrutura de pacotes não projetada de cima para baixo.
- Robert C. Martin, "Stability", C++ Report, 1997 — https://staff.cs.utu.fi/~jounsmed/doos_06/material/Stability.pdf — embasa: SDP, SAP, Ca, Ce, I, A, sequência principal, zonas de exclusão, distância, ressalva contra dogma das métricas.
- D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", Communications of the ACM, 1972 — https://cse.sc.edu/~mgv/csce330f24/ParnasCriteria.pdf — embasa: decomposição por decisão a esconder, não por fluxograma.

**Blogs**

- Martin Fowler, "PresentationDomainDataLayering" — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: camadas no topo só em sistemas pequenos; módulos orientados ao domínio, internamente em camadas, quando crescem.
- Simon Brown, "Layers, hexagons, features and components" — https://www.goodreads.com/author_blog_posts/14401770-layers-hexagons-features-and-components — embasa: pacote por componente, interface pública única, visibilidade restrita, compilador como imposição.
- Robert C. Martin, "Screaming Architecture" — https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html — embasa: estrutura de topo que revela o propósito do sistema, framework como detalhe.
- Brandon Gautama, "Software Component Design Principles" — https://dev.to/brandongautama/software-component-design-principles-2g2c — embasa: REP e CCP tendem a aumentar os pacotes, CRP a diminuí-los (resumo de terceiro do cap. 13 de *Clean Architecture*).

**Sites/guias de referência**

- (nenhum aberto)
