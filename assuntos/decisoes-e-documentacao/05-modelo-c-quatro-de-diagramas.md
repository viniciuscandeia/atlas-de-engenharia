---
assunto: decisoes-e-documentacao
topico: modelo-c-quatro-de-diagramas
resumo: "Modelo hierárquico de diagramas em quatro níveis (contexto, contêineres, componentes, código) com diagramas suplementares, regras de notação e lista de verificação de revisão."
quando_ler: "ao documentar visualmente a arquitetura de um sistema, ao revisar um diagrama de arquitetura ou ao decidir quais visões manter"
relacionados: [decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/06-diagramas-complementares-e-diagramas-como-codigo, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, arquitetura-e-estilos, mensageria-e-processamento-assincrono]
---
# Modelo C4

## Conceitos

O modelo C4 descreve a arquitetura estática de um sistema de software em **níveis hierárquicos de abstração**, como um mapa com zoom: cada nível amplia um elemento do nível acima. Existe porque diagramas ad hoc (caixas e setas sem vocabulário, sem legenda, misturando níveis) confundem leitores, e porque notações formais pesadas foram abandonadas por times ágeis. O modelo oferece vocabulário mínimo e consistente. Ele é **independente de notação e de ferramenta**: o que importa são as abstrações e as regras de clareza.

### Abstrações (o modelo, não o desenho)

| Abstração | Definição | Exemplos |
|---|---|---|
| **Pessoa** | Usuário do sistema: ator, papel, persona, indivíduo nomeado. | cliente, operador de suporte |
| **Sistema de software** | Unidade mais alta: algo que entrega valor a usuários, composto por um ou mais contêineres. Sistemas externos são os que o seu sistema usa e não controla. | sistema de pagamentos, serviço de e-mail externo |
| **Contêiner** | Aplicação ou armazenamento de dados que **precisa estar em execução** para o sistema funcionar: fronteira de execução de código ou de dados guardados. Cada um contém um ou mais componentes. | aplicação web de servidor, aplicação de página única no navegador, app móvel, função sem servidor, processo em lote, banco de dados, armazenamento de blobs, sistema de arquivos, fila ou tópico |
| **Componente** | Agrupamento de funcionalidade relacionada dentro de um contêiner, implementado por um ou mais elementos de código. Deve corresponder a abstrações reais da base de código. | controlador, serviço de domínio, repositório, fachada de integração |
| **Elemento de código** | Menor nível: classes, interfaces, objetos, funções, tabelas. | uma classe, um módulo |
| **Relacionamento** | Linha unidirecional entre elementos, com rótulo de intenção e, entre contêineres, de tecnologia ou protocolo. | "Envia eventos de atualização de cliente para" (assíncrono, mensagens) |

Hierarquia: sistema contém contêineres; contêiner contém componentes; componente é implementado por código.

**"Contêiner" no modelo não é contêiner de execução de infraestrutura.** O nome é deliberadamente neutro quanto à execução física. Também não é unidade de implantação nem biblioteca: pacote, módulo ou assembly organiza código *dentro* de um contêiner. Três aplicações web que dividem um servidor em desenvolvimento e têm servidores próprios em produção continuam sendo três contêineres. Uma aplicação web de servidor que entrega JavaScript substancial ao navegador pode ser modelada como dois contêineres (servidor e cliente), tornando explícito que são espaços de processo distintos conversando por mecanismo remoto. Serviços de dados externos (armazenamento gerenciado, banco como serviço) são contêineres quando você controla o que é guardado neles, mesmo sem operá-los.

### Os quatro níveis

| Nível | Diagrama | Escopo | Elementos principais | Apoio | Audiência | Recomendação |
|---|---|---|---|---|---|---|
| 1 | Contexto do sistema | um sistema | o sistema, no centro | pessoas e sistemas externos diretamente ligados | todos, técnicos e não técnicos | **sempre** |
| 2 | Contêineres | um sistema | contêineres do sistema | pessoas e sistemas ligados aos contêineres | técnicos: arquitetos, desenvolvedores, operação | **sempre** |
| 3 | Componentes | um contêiner | componentes do contêiner | outros contêineres do sistema, pessoas e sistemas ligados | arquitetos e desenvolvedores | só quando agrega valor |
| 4 | Código | um componente | elementos de código | — | arquitetos e desenvolvedores | raramente; gerar sob demanda |

