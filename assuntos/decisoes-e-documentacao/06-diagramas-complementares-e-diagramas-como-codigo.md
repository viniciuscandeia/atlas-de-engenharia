---
assunto: decisoes-e-documentacao
topico: diagramas-complementares-e-diagramas-como-codigo
resumo: "Escolher o diagrama pela pergunta que ele responde (sequência, estados, fluxo de dados, implantação, dados em alto nível), desenhar com legibilidade e manter os diagramas como texto versionado ou gerados de um modelo."
quando_ler: "ao documentar comportamento em tempo de execução, implantação ou dados além da decomposição estrutural, ao escolher entre desenhar à mão e diagramar como código, ou ao combater diagramas desatualizados"
relacionados: [decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/05-modelo-c-quatro-de-diagramas, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao]
---
# Diagramas complementares e diagramas como código

## Conceitos

**Diagrama estrutural não responde tudo.** Uma decomposição em sistemas, contêineres e componentes (ver [Modelo C4](./05-modelo-c-quatro-de-diagramas.md)) mostra *o que existe* e *quem depende de quem*. Não mostra a ordem das interações, o ciclo de vida de uma entidade, o caminho dos dados, onde cada peça roda nem como os dados se relacionam. Cada uma dessas perguntas pede uma visão própria. Diagramas complementares são essas visões.

**Princípio de escolha: o diagrama é a resposta a uma pergunta.** Antes de desenhar, formule a pergunta e o leitor. Se não há pergunta, não há diagrama.

| Pergunta sobre o sistema | Diagrama | Mostra | Não mostra bem |
|---|---|---|---|
| Em que ordem as partes conversam para cumprir um cenário? Quem chama quem, o que é síncrono, onde há espera, erro ou repetição? | Sequência (ou comunicação/dinâmico) | Um cenário, mensagens em ordem temporal, retornos, alternativas e laços pontuais | Lógica complexa com muitos ramos, estrutura estática, vários cenários ao mesmo tempo |
| Que estados uma entidade assume e que eventos causam as transições? Que transições são proibidas? | Estados (máquina de estados) | Ciclo de vida, guardas, eventos, estados finais | Interações entre componentes, dados trafegados |
| Por onde os dados passam, onde são transformados e armazenados? | Fluxo de dados | Origens, processos, armazenamentos, destinos, direção dos dados | Ordem temporal, decisões de controle |
| Onde cada peça executa e como se conecta fisicamente ou logicamente? Que ambiente, rede, réplica, zona? | Implantação / topologia | Nós de execução (aninháveis), instâncias de contêineres, balanceadores, redes, fronteiras | Responsabilidades lógicas, fluxos de negócio |
| Que entidades de dados existem e como se relacionam, em alto nível? | Modelo de dados de alto nível (entidades e relacionamentos) | Entidades centrais, cardinalidades, propriedade por contexto | Detalhe físico: tipos, índices, particionamento (ver [banco-de-dados](../banco-de-dados/INDICE.md)) |
| Quais sistemas existem na organização e como se relacionam? | Paisagem de sistemas (contexto ampliado) | Sistemas e pessoas de um domínio ou empresa | Interior dos sistemas |

**Sequência × comunicação (dinâmico).** Mostram a mesma informação. Sequência dispõe os participantes em colunas e o tempo desce, o que favorece leitura linear e ramos (alternativa, laço, paralelo). Comunicação/dinâmico dispõe os elementos livremente e numera as interações, o que favorece mostrar a topologia e economiza espaço. A escolha é de preferência de leitura; o padrão dominante em documentação é a sequência.

**Três modos de usar notação (esboço, projeto, linguagem).** O uso de uma notação padronizada se divide em três modos:

- **Esboço:** informal, rápido, seletivo, feito para discutir ou explicar. Descartável ou apenas parcialmente mantido. É o modo mais útil na prática.
- **Projeto detalhado (blueprint):** completo e preciso o bastante para que outro implemente. Caro de manter; só vale onde o custo do erro de interpretação é alto (protocolos, integrações entre equipes, contratos).
- **Linguagem de programação:** o modelo é executável ou gera código. Exige ferramental e disciplina próprios e foge do escopo de documentação.

Frase-guia: abrangência é inimiga da compreensibilidade. Um diagrama que tenta mostrar tudo comunica pouco.

**Diagramas como código.** Duas abordagens distintas, frequentemente confundidas:

