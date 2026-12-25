---
assunto: erros-e-validacao
topico: taxonomia-de-erros
resumo: "Eixos de classificação de erros (origem, culpa, recuperabilidade, persistência, ator que age) e como cada eixo decide o tratamento, a retentativa e o que se expõe ao cliente."
quando_ler: "ao definir como um sistema classifica, trata, repete ou expõe erros, ou ao criar ou revisar a taxonomia de erros de um sistema"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao, resiliencia-e-tolerancia-a-falhas, apis-e-contratos]
---
# Taxonomia de erros

## Conceitos

**Taxonomia de erros** é o conjunto de eixos de classificação que permite decidir, para cada erro, quatro coisas: quem trata, se repete, o que registra e o que informa a quem chamou. Classificar não é rotular por estética. Cada eixo existe porque orienta uma decisão de tratamento. Eixo que não muda nenhuma decisão deve ser descartado.

**Vocabulário de base** (dependabilidade): *falta* (fault) é a causa; *erro* é o estado interno incorreto que a falta produz; *falha* (failure) é o desvio observável do serviço. Neste tópico, "erro" no sentido comum de engenharia de software cobre os três; quando a distinção importa, o texto diz falta, estado errôneo ou falha.

**Eixos de classificação e a decisão que cada um orienta**

| Eixo | Valores | Decisão que orienta |
|---|---|---|
| Origem / natureza | domínio (regra de negócio violada), técnico ou de infraestrutura (dependência, I/O, rede, recurso), defeito de programação (bug) | Quem corrige, o que se registra, se vira alerta, qual a mensagem |
| Culpa | de quem chamou (entrada ou uso inválido), de quem foi chamado (falha interna ou de dependência), de ninguém em particular (ambiente) | Se a resposta é "corrija e reenvie" ou "tente depois", e quem recebe o alerta |
| Recuperabilidade | recuperável (o escopo atual pode seguir ou compensar), irrecuperável (estado suspeito ou invariante quebrada) | Tratar e seguir ou abortar a unidade de trabalho (requisição, tarefa, processo) |
| Persistência | transitório (some sozinho), permanente (só muda com intervenção), intermitente (volta sem padrão) | Se repetir faz sentido |
| Expectativa | esperado (previsto no contrato da operação), inesperado | Se faz parte do tipo de retorno ou do contrato, ou se é desvio |
| Ator que pode agir | usuário final, chamador (sistema ou desenvolvedor da integração), operador, desenvolvedor | Para quem a mensagem é escrita e para onde o alerta vai |

**Os eixos não são independentes.** Padrões recorrentes:

- Defeito de programação é quase sempre inesperado, irrecuperável no escopo local e de culpa de quem escreveu o código; o ator é o desenvolvedor.
- Erro de domínio é esperado, permanente para a mesma entrada no mesmo estado, de culpa de quem chamou; o ator é o usuário ou o chamador.
- Erro técnico exógeno (rede, disco, dependência) é esperado como classe, geralmente transitório, e o ator é o operador ou o próprio sistema, por retentativa.

**As quatro categorias práticas** (consolidadas de fontes de linguagem e de plataforma) são o ponto de partida mais útil, porque combinam vários eixos:

1. **Fatal:** esgotamento de recurso do processo, corrupção de ambiente. Não há limpeza sensata. Encerra-se o escopo.
2. **Defeito de programação** ("boneheaded"): argumento nulo, índice fora do intervalo, uso que viola a pré-condição, invariante interna quebrada. É bug. Não se captura para continuar; corrige-se o código.
3. **Erro "vexing"**: sinal de erro lançado em situação normal e frequente por má decisão de design da API (por exemplo, falha de conversão de texto em número em entrada de usuário). Não é categoria de erro de runtime: é defeito de design. A correção é oferecer forma sem exceção (tentativa com retorno de sucesso ou ausência).
4. **Exógeno:** causado por fatores fora do controle do programa (arquivo removido, rede fora, dependência indisponível). Não se previne por checagem prévia, pois existe corrida entre checar e usar. Sempre se trata.

**Distinção central, defendida por praticamente todas as fontes:** separar **erro recuperável** (situação prevista que o programa deve tratar) de **bug** (situação que o programador não previu, com estado possivelmente corrompido). Para bugs, a resposta correta é abortar o escopo de execução (ver [fail fast](./03-fail-fast-assercoes-e-programacao-defensiva.md)). Para erros recuperáveis, a resposta é tratar, e o desenho da API deve forçar ou facilitar esse tratamento.

