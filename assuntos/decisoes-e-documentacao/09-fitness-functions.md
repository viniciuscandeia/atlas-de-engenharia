---
assunto: decisoes-e-documentacao
topico: fitness-functions
resumo: "Verificações objetivas e automatizadas de que o sistema preserva as características arquiteturais desejadas: como derivá-las, classificá-las, posicioná-las no ciclo de entrega e governá-las."
quando_ler: "ao transformar um atributo de qualidade ou uma decisão de arquitetura em verificação automática, ao introduzir regras em base legada ou ao ver verificações virando ruído"
relacionados: [decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura, planejamento-e-requisitos, design-de-codigo, testes-e-qualidade, observabilidade-e-operacao, entrega-continua, resiliencia-e-tolerancia-a-falhas]
---
# Fitness functions arquiteturais

## Conceitos

**Fitness function arquitetural** é qualquer mecanismo que avalia de forma objetiva a integridade de uma característica arquitetural, isto é, quão perto o sistema está de um objetivo arquitetural declarado. O termo vem de algoritmos genéticos, onde a função de aptidão define o que é "sucesso". Na arquitetura, ela torna explícito o que significa "adequado" e automatiza a resposta tanto quanto possível. Complementa os testes funcionais: estes verificam resultados de negócio; aquelas verificam propriedades como acoplamento, desempenho, segurança e operabilidade.

Uma fitness function pode ser um teste unitário, uma métrica de código, um teste de carga, um teste de contrato, um monitor em produção, um script de auditoria ou até uma revisão humana agendada. O que a define é o contrato: **entrada observável, critério objetivo, resultado binário ou comparável com limiar, execução repetível**. Uma "fitness function de sistema" é a coleção dessas verificações.

Por que existe: sem verificação, decisões arquiteturais viram prosa em documento e a arquitetura derrapa (erosão) a cada mudança local. A verificação automatizada transforma a decisão em guarda-corpo executável, tira o arquiteto do papel de fiscal e leva o feedback ao desenvolvedor no momento da mudança. Ver [arquitetura evolutiva](./08-arquitetura-evolutiva.md) (a função é o mecanismo de "mudança guiada") e [conformidade e erosão](./10-conformidade-e-erosao-arquitetural.md) (o problema que ela combate).

### Taxonomia

| Eixo | Lado A | Lado B |
|---|---|---|
| Escopo | **Atômica**: um aspecto, contexto único (ex.: regra de dependência entre módulos) | **Holística**: vários aspectos em contexto compartilhado (ex.: segurança combinada com escala; ausência de dados pessoais em logs de ponta a ponta) |
| Cadência | **Disparada**: roda por evento (commit, pipeline, implantação, execução manual local) | **Contínua**: roda ou observa o tempo todo (monitor de latência em produção) |
| Resultado | **Estática**: limiar fixo, passa ou falha | **Dinâmica**: o limiar depende de contexto (ex.: latência aceitável varia com a carga ou com a frescura exigida dos dados) |
| Execução | **Automatizada**: sem pessoa no laço | **Manual**: exige julgamento (exigência legal, revisão de modelo de ameaças) |
| Tempo | **Temporal**: disparada pelo calendário, não por mudança (ex.: lembrete periódico para checar atualizações de uma biblioteca criptográfica; validade máxima de uma auditoria) | |

Os quatro primeiros eixos são ortogonais: uma função é, ao mesmo tempo, atômica ou holística, disparada ou contínua etc. A categoria temporal aparece em parte das fontes como extensão (o livro a trata; resumos secundários nem sempre a listam).

### Mapa de exemplos por dimensão