1. **Diagrama como texto (v1):** cada diagrama é um arquivo de texto com sintaxe própria; uma ferramenta calcula o leiaute e renderiza. Ganhos: diff, revisão, histórico e merge junto ao código. Limite: cada arquivo é independente, então o mesmo elemento é repetido em vários diagramas e a sincronização depende de disciplina.
2. **Modelo como código (v2):** descreve-se **um modelo único** (elementos e relações) e **visões** derivadas dele. Autoria e renderização são separadas: o mesmo modelo pode ser exportado para vários renderizadores. Um elemento renomeado muda em todas as visões. O modelo também pode ser gerado, total ou parcialmente, de infraestrutura como código, rastros distribuídos ou análise estática.

**Desatualização é o problema dominante.** Diagrama desenhado em ferramenta gráfica e colado em página apodrece porque custa esforço editar e ninguém vê o diff. As defesas são: reduzir custo de edição (texto), colocar a fonte onde o código muda (mesmo repositório e mesmo fluxo de revisão), gerar o que for mecânico, e limitar o que se mantém à mão ao que muda devagar.

## Regras

1. **DEVE** definir, antes de desenhar, a pergunta que o diagrama responde e o público. Porque: diagrama sem pergunta vira inventário de caixas e setas que ninguém consulta.
2. **DEVE** dar a cada diagrama título com tipo e escopo (ex.: "Sequência: emissão de pedido, caminho feliz e falha de pagamento"). Porque: o leitor precisa saber o que está vendo e o que ficou de fora.
3. **DEVE** incluir legenda para formas, cores, estilos de linha, pontas de seta e siglas, inclusive em notação padronizada. Porque: ninguém lembra todas as convenções, e quem não conhece a notação lê errado.
4. **DEVE** rotular toda seta com a intenção da relação, coerente com a direção (quem inicia, o que pede), e indicar protocolo ou tecnologia nas relações entre unidades implantáveis. Porque: seta sem rótulo ou com rótulo genérico ("usa") não informa nada.
5. **DEVE** usar cor, forma e estilo de linha com significado fixo e igual em todos os diagramas do conjunto. Porque: o mesmo símbolo com sentidos diferentes engana mais que a ausência de símbolo.
6. **DEVE** garantir que a informação não dependa só de cor (impressão em preto e branco, daltonismo): combine com forma, texto ou padrão de linha. Porque: parte dos leitores não distingue as cores.
7. **DEVE** limitar cada diagrama a um cenário, uma pergunta e uma página. Quando passar de cerca de 15 a 20 elementos ou participantes, dividir por escopo ou por nível de abstração. Porque: densidade alta esconde a mensagem e quebra o leiaute automático.
8. **DEVE** manter uma direção de leitura predominante (esquerda para direita ou cima para baixo; no diagrama de sequência, tempo descendo) e evitar cruzamento de linhas quando possível. Porque: o olho segue a direção e cruzamentos criam falsas conexões.
9. **DEVE** manter diagramas de curta vida (esboços de discussão) rotulados como tal e fora da documentação permanente, ou datados. Porque: esboço promovido a documentação sem revisão vira diagrama enganoso.
10. **DEVE** guardar a fonte do diagrama (texto ou modelo) no mesmo repositório do que ele descreve, revisada no mesmo fluxo de mudança, e publicar a imagem como artefato gerado, não como fonte. Porque: só assim a mudança de código e a mudança de diagrama andam juntas.
11. **DEVE** versionar o diagrama como texto determinístico (ordem estável de elementos, sem timestamps nem identificadores aleatórios na fonte). Porque: diffs ruidosos inviabilizam a revisão.
12. **DEVERIA** preferir modelo único com visões derivadas quando o conjunto passar de poucos diagramas que compartilham elementos. Porque: elimina a duplicação que causa divergência entre diagramas.
13. **DEVERIA** gerar automaticamente o que é fato mecânico (dependências entre módulos, topologia vinda de infraestrutura declarada, esquema de dados, rotas, contratos) e curar à mão o que é intenção (propósito dos elementos, agrupamentos, narrativa, o que omitir). Porque: gerado sem curadoria é ilegível; curado sem geração envelhece.
14. **DEVERIA** usar sequência para cenários com 3 a 8 participantes e uma ou duas bifurcações; para lógica com muitas condições, usar texto estruturado, tabela de decisão ou máquina de estados. Porque: sequência com ramos aninhados é pior que código.
15. **DEVERIA** usar o modo esboço por padrão e notação formal estrita só quando o diagrama for contrato (protocolo entre equipes, especificação de integração). Porque: o custo de manter precisão formal raramente se paga em documentação interna.
16. **DEVERIA** verificar o diagrama com um leitor que não o desenhou (checklist de revisão: título, tipo, escopo, legenda, nomes, rótulos, siglas, significados de cor e forma). Porque: o autor não enxerga o que está implícito em sua cabeça.
17. **DEVERIA** acrescentar à fonte do diagrama a data e a versão do sistema que ele representa quando não for gerado. Porque: dá ao leitor uma medida de confiança.
18. **EVITAR** diagrama único "que explica tudo" (estrutura, fluxo e implantação misturados). Porque: mistura perguntas, e cada leitor só entende um terço.
19. **EVITAR** ajuste manual de posição em ferramentas que regeneram o leiaute, ou então registrar a limitação. Porque: o ajuste se perde na próxima geração.
20. **EVITAR** gerar diagramas de código-fonte em nível de classe como documentação de arquitetura. Porque: mostram tudo e explicam nada; servem à navegação local, não à compreensão do sistema.
21. **EVITAR** diagramas de implantação sem indicar o ambiente (produção, homologação) e o que é replicado. Porque: a pergunta típica (onde há ponto único de falha, quantas instâncias) fica sem resposta.
22. **EVITAR** renderizar fonte vinda de usuário externo sem isolamento. Porque: renderizadores de texto para diagrama podem ser vetor de injeção de script; renderize em ambiente isolado e sanitizado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dúvida é "em que ordem as coisas acontecem entre componentes" | Diagrama de sequência de um cenário (caminho feliz e falhas relevantes) | Se a dúvida é estrutura, diagrama estrutural ([C4](./05-modelo-c-quatro-de-diagramas.md)) |
| A dúvida é "que estados a entidade tem e o que é proibido" | Diagrama de estados com eventos e guardas | Se são poucos estados sem regras, uma lista no texto basta |
| A dúvida é "para onde os dados vão e onde ficam" | Fluxo de dados por processo e armazenamento | Para análise de ameaças, ver [seguranca-por-design](../seguranca-por-design/) |
| A dúvida é "onde roda, com quantas réplicas, em que rede" | Implantação por ambiente, com nós aninhados | Se é uma só máquina, uma frase basta |
| A dúvida é "que entidades existem e como se relacionam" | Modelo de dados de alto nível (entidades, cardinalidade, dono) | Detalhe lógico/físico em [banco-de-dados](../banco-de-dados/INDICE.md) |
| Interação com muitos participantes ou ramos | Dividir em subcenários, um diagrama por cenário; ou usar referência entre diagramas | Se ainda ficar grande, substituir por texto estruturado |
| Discussão de design em andamento | Esboço no quadro ou em texto curto, descartável | Promover só o que sobreviver à revisão |
| O diagrama é contrato entre equipes | Notação formal, completa e revisada, fonte versionada | Esboço mantido em texto |
| Poucos diagramas, independentes | Diagrama como texto, um arquivo cada | Muitos diagramas com elementos compartilhados: modelo único com visões |
| O fato é extraível de infraestrutura declarada, esquema ou análise estática | Gerar o diagrama e o modelo, com filtros e agrupamentos curados | Se exige julgamento (por que, quem), manter à mão |
| Público não técnico precisa editar | Ferramenta gráfica com exportação, ou texto com editor visual acoplado | Equipe técnica fechada: texto no repositório |
| Diagrama passou do limite de legibilidade | Dividir por escopo, aplicar zoom em subconjunto, esconder detalhes | Não aumentar a fonte ou a página |
| Fluxo muda toda semana | Gerar a partir do código ou dos contratos | Se muda raramente, manter à mão com revisão em cada mudança relacionada |

