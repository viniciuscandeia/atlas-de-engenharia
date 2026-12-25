---
assunto: engenharia-de-dados-e-analitica
topico: catalogo-metadados-e-propriedade-de-dados
resumo: "Tornar dados localizáveis e confiáveis: metadados mínimos obrigatórios, catálogo alimentado automaticamente, glossário de negócio, dono por conjunto de dados, certificação, dados como produto por domínio e governança federada."
quando_ler: "ao publicar um conjunto de dados para outros times, ao escolher ou desenhar um catálogo, ao definir quem responde por um dataset, ao decidir entre governança central e por domínio, ou ao depreciar dados"
relacionados: [engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/22-camada-semantica-e-consumo-analitico, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados, ciclo-de-vida-dos-dados, identidade-e-acesso, sociotecnico, apis-e-contratos, decisoes-e-documentacao]
---
# Catálogo, metadados e propriedade de dados

## Conceitos

**Metadado** é dado que descreve outro dado. Sem ele, um conjunto de dados existe mas não é localizável, compreensível nem confiável. O problema que o tema resolve: quando há centenas ou milhares de conjuntos, ninguém sabe o que existe, o que significa, quem responde por ele e se pode ser usado para decidir algo.

**Tipos de metadados** (a classificação importa porque cada tipo tem fonte e ciclo de atualização diferentes):

| Tipo | Responde | Exemplos | Fonte natural |
|---|---|---|---|
| Técnico | Como é armazenado? | esquema, tipos, particionamento, formato, localização, volume | extraído do armazenamento e do motor de consulta |
| De negócio | O que significa? | descrição, termo do glossário, classificação, domínio, regras de cálculo | humanos, mantidos junto ao código quando possível |
| Operacional | Como se comporta? | frescor, última carga, duração, falhas, taxa de erro, custo | orquestrador, pipelines, observabilidade |
| Social | Quem usa e o que dizem? | consumidores, consultas frequentes, avaliações, perguntas, anotações | telemetria de uso e interação no catálogo |
| De governança | Em que condições? | dono, responsável, certificação, sensibilidade, retenção, SLO | declarado, validado por automação |

**Catálogo de dados** é o inventário pesquisável desses metadados sobre ativos de dados (tabelas, visões, dashboards, tarefas, tópicos de eventos, modelos). Funções: descoberta (busca e navegação), contexto (entender antes de usar), confiança (certificação, qualidade, frescor), responsabilização (dono) e ponto de apoio para linhagem e governança. Catálogo não armazena os dados, armazena metadados e ponteiros.

**Modelo de metadados em grafo.** A forma dominante representa cada ativo como entidade com identificador estável e várias facetas independentes (propriedade, etiquetas, termos de glossário, documentação, esquema), cada uma atualizável isoladamente. Isso permite que fontes diferentes escrevam facetas diferentes do mesmo ativo sem sobrescrever umas às outras.

**Glossário de negócio** é vocabulário controlado de conceitos do negócio, com definição única, termos pai/filho, sinônimos e termos relacionados, revisado por responsáveis. Ligado a colunas e conjuntos de dados, faz "receita líquida" significar uma só coisa.

**Dono, responsável e custódio** (distinguir):

- **Dono (owner)**: responde pelo dado perante o negócio: decide acesso, qualidade esperada, depreciação. Uma unidade (time) com papel resolvível para uma pessoa no diretório.
- **Responsável técnico (steward/custodian)**: mantém metadados, definições e qualidade no dia a dia. Este texto funde dois papéis que organizações maiores separam: quem cuida do significado e quem opera o armazenamento.
- **Plataforma**: provê infraestrutura e automação, não é dona do conteúdo.

**Dados como produto.** Um conjunto de dados publicado para consumo por outros é tratado como produto: tem dono (o "dono do produto de dados"), consumidores tratados como clientes, metas de qualidade e frescor declaradas, interface estável e documentação. O produto de dados engloba código (pipelines, APIs de acesso, regras de política), dados e metadados, e a infraestrutura em que roda. A responsabilidade pela qualidade sobe para perto da origem, onde o contexto existe.

**Propriedade por domínio.** Em vez de uma equipe central de dados responsável por tudo, o dado analítico pertence ao domínio de negócio que o gera, alinhado ao contexto delimitado do domínio. Conjuntos alinhados à origem registram fatos do negócio perto de onde ocorrem; conjuntos alinhados ao consumo são derivados e regeneráveis a partir deles.

