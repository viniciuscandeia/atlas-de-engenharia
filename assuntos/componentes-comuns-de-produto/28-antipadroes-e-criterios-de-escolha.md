---
assunto: componentes-comuns-de-produto
topico: antipadroes-e-criterios-de-escolha
resumo: "Catálogo de dez antipadrões recorrentes em componentes de produto (busca, arquivos, notificações, importação, relatórios, analytics, saldo, assinatura, suporte), com sintoma, causa e saída sem parar o produto, mais critérios de construir ou comprar e matriz de maturidade por estágio."
quando_ler: "ao decidir a versão inicial de um componente comum de produto, ao diagnosticar um sintoma recorrente em produção ou ao planejar a ordem de amadurecimento dos componentes"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/14-importacao-em-lote, componentes-comuns-de-produto/16-relatorios, componentes-comuns-de-produto/17-eventos-de-analytics-de-produto, componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/25-arquitetura-de-backoffice, componentes-comuns-de-produto/27-correcao-manual-de-dados, integracao-e-legado, decisoes-e-documentacao]
---
# Antipadrões e critérios de escolha em componentes de produto

## Conceitos

**Componente comum de produto** é uma capacidade que quase todo produto acaba precisando e que não diferencia o negócio: armazenar arquivos, buscar, notificar, importar e exportar, gerar relatórios, medir uso, cobrar, dar suporte. Cada um parece simples no primeiro dia e se torna um subsistema com modos de falha próprios. Este tópico sintetiza onde cada um costuma falhar e como decidir o quanto investir em cada estágio. O detalhe técnico de cada componente está nos tópicos irmãos; aqui há só o diagnóstico e a decisão.

**Antipadrão** é uma solução recorrente que parece razoável no início, produz sintomas previsíveis em escala ou ao longo do tempo e tem custo de saída crescente. Todo antipadrão abaixo tem três partes: sintoma observável em produção, causa estrutural e caminho de saída executável com o produto no ar.

**Atalho legítimo versus antipadrão.** Atalho legítimo é uma versão mínima que preserva a possibilidade de evoluir: o custo de trocá-la depois é limitado e conhecido. Antipadrão é o atalho que destrói informação, espalha o acoplamento ou cria dados que não podem ser reconstruídos. Teste prático: "se eu trocar esta solução daqui a um ano, preciso reescrever dados ou apenas código?". Reescrever código é barato; reescrever dados históricos que nunca foram gravados corretamente (saldo, consentimento, eventos) é impossível.

**Quatro custos de uma capacidade presumida** (construção, atraso, carregamento, reparo) explicam por que construir tudo cedo também é erro. A regra de simplicidade só funciona quando o código é fácil de mudar; ela não autoriza descartar decisões que são caras de reverter (formato de identificadores, registro imutável de movimentações, trilha de auditoria).

**Orçamento de inovação.** Cada tecnologia nova ou pouco conhecida consome parte de um orçamento pequeno de atenção operacional da equipe. Gaste-o no que diferencia o produto. Componentes comuns são candidatos a tecnologia consolidada, serviço gerenciado ou compra, salvo quando o componente é o próprio produto.

**Princípio de derivação.** Todo componente tem uma fonte da verdade e cópias derivadas (índice de busca, cache, relatório pré-agregado, tabela de saldo, projeção de estado). A derivada deve poder ser descartada e reconstruída a partir da fonte. Vários antipadrões abaixo são violações dessa regra.

## Regras

