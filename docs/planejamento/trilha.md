# Trilha em módulos

Decidido em 2026-12-03, revisto em 2026-12-06. Formato híbrido: cada módulo tem **lições** curtas (5–8 passos, um conceito, ~10 min) e termina com **um caso** completo (12–16 passos, 15–40 min) que aplica os conceitos do módulo. O nível é do módulo. A ordem dos módulos é o pré-requisito padrão; saltos explícitos vão em `prerequisitos`.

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

## Módulos

Pré-requisitos vêm antes de quem os usa: transação antes de edição concorrente, retentativa junto de idempotência, logs e métricas antes de rastreamento.

| Módulo | Nível | Lições (conceito) | Caso de fechamento | Assuntos do atlas |
|---|---|---|---|---|
| 01. Fundamentos | iniciante | O que acontece ao abrir um link · O que precisa ser bom · Conta de guardanapo · Onde guardar · Guardar a resposta | **Mural de avisos do condomínio** e **Encurtador de URL** (o lançamento) | planejamento, escalabilidade, banco-de-dados, arquitetura, identificadores, decisões, observabilidade, entrega |
| 02. Usuários e dados | iniciante | Autenticação · Autorização · Segurança do básico (HTTPS, hash de senha, injeção) · Validação de entrada · Transação · Edição concorrente · Datas e horas · Testes automatizados | Lista de tarefas da equipe | identidade-e-acesso, segurança, erros-e-validação, banco-de-dados, concorrência, tempo, testes |
| 03. Arquivos e segundo plano | iniciante | Configuração e segredos · Armazenamento de objetos · CDN · Trabalho em segundo plano · Timeout e retentativa · Idempotência · Dados pessoais · Backup e restauração | Álbum de fotos da família e **Encurtador de URL: o crescimento** | componentes-comuns, mensageria, resiliência, infraestrutura, ciclo-de-vida-dos-dados, custo |
| 04. Dinheiro e parceiros | intermediário | Dinheiro sem arredondar errado · Máquina de estados · Desenho de API · Webhook · Gravar e avisar sem perder · Conciliação | Checkout de loja pequena | tempo-dinheiro, apis, integração, resiliência |
| 05. Eventos e mensagens | intermediário | Logs, métricas e alertas · Publicar e assinar · Entrega repetida e deduplicação · Fila de mensagens mortas · Disjuntor · Rastreamento | Central de notificações | observabilidade, mensageria, arquitetura (eventos), resiliência, produto |
| 06. Ler muito, escrever muito | intermediário | Réplica de leitura · Consistência eventual · Paginação por cursor · Montar o feed na escrita · Chave quente · Dividir os dados (shard) · Réplica para não cair (failover) | Feed de notícias | banco-de-dados, sistemas-distribuídos, escalabilidade, apis |
| 07. Tempo real | avançado | Conexão persistente · Presença · Ordem das mensagens · Funcionar sem rede · Criptografia ponta a ponta | Chat em grupo | domínios-especializados, clientes, sistemas-distribuídos, segurança |
| 08. Muitos clientes | avançado | Inquilino e isolamento · Vizinho barulhento · Reserva sem conflito · Fuso horário · Log de auditoria · Migração de esquema · Liberação gradual | Agenda online para clínicas | multi-tenancy, identidade, tempo, ciclo-de-vida, entrega, custo |
| 09. Dados e IA | avançado | Operar × analisar · Pipeline de dados · Busca por palavra · Busca por significado · Modelo de linguagem como peça · Injeção de instrução · Avaliar respostas da IA | Assistente de atendimento | engenharia-de-dados, ia-como-componente, componentes-comuns, segurança, custo |

Cada lição de módulo serve ao caso que o fecha: placar e autocompletar saíram do M06, times e donos do M08. Um módulo 10 opcional reuniria o que sobrou: placar e busca em tempo real, modernizar um sistema legado, times e donos.

## Antes de escrever o M02

Teste com **3 iniciantes reais** (a persona acima) no M01 corrigido, pensando em voz alta, sem ajuda: L1, o mural e o lançamento do encurtador. Anotar onde travam, que termo não entenderam e quais decisões acertaram por motivo errado. Corrigir o M01 com isso, e só então escrever o M02.

## Módulo 01 escrito

As cinco lições estão em `site/src/cases/licoes-fundamentos.ts`, com a Padaria Bom Grão como fio condutor. A L1 abre com "Como usar esta tela". Cada lição tem uma decisão principal, uma revisão (a partir da L2) e uma transferência, e ensina:

- L1 O que acontece ao abrir um link: servidor, requisição e resposta, DNS, HTTP, latência p99
- L2 O que precisa ser bom: requisitos, atributo de qualidade, disponibilidade, hospedagem, trade-off
- L3 Conta de guardanapo: conta de guardanapo, pico, saturação
- L4 Onde guardar: banco relacional, chave primária, índice único
- L5 Guardar a resposta: cache, acerto e falta, TTL, invalidar

O mural (`mural-de-avisos.ts`) ensina deploy, gatilho e estacionamento. O encurtador foi partido em dois:

- **Lançamento** (`encurtador-de-url.ts`, M01, ~15 min): do pedido vago ao sistema no ar. Ensina shard (de passagem, `aprofunda: 'dividir-os-dados'`), monolito modular, microsserviços, base62, colisão, esqueleto ambulante, pipeline de entrega e SLO.
- **Crescimento** (`encurtador-crescimento.ts`, M03, ~15 min): seis meses depois, golpistas, cliques para contar e um link viral. Ensina limite por origem, esquema do endereço, instância, bloqueio de linha (`aprofunda: 'edicao-concorrente'`), gargalo, balanceador, sem estado e N+1.

Clássicos de entrevista (Alex Xu vol. 1/2, Grokking, roadmap.sh) cobertos: encurtador, notificações, feed, chat, álbum (Drive), checkout (pagamentos), agenda (reserva). Limitar pedidos por cliente é ensinado no crescimento do encurtador.
