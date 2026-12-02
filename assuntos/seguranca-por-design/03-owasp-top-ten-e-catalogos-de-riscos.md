---
assunto: seguranca-por-design
topico: owasp-top-ten-e-catalogos-de-riscos
resumo: "Mapa das categorias do OWASP Top 10 (edição 2025), dos catálogos irmãos de APIs e de clientes móveis, e de como usá-los como lista de conferência mínima ligada a controles de design e requisitos verificáveis."
quando_ler: "ao definir requisitos de segurança de um sistema novo, ao montar a lista de conferência de uma revisão de design ou ao decidir qual tópico de segurança aprofundar para uma classe de falha"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/05-seguranca-no-navegador, seguranca-por-design/06-ssrf-e-controle-de-saida, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/20-frameworks-de-conformidade, identidade-e-acesso/INDICE]
---
# OWASP Top 10 e catálogos de riscos de aplicação

## Conceitos

**O que é.** O OWASP Top 10 é um documento de conscientização que ranqueia as classes de risco mais críticas em aplicações web. Cada categoria agrupa várias fraquezas concretas (entradas do dicionário de fraquezas, CWE) sob um tema. Na edição 2025, 10 categorias reúnem 248 fraquezas, de um dicionário com 968 entradas. É um mapa de riscos, não um padrão técnico de requisitos.

**Como a lista é construída.**

- Dados: organizações contribuem com resultados de testes (a edição 2025 usou mais de 2,8 milhões de aplicações, 589 fraquezas).
- Métrica de incidência: proporção de aplicações com pelo menos uma instância da fraqueza. A quantidade de ocorrências é ignorada: uma aplicação com 4 instâncias pesa o mesmo que uma com 4.000.
- Exploração e impacto: derivados de registros de vulnerabilidades públicas com pontuações de severidade.
- Pesquisa com praticantes: 2 das 10 categorias são escolhidas por votação, para cobrir riscos que as ferramentas automáticas testam mal.
- Cada categoria tem teto de 40 fraquezas mapeadas.

**Limitações estruturais** (a própria publicação as declara):

- Olha para trás: só reflete o que ferramentas conseguem testar hoje.
- Riscos difíceis de testar (lógica de negócio, falhas de projeto) aparecem pouco nos dados.
- Categorias se sobrepõem e o mapeamento de fraquezas varia por organização.
- A pontuação de severidade usada tem falhas conhecidas.

**Edição 2025 — categorias, causa raiz e prevenção em nível de design.**

