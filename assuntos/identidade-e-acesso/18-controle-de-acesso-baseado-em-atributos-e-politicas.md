---
assunto: identidade-e-acesso
topico: controle-de-acesso-baseado-em-atributos-e-politicas
resumo: "Decisão de acesso por regras sobre atributos do sujeito, do recurso, da ação e do ambiente, com políticas escritas, testadas e implantadas como código, algoritmo de combinação explícito e atributos confiáveis e frescos."
quando_ler: "ao precisar de regras que papéis não expressam (contexto, dono, classificação, horário, dispositivo), ao escolher linguagem de política ou ao projetar o ciclo de vida das políticas"
relacionados: [identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos]
---
# Controle de acesso baseado em atributos e políticas como código (ABAC)

## Conceitos

**ABAC** decide cada requisição avaliando regras sobre atributos: do **sujeito** (departamento, nível de habilitação, tipo de conta), do **recurso** (classificação, dono, região, estado), da **ação** (ler, aprovar, exportar) e do **ambiente/contexto** (horário, rede, dispositivo, nível de autenticação, risco). Nenhuma relação sujeito-recurso precisa ser cadastrada: quem tem os atributos exigidos pela regra passa. Novo usuário ou novo recurso não exige editar política, só receber atributos corretos.

**Estrutura de uma política**

- **Alvo (escopo):** a quais combinações de sujeito, ação e recurso a política se aplica. Serve também como índice para achar rápido as políticas candidatas.
- **Condição:** expressão booleana sobre atributos que refina o alvo.
- **Efeito:** permitir ou negar quando alvo e condição são verdadeiros.
- **Obrigações e conselhos (opcionais):** ações que o ponto de aplicação deve cumprir junto com a decisão (registrar, mascarar campo, notificar). Obrigação não cumprida equivale a negar. Conselho pode ser ignorado.

**Resultados possíveis da avaliação de uma política:** permitir, negar, **não aplicável** (alvo ou condição não casou) e **indeterminado** (erro de avaliação, atributo ausente ou de tipo errado). O ponto de aplicação só libera em permitir; qualquer outro resultado é negação (fail-closed).

**Componentes lógicos** (detalhe de topologia em [Arquitetura de decisão e aplicação de autorização](./20-arquitetura-de-decisao-de-autorizacao.md)): ponto de aplicação (PEP) intercepta e executa; ponto de decisão (PDP) avalia; ponto de informação (PIP) fornece atributos; ponto de administração (PAP) gerencia as políticas.

**Metapolítica e metaatributos.** Metapolítica é informação sobre a política (autor, vigência, método de resolução de conflitos). Metaatributo é informação sobre o atributo (autoridade que o emite, data de criação, nível de confiança, frescor, acurácia). Um atributo pode carregar uma nota composta de confiança na autoridade, frescor e frequência de validação, e essa nota pode entrar na própria decisão.

**Relação com papéis e relações.** Papel é um atributo do sujeito; relação (dono, membro, pai) é um atributo derivado do grafo de recursos. RBAC e ReBAC são, em termos conceituais, casos particulares de ABAC que fixam quais atributos contam. Na prática: papéis ([RBAC](./17-controle-de-acesso-baseado-em-papeis.md)) para o grosso do privilégio, relações ([ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md)) para herança por estrutura de dados, atributos para restrições contextuais e regras transversais. ABAC não é por natureza mais granular: papéis finos podem ser mais precisos que atributos genéricos.

**Quando atributos resolvem o que papéis não resolvem**

- Explosão de papéis: um papel por região, unidade, nível de sensibilidade e combinação. Uma regra "região do sujeito igual à região do recurso" substitui dezenas de papéis.
- Decisão que depende do estado do recurso (só editar enquanto em rascunho) ou do contexto (só em dispositivo gerenciado, só em horário comercial, só com autenticação recente).
- Menor privilégio dinâmico: acesso que expira por data, por convite ou por risco.
- Regras de conformidade transversais (dado de uma jurisdição só é lido por sujeito habilitado nela) que valem para todos os recursos sem tocar em cada um.

