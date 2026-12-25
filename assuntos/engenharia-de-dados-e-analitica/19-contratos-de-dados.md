---
assunto: engenharia-de-dados-e-analitica
topico: contratos-de-dados
resumo: "Contrato de dados é o acordo versionado e verificável entre quem produz e quem consome um conjunto de dados: schema, semântica, garantias, dono e regras de mudança, imposto na origem."
quando_ler: "ao expor um conjunto de dados para outros times, ao ligar a analítica a um banco operacional, ao definir como evoluir ou depreciar um dataset, ou ao investigar quebras de pipeline causadas por mudança a montante"
relacionados: [engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/18-testes-de-pipelines-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/21-catalogo-metadados-e-propriedade-de-dados, engenharia-de-dados-e-analitica/02-ingestao-de-dados, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, apis-e-contratos, testes-e-qualidade, banco-de-dados]
---
# Contratos de dados entre produtores e consumidores

## Conceitos

**Contrato de dados**: acordo explícito, legível por máquina e versionado, entre o produtor de um conjunto de dados e seus consumidores. Descreve o que o conjunto contém, que garantias oferece, quem responde por ele e como pode mudar. É o equivalente, para dados analíticos, do contrato de uma API: o conjunto de dados é uma interface pública, não um subproduto interno.

**Problema que resolve.** Sem contrato, a analítica lê tabelas e eventos do sistema operacional por acoplamento implícito. O time dono do sistema renomeia uma coluna, altera um tipo ou muda o significado de um status; a esteira de dados quebra, ou pior, continua rodando com números errados. Quem sofre (consumidor) não decidiu a mudança; quem decidiu (produtor) não sabe quem depende. O contrato move a responsabilidade pela qualidade para a origem e torna a dependência visível.

**Conteúdo de um contrato** (além do schema):

| Bloco | O que registra |
|---|---|
| Identificação | nome, versão, estado do ciclo de vida (proposto, ativo, depreciado, aposentado), domínio, produto de dados |
| Schema | campos, tipos, obrigatoriedade, chaves, granularidade (o que uma linha representa), unicidade |
| Semântica | significado de negócio de cada campo, unidades, fuso, valores válidos, definição autoritativa dos termos |
| Qualidade | regras verificáveis (completude, unicidade, validade, consistência, integridade referencial, volume) com severidade e dimensão |
| Níveis de serviço | atualidade (freshness), frequência de entrega, latência, horário de disponibilidade, retenção, fim de suporte |
| Propriedade | time dono, contato de suporte, canal de comunicação, aprovadores de acesso |
| Classificação e uso | sensibilidade por campo (pública, interna, confidencial, pessoal), finalidade permitida, elementos críticos |
| Termos de mudança | política de compatibilidade, prazo de aviso, regra de depreciação |
| Servidores/localização | onde o conjunto é publicado, em que formato |

**Contrato versus schema.** Schema descreve estrutura. Contrato inclui estrutura, significado, garantias, dono e política de mudança. Schema compatível não garante dado correto: o campo continua `inteiro`, mas passou a vir em centavos em vez de reais. Por isso a semântica e as regras de qualidade fazem parte do contrato.

**Quem escreve o contrato.** Posição dominante: o produtor é dono e responde pelo contrato, mas o redige em conversa com consumidores conhecidos (interface definida junto aos usuários). Variante: contrato dirigido pelo consumidor, em que cada consumidor publica expectativas executáveis sobre o que lê e o produtor as reexecuta a cada mudança.

**Camada de contrato como fronteira.** O contrato se aplica a uma interface deliberada, não à tabela operacional crua. O desenho recomendado separa três coisas: modelo interno do sistema operacional (livre para mudar), interface publicada (sujeita a contrato) e modelos analíticos derivados (de responsabilidade do time analítico). Ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md) e [ingestão](./02-ingestao-de-dados.md).

**Relação com tópicos vizinhos.** Contratos de eventos e compatibilidade de schema de mensagens pertencem a [apis-e-contratos](../apis-e-contratos/); técnica e ferramentas de teste de contrato a [testes-e-qualidade](../testes-e-qualidade/); migrations do banco operacional a [banco-de-dados](../banco-de-dados/INDICE.md). Este tópico trata do contrato do conjunto de dados como produto. Verificações de qualidade estão em [qualidade de dados](./16-qualidade-de-dados.md), detecção de incidentes em [observabilidade](./17-observabilidade-de-dados.md), impacto de mudança em [linhagem](./20-linhagem-de-dados.md) e propriedade em [catálogo e propriedade](./21-catalogo-metadados-e-propriedade-de-dados.md).