| ID | Categoria | Causa raiz | Prevenção de design | Aprofunda em |
|---|---|---|---|---|
| A01 | Controle de acesso quebrado (inclui requisições forjadas pelo servidor) | A autorização não é verificada no servidor, por objeto e por ação; o servidor confia em identificadores e estado enviados pelo cliente | Negar por padrão; uma única camada central de autorização; verificar posse do registro em toda leitura e escrita; regras de negócio no modelo de domínio | assunto `identidade-e-acesso`; [SSRF](./06-ssrf-e-controle-de-saida.md) |
| A02 | Configuração incorreta de segurança | Valores padrão inseguros, recursos desnecessários ativos, ambientes endurecidos à mão e de forma inconsistente | Endurecimento automatizado e repetível; plataforma mínima; ambientes iguais com credenciais distintas; verificação automática de configuração | [Menor privilégio e isolamento](./11-menor-privilegio-e-isolamento.md) |
| A03 | Falhas na cadeia de suprimentos de software | Código de terceiros, ferramentas de build e mecanismos de atualização sem inventário, verificação de origem ou controle de mudança | Inventário de componentes (diretos e transitivos); fontes confiáveis; artefatos assinados; pipeline com menor privilégio | [Cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md) |
| A04 | Falhas criptográficas | Dado sensível sem proteção em trânsito ou em repouso; algoritmos obsoletos; chaves mal gerenciadas; aleatoriedade fraca | Classificar dados; minimizar retenção; bibliotecas consolidadas; criptografia autenticada; hash lento e com sal para senhas | [Criptografia aplicada](./08-criptografia-aplicada.md), [chaves](./09-gestao-de-chaves-criptograficas.md) |
| A05 | Injeção | Entrada não confiável é interpretada como comando por um interpretador (consulta, shell, template) | Separar dados de comandos com interfaces parametrizadas; validar no servidor; escapar o resíduo dinâmico | [Validação e injeção](./04-validacao-como-defesa-e-injecao.md) |
| A06 | Projeto inseguro | Controles ausentes ou ineficazes por decisão de projeto; um código perfeito não corrige um desenho sem o controle | Modelagem de ameaças nos pontos de risco; requisitos de segurança nas histórias; padrões e componentes reutilizáveis; casos de abuso nos testes; isolamento entre camadas e inquilinos | [Princípios](./01-principios-de-design-seguro.md), [modelagem de ameaças](./02-modelagem-de-ameacas.md) |
| A07 | Falhas de autenticação | Aceitar como legítima uma identidade inválida: ataques automatizados, credenciais fracas, recuperação insegura, sessões mal encerradas | Segundo fator; senhas contra listas de vazadas; respostas idênticas para todos os desfechos; limitação de tentativas; sessão com novo identificador após login e expiração; validar emissor, audiência e escopo de tokens | assunto `identidade-e-acesso` |
| A08 | Falhas de integridade de software ou dados | Código ou dados não confiáveis tratados como válidos: atualizações sem verificação, pipelines abertos, dados serializados adulteráveis | Assinaturas digitais; repositórios restritos; revisão obrigatória de mudanças; pipelines segregados; não desserializar dados não assinados vindos do cliente | [Cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md) |
| A09 | Falhas de registro e alerta de segurança | Eventos de segurança não registrados, adulteráveis, não monitorados ou sem alerta e resposta | Registrar falhas de login, de acesso e de validação com contexto; trilha com integridade; alertas com playbooks; falhar fechado | [Auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md) |
| A10 | Tratamento incorreto de condições excepcionais | Falhas inesperadas (erro, recurso esgotado, estado parcial) não são evitadas, detectadas ou tratadas; sistema falha aberto | Tratar o erro onde ocorre; manipulador global como rede de segurança; reverter transações incompletas; limites e cotas; mensagens que não vazam detalhes | [Princípios](./01-principios-de-design-seguro.md), assunto [erros-e-validacao](../erros-e-validacao/) |

**Mudanças de 2021 para 2025** (relevantes para ler material antigo): a categoria de requisições forjadas pelo servidor foi absorvida por A01; "componentes vulneráveis e desatualizados" virou "cadeia de suprimentos" (A03, ampliada); "configuração incorreta" subiu de 5º para 2º; A10 é nova; A09 passou a enfatizar alerta; A07 foi renomeada. Material que cita a numeração de 2021 usa IDs diferentes.

**Catálogo irmão para interfaces programáticas (API Security Top 10, edição 2023).** Existe porque APIs expõem objetos e funções diretamente, sem a mediação de uma tela, e porque clientes automatizados exploram fluxos de negócio em escala.

