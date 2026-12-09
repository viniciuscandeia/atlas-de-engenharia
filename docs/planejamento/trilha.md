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
| Limite de uso e cotas | `limite-por-origem` | encurtador-crescimento |
| Dividir os dados | `shard` | encurtador-de-url |
| Quando separar um serviço | `microsservicos` | encurtador-de-url |

Só reusam, sem reensinar: `slo` (Orçamento de erro), `pipeline-de-entrega` e `deploy` (M06), `monolito-modular` (M10 e M27).

### O que ficou fora, e por quê

- **Web crawler, banco chave-valor distribuído, fila e cache distribuídos como produto**: projetos de infraestrutura, não de produto. As partes úteis (limite de taxa, deduplicação, hash consistente, réplicas) estão nos M08, M10, M12 e M13.
- **O resto de design de código, produto/UX/processo e sociotécnico**: ficam no atlas publicado; o essencial está nos extras 27 e 28.

## Decisões pendentes (dos docs M02 a M28)

Resolver antes de escrever a lição que cada uma afeta:

- **Palavras do texto já escrito que viram conceito depois.** A varredura do build falha quando a lição for escrita: "Métricas" (`encurtador-de-url.ts`, antes do M05), "papel" e "certificado" (mural e encurtador, antes do M02; por isso os termos planejados são "Papel de acesso" e "Certificado digital"), e "https" em exemplos de endereço. Para cada caso: reescrever a frase ou declarar `aprofunda`.
- **"Fila" como palavra comum.** Decidido no M04: o termo é só "Fila de tarefas", sem "fila" solta nas `formas`. Falta decidir se o M10 ensina "publicar e assinar" e revisa a fila de tarefas.
- **Sem lição dona:** token de renovação (M08 ou M20?), muitas consultas pequenas por tela (o N+1 de consulta; cabe em Consulta lenta?) e segurança de uploads (Álbum e M19).
- **Métricas novas no painel.** O M05 propõe `detectar`, `recuperar`, `achar`, `falsos`, `perdidos` e `orcamento`. M02 a M04 usam métricas `estado` novas. Elas entram em `MetricId` quando o item for escrito.
- **Mais palavras do M01 que viram conceito:** "ambiente" e "build" (M06), "chave-valor" e "hash" (M13), "serverless" (M15) e "sob demanda" (M12). Mesma solução: reescrever a frase ou declarar `aprofunda`.
- **Formas de palavra comum.** Quando o termo é uma palavra do dia a dia (índice, estado, reserva, orçamento, conta, lançamento, tópico, recurso, cota), as `formas` do conceito ficam só na expressão completa ("índice invertido", "lançamento contábil"), senão a varredura acusa uso antes do ensino. Cada doc lista as suas em Pendências.
- **Casos de pico parecidos.** A noite da promoção (M06), Venda de ingressos do festival (M11) e Página de produto na Black Friday (M12): revisar juntos para que cada um tenha um problema próprio (deploy, disputa por estoque, leitura).
- **Sobreposições a decidir:** `custo-por-operacao` no caso do M08 antes de Custo de um pedido (M15), que pode virar `aprofunda`; autorizar e capturar pagamento aparece no caso do M11 sem lição dona (cabe no M07).
- **Quase duplicatas para decidir se viram reuso:** `validade-da-posicao` (M18) × `presenca-com-prazo` (M16); `catalogo-de-inquilinos` (M20) × `shard-logico` (M13); `passo-registrado-do-agente` (M24) × `log-de-auditoria` (M20). Já resolvido: o M27 reusa `reescrita-total` do M25.
- **Palavras com mais de um sentido na trilha:** "token" (sessão, modelo de linguagem, cerca e outros), "estacionamento" (conceito do M01 e o estacionamento de carros do caso do M27) e "registro de decisão", em negrito nos dois encurtadores, antes de Decidir em grupo (M28).
- **Fatos a conferir antes de publicar:** prazos legais de guarda (M20 e M21) e distâncias e latências entre regiões (M26).
- **Formato dos extras:** M27 e M28 mostram módulos de código e times no diagrama; talvez peçam um tipo de peça novo em `EntityKind` e uma legenda para a seta "depende de".
- **Métricas novas.** Cada doc propõe as suas em Pendências; juntar numa lista única de `MetricId` antes de escrever o primeiro item do M02, para evitar sinônimos.
- **Pendências desatualizadas.** Os docs de cada lote foram escritos em paralelo; algumas Pendências dizem que outro doc "ainda não existe" ou pedem para conferir ids. Valem os ids atuais dos docs.
- **Ids de conceito iguais a ids de lição** (`orcamento-de-erro`, `disjuntor` e outros) são permitidos: conceitos e itens são mapas separados no `index.ts`.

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
- **Crescimento** (`encurtador-crescimento.ts`, M04, ~15 min): seis meses depois, golpistas, cliques para contar e um link viral. Ensina limite por origem (`aprofunda: 'limite-de-uso-e-cotas'`), esquema do endereço e gargalo. Bloqueio de linha passou para Edição concorrente (M03), e instância, balanceador, sem estado e N+1 passaram para Mais de um servidor (M04), quando cada lição foi escrita; o caso agora só os revisa.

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