1. **DEVE** tratar índice de busca, cache, agregados de relatório e visões derivadas como reconstruíveis a partir da fonte da verdade, com rotina de reconstrução ensaiada. Porque: sem reconstrução, qualquer divergência vira dívida permanente.
2. **DEVE** registrar movimentações financeiras e de consumo como lançamentos imutáveis, e derivar o saldo deles. Porque: saldo como coluna sobrescrita perde o histórico e não permite auditar nem corrigir. Ver [razão contábil](./18-razao-contabil-de-partidas-dobradas.md).
3. **DEVE** manter uma única fonte para o estado da assinatura e para o direito de acesso (entitlement), derivando os demais lugares dela. Porque: cópias editáveis divergem e geram acesso indevido ou cobrança errada. Ver [ciclo de vida de assinaturas](./20-ciclo-de-vida-de-assinaturas.md) e [catálogo e entitlements](./19-catalogo-precos-e-entitlements.md).
4. **DEVE** fazer o conteúdo de arquivos grandes trafegar entre cliente e armazenamento de objetos por URL assinada, de modo que a aplicação só trate metadados e autorização. Porque: arquivo passando pela aplicação consome memória, conexões e banda dos nós que atendem o negócio. Ver [upload direto](./03-upload-direto-e-retomavel.md).
5. **DEVE** disparar notificações a partir de um evento gravado na mesma transação do fato de negócio (padrão de caixa de saída), nunca como chamada de rede dentro da transação. Porque: a chamada externa pode falhar depois do commit, ou ocorrer e sofrer rollback, e o usuário recebe aviso de algo que não aconteceu ou deixa de receber o que aconteceu. Ver [arquitetura de notificações](./10-arquitetura-de-notificacoes.md).
6. **DEVE** tornar toda importação reexecutável com segurança: identificador de lote, chave natural por linha, resultado por linha e política explícita para duplicatas. Porque: importações grandes falham no meio, e sem reexecução segura a única opção é limpar e recomeçar ou duplicar dados. Ver [importação em lote](./14-importacao-em-lote.md).
7. **DEVE** executar relatórios pesados e exportações fora do caminho transacional: em réplica de leitura, em cópia analítica ou em pré-agregação, com limite de linhas, janela de tempo e execução assíncrona. Porque: uma consulta de relatório sem limite compete com o tráfego do produto pelos mesmos recursos. Ver [relatórios](./16-relatorios.md).
8. **DEVE** definir o plano de eventos de analytics antes de instrumentar: nomes, propriedades, dono, objetivo da pergunta de negócio e versão do esquema. Porque: eventos sem plano são inconsistentes e não respondem às perguntas que motivaram a coleta. Ver [eventos de analytics](./17-eventos-de-analytics-de-produto.md).
9. **DEVE** oferecer ao suporte ferramentas com ação nomeada, validada e auditada, em vez de acesso direto ao banco. Porque: o acesso direto contorna regras de negócio, invariantes e trilha de auditoria. Ver [backoffice](./25-arquitetura-de-backoffice.md) e [correção manual de dados](./27-correcao-manual-de-dados.md).
10. **DEVERIA** começar a busca com o recurso de busca textual nativo do banco existente quando o volume e os requisitos de relevância forem pequenos, com a consulta isolada atrás de uma interface própria. Porque: a interface permite trocar o motor depois; adicionar um motor dedicado cedo é custo operacional sem necessidade comprovada.
11. **DEVERIA** classificar cada componente como diferencial, necessário ou commodity antes de decidir construir, comprar ou adotar serviço gerenciado. Porque: só o diferencial justifica o custo contínuo de construir e operar.
12. **DEVERIA** registrar cada decisão de construir ou comprar com os gatilhos de reavaliação (volume, custo, requisito regulatório). Porque: a decisão certa hoje deixa de ser certa quando o contexto muda. Ver [decisões e documentação](../decisoes-e-documentacao/).
13. **DEVERIA** colocar cada componente atrás de uma interface do domínio (porta) e não espalhar o vocabulário do fornecedor pelo código de negócio. Porque: isola a troca futura de motor, provedor ou serviço, que é o caminho de saída de quase todo antipadrão.
14. **EVITAR** busca por correspondência parcial de texto com curinga à esquerda em colunas sem índice adequado. Porque: o custo cresce linearmente com a tabela e não ranqueia por relevância.
15. **EVITAR** migração em um único passo ("big bang") de um componente que guarda dados do usuário. Porque: sem coexistência não há como validar nem voltar atrás; prefira migração em fases (ver "Migração sem parar o produto").
16. **EVITAR** construir internamente componente fiscal ou financeiro regulado (cálculo de impostos, emissão fiscal, coleta de pagamentos) sem time dedicado. Porque: a complexidade de regras que mudam por jurisdição cresce mais rápido que o produto.

## Decisões

### Construir, comprar ou adotar gerenciado

| Se | Faça | Senão |
|---|---|---|
| O componente é o diferencial competitivo do produto | Construa, com time dono e métricas próprias | Continue abaixo |
| Existe serviço gerenciado ou biblioteca madura que cobre mais de 80% do requisito | Adote, atrás de interface própria | Continue abaixo |
| O requisito é regulado ou muda por jurisdição (impostos, fiscal, pagamentos, consentimento) | Compre ou integre serviço especializado e mantenha apenas o modelo de domínio local (razão, estado) | Construa mínimo |
| Volume atual cabe no banco transacional existente com folga de 10 vezes | Versão mínima dentro do banco existente | Introduza componente dedicado |
| O fornecedor guarda dados que você não consegue exportar | Exija exportação completa e esquema documentado antes de adotar | Rejeite |
| O custo mensal do serviço comprado supera o custo de um time pequeno mais operação | Reavalie construir | Mantenha comprado |

