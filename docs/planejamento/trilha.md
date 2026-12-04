# Trilha em módulos

Decidido em 2026-12-03. Formato híbrido: cada módulo tem **lições** curtas (5–8 passos, um conceito, ~10 min) e termina com **um caso** completo (12–16 passos, 25–40 min) que aplica os conceitos do módulo. O nível é do módulo. A ordem dos módulos é o pré-requisito padrão; saltos explícitos vão em `prerequisitos`.

Regra de ensino: todo termo é ensinado no primeiro item da trilha que o usa. Itens seguintes o listam em `conceitosPrevios` (aparece no Glossário como "De lições anteriores"). A validação do build obriga.

| Módulo | Nível | Lições (conceito) | Caso de fechamento | Assuntos do atlas |
|---|---|---|---|---|
| 01. Fundamentos | iniciante | O que acontece ao abrir um link (requisição, resposta, latência p99) · O que precisa ser bom (atributos de qualidade, disponibilidade) · Conta de guardanapo (pico, volume) · Onde guardar (banco relacional, índice) · Guardar a resposta (cache) | **Mural de avisos do condomínio** (primeiro projeto, o mais simples) e **Encurtador de URL** (segundo, um degrau acima) | planejamento, escalabilidade, banco-de-dados, arquitetura, identificadores, decisões, observabilidade, entrega, segurança |
| 02. Usuários e dados | iniciante | Autenticação · Autorização · Validação de entrada · Migração de esquema · Edição concorrente · Testes automatizados | Lista de tarefas da equipe | identidade-e-acesso, erros-e-validação, banco-de-dados, concorrência, testes, design-de-código, clientes |
| 03. Arquivos e segundo plano | iniciante | Armazenamento de objetos · CDN · Trabalho em segundo plano · Idempotência · Configuração e segredos · Backup e restauração | Álbum de fotos da família | componentes-comuns, mensageria, infraestrutura, ciclo-de-vida-dos-dados, custo |
| 04. Dinheiro e parceiros | intermediário | Transação · Dinheiro sem arredondar errado · Máquina de estados · Timeout e retentativa · Webhook · Limitar pedidos por cliente | Checkout de loja pequena | tempo-dinheiro, concorrência, resiliência, apis, integração |
| 05. Eventos e mensagens | intermediário | Publicar e assinar · Entrega repetida e deduplicação · Fila de mensagens mortas · Disjuntor · Rastreamento | Central de notificações | mensageria, arquitetura (eventos), resiliência, observabilidade, produto |
| 06. Ler muito, escrever muito | intermediário | Réplica de leitura · Consistência eventual · Paginação por cursor · Montar o feed na escrita · Chave quente · Placar em tempo real · Autocompletar a busca | Feed de notícias | banco-de-dados, sistemas-distribuídos, escalabilidade, apis |
| 07. Tempo real | avançado | Conexão persistente · Presença · Ordem das mensagens · Funcionar sem rede · Criptografia ponta a ponta | Chat em grupo | domínios-especializados, clientes, sistemas-distribuídos, segurança, infraestrutura |
| 08. Muitos clientes | avançado | Inquilino e isolamento · Vizinho barulhento · Fuso horário · Log de auditoria · Liberação gradual · Times e donos | Agenda online para clínicas | multi-tenancy, identidade, tempo, ciclo-de-vida, entrega, sociotécnico, custo |
| 09. Dados e IA | avançado | Operar × analisar · Pipeline de dados · Qualidade de dados · Modelo de linguagem como peça · Busca por significado · Avaliar respostas da IA | Assistente de atendimento | engenharia-de-dados, ia-como-componente, componentes-comuns, custo, segurança |

Os 30 assuntos aparecem. Integração/legado e sociotécnico ficam leves; um módulo 10 opcional ("Modernizar um sistema legado") reforçaria.

## Módulo 01 escrito

As cinco lições estão em `site/src/cases/licoes-fundamentos.ts`, com a Padaria Bom Grão como fio condutor. Cada uma tem 6 passos e uma decisão, e ensina:

- L1 O que acontece ao abrir um link: requisição e resposta, DNS, HTTP, latência, latência p99
- L2 O que precisa ser bom: requisitos, atributo de qualidade, disponibilidade
- L3 Conta de guardanapo: conta de guardanapo, pico, saturação
- L4 Onde guardar: banco relacional, chave primária, índice único
- L5 Guardar a resposta: cache, acerto e falta, TTL

O mural ficou com servidor, hospedagem gerenciada, deploy e gatilho; o encurtador perdeu latência p99, índice único e saturação. Os dois recebem os termos das lições em `conceitosPrevios`.

Clássicos de entrevista (Alex Xu vol. 1/2, Grokking, roadmap.sh) cobertos: encurtador, notificações, feed, chat, álbum (Drive), checkout (pagamentos), agenda (reserva). Lacunas viraram lições planejadas: limitar pedidos por cliente (M04), placar em tempo real e autocompletar a busca (M06).