- **Contexto** é o ponto de partida. Mantém-se afastado: foco em pessoas e sistemas, não em tecnologias, protocolos ou detalhes de baixo nível. Deve poder ser mostrado a quem não é técnico.
- **Contêineres** mostra o formato de alto nível: distribuição de responsabilidades, principais escolhas de tecnologia e comunicação entre contêineres. Diz pouco sobre implantação (agrupamento, balanceador, replicação, failover), que varia por ambiente.
- **Componentes** amplia um contêiner. Se a documentação for duradoura, preferir gerar o diagrama por análise estática a mantê-lo à mão.
- **Código** costuma ser diagrama de classes ou equivalente. Ambientes de desenvolvimento geram sob demanda; manter à mão envelhece rápido. Reservar, se for o caso, aos componentes mais críticos ou complexos, com apenas os atributos e métodos que sustentam a história contada.

### Diagramas suplementares

| Diagrama | Escopo | Conteúdo | Audiência | Uso |
|---|---|---|---|---|
| **Panorama de sistemas** | empresa, organização ou departamento | pessoas e sistemas do escopo; é um contexto sem foco em um sistema específico | todos | recomendado em organizações maiores, ponte para arquitetura corporativa |
| **Dinâmico** | uma funcionalidade, história ou caso de uso | elementos (sistemas, contêineres ou componentes) interagindo em tempo de execução, com interações numeradas; estilo colaboração (layout livre) ou sequência | técnicos e não técnicos | com parcimônia: padrões recorrentes ou interações complicadas |
| **Implantação** | um ambiente (produção, homologação, desenvolvimento) | nós de implantação (físicos, virtualizados, conteinerizados, ambientes de execução; aninháveis), instâncias de contêineres e de sistemas, nós de infraestrutura (DNS, balanceador, firewall) | técnicos: arquitetura, desenvolvimento, infraestrutura, operação | recomendado; um por ambiente |

### Modelo único versus diagramas soltos

Desenhar diagramas separados, cada um com sua própria verdade, produz inconsistência (o mesmo contêiner com nomes ou ligações diferentes). Em uma abordagem **baseada em modelo**, o modelo (elementos e relacionamentos) é o artefato central, escrito como texto versionável, e as visões (diagramas) são **derivadas** dele. Mudança no modelo propaga-se a todas as visões; cada visão filtra o que mostra por nível e escopo. Ferramenta de desenho livre não oferece isso; ferramenta de modelagem oferece. Detalhes de diagramas como código estão em [Diagramas complementares e diagramas como código](./06-diagramas-complementares-e-diagramas-como-codigo.md).

### Velocidade de envelhecimento

Contexto e contêineres mudam devagar (contêineres mudam mais em arquiteturas com muitos microsserviços ou funções sem servidor). Componentes mudam com frequência durante desenvolvimento ativo. Código envelhece muito rápido. Por isso os dois primeiros níveis são mantidos; os demais, gerados ou omitidos. A geração automática mantém as visões atuais: catálogo de serviços para contexto e panorama; telemetria de execução para contêineres; análise estática para componentes; definições de infraestrutura como código para implantação.

## Regras