**Governança federada computacional.** Um conselho com representantes dos domínios e da plataforma define poucas regras globais (identificadores compartilhados, modelagem de qualidade e de nível de serviço, convenções de metadados, políticas de acesso) e a plataforma as impõe por automação. Domínios decidem o restante, como seu modelo interno. A alternativa é governança **central**: uma equipe define e aplica tudo.

**Ciclo de vida de um conjunto de dados:** proposto, publicado (com metadados mínimos), certificado, em uso, depreciado (com aviso e prazo), aposentado (removido do catálogo e do armazenamento). Retenção e eliminação de dados pessoais ficam em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/); aqui trata-se do ciclo de vida do ativo como produto.

**Fronteiras deste tópico.** Qualidade (dimensões, verificações): [Qualidade de dados](./16-qualidade-de-dados.md). Contratos entre produtor e consumidor: [Contratos de dados](./19-contratos-de-dados.md). Linhagem: [Linhagem de dados](./20-linhagem-de-dados.md). Inventário e classificação de dados pessoais, retenção e direitos do titular: [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/). Autorização e controle de acesso: [identidade e acesso](../identidade-e-acesso/). Topologia de times e lei de Conway: [sociotecnico](../sociotecnico/). Catálogo de serviços e governança de APIs: [APIs e contratos](../apis-e-contratos/). Este tópico apenas registra como esses elementos aparecem como metadados no catálogo.

## Regras

