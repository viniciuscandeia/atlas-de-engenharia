---
assunto: componentes-comuns-de-produto
resumo: Como projetar os componentes transversais de um produto digital (arquivos, busca, notificações, importação e exportação, relatórios, analytics, razão contábil, cobrança, backoffice, motor de regras e fluxos de aprovação, feed e timeline) com dados confiáveis e custo proporcional.
quando_ler: Ao projetar, revisar ou amadurecer qualquer componente transversal de produto; ao decidir construir, comprar ou adiar um componente; ao diagnosticar divergência de dados, cobrança duplicada, índice defasado, ferramenta de suporte insegura, regra de negócio ou alçada de aprovação impossível de auditar, feed lento ou desatualizado ou item excluído ainda visível na timeline.
---

# Componentes comuns de produto: índice

Leia primeiro as regras-núcleo. Depois use o mapa para abrir só os tópicos necessários.

## Regras-núcleo

1. DEVE classificar todo dado como fonte da verdade ou derivado (índice, cache, agregado, saldo). Derivado só é escrito pelo derivador e precisa ser reconstruível por procedimento ensaiado. Porque escrita direta em derivado diverge e não tem como ser reparada. Ver [01](01-fundamentos-de-componentes-de-produto.md) e [08](08-sincronizacao-e-reindexacao-do-indice.md).
2. DEVE tornar todo trabalho assíncrono iniciado por usuário consultável, com limites, retentativas com destino final e idempotência. Porque sem estado visível o usuário repete a ação e duplica efeitos. Ver [01](01-fundamentos-de-componentes-de-produto.md), [14](14-importacao-em-lote.md) e [15](15-exportacao-em-lote.md).
3. DEVE isolar o domínio atrás de interface própria, com tipos de fornecedor confinados a adaptadores. Porque a saída de um fornecedor deve ser planejada antes da entrada. Ver [01](01-fundamentos-de-componentes-de-produto.md), [10](10-arquitetura-de-notificacoes.md) e [28](28-antipadroes-e-criterios-de-escolha.md).
4. DEVE construir o que diferencia o produto e comprar ou integrar o indiferenciado, decidindo por custo total de 3 a 5 anos e registrando gatilhos de revisão. Ver [01](01-fundamentos-de-componentes-de-produto.md) e [28](28-antipadroes-e-criterios-de-escolha.md).
5. DEVERIA começar pela solução simples embutida no banco e migrar só com sinal medido (latência, atraso, contenção, custo). EVITAR escrita dupla em dois sistemas; derivar por evento ou captura de mudança. Ver [06](06-fundamentos-de-busca-textual.md) e [08](08-sincronizacao-e-reindexacao-do-indice.md).
6. DEVE guardar binários em armazenamento de objetos e metadados no banco, com chave de objeto gerada no servidor, opaca e imutável; sem transação comum, usar estados explícitos, fila de remoção e reconciliação. Ver [02](02-armazenamento-de-arquivos-e-metadados.md).
7. DEVE usar upload direto com credencial delegada restrita e de vida curta, e só marcar o arquivo como disponível após verificar tamanho, tipo e checksum reais. Ver [03](03-upload-direto-e-retomavel.md).
8. DEVE manter arquivo em quarentena até o veredito limpo, falhando fechado, com etapas idempotentes e original imutável. Ver [04](04-processamento-pos-upload.md).
9. DEVE tratar URL assinada como bearer token (vida curta, nunca persistida nem logada) e servir conteúdo ativo de usuário de domínio separado. Ver [05](05-entrega-e-ciclo-de-vida-de-arquivos.md).
10. DEVE usar a mesma cadeia de análise na indexação e na consulta, medir relevância com conjunto julgado antes de ajustar, e aplicar o mesmo filtro de permissão e de tenant a resultados, sugestões e facetas. Ver [06](06-fundamentos-de-busca-textual.md), [07](07-relevancia-e-avaliacao-de-busca.md) e [09](09-recursos-de-experiencia-de-busca.md).
11. DEVE separar evento de negócio, decisão de notificar e entrega por canal; reavaliar preferência e consentimento na entrega; deduplicar em duas camadas. Porque o domínio não conhece canal nem texto e entregas repetem. Ver [10](10-arquitetura-de-notificacoes.md), [11](11-preferencias-e-consentimento-de-notificacoes.md), [12](12-entregabilidade-de-email.md) e [13](13-notificacoes-push-sms-e-in-app.md).
12. DEVE modelar importação como sessão persistida com staging, validação em simulação, commit em blocos idempotente; e exportação como job assíncrono com leitura por chave, nível de consistência declarado e neutralização de fórmulas. Ver [14](14-importacao-em-lote.md) e [15](15-exportacao-em-lote.md).
13. DEVE modelar dinheiro como lançamentos imutáveis de partidas dobradas com soma zero e chave de idempotência; saldo é derivado; erro se corrige por estorno. Ver [18](18-razao-contabil-de-partidas-dobradas.md) e [22](22-coleta-de-pagamentos-e-inadimplencia.md).
14. DEVE separar contrato, cobrança e acesso: assinatura tem máquina de estados única, preço é imutável e versionado por vigência, acesso é lido de entitlements por chave de capacidade. Ver [19](19-catalogo-precos-e-entitlements.md) e [20](20-ciclo-de-vida-de-assinaturas.md).
15. DEVE tratar ferramentas de suporte como produto separado: ações como comandos de domínio auditados, menor privilégio com elevação temporária, impersonação com semântica de delegação e correção manual de dados pela camada de domínio com simulação e aprovação. Ver [25](25-arquitetura-de-backoffice.md), [26](26-impersonacao-auditada.md) e [27](27-correcao-manual-de-dados.md).
16. DEVE externalizar regras de negócio só quando ritmo de mudança, autor ou exigência de vigência e auditoria justificarem, avaliando-as como função pura em interpretador fechado, com versão imutável e decisão registrada; em fluxos de aprovação, impor alçada, separação de funções e quatro olhos no servidor, com prazo e escalonamento finitos. Porque regra editável sem versão, simulação e auditoria vira código sem revisão. Ver [29](29-motor-de-regras-e-fluxos-de-aprovacao.md).
17. DEVE tratar o feed materializado como dado derivado e reconstruível, guardar só referências leves, escolher push, pull ou híbrido pelas taxas de leitura e de publicação e pelo maior produtor, paginar por cursor opaco e verificar visibilidade na hidratação, não só na limpeza assíncrona. Porque o atraso do fan-out e das remoções é inevitável, e feed sem reconstrução, sem teto e sem cursor estável repete, perde ou expõe itens. Ver [30](30-feed-e-timeline.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos](01-fundamentos-de-componentes-de-produto.md) | Fonte da verdade vs derivado, assíncrono visível, idempotência, construir/comprar | Antes de qualquer componente novo |
| 02 | [Armazenamento e metadados](02-armazenamento-de-arquivos-e-metadados.md) | Objeto vs metadados, chaves, checksum, órfãos, versões, tenant | Projetar guarda de arquivos |
| 03 | [Upload direto e retomável](03-upload-direto-e-retomavel.md) | Credencial delegada, partes, retomada, confirmação | Arquivos grandes ou redes instáveis |
| 04 | [Processamento pós-upload](04-processamento-pos-upload.md) | Quarentena, derivados eager/lazy, reprocessamento | Miniaturas, varredura, conversões |
| 05 | [Entrega e ciclo de vida](05-entrega-e-ciclo-de-vida-de-arquivos.md) | URL assinada, faixas, classes de armazenamento, exclusão, cotas | Download, custo de armazenamento, exclusão legal |
| 06 | [Fundamentos de busca](06-fundamentos-de-busca-textual.md) | Índice invertido, análise de texto, níveis de solução | Decidir se e como ter busca textual |
| 07 | [Relevância e avaliação](07-relevancia-e-avaliacao-de-busca.md) | BM25, sinais, nDCG, híbrida, zero resultados | Resultados ruins ou ajuste de ranking |
| 08 | [Sincronização do índice](08-sincronizacao-e-reindexacao-do-indice.md) | Propagação por log, versão externa, reconstrução sem parada | Índice divergente ou mudança de mapeamento |
| 09 | [Recursos de busca](09-recursos-de-experiencia-de-busca.md) | Autocompletar, fuzzy, facetas, paginação, permissões | Evoluir a experiência de busca |
| 10 | [Arquitetura de notificações](10-arquitetura-de-notificacoes.md) | Decisão central, roteamento, fan-out, deduplicação, estado | Criar ou unificar notificações |
| 11 | [Preferências e consentimento](11-preferencias-e-consentimento-de-notificacoes.md) | Categoria x canal, log de consentimento, descadastro, supressão | Preferências e conformidade |
| 12 | [Entregabilidade de e-mail](12-entregabilidade-de-email.md) | SPF/DKIM/DMARC, reputação, devoluções, retentativas | E-mails em spam ou rejeitados |
| 13 | [Push, SMS e in-app](13-notificacoes-push-sms-e-in-app.md) | Tokens, garantias do push, SMS, caixa de entrada | Adicionar canais além do e-mail |
| 14 | [Importação em lote](14-importacao-em-lote.md) | Sessão, validação, rejeitados, upsert, desfazer | Cargas feitas pelo usuário |
| 15 | [Exportação em lote](15-exportacao-em-lote.md) | Job, keyset, consistência, fórmulas, link expirável | Exportações grandes |
| 16 | [Relatórios](16-relatorios.md) | Degraus de execução, carimbo, métricas, imutabilidade | Relatórios lentos ou inconsistentes |
| 17 | [Eventos de analytics](17-eventos-de-analytics-de-produto.md) | Plano de rastreamento, identidade, dedup, consentimento | Instrumentar o produto |
| 18 | [Razão contábil](18-razao-contabil-de-partidas-dobradas.md) | Partidas dobradas, imutabilidade, saldo derivado | Qualquer saldo ou valor monetário |
| 19 | [Catálogo, preços e entitlements](19-catalogo-precos-e-entitlements.md) | Modelos de preço, versionamento, entitlements | Planos, descontos, liberação de recursos |
| 20 | [Ciclo de vida de assinaturas](20-ciclo-de-vida-de-assinaturas.md) | Estados, âncora, proporcional, troca, pausa | Assinaturas recorrentes |
| 21 | [Faturamento](21-faturamento-e-documentos-de-cobranca.md) | Fatura imutável, numeração, nota de crédito, impostos | Emitir documentos de cobrança |
| 22 | [Coleta e inadimplência](22-coleta-de-pagamentos-e-inadimplencia.md) | Estados do pagamento, resultado ambíguo, retentativa, disputas | Integrar pagamentos |
| 23 | [Cobrança por uso](23-cobranca-por-uso-e-medicao.md) | Evento de uso, dedup, eventos tardios, créditos | Preço por consumo |
| 24 | [Conciliação e receita](24-conciliacao-financeira-e-reconhecimento-de-receita.md) | Conciliação em camadas, fechamento, receita diferida | Fechamento financeiro |
| 25 | [Backoffice](25-arquitetura-de-backoffice.md) | Comandos auditados, privilégio mínimo, mascaramento | Ferramentas de suporte |
| 26 | [Impersonação auditada](26-impersonacao-auditada.md) | Ator/sujeito, interseção de direitos, bloqueios | Suporte "ver como o cliente" |
| 27 | [Correção manual de dados](27-correcao-manual-de-dados.md) | Hierarquia, simulação, aprovação, reversão | Corrigir dados em produção |
| 28 | [Antipadrões e critérios](28-antipadroes-e-criterios-de-escolha.md) | Catálogo A1-A10, maturidade E0-E3, migração | Auditar o que já existe e priorizar |
| 29 | [Motor de regras e aprovações](29-motor-de-regras-e-fluxos-de-aprovacao.md) | Quando externalizar regras, tabelas de decisão, versionamento por vigência, simulação, auditoria da decisão, alçadas, SoD e quatro olhos | Regras de negócio mutáveis ou fluxos de aprovação configuráveis |
| 30 | [Feed e timeline](30-feed-e-timeline.md) | Fan-out na escrita, na leitura e híbrido, materialização, cursor, cronológico versus ranqueado, invalidação, backfill | Timeline, mural ou feed de atividades; conta grande atrasa a entrega; item excluído ainda aparece |
| 31 | [Busca geoespacial](31-busca-geoespacial-e-proximidade.md) | Raio, vizinhos mais próximos, geocerca, índices espaciais, posições móveis, privacidade | "Perto de mim", entrega por área, rastreamento |