> Nota (posição minoritária): parte dos praticantes defende que diagrama como texto "puro" basta e que o modelo único é complexidade desnecessária. Para conjuntos pequenos a crítica procede; a posição dominante na literatura sobre arquitetura é que, a partir de alguns diagramas com elementos em comum, a duplicação de fonte reintroduz a divergência que o texto queria evitar. Outra divergência: alguns consideram os diagramas de sequência e de comunicação equivalentes e a escolha, mera preferência; outros preferem sempre sequência por permitir ramos explícitos. Adotar sequência como padrão.

> Nota (posição minoritária): há quem recomende manter o diagrama gráfico (quadro, ferramenta visual) por permitir leiaute com intenção, argumentando que leiaute automático produz diagramas tecnicamente corretos e visualmente ruins. É válido para diagramas de comunicação com público externo; para documentação interna sujeita a mudança frequente, o custo de manutenção do leiaute manual tende a superar o ganho.

## Checklist

**Ao planejar**

- [ ] A pergunta que o diagrama responde está escrita em uma frase.
- [ ] O leitor-alvo e seu nível de familiaridade com a notação estão definidos.
- [ ] O tipo de diagrama foi escolhido pela pergunta (sequência, estados, fluxo de dados, implantação, dados).
- [ ] O modo foi escolhido: esboço, projeto detalhado ou fonte gerada.
- [ ] Está definido se o diagrama é fonte manual, derivado de um modelo ou gerado do sistema.
- [ ] A fonte fica no repositório do sistema descrito, no fluxo de revisão da mudança.
- [ ] Definido quem atualiza e quando (gatilho: mudança de contrato, de fluxo, de topologia).
- [ ] Vocabulário de cores, formas e estilos de linha é compartilhado com os outros diagramas do conjunto.