### Versão mínima aceitável de cada componente em produto novo

| Componente | Mínimo aceitável | Não aceitável nem no primeiro dia |
|---|---|---|
| Arquivos | Armazenamento de objetos, upload por URL assinada, metadados no banco com dono e tamanho | Arquivo em disco local do nó; arquivo dentro do banco transacional |
| Busca | Busca textual nativa do banco atrás de uma interface, com paginação e limite | Correspondência com curinga em campos grandes sem limite |
| Notificações | Evento gravado na transação, trabalhador que envia, registro de entrega, descadastro funcional | Envio síncrono dentro do caso de uso; sem registro de consentimento |
| Importação | Arquivo validado antes de aplicar, relatório de erros por linha, lote reexecutável | Importar tudo numa transação única sem resultado por linha |
| Exportação | Geração assíncrona, link com expiração | Gerar na requisição HTTP até estourar o tempo |
| Relatórios | Consultas limitadas em réplica ou visão materializada, dono definido | Consulta livre no banco transacional |
| Analytics | Dicionário de eventos de uma página, identificador de usuário e de sessão estáveis | Evento com nome livre disparado de qualquer lugar |
| Cobrança | Razão imutável, identificadores de idempotência, integração a um provedor de pagamento | Saldo em coluna; estado de assinatura em dois lugares |
| Suporte | Visão somente leitura mais ações nomeadas com auditoria | Credencial de escrita no banco de produção compartilhada |

### Ordem de amadurecimento conforme o produto cresce

| Se o sinal for | Amadureça primeiro | Depois |
|---|---|---|
| Dinheiro ou créditos passam pelo produto | Razão e idempotência (dados irrecuperáveis se errados) | Conciliação, reconhecimento de receita |
| Suporte pede acesso ao banco ou há correções manuais frequentes | Backoffice com ações auditadas | Impersonação auditada, ferramentas de correção em massa |
| E-mails transacionais são ignorados ou caem em spam | Entregabilidade e preferências | Canais adicionais (push, SMS, caixa de entrada) |
| Consultas de relatório degradam o produto | Isolar leitura analítica | Pré-agregação e painel autoatendido |
| Usuários reclamam de resultados irrelevantes ou lentos na busca | Medir relevância, depois motor dedicado | Facetas, tolerância a erros, permissões por documento |
| Clientes enviam planilhas grandes | Importação reexecutável e relatório de erros | Mapeamento de colunas e modelos |
| Perguntas de produto sem resposta | Plano de eventos e qualidade dos dados | Experimentos e funis |

Regra de priorização: amadureça antes o componente cujo erro **destrói dados ou dinheiro de forma irrecuperável** (cobrança, consentimento, razão, auditoria), depois o que **bloqueia o crescimento** (busca, relatórios, arquivos), por último o que apenas **melhora a experiência**.

> Nota (posição minoritária): parte da literatura de arquitetura defende começar tudo por um monolito simples e só extrair componentes quando houver dor. Isso vale para código e para infraestrutura; não vale para as decisões que gravam dados (razão, consentimento, identificadores, trilha de auditoria), que precisam estar corretas desde o primeiro registro. A posição dominante adotada aqui separa "adiar infraestrutura" de "adiar corretude do dado".

> Nota (posição minoritária): alguns autores recomendam sempre construir cobrança em casa para evitar dependência de fornecedor. A posição dominante em engenharia de produto é o inverso para o estágio inicial: usar provedor para a coleta e o cálculo regulado, e manter local o modelo de domínio (razão, assinatura, entitlements), que é onde está o custo de saída.

## Catálogo de antipadrões

Cada item: sintoma em produção, causa, saída sem parar o produto.

### A1. Busca por correspondência parcial no banco que não escala

- **Sintomas:** latência da busca sobe com o volume da tabela; consulta de busca aparece entre as mais lentas e mais caras; resultados sem ordem de relevância; não acha variações de palavra, acentos ou erros de digitação; picos de CPU do banco coincidem com uso da busca.
- **Causa:** usar correspondência com curinga (contém) ou expressão regular como se fosse motor de busca. Ela varre toda a tabela, não normaliza texto e não conhece relevância. Ver [fundamentos de busca textual](./06-fundamentos-de-busca-textual.md).
- **Saída:** (1) isole a consulta atrás de uma interface de busca; (2) passe para o recurso de busca textual nativo do banco (índice invertido, análise de idioma) se o volume for moderado; (3) introduza motor dedicado quando faltarem relevância, facetas ou escala, alimentado a partir do banco por saída transacional; (4) rode os dois em paralelo, compare resultados com um conjunto de consultas reais e migre por percentual de tráfego. Veja [relevância e avaliação](./07-relevancia-e-avaliacao-de-busca.md).

