---
assunto: "integracao-e-legado"
resumo: "Como integrar sistemas próprios, de terceiros e legados: estilos e padrões, tradução e isolamento do modelo externo, consumo de APIs, webhooks, polling, arquivo e lote, reconciliação, operação e substituição incremental do legado."
quando_ler: "Ao escolher o estilo de uma integração nova, consumir API, webhook, arquivo ou lote de terceiro, proteger o domínio de um modelo externo, sincronizar ou reconciliar dados, operar integrações, ou encapsular, migrar e desligar um sistema legado."
---

# Integração e legado: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo em pseudocódigo.

## Regras-núcleo

1. DEVE decidir o estilo de integração (arquivo, banco, chamada remota, mensageria) por fluxo, não por sistema, e registrar o dono do contrato, porque cada estilo troca acoplamento por latência e confiabilidade, e o consumidor se adapta ao contrato publicado. Ver [01](01-fundamentos-de-integracao-entre-sistemas.md), [19](19-antipadroes-e-criterios-de-escolha-em-integracao.md).
2. DEVE tornar toda integração repetível (idempotente), rastreável por correlação e tolerante a falha parcial, com tempo limite e comportamento de falha definidos em toda chamada síncrona, porque rede e parceiro falham e o resultado pode ser desconhecido. Ver [01](01-fundamentos-de-integracao-entre-sistemas.md), [06](06-consumo-de-apis-de-terceiros.md).
3. DEVE tratar terceiro e legado como fronteira hostil: validar e traduzir na borda, em um módulo por sistema externo, e nunca deixar tipo, enumeração ou erro externo entrar no domínio, porque o modelo alheio muda sem aviso e contamina o seu. Ver [03](03-modelo-canonico-e-traducao-de-dados.md), [04](04-camada-anticorrupcao.md).
4. DEVERIA começar com adaptador fino e promover a camada anticorrupção ao primeiro vazamento do modelo externo; modelo canônico só a partir de 4 ou mais sistemas, restrito ao que é trocado e versionado como API pública, porque canônico sem dono vira gargalo. Ver [03](03-modelo-canonico-e-traducao-de-dados.md), [04](04-camada-anticorrupcao.md), [19](19-antipadroes-e-criterios-de-escolha-em-integracao.md).
5. DEVE manter a lógica de negócio nos donos do domínio; o mediador só roteia, converte formato e cuida de preocupações transversais, porque lógica no barramento vira o novo legado. Ver [02](02-padroes-de-integracao-empresarial.md).
6. EVITAR banco compartilhado entre donos diferentes; quando existir, tratar todo objeto consumido como contrato público, com credencial própria, visões somente leitura e plano de saída incremental, porque o esquema acopla desenvolvimento e execução. Ver [05](05-integracao-via-banco-compartilhado.md).
7. DEVE persistir a intenção antes de chamar API de terceiro e tratar tempo esgotado ou erro interno em operação com efeito como resultado desconhecido (consultar estado ou reutilizar a chave de idempotência antes de repetir, sempre no provedor gravado na operação), porque repetir às cegas duplica o efeito. Ver [06](06-consumo-de-apis-de-terceiros.md), [08](08-indisponibilidade-de-terceiros.md).
8. DEVE classificar cada dependência (crítica, adiável, opcional), compor a promessa com o histórico medido do fornecedor e não com o SLA do contrato, e limitar a idade e a drenagem do acúmulo pendente, porque a disponibilidade é limitada pela dependência mais fraca. Ver [08](08-indisponibilidade-de-terceiros.md).
9. DEVE verificar a assinatura do webhook sobre os bytes brutos, gravar de forma durável, responder 2xx antes da lógica e processar de forma idempotente sem supor ordem, porque entrega é ao menos uma vez e sem ordem. Ver [09](09-consumo-de-webhooks-de-terceiros.md).
10. DEVE tratar notificação como dica e o polling com ponto de progresso durável como fonte da verdade; o ponto só avança depois de aplicar tudo o que cobre, porque notificação se perde e relógio erra. Ver [10](10-polling-e-sincronizacao-incremental.md).
11. DEVE reconciliar periodicamente toda cópia de estado externo, com chave de correlação nos dois lados, corte comum e autoridade por campo definida antes do reparo, porque a divergência é certa e o reparo automático só serve a causa conhecida. Ver [11](11-reconciliacao-com-sistemas-externos.md).
12. DEVE validar envelope, sequência e totais de arquivo antes de qualquer efeito, receber de forma atômica e processar lote com chave de execução, ponto de controle na transação do bloco e limiar de rejeição, porque arquivo parcial, duplicado ou vazio é rotina. Ver [12](12-integracao-por-arquivo.md), [13](13-integracao-em-lote.md).
13. DEVE manter, para todo serviço remoto de terceiro, uma fronteira do fornecedor (porta estreita com um adaptador), que permite trocar sandbox, simulador, gravação e produção; interface substituível entre provedores só com segundo provedor concreto ou probabilidade de troca registrada; sandbox prova formato, não comportamento de produção, e a primeira entrada em produção é evento próprio com verificação sintética. Ver [07](07-sandbox-e-testes-de-integracoes-com-terceiros.md), [17](17-dependencia-de-fornecedores-e-multiplos-provedores.md).
14. DEVE alarmar pela ausência do sinal de sucesso, medir volume e formato contra linha de base e guardar trilha por correlação, com reenvio idempotente e inventário com dono, porque a falha silenciosa é a mais cara. Ver [18](18-operacao-e-observabilidade-de-integracoes.md).
15. DEVE substituir o legado por fatias atrás de um único ponto de interceptação, com um dono por dado em cada momento, passo reversível, critério de conclusão e remoção da arquitetura transitória; EVITAR reescrita total e paridade total de funcionalidades. Ver [14](14-encapsulamento-de-sistemas-legados.md), [15](15-strangler-fig.md), [16](16-coexistencia-e-migracao-de-dados-do-legado.md), [19](19-antipadroes-e-criterios-de-escolha-em-integracao.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de integração entre sistemas](01-fundamentos-de-integracao-entre-sistemas.md) | Quatro estilos, critérios, tipos de acoplamento, dono do contrato, fronteira hostil | Antes de escolher o mecanismo de uma integração nova |
| 02 | [Padrões de integração empresarial](02-padroes-de-integracao-empresarial.md) | Famílias do catálogo, roteamento, transformação, agregação, mediador versus pontas, gerenciamento | Compor fluxo com vários passos, decidir onde fica a lógica |
| 03 | [Modelo canônico e tradução de dados](03-modelo-canonico-e-traducao-de-dados.md) | Ponto a ponto versus canônico, tabelas de correspondência, enumerações, perda semântica, versionamento | Mapear campos entre sistemas, decidir pelo canônico |
| 04 | [Camada anticorrupção](04-camada-anticorrupcao.md) | Fachada, adaptador, tradutor, relações de mapa de contexto, conformista | Proteger o domínio de modelo externo ou legado |
| 05 | [Integração via banco compartilhado](05-integracao-via-banco-compartilhado.md) | Riscos, visões, tabelas de troca, serviço envoltório, saída incremental | Existe banco acessado por vários sistemas |
| 06 | [Consumo de APIs de terceiros](06-consumo-de-apis-de-terceiros.md) | Gateway próprio, três estados, intenção persistida, quota, paginação, versões | Chamar API externa com efeito colateral |
| 07 | [Sandbox e testes com terceiros](07-sandbox-e-testes-de-integracoes-com-terceiros.md) | Lacunas do sandbox, simulador, gravação, deriva, falhas fora da especificação, primeira produção | Testar integração, preparar a entrada em produção |
| 08 | [Indisponibilidade de terceiros](08-indisponibilidade-de-terceiros.md) | Classificação, armazenar e encaminhar, pendente, reenvio, alternativo, drenagem, composição de SLA | Terceiro fora do ar ou degradado, definir promessa |
| 09 | [Consumo de webhooks](09-consumo-de-webhooks-de-terceiros.md) | Assinatura, replay, 2xx rápido, idempotência, ordem, perdas, rotação de segredo | Receber eventos de terceiro por HTTP |
| 10 | [Polling e sincronização incremental](10-polling-e-sincronizacao-incremental.md) | Token, cursor, marca-d'água, exclusões, sobreposição, híbrido, bidirecional | Puxar mudanças de sistema externo |
| 11 | [Reconciliação com sistemas externos](11-reconciliacao-com-sistemas-externos.md) | Funil de comparação, classes de diferença, autoridade, reparo, métricas | Detectar e corrigir divergência com parceiro |
| 12 | [Integração por arquivo](12-integracao-por-arquivo.md) | Estrutura, totais, entrega atômica, sequência, remessa e retorno, quarentena | Trocar arquivos com parceiro |
| 13 | [Integração em lote](13-integracao-em-lote.md) | Chave de execução, blocos, reinício, limiar, janela, dependências, migração para contínuo | Processar carga periódica ou em massa |
| 14 | [Encapsulamento de sistemas legados](14-encapsulamento-de-sistemas-legados.md) | Arqueologia, costuras, fachada, mímico, tela e banco, proteção de carga, destino | Integrar com legado ou decidir seu destino |
| 15 | [Strangler fig](15-strangler-fig.md) | Interceptação, fatias, reversibilidade, critério de conclusão, antipadrões | Planejar substituição incremental |
| 16 | [Coexistência e migração de dados do legado](16-coexistencia-e-migracao-de-dados-do-legado.md) | Propriedade por entidade, sincronização, execução paralela, histórico, virada, retorno | Migrar dados, rodar em paralelo, virar |
| 17 | [Dependência de fornecedores e múltiplos provedores](17-dependencia-de-fornecedores-e-multiplos-provedores.md) | Custo de aprisionamento, porta própria, capacidades opcionais, saída, troca em produção | Avaliar fornecedor, introduzir segundo provedor |
| 18 | [Operação e observabilidade de integrações](18-operacao-e-observabilidade-de-integracoes.md) | Alarme por ausência, linha de base, trilha, reprocessamento, painel, inventário, incidentes | Operar integração em produção |
| 19 | [Antipadrões e critérios de escolha](19-antipadroes-e-criterios-de-escolha-em-integracao.md) | Quatro decisões (estilo, isolamento, sincronização, legado), antipadrões | Revisar desenho ou escolher entre alternativas |