| Dimensão | Exemplo de verificação | Natureza típica |
|---|---|---|
| Estrutura | Camada de apresentação não depende da camada de dados; sem ciclos entre módulos; módulos de domínio não importam infraestrutura | Atômica, disparada, estática |
| Convenções | Nomes e localização de tipos seguem o padrão; proibido uso de certo mecanismo interno fora de um pacote | Atômica, disparada |
| Complexidade e tamanho | Complexidade por função abaixo de N; tamanho de módulo abaixo de M; acoplamento aferente/eferente dentro de faixa | Atômica, disparada, estática (com catraca) |
| Desempenho | Orçamento de latência p95 por rota; tamanho máximo de artefato entregue ao cliente; transações concluídas em T com erro abaixo de X% | Atômica ou holística, disparada (teste) e contínua (monitor) |
| Segurança | Sem dependência com vulnerabilidade conhecida acima de severidade S; sem segredo em texto claro; somente bibliotecas aprovadas | Atômica, disparada |
| Licenças | Nenhuma dependência com licença fora da lista permitida | Atômica, disparada |
| Compatibilidade de contrato | Mudança de interface pública não quebra consumidores registrados | Atômica, disparada |
| Resiliência | Taxa de erro abaixo de 1% durante implantação; degradação controlada quando dependência cai | Holística, dinâmica |
| Observabilidade/operabilidade | Serviço emite métricas, logs estruturados e identificador de rastreio; existe runbook e verificação de saúde | Atômica, disparada |
| Conformidade | Logs sem dados pessoais; inventário de tipos de dados tratados; auditoria feita nos últimos 12 meses | Holística, temporal, parte manual |
| Custo | Custo por transação ou por locatário abaixo de limite; recursos ociosos sinalizados | Contínua, dinâmica |
| Processo/entrega | No máximo duas versões de distância entre homologação e produção; dois aprovadores antes de produção | Atômica, disparada |

Os temas que têm tópico próprio são apenas apontados: definição dos atributos e cenários em [planejamento e requisitos](../planejamento-e-requisitos/); métricas e análise estática como técnica em [design de código](../design-de-codigo/); testes de carga, de contrato e de mutação em [testes e qualidade](../testes-e-qualidade/); SLO e orçamento de erro em [observabilidade e operação](../observabilidade-e-operacao/); chaos engineering em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); estrutura do pipeline em [entrega contínua](../entrega-continua/).

## Regras