**Esperado × inesperado depende da fronteira.** "Arquivo não existe" é esperado para uma função cujo contrato é "abrir arquivo informado pelo usuário" e inesperado para uma função que abre um arquivo de configuração instalado com o programa. A mesma falta muda de categoria conforme o contrato do chamador. Classifique sempre em relação ao contrato do ponto de código que observa o erro, e reclassifique ao atravessar camadas (ver [propagação e tradução](./07-propagacao-traducao-e-contexto-entre-camadas.md)).

## Regras

1. **DEVE** classificar todo erro em pelo menos três eixos antes de decidir o tratamento: origem (domínio, técnico, defeito), persistência (transitório ou permanente) e ator que pode agir. Porque: são os três que mais mudam a decisão (quem corrige, se repete, para quem escrever).
2. **DEVE** tratar defeito de programação como irrecuperável no escopo em que ocorre: abortar a unidade de trabalho, registrar com contexto completo e alertar o desenvolvedor, sem capturar para "seguir em frente". Porque: o estado pode estar corrompido e o bug fica escondido se for capturado.
3. **DEVE** separar na representação do erro o que é esperado pelo contrato (parte da assinatura, do tipo de retorno ou da documentação da operação) do que é desvio. Porque: erros esperados exigem tratamento obrigatório pelo chamador; desvios sobem até um ponto de contenção.
4. **DEVE** tratar erro de domínio como resultado normal da operação, sem alarme operacional, sem retentativa e sem contar como falha de disponibilidade. Porque: a regra funcionou corretamente ao rejeitar; alertar e repetir só gera ruído e carga.
5. **DEVE** exigir que a classificação de retentável seja declarada por quem tem o conhecimento: o ponto que detectou a falta (adaptador de dependência) marca o erro como transitório ou permanente, e quem executa a retentativa só lê essa marca. Porque: o conhecimento sobre a natureza da falta está na fronteira com a dependência, e o executor de retentativa genérico não o tem.
6. **DEVE** considerar um erro retentável somente se todas as condições forem verdadeiras: (a) a causa é transitória; (b) repetir a operação não gera efeito colateral indesejado, isto é, a operação é idempotente ou protegida por chave de idempotência; (c) o escopo ainda é válido (prazo e cancelamento não expiraram); (d) existe orçamento de tentativas. Porque: repetir erro permanente desperdiça recurso, e repetir operação não idempotente duplica efeitos. Mecanismo de repetição: [resiliência](../resiliencia-e-tolerancia-a-falhas/).
7. **DEVE** tratar como não retentáveis automaticamente: erro de validação, violação de regra de negócio, recurso inexistente, acesso negado, não autenticado, perda ou corrupção de dados, prazo ou cancelamento expirados e erro interno suspeito de bug. Porque: nada disso muda sozinho; só muda após alteração de entrada, estado, permissão ou código.
8. **DEVE** tratar "conflito de concorrência" (aborto de transação, versão desatualizada) como retentável em nível superior: refazer o bloco inteiro desde a leitura, não só a última chamada. Porque: repetir só o passo final reaplica sobre estado velho.
9. **DEVE** tratar "recurso esgotado" caso a caso: cota ou limite contratual esgotado é, em geral, não retentável (repetir não ajuda e pode cobrar); sobrecarga momentânea com sinal de espera é retentável após a espera indicada. Porque: o mesmo rótulo cobre causas com decisões opostas.
10. **DEVE** manter a taxonomia interna independente da taxonomia exposta a clientes e traduzir entre elas em ponto único na fronteira. Porque: a interna muda com a arquitetura; a externa é contrato (ver [contrato de erro da API](../apis-e-contratos/)).
11. **DEVE** definir a taxonomia própria do sistema com conjunto pequeno e fechado de categorias de nível alto (tipicamente de 6 a 12), cada uma com: critério de entrada, tratamento padrão, retentabilidade, ator e nível de alerta. Porque: categoria sem decisão associada é ruído.
12. **DEVE** dar a toda categoria um dono e um processo de adição (quem aprova, que decisão nova a categoria justifica). Porque: sem governança a taxonomia cresce por cópia do último erro visto.
13. **DEVERIA** modelar o "esperado" como parte do contrato da operação (tipo de retorno com variantes de erro, ou exceção declarada) e o "inesperado" como falha genérica com causa encadeada. Porque: o chamador só precisa distinguir os casos que pode tratar.
14. **DEVERIA** classificar o culpado (chamador, chamado, ambiente) no momento da detecção e propagar essa marca. Porque: define se a resposta é "corrija e reenvie", "tente depois" ou "estamos investigando", e define o alerta.
15. **DEVERIA** preferir design que elimine a categoria "vexing": oferecer operação de verificação ou de tentativa para condições frequentes, em vez de sinalizar erro para fluxo normal. Porque: erro em fluxo normal custa desempenho, polui logs e induz captura ampla.
16. **DEVERIA** registrar, para cada categoria, o campo estruturado de classificação (categoria, retentável, ator) no log e na métrica. Porque: permite agregar por categoria e medir taxa de defeito de programação separada de falha de dependência (ver [registro e agregação](./20-registro-e-agregacao-de-erros.md)).
17. **EVITAR** categoria genérica única ("erro", "erro interno", "falha") para tudo que não é validação. Porque: apaga todos os eixos e força o chamador a adivinhar se deve repetir, corrigir ou desistir.
18. **EVITAR** classificar por mecanismo ("erro de banco", "erro de fila") como eixo principal. Porque: o mecanismo não diz o que fazer; dois erros do mesmo banco (violação de unicidade e rede caída) têm tratamentos opostos.
19. **EVITAR** reclassificar defeito de programação como erro de domínio ou técnico para "limpar" alertas. Porque: transforma bug em ruído aceito e remove o sinal de que há código a corrigir.
20. **EVITAR** inferir retentabilidade pelo texto da mensagem ou pelo tipo da exceção de biblioteca de terceiros. Porque: é frágil e muda entre versões; o adaptador deve mapear explicitamente para a taxonomia própria.
21. **EVITAR** capturar categoria irrecuperável em camada intermediária para convertê-la em valor de erro comum. Porque: oculta o desvio e permite que o processo siga em estado suspeito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Erro causado por entrada inválida ou regra de negócio violada | Classificar como domínio, esperado, permanente, culpa de quem chamou, ator usuário ou chamador. Responder com detalhe acionável, sem retentativa, sem alerta operacional | Seguir a próxima linha |
| Erro revela violação de pré-condição interna, invariante quebrada ou "não deveria acontecer" | Classificar como defeito de programação, irrecuperável. Abortar o escopo, registrar com contexto e alertar o desenvolvedor. Ao cliente: erro interno genérico | Seguir a próxima linha |
| Erro vem de dependência externa, I/O, rede ou recurso | Classificar como técnico/exógeno. Decidir persistência: transitório (retentável se idempotente), permanente (configuração, permissão, dado ausente) ou desconhecido | Tratar como desconhecido (próxima linha) |
| Persistência desconhecida | Tratar como não retentável automaticamente na primeira versão, expor com categoria "técnico desconhecido" e medir; promover a retentável só com evidência | Se a operação é idempotente e o custo de repetir é baixo, permitir número pequeno de tentativas |
| A operação a repetir não é idempotente | Não repetir sem chave de idempotência ou verificação de resultado anterior | Repetir sob orçamento de tentativas, prazo e backoff |
| Conflito de concorrência ou aborto de transação | Repetir o bloco transacional inteiro, com limite | Se persistir, expor como conflito ao chamador |
| Causa é cota ou limite contratual esgotado | Não repetir; expor como recurso esgotado, ator: chamador ou operador | Se for sobrecarga momentânea com indicação de espera, repetir após a espera indicada |
| Caso ambíguo entre domínio e defeito (ex.: dado "impossível" vindo de armazenamento próprio) | Se o dado passou pelas validações da fronteira e ainda assim está inválido, é defeito (ou corrupção): tratar como irrecuperável e alertar | Se o dado veio de fonte externa não confiável, é validação: tratar como domínio |
| Caso ambíguo entre técnico e domínio (ex.: "recurso não encontrado" por réplica atrasada) | Perguntar se a causa é o estado do negócio (domínio) ou a infraestrutura (técnico). Se for atraso de consistência, tratar como técnico transitório e limitar a repetição | Se o estado de negócio realmente não tem o recurso, domínio |
| Condição ocorre em fluxo normal e frequente | Remover o erro do desenho: operação de verificação, tentativa com resultado ou valor opcional | Se rara e indica problema real, erro/exceção |
| Chamador pode razoavelmente se recuperar | Tornar o erro parte do contrato (esperado, obrigatório de tratar) | Se só um bug causa o erro, não declarar no contrato; deixar subir |
| Nova categoria proposta | Aceitar só se muda ao menos uma decisão (tratamento, retentabilidade, ator, alerta ou código exposto) | Rejeitar e usar a categoria existente com detalhe estruturado |
| Mapear taxonomia interna para status exposto ao cliente | Mapa fixo, em um único módulo de fronteira, com poucas categorias externas e detalhe estruturado (razão + domínio) para o resto | Nunca expor a hierarquia interna |