| ID | Risco | Observação de design |
|---|---|---|
| API1 | Autorização quebrada em nível de objeto | Todo endpoint que recebe um identificador de objeto precisa verificar se o chamador pode agir naquele objeto. Comparar o identificador da sessão com o do parâmetro cobre só parte dos casos. Identificadores imprevisíveis ajudam, mas não substituem a verificação. |
| API2 | Autenticação quebrada | Mesmos princípios de A07, com tokens como credencial principal. |
| API3 | Autorização quebrada em nível de propriedade | Verificar por campo: o que o chamador pode ler e quais campos pode alterar. Cobre exposição excessiva de dados e atribuição em massa. |
| API4 | Consumo irrestrito de recursos | Limites de taxa, tamanho, paginação e custo por chamador; senão há negação de serviço ou custo inflado. |
| API5 | Autorização quebrada em nível de função | Separar claramente funções administrativas das comuns; negar por padrão por função. |
| API6 | Acesso irrestrito a fluxos sensíveis de negócio | Risco sem defeito de código: o fluxo legítimo (compra, reserva, indicação) é automatizado em escala. Identificar os fluxos de maior dano e aplicar detecção de automação, verificação humana e limites. Inclui APIs de máquina para máquina, em geral pouco protegidas. |
| API7 | Requisição forjada pelo servidor | Ver [SSRF](./06-ssrf-e-controle-de-saida.md). |
| API8 | Configuração incorreta de segurança | Mesmo tema de A02, ampliado aos sistemas de apoio da API. |
| API9 | Gestão inadequada de inventário | Versões antigas, hosts e endpoints de depuração esquecidos continuam expostos; manter inventário e documentação e desativar o obsoleto. |
| API10 | Consumo inseguro de APIs | Dados de APIs de terceiros devem ser tratados como entrada não confiável, com validação e limites. |

Comparando 2019 e 2023: injeção, registro insuficiente e as duas classes de exposição de dados e atribuição em massa deixaram de ter entrada própria (as duas últimas foram incorporadas a API3). Isso não significa que deixaram de importar.

**Catálogo irmão para clientes móveis (Mobile Top 10, edição 2024).** Foco: o cliente roda em um dispositivo que o atacante controla e que não é confiável. Os riscos são M1 uso indevido de credenciais; M2 segurança inadequada da cadeia de suprimentos; M3 autenticação e autorização inseguras; M4 validação insuficiente de entrada e saída; M5 comunicação insegura; M6 controles de privacidade inadequados; M7 proteções insuficientes do binário; M8 configuração incorreta de segurança; M9 armazenamento inseguro de dados; M10 criptografia insuficiente. Consequência de design: toda decisão de segurança deve ser reaplicada no servidor, e nenhum segredo pode ser embutido no aplicativo distribuído. Ver o assunto [arquitetura-de-clientes](../arquitetura-de-clientes/).

**Catálogos relacionados e o que cada um é.**

| Artefato | Natureza | Uso |
|---|---|---|
| Top 10 (web), API Top 10, Mobile Top 10 | Listas de risco por classe, para conscientização | Vocabulário comum, priorização inicial, índice de tópicos |
| Enumeração de fraquezas (CWE) | Dicionário hierárquico de tipos de fraqueza | Nomear a causa exata; ligar achados de ferramentas a classes |
| Lista das 25 fraquezas mais perigosas (CWE Top 25) | Ranking por frequência × severidade em vulnerabilidades publicadas (CVE), com severidade média normalizada | Complementa o Top 10 com fraquezas de memória e de linguagem que ele quase não cobre |
| Padrão de verificação de segurança de aplicações (ASVS) | Requisitos numerados e verificáveis, em níveis de garantia | Requisitos de projeto, critérios de aceite e escopo de testes |

O CWE Top 25 de 2024 tem em 1º a neutralização inadequada de entrada em geração de página (XSS), em 2º escrita fora dos limites e em 3º injeção em consultas. Três fraquezas centrais de linguagens sem segurança de memória (escrita fora dos limites, leitura fora dos limites e uso após liberação) estão no top 10 e não têm categoria no Top 10 web. Sua metodologia usa registros de vulnerabilidades de um ano, só os com severidade versão 3.x, normalizados para uma visão simplificada de 130 tipos; cerca de 73% dos registros analisados não passaram por revisão manual.

## Regras