1. **DEVE** derivar cada função de um atributo de qualidade priorizado ou de uma decisão registrada, e referenciar a origem (identificador do atributo ou do registro de decisão) no próprio código da verificação. Porque: função sem origem não tem dono nem critério de remoção; ver [ADRs](./03-registros-de-decisao-de-arquitetura.md).
2. **DEVE** expressar o critério como métrica objetiva com limiar numérico ou predicado verificável, entendida por equipe e interessados. Porque: "o sistema deve ser rápido" não é executável; "p95 da rota X abaixo de 300 ms sob carga Y" é.
3. **DEVE** executar a função na menor etapa do ciclo em que ela já pode dar resposta confiável (local, integração, implantação ou produção). Porque: feedback tardio custa retrabalho e treina a equipe a contornar.
4. **DEVE** versionar a verificação junto com o código, no mesmo repositório e na mesma revisão que a decisão que ela protege. Porque: regra e arquitetura evoluem juntas; regra fora do repositório apodrece.
5. **DEVE** dar a cada função um responsável nomeado e um canal para contestá-la. Porque: verificação sem dono vira ruído e é desativada em silêncio.
6. **DEVE** produzir mensagem de falha que diga qual regra foi violada, onde, por que existe e como corrigir (link para a decisão). Porque: a falha é o principal momento de comunicação da arquitetura.
7. **DEVE** introduzir regra em base que já a viola por catraca (ratchet): registrar as violações existentes como linha de base versionada, falhar diante de violação nova e também de registro já corrigido que continua na linha de base, que só pode encolher. Porque: o gate verde desde o primeiro dia preserva a credibilidade e impede regressão enquanto o legado é pago; registro obsoleto na linha de base deixaria a violação corrigida voltar sem falha.
8. **DEVE** tratar exceções como dado explícito: lista versionada com motivo, responsável e data de expiração. Porque: exceção sem prazo é desativação permanente disfarçada.
9. **DEVE** garantir que a função consegue falhar: manter um caso de violação sintética ou verificar que o conjunto casado não é vazio. Porque: padrão que não casa nada passa para sempre e dá falsa segurança.
10. **DEVERIA** começar pelas características mais fáceis de automatizar e de maior risco (regras de dependência, vulnerabilidades, orçamentos de desempenho) e crescer por demanda. Porque: nem toda a arquitetura é conhecida no início; novas funções surgem com a evolução do sistema.
11. **DEVERIA** preferir poucas funções de alto sinal a muitas de baixo sinal. Porque: cada função tem custo de manutenção, tempo de execução e atenção.
12. **DEVERIA** usar limiar dinâmico (relativo ao contexto) quando o valor aceitável depende de carga, versão ou perfil de uso, e limiar estático quando o requisito é absoluto. Limiar dinâmico calculado sobre medições recentes DEVE ter teto absoluto vindo do requisito. Porque: limiar fixo errado produz falso positivo permanente ou falsa tranquilidade, e limiar só relativo sobe junto com a degradação lenta.
13. **DEVERIA** classificar toda característica não automatizável como função manual com cadência, responsável e evidência registrada (ata, checklist assinado), e reavaliar periodicamente se virou automatizável. Porque: o manual é aceitável, o implícito não.
14. **DEVERIA** revisar o conjunto de funções com as equipes em cadência fixa (ao menos anual; trimestral em sistema que muda rápido), removendo as obsoletas. Porque: padrões, riscos e entendimento do sistema mudam.
15. **DEVERIA** validar o próprio pipeline: verificar que as etapas obrigatórias e os gates existem e não foram removidos. Porque: a função mais fácil de burlar é a que deixou de rodar.
16. **EVITAR** funções que medem aproximações fáceis e desconectadas do objetivo (cobertura como proxy de qualidade, contagem de linhas). Porque: a equipe otimiza a métrica e não o atributo (efeito Goodhart).
17. **EVITAR** funções instáveis (flaky) no caminho bloqueante. Porque: quem aprende a reexecutar até passar aprende a ignorar o gate. Mova a função para modo informativo até estabilizar.
18. **EVITAR** que a verificação bloqueante dependa de ambiente caro ou lento quando uma versão barata dá o mesmo sinal. Porque: gates lentos são contornados ou removidos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A propriedade é estrutural (dependência, camada, ciclo, convenção) e observável no código | Função atômica, disparada, estática, no teste local e na integração | Ver linhas seguintes |
| A propriedade depende de comportamento em execução (latência, throughput, erro) | Teste dinâmico em ambiente representativo na implantação, mais monitor contínuo em produção | Se só existe em produção (padrão real de uso), usar só o monitor com alerta |
| A propriedade combina atributos (segurança com escala, dados pessoais ponta a ponta) | Função holística: ambiente integrado, executada em estágio posterior ou periodicamente | Decompor em atômicas onde possível e manter uma holística de fumaça |
| O limiar depende de contexto (carga, volume, perfil) | Limiar dinâmico calculado ou parametrizado, com teto absoluto do requisito | Limiar estático documentado e revisto na cadência |
| A base já viola a regra | Catraca com linha de base versionada; meta de redução no planejamento | Se violações são poucas, corrigir antes e ativar com tolerância zero |
| A violação é intencional e justificada | Exceção registrada com motivo, dono e expiração | Corrigir o código ou revogar a regra via nova decisão |
| A característica não é automatizável (julgamento, exigência legal) | Função manual com cadência, responsável e evidência; revisar se há proxy objetivo parcial | Descartar só se nenhum risco depender dela |
| A verificação é lenta (minutos a horas) | Rodar em estágio tardio ou agendada; manter versão rápida reduzida no commit | Se é rápida, rodar em todo commit |
| A função é nova ou o limiar é incerto | Modo informativo (não bloqueia) por um período, medir taxa de falso positivo, então promover a bloqueante | Se o risco é alto e o critério é claro, bloquear desde o início |
| A mudança de arquitetura é deliberada e a regra deixou de valer | Nova decisão registrada que substitui a anterior, e a função muda no mesmo PR | Nunca alterar o limiar só para fazer o gate passar |
| Há muitas funções e a equipe ignora falhas | Podar: manter as de maior sinal, repensar o resto | Se o sinal é bom, melhorar a mensagem e a propriedade |
| O sinal só existe em produção e a falha é aceitável sob orçamento | Monitor contínuo com alerta; ver SLO em [observabilidade e operação](../observabilidade-e-operacao/) | Se a falha é inaceitável, adicionar gate prévio |