> Nota (posição minoritária): parte da tradição (linguagens com exceções declaradas) defende que a distinção recuperável × bug seja imposta pelo compilador, com exceções declaradas para condições recuperáveis e não declaradas para bugs. A posição dominante em design recente é a mesma separação conceitual, mas com tipos de resultado ou exceções sem declaração, porque a declaração obrigatória dificulta evolução da API e composição. Adote a separação conceitual independentemente do mecanismo; o mecanismo é decisão do tópico [sinalização de erros](./04-mecanismos-de-sinalizacao-de-erros.md).

> Nota (posição minoritária): sistemas que isolam processos e guardam estado em pontos de verificação toleram abortar na primeira violação de invariante, inclusive por esgotamento de recurso e estouro aritmético. Sistemas monolíticos de longa vida costumam abortar só a requisição. O critério é o raio de contaminação do estado, não a categoria em si.

> Nota (divergência de nomes): as fontes usam "erro operacional × erro de programador", "recuperável × bug", "esperado × inesperado" e "exógeno × boneheaded" para o mesmo corte principal. Trate como sinônimos aproximados; registre na taxonomia própria um único termo.

### Como a taxonomia interna se relaciona com as categorias expostas

1. A taxonomia **interna** serve ao tratamento e à operação: dezenas de tipos, hierarquia livre, mutável.
2. A taxonomia **externa** (status do protocolo) é contrato estável: poucas categorias canônicas (argumento inválido, não encontrado, já existe, sem permissão, não autenticado, pré-condição falhou, conflito/aborto, cota esgotada, indisponível, prazo excedido, interno).
3. Mapeamento é **muitos para um** e em ponto único. Duas categorias internas podem cair no mesmo status externo; o detalhe diferencia por um par estável (razão, domínio) mais metadados estruturados.
4. O cliente deve decidir por **status + razão**, nunca por texto de mensagem. Detalhes em [catálogo e formato no contrato da API](../apis-e-contratos/).
5. Defeito de programação e falha técnica desconhecida viram o mesmo status externo (interno/indisponível, conforme o caso), sem vazar causa. A diferença permanece no log.
6. A resposta a quem não tem permissão não pode variar conforme o recurso exista ou não. Se a permissão é decidida sem consultar o recurso (sobre a coleção ou o pai), responder "sem permissão" nos dois casos; se depende do recurso (dono, inquilino), responder "não encontrado" nos dois casos, com a mesma razão e o mesmo corpo. Ver [apis orientadas a recursos](../apis-e-contratos/03-apis-orientadas-a-recursos.md), [isolamento entre inquilinos](../multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento.md) e [mensagens por audiência](./19-mensagens-de-erro-por-audiencia.md).