1. **DEVE** tratar o Top 10 como lista de conferência mínima e índice de riscos, nunca como programa de segurança nem como critério de conformidade. Porque: é um documento de conscientização baseado em dados parciais, que não define requisitos testáveis.
2. **DEVE** usar o ASVS (ou padrão de requisitos equivalente) para converter cada categoria em requisitos verificáveis com identificador estável, citando a versão do padrão. Porque: "evitar A01" não é testável; "toda rota de leitura de registro verifica posse" é.
3. **DEVE** escolher o catálogo pela superfície: Top 10 web para aplicações com interface web, API Top 10 para qualquer interface programática e Mobile Top 10 para clientes móveis. Porque: os riscos dominantes mudam (autorização por objeto e por propriedade em APIs; cliente não confiável em móveis).
4. **DEVE** mapear cada categoria aplicável a um controle de design nomeado, a um responsável e a um teste. Porque: categoria sem controle, dono e teste vira checklist decorativo.
5. **DEVE** aplicar a autorização no servidor, por objeto, por propriedade e por função, com negação por padrão e implementação central. Porque: A01 é a categoria com maior incidência e as APIs a repetem em três entradas (API1, API3, API5).
6. **DEVE** incluir na análise de design os riscos que a lista cobre mal: lógica de negócio e abuso de fluxo legítimo, esgotamento de recursos, falhas de segurança de memória em componentes nativos, isolamento entre inquilinos. Porque: a lista só reflete o que ferramentas conseguem testar.
7. **DEVE** manter inventário de interfaces, versões e hosts expostos e retirar o obsoleto. Porque: API9 e A02 mostram que o endpoint esquecido é a entrada mais barata.
8. **DEVERIA** usar o dicionário de fraquezas para nomear a causa de cada defeito encontrado, em vez de só a categoria do Top 10. Porque: categorias agregam dezenas de fraquezas com correções diferentes.
9. **DEVERIA** rever a lista de conferência quando uma nova edição sair, registrando as categorias que mudaram de escopo. Porque: IDs e escopos mudam entre edições (por exemplo, requisições forjadas passaram para A01).
10. **DEVERIA** priorizar categorias pelo contexto do sistema (dados, regulação, exposição), não só pela ordem do ranking. Porque: o ranking mede incidência global, não o risco do seu negócio.
11. **EVITAR** declarar "conforme o Top 10" como resultado de auditoria ou requisito de contrato. Porque: não há critério de aprovação, nível de garantia nem escopo de verificação definidos.
12. **EVITAR** resolver uma categoria apenas com uma ferramenta de varredura. Porque: ferramentas automáticas cobrem mal controle de acesso, projeto e lógica de negócio.
13. **EVITAR** confiar na obscuridade de identificadores (valores imprevisíveis) como controle de acesso. Porque: eles reduzem a enumeração, mas vazam em logs, referências e compartilhamentos; a verificação de posse continua necessária.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema expõe interface programática | Use o API Top 10 como lista principal e o Top 10 web como complemento | Use só o Top 10 web |
| Existe cliente móvel ou aplicativo distribuído | Acrescente o Mobile Top 10 e assuma o dispositivo como hostil: repetir validações no servidor, sem segredos embutidos | Dispense o catálogo móvel |
| Precisa de requisitos de aceite e escopo de teste | Escolha o nível de garantia do ASVS conforme sensibilidade e exposição, e referencie requisitos por identificador com versão | Use o Top 10 apenas como índice de revisão |
| Um achado de ferramenta ou teste não se encaixa numa categoria | Nomeie a fraqueza específica no dicionário de fraquezas | Registre como "outros" e escalone para análise manual |
| O componente é nativo, com gerenciamento manual de memória | Inclua fraquezas de memória do CWE Top 25 na revisão e nos testes | Foque nas categorias de aplicação |
| O fluxo é valioso para fraudadores (compra, promoção, indicação, reserva) | Trate como risco de fluxo (API6, A06): limites, detecção de automação, casos de abuso nos testes | Trate só autenticação e autorização |
| O contrato ou regulação exige conformidade | Use um framework de conformidade formal, ver [frameworks de conformidade](./20-frameworks-de-conformidade.md) | Use o Top 10 como guia interno de design |
| A categoria é injeção ou saída não codificada | Aplique o tópico [validação e injeção](./04-validacao-como-defesa-e-injecao.md) | Continue neste mapa |
| A categoria é falha de controle de acesso ou de autenticação | Aprofunde no assunto [identidade e acesso](../identidade-e-acesso/) | Continue neste mapa |
| O sistema incorpora modelos de linguagem | Consulte o assunto [ia-como-componente](../ia-como-componente/); este tópico não cobre o catálogo específico | Ignore |