## Regras

1. **DEVE** tratar todo conjunto de dados consumido por outro time como produto com contrato. Porque: dependência não declarada vira quebra silenciosa.
2. **DEVE** declarar dono e canal de suporte em cada contrato. O dono é uma unidade (time) com papel resolvível para uma pessoa no diretório; nunca só uma pessoa, nunca só um nome de equipe ([21](./21-catalogo-metadados-e-propriedade-de-dados.md)). Porque: sem dono, ninguém responde pela quebra nem aprova a mudança.
3. **DEVE** incluir no contrato schema, semântica, chaves, granularidade, qualidade, atualidade, classificação e política de mudança. Porque: schema isolado não protege contra mudança de significado.
4. **DEVE** guardar o contrato em arquivo versionado no repositório do produtor, revisado por pull request. Porque: o contrato muda junto com o código que o cumpre e precisa de histórico e revisão.
5. **DEVE** definir granularidade explicitamente ("uma linha por pedido por versão") e a chave que a identifica. Porque: granularidade ambígua causa junções que duplicam linhas.
6. **DEVE** impor o contrato no produtor, na esteira de mudança, antes da implantação: o build falha se a mudança for incompatível com a versão vigente. Porque: detectar no consumidor é detectar tarde, depois do dano.
7. **DEVE** validar em tempo de execução, na publicação, que os dados efetivos cumprem o contrato (tipos, obrigatórios, regras de qualidade). Porque: verificação estática do schema não pega dado inválido nem atraso.
8. **DEVE** classificar como incompatível: remover campo, renomear campo, mudar tipo, tornar opcional um campo sempre preenchido, ampliar o domínio de valores (salvo enumeração declarada aberta) ou estreitá-lo, afrouxar ou remover regra de qualidade ou nível de serviço, mudar significado, unidade, granularidade ou chave. Tornar obrigatório um opcional só é incompatível se o histórico já publicado tem linhas sem o valor. Porque: conjunto de dados é **saída**, e quem lê depende do que era garantido: valor novo cai fora da ramificação dele, e filtro por valor retirado passa a devolver zero linhas ([compatibilidade de contratos](../apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md)).
9. **DEVE** tratar mudança de semântica como incompatível mesmo quando o schema não muda, e exigir nova versão major. Porque: a ferramenta não detecta, então o processo de revisão deve.
10. **DEVE** versionar com versão major para mudança incompatível; mudança compatível (campo opcional novo) mantém a major. Porque: o número informa o risco ao consumidor.
11. **DEVE** manter a versão anterior publicada em paralelo durante a janela de migração, com data de fim de suporte declarada. Porque: consumidores desconhecidos precisam de tempo e de aviso.
12. **DEVE** depreciar com aviso: marcar estado `depreciado`, informar sucessor e prazo, notificar consumidores conhecidos e medir uso da versão antiga antes de desligar. Porque: desligar sem medir uso reproduz a quebra silenciosa.
13. **DEVE** isolar o consumidor analítico do modelo interno do banco operacional por uma interface publicada (visão, tabela de saída, evento de domínio ou extração mapeada) e não por leitura direta das tabelas internas. Porque: o time operacional precisa poder refatorar o modelo interno sem coordenar com a analítica.
14. **DEVE** usar apenas mudanças aditivas e compatíveis em contratos vigentes e reservar quebra para nova major. Porque: evolução compatível é o único caminho que não exige coordenação com consumidores desconhecidos.
15. **DEVERIA** publicar o contrato no catálogo, ligado a linhagem e a consumidores conhecidos. Porque: sem registro de consumidores não há como avaliar impacto nem notificar.
16. **DEVERIA** ter regras de qualidade com severidade: violação grave bloqueia a publicação e envia o lote para [quarentena](./16-qualidade-de-dados.md); violação leve alerta. Porque: nem toda regra justifica parar a esteira.
17. **DEVERIA** gerar a partir do contrato os artefatos que dependem dele (esquema físico, testes de qualidade, documentação, estruturas de código). Porque: duas fontes de verdade divergem.
18. **DEVERIA** medir os SLAs do contrato (atualidade, entrega no horário) e expô-los ao consumidor. Porque: garantia não medida é promessa vazia.
19. **DEVERIA** envolver consumidores no desenho inicial e coletar o que cada um realmente lê. Porque: contratos aderentes ao uso real permitem mudar o que ninguém usa.
20. **DEVERIA** incluir classificação de sensibilidade por campo e finalidade permitida. Porque: governança vira regra executável em vez de documento paralelo.
21. **EVITAR** contrato escrito por consumidor sobre tabelas internas do produtor sem o produtor aceitar a responsabilidade. Porque: sem aceite, o produtor não sabe que existe compromisso.
22. **EVITAR** contratos superespecificados que listam campos que o consumidor não lê. Porque: bloqueiam mudanças inofensivas.
23. **EVITAR** contratos de consumidores desativados permanecerem ativos. Porque: bloqueiam releases indefinidamente; exija expiração ou revisão periódica.
24. **EVITAR** contrato como documento estático em wiki. Porque: sem verificação automática, diverge da realidade em semanas.
25. **EVITAR** o modo de compatibilidade "qualquer mudança" salvo quando um único time é dono dos dois lados. Porque: transfere o risco inteiro para consumidores.
26. **EVITAR** certificar um conjunto "ouro" central como substituto do contrato por produto. Porque: o contrato é local ao domínio produtor e escala sem gargalo central.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conjunto de dados é consumido por outro time ou domínio | Escreva contrato e publique a interface | Dado privado do próprio time: use apenas testes de qualidade internos |
| Produtor é um sistema operacional com modelo interno instável | Exponha interface publicada (saída dedicada ou evento de domínio) coberta por contrato | Se só há extração direta de tabelas, contrato cobre a camada bruta e o time analítico absorve a mudança em camada tratada |
| Poucos consumidores conhecidos e o produtor os alcança | Contrato dirigido pelo produtor, validado com consumidores | Muitos ou anônimos: contrato do produtor com política de versão e leitor tolerante |
| Consumidores com necessidades distintas e identificáveis | Contratos dirigidos pelo consumidor, reexecutados na esteira do produtor | Contrato único do produtor |
| Mudança é aditiva (campo opcional novo) ou aperta garantia que os dados já cumprem | Publique como minor/patch, aviso informativo | Se remove, renomeia, muda tipo, significado, unidade ou granularidade, muda o domínio de valores ou afrouxa garantia: nova major |
| Nova major é necessária | Publique em paralelo, anuncie prazo, migre consumidores, depreque a antiga | Se impossível manter duas versões, negocie janela de corte com todos os consumidores listados |
| Dado violou regra de qualidade grave | Bloqueie publicação e quarente o lote | Regra leve: publique com alerta e registre |
| Consumidor não lê o campo que o produtor quer mudar | Mude com aviso curto, confirmando por medição de uso | Se o uso é desconhecido, trate como se fosse usado |
| Nenhum consumidor usa a versão depreciada após o prazo | Desligue e aposente o contrato | Se ainda há uso, estenda o prazo e contate o dono do consumidor |
| Time produtor e consumidor são o mesmo | Contrato leve, foco em qualidade e documentação | Times distintos: contrato completo |
| Requisito de latência baixa ou eventos | Contrato de dados cobre semântica e qualidade; compatibilidade de schema do evento vem de [apis-e-contratos](../apis-e-contratos/) | Lote: contrato cobre schema físico, atualidade e volume |