### A2. Índice de busca tratado como fonte da verdade

- **Sintomas:** dado removido ainda aparece na busca; dados editados demoram ou nunca aparecem; para "consertar" o resultado alguém edita o índice; reindexar completo é assustador porque ninguém sabe se o índice tem informação que o banco não tem; contagens do índice diferem das do banco.
- **Causa:** escrita no índice sem passar pela fonte, ou ausência de rotina de reconstrução. O índice vira uma segunda base com regras próprias. Ver [sincronização e reindexação](./08-sincronizacao-e-reindexacao-do-indice.md).
- **Saída:** (1) declare o banco transacional como fonte e proíba escrita direta no índice; (2) publique alterações por saída transacional ou captura de mudanças; (3) crie um processo de reindexação completa em índice novo com troca atômica de apontamento (alias); (4) meça a divergência periodicamente e alarme; (5) se havia informação só no índice, migre-a para a fonte antes de reconstruir.

### A3. Arquivo trafegando pela aplicação

- **Sintomas:** nós de aplicação com picos de memória e de conexões durante uploads e downloads; tempos limite em arquivos grandes; um usuário lento ocupa um fio de execução por minutos; custo de banda de saída na camada de aplicação; arquivos binários dentro do banco transacional inflam backups e réplicas.
- **Causa:** a aplicação faz de intermediária do conteúdo em vez de apenas autorizar. Ver [armazenamento](./02-armazenamento-de-arquivos-e-metadados.md) e [upload direto e retomável](./03-upload-direto-e-retomavel.md).
- **Saída:** (1) crie um endpoint que gera URL assinada de curta duração; (2) novos uploads usam o caminho direto, com confirmação ao final e validação assíncrona do conteúdo; (3) migre os arquivos antigos em lote em segundo plano, mantendo o ponteiro no metadado; (4) só então remova o caminho antigo. Mantenha download por URL assinada e entrega por rede de distribuição ([entrega e ciclo de vida](./05-entrega-e-ciclo-de-vida-de-arquivos.md)).

### A4. Notificação disparada dentro da transação de negócio