1. **DEVE** produzir ao menos o diagrama de contexto e o de contêineres para todo sistema. Porque: são suficientes para a maioria dos times e atendem as duas audiências principais.
2. **DEVE** manter um único nível de abstração por diagrama, com escopo declarado (um sistema, um contêiner, um componente). Porque: misturar níveis (tabela de banco no contexto, métodos no de contêineres) quebra a hierarquia e aumenta a carga cognitiva.
3. **DEVE** dar título que informe tipo e escopo do diagrama (ex.: "Diagrama de contêineres do sistema de pedidos"). Porque: o leitor precisa saber o que está vendo sem narrativa oral.
4. **DEVE** incluir legenda cobrindo cores, formas, estilos de borda, tipos de linha e pontas de seta, mesmo quando parecer óbvio, e explicar siglas. Porque: diagrama deve ser autoexplicativo.
5. **DEVE** rotular cada elemento com nome, tipo (Pessoa, Sistema de software, Contêiner, Componente) e descrição curta de responsabilidade; contêineres e componentes levam também a tecnologia. Porque: sem tipo e responsabilidade o nível de abstração fica ambíguo.
6. **DEVE** desenhar cada relacionamento como linha unidirecional, com rótulo específico que corresponda à direção e indique a intenção (dependência ou fluxo de dados); entre contêineres, indicar tecnologia ou protocolo. Porque: "Usa" sozinho não comunica nada; a direção do fluxo é a informação.
7. **DEVE** escolher uma convenção (dependência ou fluxo de dados) e mantê-la no diagrama. Porque: misturar convenções inverte o sentido das setas. Rótulo mais explícito é melhor ("Envia eventos de atualização de cliente para" em vez de "eventos de atualização de cliente").
8. **DEVE** modelar cada fila ou tópico como contêiner (armazenamento de dados) ou representar a mensageria como relacionamento com notação "via" (nome da fila no rótulo, estilo de linha distinto para assíncrono). Porque: ambas contam a mesma história com trade-offs diferentes; o erro é o próximo item.
9. **EVITAR** modelar o barramento de mensagens como um único contêiner no centro. Porque: o layout radial esconde o acoplamento real entre produtores e consumidores, que passa por filas específicas.
10. **DEVE** decidir ownership antes de desenhar sistemas distribuídos: uma só equipe dona de tudo, serviços são grupos de contêineres (ex.: contêiner de API mais contêiner de dados); equipes distintas por serviço, cada serviço é seu próprio sistema de software, com contexto e contêineres próprios. Porque: a fronteira de sistema segue a propriedade, e diagramas são desenhados da perspectiva de quem possui o sistema.
11. **DEVERIA** usar cores de forma consistente entre diagramas, considerando impressão em preto e branco e daltonismo. Porque: cor sem legenda ou inconsistente induz erro.
12. **DEVERIA** manter apenas as visões que agregam valor e gerar automaticamente componentes, implantação e código quando a documentação for duradoura. Porque: visão desatualizada é pior que nenhuma.
13. **DEVERIA** dividir diagrama complexo em diagramas menores e focados no mesmo nível (por área de negócio, caso de uso ou serviço com suas dependências de entrada e saída). Porque: diagrama grande demais deixa de comunicar; ferramenta de modelagem torna a divisão barata.
14. **DEVE** usar diagrama de implantação, não o de contêineres, para agrupamento, balanceamento, replicação e failover, um por ambiente. Porque: contêiner é conceito de runtime lógico, não de infraestrutura.
15. **EVITAR** detalhar o nível de código à mão. Porque: envelhece em dias; geradores o produzem sob demanda.
16. **EVITAR** acrescentar níveis de abstração novos (subsistema, camada, contexto delimitado) sem definição precisa. Porque: o problema usual é terminologia imprecisa, não falta de níveis; se acrescentar, defina o termo ou reproduzirá abstrações ad hoc.
17. **EVITAR** debater se um banco é contêiner ou componente. Porque: defina primeiro o que "banco" significa (servidor, esquema, coleção de dados); o debate sobre rótulo não agrega valor.
18. **DEVERIA** adaptar termos do modelo (ex.: módulo e função em linguagens funcionais) se a organização já tem vocabulário, desde que todos o entendam explicitamente. Porque: o benefício está na consistência, não nos nomes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| É a primeira visão de um sistema | Diagrama de contexto | — |
| O leitor é técnico e quer o formato da solução | Diagrama de contêineres | Contexto para não técnicos |
| Algo precisa estar em execução para o sistema funcionar (aplicação ou dado) | Modele como contêiner | Se é só agrupamento de código dentro de um processo, é componente |
| É biblioteca, pacote, módulo ou assembly | Componente (organiza código dentro de um contêiner) | — |
| Cliente rico no navegador ou app que fala com API remota | Contêiner separado do servidor | Um contêiner se não há processo próprio |
| Há muitos componentes e o time precisa entender um contêiner por dentro | Diagrama de componentes do contêiner, gerado se duradouro | Omita; contexto e contêineres bastam |
| Precisa de nível de código | Gerar sob demanda a partir do código | Não manter à mão |
| Um time dono de todo o sistema, com microsserviços | Cada serviço como grupo de contêineres (API e dados), dentro de um sistema | Equipes distintas: cada serviço vira sistema de software próprio |
| Mensageria com filas ponto a ponto ou tópicos | Fila ou tópico como contêiner, ou relacionamento com "via" | Nunca o barramento como contêiner único |
| A fila é estritamente ponto a ponto e o diagrama está poluído | Remover o contêiner da fila e pôr o nome no rótulo da seta | Manter a fila explícita se for relevante |
| Publicação e assinatura | Inverter o sentido das setas para destacar publicadores e assinantes (ou "via" com tópico) | Setas de "envia mensagens para" no ponto a ponto |
| Quem é dono da fila entre dois serviços de equipes distintas é indefinido | Decidir ownership do formato e do comportamento e refletir no diagrama | Registrar como decisão ([ADR](./03-registros-de-decisao-de-arquitetura.md)) |
| Precisa mostrar infraestrutura, balanceador, replicação | Diagrama de implantação por ambiente | Não sobrecarregar contêineres |
| Interação complicada ou padrão recorrente em runtime | Diagrama dinâmico de um caso de uso | Texto curto ou nenhum |
| Organização com portfólio de sistemas | Diagrama de panorama de sistemas | Contexto por sistema |
| Processos de negócio, máquinas de estado, modelos de dados | Outras notações ([diagramas complementares](./06-diagramas-complementares-e-diagramas-como-codigo.md)) | — |
| Firmware embarcado ou produto muito customizado de terceiros | Contexto e contêineres ainda podem ajudar; o modelo encaixa mal | — |
| Biblioteca ou framework | Notações de estrutura de código são mais adequadas | Exemplo de uso em C4 com cores distinguindo o que é próprio |
| Várias visões do mesmo sistema precisam permanecer consistentes | Modelo único com visões derivadas | Diagramas soltos só para esboço descartável |

