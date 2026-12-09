# Trilha em módulos

Decidido em 2026-12-03, revisto em 2026-12-06 e em 2026-12-08 (trilha completa, 28 módulos). Formato híbrido: cada módulo tem **lições** curtas (5–8 passos, um conceito, ~10 min) e termina com **um caso** completo (12–16 passos, 15–40 min) que aplica os conceitos do módulo. O nível é do módulo. A ordem dos módulos é o pré-requisito padrão; saltos explícitos vão em `prerequisitos`.

## Para quem

Persona: quem programa um pouco (fez um site ou um script, sabe o que é uma tabela) e **nunca desenhou um sistema**. Não sabe o que é servidor, latência ou cache além do nome. Lê no celular, em blocos de 10 minutos. Aprende decidindo: cada decisão é um palpite antes da explicação, não um teste do que já foi dito.

O que isso exige do texto:

- Todo termo é ensinado no primeiro passo da trilha que o usa. A validação do build varre o texto de cada passo atrás das formas de cada termo (`Conceito.formas`) e falha se um termo aparecer antes do passo que o ensina. Os conceitos de itens anteriores (`previosDe`) saem dessa varredura, não de lista à mão.
- Orçamento de conceitos novos por item, conferido no build:

  | Nível | Por lição | Por caso |
  |---|---|---|
  | iniciante | 5 | 8 |
  | intermediário | 6 | 10 |
  | avançado | 6 | 12 |

- No máximo 2 conceitos por decisão, revelados depois da escolha. Nenhuma opção usa o termo que só é explicado depois.
- A resposta não sai da forma: a recomendada nunca é a opção mais longa, e não é a mais curta em mais da metade das decisões do item. A ordem das opções é embaralhada por sessão.
- Toda opção não recomendada muda o painel ou o diagrama.
- Cada item abre com uma **revisão** (uma decisão sobre item anterior) e fecha com uma **transferência** (o mesmo raciocínio em outro sistema), sem conceito novo. O resumo mostra quantas decisões o aluno acertou de primeira.
- Métricas marcadas `origem: 'ilustrativo'` aparecem com "≈" no painel. O que não é número (autorização, cobrança dupla, ordem das mensagens) usa `format: 'estado'`: 0 = ok, 1 = em risco, 2 = violado.
- Caso que ensina de passagem um conceito que uma lição planejada vai ensinar a fundo declara `aprofunda: '<id da lição>'`; a lição planejada lista o conceito em `ensina`. O build obriga. Quando a lição for escrita, o conceito sai do caso e vai para ela.

## Critérios para escolher o que entra

O atlas tem 31 assuntos e cerca de 650 tópicos; a trilha não cobre tudo, mas a base escolhida não pode ser rasa. Revisto em 2026-12-08 para não comprimir o conteúdo em poucos módulos.

1. Toda lição tem uma decisão cujas opções mudam o diagrama ou o painel (métrica ou `format: 'estado'`). O que não cumpre vai para um módulo extra ou fica só no atlas.
2. Cada lição serve a um passo do caso que fecha o módulo. Os casos cobrem os clássicos de entrevista (`entrevistas/system-design`).
3. No máximo 10 lições por módulo; acima disso, o módulo se divide em dois, cada um com seu caso.
4. Pré-requisito antes de quem o usa.
5. Cada conceito é ensinado uma vez só. O registro está nos docs por módulo e é conferido por `python3 docs/planejamento/verificar_trilha.py`.
6. Título de lição sem parênteses: o id é o slug do título.

## Módulos

28 módulos, 210 lições e 29 casos. **Esp.** marca especialização: nenhum módulo seguinte depende dela. A base completa termina no M15; os módulos 27 e 28 são extras, com formato adaptado (o diagrama mostra módulos de código ou times em vez de servidores), decidido quando forem escritos.

Detalhe de cada módulo em `docs/planejamento/modulos/NN-slug.md`: por lição, conceitos novos, a decisão e o que ela muda no painel, tópicos do atlas e o passo do caso que ela serve. M02 a M05 têm também o esboço completo do caso. O detalhe do M06 em diante pode mudar depois do teste com iniciantes.

| # | Módulo | Nível | Lições | Caso de fechamento |
|--:|---|---|---|---|
| 01 | Fundamentos | iniciante | O que acontece ao abrir um link · O que precisa ser bom · Conta de guardanapo · Onde guardar · Guardar a resposta | **Mural de avisos do condomínio** e **Encurtador de URL** (escritos) |
| 02 | Contas e permissões | iniciante | Autenticação · Sessão e token · Recuperar a conta · Segundo fator · Autorização · Papéis · Injeção · HTTPS e certificado | Área do aluno da escola de idiomas |
| 03 | Dados que não se corrompem | iniciante | Modelar as tabelas · Chave estrangeira · Validação de entrada · Erros que ajudam · Transação · Edição concorrente · Datas e horas · Consulta lenta · Testes automatizados | Lista de tarefas da equipe |
| 04 | Arquivos e segundo plano | iniciante | Configuração e segredos · Mais de um servidor · Armazenamento de objetos · CDN · Trabalho em segundo plano · Tarefas agendadas · Timeout e retentativa · Idempotência · Dados pessoais · Backup e restauração | Álbum de fotos da família e **Encurtador de URL: o crescimento** (escrito) |
| 05 | Ver o sistema | intermediário | Logs estruturados · Métricas · Alertas que acordam por motivo certo · Orçamento de erro · Monitorar de fora · Incidente e postmortem | O delivery que caía de madrugada |
| 06 | Mudar sem derrubar | intermediário | Ambientes iguais · Integração contínua · Estratégias de deploy · Saúde e desligamento gracioso · Liberação gradual · Migração de esquema sem parar · Voltar atrás | A noite da promoção |
| 07 | Dinheiro e parceiros | intermediário | Dinheiro sem arredondar errado · Máquina de estados · Chamar a API do parceiro · Chave de idempotência · Webhook recebido · Gravar e avisar sem perder · Razão de partidas dobradas · Conciliação | Checkout de loja pequena |
| 08 | Abrir a API para outros | intermediário | Desenho de API · Paginação por cursor · Chave de API · Acesso delegado · Limite de uso e cotas · Versionar sem quebrar · Webhook enviado · Porta de entrada · Pensar como atacante | API de fretes para lojas parceiras |
| 09 | Do lado do usuário | intermediário | Onde a página é montada · Estado no cliente e no servidor · O que deixa a página lenta · Rede ruim · App antigo em campo · Acessibilidade · Vários idiomas | App de pedidos da padaria |
| 10 | Serviços e mensagens | intermediário | Quando separar um serviço · Cada serviço com seus dados · Fila e publicar-assinar · Log de eventos · Entrega repetida e deduplicação · Ordem e partições · Fila de mensagens mortas · Pressão de volta · Rastreamento · Fluxos longos e saga | Central de notificações |
| 11 | Aguentar falhas | intermediário | Falha em cascata · Tempestade de retentativas · Disjuntor · Anteparas · Recursos que acabam · Descartar carga e fila de espera · Degradar com elegância · Reserva com prazo · Teste de carga | Venda de ingressos do festival |
| 12 | Copiar para ler mais | intermediário | Réplica de leitura · Consistência eventual · Ler o que acabou de escrever · Cache: escrever junto ou depois · Avalanche no cache · Chave quente · Réplica para não cair | Página de produto na Black Friday |
| 13 | Quando um banco não basta | intermediário | Banco não relacional · Dividir os dados · Hash consistente · Montar o feed na escrita · IDs que seguem o tempo | Feed de notícias |
| 14 | Buscar e ranquear | intermediário | Busca por palavra · Relevância · Índice em dia · Autocompletar · Contadores que não travam · Mais vistos e placar | Busca e mais vendidos da livraria on-line |
| 15 | Custo | intermediário | Custo de um pedido · Tamanho certo · Escalar sozinho · Dado quente e dado frio · O preço de mover dados · Servidor, contêiner ou sem servidor · Compromisso de capacidade · Orçamento e anomalia | A conta da nuvem triplicou |
| 16 | Tempo real | avançado | Conexão persistente · Presença · Ordem na conversa · Reconectar e recuperar · Funcionar sem rede · Criptografia ponta a ponta | Chat em grupo |
| 17 | Editar junto | avançado | Relógios que discordam · Relógio lógico · Conflito de edição · Mesclar sozinho · Transformar operações · Primeiro no aparelho | Editor de documentos colaborativo |
| 18 | Mapas e localização (esp.) | avançado | Coordenadas e distância · O que está perto · Índice espacial · Posição ao vivo · Cerca geográfica · Rota e tempo de chegada · Privacidade da localização | Entregador mais perto |
| 19 | Vídeo e arquivos grandes (esp.) | avançado | Envio que retoma · Processar em etapas · Vídeo que se adapta à rede · Ao vivo e gravado · Proteger o conteúdo | Plataforma de aulas em vídeo |
| 20 | Muitos clientes | avançado | Inquilino e isolamento · Garantir que não vaza · Vizinho barulhento · Agenda recorrente e horário de verão · Log de auditoria · Login da empresa · Configuração por cliente · Onde mora cada cliente | Agenda online para clínicas |
| 21 | Vender como serviço (esp.) | avançado | Planos e direitos · Ciclo da assinatura · Cobrança por uso · Fatura e inadimplência · Painel interno · Entrar como o cliente · Corrigir dado à mão · Encerrar conta e devolver dados | Agenda para clínicas: a cobrança |
| 22 | Dados para decidir | avançado | Operar e analisar · Eventos de produto · Pipeline em lote · Armazém de dados · Processar em fluxo · Dado atrasado · Qualidade e contrato de dados · Reprocessar o passado · Teste A/B | Contador de cliques em anúncios |
| 23 | IA como peça | avançado | Modelo de linguagem como peça · Resposta em formato certo · Busca por significado · Responder com os documentos · Injeção de instrução · Guarda-corpos · Avaliar respostas da IA · Custo e espera por token · Plano B quando o modelo falha | Assistente de atendimento |
| 24 | Agentes (esp.) | avançado | Ferramentas · O laço do agente · Memória · Quanto o agente decide · Vários agentes · Rastrear o que o agente fez | Agente que remarca consultas |
| 25 | Evoluir a arquitetura | avançado | Fronteiras do domínio · Separar leitura de escrita · Eventos como verdade · Estrangular o legado · Camada anticorrupção · Dados em dois sistemas · Integração por arquivo e lote · Vigiar a arquitetura | Trocar o sistema de 20 anos da cooperativa |
| 26 | Escala global e desastres | avançado | Zonas e regiões · RTO e RPO · CAP e PACELC · Quórum · Várias regiões ativas · Consenso e líder · Trava distribuída e token de cerca · Arquitetura em células | Carteira digital com transferência instantânea (usa o M07) |
| 27 | Extra: design de código | intermediário | Coesão e acoplamento · Camadas e hexagonal · Entidades e objetos de valor · Agregados · Injeção de dependência · Padrões que importam · Refatorar com segurança · Código legado e costuras | Classes do estacionamento |
| 28 | Extra: produto e times | intermediário | Descobrir o problema · Fatiar a entrega · Estimar · Métricas de produto · Lei de Conway · Carga cognitiva e times · Débito técnico · Decidir em grupo | A startup de 5 a 50 pessoas |