> Nota (posição minoritária): parte da literatura trata todo teste e todo monitor como fitness function, o que dilui o conceito. A posição adotada aqui é a dominante no tema: só conta como fitness function o que está ligado a um objetivo arquitetural declarado. Uma segunda divergência: a classificação dinâmica/estática aparece com definições distintas em resumos secundários; use "limiar fixo versus limiar dependente de contexto".

> Nota (posição minoritária): alguns autores recomendam revisão anual das funções e outros a consideram longa demais; adote a cadência conforme a velocidade de mudança do sistema.

### Onde executar

| Etapa | Funções adequadas | Observação |
|---|---|---|
| Local do desenvolvedor / commit | Dependência, camadas, ciclos, convenção, complexidade, segredos, licenças da árvore de dependências | Rápidas (segundos); mesmas que rodam no pipeline |
| Integração (pull request) | Todas as atômicas estáticas, compatibilidade de contrato, vulnerabilidades, orçamento de tamanho de artefato, catraca | Bloqueantes; falha comenta no PR com a regra violada |
| Implantação em ambiente pré-produtivo | Desempenho sob carga, resiliência em implantação, verificação de observabilidade, holísticas integradas | Mais lentas; limiares dinâmicos |
| Produção | Monitores contínuos de latência, erro, custo e saúde; detecção de deriva de configuração | Alerta e orçamento, não bloqueio de commit |
| Calendário | Auditorias, expiração de exceções, revisão de bibliotecas críticas, revisão do conjunto de funções | Temporais e manuais, com dono |

## Checklist

**Ao planejar**

- [ ] Levantei com negócio, operação, segurança, conformidade e desenvolvimento os poucos atributos mais importantes (cinco ou seis) e os agrupei em temas.
- [ ] Registrei os conflitos entre atributos (por exemplo agilidade versus estabilidade) e a prioridade adotada.
- [ ] Cada função tem origem (atributo ou decisão), métrica objetiva, limiar, etapa de execução, dono e ação em caso de falha.
- [ ] Classifiquei cada função nos eixos escopo, cadência, resultado, execução e tempo.
- [ ] Defini para cada característica não automatizável a cadência manual, o responsável e a evidência.
- [ ] Para base legada, defini a linha de base, a regra de que ela só encolhe e a meta de redução.
- [ ] Defini o processo de exceção (motivo, dono, expiração) e o de revisão do conjunto.
- [ ] Planejei modo informativo para funções novas e critério objetivo de promoção a bloqueante.

**Ao revisar**

