---
assunto: "arquitetura-e-estilos"
topico: "arquitetura-baseada-em-servicos-e-soa"
resumo: "Estilos distribuídos de granularidade grossa: poucos serviços de domínio com banco compartilhado ou particionado, e a SOA clássica com barramento central, com as lições que cada um deixou."
quando_ler: "ao decidir entre monolito, poucos serviços grandes e muitos serviços pequenos, ao herdar um sistema com barramento corporativo, ou ao desenhar o banco compartilhado entre serviços de domínio"
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, apis-e-contratos, integracao-e-legado, infraestrutura-e-runtime]
---
# Arquitetura baseada em serviços e SOA

## Conceitos

**Arquitetura baseada em serviços** é um estilo distribuído de granularidade grossa. Sua topologia típica tem três partes: uma interface de usuário implantada separadamente, um pequeno conjunto de **serviços de domínio** implantados separadamente (cada um dono de uma fatia coerente do negócio) e, geralmente, **um único banco** compartilhado por todos. A literatura de referência cita de 4 a 12 serviços por aplicação, com média em torno de 7; esse número é consequência do banco compartilhado, não uma meta. Normalmente há uma instância de cada serviço, com réplicas apenas por escalabilidade, tolerância a falhas ou vazão.

Pontos que definem o estilo:

- **Serviços grossos.** Cada serviço contém uma capacidade de negócio inteira, com sua própria estrutura interna (por exemplo, camadas ou subdomínios). Expõe uma fachada de API e esconde o resto.
- **Poucas chamadas entre serviços.** Cada requisição do usuário idealmente termina dentro de um serviço. Quando uma operação só lê ou agrega dados de vários serviços, a composição fica na interface, em uma camada de API ou em um gateway. Quando ela escreve em dois serviços, um deles é o dono do processo e aciona o outro por mensagem durável.
- **Transações locais.** Como um serviço é grosso, a maior parte das operações de negócio cabe em uma transação do banco do próprio serviço (atomicidade, consistência, isolamento e durabilidade), sem consistência eventual nem compensações.
- **Variantes.** (a) Várias interfaces (web, móvel, interna) sobre os mesmos serviços. (b) Camada de API entre interfaces e serviços. (c) Banco dividido, até um por serviço, desde que nenhum outro serviço precise dos mesmos dados.
- **Posição.** É o meio-termo pragmático entre o monolito (inclusive o [monolito modular](./07-monolito-modular.md)) e os [microsserviços](./09-microsservicos.md): ganha implantação independente por domínio, modularidade e isolamento parcial de falhas, mas paga bem menos complexidade operacional e de dados. Muitas fontes o descrevem como o estilo distribuído mais simples e barato de adotar.

**Arquitetura orientada a serviços (SOA) clássica** é um estilo da era de grandes integrações corporativas, cujo objetivo dominante era o **reuso** de lógica de negócio entre aplicações. Características:

- **Taxonomia em camadas de serviços.** *Serviços de negócio* (pontos de entrada abstratos, definem entradas e saídas, quase sem código, muitas vezes definidos por usuários de negócio); *serviços corporativos* (concretos, compartilhados pela empresa, blocos reutilizáveis, atômicos por domínio, como "criar cliente"); *serviços de aplicação* (de uso único, de uma aplicação e uma equipe, sem expectativa de reuso); *serviços de infraestrutura* (auditoria, segurança, registro de logs, monitoramento).
- **Barramento corporativo (ESB) como mecanismo de orquestração.** Intermediário central por onde passam todas as chamadas, inclusive internas. Roteia, transforma mensagens e protocolos, enriquece dados, define relações entre serviços e fronteiras transacionais, integra código próprio com sistemas legados e pacotes.
- **Reuso máximo ("compartilhar o máximo possível").** Um serviço corporativo de cliente ou de pedido concentra regra que, de outro modo, se duplicaria entre aplicações.
- **Propriedade dividida por tipo de serviço.** Usuários de negócio, equipe de serviços compartilhados, equipes de aplicação e equipe de infraestrutura ou middleware. Mudar algo exige coordenar vários donos.
- **Princípios de orientação a serviços** (formulação clássica de Erl): contrato padronizado, baixo acoplamento, abstração, reusabilidade, autonomia, ausência de estado, descobribilidade e composabilidade.