**Quando não usar:** poucos grupos estáveis bastam (papéis são mais simples de explicar e auditar); o acesso é definido por relações entre usuários e objetos (use relações); os atributos não existem, não são confiáveis ou não podem ser obtidos com latência aceitável na hora da decisão.

## Regras

1. **DEVE** terminar toda avaliação em negação por padrão: sem política aplicável, erro ou atributo ausente resulta em negar. Porque: falha aberta transforma bug de política ou queda de fonte de atributo em vazamento.
2. **DEVE** definir explicitamente o algoritmo de combinação e a precedência entre permitir e negar, e documentá-lo junto das políticas. Porque: o mesmo conjunto de políticas produz decisões opostas sob algoritmos diferentes.
3. **DEVERIA** adotar o padrão dominante: **negar vence permitir**, com negação padrão (nenhuma política aplicável nega). Negações explícitas servem de guarda global (isolamento entre inquilinos, bloqueio de conta suspensa) que nenhuma permissão consegue sobrepor. Porque: torna a segurança monotônica, pois adicionar permissão nunca remove proteção.
4. **DEVE** tornar o resultado independente da ordem de avaliação das políticas, salvo quando o algoritmo "primeira aplicável" for escolha consciente e documentada. Porque: ordem implícita gera decisões que mudam com um reordenamento de arquivo.
5. **DEVE** tratar erro de avaliação (atributo ausente, tipo errado, divisão inválida) como resultado distinto, registrá-lo e negar a requisição inteira, mesmo que outra política permita. Porque: política que silenciosamente "não casa" por erro pode abrir permissão alternativa ou esconder negação necessária.
6. **DEVE** obter atributos de fonte autoritativa, nunca de entrada controlada pelo chamador. Atributo de sujeito vem do provedor de identidade ou do diretório; de recurso, do dono dos dados; de ambiente, da infraestrutura. Porque: atributo mentido pelo cliente transforma a política em enfeite.
7. **DEVE** definir para cada atributo: autoridade, esquema e tipo, valores permitidos, frescor máximo tolerado, comportamento se ausente e se a fonte estiver indisponível. Porque: sem contrato de atributo a política depende de acaso.
8. **DEVERIA** separar atributos de **autorização** de atributos de negócio: criar um catálogo curado e nomeado, em vez de ler campos de tabelas e documentos livres. Porque: campos de negócio mudam sem aviso e quebram regras de segurança.
9. **DEVE** escolher a janela de frescor por criticidade: atributo que revoga privilégio (suspensão, desligamento, mudança de cargo) tem prazo curto ou invalidação por evento; atributo estável (região de cadastro) tolera cache longo. Porque: cache ganha desempenho ao custo de decidir com privilégio já revogado.
10. **DEVE** versionar políticas em repositório, com revisão obrigatória por pares, proprietário declarado e histórico imutável. Porque: política é código que decide acesso e merece o mesmo controle de mudança.
11. **DEVE** testar políticas em integração contínua antes de implantar: casos unitários permitir e negar por regra, testes de propriedade (invariantes), comparação de decisões entre versão antiga e nova sobre amostra de requisições reais e cobertura de regras. Porque: regressão de política é invisível até alguém ser bloqueado ou exposto.
12. **DEVE** validar a política contra um esquema (tipos de entidade, atributos, ações) na integração contínua. Porque: erro de digitação em nome de atributo vira regra que nunca casa.
13. **DEVERIA** aplicar análise automatizada quando a linguagem permitir: provar que uma refatoração não altera permissões, que nenhuma política concede X a quem não tem Y, detectar regras sombreadas ou redundantes. Porque: revisão humana não esgota o espaço de combinações.
14. **DEVE** implantar com rollout gradual: modo sombra (avalia a política nova, registra a divergência, aplica a antiga), depois fração do tráfego, depois total, com reversão rápida por versão. Porque: erro em política afeta todo o sistema de uma vez.
15. **DEVE** registrar por decisão: requisição, valores de atributos usados, versão do conjunto de políticas, decisão e políticas determinantes. Porque: sem isso não se explica nem se reproduz um acesso passado, já que atributos mudam.
16. **DEVERIA** devolver ao ponto de aplicação um motivo estruturado (identificadores das políticas determinantes), expondo ao usuário apenas o necessário. Porque: suporte e auditoria precisam explicar; detalhe demais ensina o atacante a manipular atributos.
17. **DEVE** manter a política de **escrita** de atributos tão rigorosa quanto a política de leitura do recurso. Quem altera o próprio departamento, rótulo ou dono altera a própria autorização. Porque: ABAC desloca o risco de "quem tem o papel" para "quem edita o atributo".
18. **DEVERIA** limitar a complexidade: poucos eixos de atributos (direitos contratados, recurso, tempo, contexto), regras curtas, nomes de domínio. Porque: política com dezenas de atributos heterogêneos vira ilegível e gera conflitos.
19. **EVITAR** lógica de autorização espalhada em código de aplicação com `if` sobre atributos. Porque: impede revisar, testar e auditar a regra como um todo.
20. **EVITAR** atributos derivados de consulta cara por requisição sem limite de latência ou cache. Porque: o ponto de decisão vira o gargalo e a indisponibilidade da fonte derruba o produto.
21. **EVITAR** política que depende de ordem de carga, de efeito colateral ou de atributo não tipado. Porque: perde-se determinismo e verificabilidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Permissões se descrevem por poucos grupos estáveis | Papéis, sem atributos | Avance para a linha seguinte |
| Número de papéis cresce multiplicativamente (região x unidade x nível) | Papel para o acesso base e regra por atributo para a dimensão que multiplica | Mantenha papéis e simplifique o modelo |
| Acesso decorre de estrutura (dono, pasta pai, grupo do projeto) | Relações ([ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md)); atributos só para restrição contextual | Atributos |
| Regra depende de contexto (dispositivo, horário, risco, força da autenticação) | Condição por atributo de ambiente; para autenticação recente, veja [Autenticação adaptativa](./08-autenticacao-adaptativa-e-reautenticacao.md) | Papel resolve |
| Precisa de guarda que ninguém sobreponha (inquilino, conta suspensa) | Negação explícita com "negar vence" | Permissões simples com negação padrão |
| Muitas equipes escrevem políticas de áreas distintas | Combinar por conjunto hierárquico: política de organização acima, de equipe abaixo, com negar vence entre níveis | Conjunto único com um dono |
| Precisa de regra "primeira que casar vence" (lista ordenada) | Usar com ordenação explícita e testes de ordem | Negar vence, independente de ordem |
| Atributo muda e revoga privilégio | Frescor curto ou invalidação por evento; sem isso, negar quando passar do prazo | Cache longo aceitável |
| Fonte de atributo indisponível | Negar (fail-closed) ou usar cache dentro do prazo se o risco permitir, decidido por criticidade | Fail-closed sempre |
| Linguagem permite análise formal e o domínio é de alto risco | Provas de equivalência e de propriedades na integração contínua | Testes por exemplos e comparação sombra |
| Latência de decisão é crítica | Avaliar localmente com atributos pré-carregados; indexar por alvo; evitar consultas na avaliação | Serviço central de decisão |