### Conceitos já ensinados que uma lição vai aprofundar

| Lição | `ensina` | Item escrito com `aprofunda` |
|---|---|---|
| Dividir os dados | `shard` | encurtador-de-url |
| Quando separar um serviço | `microsservicos` | encurtador-de-url |

Resolvido no M08: `limite-por-origem` saiu do crescimento do encurtador e é ensinado em Limite de uso e cotas; o caso passou a dizer o teto por IP e o 429 em palavras. Só reusam, sem reensinar: `slo` (Orçamento de erro), `pipeline-de-entrega` e `deploy` (M06), `monolito-modular` (M10 e M27).

### O que ficou fora, e por quê

- **Web crawler, banco chave-valor distribuído, fila e cache distribuídos como produto**: projetos de infraestrutura, não de produto. As partes úteis (limite de taxa, deduplicação, hash consistente, réplicas) estão nos M08, M10, M12 e M13.
- **O resto de design de código, produto/UX/processo e sociotécnico**: ficam no atlas publicado; o essencial está nos extras 27 e 28.

## Decisões pendentes (dos docs M02 a M28)

Resolver antes de escrever a lição que cada uma afeta:

- **Palavras do texto já escrito que viram conceito depois.** A varredura do build falha quando a lição for escrita: "Métricas" (`encurtador-de-url.ts`, resolvido no M05: virou "Medições"), "papel" e "certificado" (mural e encurtador, antes do M02; por isso os termos planejados são "Papel de acesso" e "Certificado digital"), e "https" em exemplos de endereço. Para cada caso: reescrever a frase ou declarar `aprofunda`. No M07, "estorno" (M02 e M05) foi reescrito como devolução, e "razão" e "pelo menos uma vez" (álbum e M06) ficaram como palavras comuns: os termos são "Razão contábil" e "Entrega pelo menos uma vez".
- **"Fila" como palavra comum.** Decidido no M04: o termo é só "Fila de tarefas", sem "fila" solta nas `formas`. Falta decidir se o M10 ensina "publicar e assinar" e revisa a fila de tarefas.
- **Sem lição dona:** token de renovação (resolvido no M08: Acesso delegado o ensina, com o token de acesso), muitas consultas pequenas por tela (o N+1 de consulta; cabe em Consulta lenta?) e segurança de uploads (Álbum e M19).
- **Métricas novas no painel.** Resolvido para o M05: `detectar`, `recuperar`, `achar`, `falsos`, `perdidos`, `orcamento`, `volume`, `vazamento`, `series`, `reclama` e `repete` entraram com o módulo (`MetricId` é `string`). M02 a M04 usam métricas `estado` novas. Elas entram em `MetricId` quando o item for escrito.
- **Mais palavras do M01 que viram conceito:** "chave-valor" e "hash" (M13), "serverless" (M15) e "sob demanda" (M12). Mesma solução: reescrever a frase ou declarar `aprofunda`. Resolvido para "ambiente" e "build" no M06: nenhum conceito tem a palavra solta nas `formas` (são "Homologação", "Build verde" e "Tempo do build"), e o encurtador ficou como estava.
- **Formas de palavra comum.** Quando o termo é uma palavra do dia a dia (índice, estado, reserva, orçamento, conta, lançamento, tópico, recurso, cota), as `formas` do conceito ficam só na expressão completa ("índice invertido", "lançamento contábil"), senão a varredura acusa uso antes do ensino. Cada doc lista as suas em Pendências.
- **Casos de pico parecidos.** A noite da promoção (M06), Venda de ingressos do festival (M11) e Página de produto na Black Friday (M12): revisar juntos para que cada um tenha um problema próprio (deploy, disputa por estoque, leitura). O M06 está escrito com o problema dele: quando e como a versão entra, o canário da tarde que não vê o cupom da noite, a volta à versão anterior e a configuração mudada à mão. Carga, estoque e cache ficaram de fora dele.
- **Sobreposições a decidir:** `custo-por-operacao` ficou como conceito próprio do caso do M08, sem `aprofunda` (resolvido): é o peso de cada chamada no limite, não dinheiro, e Custo de um pedido (M15) já tem 6 conceitos; autorizar e capturar pagamento, que o caso do M11 usa, ficou no caso do M07 (`pagamento-em-duas-etapas`, resolvido), e o M11 só reusa.
- **Quase duplicatas para decidir se viram reuso:** `catalogo-de-inquilinos` (M20) × `shard-logico` (M13); `passo-registrado-do-agente` (M24) × `log-de-auditoria` (M20). Já resolvido: o M27 reusa `reescrita-total` do M25; o M18 reusa `presenca-com-prazo` do M16 em palavras, e `validade-da-posicao` deixou de ser conceito.
- **Palavras com mais de um sentido na trilha:** "token" (sessão, modelo de linguagem, cerca e outros), "estacionamento" (conceito do M01 e o estacionamento de carros do caso do M27) e "registro de decisão", em negrito nos dois encurtadores, antes de Decidir em grupo (M28).
- **Fatos a conferir antes de publicar:** prazos legais de guarda (M20 e M21) e distâncias e latências entre regiões (M26).
- **Formato dos extras:** M27 e M28 mostram módulos de código e times no diagrama; talvez peçam um tipo de peça novo em `EntityKind` e uma legenda para a seta "depende de".
- **Métricas novas.** Cada doc propõe as suas em Pendências; juntar numa lista única de `MetricId` antes de escrever o primeiro item do M02, para evitar sinônimos.
- **Pendências desatualizadas.** Os docs de cada lote foram escritos em paralelo; algumas Pendências dizem que outro doc "ainda não existe" ou pedem para conferir ids. Valem os ids atuais dos docs.
- **Ids de conceito iguais a ids de lição** (`orcamento-de-erro`, `disjuntor` e outros) são permitidos: conceitos e itens são mapas separados no `index.ts`. Confirmado no M05: `orcamento-de-erro` e `monitorar-de-fora` são conceito e lição, e o build passa. O M06 faz o mesmo com `integracao-continua`, e o M07 com `chave-de-idempotencia` e `conciliacao`.

## Antes de escrever o M02

Feito (confirmado pelo autor em 2026-12-08): teste com **3 iniciantes reais** (a persona acima) no M01 corrigido, pensando em voz alta, sem ajuda (L1, o mural e o lançamento do encurtador), e o M01 corrigido com o que saiu dele.

## Módulo 01 escrito

As cinco lições estão em `site/src/cases/licoes-fundamentos.ts`, com a Padaria Bom Grão como fio condutor. A L1 abre com "Como usar esta tela". Cada lição tem uma decisão principal, uma revisão (a partir da L2) e uma transferência, e ensina:

- L1 O que acontece ao abrir um link: servidor, requisição e resposta, DNS, HTTP, latência p99
- L2 O que precisa ser bom: requisitos, atributo de qualidade, disponibilidade, hospedagem, trade-off
- L3 Conta de guardanapo: conta de guardanapo, pico, saturação
- L4 Onde guardar: banco relacional, chave primária, índice único
- L5 Guardar a resposta: cache, acerto e falta, TTL, invalidar

O mural (`mural-de-avisos.ts`) ensina deploy, gatilho e estacionamento. O encurtador foi partido em dois:

- **Lançamento** (`encurtador-de-url.ts`, M01, ~15 min): do pedido vago ao sistema no ar. Ensina shard (de passagem, `aprofunda: 'dividir-os-dados'`), monolito modular, microsserviços (`aprofunda: 'quando-separar-um-servico'`), base62, colisão, esqueleto ambulante, pipeline de entrega e SLO.
- **Crescimento** (`encurtador-crescimento.ts`, M04, ~15 min): seis meses depois, golpistas, cliques para contar e um link viral. Ensina esquema do endereço e gargalo. Bloqueio de linha passou para Edição concorrente (M03), e instância, balanceador, sem estado e N+1 passaram para Mais de um servidor (M04), e limite por origem para Limite de uso e cotas (M08), quando cada lição foi escrita; o caso agora só os revisa.

Clássicos de entrevista (Alex Xu vol. 1/2, Grokking, roadmap.sh, `entrevistas/system-design`) com caso na trilha: encurtador, autenticação, notificações, feed, chat, álbum (Drive), checkout e carteira (pagamentos, ledger), API gateway e rate limiter (M08), ingressos (reserva), autocomplete e top-K, leaderboard, edição colaborativa, proximidade e corrida (entregador), streaming de vídeo, agregador de cliques, chat com LLM (assistente), gerador de IDs (M13) e métricas e alertas (M05).

## Módulo 02 escrito

Escrito em 2026-12-08, a partir de `docs/planejamento/modulos/02-contas-e-permissoes.md`. As oito lições estão em `site/src/cases/licoes-contas.ts`, com o Clube Bom Grão e o painel dos 12 funcionários como fio condutor; o caso está em `site/src/cases/area-do-aluno.ts`. Cada lição abre com revisão e fecha com transferência, e ensina:

- L1 Autenticação: autenticação, credencial, hash de senha, sal, força bruta
- L2 Sessão e token: cookie, sessão, token assinado, revogar
- L3 Recuperar a conta: link de recuperação, enumeração de contas, contato verificado
- L4 Segundo fator: preenchimento de credenciais, segundo fator, código temporário, página falsa, códigos de reserva
- L5 Autorização: autorização, acesso a objeto alheio, checagem no servidor, permissão, negar por padrão
- L6 Papéis: papel de acesso, menor privilégio, explosão de papéis
- L7 Injeção: injeção, consulta parametrizada, script injetado, codificar a saída
- L8 HTTPS e certificado: ataque no caminho, HTTPS, HSTS, certificado digital

O caso **Área do aluno da escola de idiomas** (16 passos, ~30 min) ensina pulverização de senhas, expiração por inatividade, escopo do papel, permissão por campo e reautenticação. Diferenças do doc: no diagrama do caso, o mural da turma liga-se à área do aluno (e não a alunos e professores) para caber na grade; na troca de e-mail, a recomendada pede "a senha de novo", porque responsáveis ainda não têm segundo fator nesse passo.

`verificar_trilha.py` passou a aceitar, no doc de um módulo já escrito, os conceitos ensinados pelo próprio item do doc (lição ou caso). Continua pendente a lista única de `MetricId` (cada item do M02 definiu as suas métricas).

## Módulo 03 escrito

Escrito em 2026-12-08, a partir de `docs/planejamento/modulos/03-dados-que-nao-se-corrompem.md`. As nove lições estão em `site/src/cases/licoes-dados.ts`, com o Sebo Folha Seca e as atendentes Ana, Beto e Clara como fio condutor; o caso está em `site/src/cases/lista-de-tarefas.ts`. Cada lição abre com revisão e fecha com transferência, e ensina:

- L1 Modelar as tabelas: um para muitos, muitos para muitos, tabela de ligação, normalizar
- L2 Chave estrangeira: chave estrangeira, registro órfão, apagar em cascata, impedir exclusão
- L3 Validação de entrada: fronteira de confiança, validação de entrada, restrição no banco, lista de permitidos, regra de negócio
- L4 Erros que ajudam: erro esperado, mensagem acionável, juntar os erros, falha inesperada, protocolo do erro
- L5 Transação: escrita pela metade, transação, confirmar e desfazer, fronteira da transação
- L6 Edição concorrente: atualização perdida, última escrita vence, bloqueio de linha, versão do registro, escrita condicional
- L7 Datas e horas: fuso horário, instante, UTC, data civil
- L8 Consulta lenta: plano da consulta, varredura completa, tempo total no banco, índice composto
- L9 Testes automatizados: teste automatizado, regressão, teste de unidade, teste de integração, pirâmide de testes