**Por que a SOA falhou onde falhou.** O barramento concentrava inteligência (roteamento, transformação, regra, coreografia) em um componente central de produto, controlado por uma equipe central. Isso o tornou gargalo técnico (todo tráfego passa por ele, define transações, acumula transformações que ninguém mais entende) e organizacional (a equipe dona vira fila de aprovação e centro de poder, efeito previsível pela lei de Conway). Já o reuso, buscado a qualquer custo, empurrou conceitos de domínio para serviços canônicos compartilhados: o serviço de "cliente" precisa conter os atributos de todas as divisões, qualquer mudança afeta todos os consumidores, e a alternativa (copiar um serviço quase igual) destrói o próprio reuso. Resultado: acoplamento alto, mudanças em onda, implantações coordenadas, testes amplos, projetos longos e caros com pouco valor entregue.

**Nota de vocabulário.** "SOA" nunca teve definição única. O termo cobriu pelo menos: expor software como serviços de rede; um conjunto de serviços de negócio com agregadores de interface por cima (o que hoje se parece com o estilo baseado em serviços); integração padronizada por um formato comum; e troca assíncrona de documentos. Ao ler um documento que diz "SOA", identifique qual dessas coisas ele quer dizer.

**Herança para os microsserviços.** Os microsserviços adotaram lições da SOA: extremidades inteligentes e canais simples (a lógica de negócio fica nos serviços; a conexão só transporta mensagens), leitor tolerante, protocolos simples no lugar de padrões centrais pesados, e governança descentralizada. Em vez de "compartilhar o máximo", passaram a "compartilhar o mínimo", com fronteiras definidas por contextos delimitados. Para o aprofundamento, veja [microsserviços](./09-microsservicos.md).

## Regras