> Nota (posição minoritária): parte da literatura de produtos de autorização trata ABAC, RBAC e ReBAC como modelos concorrentes, e alguns padrões antigos admitem políticas com efeito permitir e negar em níveis arbitrários e vários algoritmos de combinação. A prática mais recente em linguagens novas restringe o conjunto a negar vence com negação padrão, por ser fácil de raciocinar e analisar. Aqui adota-se esta segunda posição como padrão e as demais como opção declarada.

### Algoritmos de combinação

| Algoritmo | Comportamento | Quando usar |
|---|---|---|
| Negar vence | Qualquer negação aplicável nega; senão, qualquer permissão libera; senão nega | Padrão para quase tudo |
| Permitir vence | Qualquer permissão libera | Exceções raras de emergência, nunca como base |
| Primeira aplicável | Vale a primeira política aplicável na ordem | Listas ordenadas estilo firewall, com testes de ordem |
| Única aplicável | Mais de uma aplicável é erro | Quando sobreposição indica defeito de modelagem |
| Negar a menos que permita / permitir a menos que negue | Nunca devolve não aplicável nem indeterminado | Quando o chamador não sabe tratar resultado intermediário; deixe indeterminado visível nos logs |

Conflito em definições de regras que produzem valores diferentes para o mesmo resultado deve ser **erro**, não escolha silenciosa.