**Ao revisar**

- [ ] Tem título com tipo e escopo.
- [ ] Tem legenda; siglas explicadas.
- [ ] Cada elemento tem nome e papel compreensíveis; unidades implantáveis indicam tecnologia.
- [ ] Toda seta tem rótulo com intenção coerente com a direção; relações de rede indicam protocolo.
- [ ] Cor sozinha não carrega significado.
- [ ] Direção de leitura é uniforme; cruzamentos são mínimos.
- [ ] Cabe em uma página sem fonte ilegível; elementos dentro do limite de densidade.
- [ ] Sequência cobre o caminho feliz e as falhas que importam (tempo limite, indisponibilidade, repetição), não só o caminho feliz.
- [ ] Diagrama de implantação indica ambiente, réplicas e fronteiras de rede/confiança.
- [ ] Nomes no diagrama coincidem com nomes no código, nos contratos e nos outros diagramas.
- [ ] Um leitor que não o desenhou entendeu o ponto principal sem narração.
- [ ] A fonte textual produz diff pequeno e legível para mudança pequena.
- [ ] Existe verificação (geração em pipeline, comparação com infraestrutura declarada, revisão obrigatória) contra desatualização.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Diagrama sem título, sem legenda, com siglas internas | Aplicar checklist de revisão; acrescentar título, legenda e glossário |
| Setas sem rótulo ou rotuladas "usa"/"chama" | Rótulo de intenção ("envia pedido de pagamento", "consulta saldo") e protocolo |
| Seta bidirecional ambígua | Separar em duas setas rotuladas ou escolher a direção de iniciativa |
| Cor com sentido diferente em cada diagrama, ou cores decorativas | Vocabulário único documentado na legenda; remover cor sem sentido |
| Diagrama de sequência com laços e condições aninhados em quatro níveis | Dividir por cenário ou descrever a lógica em texto estruturado/tabela de decisão |
| Diagrama de sequência só com caminho feliz | Acrescentar falhas, tempo limite e compensação relevantes |
| Tudo em um diagrama (módulos, implantação, fluxo, dados) | Separar por pergunta, um diagrama por visão |
| Diagrama com dezenas de caixas ilegíveis, gerado automaticamente | Filtrar, agrupar, restringir escopo; gerar visões por contexto |
| Diagrama de implantação só com ícones de nuvem, sem relação com o código | Mostrar instâncias, réplicas, rede e fronteiras; incluir legenda dos ícones |
| Imagem colada em página sem fonte | Recuperar ou reescrever a fonte; publicar a imagem como saída |
| Fonte em ferramenta gráfica separada do repositório | Mover para fonte textual no repositório ou exportar com fonte versionada |
| Mesmo elemento descrito em N arquivos de diagrama, nomes divergentes | Modelo único com visões; renomeação centralizada |
| Leiaute ajustado à mão sobrescrito na próxima geração | Aceitar leiaute automático, simplificar o diagrama ou usar ferramenta com leiaute persistido |
| Diagrama mostra componente que foi removido ou omite um novo | Comparação periódica ou automática contra a fonte de verdade; remover diagramas sem dono |
| Diagrama de classes de tudo como "arquitetura" | Substituir por visão de componentes com responsabilidades; classes só onde ajudam |
| Esboço de quadro guardado como documentação oficial | Rotular como esboço e datar, ou redesenhar e revisar |
| Diagrama bonito que não responde pergunta alguma | Apagar ou reduzir à pergunta; a ausência é melhor que ruído |
| Diagrama renderizado a partir de texto externo sem sanitização | Renderizar em ambiente isolado, desativar scripts, validar entrada |