### Como evitar crescimento descontrolado e a categoria única

- **Teste de admissão:** categoria nova só entra se mudar uma decisão. Tabela de categorias tem as colunas: critério, tratamento, retentável, ator, alerta, status externo. Coluna que ficaria igual à de outra categoria indica duplicata.
- **Dois níveis:** categoria (poucas, fechada) e razão/código (muitas, aberta, estável). Crescimento ocorre nas razões, não nas categorias. Ver [design de tipos e códigos](./06-design-de-tipos-e-codigos-de-erro.md).
- **Teto e revisão periódica:** se a categoria "outros" ou "desconhecido" ultrapassa fração relevante dos eventos, reclassifique os mais frequentes em vez de criar tipos novos por erro.
- **Contra a categoria única:** um erro sem categoria específica entra como "técnico desconhecido" (com campo de origem), nunca como "erro" sem tipo, e é medido para ser reclassificado.
- **Reutilização antes de criação:** prefira categoria e tipos padrão já existentes; criar tipo só quando houver propriedade programática útil ao chamador.

## Checklist

**Ao planejar**

- [ ] Definir os eixos que o sistema usa (origem, persistência, ator, culpa, esperado) e a decisão que cada um orienta.
- [ ] Listar as categorias de nível alto com critério, tratamento, retentabilidade, ator, alerta e status externo.
- [ ] Definir quem declara "retentável" (adaptador na fronteira da dependência) e onde essa marca viaja.
- [ ] Definir o mapa único interna para externa e onde ele mora.
- [ ] Definir o processo de adição de categoria e o dono da taxonomia.
- [ ] Decidir o que é esperado no contrato de cada operação pública.
- [ ] Mapear operações não idempotentes e definir chave de idempotência ou proibição de repetir.
- [ ] Decidir a política para persistência desconhecida (padrão: não repetir automaticamente).