> Nota (posição minoritária): há motores de política que descartam a política com erro e decidem com as restantes, para que uma política defeituosa não derrube uma aplicação inteira. Nessa semântica, a guarda de negação que erra some e a permissão vale. Quem usa um motor assim deve recusar no ponto de aplicação toda decisão que venha com erro no diagnóstico, ou escrever a guarda de modo que a ausência do atributo negue (negar quando o atributo não existe ou é diferente de "ativo").

## Checklist

**Ao planejar**

- [ ] Listei os casos que papéis não resolvem e confirmei que atributos resolvem (senão, ficar com papéis ou relações).
- [ ] Defini o catálogo de atributos: nome, tipo, autoridade, frescor, comportamento se ausente.
- [ ] Escolhi o algoritmo de combinação e a precedência permitir/negar e os documentei.
- [ ] Escolhi linguagem de política declarativa, tipada ou validável por esquema, com ferramenta de teste.
- [ ] Desenhei o ciclo: repositório, revisão, integração contínua, implantação gradual, reversão.
- [ ] Defini a política de escrita dos atributos que alteram autorização.
- [ ] Estimei a latência de decisão, o volume de atributos por requisição e o plano de cache e invalidação.
- [ ] Defini o registro de decisão (atributos, versão, políticas determinantes) e sua retenção.

**Ao revisar**

- [ ] Toda política tem proprietário, descrição do propósito e testes de permitir e de negar.
- [ ] Há teste para cada negação explícita e para ausência de atributo.
- [ ] Nenhum atributo vem de entrada do chamador sem validação de origem.
- [ ] Erros de avaliação resultam em negar e aparecem nos registros.
- [ ] A comparação de decisões entre versão antiga e nova foi revisada.
- [ ] Nenhuma política nova depende de ordem não documentada.
- [ ] Quem pode editar o atributo X é compatível com o que X autoriza.
- [ ] Revisão por pares aconteceu e o histórico é imutável.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Política com dezenas de atributos de origens variadas; ninguém sabe dizer quem acessa o quê | Reduzir a poucos eixos, curar atributos, mover o estável para papéis |
| Atributo de recurso editável pelo próprio usuário que dele se beneficia (rótulo, dono, departamento) | Proteger a escrita do atributo com política própria e auditoria |
| Cache de atributos sem prazo; usuário desligado continua acessando | Frescor por criticidade, invalidação por evento, negar acima do prazo |
| Erro de atributo ausente vira "não aplicável" e a requisição é liberada por outra regra | Distinguir indeterminado; negar e registrar |
| Política editada direto no ambiente de produção | Repositório, revisão, integração contínua e implantação versionada |
| Decisão negada sem explicação possível; suporte "tenta de novo" | Registrar atributos e políticas determinantes; devolver motivo estruturado |
| Mesmo conjunto produz resultados diferentes conforme a ordem de carga | Algoritmo independente de ordem ou ordem explícita testada |
| Papéis e atributos duplicam a mesma regra e divergem | Uma fonte de verdade por regra; papel como atributo da política |
| Serviço de decisão consulta fonte de atributo remota a cada requisição; latência alta | Pré-carregar, cache com prazo, reduzir fontes distintas |
| Autorização repetida em cada serviço com cópias divergentes da regra | Política única, avaliada por motor comum |
| Mudança de política sem teste de regressão; usuários bloqueados após implantação | Teste de equivalência e modo sombra antes de aplicar |
| Atributos de contexto do cliente (cabeçalhos, IP declarado) usados como se fossem de confiança | Derivar contexto na borda confiável e assiná-lo |