> Nota (posição minoritária): a fonte oficial trata fila como contêiner e "via" como equivalentes (nenhuma é melhor) e aceita tanto dependência quanto fluxo de dados nos rótulos. Fontes secundárias de fornecedores de ferramentas (vistas só em resultados de busca) tendem a prescrever mais rigidamente "um nível por diagrama" e a limitar sistemas externos no contexto; a fonte oficial apenas pede contexto afastado e simples. Atribuir papéis de equipe a níveis diferentes é possível, mas não recomendado.

## Checklist

**Ao planejar**

- [ ] Definir o escopo: qual sistema, e quem é a audiência de cada diagrama.
- [ ] Definir ownership dos sistemas e, em sistemas distribuídos, das filas e dos tópicos.
- [ ] Escolher níveis: contexto e contêineres sempre; componentes só onde valer o custo; código gerado.
- [ ] Decidir se o modelo será único, com visões derivadas, e onde ele será versionado.
- [ ] Decidir quais visões serão geradas automaticamente e de qual fonte.
- [ ] Definir convenção de rótulos (dependência ou fluxo de dados) e de legenda.

**Ao revisar** (lista oficial adaptada)
Geral:

- [ ] O diagrama tem título? O tipo está claro? O escopo está claro? Há legenda?

Elementos:

- [ ] Todo elemento tem nome e tipo explícito (Pessoa, Sistema, Contêiner, Componente)?
- [ ] Está claro o que cada elemento faz?
- [ ] A tecnologia de contêineres e componentes está indicada?
- [ ] Siglas e abreviações são conhecidas ou explicadas?
- [ ] Cores, formas, ícones, bordas e tamanhos têm significado explicado?

Relacionamentos:

- [ ] Toda seta tem rótulo com intenção, coerente com a direção?
- [ ] Entre contêineres, tecnologia ou protocolo estão claros?
- [ ] Estilos de linha e de ponta de seta têm significado explicado?

Adicionais deste tópico:

- [ ] Apenas um nível de abstração aparece no diagrama?
- [ ] "Contêiner" está usado como unidade de runtime lógica, não como contêiner de infraestrutura nem biblioteca?
- [ ] Mensageria aparece como filas/tópicos ou "via", sem barramento central único?
- [ ] Detalhes de implantação estão fora do diagrama de contêineres?
- [ ] O diagrama cabe numa leitura sem narrativa oral?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabelas ou métodos aparecem em diagrama de contexto ou de contêineres | Separar por nível; mover o detalhe para diagrama do nível correto |
| Caixas sem tipo, sem descrição, sem tecnologia | Preencher nome, tipo, responsabilidade e tecnologia |
| Setas rotuladas "Usa" ou sem rótulo | Rótulo com intenção e, entre contêineres, protocolo |
| Setas bidirecionais ou rótulo que contradiz a direção | Uma linha por relacionamento, sentido igual ao do rótulo |
| Sem legenda ou sem título | Adicionar título (tipo e escopo) e legenda |
| Um grande barramento no centro com todos os serviços ao redor | Filas e tópicos como contêineres, ou "via" |
| "Contêiner" usado para imagem de infraestrutura, pacote ou biblioteca | Reclassificar: infraestrutura vai para implantação; pacote é componente |
| Diagrama de contêineres com balanceador, réplicas, clusters | Mover para diagrama de implantação por ambiente |
| Diagrama de classes mantido à mão para toda a base | Gerar sob demanda ou eliminar |
| Cada serviço de equipes distintas desenhado dentro de um único sistema | Promover cada serviço a sistema próprio, com seus diagramas |
| Um só diagrama gigante com tudo | Diagramas focados no mesmo nível (por área, caso de uso ou serviço) |
| Diagramas divergentes entre si (nomes e ligações diferentes) | Modelo único com visões derivadas |
| Níveis inventados (camada, subsistema) sem definição | Definir o termo com precisão ou usar os quatro níveis |
| Debate sobre se banco é contêiner ou componente | Definir o que "banco" significa e seguir |
| Cores sem legenda ou ilegíveis em preto e branco | Legenda e paleta acessível |
| Ambiguidade em sistema orientado a eventos: não se sabe quem produz, quem consome, quem é dono do formato | Fila explícita, ownership registrado, diagrama dinâmico para o fluxo crítico |

## Exemplo agnóstico

Modelo único (texto) do qual as visões derivam; sintaxe ilustrativa, não de ferramenta específica:

```
pessoa cliente "Cliente" "Faz pedidos"

sistema pedidos "Sistema de pedidos" "Registra e acompanha pedidos"
  conteiner app_cliente "Aplicação de página única" tecnologia "cliente web"
  conteiner api "API de pedidos" tecnologia "serviço HTTP"
  conteiner bd "Banco de pedidos" tecnologia "banco relacional" tipo dados
  conteiner fila_pedido_criado "Fila de pedidos criados" tecnologia "broker de mensagens" tipo dados

sistema pagamentos "Sistema de pagamentos" externo

relacao cliente -> app_cliente "Faz pedidos usando"
relacao app_cliente -> api "Envia comandos de pedido para" protocolo "JSON sobre HTTPS"
relacao api -> bd "Lê e grava pedidos em" protocolo "SQL"
relacao api -> fila_pedido_criado "Publica pedido criado em" protocolo "mensagem assíncrona"
relacao pagamentos -> fila_pedido_criado "Consome pedido criado de" protocolo "mensagem assíncrona"

visao contexto sobre pedidos   titulo "Diagrama de contexto do sistema de pedidos"
visao conteineres sobre pedidos titulo "Diagrama de contêineres do sistema de pedidos"
  legenda: linha tracejada = mensageria assíncrona; cilindro = armazenamento de dados
```