## Ordem de leitura sugerida

- **Integração nova entre dois sistemas próprios:** 01, 02, 19, 13 ou 10, 18.
- **Consumir API de terceiro:** 01, 04, 06, 07, 08, 18.
- **Receber evento ou notificação de terceiro:** 09, 10, 11, 18.
- **Trocar arquivo ou lote com parceiro:** 12, 13, 11, 18.
- **Mapear modelos e proteger o domínio:** 03, 04, 17.
- **Dados divergentes entre sistemas:** 11, 10, 16.
- **Banco compartilhado existente:** 05, 04, 15.
- **Integrar com legado:** 14, 04, 05, 12.
- **Substituir ou desligar legado:** 14, 15, 16, 19.
- **Trocar ou adicionar fornecedor:** 17, 07, 16, 08.
- **Terceiro instável ou indisponível:** 08, 06, 09, 18.
- **Crescimento de volume ou necessidade de tempo real:** 13, 10, 09, 02.
- **Revisão de desenho:** 19, 01, 18.

## Bibliografia essencial

- Hohpe e Woolf, *Enterprise Integration Patterns*: https://www.enterpriseintegrationpatterns.com/patterns/messaging/ (estilos, padrões de mensageria, transformação, gerenciamento; tópicos 01, 02, 03, 08, 10, 12, 18, 19).
- Evans, *Domain-Driven Design Reference* (camada anticorrupção, mapa de contexto, linguagem publicada): https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf
- Newman, *Monolith to Microservices* (migração incremental, banco, strangler fig; tópicos 05, 15, 16, 19): https://samnewman.io/books/monolith-to-microservices/
- Nygard, *Release It!* (pontos de integração, estabilidade; tópicos 06, 07, 08, 13, 18; texto não aberto, apoio por resumos): https://pragprog.com/titles/mnee2/release-it-second-edition/
- Beyer et al., *Site Reliability Engineering* (cascata, degradação, alarmes; tópicos 08, 18): https://sre.google/sre-book/addressing-cascading-failures/
- Treynor et al., "The Calculus of Service Availability" (composição de disponibilidade com dependências; tópico 08): https://static.googleusercontent.com/media/sre.google/en//static/pdf/calculus_of.pdf
- Fowler, "Patterns of Legacy Displacement" (costuras, arquitetura transitória, mímico; tópicos 14, 15, 16, 19): https://martinfowler.com/articles/patterns-legacy-displacement/
- Fowler, "Strangler Fig Application": https://martinfowler.com/bliki/StranglerFigApplication.html
- Fowler, "Integration Database": https://martinfowler.com/bliki/IntegrationDatabase.html
- Fowler, "Tolerant Reader": https://martinfowler.com/bliki/TolerantReader.html
- Fowler e Lewis, "Microservices" (pontas inteligentes, dados descentralizados): https://martinfowler.com/articles/microservices.html
- Fowler, "Managing lock-in" (custo de troca vezes probabilidade; tópico 17): https://www.martinfowler.com/articles/oss-lockin.html
- Standard Webhooks, especificação (tópico 09): https://raw.githubusercontent.com/standard-webhooks/standard-webhooks/main/spec/standard-webhooks.md
- Bellotti, *Kill It with Fire* (tópico 14; resumo aberto): https://understandlegacycode.com/blog/key-points-of-kill-it-with-fire
- Kleppmann, *Designing Data-Intensive Applications* (lote, evolução de formato; tópicos 01, 10, 11, 13; texto não aberto).
- Registro completo de fontes: [_pesquisa/fontes/integracao-e-legado.md](../../_pesquisa/fontes/integracao-e-legado.md).