- [ ] Toda função tem dono vivo e referência à decisão que protege.
- [ ] A mensagem de falha informa regra, local, motivo e correção.
- [ ] A função falha em caso sintético de violação (não é vácua).
- [ ] Nenhuma função está desativada, ignorada ou com limiar relaxado sem decisão registrada.
- [ ] A linha de base diminuiu desde a última revisão e não foi regravada para absorver violação nova.
- [ ] Exceções vencidas foram removidas ou renovadas com justificativa.
- [ ] Taxa de falso positivo e de reexecução está baixa; funções instáveis foram corrigidas ou rebaixadas.
- [ ] O tempo total das verificações bloqueantes cabe na janela que a equipe tolera.
- [ ] O pipeline contém as etapas e gates obrigatórios.
- [ ] Funções obsoletas (atributo ou decisão que mudou) foram removidas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função passa sempre, nunca falhou em meses | Verificar se casa algo (conjunto vazio) e adicionar caso sintético; se não protege risco real, remover |
| Equipe reexecuta o job até ficar verde | Isolar flakiness, rebaixar a informativa e corrigir a causa |
| Regra ativada em base legada derruba todos os PRs | Catraca com linha de base versionada e meta de redução |
| Linha de base regravada a cada PR para "limpar o vermelho" | Restringir a regravação a PRs que só removem violações; revisão obrigatória de mudanças na linha de base |
| Exceções acumulam sem data | Expiração obrigatória e relatório de exceções vencidas |
| Limiar alterado para fazer o gate passar | Mudança de limiar só via nova decisão registrada com justificativa |
| Gate desativado com comentário ou flag de pular | Proteger a configuração do pipeline, validar sua existência e alertar sobre desativação |
| Mensagem "verificação falhou" sem contexto | Incluir regra, local, motivo, link da decisão e comando de correção |
| Centenas de funções que ninguém lê | Podar por sinal, agrupar por tema, publicar painel com poucas que importam |
| Métrica proxy otimizada sem melhorar o atributo (cobertura por testes triviais) | Substituir por função mais próxima do objetivo ou combinar com outra independente (mutação, ver [testes e qualidade](../testes-e-qualidade/)) |
| Desempenho só testado perto do lançamento por outra equipe | Orçamento de desempenho no pipeline desde o início, dono na equipe que muda o código |
| Política de segurança em documento sem verificação | Traduzir cada diretriz em função (dependências aprovadas, segredos, vulnerabilidades) e notificar quando a diretriz muda |
| Função que só o arquiteto entende e mantém | Dono na equipe do código, código claro e documentado, revisão em par |
| Verificação lenta no caminho do commit | Dividir: versão rápida no commit, versão completa em etapa posterior |
| Função sem relação com decisão ou atributo | Ligar à origem ou remover |
| Tudo bloqueia desde o início | Modo informativo, medir falso positivo e promover por critério |
| Fiscalização só em produção, falha descoberta tarde | Deslocar para a etapa mais cedo com sinal confiável e manter o monitor como rede de proteção |

## Exemplo agnóstico

Atributo: modificabilidade do domínio. Decisão registrada: "O núcleo de domínio não depende de infraestrutura nem da camada de entrega" (DEC-014). Função: atômica, disparada, estática, com catraca.

```
# regra: núcleo não depende de infraestrutura (origem: DEC-014, dono: time-plataforma)
regra "dominio-sem-infra":
    atuais        = dependencias(de = pacote("dominio.*"), para = pacote("infra.*"))
    linha_de_base = ler("baseline/dominio-sem-infra.txt")
    violacoes     = atuais - linha_de_base - excecoes_validas(hoje)   # só as com expira >= hoje
    obsoletas     = linha_de_base - atuais                            # já corrigidas no código
    assert pacote("dominio.*") não vazio          # evita regra vácua
    se violacoes não vazio:
        falhar("Violação de DEC-014: " + violacoes +
               ". Inverta a dependência com uma interface no domínio. Ver decisões/DEC-014")
    se obsoletas não vazio:
        falhar("Já corrigidas; remova da linha de base: " + obsoletas)

# invariantes da catraca
regra "baseline-so-encolhe":
    atual = ler("baseline/dominio-sem-infra.txt")
    anterior = ler_da_branch_base("baseline/dominio-sem-infra.txt")
    assert atual ⊆ anterior                       # nunca adiciona linhas

# exceção com prazo
excecoes:
  - alvo: "dominio.relatorios -> infra.cache"
    motivo: "migração em andamento, ticket T-882"
    dono: time-relatorios
    expira: 2027-03-31                           # após a data, a exceção deixa de valer

# orçamento de desempenho (dinâmica, disparada em pré-produção, contínua em produção)
funcao "latencia-rota-pedido":
    teto   = 300 ms                               # origem: cenário de qualidade da rota
    limiar = min(base_medida("rota-pedido", janela = 14d) * 1.10, teto)
    assert p95(teste_de_carga("rota-pedido", perfil = "pico")) <= limiar
    producao: alertar se p95(janela = 5m) > limiar por 15m

# temporal / manual
agenda trimestral: revisar lista de funções, remover obsoletas, conferir exceções vencidas
```