Na visão de contexto aparecem só cliente, pedidos e pagamentos, com os rótulos derivados do modelo: "Faz pedidos usando" e "Consome pedido criado de". Na de contêineres aparecem os quatro contêineres e a fila separada, com protocolo em cada seta. Como a fila tem um produtor e um consumidor, poderia ser dispensada e substituída por "via fila de pedidos criados" no rótulo da seta direta.

## Referências

**Livros**

- Simon Brown, *The C4 model for visualising software architecture* — https://leanpub.com/visualising-software-architecture — embasa: existência, autoria e foco do livro (a página não traz sumário nem conteúdo; edição Leanpub aposentada, nova edição anunciada pela editora). Conteúdo normativo confirmado pelas fontes abertas abaixo.
- Simon Brown, *Software Architecture for Developers*, capítulos sobre visualização da arquitetura (não aberto: citado por conhecimento consolidado) — embasa: origem do modelo e a ideia de níveis de abstração; confirmada pelo artigo e pelo site oficial abaixo.

**Artigos/papers**

- Simon Brown, "The C4 Model for Software Architecture", InfoQ — https://www.infoq.com/articles/C4-architecture-model/ — embasa: os quatro níveis, o nível de código não recomendado, conselhos de notação (título, legenda, tipo e tecnologia) e independência de notação.

**Sites/guias de referência**

- https://c4model.com — embasa: estrutura do modelo (abstrações, diagramas hierárquicos, suplementares, independência de notação e ferramenta).
- https://c4model.com/abstractions — embasa: definições de pessoa, sistema, contêiner, componente e código.
- https://c4model.com/abstractions/container — embasa: contêiner como aplicação ou armazenamento de dados, não é contêiner de execução nem unidade de implantação, separação servidor/cliente, serviços de dados externos.
- https://c4model.com/abstractions/queues-and-topics — embasa: barramento como contêiner é incorreto; filas e tópicos como contêineres ou notação "via"; publicação e assinatura; ownership.
- https://c4model.com/abstractions/microservices — embasa: microsserviço como grupo de contêineres versus sistema próprio conforme a propriedade.
- https://c4model.com/abstractions/faq — embasa: termos adaptáveis, níveis adicionais, banco não vale o debate.
- https://c4model.com/diagrams — embasa: tipos de diagrama e recomendação dos dois primeiros níveis.
- https://c4model.com/diagrams/system-context — embasa: escopo, audiência e foco do contexto.
- https://c4model.com/diagrams/container — embasa: escopo, audiência e exclusão de aspectos de implantação.
- https://c4model.com/diagrams/component — embasa: nível de componentes, geração automática.
- https://c4model.com/diagrams/code — embasa: nível de código não recomendado para documentação duradoura.
- https://c4model.com/diagrams/dynamic — embasa: diagrama dinâmico, colaboração e sequência, uso parcimonioso.
- https://c4model.com/diagrams/deployment — embasa: nós de implantação, instâncias, infraestrutura, um por ambiente.
- https://c4model.com/diagrams/system-landscape — embasa: panorama de sistemas.
- https://c4model.com/diagrams/notation — embasa: regras de notação para diagramas, elementos, relacionamentos e cores.
- https://c4model.com/diagrams/checklist — embasa: lista de verificação de revisão.
- https://c4model.com/diagrams/faq — embasa: dependência versus fluxo de dados; velocidade de envelhecimento e fontes de geração automática.
- https://c4model.com/faq — embasa: escopo de aplicabilidade, escala e divisão de diagramas, combinação com outros métodos.
- https://docs.structurizr.com/ — embasa: modelo único como artefato central, visões derivadas, modelo como código.