1. **DEVE** exigir um conjunto mínimo de metadados para publicar qualquer conjunto de dados consumível por terceiros: identificador estável, nome, descrição de negócio, dono (unidade e pessoa ou papel), responsável técnico, domínio, esquema com descrição por coluna, classificação de sensibilidade, frescor esperado e canal de contato. Porque: sem esse piso, o catálogo vira lista de nomes sem confiança.
2. **DEVE** bloquear a publicação (ou a promoção para a camada curada) quando faltar metadado obrigatório, verificando isso na esteira de entrega. Porque: preencher depois não acontece; a barreira na entrada é a única que escala.
3. **DEVE** alimentar o catálogo por extração automática (crawl agendado de armazenamentos, orquestrador, motor de consulta, ferramentas de BI) e por emissão de eventos pelos próprios pipelines, mantendo preenchimento humano só para o que máquinas não inferem (definição de negócio, dono, certificação). Porque: catálogo mantido só à mão desatualiza em semanas.
4. **DEVE** tratar metadado técnico e operacional como derivado: nunca editável à mão no catálogo, sempre sobrescrito pela fonte. Porque: edição manual de fato derivado cria divergência silenciosa.
5. **DEVE** guardar metadados de negócio (descrições, termos, dono, classificação) em arquivos versionados junto ao código que define o conjunto de dados, revisados por pull request, e sincronizá-los ao catálogo. Porque: documentação que viaja com o código muda quando o código muda e tem histórico e revisão.
6. **DEVE** atribuir a todo ativo publicado um dono que seja uma unidade (time) com papel resolvível para uma pessoa no diretório; nunca só uma pessoa, nunca só um nome de equipe. Porque: propriedade difusa é ausência de propriedade, e pessoa sozinha sai.
7. **DEVE** cobrar propriedade por mecanismos, não por apelo: verificar periodicamente que o dono ainda existe no diretório de pessoas, reatribuir automaticamente ou escalar quando o dono sai, e incluir o dono nos alertas de qualidade e frescor do ativo. Porque: donos saem, times são reorganizados, e o campo "dono" apodrece.
8. **DEVE** definir níveis de certificação explícitos e critérios verificáveis para cada nível (por exemplo: bruto/sem garantia, publicado, certificado), e exibir o nível na busca. Porque: o consumidor precisa distinguir o que é confiável do que é experimento.
9. **DEVE** conceder certificação só quando os critérios forem atendidos por evidência (dono, descrição completa, verificações de qualidade passando, contrato declarado, SLO de frescor medido) e revogá-la automaticamente quando a evidência falhar. Porque: selo estático vira mentira.
10. **DEVE** manter um glossário de negócio com definições únicas, responsável por termo e fluxo de revisão e aprovação, e ligar termos às colunas e aos conjuntos de dados. Porque: sem vocabulário controlado, a mesma métrica é definida de formas conflitantes.
11. **DEVE** tratar a mudança incompatível e a depreciação como evento publicado: marcar o ativo como depreciado no catálogo, informar consumidores conhecidos (a partir da linhagem e do uso), dar prazo e sucessor, e só então aposentar. Porque: remoção silenciosa quebra consumidores que ninguém sabia que existiam.
12. **DEVE** expor, por ativo, quem o consome e com que frequência (metadado social e de uso). Porque: é o que permite decidir depreciação e priorizar qualidade.
13. **DEVERIA** modelar metadados como facetas independentes por ativo (propriedade, documentação, esquema, etiquetas, qualidade), cada uma com fonte e dono próprios, e com versão e histórico de alterações. Porque: reduz conflito de escrita entre fontes e dá trilha de auditoria.
14. **DEVERIA** tornar cada produto de dados endereçável por um identificador único e estável, resolúvel a partir do catálogo, independente da localização física. Porque: permite mover armazenamento sem quebrar referências.
15. **DEVERIA** declarar SLOs do produto (frescor, completude, disponibilidade) como metadados lidos por máquina e medidos de fato. Porque: confiança passa a ser verificável.
16. **DEVERIA** incluir amostra de dados e exemplos de uso na documentação do ativo quando a política de sensibilidade permitir. Porque: reduz o tempo para entender.
17. **DEVERIA** medir a saúde do catálogo: percentual de ativos com dono, com descrição, com certificação, com documentação revisada nos últimos N dias, e tempo médio de resposta a perguntas. Porque: o que não se mede não se cobra.
18. **DEVERIA** automatizar a imposição de políticas globais (classificação obrigatória, formato de identificadores, convenções de nome) na plataforma, deixando o conselho federado só com a definição. Porque: política manual não escala entre domínios.
19. **EVITAR** catálogo como projeto de "migração única de documentação". Porque: sem alimentação contínua e donos, é obsoleto no dia seguinte.
20. **EVITAR** campos de texto livre para o que precisa ser consultável (domínio, sensibilidade, nível de certificação). Porque: sem vocabulário controlado a busca e a política não funcionam.
21. **EVITAR** que o catálogo seja a fonte única da verdade para o que o código ou a plataforma já sabem; o catálogo agrega e expõe. Porque: duas fontes de verdade divergem.
22. **EVITAR** tratar toda tabela como produto de dados. Porque: produto exige dono, SLO e suporte; ativos intermediários e experimentais ficam privados ao domínio e marcados como tal.
23. **EVITAR** colocar dados sensíveis dentro do próprio catálogo (amostras, valores). Porque: o catálogo é amplamente legível; o acesso aos dados em si segue [identidade e acesso](../identidade-e-acesso/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há poucas fontes, uma equipe de dados e poucos consumidores | Governança central com dono nomeado por ativo | Avalie federação por domínio |
| Muitos domínios autônomos, fila na equipe central, perda de contexto de negócio | Propriedade por domínio, plataforma de autosserviço e governança federada | Mantenha o modelo central e corrija a fila com automação |
| Domínios sem maturidade para operar dados (sem engenheiros, sem dono de produto) | Modelo central com embaixadores por domínio, migrando por etapas | Entregue a propriedade total ao domínio |
| Metadado técnico (esquema, volume, frescor) | Extrair automaticamente, não editável | Nunca digitar à mão |
| Metadado de negócio (descrição, termo, dono) | Versionar junto ao código e sincronizar ao catálogo | Edição no catálogo, com revisão e trilha, só para ativos sem repositório |
| Ativos de fontes variadas e sistemas que emitem eventos de execução | Combinar crawl agendado (cobertura ampla) com emissão pelos pipelines (tempo real) | Só crawl se houver poucos produtores |
| Conjunto usado só dentro do domínio e experimental | Marcar como não certificado e privado | Promover só se houver consumidor externo e dono |
| Conjunto com consumidores externos e SLO | Certificar com critérios verificáveis | Mantenha como "publicado" sem selo |
| Dono saiu da empresa ou mudou de função | Reatribuir ao gestor ou à unidade, notificar, e bloquear certificação até confirmação | Marcar como órfão e depreciar após prazo |
| Ativo sem consumo medido por N dias | Candidato à depreciação com aviso e prazo | Mantenha e revise o dono |
| Descrição vazia ou termo de glossário conflitante | Barrar a promoção e abrir tarefa ao responsável | Aceitar só em ambiente de exploração |
| Escolha entre catálogo comprado, de código aberto ou próprio | Prefira o que expõe API, aceita metadados por eventos e importa de fontes padrão | Evite ferramentas fechadas sem API de leitura e escrita |

> Nota (posição minoritária): parte da prática de gestão de dados (corpos de conhecimento tradicionais) trata governança como função central com comitê e papéis de custódia, e vê federação como risco de fragmentação; a abordagem de propriedade por domínio é a dominante em arquiteturas modernas de escala, mas pressupõe maturidade de plataforma e padrões globais mínimos. Adote a federada quando houver muitos domínios e plataforma de autosserviço; a central continua válida para organizações pequenas ou muito regulamentadas.

> Nota (posição minoritária): a fonte de pesquisa sobre catálogos em escala indica que, ao rastrear bilhões de conjuntos, a extração pós-fato com inferência é o único caminho viável, e que anotação humana complementa. Outras abordagens priorizam cadastro prévio obrigatório. A regra aqui combina: extração contínua para o técnico, declaração versionada e obrigatória na publicação para o de negócio.

## Checklist

**Ao planejar**

- [ ] Lista de metadados obrigatórios por nível (publicado, certificado) definida e verificável por máquina.
- [ ] Fontes de extração automática mapeadas (armazenamento, orquestrador, BI, eventos) e frequência de crawl.
- [ ] Local de versionamento dos metadados de negócio junto ao código definido, e processo de sincronização ao catálogo.
- [ ] Papéis definidos: dono, responsável técnico, conselho de governança, plataforma.
- [ ] Níveis de certificação e critérios de entrada e perda de selo escritos.
- [ ] Glossário inicial dos termos de maior impacto, com responsável por termo.
- [ ] Modelo de governança escolhido (central, federada, híbrida) com justificativa registrada.
- [ ] Política de depreciação: aviso, prazo, sucessor, quem aprova.
- [ ] Métricas de saúde do catálogo e meta (cobertura de donos e descrições).
- [ ] Classificação de sensibilidade e o que nunca vai ao catálogo (valores, amostras sensíveis).

**Ao revisar**

- [ ] Todo ativo publicado tem dono resolvível e responsável técnico.
- [ ] Nenhum metadado derivado é editado à mão.
- [ ] A esteira falha quando falta descrição, dono ou classificação.
- [ ] Selos de certificação têm evidência e expiram quando a evidência falha.
- [ ] Ativos órfãos, sem consumo ou sem descrição têm tarefa e prazo.
- [ ] Depreciações anteriores avisaram os consumidores identificados pela linhagem.
- [ ] Termos do glossário têm definição única e estão ligados a colunas.
- [ ] O catálogo é atualizado sem intervenção humana para o que é técnico e operacional.
- [ ] Políticas globais são impostas por automação, não por conferência manual.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Catálogo com milhares de ativos e descrição vazia na maioria | Barrar publicação sem descrição, priorizar ativos mais consumidos, medir cobertura |
| Campo "dono" aponta para "dados" ou para pessoa que saiu | Dono resolvido no diretório, verificação periódica, reatribuição automática |
| Catálogo preenchido num mutirão e abandonado | Extração contínua e metadados no repositório, com revisão |
| Todas as tabelas "certificadas" | Critérios verificáveis, expiração automática, poucas certificações reais |
| Mesma métrica com três definições em dashboards diferentes | Glossário com termo único, ligado às colunas e à camada semântica |
| Equipe central de dados com fila de pedidos de meses | Propriedade por domínio com plataforma de autosserviço |
| "Dado como produto" sem SLO, dono de produto ou suporte | Declarar SLO, dono e canal de suporte, ou rebaixar a ativo interno |
| Remoção de tabela sem aviso quebra relatórios de outros times | Depreciação em estágios usando linhagem e uso medido |
| Governança federada sem padrões globais: cada domínio usa identificadores e convenções próprios | Conselho define o mínimo global (identificadores, SLO, classificação) e a plataforma impõe |
| Governança central que dita modelo interno de cada domínio | Restringir o global ao necessário para interoperar |
| Dados sensíveis copiados como amostra no catálogo | Remover amostras, aplicar mascaramento, controlar acesso no catálogo |
| Documentação em ferramenta de wiki separada do código, divergente | Mover para o repositório e sincronizar |
| Várias fontes escrevendo o mesmo campo e sobrescrevendo-se | Facetas independentes, fonte única por faceta |

## Exemplo agnóstico

Metadado de negócio versionado junto ao código do conjunto de dados (arquivo `dataset.meta` no repositório do domínio):

```yaml
dataset: pedidos.itens_faturados
dominio: vendas
dono:
  unidade: vendas-faturamento
  pessoa: papel:lider-tecnico-faturamento   # resolvido no diretório de pessoas
responsavel_tecnico: papel:engenheiro-dados-vendas
descricao: "Um registro por item faturado. Fato do negócio, fonte: sistema de faturamento."
sensibilidade: interna
certificacao: publicado            # certificado só com evidência
slo:
  frescor_max: "2h"
  completude_min: 0.995
contrato: ../contratos/itens_faturados.v2
colunas:
  - nome: valor_liquido
    termo_glossario: receita-liquida
    descricao: "Valor após descontos e antes de impostos, em moeda do pedido."
  - nome: id_cliente
    termo_glossario: cliente
    sensibilidade: pessoal
depreciacao: null                  # ou {data: ..., sucessor: ..., motivo: ...}
```

Verificação na esteira (pseudocódigo):

```text
para cada dataset.meta alterado:
  exigir campos obrigatórios (dono, descricao, dominio, sensibilidade, slo)
  exigir descricao em toda coluna
  exigir que dono resolva no diretorio de pessoas
  exigir termo_glossario existente quando informado
  se certificacao == certificado:
      exigir verificacoes_de_qualidade == passando nos ultimos N dias
      exigir contrato presente e versionado
  falhar a publicacao se qualquer exigencia falhar
sincronizar metadados de negócio com o catálogo (faceta "negócio")
```

Faceta técnica e operacional (extraída automaticamente, sem edição manual):

```text
a cada hora, por ativo:
  esquema, volume, particoes <- armazenamento
  ultima_carga, duracao, falhas <- orquestrador
  consumidores, consultas_por_dia <- log de consultas e BI
  resultado_qualidade <- verificacoes de qualidade
rebaixar certificacao se frescor > slo.frescor_max por mais de K ciclos
```

Fluxo de depreciação:

```text
marcar dataset como depreciado com data, sucessor e motivo
listar consumidores (linhagem + uso) e notificar donos
período de convivência: manter ambos, mostrar aviso na busca
ao fim do prazo: se consumo == 0, aposentar; senão, escalar ao dono
```

## Referências

**Livros**

- Zhamak Dehghani, *Data Mesh: Delivering Data-Driven Value at Scale*, caps. 1 (princípios), 2 (propriedade por domínio), 3 (dados como produto) e 5 a 6 (plataforma e governança federada computacional) — https://www.google.com/books/feeds/volumes?q=isbn:9781492092391 — embasa: existência e tese do livro; o conteúdo dos capítulos não foi lido (não aberto: citado por conhecimento consolidado), e as regras sobre dados como produto, domínio e governança federada estão confirmadas pelos dois artigos do autor abaixo.
- DAMA International, *DAMA-DMBOK: Data Management Body of Knowledge*, 2ª ed., caps. de Governança de Dados e Gestão de Metadados — https://dama.org/learning-resources/dama-data-management-body-of-knowledge-dmbok/ — embasa: página oficial abriu apenas a descrição geral (framework independente de fornecedor, com governança de dados e papéis); a visão de governança central e a divisão de papéis (dono, custódio) vêm de conhecimento consolidado, não aberto.

**Artigos/papers**

- Alon Halevy et al., *Goods: Organizing Google's Datasets*, SIGMOD 2016 — https://research.google/pubs/goods-organizing-googles-datasets/ — embasa: catálogo construído por rastreamento e inferência de metadados (donos, esquemas, proveniência, similaridade) em escala, com anotação humana complementar.

**Blogs**

- Zhamak Dehghani, *Data Mesh Principles and Logical Architecture*, martinfowler.com — https://martinfowler.com/articles/data-mesh-principles.html — embasa: quatro princípios, produto de dados como código mais dados e metadados mais infraestrutura, governança federada computacional, regras globais mínimas e automação de políticas.
- Zhamak Dehghani, *How to Move Beyond a Monolithic Data Lake to a Distributed Data Mesh*, martinfowler.com — https://martinfowler.com/articles/data-monolith-to-mesh.html — embasa: problemas do lago central (gargalo, perda de contexto), propriedade por domínio, características do produto (descobrível, endereçável, confiável, autodescritivo, interoperável, seguro), dono de produto de dados e catálogo central de registro.

**Sites/guias de referência**

- Documentação do DataHub, modelo de metadados — https://docs.datahub.com/docs/metadata-modeling/metadata-model — embasa: entidades com identificador estável e facetas independentes (propriedade, etiquetas, termos de glossário) como menor unidade de escrita.
- Documentação do DataHub, ingestão de metadados — https://docs.datahub.com/docs/metadata-ingestion/ — embasa: ingestão por extração agendada (pull) e por emissão a partir de código (push).
- Documentação do OpenMetadata, glossário — https://docs.open-metadata.org/latest/how-to-guides/data-governance/glossary — embasa: glossário como vocabulário controlado estruturado em hierarquia, termos aplicáveis como etiquetas a ativos e fluxo de revisão e aprovação.
- Documentação do OpenMetadata, padrão de metadados — https://docs.open-metadata.org/latest/main-concepts/metadata-standard — embasa: padrão de metadados baseado em esquemas e orientado a API, com eventos e operações em lote.