**Erros que tornam um diagrama enganoso** (resposta direta):

1. Omissão silenciosa: elementos ou dependências reais ausentes sem sinalização de que o diagrama é parcial.
2. Caminho feliz apresentado como comportamento total.
3. Seta com direção invertida ou ambígua (dependência × fluxo de dados × chamada).
4. Mistura de níveis de abstração na mesma figura (serviço ao lado de classe e de servidor).
5. Símbolo com sentido não declarado ou inconsistente (cor, forma, linha tracejada).
6. Diagrama desatualizado sem data nem versão.
7. Tamanho ou posição sugerindo importância ou camada que não existe.
8. Implantação lógica apresentada como física, ou o oposto.
9. Nomes que divergem do código e dos contratos.
10. Fronteiras (confiança, rede, equipe, transação) ausentes.

## Exemplo agnóstico

**1. Fonte textual de sequência (pseudo-sintaxe neutra).** Cenário: emissão de pedido com pagamento externo. O texto é revisado como código.

```
diagrama sequencia
  titulo "Sequência: emitir pedido (caminho feliz, recusa e sem resposta)"
  versao_do_sistema "contrato-pedidos v3"

  participante cliente  tipo pessoa
  participante app      tipo "aplicação web"
  participante pedidos  tipo "serviço de pedidos"
  participante pagto    tipo "serviço de pagamento (externo)"
  participante fila     tipo "fila de eventos"

  cliente -> app: confirma compra
  app -> pedidos: POST /pedidos (síncrono, tempo limite 3 s)
  pedidos -> pagto: autoriza pagamento (síncrono, idempotente)

  alternativa "pagamento autorizado"
    pagto --> pedidos: autorizado
    pedidos -> fila: publica PedidoConfirmado (assíncrono)
    pedidos --> app: 201 criado
  senão "pagamento recusado"
    pagto --> pedidos: recusado
    pedidos --> app: 402 recusado
    nota "não publica evento"
  senão "tempo esgotado: resultado desconhecido, não é recusa"
    pedidos --> app: 202 pedido pendente de confirmação, com endereço de consulta
    pedidos -> pagto: consulta o resultado depois, pela mesma chave de idempotência (assíncrono)
    nota "só publica PedidoConfirmado se a consulta confirmar a autorização"
  fim

legenda
  seta cheia: chamada síncrona | seta tracejada: resposta | seta com nota "assíncrono": evento
```

**2. Estados de um pedido (lista de transições, formato revisável).**

```
estados pedido
  criado    --pagamento_autorizado--> confirmado
  criado    --pagamento_recusado-->   cancelado
  criado    --pagamento_sem_resposta--> pendente_de_confirmacao
  pendente_de_confirmacao --consulta_autorizado--> confirmado
  pendente_de_confirmacao --consulta_recusado-->   cancelado
  confirmado --enviado-->             em_transporte
  em_transporte --entregue-->         concluido
  confirmado --cancelamento_pedido--> cancelado   [guarda: antes do envio]
  proibido: concluido -> qualquer; cancelado -> qualquer
```

**3. Modelo único com visões derivadas (a fonte descreve elementos uma vez).**

```
modelo
  pessoa cliente "Pessoa que compra"
  sistema loja "Loja online"
    conteiner app    "Aplicação web"          tecnologia "navegador"
    conteiner pedidos "Serviço de pedidos"    tecnologia "serviço HTTP"
    conteiner banco   "Banco de pedidos"      tecnologia "banco relacional"
  sistema pagto externo "Pagamento"

  relacao cliente -> app      "faz compra"
  relacao app -> pedidos      "envia pedido (HTTP)"
  relacao pedidos -> banco    "grava pedido (SQL)"
  relacao pedidos -> pagto    "autoriza pagamento (HTTPS)"

  implantacao producao
    no regiao_a
      no cluster instancias 3 { pedidos }
      no servico_gerenciado { banco }

visoes
  contexto(loja)
  conteineres(loja)
  dinamica(emitir_pedido: app, pedidos, pagto)
  implantacao(producao)
```