> Nota (posição minoritária): parte dos praticantes considera o Top 10 e o ASVS equivalentes e usa o Top 10 como padrão de conformidade. A posição dominante, adotada aqui, é a de que o Top 10 é documento de conscientização (os próprios autores o chamam de ponto de partida) e o ASVS é o padrão de requisitos verificáveis. A publicação do Top 10 usa "padrão" em sentido coloquial ("padrão de conscientização"), o que alimenta a confusão.

> Nota (divergência de contagem): fontes secundárias discordam sobre se a requisição forjada pelo servidor virou A10 ou foi absorvida por A01 em 2025. A fonte primária (o documento de introdução da edição) a coloca em A01; A10 é nova e trata condições excepcionais.

## Checklist

**Ao planejar**

- [ ] Listar as superfícies do sistema (web, API, móvel, administrativa, máquina para máquina) e atribuir a cada uma o catálogo correspondente.
- [ ] Para cada categoria aplicável, registrar o controle de design, o requisito verificável (com identificador e versão do padrão), o responsável e o teste.
- [ ] Registrar as categorias descartadas e por quê (por exemplo, "sem componente nativo: fraquezas de memória não se aplicam").
- [ ] Levantar os fluxos de negócio que um atacante pode automatizar com lucro e definir limites.
- [ ] Definir o inventário de interfaces, versões, hosts e componentes de terceiros e quem o mantém.
- [ ] Incluir riscos fora da lista: abuso de lógica, esgotamento de recursos, isolamento de inquilinos, falhas de memória.
- [ ] Modelar ameaças nos pontos de risco antes de implementar (ver [modelagem de ameaças](./02-modelagem-de-ameacas.md)).

**Ao revisar**

- [ ] Toda rota que recebe identificador de objeto verifica posse e ação, no servidor.
- [ ] Respostas e escritas respeitam permissão por propriedade (sem campos extras expostos ou aceitos).
- [ ] A autorização é central e nega por padrão; não há verificação duplicada e divergente por endpoint.
- [ ] Configuração de todos os ambientes é gerada por processo automatizado e verificada; nada de padrão inseguro, conta de exemplo ou depuração ativa.
- [ ] Erros não vazam detalhes ao cliente; falhas fecham (nega) e transações incompletas são revertidas.
- [ ] Eventos de segurança (login, acesso negado, validação) são registrados, com integridade, e geram alerta.
- [ ] Componentes de terceiros e atualizações têm origem verificada e inventário.
- [ ] Limites de taxa, tamanho e custo existem por chamador e por fluxo sensível.
- [ ] Clientes móveis não carregam segredos nem decidem autorização.
- [ ] Os achados dos testes estão nomeados por fraqueza e ligados a um requisito.
- [ ] A lista usada está datada e referencia a edição vigente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Passamos no Top 10" apresentado como prova de segurança | Substituir por relatório de requisitos verificados (padrão de verificação, nível, versão) e testes |
| Cada equipe verifica autorização à sua maneira, por endpoint | Camada central de autorização, com negação por padrão e testes de contrato |
| Autorização compara só o identificador do usuário da sessão com um parâmetro | Verificar a ação do chamador sobre o objeto específico, por política |
| Só a interface esconde botões ou campos proibidos | Aplicar a regra no servidor; testar chamando a interface diretamente |
| Resposta devolve o objeto inteiro e a tela filtra campos | Projetar o contrato de resposta por propriedade permitida |
| Versão antiga da API e endpoints de depuração seguem no ar | Inventário, depreciação com prazo e desativação |
| Ambientes de produção endurecidos manualmente, "como o servidor de teste mais ou menos" | Configuração como código, aplicada e verificada automaticamente |
| Estratégia de segurança = varredura automática mensal | Combinar modelagem de ameaças, revisão de design, testes de abuso e varredura |
| O catálogo é lido uma vez e arquivado | Reavaliar a cada edição e a cada mudança de superfície |
| Cliente móvel valida preço, perfil ou permissão | Mover a decisão ao servidor; o cliente só apresenta |
| Fluxo de promoção sem limite por conta, dispositivo ou ritmo | Limites, detecção de automação e casos de abuso nos testes |
| Exceção não tratada devolve pilha ou abre acesso | Manipulador global, resposta genérica ao cliente, falha fechada e registro interno |
| Lista de riscos usada como única fonte de requisitos | Derivar requisitos da modelagem de ameaças e do padrão de verificação; usar a lista como conferência |