**Ao revisar**

- [ ] Todo erro novo tem categoria, persistência e ator explícitos.
- [ ] Nenhum defeito de programação é capturado e convertido em resultado comum.
- [ ] Nenhum erro de domínio gera alerta operacional nem retentativa.
- [ ] Retentabilidade não é inferida por texto de mensagem nem por tipo de biblioteca de terceiros.
- [ ] Toda repetição é limitada, respeita prazo e cancelamento, e só ocorre em operação idempotente.
- [ ] Taxonomia interna não vaza para o contrato; mapeamento está em um único lugar.
- [ ] A categoria "desconhecido" é medida e reclassificada.
- [ ] Nova categoria passou no teste de admissão (muda ao menos uma decisão).
- [ ] Log e métrica carregam categoria, retentável e ator como campos estruturados.
- [ ] Condições frequentes não são sinalizadas como erro (sem erro "vexing").

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todo erro vira "erro interno" ou um tipo único genérico | Introduzir categorias por decisão (domínio, técnico transitório, técnico permanente, defeito); mapear nas fronteiras |
| Alerta de plantão disparado por entrada inválida de usuário | Classificar como domínio; contar em métrica de negócio, sem alerta |
| Retentativa em erro de validação, permissão negada ou recurso inexistente | Marcar essas categorias como não retentáveis; executor lê a marca |
| Execução de repetição genérica que repete qualquer exceção | Repetir apenas categoria marcada como transitória pelo adaptador |
| Operação não idempotente repetida após timeout, gerando duplicidade | Chave de idempotência ou consulta de estado antes de repetir |
| Captura ampla que registra e segue em erro de programação | Deixar subir até o ponto de contenção; abortar a unidade de trabalho |
| Bug tratado como erro de domínio para "reduzir ruído" | Reclassificar como defeito; corrigir o código; manter alerta |
| Hierarquia de exceções com centenas de classes, uma por mensagem | Poucas categorias e códigos estáveis em dados, não em tipos |
| Taxonomia com categoria "outros" que concentra a maioria dos eventos | Reclassificar os mais frequentes; revisar periodicamente |
| Classificação por mecanismo ("erro de banco") | Reclassificar por decisão (conflito, indisponível, defeito, domínio) |
| Cliente decide por texto de mensagem | Expor status + razão estável + metadados; mensagem é só para humanos |
| Taxonomia interna espelhada literalmente no contrato externo | Mapa muitos-para-um na fronteira; interna livre para evoluir |
| Condição normal e frequente sinalizada como erro (checagem prévia só por exceção) | Operação de tentativa/verificação ou valor opcional; erro só para o raro |
| Recurso esgotado sempre repetido (ou nunca repetido) | Distinguir cota esgotada (não repetir) de sobrecarga momentânea (repetir após espera) |
| Erro de "não encontrado" tratado como permanente em sistema com consistência eventual | Tratar como técnico transitório por janela curta, com limite |
| Repetição só do último passo após aborto de transação | Refazer o bloco transacional inteiro |
| Dado "impossível" vindo de armazenamento próprio mostrado como erro do usuário | Tratar como defeito ou corrupção; alertar desenvolvedor ou operador |

## Exemplo agnóstico

Taxonomia mínima do sistema, em dados (tabela de categorias) e em código (classificação na fronteira e decisão de repetir).