## Ordem de leitura sugerida

- Sistema novo: 01, 28, depois os componentes do escopo inicial; para dinheiro, 18 antes de 19 a 24.
- Arquivos (upload, guarda, entrega): 02, 03, 04, 05.
- Busca nova: 06, 07, 08, 09; busca por localização ("perto de mim", geocerca): 31.
- Problema de performance: busca lenta 06, 09; relatório lento 16; exportação pesada 15; carga em lote 14.
- Crescimento de volume: 01 (sinais de migração), 08 (reconstrução), 16 (degraus), 23 (uso medido), 10 (isolamento por prioridade).
- Notificações: 10, 11, 12, 13.
- Feed ou timeline: 30; para fan-out e prioridade de filas 10; para derivado reconstruível 01 e 08; para cursor, apis-e-contratos/09.
- Cobrança e receita: 18, 19, 20, 21, 22, 23, 24.
- Divergência de dados ou incidente: 01, 08, 24, 27, 28.
- Segurança e suporte: 25, 26, 27, 29, 05, 04.
- Regras de negócio configuráveis e aprovações: 01, 29; para alçada de correção de dados, 27; para política de preço e desconto, 19.

## Bibliografia essencial

- Kleppmann, M. Designing Data-Intensive Applications (O'Reilly). Citado em 01, 02, 03, 08, 14, 28. https://dataintensive.net/
- Google. Building Secure and Reliable Systems, cap. 5. Citado em 25, 26, 27. https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html
- Fowler, M. Analysis Patterns e artigos de contabilidade. Citado em 18, 24. https://martinfowler.com/eaaDev/AccountingNarrative.html
- Fowler, M. YAGNI, CQRS e microservices. Citado em 01, 28. https://martinfowler.com/bliki/Yagni.html
- McKinley, D. Choose Boring Technology. Citado em 01, 28. https://mcfunley.com/choose-boring-technology
- OWASP. File Upload Cheat Sheet. Citado em 03, 04. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- OWASP. CSV Injection. Citado em 14, 15. https://community.owasp.org/attacks/CSV_Injection
- RFC 8058 (descadastro de um clique). Citado em 11, 12. https://www.rfc-editor.org/rfc/rfc8058
- RFC 4180 (CSV). Citado em 14, 15. https://www.rfc-editor.org/rfc/rfc4180
- Documentação de cobrança do Stripe e do Kill Bill (preços, assinaturas, faturas, disputas). Citado em 19 a 22. https://docs.stripe.com/billing/subscriptions/overview e https://docs.killbill.io/latest/userguide_subscription.html
- Modern Treasury. Accounting for Developers e How to Scale a Ledger. Citado em 18. https://www.moderntreasury.com/journal/accounting-for-developers-part-i
- Documentação do Amazon S3 (chaves, multipart, URL assinada, ciclo de vida). Citado em 02, 03, 05. https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html
- Documentação de Lucene e Elasticsearch (índice, análise, reindexação). Citado em 06, 08, 09. https://www.elastic.co/guide/en/elasticsearch/reference/current/analysis-overview.html
- Silberstein et al. Feeding Frenzy (SIGMOD 2010) e Xu, A. System Design Interview, vol. 1, cap. 12. Citados em 30. https://sns.cs.princeton.edu/assets/papers/2010-sigmod-silberstein.pdf e https://bytebytego.com/courses/system-design-interview/design-a-news-feed-system
- Lago. Arquitetura de cobrança por uso. Citado em 19, 23, 28. https://getlago.com/blog/rating-engine-architecture
- Fowler, M. Domain-Specific Languages (Addison-Wesley) e artigos Rules Engine e Decision Table. Citado em 29. https://martinfowler.com/books/dsl.html e https://martinfowler.com/bliki/RulesEngine.html
- OMG. Decision Model and Notation (DMN) e documentação de políticas de acerto do Camunda. Citado em 29. https://www.omg.org/spec/DMN/ e https://docs.camunda.io/docs/components/modeler/dmn/decision-table-hit-policy/
- van der Aalst, W. et al. Workflow Patterns (2003). Citado em 29. https://eprints.qut.edu.au/9950