## Exemplo agnóstico

Atributos (catálogo):

```
sujeito:  id, unidade, regiao, nivel_habilitacao (0..3), status ("ativo"|"suspenso"),
          autenticacao_recente_ate (instante)
recurso:  id, dono_id, unidade, regiao, sensibilidade (0..3), estado ("rascunho"|"publicado")
ambiente: agora, dispositivo_gerenciado (bool)
```

Políticas (efeito, alvo, condição):

```
P1 negar     ação=*          quando sujeito.status == "suspenso"
P2 negar     ação=exportar   quando recurso.sensibilidade >= 2 E NÃO ambiente.dispositivo_gerenciado
P3 permitir  ação=ler        quando sujeito.unidade == recurso.unidade
                                    E sujeito.nivel_habilitacao >= recurso.sensibilidade
P4 permitir  ação=editar     quando sujeito.id == recurso.dono_id E recurso.estado == "rascunho"
P5 permitir  ação=aprovar    quando "aprovador" em sujeito.papeis
                                    E sujeito.regiao == recurso.regiao
                                    E ambiente.agora < sujeito.autenticacao_recente_ate
```

Avaliação (negar vence, negação padrão, erro vira indeterminado e nega):

```
função decidir(sujeito, ação, recurso, ambiente, politicas):
    permitidas = []; negadas = []; erros = []
    para p em politicas:
        tente:
            se p.alvo.ação casa com ação e p.condição(sujeito, recurso, ambiente):
                (p.efeito == negar ? negadas : permitidas).adicionar(p.id)
        capture ErroDeAvaliação como e:
            erros.adicionar((p.id, e))
    se negadas não vazio:      resultado = NEGAR,    determinantes = negadas
    senão se erros não vazio:  resultado = NEGAR,    determinantes = ids(erros)   // antes de permitir: a política com erro podia ser a que nega
    senão se permitidas:       resultado = PERMITIR, determinantes = permitidas
    senão:                     resultado = NEGAR,    determinantes = []
    registrar(requisição, atributos_usados, versão_politicas, resultado, determinantes, erros)
    devolver resultado, determinantes          // o ponto de aplicação trata exceção ou tempo esgotado como NEGAR
```

Casos de teste que a integração contínua deve conter:

```
teste "suspenso nunca lê":      sujeito.status="suspenso", mesma unidade, habilitação alta -> NEGAR [P1]
teste "habilitação insuficiente": nivel=1, sensibilidade=2, mesma unidade, ler -> NEGAR []
teste "atributo ausente":       recurso sem sensibilidade, ler -> NEGAR (erro registrado)
teste "status ausente":         sujeito sem status, mesma unidade, habilitação alta, ler -> NEGAR (erro em P1)
teste "exportar sensível fora de dispositivo gerenciado" -> NEGAR [P2]
propriedade: para toda requisição com status="suspenso" ou sem status, resultado == NEGAR
```

Frescor: `sujeito.status` vem do diretório com invalidação por evento e prazo máximo de 60 s; `recurso.sensibilidade` tem prazo de 10 min; `ambiente.dispositivo_gerenciado` vem de verificação assinada na borda.

Pipeline de implantação: mudança em repositório, revisão, validação contra esquema, testes e comparação de decisões entre versões sobre amostra de registros reais, sombra por um período, fração do tráfego, total. Reversão publicando o conteúdo anterior com versão nova ([20](./20-arquitetura-de-decisao-de-autorizacao.md), regra 7).