O caso **Lista de tarefas da equipe** (16 passos, ~30 min) ensina desativar em vez de apagar e sucesso parcial. `bloqueio-de-linha` saiu do crescimento do encurtador e passou a ser ensinado em Edição concorrente; o `ensina` correspondente saiu do `modulos.ts`. Em Autenticação (M02), "no mesmo instante" virou "no mesmo momento", porque `instante` agora é conceito.

Diferenças do doc:

- Os itens do pedido apontam para o **exemplar**, não para o livro (cada exemplar é único); o script de limpeza apaga exemplares parados.
- Validação de entrada usa a quantidade de 1 a 5 em **itens novos com estoque** (sacolas, marcadores), porque um exemplar usado não tem quantidade.
- Datas e horas ensina fuso horário no problema (o corte à meia-noite de Londres), antes da decisão, para as opções poderem falar de fuso.
- Consulta lenta: na opção do cache, o banco fica em 7,5 h por dia (≈30 mil das 50 mil aberturas ainda caem numa categoria expirada) em vez de 9 h; a recomendada vai a 15 ms e 0,2 h por dia.
- Testes automatizados: o pipeline passa de 6 para 8 min com os testes.
- "Confirmar e desfazer" não tem `commit` nem `rollback` como formas, para não colidir com o commit do controle de versão.
- No caso, `acesso` e `regressao` são `origem: 'ilustrativo'`, como o estado do caso do M02.

## Módulo 04 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/04-arquivos-e-segundo-plano.md`. As dez lições estão em `site/src/cases/licoes-arquivos.ts`, com a Padaria Bom Grão (encomendas pelo site) como fio condutor; o caso está em `site/src/cases/album-de-fotos.ts`. Cada lição tem revisão e transferência, e ensina:

- L1 Configuração e segredos: configuração, variável de ambiente, segredo, cofre de segredos, rotacionar
- L2 Mais de um servidor: escala horizontal, instância, balanceador, sem estado, N+1
- L3 Armazenamento de objetos: armazenamento de objetos, metadados, link assinado, envio direto
- L4 CDN: CDN, borda, servidor de origem, nome com versão
- L5 Trabalho em segundo plano: trabalho em segundo plano, fila de tarefas, trabalhador
- L6 Tarefas agendadas: tarefa agendada, disparo, sobreposição
- L7 Timeout e retentativa: timeout, retentativa, erro passageiro, prazo total da tarefa
- L8 Idempotência: idempotência, operação que acumula, chave natural
- L9 Dados pessoais: dado pessoal, titular, minimização, prazo de retenção
- L10 Backup e restauração: backup, cópia isolada, volta a um ponto no tempo, restauração testada

O caso **Álbum de fotos da família** (16 passos, ~30 min) ensina durabilidade, registro pendente, miniatura, dados escondidos na foto, recodificar e arquivo órfão. O crescimento do encurtador deixou de ensinar instância, balanceador, sem estado e N+1 (agora da L2) e só os revisa; o encurtador (lançamento) trocou "segredo", "backup" e "dado pessoal" por palavras comuns.

Diferenças do doc:
- L2: o uso desigual das instâncias ficou em 25% e 65% (30% + 70% de 200 passava do pico de 180).
- L2: com uma instância só, cada deploy apaga os carrinhos da memória (≈15 por dia), no problema e na opção "uma instância maior".
- L4: a métrica é a latência p99 **das fotos** para quem está longe; a página de cada pedido continua vindo de São Paulo. O vazamento da borda usa o endereço `/meu-pedido`, igual para todos.
- L10: "A cópia volta?" fica em risco na decisão e só vai a ok depois do ensaio.
- Rótulos das opções: a recomendada é a mais curta em 13 das 42 decisões (uma por lição, quatro no caso) e nunca a mais longa; as erradas perderam absolutos como "para sempre", "por garantia" e "já basta", que entregavam a resposta.
- Caso: a métrica de envio mede o tempo do App (o 4G da avó continua, mas espera o armazenamento); o banco com fotos custa ≈R$ 3.000 no mês 1; a tarefa da miniatura tem limite de 5 s por tentativa e prazo total de 30 s (o roteiro dizia 30 s por tentativa); foto corrompida falha depois das 3 tentativas.
- L7: o termo é "Prazo total da tarefa", porque "prazo total" já aparece como texto comum no caso do M02.
- L6: a revisão de abertura pergunta "quem deve mandar cada e-mail?", porque "agendador" só é apresentado no passo seguinte.
- L9: a recomendada apaga os dados pessoais da encomenda (não só o endereço) depois de 90 dias, para fechar com os 27.000 registros; ganhou a métrica "Pedido de exclusão da cliente".
- L10: "Encomendas perdidas" virou contagem (≈1.450, 250, ≈2) com 25 encomendas por hora das 7h às 19h; ganhou a métrica "Tempo para voltar a cópia".
- Escrito em paralelo ao M03: `transacao` e `desativar-em-vez-de-apagar` aparecem como expressões comuns, sem remeter à lição do M03 que as ensina.

`fila-de-tarefas` e `segundo-plano` não têm "fila" nem "segundo plano" soltos nas `formas`, porque as duas palavras já aparecem no M01 e no crescimento.

## Módulo 05 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/05-ver-o-sistema.md`. As seis lições estão em `site/src/cases/licoes-ver.ts`, com o Cine Aurora (cinema de rua que vende ingressos pelo site) como fio condutor; o caso está em `site/src/cases/delivery-de-madrugada.ts`. Cada lição abre com o problema e uma revisão e fecha com transferência, e ensina:

- L1 Logs estruturados: log, nível do log, log estruturado, id de correlação, uma linha por requisição (evento largo)
- L2 Métricas: métrica, taxa, erros e duração, série, rótulo, cardinalidade
- L3 Alertas que acordam por motivo certo: alerta, sintoma e causa, falso alarme, acordar alguém ou abrir chamado, roteiro do alerta
- L4 Orçamento de erro: indicador (SLI), orçamento de erro, janela móvel do SLO, taxa de queima, política do orçamento
- L5 Monitorar de fora: monitorar de fora (caixa-preta), sonda, jornada de teste, pontos de observação, pedido de teste marcado, vigiar o próprio alerta
- L6 Incidente e postmortem: incidente, comando do incidente, mitigar antes de entender, postmortem, análise sem culpa, fatores contribuintes

O caso **O delivery que caía de madrugada** (16 passos, ~30 min) ensina tempo para perceber e para recuperar, falha silenciosa, idade do item mais antigo da fila, marca de mudança no painel, silêncio não é saúde (ausência de sinal) e comparar com a mesma hora da semana passada. O painel tem 7 métricas (a faixa rola); o custo se chama "Custo de ver o sistema", porque "telemetria" não é ensinada. O SLO do M01 é só reusado. A revisão fica no segundo passo de cada item, depois do problema, como no M03 e na L1 do M04.

Diferenças do doc:

- Caso, ordem dos passos: o primeiro passo é o problema (sistema, pedido do dono e os dois relógios) e o segundo é a revisão, porque exercício não muda o palco. Os passos 1 e 2 do doc viraram um só, e o caso ficou com 16 passos.
- Caso, relógios: a falha começa às 2h00 com a tarefa e acaba às 4h00, então `detectar` parte de 360 min (não 350) e `recuperar` de 120. Os dois contam desde o começo da falha, e os pedidos perdidos saem sempre de minutos de falha × 400 ÷ 120 × 25%: mitigar dá 3 + 9 = 12 min e 10 perdidos (não 15 min e 12), achar o defeito no código dá 90 min e 75, reiniciar as instâncias dá 48 min e 40 + 10 derrubados = 50.
- Caso, custo: preço explícito de ≈R$ 50 por mês a cada GB por dia de log num lugar de busca. Detalhe máximo custa R$ 1.000 (não R$ 2.400); o id do restaurante como rótulo custa ≈R$ 5.900 no total (R$ 15 por mil séries, não R$ 6.000); o pedido real do robô, ≈R$ 4.150 (R$ 650 + R$ 3.500 em taxas e estornos).
- Caso, alerta pelo ritmo de gasto: a regra avisa quando, na última hora, se gastou 2% do orçamento (ritmo ≈13 numa janela de 28 dias, limiar ≈1,34%, não o ritmo 14,4 de uma janela de 30 dias). O limiar é alcançado em ≈3,2 min, mas um pedido só conta como ruim 5 min depois de feito: o aviso chega em ≈8 min (o doc dizia 3,5), e `detectar` vai de 15 para 8, não para 4. No passo 12, às 3h07 só o robô toca; o alerta de ritmo confirma às 3h12.
- Caso, passo do robô: a opção "página inicial" deixa `detectar` em ≈8 min (o alerta pelo ritmo já pega a falha calada desde o passo anterior) e só soma R$ 150; o doc dizia 350.
- Caso, passo da meta: o cupom traz 40% mais pedidos só na madrugada (promoção da meia-noite), de onde saem 140 perdidos por noite e −250% (com 40% a mais no dia todo, o orçamento cresceria junto). "Baixar a meta para 99%" também lança o cupom: 140 perdidos e saldo 1 − 3.920 ÷ 11.200 = 65% (o doc dizia 75% e 100 perdidos); o alerta de ritmo passa a exigir ≈13,4% de falha (≈37 min), então quem avisa volta a ser a regra de 5 min, em ≈15 (o doc dizia que nenhum alerta toca). A recomendada adia o cupom ≈1 semana, até a correção da madrugada estar no ar: a política pausa só o que aumenta a parte que quebra, e o saldo volta aos poucos.
- Caso, fila de avisos: o trabalhador fica preso esperando o banco e a fila para de andar; quando ele tenta, desiste sem registrar. Às 3h, a fila tem ≈150 pedidos parados (47 min × 3,3 por minuto), não 40; a regra "fila com mais de 100" só tocaria depois de ≈30 min parada. A idade da fila chega ao painel pela ligação App → Métricas, sem ligação própria da fila, para não cruzar a ligação App → Logs no desenho.
- Caso, postmortem: a tarefa roda em lotes pequenos de volta às 2h (Ana, dia 10), não às 5h; o trabalhador registra e conta toda desistência (Leo, dia 12).
- Caso, premissas: só as contas, sem a configuração que a decisão escolhe ("pedido de teste", "incidente bem conduzido"). P9 diz que os R$ 400 de hoje pagam disco e cópias dos arquivos nas instâncias.
- Caso, revisão e transferência sem efeito no palco: a revisão do trabalhador não mexe em `perdidos`, e a transferência da farmácia não troca peças no diagrama nem mexe em `detectar`.
- Caso, diagrama em 5 × 3: sem cache nem fotos como peças (ficam no texto), um nó "Robôs" com "3 lugares", restaurante de teste como parte de Restaurantes, Plantão no lugar do Suporte e a tarefa com o rótulo "Tarefa noturna" (ela muda para as 3h no passo 12). O estacionamento entra no resumo. Logs são `armazem` (volume guardado, que o App não consulta), nas lições e no caso; Métricas seguem `banco`, porque o painel as consulta a cada minuto.
- L1: a errada "como hoje" virou "frases como hoje, mas todas num lugar só" (≈25 min), para mudar o painel. A errada do pedido inteiro é "uma linha por requisição, com o pedido inteiro copiado nela" e pesa 0,3 GB por dia. O termo `id-de-requisicao` é "Id de correlação" (forma "id de requisição"), porque o id liga todas as requisições da compra, como no atlas. A linha de exemplo é a do trabalhador (`tarefa=enviar_ingresso`, timeout no servidor de e-mail), porque `/pagar` não espera o e-mail. O evento largo é ensinado depois da decisão, porque a decisão já revela dois conceitos; a opção "uma linha por requisição" não usa o termo.
- L2: preço explícito de R$ 2,50 por mil séries, com mínimo de R$ 50 (72 séries custam o mínimo); o caso usa outro serviço, a R$ 15 por mil. "Nenhum detalhe" dá 3 séries, uma por instância. A rota `/pagar` falha desde 19h30, a mesma hora da L6. A métrica de séries só entra no painel na decisão, depois de a série ser ensinada; o saldo da L4, idem.
- L3: a errada "CPU acima de 70%" virou "CPU acima de 90%, para tocar menos" (em 3 noites o trailer chega a 92%: 3 falsos por semana), porque a regra de 70% é o ponto de partida; o alerta de compras percebe em ≈7 min, e o aviso que sobra por semana se resolve sozinho. Cartão recusado é "pela operadora do cartão", para não confundir com a peça Banco. Chamados é `arquivo` (uma lista), não `nota`.
- L4: o exemplo de ritmo 20 (1 em 10, 1,4 dia) ficou genérico; a estreia, com 450 de 3.000 compras ruins no dia, é ritmo 30. "Baixar a meta para 99%" vem junto de lançar amanhã: saldo 21% (não 46%) e as mesmas ≈12 reclamações por semana de lançar, porque as 210 compras quebram igual. A premissa diz que a estreia foi a única falha da janela.
- L5: a errada "de dentro da hospedagem" mantém os 180 min e muda o diagrama (o robô liga direto no App, sem passar pelo certificado). As premissas não dizem mais "3 lugares, 2 de 3": isso é a resposta da decisão.
- L6: a revisão não diz "incidente" (o termo é da própria lição). "Mitigar" é pausar o envio de e-mails, sem voltar versão (M06). No postmortem, a errada "mais cuidado" muda só o diagrama. As três pessoas do canal são Ana, Beto e Caio, cada uma uma peça `ator` (a multidão `pessoas` é para quatro ou mais).
- Rótulos das opções: a recomendada é a mais curta em 8 das 29 decisões (uma por lição, duas no caso) e nunca a mais longa (conferido de novo depois da revisão).
- Termos que colidiam: "Métricas e SLO" (encurtador) virou "Medições e SLO"; os cinco usos de "alerta" no M02 (lição HTTPS e certificado e o Wi-Fi da área do aluno) viraram "aviso de perigo" e "aviso automático". "Painel", "plantão" e "orçamento" seguem como palavras comuns; `orcamento-de-erro` só tem "orçamento de erro" nas formas, `nivel-do-log` só "nível do log", e `pedido-de-teste-marcado` não tem "pedido de teste" (o M03 usa a expressão).