1. **DEVE** dividir os serviços por domínio ou subdomínio de negócio, nunca por camada técnica (interface, regra, dados). Porque: serviços por camada exigem que toda mudança de negócio cruze todos eles.
2. **DEVE** manter poucos serviços (faixa de referência de 4 a 12) e vigiar o crescimento da contagem. Porque: com banco compartilhado, mais serviços elevam o custo de controle de mudanças e o risco de falhas encadeadas, e o estilo degenera para um monolito distribuído (veja [granularidade e monolito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md)).
3. **DEVE** tratar chamada serviço a serviço frequente como sinal de partição errada de domínio, não como prática normal. Porque: serviços que se chamam o tempo todo são um módulo só com latência de rede.
4. **DEVE** colocar roteamento e agregação de leitura na interface, em uma camada de API ou em um gateway fino, sem regra de negócio; fluxo que escreve em dois ou mais serviços pertence a um serviço dono do processo, que guarda o estado e emite os passos seguintes por saída transacional ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)). Porque: a camada fina não tem estado durável, então uma queda no meio deixa o fluxo pela metade e ninguém o retoma; e regra nela recria o barramento inteligente.
5. **DEVE** particionar logicamente o banco compartilhado em domínios de dados, um por serviço, com esquemas, prefixos ou objetos de acesso separados. Porque: quanto mais nítida a partição, mais modularidade sobrevive ao armazenamento comum.
6. **DEVE** permitir escrita em cada tabela de um único serviço (o dono do domínio de dados); outros serviços só leem por visão ou pela API do dono. Porque: escritores múltiplos tornam o banco o verdadeiro acoplador.
7. **DEVE** dividir bibliotecas de acesso a dados (entidades, repositórios) por domínio de dados, em vez de uma biblioteca global única. Porque: uma biblioteca global de entidades propaga qualquer mudança de tabela para todos os serviços; bibliotecas por domínio mostram quem é afetado.
8. **DEVE** controlar mudanças de esquema em processo explícito (migração versionada, revisão do dono do domínio, compatibilidade com a versão anterior do serviço). Porque: o banco é o ponto de acoplamento oculto, mesmo sem chamadas entre serviços.
9. **DEVERIA** separar fisicamente o banco apenas para os domínios de dados que nenhum outro serviço consulta. Porque: é a única separação que não reintroduz junções distribuídas nem consistência eventual.
10. **DEVERIA** manter a lógica de negócio dentro dos serviços e deixar a infraestrutura de comunicação só transportar e rotear mensagens (extremidades inteligentes, canais simples). Porque: lógica no meio do caminho cria gargalo, ponto único de falha e dependência de equipe central.
11. **DEVERIA** aceitar duplicação pequena e deliberada de código ou de conceitos entre serviços de domínios diferentes em vez de criar um serviço compartilhado canônico. Porque: reuso entre domínios eleva o acoplamento; cada contexto precisa do seu próprio modelo do mesmo conceito.
12. **DEVERIA** escalar, tornar elástico ou isolar falhas apenas nos serviços que precisarem, e promover a microsserviços só esses (veja [decomposição](./13-decomposicao-de-monolito-em-servicos.md)). Porque: serviços grossos limitam elasticidade e tolerância a falhas por serviço, e o estilo admite evolução parcial.
13. **EVITAR** um barramento ou camada intermediária que contenha regra de negócio, transformação complexa ou orquestração central de todo o tráfego. Porque: foi exatamente o que tornou a SOA clássica um gargalo.
14. **EVITAR** priorizar reuso entre serviços como objetivo arquitetural. Porque: cada ponto reutilizado vira dependência de muitos consumidores, e a mudança exige testes e implantações coordenados.
15. **EVITAR** serviço único que concentra a entidade canônica da empresa (por exemplo, "cliente" com atributos de todas as áreas). Porque: o modelo do conceito é diferente em cada contexto; o canônico acopla todos.
16. **EVITAR** compartilhar tabelas com escrita entre serviços para "resolver rápido". Porque: o acoplamento passa a ser invisível ao contrato e só aparece em produção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Domínios cabem em 4 a 12 fatias coerentes, equipes querem implantar por domínio e o orçamento operacional é modesto | Arquitetura baseada em serviços | Monolito modular, se não há necessidade de implantação independente |
| Basta modularidade interna e uma só implantação | [Monolito modular](./07-monolito-modular.md) | Serviços grossos, se partes distintas precisam de ciclos de implantação ou de escala diferentes |
| Partes específicas exigem elasticidade, escala ou disponibilidade independentes e há cultura de automação e operação | Extrair só essas partes como serviços menores (microsserviços) e manter o resto grosso | Manter serviços grossos |
| Necessita de transações fortes dentro do domínio (consistência imediata) | Serviços grossos com transação local no banco do serviço | Considerar saga e consistência eventual apenas se o domínio for dividido (veja [interação](./12-interacao-entre-servicos-orquestracao-e-coreografia.md)) |
| Operações frequentes atravessam serviços e geram chamadas em cadeia | Revisar fronteiras: fundir os serviços; compor leituras na camada de API; dar dono ao fluxo que escreve em vários | Manter a separação só se as chamadas forem raras |
| Muitos serviços precisam dos mesmos dados | Fixar um dono de escrita por tabela; leitura por visão, API do dono ou réplica de leitura | Fundir os serviços que compartilham demais as mesmas tabelas |
| Há legado pesado, protocolos heterogêneos e várias aplicações que precisam conversar | Mediação de integração na borda, limitada a roteamento e tradução de protocolo, sem regra de negócio (veja [integração e legado](../integracao-e-legado/)) | Chamadas diretas entre serviços com contratos explícitos ([apis e contratos](../apis-e-contratos/)) |
| A organização quer reuso corporativo de um componente | Biblioteca versionada ou serviço de infraestrutura sem regra de domínio (autenticação, auditoria) | Duplicar e deixar cada contexto evoluir |
| Poucos serviços grandes e muitos serviços pequenos igualmente plausíveis | Começar pelos poucos grandes e dividir quando um motivo mensurável aparecer (escala, ritmo de mudança, equipe) | Microsserviços desde o início só com fronteiras já claras e automação de entrega madura |
| Já existe barramento corporativo com lógica dentro | Remover a lógica do barramento por etapas, movendo-a para os serviços donos do domínio, e reduzir o barramento a transporte | Manter e congelar mudanças no barramento até haver orçamento para migrar |

> Nota (posição minoritária): parte dos autores rejeita a palavra "SOA" para os microsserviços e os trata como estilos opostos; a posição dominante os trata como "orientação a serviços bem feita", herdeiros da SOA com correções (extremidades inteligentes, governança descentralizada, sem reuso a qualquer custo). Outra divergência: o limite de serviços do estilo baseado em serviços aparece como "4 a 12" em umas fontes e "até cerca de 12" em outras; trate como heurística, não como regra rígida.