Renomear `pedidos` altera todas as visões. O renderizador recebe o modelo e produz imagens; a imagem não é a fonte.

**4. Verificação automática contra desatualização (pseudocódigo de pipeline).**

```
etapa verificar_diagramas
  gerar topologia_declarada de infraestrutura_declarada
  gerar elementos_do_modelo de modelo.fonte
  divergencias = diff(topologia_declarada, elementos_do_modelo)
  se divergencias não vazio: falhar com lista (elemento novo sem desenho, elemento removido ainda desenhado)
  renderizar visoes para saida/ (artefato, não commitado como fonte)
  falhar se alguma visão excede limite de elementos (densidade)
```

## Referências

**Livros**

- Martin Fowler, *UML Distilled*, caps. 4 (sequência), 8 (implantação) e 10 (máquinas de estados) — https://www.google.com/books/feeds/volumes?q=isbn:0321193687 (somente metadados abertos; páginas do capítulo retornaram acesso negado) — (não aberto: citado por conhecimento consolidado) — embasa: sequência para um cenário; implantação para onde artefatos rodam; estados para ciclo de vida; modo esboço (confirmado também pelos artigos abertos de Fowler abaixo e pelo site do modelo C4)
- Simon Brown, *Software Architecture for Developers* e Clements et al., *Documenting Software Architectures: Views and Beyond* — não abertos; as regras de notação (título, legenda, rótulos, consistência) foram confirmadas no site de Simon Brown listado em Sites.

**Artigos/papers**

- Simon Brown, "Diagrams as code 2.0" — https://dev.to/simonbrown/diagrams-as-code-2-0-82k — embasa: limites do diagrama como texto (duplicação, DRY), modelo único com visões, separação entre autoria e renderização, geração parcial do modelo a partir de infraestrutura, rastros e análise estática

**Blogs**

- Martin Fowler, "UmlAsSketch" — https://martinfowler.com/bliki/UmlAsSketch.html — embasa: uso seletivo e informal, "abrangência é inimiga da compreensibilidade"
- Martin Fowler, "UmlMode" — https://martinfowler.com/bliki/UmlMode.html — embasa: três modos (esboço, projeto, linguagem de programação) e a tensão entre precisão da especificação e uso informal
- Thoughtworks, Technology Radar, "Diagrams as code" — https://www.thoughtworks.com/radar/techniques/diagrams-as-code — embasa: versionamento simplificado, geração a partir de várias fontes, avaliação "trial" (2020; verbete fora da edição atual)
- IcePanel, "The pros and cons of diagram as code for software architecture" — https://icepanel.io/blog/the-pros-and-cons-of-diagram-as-code-for-software-architecture — embasa: prós (automação, versionamento, integração com pipeline) e contras (curva de aprendizado, colaboração limitada, diagramas estáticos, pouca flexibilidade); fonte de um fornecedor de ferramenta concorrente, ler com cautela

**Sites/guias de referência**

- C4 model, "Notation" — https://c4model.com/diagrams/notation — embasa: título, legenda, rótulos de relação, cor com consistência e acessibilidade, autossuficiência
- C4 model, "Review checklist" — https://c4model.com/diagrams/checklist — embasa: checklist de revisão de diagramas
- C4 model, "Dynamic diagram" — https://c4model.com/diagrams/dynamic — embasa: diagrama dinâmico × sequência, uso moderado, numeração das interações
- C4 model, "Deployment diagram" — https://c4model.com/diagrams/deployment — embasa: nós aninhados por ambiente, instâncias, nós de infraestrutura, ícones com legenda
- Mermaid, "Introduction" — https://mermaid.js.org/intro/ — embasa: motivação (diagramas desatualizam e custam manter), tipos de diagrama como texto, limites de segurança e maturidade
- PlantUML, "Sequence diagram" — https://plantuml.com/sequence-diagram — embasa: recursos de sequência em texto (alternativas, laços, paralelismo, notas, numeração) e leiaute automático a partir da fonte
- Structurizr, "Why as code?" — https://docs.structurizr.com/as-code — embasa: modelo único e visões, diff e revisão em repositório, detecção de divergência entre modelo e código/infraestrutura