`modulos.ts` não mudou: nenhum item do M05 tinha `ensina`, e os planejados continuam lá porque o escrito de mesmo id os substitui na trilha (e `verificar_trilha.py` compara os ids do doc com eles).

## Módulo 06 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/06-mudar-sem-derrubar.md`. As sete lições estão em `site/src/cases/licoes-mudar.ts`, com a rede de pet shops Bicho Feliz (30 lojas, agendamento de banho e tosa pelo site) como fio condutor; o caso está em `site/src/cases/noite-da-promocao.ts`. O cabeçalho de `licoes-mudar.ts` guarda os números que as lições repetem (≈6.000 agendamentos por dia, 5 por minuto à tarde, 4 instâncias, deploys às 14h), e as métricas são definidas uma vez (`metricasMudar`), para o mesmo número ter o mesmo nome em todo o módulo; o caso reusa as que mede igual. Cada item abre com o problema e uma revisão e fecha com transferência, e ensina:

- L1 Ambientes iguais: homologação, deriva, paridade, artefato, diferença declarada
- L2 Integração contínua: ramo longo, linha principal, build verde, integração contínua, tempo do build, parar a linha
- L3 Estratégias de deploy: atualização gradual, azul-verde, canário, grupo de controle, raio de impacto, duas versões no ar ao mesmo tempo
- L4 Saúde e desligamento gracioso: verificação de saúde, prontidão, vivacidade, desligamento gracioso, esperar o balanceador saber, drenar
- L5 Liberação gradual: implantar não é liberar, chave de funcionalidade, percentual estável por cliente, chave de desligamento, chave esquecida
- L6 Migração de esquema sem parar: migração de esquema, bloqueio da tabela inteira, expandir/migrar/contrair, fila atrás do bloqueio, preencher em lotes
- L7 Voltar atrás: voltar à versão anterior (rollback), corrigir para frente, do mais rápido ao mais amplo, compatível nos dois sentidos, porta de mão única, reversão automática

O caso **A noite da promoção** (14 passos, ~30 min) ensina janela de mudança, congelar mudanças, o que voltar atrás não desfaz e configuração também é mudança. A loja on-line de utilidades domésticas põe a 2.41 no ar na sexta; a ordem dos passos segue o relógio (quarta na homologação; quinta juntando o ramo, decidindo a coluna e ensaiando a troca de instâncias na homologação; sexta 14h a coluna e o canário, 19h30 o frete, 20h12 a volta, 20h38 a configuração). O canário da tarde não vê o defeito porque o cupom SEXTA20 só vale às 20h: é o que justifica a volta à 2.40 à noite. O painel tem 8 métricas: pedidos com erro ou desconto errado, tempo para voltar ao normal, dado pessoal exposto, tabela travada (prevista), minutos fora do ar, erros por deploy, novidade exposta antes da hora e pedidos apagados ou não feitos (só aparece na opção de restaurar a cópia).

Diferenças do doc:

- Ritmo: os deploys e as mudanças de tabela são à tarde, a 5 agendamentos por minuto e ≈2 requisições por segundo (não os ≈4 por segundo do pico das 18h). Daí: L4 com 20 erros por deploy (0,5 por segundo × 10 s × 4), não 40, e 40 com a verificação só da porta (a instância nova recebe ≈10 s antes de abrir as conexões), não 55; L6 com ≈480 requisições paradas em 4 min, não 1.000; L7 com 1 agendamento perdido por minuto (5 por minuto, 1 em 5 desiste).
- Premissas: só os dados de partida; os resultados de cada opção (tempo travado, tempo de cópia, tempo de volta, preço das peças novas, erros por troca) ficam nas consequências, para as premissas não entregarem a resposta.
- L1, custo: preços explícitos (instância de produção R$ 250, banco R$ 600, R$ 150 do resto; nas consequências, instância menor R$ 100 e banco pequeno R$ 150). Homologação de hoje R$ 400, recomendada R$ 500, "do tamanho da produção com o banco leve" R$ 1.150 (o doc dizia 1.600, que é o preço da produção com o banco de verdade), cópia do banco de produção R$ 1.000. A errada do pacote próprio usa o banco do mesmo tipo e 2 instâncias (dito no rótulo), para isolar o efeito de pacotes diferentes (≈2 defeitos por mês, R$ 500).
- L2: com ≈8 junções por dia (cada pessoa junta 2 a 3 vezes) e os testes só à noite, o build fica ≈15 h quebrado duas vezes por semana: ≈30 h. A situação de partida tem 12 h de expediente com o build quebrado na semana da junção. A métrica se chama "Minutos para conferir cada junção", porque o conceito "Tempo do build" só é ensinado no passo seguinte à decisão. A errada dos testes de tela também zera o build quebrado (≈1 h por semana): o custo dela é a espera. Na transferência, a recomendada é dar dono ao teste instável (consertar hoje ou tirá-lo com prazo), já que ele falha às vezes sem uma mudança culpada.
- L3: com o defeito em todos, 1 agendamento com erro por minuto à tarde e o alarme do total depois de 30 min: troca gradual sem pausa 4 + 30 + 4 = 38 (doc: 96), azul-verde 30 + 1 = 31 (doc: 82), canário ≈3 (o alarme próprio decide aos 30 min, com 3 erros em 15 agendamentos contra quase nenhum em 135). "Do jeito de hoje, à noite" mantém os 30 min fora do ar por mês e mostra o defeito aos clientes da manhã (30 com erro até o alarme, e voltar é parar o site de novo); a disponibilidade em % saiu do painel, porque a mudança de partida já incluía os 30 min. A conta do volume usa a tarde: 10% são 30 agendamentos por hora (≈6 erros), 1% são 3.
- L4, saída: a retirada do balanceador começa com o pedido para desligar e chega ≈10 s depois (atlas, desligamento gracioso); a instância atende normalmente nesse tempo, e a prontidão em "não" não é o que a tira.
- L5: o e-mail de lançamento puxa 1 em 40 clientes na primeira hora, sem e-mail 1 em 100, e o defeito duplica 1 em 5 banhos recorrentes: 4 em dobro nos 5% e 200 com todos e o e-mail (o doc dizia 8 e 800, com taxas diferentes nos dois lados). Sortear a cada pedido também expõe quase todos: ≈25 pedidos por agendamento dão 1 − 0,95²⁵ ≈ 72% dos clientes vendo o botão em alguma tela, ≈58 em dobro na primeira hora, além dos 40 chamados por semana.
- L6: a homologação tem 5 mil agendamentos inventados (depois da L1, não mais 50). "Fechar o site à 1h" vira 40 min por mês fora do ar (2 mudanças de tabela por mês), no mesmo rótulo da L3; o comando único também soma 2 × 4 = 8 min fora do ar por mês. A coluna obrigatória criada de uma vez confere a tabela inteira, linha a linha, sob bloqueio (atlas, banco-de-dados/15), em vez de "reescrever". Na recomendada, a versão nova grava o porte e continua gravando o tamanho até contrair, para a volta à versão anterior funcionar. O porte substitui um campo de texto livre, "tamanho", que a versão no ar lê: o histórico é preenchido a partir dele, e é ele que sai por último (a revisão da L7 pergunta sobre ele).
- L7: a versão ruim é a 4.2 (a volta é à 4.1); ela passou 1 h no canário, das 13h às 14h, sem problema porque a lentidão só aparece com todos os pedidos (uma conexão nova com o serviço de pagamento a cada agendamento). Corrigir para frente leva ≈120 min (≈1 h para achar e testar, mais 1 h de canário): 120 perdidos, não 70. Restaurar a cópia apaga 80 agendamentos (100 tentativas menos 1 em 5 que desistiu), deixa o site 45 min fora, quando ninguém agenda (45 × 5 = 225 perdidos), e ainda exige voltar a versão: 50 min e 230 perdidos. O resumo do item diz "consertar com uma versão nova", porque "corrigir para frente" só é ensinado na decisão.
- Caso: a hora comum é dita (≈200 pedidos por hora em ≈15 h de movimento), ≈7,5% dos pedidos usam cupom (3% ÷ 40%), e a conta do ano passado fecha em ≈157 pedidos (10 do site parado, ≈12 até as 20h, 135 na promoção) e 210 min. O SEXTA20 é um cadastro na tabela de cupons, não código; o defeito é da 2.41, que procura a origem de cada cupom e não a acha no SEXTA20 (metade dá erro, metade passa com desconto em dobro), 1 em 20 pedidos da noite. A volta troca as 6 instâncias uma a uma, 2 min cada, como na L3: termina às 20h24, com 12 × 2,5 = 30 pedidos errados até as 20h12 e ≈15 durante a volta (metade das instâncias em média), ≈45. Corrigir para frente leva ≈100 min (250 errados); restaurar a cópia deixa 2.250 pedidos não feitos e 1.800 apagados, e ainda exige a volta (69 min). A 2.40 aplica o cupom normalmente, e o frete grátis, que é código da 2.41, sai com a volta e fica fora o resto da noite (como no incidente de referência, o produto perde a novidade por algumas horas). A coluna nasce opcional às 14h de sexta, primeiro passo da janela; a decisão é na quinta à tarde. A configuração das 20h38 virou decisão antes do estrago, e o pedido diz por que é exceção à janela (kits com mais de 20 itens, o produto mais vendido, estão sendo recusados; a dona aprova): pelo pipeline, numa instância, 17 pedidos com erro (contra 300 editando direto nas 6). A noite fecha com ≈62 pedidos errados e 24 min no pior incidente.
- Caso, passos: "O ramo da promoção" virou passo de solução (juntar em 3 pedaços na quinta, checkout novo fica para depois), e entrou "O que o canário da tarde não vê" antes do frete. A decisão sobre a troca de instâncias foi para quinta, como ensaio na homologação com 2 instâncias, para não mudar nada no meio da janela de sexta; por isso a 2.41 entra às 14h já sem erro na troca, e a opção das 20h05 diz que troca uma instância por vez. "O que voltar atrás não desfaz" é solução, não decisão. O doc listava o frete antes da coluna; no texto, a coluna vem antes do deploy, na ordem do relógio.
- Rótulos das opções: a recomendada é a mais curta em 6 das 30 decisões (no máximo uma por lição, duas no caso) e nunca a mais longa; as erradas perderam pistas como "sem parar para olhar", "com a loja cheia" e "como em qualquer sistema sério".
- Pendência 1: a varredura não achou termo do M06 em item anterior; nenhuma frase escrita mudou. `reverter-o-deploy` não tem "rollback" nas formas, porque a lição Transação usa `ROLLBACK`; `migracao-de-esquema` tem "migração" e "migrações" (nenhum item anterior as usa); as três chaves da L5 só têm formas de duas ou mais palavras; `ramo-longo` só "ramos longos"; `implantar-e-liberar` não tem "liberar" (o M04 usa a palavra).
- Pendência 2: `integracao-continua` é conceito e lição, como no M05.
- Pendência 8 (aberta, para o autor): `configuracao-como-mudanca` ficou no caso, como no doc.