> Nota (posição minoritária): defensores da SOA com barramento argumentam que, em empresas grandes e heterogêneas, com muitos componentes compartilhados e integração com legado, a mediação central e o contrato desacoplado do barramento têm valor que os microsserviços não oferecem. A posição dominante os limita a esse contexto e recomenda manter o barramento sem regra de negócio.

## Checklist

**Ao planejar**

- [ ] Os candidatos a serviço correspondem a domínios de negócio, não a camadas técnicas.
- [ ] A contagem de serviços está dentro da faixa de referência e cada serviço tem dono e capacidade claros.
- [ ] Está definido onde fica a composição de leituras (interface, camada de API ou gateway), sem regra de domínio, e qual serviço é dono de cada fluxo que escreve em mais de um.
- [ ] O banco foi dividido em domínios de dados, com um dono de escrita por tabela.
- [ ] Há bibliotecas de acesso a dados por domínio, não uma global.
- [ ] Existe processo de mudança de esquema (versionado, revisado, compatível com a versão anterior).
- [ ] Há critério explícito para promover um serviço a serviços menores (escala, ritmo de mudança, equipe, disponibilidade).
- [ ] Não há serviço canônico compartilhado de entidade corporativa nem intermediário com regra de negócio.
- [ ] Cada serviço declara seu contrato e quem o consome.

**Ao revisar**

- [ ] Nenhum par de serviços se chama em cadeia como fluxo normal de requisição.
- [ ] Nenhuma tabela tem mais de um serviço escrevendo nela.
- [ ] Um serviço não lê tabelas de outro domínio de dados fora da visão ou API combinada.
- [ ] Mudanças recentes que atravessaram vários serviços foram poucas; se foram muitas, as fronteiras estão erradas.
- [ ] A contagem de serviços não cresceu sem decisão registrada.
- [ ] O intermediário de comunicação, se existe, só roteia e traduz protocolo.
- [ ] Duplicações entre serviços são deliberadas e registradas, não acidentais.
- [ ] Implantações de um serviço não exigem implantar outro em conjunto.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Intermediário central com regras de negócio, transformações e orquestração de todos os fluxos | Mover a regra para o serviço dono do domínio; reduzir o intermediário a transporte e tradução de protocolo |
| Equipe do intermediário é gargalo de aprovação para toda integração | Contratos entre serviços e propriedade descentralizada; plataforma como serviço de apoio, não como porteiro |
| Serviço canônico de "cliente" ou "produto" com atributos de todas as áreas | Cada contexto tem seu modelo; sincronizar só identificadores e eventos necessários |
| Mudança simples em um serviço exige mexer em vários consumidores e testar tudo | Reduzir reuso; separar o contrato por consumidor; fundir ou realinhar fronteiras |
| Biblioteca única de entidades usada por todos os serviços | Uma biblioteca por domínio de dados, versionada |
| Mais de um serviço escreve na mesma tabela | Eleger dono único; os demais usam API ou visão de leitura |
| Alteração de coluna quebra serviços alheios em produção | Esquema versionado, compatibilidade com a versão anterior, revisão pelo dono do domínio |
| Serviços se chamam em cadeia a cada requisição | Revisar partição; fundir; compor leituras na camada de API |
| Camada de API grava em dois serviços em sequência e "compensa" em memória se o segundo falhar | Dar o fluxo a um serviço dono, com pedido do segundo passo na mesma transação do primeiro |
| Contagem de serviços cresce sem critério ("só mais um") | Registrar decisão de granularidade; reavaliar com a heurística de coesão (o que muda junto fica junto) |
| Serviços por camada técnica (um de dados, um de regra, um de apresentação) | Refazer por domínio de negócio |
| Todo tráfego, inclusive interno, passa por um único ponto | Chamada direta entre serviços quando necessário; intermediário só nas bordas |
| Adotou-se microsserviços completos sem automação, observabilidade e equipes por serviço | Voltar a serviços grossos até que o custo operacional seja sustentável |
| Documento chama de "SOA" algo vago e cada equipe entende uma coisa | Nomear o que se quer (serviços de domínio, integração padronizada, mensageria assíncrona) |

## Exemplo agnóstico