## Exemplo agnóstico

Esqueleto de matriz de rastreabilidade: categoria → controle de design → requisito → teste. Valores ilustrativos.

```text
matriz_riscos = [
  {
    categoria:  "controle_de_acesso_quebrado",
    superficie: ["web", "api", "movel"],
    controle:   "politica_de_autorizacao_central, negar_por_padrao",
    requisito:  "PADRAO_VERIF vX.Y-<capitulo>.<secao>.<n>  (citar versão)",
    teste:      "para cada rota com id de objeto: chamador_B nao le/escreve objeto de chamador_A",
    dono:       "equipe_plataforma"
  },
  {
    categoria:  "fluxo_sensivel_sem_limite",
    superficie: ["api"],
    controle:   "limite_por_conta_e_dispositivo, deteccao_de_ritmo_anormal",
    requisito:  "max N reservas ativas por conta; alerta se > K em T segundos",
    teste:      "abuso: script cria N+1 reservas -> bloqueio e alerta",
    dono:       "equipe_reservas"
  }
]

// checagem de autorização por objeto (padrão do controle central)
funcao ler_pedido(chamador, id_pedido):
    pedido = repositorio.buscar(id_pedido)
    se pedido == nulo:                     retornar 404
    se nao politica.permite(chamador, "ler", pedido):
        registrar_evento_de_seguranca("acesso_negado", chamador, id_pedido)
        retornar 404                       // mesma resposta de "inexistente" evita enumeração
    retornar projetar(pedido, campos_permitidos(chamador, "ler", pedido))
```

## Referências

**Livros**

- Dafydd Stuttard e Marcus Pinto, *The Web Application Hacker's Handbook*, 2ª ed., cap. 1 (Web Application (In)security), cap. 2 (Core Defense Mechanisms), caps. de ataque a controle de acesso, autenticação e injeção, cap. 21 (metodologia) — (não aberto: citado por conhecimento consolidado; as páginas da editora e do distribuidor retornaram acesso negado) — embasa: a mesma taxonomia de classes de falha (entrada não confiável, controle de acesso, autenticação) que sustenta as categorias do Top 10; confirmada pelas fontes abertas abaixo (lista de tópicos do Web Security Academy e documento do Top 10).

**Artigos/papers**

- MITRE, metodologia do CWE Top 25 de 2024 — https://cwe.mitre.org/top25/archive/2024/2024_methodology.html — embasa: dados (31.770 registros de vulnerabilidade), fórmula frequência × severidade, limitações (revisão manual parcial, apenas severidade 3.x).

**Blogs**

- PortSwigger Research — https://portswigger.net/research — embasa: o catálogo é ponto de partida; pesquisa ofensiva recente (desvio de autenticação, desincronização de requisições, XSS) mostra classes que evoluem mais rápido que as edições da lista.