`modulos.ts` não mudou: nenhum item do M06 tinha `ensina`, e os planejados continuam lá porque o escrito de mesmo id os substitui na trilha.

## Módulo 07 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/07-dinheiro-e-parceiros.md`. As oito lições estão em `site/src/cases/licoes-dinheiro.ts`, com a Cooperativa Raiz (cestas de orgânicos por assinatura e avulsas) como fio condutor; o caso está em `site/src/cases/checkout-de-loja-pequena.ts`. O cabeçalho de `licoes-dinheiro.ts` guarda os números que as lições repetem (≈8.700 cestas por mês, R$ 89,90 = 8.990 centavos, 20% e 80%, 60% cartão e 40% transferência, 3 instâncias), e as métricas são definidas uma vez (`metricasDinheiro`); o caso reusa `cobranca-dupla` e `escondidas`. Cada item abre com o problema e uma revisão e fecha com transferência, e ensina:

- L1 Dinheiro sem arredondar errado: ponto flutuante, centavos inteiros, alocação, valor sempre com a moeda, modo de arredondamento, arredondar uma vez no ponto certo
- L2 Máquina de estados: máquina de estados, transição, campo de estado, tabela de transições, estado final, histórico de estados
- L3 Chamar a API do parceiro: API, provedor de pagamento, ambiente de teste do parceiro, adaptador do parceiro, gravar a intenção antes de chamar, resultado desconhecido
- L4 Chave de idempotência: chave de idempotência, uma chave por tentativa de pagamento, mesma chave mesmo conteúdo, por quanto tempo o parceiro lembra a chave, última defesa no banco
- L5 Webhook recebido: webhook, assinatura do webhook, id do evento, gravar e responder logo, aviso fora de ordem, confirmar no parceiro antes de liberar
- L6 Gravar e avisar sem perder: escrita dupla, caixa de saída, retransmissor, entrega pelo menos uma vez
- L7 Razão de partidas dobradas: razão contábil, partidas dobradas, lançamento contábil, conta do razão, só acrescentar nunca editar, estorno
- L8 Conciliação: repasse, conciliação, em trânsito, divergência, chave de correlação, conta transitória

O caso **Checkout de loja pequena** (16 passos, ~30 min) ensina token do cartão, varredura dos pagamentos parados, pagamento tardio, reembolso e pagamento em duas etapas. A loja de cerâmica (≈30 pedidos por dia, ≈900 por mês, pedido médio de R$ 180) tinha 12 cobranças em dobro no mês: o passo da demora as leva a ≈4 e o da chave, a zero. O painel tem 8 métricas: cobranças em dobro, parcelas que somam o total, número do cartão na loja, pedidos parados, pagamentos sem destino, taxa paga em vendas desfeitas, etiquetas ou e-mails esquecidos ou fantasmas e diferenças escondidas.

Diferenças do doc:

- L1: o cupom de 15% sai da parte da cooperativa (P3), para a parte dos produtores ser 7.192 em toda cesta e os R$ 87 fecharem (8.700 × 1 centavo). Guardar 89.9 é a situação de partida, então a errada do número quebrado virou "o número de hoje, arredondado para 2 casas depois de cada conta" (≈5 pedidos que não batem, R$ 87 continuam). A métrica do relatório é "O relatório de vendas bate com o banco?", a mesma na L2. Exemplo de arredondar uma vez: duas cestas de assinante dão 15.283 centavos, e arredondar cada uma dá 15.284.
- L2: máquina de estados e transição são ensinadas no problema; a decisão revela campo de estado e tabela de transições, e a explicação não diz "transição" antes da hora. O pedido expira depois de 24 h sem pagamento. Histórico: ≈290 × 5 × 30 ≈ 43.500 linhas por mês.
- L3: só o cartão é cobrado na hora pela API (60%, ≈5.200 cobranças): 52 sem resposta em 3 s e ≈17 aprovadas do outro lado (o doc dizia 87 e 29, sobre as 8.700). A partida é o "tente de novo" de hoje: ≈15 em dobro e 20 chamados por semana. Repetir (até 3 vezes) dá ≈17 e 12 s de espera; o doc dava ≈40 para "pedir para pagar de novo", mais que o máximo possível. No lugar do p99 da compra, a métrica é a espera máxima na tela de pagamento (com 1 em 100 passando de 3 s, o p99 já seria 3 s): esperar sem limite dá 0 em dobro, mas 2.400 s na queda de 40 min do sábado e ≈30 chamados. A recomendada deixa ≈6 em dobro (a consulta chega antes de o provedor terminar), que a L4 fecha. Recusado não é desconhecido ficou num passo próprio: recusa por saldo é resposta conhecida (repetir na hora, com o mesmo cartão, só gera outra recusa), e na queda a tela avisa "pagamento indisponível" e o App para de chamar o provedor por um tempo, sem o termo disjuntor; a transferência não é saída, porque passa pelo mesmo provedor. A errada "repetir" não diz "como em qualquer timeout", que contradizia o M04.
- L4: o problema são os ≈6 da L3; o segundo toque já é barrado pela escrita condicional da L2. Vendas perdidas: ≈20 de ≈210 recusas por mês tentam outro cartão, número dito só na consequência, para as premissas não apontarem as erradas. Chave só na memória: ≈1 por mês (o doc dizia 3), quando a instância que chamou cai e a repetição passa ao trabalhador. A errada "valor novo a cada envio" mantém ≈6 e muda o diagrama. Com a chave, a Raiz repete a mesma cobrança com a mesma chave em vez de devolver o pedido a "aguardando"; se a primeira ainda está em andamento, o provedor responde "ainda processando". Com o número do pedido como chave, o cartão novo recebe erro (mesma chave com outro conteúdo), não a recusa antiga; a explicação diz por que, na lição Idempotência do M04, o número do pedido bastava (um motoboy por pedido) e aqui não (várias tentativas por pedido).
- L5: o aviso faz o trabalho antes de responder porque o código é de antes da fila de tarefas (P3), para não contradizer o M04; o trabalho lento é montar a lista de separação com o estoque, não o e-mail. O mesmo código é de antes da tabela de transições e marca "pago" direto no banco, por isso o aviso repetido separa a cesta de novo (desde a L2, a escrita condicional barraria). `dobro` é ilustrativo, porque 25 e 5 são estimativas. Hoje o App não confere quem mandou: "cesta liberada sem pagamento" parte de em risco (1). A errada "aceitar qualquer aviso" também responde em menos de 1 s (≈5 em dobro, de quedas de rede), vai a violado (2) e põe um golpista no diagrama.
- L6: gravar e chamar em seguida é a partida (≈9), então não é opção; entrou a errada "toda noite, procurar pagos sem coleta" (atraso de 24 h). Chamar primeiro mantém ≈9, agora fantasmas, e muda o diagrama. A métrica de tempo é "Tempo da transação do pagamento aberta (p99)": 400 ms na partida e em "chamar primeiro", 6.000 ms dentro da transação; a recomendada custa uma linha a mais (420 ms) e até 1 min de atraso até a coleta, contra 0 da chamada direta de hoje. O alerta da idade da fila (15 min) fica no texto; a métrica é o atraso máximo até pedir a coleta.
- L7: a diferença de fevereiro compara a conta com a soma dos saldos dos produtores mais a parte da cooperativa. A partida tem ≈2 h de conferência por mês, e a recomendada leva a ≈1 h. A recomendada e "editar a linha errada" empatam na diferença e se separam no histórico (0 e 2); a tabela de movimentos de um lado só fica em ≈R$ 90 e 4 h. O razão começa em março: ele não explica os R$ 312 de fevereiro. O lançamento da venda tem cinco linhas, uma por produtor (+8.990; −2.398, −2.397 e −2.397; −1.798); na cesta de assinante, +7.642 e receita −450.
- L8: a partida é ≈10 diferenças escondidas por mês, sem nenhuma cobrança em dobro (já zeradas na L4). A revisão usa R$ 50.059,80, dois dias de repasse (o doc dizia R$ 25.000). Nas lições, "reembolso" virou "devolução", porque reembolso é conceito do caso. A métrica é "Diferenças escondidas", sem "divergência" antes da hora; casar por valor e data também esconde ≈3 (as cestas de R$ 89,90 e de R$ 76,42 casam entre si ao acaso, ≈30% com o pedido errado). A conferência entra no texto como "em cada lançamento, ao lado da chave do pagamento", e Divergências é uma peça `fila`.
- Caso, ordem e contas: problema, revisão (Liberação gradual, M06), parcelas, estados, cartão, demora, toques, parados, aviso, tardio, peça única, etiqueta, razão, arquivo, transferência e resumo. O pedido tem 9 estados (com cobrança enviada e pagamento em verificação). Carrinho: duas peças de R$ 90 (18.000), cupom de 1.800, frete de 1.790: 17.990 = 5.997 + 5.997 + 5.996. O App espera 5 s; o provedor leva até 15 s. ≈20 pedidos parados no Dia das Mães; expirar todos deixa ≈7 pagamentos sem pedido por mês. Pagamento tardio ignorado: ≈3 por mês. Peça trincada: ≈1 em 50 dos ≈540 pedidos de cartão, ≈11 por mês × R$ 7,18 (3,99% de 18.000 = 718,2) ≈ R$ 79; a conta e a métrica ("Taxa paga em vendas de cartão desfeitas") aparecem no passo das duas etapas, que a leva a zero, e não no do pagamento tardio. Com o valor segurado, o pedido fica pago, mas a venda só entra no razão quando a cobrança sai. Esperar 60 s: as clientes fecham a página depois de 10 s (o provedor leva até 15 s). Os ≈4 que sobram depois da demora são só a consulta que chega antes de o provedor terminar; quem repete a cobrança é o App ou o trabalhador, não o celular. Com mais de 24 h sem resposta, o pedido vai para a dona. O Trabalhador mantém o nome no diagrama ("retransmite, varre"). Razão da venda em 4 linhas: +17.990, −12.600 (70% de 18.000, para a artesã), −1.790 (frete), −3.600 (loja); taxa pelo arquivo, 718. O mês passado conferido mostra os 12 em dobro e um reembolso que nunca saiu (somar o mês e comparar com o extrato esconde os 13; casar por valor e dia esconde ≈5). A transferência é a mensalidade de uma escola de música.
- Caso, conceito a mais: `pagamento-em-duas-etapas` (ver Decisões pendentes). O doc não o tinha; o caso ficou com 5 conceitos.
- Termos que colidiam: "estorno" (M02, "caixa sem estorno"; M05, "pediu estorno" e "estornos") foi reescrito, assim como "estornando" no M03 ("devolvendo o dinheiro"); o termo de `razao-contabil` é "Razão contábil" (o álbum diz "a razão de existir"); o de `pelo-menos-uma-vez` é "Entrega pelo menos uma vez" (o M06 diz "pelo menos uma vez por dia").
- Rótulos das opções: a recomendada é a mais curta em 6 das 34 decisões (no máximo uma por lição, duas no caso) e nunca a mais longa.