> Nota (posição minoritária): parte dos autores defende que o contrato deve ser dirigido pelo consumidor, com cada consumidor publicando suas expectativas executáveis e a esteira do produtor reexecutando todas elas. A vantagem é que mostra o uso real e libera campos que ninguém lê. Os limites: valida estrutura e não semântica, exige infraestrutura de intermediação, acopla pipelines de times distintos e não serve a consumidores anônimos. A posição dominante em dados é contrato dirigido pelo produtor, enriquecido com consumo conhecido.

> Nota (posição minoritária): alguns defendem que a verificação de compatibilidade feita só por um registro de schemas é suficiente. A leitura dominante é que é passiva e grossa: checa regras de evolução e não o uso real nem a semântica, e precisa ser ligada à esteira de mudança para barrar a publicação.

## Checklist

**Ao planejar**

- [ ] Quem são o produtor (time) e os consumidores conhecidos? Existe canal de suporte?
- [ ] O conjunto é interface publicada ou tabela interna exposta por acidente?
- [ ] Contrato lista schema, semântica, chave, granularidade, qualidade, atualidade, classificação, dono, política de mudança?
- [ ] Qual é a política de compatibilidade e o que conta como incompatível?
- [ ] Onde a verificação roda: na esteira de mudança do produtor e na publicação?
- [ ] Há plano de versão paralela, janela de migração e depreciação com aviso?
- [ ] O que acontece com dados que violam regras: bloqueio, quarentena, alerta?
- [ ] Como o uso real por consumidor será medido?
- [ ] O contrato está no repositório do produtor e registrado no catálogo?