**Sites/guias de referência**

- OWASP Top 10:2025, introdução e metodologia — https://top10.owasp.org/2025/0x00_2025-Introduction — embasa: lista das 10 categorias, mudanças desde 2021, métrica de incidência, número de fraquezas, votação de praticantes, limitações.
- OWASP Top 10:2025, A01 Controle de acesso quebrado — https://top10.owasp.org/2025/A01_2025-Broken_Access_Control — embasa: causa raiz e prevenção de A01.
- OWASP Top 10:2025, A02 Configuração incorreta — https://top10.owasp.org/2025/A02_2025-Security_Misconfiguration — embasa: causa raiz e prevenção de A02.
- OWASP Top 10:2025, A03 Cadeia de suprimentos — https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures — embasa: escopo ampliado e prevenção de A03.
- OWASP Top 10:2025, A04 Falhas criptográficas — https://top10.owasp.org/2025/A04_2025-Cryptographic_Failures — embasa: causa raiz e prevenção de A04.
- OWASP Top 10:2025, A05 Injeção — https://top10.owasp.org/2025/A05_2025-Injection — embasa: separação entre dados e comandos.
- OWASP Top 10:2025, A06 Projeto inseguro — https://top10.owasp.org/2025/A06_2025-Insecure_Design — embasa: distinção entre defeito de projeto e de implementação, prevenção.
- OWASP Top 10:2025, A07 Falhas de autenticação — https://top10.owasp.org/2025/A07_2025-Authentication_Failures — embasa: causa raiz e prevenção de A07.
- OWASP Top 10:2025, A08 Integridade de software ou dados — https://top10.owasp.org/2025/A08_2025-Software_or_Data_Integrity_Failures — embasa: causa raiz e prevenção de A08.
- OWASP Top 10:2025, A09 Registro e alerta — https://top10.owasp.org/2025/A09_2025-Security_Logging_and_Alerting_Failures — embasa: causa raiz e prevenção de A09.
- OWASP Top 10:2025, A10 Condições excepcionais — https://top10.owasp.org/2025/A10_2025-Mishandling_of_Exceptional_Conditions — embasa: falha aberta, reversão de transações.
- OWASP Top 10 (página do projeto) — https://owasp.org/www-project-top-ten/ — embasa: o documento se define como "documento de conscientização", usando "padrão" em sentido amplo.
- OWASP API Security Top 10, edição 2023 — https://api-security.owasp.org/editions/2023/en/0x11-t10 — embasa: as 10 categorias de API.
- OWASP API Security, API1 Autorização quebrada em nível de objeto — https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization — embasa: por que o BOLA ocorre e prevenção.
- OWASP API Security, API6 Fluxos sensíveis de negócio — https://api-security.owasp.org/editions/2023/en/0xa6-unrestricted-access-to-sensitive-business-flows — embasa: risco de fluxo sem defeito de código.
- OWASP Mobile Top 10, riscos 2024 — https://owasp.github.io/www-project-mobile-top-10/2023-risks — embasa: nomes de M1 a M10.
- OWASP ASVS — https://asvs.owasp.org/ — embasa: versão 5.0.0, formato de identificador de requisito com versão, finalidade como base de requisitos e de contratação.
- MITRE, CWE Top 25 de 2024, lista — https://cwe.mitre.org/top25/archive/2024/2024_top25_list.html — embasa: ranking de fraquezas, incluindo fraquezas de memória.
- MITRE, CWE Top 25 de 2024, visão geral — https://cwe.mitre.org/top25/archive/2024/2024_cwe_top25.html — embasa: escopo da lista (31.770 registros).
- PortSwigger Web Security Academy, todos os tópicos — https://portswigger.net/web-security/all-topics — embasa: mapa de classes de vulnerabilidade com laboratórios (controle de acesso, autenticação, lógica de negócio, SSRF, injeção).