`modulos.ts` não mudou: nenhum item do M07 tinha `ensina`, e os planejados continuam lá porque o escrito de mesmo id os substitui na trilha.

## Módulo 08 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/08-abrir-a-api-para-outros.md`. As nove lições estão em `site/src/cases/licoes-api.ts`, com a Quadra Livre (reserva de quadras em 120 clubes, 600 quadras, 5.400 reservas por dia, 30 apps parceiros) como fio condutor; o caso está em `site/src/cases/api-de-fretes-para-lojas-parceiras.ts`. O cabeçalho de `licoes-api.ts` guarda os números que as lições repetem (5.400 reservas por dia, o maior clube com 20 quadras e 131.400 reservas em 2 anos, 300 pedidos por segundo do app de torneios contra 30 dos outros 29, 3 instâncias), e as métricas são definidas uma vez (`metricasApi`); o caso reusa `quebradas` e `conta-alheia`. Cada item abre com o problema e uma revisão e fecha com transferência, e ensina:

- L1 Desenho de API: contrato da API, recurso da API, identificador opaco, código de erro para máquinas, formato único de erro (5 conceitos)
- L2 Paginação por cursor: paginação, cursor da lista, ordem com desempate, paginação por deslocamento, tamanho máximo da página, fim da lista é a falta do cursor
- L3 Chave de API: chave de API, guardar só o resumo da chave, prefixo da chave, chave de teste separada da de produção, escopo de acesso, troca com duas chaves ativas
- L4 Acesso delegado: acesso delegado, tela de consentimento, código de autorização, endereço de volta registrado, token de acesso, token de renovação
- L5 Limite de uso e cotas: limite por cliente, rajada permitida, limite por origem (trazido do crescimento do encurtador), cota de uso, aviso de quando tentar de novo, modo observação
- L6 Versionar sem quebrar: mudança compatível, prazo de desativação, mudança que quebra, leitor tolerante, versão da API, uso medido por versão
- L7 Webhook enviado: cronograma de reenvio, fila por destino, desativar destino que só falha, histórico de entregas, aviso enxuto, endereço que aponta para dentro
- L8 Porta de entrada: porta de entrada (gateway de API), serviços só alcançáveis pela porta, função transversal, roteamento por caminho, escopo na porta e dono no serviço, ponto único de falha
- L9 Pensar como atacante: modelagem de ameaças, caso de abuso, seis categorias de ameaça, eliminar/reduzir/transferir/aceitar, risco aceito com dono e data (5 conceitos)

O caso **API de fretes para lojas parceiras** (15 passos, 10 decisões, ~30 min) ensina tempo até a primeira chamada, operação demorada, limite em dois níveis e custo por operação no limite. A Rota Sul (5 transportadoras, 400 lojas diretas e 2.000 lojistas em 3 plataformas, 24.000 fretes e 360.000 cotações por dia) abre a cotação e a contratação; a ordem é pedido, revisão (Chave de idempotência, M07), contrato, primeira loja, lojistas das plataformas, contratar, rastreio, madrugada, peso no limite, conciliação do mês, seguro, porta, ameaças, transferência e resumo. O painel tem 9 métricas: chamados de lojas por semana (≈30 → ≈3), horas até a primeira cotação (≈4), conta alheia, espera para contratar (0,2 s), fretes em dobro (0), chamadas de rastreamento por segundo (240 evitadas → 1,4), carga da cotação na madrugada (26%), integrações quebradas (0) e tabela de preços copiável (ok).

Diferenças do doc:

- L1: a revisão usa a cena real de Erros que ajudam (4 sacolas com 2 no estoque e um CEP que não existe), não "quantidade 12 e CEP com 7 dígitos". O passo de convenções fala só do instante em UTC: o dinheiro em centavos fica para a L6, onde o `preco` nasceu como texto, para as duas lições não se contradizerem. As três métricas começam em "?", porque a API ainda não existe.
- L2: o app de torneios baixa o histórico toda semana, no sábado à tarde, e desiste em 30 s. Página por número: a lista vem da mais nova para a mais antiga, e as ≈20 reservas por hora do sábado à tarde empurram ou puxam a lista: ≈7 por sincronização. As 400 reservas no mesmo segundo são uma importação só, feita quando o clube entrou (o doc dizia "mensais", o que daria ≈24 cortes em 2 anos e não ≈300): ≈300 puladas por sincronização. A página com 37 itens é de um pedido filtrado (só confirmadas), para o "não acabou" ter causa. Reserva cancelada continua na lista, com o estado "cancelada" (é ela que o aviso da L7 manda buscar); o que puxa a lista na página por número é a reserva apagada por engano de cadastro, e a revisão pede um número que não existe (o app trocou um dígito), não uma reserva cancelada. A recomendada diz a ordem ("por criação e número"), que a decisão revela.
- L3: a métrica "chaves expostas" virou "Credenciais que um vazamento do banco entrega". O login da Joana leva ≈1 dia (1.440 min) para cortar; o nome num campo não tem o que cortar ("?") e põe um impostor no diagrama. O passo do prefixo diz que a chave achada num repositório é revogada e trocada, que é o que a revisão da L4 pergunta.
- L4: o Racha ainda não pede as senhas; é a proposta dele, por isso as métricas partem de "?". A opção da permissão eterna diz "na barra de endereço", sem "endereço de volta", que só é ensinado no passo seguinte. O código vale 60 s; a prova extra aparece em palavras, e PKCE só na "Na prática". O consentimento pede "reservar, cancelar e pagar com o cartão guardado", e a explicação diz por que ver os cartões fica de fora (é a revisão da L5).
- L5: os outros 29 parceiros somam 30 pedidos por segundo (o doc dizia 40), para a L7 fechar com 30 parceiros ≈ 40 por segundo depois do teto (10 + 30). Carga 330 ÷ 250 = 132% → (10 + 30) ÷ 250 = 16% (doc: 136% → 20%). Teto por IP: 40 por segundo por IP, o app de torneios espalha por 5 IPs, (200 + 30) ÷ 250 = 92% (doc: "segue 100%"). Contar em cada instância: para o teto somar 10, cada uma das 3 deixa passar 10 ÷ 3 ≈ 3 por segundo, a carga fica em 16% e o custo são ≈300 recusas legítimas por dia, quando o balanceador manda vários pedidos seguidos à mesma instância (doc: ≈60%, que a conta não dá). A explicação diz que recusar custa uma consulta ao contador, e por isso a carga conta só o que passa. A cota de uso é do parceiro, somando as chaves dele (a revisão da L6 depende disso). As academias da semana de observação pedem 30 horários de uma vez, dentro da rajada de 50. Responder 503: a carga fica em 16%, porque o teto segura; o custo é a biblioteca do parceiro repetir cada recusa 3 vezes, 290 × 3 × 86.400 ≈ 75 milhões de chamadas por dia que não têm como dar certo (a métrica `repetidas` da L1), e o alarme dos parceiros (doc: carga 160%, sem regra de repetição que a explicasse). A busca pública sem chave tem 5 pedidos por segundo por IP. A cota: 10 por segundo o dia todo dá 864.000 por dia e passa dos 5 milhões do plano profissional em 6 dias.
- L6: partida com 1 versão e ≈2 h de manutenção por semana; a cópia da API leva a 9 h. O campo novo é `preco_em_centavos`, com `{"centavos": 12000, "moeda": "BRL"}`. Prazo de desativação de 6 meses. O servidor não vê que campo o parceiro lê, então o uso medido por versão depende de um sinal: quem migrou chama com `?sem_preco=1`, e a métrica por chave mostra quem ainda não manda o sinal (2 parceiros no mês 5); a transferência mede "quem migrou" do mesmo jeito. O rótulo da métrica é "Versões no ar ao mesmo tempo", sem "versão da API" antes da hora.
- L7: o termo de `reenvio-com-espera` virou **Cronograma de reenvio**. "Pausa crescente" é como o M04 e o M07 dizem a espera entre retentativas, e "espera crescente" já aparece no M02 (login); o conceito novo é só o que a L7 acrescenta: o prazo de dias, a variação aleatória e o 410 que manda parar. Cronograma: 1 min, 5 min, 30 min, 2 h e depois a cada 12 h até 3 dias; o dono recebe e-mail no 2º dia e o destino é desativado ao fim dos 3 dias (a revisão da L8 usa 4 dias). A pausa curta de quem falha seguido aparece em palavras, sem disjuntor. O texto não diz "consulta periódica" (M16): os parceiros "perguntam a cada 30 s". Cada clube é acompanhado por ≈10 parceiros (30 × 40 ÷ 120), então as ≈600 mudanças por dia viram ≈6.000 avisos (o doc dizia 600). O aviso enxuto leva `"revisao"` (quantas vezes a reserva já mudou), não `"versao"`, para não confundir com versão da API.
- L8: a rota esquecida é `/pagamentos/devolucoes`, não "estornos" (estorno é o lançamento contábil do M07). Os ≈5 ms a mais vêm de a porta guardar na memória os resumos das chaves ativas, relidos a cada 30 s (revogar continua levando menos de 1 min, como na L3), conferir o token pela assinatura e consultar o contador compartilhado. Métrica nova `entregas` (mudanças no ar por semana, 6 → 2 com preço na porta); a outra métrica nova é `acrescimo` ("Tempo a mais em cada pedido"), no lugar do p99. A porta é peça `balanceador` (a porta de entrada da galeria), na L8, na L9 e no caso. A opção da biblioteca comum mantém o acesso indevido violado, porque a rota esquecida continua aberta; a resposta à 51ª reserva futura é 409.
- L9: a lista dos dez riscos da web dá decisão a 10 ameaças e deixa o abuso aberto; a reunião dá 80 itens sem dono (abuso "em risco"). O risco aceito do exemplo é um parceiro deduzir, pelo horário das reservas, que clubes vendem mais, com dono (gerente de parcerias) e revisão em seis meses. O abuso dos sábados vira regra de negócio: cancelamento grátis até 48 h antes e no máximo 50 reservas futuras por parceiro. O teste de invasão leva a ≈30 dias de correção, negociando com cada parceiro já integrado. No diagrama, Reservas também liga ao banco, para o "dono: ok" sair de quem confere.
- Caso, contas: madrugada com ≈1 cotação por segundo das lojas (o doc não dizia); dobrar as instâncias dá (417 + 1) ÷ 400 ≈ 105% e 2.085 chamadas por segundo às transportadoras; teto da plataforma 50 por segundo e de cada lojista 5, com rajada de 20: (50 + 1) ÷ 200 ≈ 26%, recálculo de 2 para ≈17 min. Peso: cotar 5, contratar 5, ler 1; teto de 250 pontos por segundo. Rastreio: 72.000 × 288 ≈ 20,7 milhões por dia (≈240 por segundo) contra 120.000 avisos (≈1,4 por segundo); com teto de uma consulta a cada 30 min por frete, 40 por segundo; aviso sem reenvio faz as lojas voltarem a consultar a cada 20 min, 60 + 1,4 ≈ 61,4. Conciliação: ≈670 × 300 ≈ 200.000 fretes, 2.000 páginas. Contratar sem chave de idempotência gera fretes em dobro em todas as opções sem chave: esperar 20 s dá ≈45 por mês (a rede da loja cai no meio da espera), responder "contratado" na hora ≈30, e o enunciado não fala da repetição, para não entregar a resposta. Seguro avisado por e-mail: dois terços das ≈120 lojas afetadas mudam a tempo, ≈40 quebram. A opção sem folga erra por um lojista em promoção com 12 carrinhos no mesmo segundo (o pedido de cotação devolve todas as opções de uma vez). O 422 é explicado no passo do contrato.
- Caso, desenho: o preço já nasce em centavos com a moeda no passo do contrato (é a regra da L1 e do M07), então o seguro entra como `seguro` e `total` ao lado de `preco`, e a opção errada que quebra é mudar o significado de `preco` (o doc dizia "o preço passa a ter valor e moeda", que repetiria a L6). No passo da porta, o App vira a porta (peça `balanceador`). Os três serviços aparecem numa peça só, "Serviços", com as partes cotação, contratação e rastreamento, para o diagrama caber na grade sem ligações cruzadas. A transferência é a emissão de alvará por API (operação demorada com aviso).
- Rótulos das opções: a recomendada é a mais curta em 2 das 37 decisões (uma na L7, uma no caso) e nunca a mais longa nem empatada com ela.
- Pendência 1 (feito): `api`, `webhook`, `assinatura-do-webhook`, `id-do-evento`, `aviso-fora-de-ordem`, `pelo-menos-uma-vez`, `caixa-de-saida`, `chave-de-idempotencia`, `centavos-inteiros`, `valor-com-moeda` e `ambiente-de-teste-do-parceiro` são só reusados; Desenho de API ficou com 5 conceitos.
- Pendência 3 (feito): `token-de-renovacao` é da L4, com o token de acesso.
- Pendência 4 (feito): `limite-por-origem` saiu de `encurtador-crescimento.ts` (o 429 e o teto por IP ficaram em palavras na explicação, e "limites por origem" no passo de escalar virou "a contagem do limite de cada IP"); o `ensina` saiu do `modulos.ts`, e a linha saiu da tabela "Conceitos já ensinados que uma lição vai aprofundar".
- Pendência 5 (feito): formas só de expressão completa: "contratos da API", "recursos da API", "código de erro", "cursor" e "cursores" (nenhum item anterior usa), "paginar", "chaves de API", "escopos de acesso", "tokens de acesso", "tokens de renovação", "cotas de uso", "rajada", "versões da API", "porta de entrada" e "gateway de API", "pontos únicos de falha"; "Roteamento por caminho" e "Troca com duas chaves ativas" sem formas ("sobreposição" é conceito do M04).
- Sobreposição `custo-por-operacao` (decidido): conceito próprio do caso, sem `aprofunda`. É o peso de cada chamada no limite, não o custo em dinheiro de Custo de um pedido (M15), que já tem 6 conceitos; as formas não colidem. O doc do M15 foi atualizado.

`modulos.ts` mudou só no `ensina` de Limite de uso e cotas, que saiu; os planejados continuam lá porque o escrito de mesmo id os substitui na trilha.

## Módulo 16 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/16-tempo-real.md`, antes de M06 a M15 (escritos em paralelo por outra sessão): conceitos desses módulos aparecem como palavras comuns, explicados em meia frase, sem `Conceito`. As seis lições estão em `site/src/cases/licoes-tempo-real.ts`, com a Escuta (terapia por mensagens) como fio condutor; o caso está em `site/src/cases/chat-em-grupo.ts`. Cada lição tem revisão e transferência, e ensina:

- L1 Conexão persistente: consulta periódica, consulta longa, fluxo do servidor, conexão persistente, batimento, servidor de conexões
- L2 Presença: presença on-line, presença com prazo, tolerância antes de marcar fora, visto por último, evento efêmero, presença só para quem está olhando
- L3 Ordem na conversa: chegada fora de ordem, número de sequência, sequenciador da conversa, lacuna na sequência, reordenar no aparelho
- L4 Reconectar e recuperar: última sequência recebida, retomar pela sequência, janela de retomada, recarregar fora da janela, fim da retomada, saída planejada
- L5 Funcionar sem rede: fila de envio no aparelho, estado do envio, conversas guardadas no aparelho, banco do aparelho, o servidor confere na chegada, apagar ao sair da conta
- L6 Criptografia ponta a ponta: criptografia ponta a ponta, par de chaves, uma chave por aparelho, conferir a chave do outro, chaves que se renovam, metadados visíveis

O caso **Chat em grupo** (16 passos, ~30 min) ensina caixa de entrada por aparelho, onde cada aparelho está conectado, recibo de entrega e de leitura e grupo grande vira canal. Revisado por um subagente Opus; as correções entraram antes do PR.

Diferenças do doc:
- L1: o custo soma as instâncias que gravam mensagens; recomendada e consulta longa empatam em R$ 1.800, e a consulta longa perde em pedidos (2.800 × 670 por segundo) e em espera (0,4 × 0,1 s). Os 670 batimentos contam como pedidos e sinais.
- L2: a bolinha fica acesa porque o servidor de conexões travou e reiniciou (o "fora" nunca é gravado; a limpeza passa a cada 2 h), não por falta de batimento. Validade de 75 s (dois batimentos e uma folga), não 60 s.
- L3: o problema é um relógio de servidor que escorregou 3 s. Um mecanismo só: contador na linha da conversa, na mesma transação, com escrita condicional. A opção do ID que segue o tempo virou "pelo ID do banco, que cresce", porque o M13 ainda não existia.
- L4: a última sequência é "até onde não falta nenhuma"; a opção "reconectar na hora" virou "reabrir a conversa inteira"; a saída planejada abre a conexão nova antes de largar a antiga.
- L5: 43.500 tentativas e 4.350 perdidas por noite (o doc arredondava para 43.000 e 4.300).
- L6: 46 leitores = 6 do banco (que também alcançam as cópias) + 40 do suporte. O par fixo só combina chaves temporárias; conferir a chave de novo a cada aparelho novo.
- Termos encurtados ou trocados para caber no texto e não colidir: "Chegada fora de ordem", "Chaves que se renovam", "Conferir a chave do outro" (o M08 fala de "conferir a chave" de API).
- Caso: 25 mil conexões por servidor (700.000 ÷ 28); mensagens internas 2.800 × 28 ≈ 78.000/s; a métrica de custo é só o de segurar perguntas e conexões; comunidades de 5.000 são o próximo passo do produto e ficam fora da cifra ponta a ponta.
- Pendente para o M17: se "relógio(s)" virar forma de Relógios que discordam, a L3 diz "relógio" antes; usar só a expressão completa como forma.

## Módulo 17 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/17-editar-junto.md`, antes de M06 a M15 (escritos em paralelo por outra sessão): conceitos desses módulos aparecem como palavras comuns, sem `Conceito`. As seis lições estão em `site/src/cases/licoes-editar-junto.ts`, com o Caderno (app de receitas da rede Panela de Barro: 15 cozinhas, 60 tablets) como fio condutor; o caso está em `site/src/cases/editor-colaborativo.ts`. Cada lição tem revisão e transferência, e ensina:

- L1 Relógios que discordam: relógio de parede, deriva do relógio, relógio de autoridade, sincronizar o relógio pela rede, relógio que salta, relógio monotônico
- L2 Relógio lógico: aconteceu antes, contador lógico, desempate pelo número do aparelho, edições concorrentes, vetor de versões, contexto da edição
- L3 Conflito de edição: juntar campo a campo, versões irmãs, a pessoa escolhe lado a lado, regra por tipo de campo, remoção que deixa marca (lápide), mesma resposta em todo aparelho
- L4 Mesclar sozinho: tipo que se junta sozinho, conjunto em que adicionar vence, juntar em qualquer ordem, contador que se junta, convergir não é acertar, poda das marcas
- L5 Transformar operações: operação de texto, transformar a edição do outro, revisão do documento, uma edição em voo por vez, empate de posição, texto com identidade por letra
- L6 Primeiro no aparelho: o dado mora no aparelho, servidor que só sincroniza, servidor que decide, confirmado e provisório, reaplicar as pendentes (5 conceitos)

O caso **Editor de documentos colaborativo** (id `editor-de-documentos-colaborativo`, 15 passos, ~30 min) ensina um só processo decide cada documento, foto do documento mais as edições seguintes, restaurar como edição nova e desfazer só o que eu fiz. Revisado por um subagente Opus e pela checagem de sobreposição; as correções entraram antes do PR.