```
// Tabela de categorias: cada linha existe porque muda ao menos uma decisão
// externo: conjunto permitido; com mais de uma opção, quem lança escolhe e grava em erro.statusExterno
CATEGORIAS = {
  DOMINIO:            { retentavel: nunca,      ator: USUARIO_OU_CHAMADOR, alerta: nenhum,        externo: ARGUMENTO_INVALIDO | PRECONDICAO_FALHOU | NAO_ENCONTRADO | JA_EXISTE },
  ACESSO:             { retentavel: nunca,      ator: CHAMADOR,            alerta: seguranca,     externo: SEM_PERMISSAO | NAO_AUTENTICADO | NAO_ENCONTRADO },   // o último oculta a existência
  CONFLITO:           { retentavel: bloco_todo, ator: CHAMADOR,            alerta: nenhum,        externo: CONFLITO },
  COTA:               { retentavel: nunca,      ator: CHAMADOR_OU_OPERADOR,alerta: capacidade,    externo: RECURSO_ESGOTADO },
  PRAZO:              { retentavel: nunca,      ator: OPERADOR,            alerta: se_persistir,  externo: PRAZO_EXCEDIDO },
  TECNICO_TRANSITORIO:{ retentavel: se_idempotente, ator: OPERADOR,        alerta: se_persistir,  externo: INDISPONIVEL },
  TECNICO_PERMANENTE: { retentavel: nunca,      ator: OPERADOR,            alerta: imediato,      externo: INTERNO },
  TECNICO_DESCONHECIDO:{retentavel: nunca,      ator: OPERADOR,            alerta: imediato,      externo: INTERNO },
  DEFEITO:            { retentavel: nunca,      ator: DESENVOLVEDOR,       alerta: imediato,      externo: INTERNO },
  FATAL:              { retentavel: nunca,      ator: OPERADOR,            alerta: imediato,      externo: INTERNO }   // encerra o escopo
}

// Adaptador da dependência: quem sabe declara persistência e se a operação pode ter sido executada
funcao chamarDependencia(req, prazo):
  tente:
    retorne cliente.enviar(req, tempoLimite = min(LIMITE_POR_TENTATIVA, prazo.restante))
  capture falhaAoConectar e:                                  // nada foi enviado
    lance ErroSistema(categoria = TECNICO_TRANSITORIO, resultadoDesconhecido = falso, causa = e, operacao = "dep.enviar")
  capture tempoEsgotadoNaResposta, conexaoInterrompida e:     // enviado sem resposta: pode ter sido executado
    lance ErroSistema(categoria = TECNICO_TRANSITORIO, resultadoDesconhecido = verdadeiro, causa = e, operacao = "dep.enviar")
  capture respostaRecusada e quando e.motivo == "credencial_invalida":
    lance ErroSistema(categoria = TECNICO_PERMANENTE, resultadoDesconhecido = falso, causa = e, operacao = "dep.enviar")
  capture ErroDoCliente e:                                    // demais falhas declaradas pela biblioteca cliente
    lance ErroSistema(categoria = TECNICO_DESCONHECIDO, resultadoDesconhecido = verdadeiro, causa = e, operacao = "dep.enviar")
  // sem captura do tipo-raiz: defeito deste adaptador sobe como defeito

// Executor de repetição: só lê as marcas, nunca adivinha
funcao executarComRepeticao(operacao, ehIdempotente, orcamento, prazo):
  ultimo = nenhum; desconhecido = falso
  enquanto verdadeiro:
    se prazo.expirado:                             // também cobre prazo vencido na chegada
      lance ErroSistema(categoria = PRAZO, resultadoDesconhecido = desconhecido, causa = ultimo)
    tente: retorne operacao(prazo)
    capture ErroSistema e:
      ultimo = e
      desconhecido = desconhecido ou e.resultadoDesconhecido      // uma tentativa anterior pode ter sido executada
      repetivel = CATEGORIAS[e.categoria].retentavel == "se_idempotente" e ehIdempotente
      espera = orcamento.proximaEspera()                          // mecanismo de espera: ver resiliência
      se não repetivel ou prazo.restante <= espera ou não orcamento.consumir(1):
        lance e.com(resultadoDesconhecido = desconhecido)         // o último erro nunca se perde
      espere(espera)
    // DEFEITO e FATAL não são ErroSistema: passam direto. CONFLITO é relançado: quem repete é o dono do bloco transacional

// Fronteira: traduz interna para externa em um único lugar
funcao traduzirParaCliente(erro):
  cat = erro.categoria ou DEFEITO                  // o que chega sem categoria é defeito
  registrar(nivel = CATEGORIAS[cat].alerta, categoria = cat, ator = CATEGORIAS[cat].ator, causa = erro.causa, idCorrelacao)
  se erro.resultadoDesconhecido:                   // o cliente consulta ou repete com a mesma chave, não com pedido novo
    retorne Resposta(status = statusDe(erro, cat), razao = "RESULTADO_DESCONHECIDO", idCorrelacao)
  se cat em {DEFEITO, FATAL, TECNICO_PERMANENTE, TECNICO_DESCONHECIDO}:
    retorne Resposta(status = INTERNO, razao = "ERRO_INTERNO", idCorrelacao)     // sem vazar causa
  retorne Resposta(status = statusDe(erro, cat), razao = erro.razaoEstavel, metadados = erro.metadados)

funcao statusDe(erro, cat):
  retorne CATEGORIAS[cat].externo se tem uma só opção, senão erro.statusExterno   // obrigatório ao lançar
```

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, 3ª ed., cap. 10 (itens 69 a 72: exceções só em condições excepcionais; checked para recuperável e unchecked para erro de programação; evitar checked desnecessário; preferir exceções padrão) — https://madplay.github.io/en/effectivejava-chapter10-exceptions — embasa: separação recuperável × erro de programação e uso de API de verificação de estado ou valor opcional para condições frequentes (resumo por item de terceiros; o texto do livro não foi aberto, a editora respondeu 403).
- Michael Nygard, *Release It!* (não aberto: citado por conhecimento consolidado), caps. de estabilidade (padrões de integração e anti-padrões, "Integration Points" e "Fail Fast") — embasa: erros de integração são o caso normal e devem ser tratados com tempo limite e fronteiras de falha; confirmado em parte pelas fontes abertas sobre erros exógenos e retentativa.
- Lee e Anderson, *Fault Tolerance: Principles and Practice* (não aberto: citado por conhecimento consolidado), cap. 1 — embasa: distinção falta, erro e falha, e faltas transitórias, intermitentes e permanentes; confirmada pelo artigo de Avizienis et al. abaixo.