## Referências

**Livros**

- Vincent C. Hu, David F. Ferraiolo, D. Richard Kuhn e outros, *Attribute Based Access Control* (Artech House, 2017) — https://csrc.nist.gov/publications/detail/book/2017/attribute-based-access-control — embasa: escopo do livro (modelo, validação por análise, verificação e teste, frameworks de implantação, consideração de atributos, aplicações); a página oficial não lista capítulos. (não aberto: citado por conhecimento consolidado; capítulos sobre verificação e teste de políticas e sobre atributos na implementação; as regras sobre teste e análise de políticas estão confirmadas também pelas fontes abertas abaixo.)
- Neil Madden, *API Security in Action*, capítulos sobre controle de acesso baseado em atributos e papéis (Manning, 2020) — (não aberto: citado por conhecimento consolidado; capítulo de autorização, com ABAC e decisão centralizada) — embasa: política de acesso fora do código de aplicação e decisão com atributos; a regra está confirmada pelo NIST SP 800-162.

**Artigos/papers**

- NIST SP 800-162, *Guide to Attribute Based Access Control (ABAC) Definition and Considerations* — https://csrc.nist.gov/pubs/sp/800/162/upd2/final (PDF lido: https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-162.pdf) — embasa: definição de ABAC, metapolítica e metaatributos (autoridade, frescor, acurácia), troca entre frescor e desempenho do cache de atributos, minimização de fontes de atributos, resolução de conflitos entre regras, negações rastreáveis.
- OASIS, *eXtensible Access Control Markup Language (XACML) Version 3.0 Core* — https://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-os-en.html — embasa: estrutura de política (alvo, condição, efeito), obrigações e conselhos, algoritmos de combinação, resultados não aplicável e indeterminado, negar em qualquer resultado diferente de permitir. Leitura parcial (primeiros 100000 caracteres).
- Cutler, Disselkoen, Eline e outros, *Cedar: A New Language for Expressive, Fast, Safe, and Analyzable Authorization* (OOPSLA 2024) — https://arxiv.org/abs/2403.04651 — embasa: política fora do código, validação tipada opcional, análise por codificação lógica (equivalência após refatoração), modelo formal e provas, desempenho comparado. Só o abstract foi aberto.

**Blogs**

- Oso, *Authorization Academy: ABAC* — https://www.osohq.com/academy/attribute-based-access-control-abac — embasa: quando ABAC resolve explosão de papéis, limites de granularidade, eixos de regras, papéis como atributos, risco de atributos não feitos para autorização.

**Sites/guias de referência**

- NIST, *Attribute Based Access Control (projeto)* — https://csrc.nist.gov/projects/attribute-based-access-control — embasa: definição de ABAC, benefício para novos usuários, espectro ACL, papéis, atributos.
- Cedar, documentação: terminologia — https://docs.cedarpolicy.com/overview/terminology.html — embasa: política com efeito, escopo e condições, templates, esquema, contexto, validação por esquema.
- Cedar, documentação: autorização — https://docs.cedarpolicy.com/auth/authorization.html — embasa: forbid vence permit, negação por padrão, políticas determinantes, política com erro ignorada e reportada no diagnóstico, com a justificativa dessa escolha (nota minoritária; a regra 5 adota o contrário).
- Open Policy Agent, *Policy Language* — https://www.openpolicyagent.org/docs/policy-language — embasa: negação por padrão via valor padrão, conflito de regras completas como erro, regras parciais cumulativas, rótulos de decisão.
- Open Policy Agent, *Policy Testing* — https://www.openpolicyagent.org/docs/policy-testing — embasa: testes de política em integração contínua, dados e mocks, testes parametrizados, cobertura.
- Open Policy Agent, *Policy Performance* — https://www.openpolicyagent.org/docs/policy-performance — embasa: indexação de regras, forma indexável de condições, medição e perfilamento, custo de memória de dados carregados.