Sistema de seguros com interface web e móvel, quatro serviços de domínio e um banco particionado logicamente.

```
Interface web  ─┐
Interface móvel ┼─> Camada de API (roteia, agrega respostas, sem regra de negócio)
                ┘      │
        ┌──────────────┼───────────────┬───────────────┐
        v              v               v               v
   Serviço         Serviço         Serviço         Serviço
   Cadastro        Apólices        Sinistros       Cobrança
   (domínio D1)    (domínio D2)    (domínio D3)    (domínio D4)
        │              │               │               │
        └──────────────┴───────┬───────┴───────────────┘
                               v
                  Banco único, particionado logicamente
```

Esquema neutro com dono de escrita por domínio de dados:

```
-- domínio de dados D1 (dono de escrita: serviço Cadastro)
SCHEMA d1_cadastro
  TABLE pessoa(id, nome, documento, ...)
  TABLE endereco(id, pessoa_id, ...)

-- domínio de dados D2 (dono de escrita: serviço Apólices)
SCHEMA d2_apolices
  TABLE apolice(id, pessoa_id, produto, vigencia_ini, vigencia_fim, ...)
  -- pessoa_id referencia pessoa sem chave estrangeira física entre domínios;
  -- a integridade é garantida na aplicação e por rotina de verificação

-- leitura entre domínios apenas por visão publicada pelo dono
VIEW d1_cadastro.v_pessoa_publica(id, nome)   -- Apólices tem apenas SELECT aqui

-- permissões
d1_cadastro: ESCRITA = serviço Cadastro; LEITURA = só via v_pessoa_publica
d2_apolices: ESCRITA = serviço Apólices; ...
```

Camadas de acesso:

```
biblioteca_dados_d1  (entidades e repositórios de D1; usada só por Cadastro)
biblioteca_dados_d2  (entidades e repositórios de D2; usada só por Apólices)
-- não existe biblioteca_dados_global
```

Fluxo de uma operação que escreve em dois domínios. Apólices é o dono do processo; a camada de API só roteia:

```
camada de API: emitirApolice(chaveIdempotencia, pessoaId, produto):
    retornar api.apolices.emitir(chaveIdempotencia, pessoaId, produto)

serviço Apólices: emitir(chave, pessoaId, produto):
    transação local (escreve só em d2_apolices):
        inserir pedido(chave única); se já existe, reverter e devolver a resposta gravada
        se pessoaId não está em d1_cadastro.v_pessoa_publica: resposta = recusada
        senão:
            apolice = criar(pessoaId, produto, situacao = EMITIDA_AGUARDANDO_COBRANCA)
            saida.registrar(AgendarParcelas{idMensagem, apolice.id, apolice.valor})
            resposta = apolice
        gravar resposta no pedido
    retornar resposta

serviço Cobrança: ao receber AgendarParcelas (pode chegar repetida):
    transação local (escreve só em d4_cobranca):
        inserir agendamento(apoliceId único); se já existe, repetir a resposta já dada
        gravar parcelas; saida.registrar(ParcelasAgendadas | AgendamentoRecusado(motivo))

serviço Apólices: ao receber a resposta, só se ainda EMITIDA_AGUARDANDO_COBRANCA:
    ParcelasAgendadas   -> ATIVA
    AgendamentoRecusado -> CANCELADA(motivo)
    sem resposta no prazo -> reenviar AgendarParcelas e alertar     // Cobrança repete a mesma resposta
// o banco é compartilhado, mas nenhum serviço escreve no domínio de dados do outro
// se todo fluxo cruza Apólices e Cobrança, revisar a fronteira entre os dois
```

Regra de promoção: se Cobrança precisar escalar de forma independente, extrai-se Cobrança como serviço menor com seu próprio banco, pois nenhum outro serviço consulta suas tabelas diretamente; os demais permanecem grossos.

## Referências

**Livros**