**Artigos/papers**

- Avizienis, Laprie, Randell e Landwehr, *Basic Concepts and Taxonomy of Dependable and Secure Computing*, IEEE TDSC, 2004 — https://drum.lib.umd.edu/handle/1903/6459 (página do relatório técnico com o resumo; o PDF não foi lido) — embasa: vocabulário falta, erro e falha, e os meios de tratar faltas (prevenção, tolerância, remoção, previsão). A classificação de faltas por persistência (permanente e transitória) vem do conhecimento consolidado do artigo.
- Gunawi et al., *What Bugs Live in the Cloud?* (não aberto: o PDF da conferência retornou 404; citado por conhecimento consolidado) — embasa: tratamento de erro e de recuperação é fonte frequente de bugs em sistemas de nuvem, o que reforça manter a taxonomia pequena e testar caminhos de erro.

**Blogs**

- Eric Lippert, *Vexing exceptions* — https://ericlippert.com/2008/09/10/vexing-exceptions/ — embasa: categorias fatal, "boneheaded", "vexing" e exógena e o tratamento de cada uma; corrida entre checar e usar para erros exógenos.
- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separação entre erro recuperável e bug, abandono (fail fast) para bugs, crítica a códigos de retorno, exceções e exceções declaradas. (Lido até cerca de 100 mil dos 137 mil caracteres.)

**Sites/guias de referência**

- Google, *AIP-193: Errors* — https://google.aip.dev/193 — embasa: modelo de erro com status canônico, razão e domínio estáveis, metadados estruturados em vez de texto, permissão verificada antes de existência (vale quando a permissão não depende do recurso), erros parciais desaconselhados.
- IETF, *RFC 9110, HTTP Semantics*, seção 15.5.4 — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: responder "não encontrado" para ocultar a existência de recurso proibido.
- Google, *AIP-194: Automatic retry* — https://google.aip.dev/194 — embasa: lista de categorias retentáveis e não retentáveis, condições para repetir (sem mudança de estado indesejada, não transacional), aborto de transação repetido em nível superior, cota esgotada geralmente não retentável.
- Microsoft Learn, *Best practices for exceptions* — https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions — embasa: tratar só o que é recuperável, evitar exceções em condições comuns (checagem prévia ou forma de tentativa, com a ressalva da corrida), usar tipos padrão, restaurar estado quando a operação não completa.