Diferenças do doc:
- Fio condutor: pimenta no lugar do sal ("Sal" é conceito do M02). Revisão da L1 sobre a Edição concorrente do M03 (versão do registro, escrita condicional), não sobre o M13, ainda não escrito.
- Contas: L1 com 42 perdidas (12 da hora errada + 30 receitas mudadas por duas cozinhas). Disputas com uma definição só no módulo: 45 (L1) → 30 (L2) → 10 → 8 → 7 (L3) → 4 (L4) → 2 (L6).
- L2: parte do estado da L1. Das 15 disputas falsas por semana, em ≈8 a correção sobe antes do erro e em ≈4 o valor errado volta. O contador põe o histórico em ordem (8 → 0); o vetor separa as disputas falsas (45 → 30). O contador fica com o maior que recebe e soma 1 a cada edição própria.
- L3: "última" do título = contador maior, com desempate pelo aparelho. A chef da receita fala com o servidor, não com o banco.
- L4: o problema são as 3 disputas de lista por semana; a opção "vale a lista inteira" perde ≈4 itens, a "somar as listas" devolve ≈2 retirados. "Adicionar vence" vale para a readição feita ao mesmo tempo, sem ver a remoção; num prato para alérgico, o item volta com aviso à chef. Poda com prazo de 30 dias.
- L5: a reunião virou novidade "desde este mês".
- L6: problema refeito (o doc dizia que o Caderno só edita com o servidor, o que contradiz L2 a L4): pedido ao fornecedor em dobro, estoque como dois contadores que se juntam (entrou menos o que cada tablet tirou), e a proposta "só com internet" já em teste (≈40 anotações no papel, arco 40 → 0). Sem o conceito "fora além da janela": o tablet de 3 meses recarrega como no M16 (`recarregar-fora-da-janela`, em palavras). Uma frase cada sobre permissão revogada sem internet e cifra ponta a ponta com o servidor só sincronizando.
- Termos encurtados: "Sincronizar o relógio pela rede" (sem NTP, que fica no "Na prática"), "Juntar em qualquer ordem". Formas tiradas por colisão: "foto do documento" e "lado a lado" (texto do M04), "dono do documento", "sincronizar o relógio", "relógio(s)" solto.
- Métricas novas além das do doc: `hora-historico`, `chamados`, `escolhas`, `trechos`, `espera`, `textos`; no caso, `somem`, `textos`, `espera`, `trafego`, `gravado`, `abrir`, `historico`, `offline`.
- Caso: Relógios que discordam e Relógio lógico viram uma decisão (notebook adiantado); Conflito de edição e Mesclar sozinho, outra (campos; reações como conjunto em que adicionar vence, número = tamanho). O dono é achado por "um cálculo sobre o id do documento", sem citar o hash consistente do M13; a opção "qualquer servidor ajusta" admite a escrita condicional e perde pela espera das recusas (≈8 s). Gravar o texto inteiro a cada edição dá ≈26 TB por dia, 500 vezes o registro. Acima de 24 h ou 5.000 revisões, o notebook recebe cópia nova.
- Resumo planejado da L6 no `modulos.ts`: "Quando o dado pode morar no aparelho e o servidor só sincroniza".

## Módulo 18 escrito

Escrito em 2026-12-09, a partir de `docs/planejamento/modulos/18-mapas-e-localizacao.md`, antes de M07 a M15 (escritos em paralelo por outra sessão): banco chave-valor, hash consistente (M13), reserva com prazo (M11) e dado anterior marcado com a hora (M09) aparecem como palavras comuns, explicados em meia frase, sem `Conceito`. As sete lições estão em `site/src/cases/licoes-mapas.ts`, com a Vai de Patinete (40.000 patinetes sem estação em 10 cidades) como fio condutor (pico de ≈3.000 em viagem, 2,4 vezes a média do dia, e não os 12.000 do doc original, que davam 40% das viagens do dia numa hora); o caso está em `site/src/cases/entregador-mais-perto.ts`. As métricas das lições têm uma definição só (`metricasMapas`). Cada lição tem revisão e transferência, e ensina:

- L1 Coordenadas e distância: latitude e longitude, ordem dos eixos, grau não é metro, distância na esfera, raio de exatidão
- L2 O que está perto: célula do mapa, código da célula, a célula e as vizinhas, filtrar e refinar, tamanho da célula pelo raio, raio que cresce até achar
- L3 Índice espacial: coluna de tipo geográfico, índice espacial, retângulo envolvente, consulta "dentro da distância", densidade desigual, começar pelo banco que já existe
- L4 Posição ao vivo: envio que acompanha o movimento, posição atual separada do histórico, posição atrasada não muda a atual, sem sinal não é parado (4 conceitos)
- L5 Cerca geográfica: cerca geográfica, consulta pontual de área, estado por patinete e cerca, histerese, tempo mínimo dentro, cercas indexadas por célula
- L6 Rota e tempo de chegada: grafo de ruas, rota pelas ruas, linha reta só para pré-filtrar, velocidade por hora do dia, tempo de chegada estimado, prometer com folga
- L7 Privacidade da localização: início e fim revelam casa e trabalho, trajeto identifica a pessoa, precisão pelo propósito, esconder início e fim, mapa só com contagem mínima, precisão por papel

O caso **Entregador mais perto** (15 passos, ~30 min) ensina geocodificação, matriz de tempos, chegada recalculada no caminho e posição falsificada. O painel tem 8 métricas; a revisão (conexão persistente, M16) é o segundo passo, depois do pedido.

Diferenças do doc:

- `validade-da-posicao` não virou conceito (decisão do autor): a posição com prazo é a presença com prazo do M16, dita em palavras. A L4 fica com 4 conceitos.
- L1: o problema é o par trocado (300 patinetes de São Paulo no Atlântico Sul), com a métrica "Posição trocada ou vazia aceita" (estado) que o passo da ordem dos eixos zera; o contrato também recusa ponto fora das 10 cidades, porque a faixa de ±90 não pega o par trocado. A caixa de 0,0036 grau aparece só como opção errada (15% fora, 6% escondidos), e o painel parte de "?" nessas duas.
- L2: a revisão não cita cidade ("depende da latitude" vale sempre: 334 m no equador, 306 m em São Paulo, 289 m em Porto Alegre). A opção "só a célula do cliente" mede a distância, para isolar o efeito da borda (≈10%: o mais perto fica em média a ≈29 m); a recomendada fica em 0,26 núcleo. O raio que cresce mostra 400 m: 1, 800 m: 4, 1,6 km: 16.
- L3: o problema diz por que a busca saiu da memória do App (cada posição e cada aluguel chegavam a uma só das 4 instâncias, e as outras só os viam na recarga de 1 min) e foi para o banco. O índice composto lê ≈2.500 entradas do índice por busca (a média pesa o centro). Custos explícitos: R$ 2.400 hoje, R$ 4.200 com o banco maior, R$ 3.400 com o sistema especializado.
- L4: o banco relacional vai de 85% a 15%, não a 25%: a busca sai dele (a L3 terminava em 20% com a busca dentro). O pico é de ≈660 posições por segundo (3.000 ÷ 5 + 37.000 ÷ 600). O aluguel é decidido no banco, com escrita condicional, e a memória só mostra; se reiniciar, se recarrega do histórico. A explicação diz o que mudou desde a L3 (3,5 mudanças por segundo → 660). A opção "continuar atualizando a linha" virou "atualizar a linha só a cada 30 s" (a original repetia o estado do problema). A ordem das posições virou uma segunda decisão: contador do rastreador (que sobrevive a reinício e ordena também o histórico; o prazo conta pela hora do servidor, o relógio de autoridade do M17) × hora do rastreador (o de reposição com relógio 5 min atrasado congela, 0,5%) × descartar atrasos acima de 30 s (0,3% e trechos faltando no histórico), com a métrica "Viagens com o patinete no lugar errado do mapa" (2% → 0). Casar o caminho com as ruas e a conexão persistente para quem acompanha ficam citados em uma frase.
- L5: o piloto já limita "sempre que dentro", então essa opção saiu da decisão (o problema mostra 4.800 trocas e 120 reclamações). "Aumentar as áreas em 30 m" virou "só mudar depois de 3 posições seguidas do mesmo lado" (≈1.500 trocas, 15 s de atraso), para a decisão não ser fácil. A histerese é "limite diferente para entrar e para sair", com o estado anterior valendo entre as duas linhas. A recomendada leva o tempo de patinete rápido no parque de 1% a 2% (os ≈12 s de atraso). Métrica nova de testes de área por segundo: ≈1,3 milhão → ≈1.300. Editar uma área com patinetes dentro fica citado.
- L6: a promessa virou uma segunda decisão, com "Prometer com folga" (34 min no meio, "até 45 min", 1 em 10 fura) e a métrica "Vans que chegam depois da hora dita à escola". A primeira decisão ganhou a opção das 60 vans (18.000 consultas por dia, os mesmos 4%) para mostrar o pré-filtro, com o preço do serviço como premissa (R$ 0,03 por tempo) e a métrica de custo por mês (R$ 1.350 × R$ 16.200). Os rótulos da promessa são neutros ("Até 45 min", "Em 34 min", "Em 38 min: a estimativa mais 10%"). Tempo de chegada = 30 min pelas ruas + ≈4 min fora delas.
- L7: a revisão de abertura vem depois do problema, como nas outras lições. O "resumo embaralhado" do doc virou hash. A errada "trocar o cliente por um hash" só muda o diagrama (o painel é o do problema); "arredondar só para fora" fica em risco, com os 109,5 milhões guardados. A recomendada justifica os 30 dias pelo prazo de contestação, e a explicação diz por que os 500 m sem dono não são o arredondamento da errada (as viagens não se ligam mais). A contagem mínima conta pessoas diferentes, não viagens, e o corte de 200 m vale antes de contar. A caixa "Na prática" traz só a LGPD.
- Caso: os livres perto da loja e "que loja atende este endereço" são passos de solução, sem decisão; as decisões são endereço, escolher (matriz), oferta, chegou, hora, posição falsa e quem vê. Na oferta, cada garantia tem o seu mecanismo: a reserva de 15 s é gravada só se a moto estiver livre (escrita condicional) e a entrega só se o pedido não tiver dono. A memória com prazo para 300 posições por segundo se justifica pelo prazo, não pelo volume. No estacionamento, a memória se divide em blocos de células vizinhas, repartidos por "um cálculo que move poucos blocos quando entra uma máquina" (o hash consistente, dito em palavras porque o M13 ainda não está escrito). A P3 conta a entrega do aceite à volta (≈7 + 12 + 6 = 25 min).
- Caso, hora da entrega: a recomendada recalcula sem chamar o serviço: a rota da saída traz o tempo de cada trecho, e o App desconta os andados; só sair da rota ou atrasar mais de 2 min pede consulta nova (≈3 consultas por pedido, contando a matriz). A opção de 5 em 5 s mostra o caro (241). A folga é a da L6 (1 em 10 passa), e os trajetos exatos do entregador ficam 30 dias, o prazo de contestação da entrega e do pagamento.
- Rótulos das opções: a recomendada é a mais curta em 5 das 32 decisões (no máximo uma por item) e nunca a mais longa.

`modulos.ts` não mudou: nenhum item do M18 tinha `ensina`.