- Mark Richards e Neal Ford, *Fundamentals of Software Architecture* (capítulo sobre o estilo baseado em serviços, cap. 13 na 1ª edição; capítulo sobre SOA orientada a orquestração, cap. 17 na 2ª edição) — (não aberto: citado por conhecimento consolidado); apenas o trecho de busca da prévia pública foi aberto: https://www.google.com/books/feeds/volumes?q=%22service-based+architecture%22+%22federated+shared+libraries%22 — embasa: o acoplamento de um banco único e as bibliotecas compartilhadas federadas; a faixa de 4 a 12 serviços foi confirmada por notas de estudo abertas (abaixo).
- Thomas Erl, *Service-Oriented Architecture: Concepts, Technology, and Design* e *SOA Principles of Service Design* — (não aberto: citado por conhecimento consolidado); resumo dos princípios abertos em https://www.informit.com/articles/article.aspx?p=2755721 e https://en.wikipedia.org/wiki/Service-orientation_design_principles — embasa: os oito princípios de orientação a serviços (contrato padronizado, baixo acoplamento, abstração, reusabilidade, autonomia, ausência de estado, descobribilidade, composabilidade).
- Sam Newman, *Building Microservices* (2ª edição), cap. 1 — (não aberto: citado por conhecimento consolidado); resumo aberto: https://dev.to/dorneanu/book-summary-building-microservices-2nd-edition-2bm0 — embasa: banco compartilhado como acoplamento comum, microsserviços como forma de SOA.

**Artigos/papers**

- Mark Richards, *Microservices vs. Service-Oriented Architecture* (relatório O'Reilly, 2016), apresentação do autor com o mesmo conteúdo — https://www.slideshare.net/slideshow/microservicesvssoa/60796689 (lido apenas até cerca de 100.000 caracteres do texto) — embasa: taxonomia da SOA (serviços de negócio, corporativos, de aplicação e de infraestrutura), papel do ESB, orquestração central, reuso e acoplamento, propriedade dividida, comparação com microsserviços. Página de divulgação do relatório: https://www.redhat.com/es/engage/microservices-vs-service-oriented-architecture
- Shy Cohen, *Ontology and Taxonomy of Services in a Service-Oriented Architecture* (resumo arquivado) — https://learn.microsoft.com/en-us/archive/blogs/shycohen/ontology-and-taxonomy-of-services-in-a-service-oriented-architecture — embasa: existência de taxonomias alternativas de serviços (mensageria, utilitário, entidade, capacidade, atividade, processo).

**Blogs**

- James Lewis e Martin Fowler, *Microservices* — https://martinfowler.com/articles/microservices.html — embasa: extremidades inteligentes e canais simples, lições herdadas da SOA, ESB como lugar de lógica, gestão descentralizada de dados, granularidade grossa das APIs remotas, custos dos serviços distribuídos.
- Martin Fowler, *ServiceOrientedAmbiguity* — https://martinfowler.com/bliki/ServiceOrientedAmbiguity.html — embasa: os vários significados de "SOA", inclusive o que lembra o estilo baseado em serviços.
- Jim Webber, *Guerrilla SOA* (palestra, resumo) — https://www.infoq.com/presentations/webber-guerilla-soa — embasa: crítica do ESB como "verniz fino sobre uma bagunça existente" e preferência por inteligência fora da rede.
- Martin Fowler e Jim Webber, *SOA without ESB* (notícia sobre a palestra) — https://www.infoq.com/news/2008/06/soa-without-esb — embasa: ESB corporativo "grande demais", rede mais simples e extremidades mais inteligentes.
- Salvador (Microsoft UK ADC), *Design: SOA Taxonomy, an object oriented approach* — https://learn.microsoft.com/en-us/archive/blogs/ukadc/design-soa-taxonomy-an-object-oriented-approach — embasa: falta de organização de serviços como causa do abandono de iniciativas SOA.

**Sites/guias de referência**

- Notas de estudo sobre o estilo baseado em serviços — https://the-evise.github.io/fundamentals-of-software-architecture/chapter-14-service-based-architecture-style.html — embasa: topologia, serviços grossos, orquestração fora dos serviços, banco compartilhado e suas mitigações, bibliotecas por domínio, governança, quando usar (notas sobre o livro, não o texto do livro).
- Notas de estudo sobre arquitetura baseada em serviços — https://derekw.vercel.app/posts/architecture-service-based — embasa: variantes de topologia (várias interfaces, camada de API, banco dividido).
- Notas de estudo sobre a SOA orientada a orquestração — https://romerogabriel.github.io/mastering-software-architecture/arch_styles/orchestration_arch — embasa: contexto histórico, barramento como gargalo e força política, problema de reuso e acoplamento (exemplo do serviço canônico de cliente).