Fluxo de introdução em base legada: 1) escrever a regra; 2) gerar a linha de base com as violações atuais e versioná-la; 3) ativar a regra bloqueante (falha só em violação nova); 4) planejar a redução por iteração; 5) quando a linha de base zerar, apagá-la e ativar tolerância zero.

## Referências

**Livros**

- Neal Ford, Rebecca Parsons, Patrick Kua, *Building Evolutionary Architectures*, cap. 2 (Fitness Functions) — https://lethain.com/building-evolutionary-architectures/ — embasa: definição, taxonomia (atômica/holística, disparada/contínua, estática/dinâmica, automatizada/manual), papel do arquiteto como guia, revisão periódica (resenha técnica de Will Larson; livro não aberto: citado por conhecimento consolidado, capítulo 2, confirmado pelas fontes abertas abaixo; a categoria temporal e a cadência de revisão vêm do livro e do blog de divulgação).
- Neal Ford, Rebecca Parsons, Patrick Kua, *Building Evolutionary Architectures*, notas por capítulo — https://yoan-thirion.gitbook.io/knowledge-base/xtrem-reading/resources/book-notes/building-evolutionary-architectures — embasa: origem do termo (algoritmos genéticos), fitness function de sistema como coleção de métricas, testes e monitores.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*; Neal Ford et al., *Software Architecture: The Hard Parts*; Ciceri et al., *Software Architecture Metrics* — não abertos: citados por conhecimento consolidado (capítulos de governança arquitetural e métricas); usados apenas como contexto, sem regra dependente exclusivamente deles.

**Artigos/papers**

- Thoughtworks, "Fitness function-driven development" — https://www.thoughtworks.com/insights/articles/fitness-function-driven-development — embasa: passos de adoção (levantar atributos, agrupar em temas, conflitos, priorizar, escrever, pipeline, validar o pipeline, revisar), exemplos por dimensão (qualidade de código, resiliência, observabilidade, desempenho, conformidade, segurança, operabilidade, checagens de pipeline) e armadilhas.

**Blogs**

- Apiumhub, "Architectural fitness function: build measurable evolutionary architecture" — https://dev.to/apium_hub/architectural-fitness-function-build-measurable-evolutionary-architecture-49h1 — embasa: categorias, exemplo de função temporal, dicas de adoção (começar por qualidade de código e desempenho).
- Documentação da biblioteca arch_test, "Freezing (Gradual Adoption)" — https://arch-test.hexdocs.pm/freezing.html — embasa: mecanismo de catraca com linha de base versionada, quando atualizar e risco de regravar para absorver violações, chave de violação sensível a renomeações, regra vazia não congelável.

**Sites/guias de referência**

- Site de Arquitetura Evolutiva — https://evolutionaryarchitecture.com — embasa: fitness function como tornar explícito o que é "adequado", com máxima automação (página sucinta, sem taxonomia).
- ArchUnit — https://www.archunit.org — embasa: regras de arquitetura (dependências, camadas, fatias, ciclos) escritas como testes comuns no ciclo de testes existente.
- Resultados de busca consultados sobre catraca em testes de arquitetura (ArchUnit com congelamento de violações, import-linter com lista de importações ignoradas) — apenas como indício; não abertos individualmente.