- **Sintomas:** e-mail enviado de uma operação que falhou e sofreu rollback; operação concluída sem e-mail; transações lentas porque o provedor de e-mail está lento; duplicatas após retentativa da requisição; indisponibilidade de um canal derruba o cadastro, o pedido ou o pagamento.
- **Causa:** acoplamento da operação de negócio a uma chamada de rede externa que não participa da transação. A atomicidade entre banco e canal não existe.
- **Saída:** (1) grave uma intenção de notificação (evento com chave de deduplicação) na mesma transação do fato; (2) um trabalhador lê a tabela de saída e envia com retentativa e backoff; (3) registre estado por tentativa; (4) aplique preferências e consentimento no momento do envio ([preferências](./11-preferencias-e-consentimento-de-notificacoes.md)); (5) migre um caso de uso por vez, mantendo o envio antigo atrás de chave de configuração até validar. Veja [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

### A5. Importação sem reexecução segura

- **Sintomas:** arquivo que falhou na linha 40 mil deixa metade dos registros aplicada; reenviar o arquivo cria duplicatas; o usuário recebe "erro" sem saber qual linha; suporte limpa dados à mão; a importação trava a aplicação por usar uma transação gigante.
- **Causa:** ausência de identidade do lote, de chave natural por linha e de resultado granular. Ver [importação em lote](./14-importacao-em-lote.md).
- **Saída:** (1) separe fases: receber, validar sem efeito, aplicar; (2) dê identificador ao lote e chave de idempotência por linha (por exemplo, chave natural mais hash do lote); (3) aplique em partes pequenas com ponto de retomada; (4) devolva um relatório por linha (criada, atualizada, ignorada, rejeitada com motivo); (5) para reparar importações antigas defeituosas, gere um relatório de duplicatas e uma correção auditada ([correção manual de dados](./27-correcao-manual-de-dados.md)).

### A6. Relatório pesado no banco transacional

- **Sintomas:** lentidão do produto em horários de fechamento ou quando clientes grandes geram relatórios; bloqueios e filas de conexões; consultas com muitas junções e sem limite; pedidos de "só mais um filtro" que reescrevem consultas; exportação em requisição síncrona expirando.
- **Causa:** a mesma base atende leitura analítica e escrita transacional, com padrões de acesso incompatíveis. Ver [relatórios](./16-relatorios.md) e [exportação em lote](./15-exportacao-em-lote.md).
- **Saída:** (1) mova leituras de relatório para réplica de leitura, com tolerância ao atraso declarada ao usuário; (2) pré-agregue o que é pedido sempre; (3) execute relatórios longos de forma assíncrona com notificação de conclusão; (4) imponha limites (período máximo, linhas, concorrência por cliente); (5) quando o volume justificar, alimente uma cópia analítica. Um banco separado para relatórios costuma bastar antes de separar todo o modelo de escrita e de leitura. Ver [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/) e [escalabilidade e performance](../escalabilidade-e-performance/).

### A7. Eventos de analytics sem plano

- **Sintomas:** nomes diferentes para a mesma ação; propriedades ausentes ou com tipos distintos entre plataformas; ninguém confia nos funis; dados com informação pessoal sem base legal; eventos que ninguém consulta ainda custam volume; a pergunta de negócio exige evento que nunca foi coletado e o histórico não existe.
- **Causa:** instrumentação feita ad hoc por quem implementou a funcionalidade, sem dicionário, dono ou revisão. Ver [eventos de analytics](./17-eventos-de-analytics-de-produto.md).
- **Saída:** (1) levante os eventos existentes e agrupe por significado; (2) crie um dicionário com convenção de nomes, propriedades obrigatórias, dono e pergunta que o evento responde; (3) valide esquema na ingestão e rejeite ou marque o inválido; (4) migre cada evento com período de emissão dupla (nome antigo e novo) e remova o antigo; (5) elimine eventos sem consumidor.

### A8. Saldo como coluna mutável

- **Sintomas:** o saldo não bate com a soma do que o cliente fez; corrigir um erro significa alterar o número e perder o motivo; duas operações simultâneas sobrescrevem uma à outra; estorno e disputa não têm onde se apoiar; auditoria e conciliação pedem "de onde veio este valor?" e ninguém sabe.
- **Causa:** guardar o resultado em vez dos fatos. Atualização do tipo "ler, somar, gravar" é também uma condição de corrida. Ver [razão de partidas dobradas](./18-razao-contabil-de-partidas-dobradas.md) e [concorrência e estado](../concorrencia-e-estado/).
- **Saída:** (1) crie a tabela de lançamentos imutáveis (valor, moeda, direção, causa, chave de idempotência, tempo); (2) faça cada operação gravar lançamento e atualizar o saldo derivado na mesma transação; (3) com todas as escritas já nesse caminho, e com a linha da conta bloqueada, insira por conta um lançamento de abertura igual ao saldo atual menos a soma dos lançamentos que já existem, rotulado como migração; (4) reconcilie diariamente saldo derivado versus soma dos lançamentos, e investigue as diferenças; (5) depois de estável, torne a coluna somente leitura e então derive-a por visão. Ver [conciliação](./24-conciliacao-financeira-e-reconhecimento-de-receita.md) e [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).

### A9. Estado de assinatura duplicado e divergente

- **Sintomas:** cliente cancelado que ainda acessa recursos; cliente pagante bloqueado; o provedor de pagamento diz "ativa" e o banco local diz "cancelada"; relatórios de receita recorrente com valores diferentes por fonte; correções manuais que voltam a divergir; regras de acesso copiadas em vários serviços.
- **Causa:** o estado é gravado em vários lugares (aplicação, provedor de cobrança, sistema de CRM, cache de permissões) e cada um é editado por caminhos diferentes. Falta uma máquina de estados única e um papel claro de fonte. Ver [ciclo de vida de assinaturas](./20-ciclo-de-vida-de-assinaturas.md).
- **Saída:** (1) escolha a fonte: o modelo local de assinatura é a fonte do direito; o provedor é a fonte do fato de pagamento, e ambos se ligam por eventos; (2) defina a máquina de estados com transições permitidas e eventos; (3) derive o entitlement dessa máquina, nunca editado à mão; (4) processe eventos do provedor de forma idempotente e com verificação de ordem; (5) execute uma reconciliação periódica que classifique as divergências e corrija pela máquina, não pelo dado. Ver [catálogo, preços e entitlements](./19-catalogo-precos-e-entitlements.md).

### A10. Acesso direto ao banco como ferramenta de suporte

- **Sintomas:** consultas de escrita manuais em produção; correção sem registro de quem fez e por quê; invariantes quebradas (estado sem lançamento, arquivo sem metadado, índice sem fonte); credenciais amplas compartilhadas; erros de `UPDATE` sem filtro; dado pessoal exposto ao suporte sem necessidade; ninguém consegue repetir a correção em outro caso igual.
- **Causa:** o produto não oferece operação para o caso e a equipe resolve no nível mais baixo. O custo de criar a ferramenta parece maior que o do atalho, até o primeiro incidente. Ver [backoffice](./25-arquitetura-de-backoffice.md), [impersonação auditada](./26-impersonacao-auditada.md) e [correção manual](./27-correcao-manual-de-dados.md).
- **Saída:** (1) levante os dez tipos de correção mais frequentes a partir de tickets; (2) transforme cada um em ação nomeada que passa pelas mesmas regras de domínio, com motivo obrigatório, aprovação para ações de risco e registro de auditoria; (3) remova credenciais de escrita individuais e deixe acesso de emergência com prazo e gravação; (4) para dados sensíveis, mascare por padrão; (5) mantenha somente leitura para investigação. Ver [seguranca-por-design](../seguranca-por-design/).

## Matriz de maturidade por componente

Estágios: **E0** improvisado (aceitável só para validar hipótese, com prazo); **E1** mínimo aceitável de produto novo; **E2** produto em crescimento; **E3** escala e conformidade. Avance quando um sinal de passagem aparecer, não por calendário.

| Componente | E0 | E1 | E2 | E3 | Sinal de passagem |
|---|---|---|---|---|---|
| Arquivos | Disco local ou banco | Objetos, URL assinada, metadados | Pipeline pós-upload (varredura, miniaturas), ciclo de vida | Retenção legal, replicação, rede de distribuição, retomada | Arquivos acima de poucos MB; varredura de segurança exigida |
| Busca | Contém com curinga | Busca nativa do banco atrás de interface | Motor dedicado, saída transacional, reindexação | Relevância medida, facetas, permissões por documento | Latência acima do orçamento ou queixas de relevância |
| Notificações | Envio síncrono | Caixa de saída, trabalhador, registro de entrega | Preferências, consentimento, entregabilidade | Multicanal com roteamento, limites de frequência, auditoria | Reclamações de spam ou perda de e-mails |
| Importação | Script manual | Validação, resultado por linha, reexecutável | Mapeamento de colunas, lotes grandes assíncronos | Agendada, via API, com reconciliação | Importação com mais de alguns milhares de linhas |
| Exportação | Na requisição | Assíncrona com link expirável | Formatos, filtros, limites por cliente | Exportação completa de dados com portabilidade e auditoria | Exportações maiores que o tempo limite de requisição |
| Relatórios | Consulta no banco principal | Réplica, limites, dono | Pré-agregação, execução assíncrona | Cópia analítica, catálogo de métricas | Degradação do produto durante relatórios |
| Analytics | Eventos soltos | Dicionário curto, identidade estável | Validação de esquema, consentimento, funis | Governança, qualidade e retenção | Decisão de produto bloqueada por dado não confiável |
| Cobrança | Planilha e gateway direto | Razão imutável, idempotência, provedor | Estados de assinatura, retentativas, faturas, impostos | Uso medido, conciliação, reconhecimento de receita | Mais de um plano, upgrades ou cobrança por uso |
| Suporte | Acesso ao banco | Leitura mais ações nomeadas | Impersonação auditada, aprovações | Segregação de funções, relatórios de auditoria | Suporte pede acesso de escrita com frequência |

Regras de uso da matriz: (a) o estágio de cada componente é independente; (b) nunca passe um componente de E0 direto para E3 sem E1 funcionando, pois o ganho vem de dados corretos; (c) registre o estágio atual e o sinal de passagem na documentação de decisões; (d) um componente em E0 sem prazo explícito é um antipadrão em andamento.

## Migração sem parar o produto

Padrão geral para sair de uma solução improvisada, sem depender da técnica específica de substituição gradual de legado (ver [integracao-e-legado](../integracao-e-legado/)):

1. **Interface primeiro.** Crie a porta do domínio e faça todo o código chamar a porta. Ainda usa a solução antiga.
2. **Implementação nova em sombra.** Grave nos dois caminhos (escrita dupla), com o antigo como oficial. Compare resultados e registre diferenças.
3. **Backfill.** Copie o histórico em lotes idempotentes, com pontos de retomada e limite de taxa para não competir com o tráfego.
4. **Reconciliação.** Meça divergência até chegar a zero ou a diferenças explicadas.
5. **Troca gradual da leitura.** Por percentual, por cliente ou por coorte, com chave de configuração para voltar.
6. **Congelamento do antigo.** Passe-o a somente leitura por um período de segurança.
7. **Remoção.** Apague o caminho antigo e a escrita dupla; registre a decisão.

Cada passo deve ser reversível até o 6. Antipadrões que alteram dados (A8, A9) exigem o passo 4 como critério de saída obrigatório.

## Checklist

**Ao planejar**

- [ ] O componente é diferencial, necessário ou commodity? A decisão de construir ou comprar está registrada com gatilhos de reavaliação.
- [ ] Está definido o estágio-alvo (E1 para produto novo) e o sinal que levará ao próximo.
- [ ] Fonte da verdade declarada para cada dado; derivados têm rotina de reconstrução.
- [ ] Decisões caras de reverter (identificadores, razão, consentimento, auditoria) estão corretas desde o primeiro registro.
- [ ] O componente está atrás de uma interface do domínio, sem vocabulário de fornecedor no código de negócio.
- [ ] Existe caminho de exportação dos dados, se o componente for comprado.
- [ ] Efeitos externos (e-mail, pagamento, indexação) saem por caixa de saída, não dentro da transação.
- [ ] Cargas pesadas (relatório, exportação, importação) têm execução assíncrona, limites e dono.

**Ao revisar**

- [ ] Nenhuma consulta de busca com curinga à esquerda sobre tabela grande de produção.
- [ ] Nenhuma escrita direta no índice, no cache ou no agregado.
- [ ] Nenhum arquivo grande passando pela memória da aplicação.
- [ ] Nenhuma chamada de rede de notificação dentro de transação de negócio.
- [ ] Importação reexecutada com o mesmo arquivo produz o mesmo estado final.
- [ ] Nenhuma coluna de saldo atualizada sem lançamento correspondente.
- [ ] Estado de assinatura e entitlement derivam de uma única máquina de estados.
- [ ] Nenhuma credencial de escrita em produção usada como ferramenta de suporte rotineira.
- [ ] Todo evento de analytics está no dicionário, com dono.
- [ ] Sintomas de produção da tabela de antipadrões foram verificados nos painéis e nos tickets recentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta de busca entre as mais lentas e crescendo com a tabela | A1: interface de busca, motor adequado, migração em paralelo |
| Item removido ainda aparece na busca; editam o índice à mão | A2: fonte única, reindexação com troca atômica, medir divergência |
| Memória e conexões dos nós de aplicação oscilam com uploads | A3: URL assinada, upload direto, migração em lote do legado |
| E-mail de operação que sofreu rollback; operação sem e-mail | A4: caixa de saída transacional, trabalhador com retentativa |
| Reenvio de planilha duplica registros | A5: lote com identidade, chave por linha, resultado por linha |
| Produto lento nos horários de relatório | A6: réplica, pré-agregação, execução assíncrona e limites |
| Mesmo evento com três nomes; funis sem confiança | A7: dicionário, validação de esquema, emissão dupla na migração |
| Saldo não bate com a soma; correções sem motivo registrado | A8: lançamentos imutáveis, saldo derivado, reconciliação diária |
| Assinatura ativa de um lado e cancelada de outro | A9: máquina de estados única, entitlement derivado, reconciliação |
| Atualizações manuais no banco por suporte, sem trilha | A10: ações nomeadas e auditadas, acesso de emergência com prazo |
| Cada posição de GPS gravada no banco transacional, ou cluster de proximidade dedicado sem medição | Índice espacial do banco para cadastro; posição corrente em índice em memória com TTL (ver [31](./31-busca-geoespacial-e-proximidade.md)) |
| Tecnologia nova adotada "porque é melhor" sem custo operacional medido | Orçamento de inovação: alternativa com o que já existe, depois decisão registrada |
| Componente comprado sem como sair | Exigir exportação completa e porta do domínio antes de adotar |
| Tudo construído no estágio máximo antes de haver usuários | Parar em E1 e usar sinais de passagem; evitar custo de atraso e de carregamento |
| Componente em E0 há meses sem prazo | Tratar como dívida com dono e data; planejar migração pela sequência de passos |

## Exemplo agnóstico

Esquema neutro que elimina A8 e A9 juntos: razão imutável com saldo derivado, e assinatura com estado único que gera o entitlement.

```
tabela lancamento
  id                 identificador único
  conta_id           referência
  valor_minimo       inteiro com sinal (menor unidade da moeda)
  moeda              código
  causa              tipo + referência do fato (ex.: fatura:123)
  chave_idempotencia texto único por (conta_id, causa)
  criado_em          instante em UTC
  -- sem UPDATE, sem DELETE; correção = novo lançamento de estorno

tabela saldo_derivado
  conta_id, moeda, valor_minimo, ultimo_lancamento_id
  -- atualizada na mesma transação do lançamento; reconstruível

tabela assinatura
  id, cliente_id, plano_id, estado, periodo_atual_fim, versao
  -- estado ∈ {teste, ativa, em_atraso, cancelada}
  -- transições só por eventos permitidos pela máquina de estados

visão entitlement(cliente_id, recurso)
  derivada de assinatura.estado + plano; sem escrita manual

função registrar(conta, valor, causa, chave):
  iniciar transação
    se existe lancamento com chave: retornar o existente   # idempotente
    inserir lancamento
    atualizar saldo_derivado com bloqueio da linha da conta
    inserir evento_saida("lancamento_registrado", id)      # caixa de saída
  confirmar transação

rotina reconciliar() diária:
  para cada (conta, moeda), lendo soma e saldo no mesmo snapshot:
    soma = SELECT SUM(valor_minimo) FROM lancamento WHERE conta_id = c AND moeda = m
    se soma != saldo_derivado.valor_minimo: alertar e abrir caso de revisão
```

Migração de A8 com o produto no ar: criar `lancamento`; passar **todas** as escritas a usar `registrar` e proibir a escrita direta na coluna antiga; depois, por conta e moeda, com a linha do saldo bloqueada, inserir a abertura no valor `saldo_derivado - SUM(lancamentos)` (causa = "migração"), direto em `lancamento`, sem passar por `registrar`, que somaria o valor ao saldo outra vez; executar `reconciliar` até zero divergências. Conferência: saldo 100, crédito de 10 já por `registrar` (saldo 110, soma 10), abertura de 100, soma 110.

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns: Avoiding the Pitfalls of Database Programming*, sumário por partes (design lógico e físico, consultas, aplicação; inclui o antipadrão de busca por correspondência parcial e o de tipos de arredondamento) — https://pragprog.com/titles/bksqla/sql-antipatterns/ — embasa: A1 (busca por curinga como motor de busca) e a noção de antipadrão com sintoma, causa e saída. Apenas a página da editora foi aberta (lista de capítulos); o conteúdo detalhado dos capítulos não foi lido.
- Michael T. Nygard, *Release It!*, 2ª ed., Parte "Stability Antipatterns" (pontos de integração, falhas em cascata, respostas lentas, conjuntos de resultados sem limite) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: A4 (chamada externa acoplada à operação), A6 (consulta sem limite) e os limites e tempos máximos exigidos. Só a página da editora foi aberta; os capítulos não foram lidos.
- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 1 (confiabilidade e manutenibilidade) e 11–12 (dados derivados, sistemas de registro, integridade) — https://dataintensive.net/ — embasa: princípio de derivação, A2 (índice derivado reconstruível) e A8 (log imutável e estado derivado). (não aberto: citado por conhecimento consolidado; a página oficial aberta só traz a premissa e remete à O'Reilly, que devolveu 403). A regra é confirmada por Fowler (CQRS) abaixo apenas quanto a banco de relatórios e modelos separados.

**Artigos/papers**

- Dan McKinley, "Choose Boring Technology" — https://mcfunley.com/choose-boring-technology — embasa: orçamento de inovação, custo operacional de tecnologia nova, processo de adoção (alternativa existente primeiro; compromisso de migração se substituir algo).

**Blogs**

- Lago Blog, "Why billing systems are a nightmare for engineers" — https://getlago.com/blog/why-billing-systems-are-a-nightmare-for-engineers — embasa: A8, A9, regras de cobrança como domínio de casos de borda (datas, upgrades, uso, impostos, idempotência) e o custo subestimado de construir cobrança internamente. Nota: o autor vende um produto de cobrança; leia o argumento de construir versus comprar com esse viés.
- Martin Fowler, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: quatro custos da capacidade presumida (construção, atraso, carregamento, reparo) e a condição de refatorabilidade para adiar decisões.
- Martin Fowler, "CQRS" — https://martinfowler.com/bliki/CQRS.html — embasa: A6 (banco de relatórios como alternativa mais simples; CQRS só em contexto delimitado e de alta disparidade).
- Martin Fowler, "Database Thaw" — https://martinfowler.com/bliki/DatabaseThaw.html — embasa: banco compartilhado como integração acopla sistemas (A10, A2) e a escolha de armazenamento por necessidade.

**Sites/guias de referência**

- (nenhum aberto neste tópico; o Technology Radar sugerido não foi consultado)