**Ao revisar**

- [ ] A mudança proposta altera tipo, nome, unidade, significado, granularidade ou chave, deixa opcional o que era sempre preenchido, muda o domínio de valores ou afrouxa regra ou nível de serviço? Se sim, é major.
- [ ] A mudança de semântica foi comunicada mesmo sem mudar o schema?
- [ ] A verificação automática de compatibilidade falha em mudança incompatível?
- [ ] A versão antiga continua disponível até o fim de suporte declarado?
- [ ] Consumidores conhecidos foram notificados e o uso da versão antiga é medido?
- [ ] Mudança no modelo operacional está protegida por interface publicada, sem vazar para a analítica?
- [ ] Artefatos derivados (testes, esquema físico, documentação) foram regenerados a partir do contrato?
- [ ] Contratos de consumidores desativados foram removidos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pipeline analítica quebra após deploy do sistema operacional | Interface publicada com contrato e verificação de compatibilidade no deploy do produtor |
| Analítica lê tabelas internas do banco operacional diretamente | Camada de interface (saída dedicada, evento de domínio ou extração mapeada) e contrato sobre ela |
| Contrato é um schema sem semântica, dono ou SLA | Completar blocos: significado, qualidade, atualidade, dono, política de mudança |
| Contrato em wiki, sem verificação automática | Arquivo versionado, validado na esteira de mudança e na publicação |
| Campo renomeado ou "limpo" sem aviso | Adicionar o novo, manter o antigo depreciado, remover só após medição de uso e prazo |
| Mudança de unidade ou fuso sem mudar o schema | Tratar como major; incluir unidade e fuso no contrato |
| Versão antiga desligada sem saber quem usa | Medir uso, listar consumidores, prazo e aviso antes do corte |
| Contratos de consumidores mortos bloqueiam releases | Expiração e revisão periódica dos contratos |
| Contrato dirigido pelo consumidor com campos que ele nunca lê | Restringir expectativas ao subconjunto realmente usado |
| Dono é uma pessoa que saiu da empresa | Dono é um time com papel resolvível para uma pessoa; revisar propriedade a cada reorganização |
| Dados "ouro" certificados centralmente como única garantia | Contrato por produto, de responsabilidade do domínio produtor |
| Verificação só no consumidor | Mover a verificação para o produtor e manter a do consumidor como segunda barreira |
| Registro de schemas verde, mas dados errados | Complementar com regras de qualidade e semântica no contrato |
| Quebra "para frente" tratada como compatível | Definir explicitamente direção de compatibilidade (consumidores velhos leem dado novo?) |

## Exemplo agnóstico

Contrato, em formato declarativo neutro:

```yaml
contrato:
  nome: pedidos_confirmados
  versao: 2.1.0
  estado: ativo            # proposto | ativo | depreciado | aposentado
  dominio: vendas
  dono: time-vendas-dados
  suporte: canal-vendas-dados
  granularidade: "uma linha por pedido confirmado"
  chave: [id_pedido]
  schema:
    - campo: id_pedido
      tipo: texto
      obrigatorio: true
      descricao: "identificador único do pedido"
    - campo: valor_total
      tipo: decimal(18,2)
      unidade: "moeda local, em reais"
      obrigatorio: true
    - campo: id_cliente
      tipo: texto
      obrigatorio: true
      classificacao: pessoal
    - campo: confirmado_em
      tipo: instante_utc
      obrigatorio: true
  qualidade:
    - regra: unicidade(id_pedido)           severidade: bloqueante
    - regra: valor_total >= 0               severidade: bloqueante
    - regra: nulos(id_cliente) == 0         severidade: bloqueante   # o campo é obrigatório
    - regra: volume_diario entre 50% e 200% da média de 28 dias   severidade: alerta
  niveis_de_servico:
    atualidade_maxima: 2h
    disponivel_ate: "06:00 UTC"
    retencao: 5 anos
  mudanca:
    compativel: [campo_opcional_novo, regra_mais_estrita_que_o_historico_ja_cumpre]
    incompativel: [remover, renomear, mudar_tipo, mudar_unidade, mudar_significado,
                   mudar_granularidade, mudar_chave, obrigatorio_para_opcional, ampliar_dominio, estreitar_dominio,
                   afrouxar_regra, afrouxar_nivel_de_servico, regra_mais_estrita_que_o_historico_viola]
    aviso_minimo_para_depreciar: 90 dias
```

Verificação na esteira de mudança do produtor (pseudocódigo):

```
função verificar_mudanca(contrato_novo, contrato_vigente, consumidores):
  diferencas = comparar(contrato_vigente, contrato_novo)
  para cada d em diferencas:
    se d.tipo em contrato_vigente.mudanca.incompativel:
      se contrato_novo.versao.major == contrato_vigente.versao.major:
        falhar("mudança incompatível sem nova major", d)
      senão se contrato_vigente.estado != "depreciado" e não existe plano_de_migracao:
        falhar("major nova exige versão antiga em paralelo e prazo", d)
  para cada c em consumidores:                  # contratos dirigidos pelo consumidor, quando existirem
    se não executar(c.expectativas, contrato_novo):
      falhar("quebra o consumidor " + c.nome)
  aprovar()
```

Publicação com verificação de dados:

```
lote = extrair(origem)
resultado = executar_regras(contrato.qualidade, lote)
se resultado.tem_violacao_com(severidade = "bloqueia"):
  enviar_para_quarentena(lote); alertar(contrato.dono)
senão:
  publicar(lote, versao = contrato.versao); registrar_atualidade()
```

Depreciação:

```
1. publicar v3 em paralelo com v2
2. v2.estado = depreciado; v2.sucessor = v3; v2.fim_de_suporte = hoje + 90 dias
3. notificar consumidores listados e acompanhar leitura de v2 por consumidor
4. no prazo: se leitura de v2 == 0, aposentar; senão contatar quem ainda lê e estender
```

## Referências

**Livros**

- Andrew Jones, *Driving Data Quality with Data Contracts* (Packt, 2023), caps. 2 (Introducing Data Contracts), 4 (Bringing Data Consumers and Generators Closer Together), 6 (What Makes Up a Data Contract) e 10 (Data Contracts in Practice) — https://subscription.packtpub.com/book/data/9781837635009/pref/preflvl1sec03/what-this-book-covers — (não aberto: citado por conhecimento consolidado; sumário e partes do livro vistos apenas em resultado de busca) — embasa: contrato como interface entre produtor e consumidor, composição do contrato, monitoramento e imposição, adoção; confirmado pelas fontes abertas abaixo.
- Zhamak Dehghani, *Data Mesh*, cap. sobre dados como produto — (não aberto: citado por conhecimento consolidado) — embasa: propriedade por domínio e interface do produto de dados; confirmado pelo artigo aberto abaixo.

**Artigos/papers**

- Zhamak Dehghani, "Data Mesh Principles and Logical Architecture" — https://martinfowler.com/articles/data-mesh-principles.html — embasa: dados como produto, dono do domínio responsável pela qualidade, interface com esquema, metadados e SLOs, governança federada. Não trata de versionamento.

**Blogs**

- Nabin Debnath, "The Shift-Left Imperative: Implementing Data Contracts in CI/CD Pipeline" — https://dev.to/nabindebnath/the-shift-left-imperative-implementing-data-contracts-in-cicd-pipeline-40cl — embasa: contrato versionado no repositório do produtor, validação de compatibilidade com versão anterior no CI, falha de build para remoção de campo ou mudança de tipo, versão major para quebra. (blog de praticante, não norma)

**Sites/guias de referência**

- Bitol, *Open Data Contract Standard* — https://bitol-io.github.io/open-data-contract-standard/latest/ — embasa: seções do contrato (fundamentals, schema, qualidade, SLA, equipe, papéis, suporte, termos de infraestrutura), agnóstico de plataforma.
- Bitol, ODCS v3.0.2 — https://bitol-io.github.io/open-data-contract-standard/v3.0.2/ — embasa: campos de estado (proposto, ativo, depreciado, aposentado), classificação, elemento crítico, chave primária, regras de qualidade com dimensões e operadores, propriedades de SLA (latência, retenção, frequência, disponibilidade, fim de suporte), equipe e papéis.
- arc42 Quality Model, "Consumer-driven contracts" — https://quality.arc42.org/approaches/consumer-driven-contracts — embasa: contratos dirigidos pelo consumidor, reexecução na esteira do provedor, uso real revelado, limites (estrutura sem semântica, contratos de consumidores mortos, acoplamento).
- datacontract.com — https://datacontract.com/ — aberto, mas o corpo não foi recuperado; não embasa nenhuma regra.
