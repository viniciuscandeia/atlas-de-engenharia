---
assunto: componentes-comuns-de-produto
topico: catalogo-precos-e-entitlements
resumo: "Como modelar produto, plano, preço versionado, descontos, testes e preços legados, e como separar entitlements (o que o cliente pode usar) da cobrança, com verificação rápida e degradação explícita."
quando_ler: "ao modelar o catálogo comercial de um produto, ao mudar preços sem migrar clientes, ao decidir como o código verifica o direito a uma funcionalidade ou ao projetar o que acontece quando a cobrança está fora do ar"
relacionados: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Catálogo de produtos, modelos de preço e entitlements

## Conceitos

**O problema.** Um sistema de cobrança nasce com um ou dois planos e uma tabela de preços. Com o tempo surgem anuais e mensais, várias moedas, complementos, descontos negociados, testes, preços antigos mantidos para clientes antigos e cobrança por uso. Se o código de cobrança e o código do produto leem "nome do plano" diretamente, cada mudança comercial vira mudança de código e migração de dados. O catálogo e a camada de entitlements existem para que **mudança comercial seja mudança de dado**.

**Quatro camadas, quatro perguntas.**

| Camada | Pergunta que responde | Muda por |
|---|---|---|
| Catálogo (produto, plano, preço) | O que vendemos e por quanto? | Decisão comercial, com data de vigência |
| Contrato/assinatura | O que este cliente comprou, sob quais termos? | Compra, mudança de plano, renovação (ver [20](./20-ciclo-de-vida-de-assinaturas.md)) |
| Entitlements | O que este cliente pode usar agora? | Contrato + estado de cobrança + exceções |
| Aplicação | Posso executar esta ação? | Consulta a entitlements; nunca ao plano |

**Vocabulário.**

- **Produto**: algo que o cliente escolhe e que aparece como opção distinta (nome, descrição, categoria fiscal, conjunto de funcionalidades). Regra prática: se duas opções aparecem como linhas diferentes na página de preços, são produtos diferentes; se é a mesma linha cobrada em intervalo ou moeda diferente, são preços diferentes do mesmo produto.
- **Plano**: pacote vendável que combina um ou mais produtos/itens com regras de cobrança (periodicidade, fases). Alguns modelos fundem produto e plano; o essencial é separar "o que é" de "quanto custa".
- **Preço**: valor ou fórmula de cálculo, com moeda, periodicidade, modelo de precificação e vigência. É um **registro imutável de fato comercial**: depois que uma assinatura o usou, não se edita; cria-se outro.
- **Componente de preço**: modelagem clássica de dados em que o preço é uma entidade própria com datas de início e fim, ligada a produto ou característica de produto, e tipada (preço base, desconto, sobretaxa, taxa), podendo variar por região, tipo de cliente ou quantidade. Preços, descontos e taxas são todos "componentes de preço" com o mesmo formato, o que evita casos especiais por tipo.
- **Feature (capacidade)**: unidade de funcionalidade ou limite que o produto expõe ("exportação avançada", "máximo de projetos"). Existe independentemente de qualquer plano.
- **Entitlement**: direito concreto de um cliente a uma feature, com valor (booleano, limite numérico ou nível), origem (plano, complemento, exceção manual, teste) e validade.
- **Preço legado (grandfathering)**: preço vigente para clientes existentes que não está mais disponível para novos clientes.

**Modelos de precificação.** Todos se reduzem a uma função `valor = f(quantidade, preço)`; o catálogo deve guardar o modelo e seus parâmetros como dado, não como código por plano.

| Modelo | Como calcula | Quando serve |
|---|---|---|
| Fixo (tarifa plana) | Um valor por período, independente de uso | Níveis de serviço simples (básico, profissional) |
| Por assento (por unidade) | `quantidade × valor_unitário` | Valor cresce com o número de usuários/licenças |
| Por faixas, modo volume | Toda a quantidade é cobrada pelo valor unitário da faixa em que o total cai | Incentivo a volume; produz descontinuidade (o total pode **diminuir** ao cruzar a faixa) |
| Por faixas, modo escalonado | Cada faixa cobra sua parte; somam-se as faixas | Preço marginal decrescente, sem descontinuidade |
| Pacote | Valor por bloco de N unidades | Unidade natural em lotes |
| Por uso (medido) | Soma do consumo no período × tarifa | Valor acompanha consumo (ver [23](./23-cobranca-por-uso-e-medicao.md)) |
| Híbrido | Base fixa + inclusos + excedente medido, ou assento + uso | Padrão de mercado: previsibilidade para o cliente, captura de valor para o vendedor |

Exemplo numérico das faixas (1–5 unidades a 7,00; 6–10 a 6,50; 11+ a 6,00), quantidade 6: **volume** = 6 × 6,50 = 39,00; **escalonado** = 5 × 7,00 + 1 × 6,50 = 41,50. Uma faixa pode ter valor unitário, valor fixo da faixa ou ambos; defina explicitamente o resultado para quantidade zero.

**Descontos, cupons e códigos.** Separe três conceitos:

- **Cupom/desconto**: regra de redução (percentual ou valor fixo, por moeda), com **duração** (uma vez, N períodos, para sempre), escopo (quais produtos), limites de resgate e data limite para resgatar.
- **Código promocional**: *distribuição* de um cupom (a string que o cliente digita), com restrições próprias (cliente específico, primeira compra, valor mínimo, validade, limite de usos). Vários códigos apontam para um cupom.
- **Desconto aplicado**: instância de um cupom em uma assinatura, item ou fatura. É o registro que a fatura referencia e que sobrevive à exclusão do cupom.

Quando há vários descontos, a **ordem de aplicação** muda o total (20% e depois 5,00 de abatimento difere de 5,00 e depois 20%): a ordem faz parte do modelo.

**Testes (períodos de avaliação).** Um teste é uma **fase** do contrato com preço próprio (zero ou promocional), duração e **comportamento de fim** (passa a um preço definido; sem meio de pagamento: cobrar, cancelar ou pausar). Não é "cupom de 100%" nem flag no cliente. Efeitos: o teste concede entitlements (às vezes de um plano superior ao pago), não conta como receita recorrente e precisa de aviso antes do fim.

**Entitlements como camada separada.** O plano contratado é *uma* das fontes de entitlements. Analogia útil: planos estão para entitlements como papéis estão para permissões. O código do produto pergunta "este cliente tem a capacidade X (e quanto)?"; ele não sabe que existe plano "Pro". Resolvido o direito a partir de várias fontes, a camada entrega uma resposta única. Isto não é autorização por usuário (ver [identidade-e-acesso](../identidade-e-acesso/)) nem quota por tenant com aplicação de limite em tempo real (ver [multi-tenancy](../multi-tenancy/)); aqui o foco é *o que o contrato dá direito*. Também não é feature flag de entrega gradual (ver [entrega-continua](../entrega-continua/)).

**Cobrança diz "pagou"; entitlement diz "pode usar".** Um cliente inadimplente pode manter acesso por carência; um cliente em teste tem acesso sem ter pago; um cliente do plano básico pode ter recebido exceção de suporte. Colapsar isso em "plano ativo?" gera casos especiais espalhados pelo código.

**Onde entram cobrança, assinatura e razão contábil.** O catálogo define preços; a assinatura (ver [20](./20-ciclo-de-vida-de-assinaturas.md)) captura os termos vendidos; o faturamento (ver [21](./21-faturamento-e-documentos-de-cobranca.md)) calcula e emite documentos usando o preço **vigente à época da assinatura/fase**; cada fatura, pagamento, crédito e estorno vira lançamentos de partidas dobradas no razão (ver [18](./18-razao-contabil-de-partidas-dobradas.md)), que é a fonte da verdade financeira. O catálogo nunca é fonte de valores históricos: ele diz o que *é* vendido; o que *foi* cobrado vive em fatura e razão. Valores monetários seguem a representação definida em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).

## Regras

1. **DEVE** separar produto (o que é) de preço (quanto e como cobra). Porque: variações de intervalo, moeda, região e reajuste ocorrem muito mais que mudanças do produto; misturar força clonar produtos a cada variação.
2. **DEVE** tratar o preço como imutável depois do primeiro uso: mudar valor = criar novo preço com vigência e arquivar o antigo. Porque: o preço antigo é o registro de transações passadas e de assinaturas vigentes; editá-lo reprecifica o passado.
3. **DEVE** versionar o catálogo por **data de vigência** (um produto/plano, vários preços ao longo do tempo), não por clonagem de planos ("plano_v2", "plano_novo"). Porque: clonagem fragmenta histórico, relatórios e suporte.
4. **DEVE** fazer cada assinatura referenciar a **versão exata do preço** (ou segmento de cobrança) sob a qual foi vendida. Porque: é isso que permite mudar o preço de novos clientes sem tocar nos existentes, e reprecificar existentes só por decisão explícita.
5. **DEVE** tornar o padrão "manter o preço do cliente existente" e a migração de preço uma **ação explícita com data de efeito** (ex.: na renovação, com aviso). Porque: o padrão inverso gera cobranças retroativas e quebra confiança; uma mudança de preço aplicada a existentes sem data própria também gera cobrança retroativa.
6. **DEVE** guardar o modelo de precificação e seus parâmetros (faixas, modo volume ou escalonado, valores fixos, moedas) como **dados do preço**, avaliados por um único motor de cálculo. Porque: um `if` por plano espalha regra comercial no código.
7. **DEVE** definir explicitamente o comportamento de borda dos modelos por faixa: limites inclusivos/exclusivos, quantidade zero, arredondamento e resultado descontínuo no modo volume. Porque: são a principal fonte de divergência entre o que a tela mostra e o que a fatura cobra.
8. **DEVE** representar moeda e periodicidade como atributos do preço (um produto, N preços), com valor explícito por moeda em vez de conversão em tempo de cobrança. Porque: preço localizado é decisão comercial, e conversão em tempo de cobrança torna a fatura irreprodutível.
9. **DEVE** modelar descontos como **entidade com escopo, duração, ordem e limites**, aplicada à assinatura/item/fatura e referenciada na fatura. Porque: descontos negociados, promoções e retenção compartilham o mesmo formato; casos especiais por tipo se multiplicam sem isso.
10. **DEVE** separar cupom (regra) de código promocional (distribuição) quando houver campanhas. Porque: vários códigos, restrições por cliente e desativação sem apagar descontos já concedidos exigem camadas distintas.
11. **DEVE** modelar teste como fase do contrato com preço, duração e comportamento de fim declarados, não como flag nem como desconto de 100%. Porque: o teste altera entitlements, receita, avisos e o que ocorre sem meio de pagamento.
12. **DEVE** impedir que o código do produto consulte o plano; ele consulta **entitlements por chave de capacidade estável**. Porque: a chave de capacidade sobrevive a renomeações, novos planos e experimentos de preço; o nome do plano não.
13. **DEVE** calcular entitlements a partir de **fontes** (plano/itens do contrato, complementos, testes, exceções com validade) e registrar a origem de cada direito. Porque: suporte precisa responder "por que este cliente tem isto?" e revogar só a fonte certa.
14. **DEVE** permitir **exceções por cliente com início, fim e motivo** (retenção, resolução de suporte, piloto) sem alterar plano nem registro de cobrança. Porque: exceções sem validade viram planos legados informais.
15. **DEVE** tornar a verificação de entitlement local e rápida: leitura de projeção materializada por cliente (cache em memória ou armazenamento próprio), não chamada síncrona ao sistema de cobrança no caminho da requisição. Porque: a cobrança é lenta, externa e pode cair; o produto não pode depender dela por requisição.
16. **DEVE** atualizar a projeção por eventos de mudança do contrato/cobrança (idempotentes, com versão ou carimbo), com **reconciliação periódica** contra a fonte. Porque: eventos se perdem ou chegam fora de ordem; sem reconciliação o acesso fica obsoleto (ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)).
17. **DEVE** definir, **por capacidade**, a política quando a projeção estiver indisponível ou desatualizada além de um limite: usar o último estado conhecido (leitura, baixo risco), negar (ação irreversível ou cara) ou conceder com registro (tolerância temporária). Porque: negar tudo bloqueia clientes pagantes; liberar tudo concede o que não foi comprado; a escolha certa depende da capacidade (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)).
18. **DEVE** testar a política de degradação antes da falha (simular indisponibilidade da fonte). Porque: uma política não exercitada falha de forma imprevisível.
19. **DEVERIA** incluir no catálogo um estado de disponibilidade por plano (vendável, só renovação, descontinuado) em vez de apagar planos. Porque: "só renovação" mantém o legado sem exibi-lo a novos clientes.
20. **DEVERIA** definir regras de migração de preço por assinatura: sem mudança, aumento percentual, ou preço de catálogo vigente, aplicadas na renovação. Porque: leva clientes a preços atuais sem editar registro a registro e com data previsível.
21. **DEVERIA** ter um registro consultável de clientes em preços/planos legados (quantos, quanto custam em receita diferencial, quando migram). Porque: legado sem dono vira custo oculto de suporte e de código.
22. **DEVERIA** tratar mudança de catálogo como implantação: ambiente de teste, comparação com produção, aprovação e reversão. Porque: um preço errado afeta faturas reais.
23. **DEVERIA** versionar o **mapeamento capacidade → plano** e aplicar mudanças a assinaturas existentes na próxima renovação, salvo decisão contrária. Porque: adicionar ou retirar capacidade de um plano no meio do ciclo altera o que foi vendido.
24. **EVITAR** guardar o valor monetário final no registro do cliente ou da assinatura sem referência ao preço de origem. Porque: perde-se a ligação com o catálogo e a capacidade de migrar ou auditar.
25. **EVITAR** `if (plano == "x")` em qualquer camada do produto. Porque: acopla engenharia a cada decisão comercial.
26. **EVITAR** usar cupom de 100% como "teste gratuito" ou "cliente gratuito". Porque: confunde receita, métricas e entitlements e depende da duração do cupom.
27. **EVITAR** tornar entitlements um espelho do estado de pagamento instantâneo (primeira falha de cartão = perda de acesso). Porque: a política de inadimplência e carência pertence ao ciclo de cobrança (ver [22](./22-coleta-de-pagamentos-e-inadimplencia.md)); a camada de entitlements só aplica o estado resultante.
28. **EVITAR** modelar preço negociado individual como plano novo no catálogo público. Porque: polui o catálogo; use preço dedicado ao cliente (com vigência) ou desconto aplicado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mesma oferta, intervalo ou moeda diferente | Um produto, vários preços | Produtos distintos se nome, funcionalidades ou categoria fiscal diferem |
| Vai mudar o valor de um plano | Novo preço com vigência futura; arquivar o antigo; assinaturas existentes seguem no preço antigo | Nunca editar o valor do preço em uso |
| Reajuste deve alcançar clientes existentes | Ação explícita com data de efeito, aviso e regra (percentual ou catálogo vigente) na renovação | Manter o preço antigo por padrão |
| Preço baixa com a quantidade e o total não pode cair ao cruzar faixa | Modo escalonado | Modo volume (aceitando a descontinuidade) quando o desconto de volume sobre o total é intencional |
| Valor cresce por usuário | Por assento, com quantidade na assinatura | Fixo, se o limite de usuários for só um limite de uso (entitlement) |
| Valor segue consumo mensurável | Preço medido (ver [23](./23-cobranca-por-uso-e-medicao.md)) | Híbrido (base + excedente) se o cliente exige previsibilidade |
| Desconto ocorre por campanha com código | Cupom + códigos promocionais com restrições | Desconto direto na assinatura se negociado |
| Desconto deve durar um número de períodos | Cupom com duração repetida ou fase com preço próprio | "Uma vez" para primeira fatura |
| Oferecer experiência de plano superior por tempo limitado | Entitlement de origem "teste" com validade, preço do plano base mantido | Fase de teste com preço promocional se o preço também muda |
| Teste sem meio de pagamento | Declarar o fim: cobrar, cancelar ou pausar | Exigir meio de pagamento na entrada |
| Capacidade é booleana | Entitlement booleano por chave | Entitlement numérico com valor-limite (a *aplicação* do limite é de [multi-tenancy](../multi-tenancy/)) |
| Cliente tem exceção de suporte | Fonte "exceção" com validade e motivo | Criar plano sob medida só se for virar oferta |
| Cobrança indisponível ou projeção obsoleta | Política por capacidade: último estado conhecido para leitura; negar para ação irreversível ou cara; conceder com registro dentro de tolerância definida | Nunca decidir com chamada síncrona à cobrança |
| Precisa de resposta de entitlement em milissegundos | Projeção materializada por cliente com cache local e invalidação por evento | Chamada ao serviço de entitlements com cache curto se a projeção local for inviável |
| Número de capacidades por cliente é grande | Entregar sob demanda por chave (consulta indexada) | Incluir lista completa no token de sessão só se pequena e com expiração curta |
| Há conjunto alto de clientes legados | Estado "só renovação" + regra de migração na renovação + registro de legado | Migração em lote só com aviso e data comunicados |
| Catálogo inicial simples (poucos planos, moeda única) | Manter o modelo completo de preços versionados, mas implementar o mínimo | Adotar fornecedor de cobrança com catálogo pronto se o negócio não for cobrar (build vs buy em [28](./28-antipadroes-e-criterios-de-escolha.md)) |

> Nota (posição minoritária): parte da literatura de cobrança sugere que, para aumentar preço de legados, convém tratar a migração como mudança de plano explícita (o cliente "troca" de plano) em vez de reprecificar a assinatura no lugar. A posição dominante, adotada aqui, é preferir regra de migração na renovação com data de efeito, porque mantém o histórico no mesmo contrato; trocar de plano é aceitável quando a mudança também altera capacidades.

> Nota (posição minoritária): alguns modelos de catálogo mantêm a versão do catálogo inteira (arquivo de catálogo com data de vigência) em vez de versão por preço. É equivalente na prática, mas obriga cada assinatura a resolver a versão vigente à sua data de início; prefira o que permitir consultar o preço de uma assinatura sem reconstruir o catálogo histórico.

## Checklist

**Ao planejar**

- [ ] Produto, plano e preço são entidades distintas, com chaves estáveis e legíveis por humanos.
- [ ] O preço tem vigência, moeda, periodicidade, modelo de cálculo e parâmetros como dado.
- [ ] Mudança de preço cria novo preço; a assinatura guarda a referência à versão vendida.
- [ ] Existe regra explícita de migração de legados (data de efeito, aviso, tipo de reajuste).
- [ ] Cupom, código, desconto aplicado, ordem e duração estão modelados.
- [ ] Teste é uma fase com preço, duração e fim declarado.
- [ ] Há lista de capacidades com chaves estáveis, tipo (booleano, limite, nível) e dono.
- [ ] Fontes de entitlement (plano, complemento, teste, exceção) e a regra de composição estão definidas.
- [ ] Política de degradação por capacidade está escrita (último estado, negar, conceder com registro) e tem limite de obsolescência.
- [ ] O caminho de verificação não faz chamada síncrona à cobrança.
- [ ] Fluxo eventos → projeção tem idempotência e reconciliação periódica.
- [ ] Ligação com razão contábil e fatura está desenhada: o que o catálogo fornece e o que vem do histórico.

**Ao revisar**

- [ ] Nenhum `if` por nome de plano no código do produto.
- [ ] Nenhuma edição de valor em preço já usado.
- [ ] Faturas de assinaturas existentes não mudam após publicar novo preço (teste de regressão).
- [ ] Modo volume versus escalonado, quantidade zero e limites de faixa têm testes numéricos.
- [ ] Arredondamento e moeda seguem a representação monetária do sistema.
- [ ] Cupom excluído ou código desativado não remove descontos já concedidos.
- [ ] Cada entitlement mostra origem, validade e quem o concedeu.
- [ ] Simulação de indisponibilidade da cobrança comprova a política de degradação.
- [ ] Planos descontinuados continuam resolvíveis para assinaturas vigentes e relatórios.
- [ ] Mudança de capacidade em um plano tem data de efeito para existentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Planos "pro_v2", "pro_2024", "pro_novo" no catálogo | Um plano, preços com vigência; plano antigo em "só renovação" |
| Mudança de preço gerou cobrança retroativa em clientes antigos | Assinatura referencia a versão do preço; reajuste só por ação com data de efeito |
| `if (plano == "pro")` ou lista de planos em constantes no código | Chaves de capacidade e consulta a entitlements |
| Preço editado no lugar "porque ninguém usava" | Imutabilidade após uso; arquivar e criar novo |
| Valor da fatura difere do valor mostrado na tela de preços | Um motor de cálculo único, testes de faixas, mesma versão de preço |
| Total diminui ao subir a quantidade e o cliente reclama | Documentar modo volume ou migrar para escalonado |
| "Teste gratuito" implementado como cupom 100% sem fim | Fase de teste com comportamento de fim e entitlements próprios |
| Suporte concede acesso alterando o plano do cliente | Exceção com validade, motivo e fonte separada |
| Acesso cai porque o sistema de cobrança ficou lento | Projeção local, política de degradação, sem chamada síncrona |
| Acesso continua após cancelamento por dias e ninguém sabe por quê | Origem de cada entitlement; evento de revogação; reconciliação |
| Todos os clientes liberados durante falha (fail-open geral) | Política por capacidade; ações irreversíveis negam |
| Clientes legados espalhados em planilhas e notas | Registro consultável e regra de migração |
| Desconto aplicado como valor negativo solto na fatura sem rastro | Desconto aplicado com referência ao cupom, motivo e escopo |
| Moeda convertida na hora da cobrança por taxa do dia | Preço por moeda como dado de catálogo |
| Plano sob medida por cliente poluindo o catálogo público | Preço dedicado ao cliente com vigência ou desconto aplicado |
| Mudança de capacidades de um plano altera clientes no meio do ciclo | Mapeamento versionado, efeito na renovação |

## Exemplo agnóstico

Esquema neutro (SQL padrão, simplificado). Valores monetários em unidade menor inteira.

```sql
-- O que se vende
CREATE TABLE produto (
  produto_id     TEXT PRIMARY KEY,         -- chave estável, ex.: 'analytics-pro'
  nome           TEXT NOT NULL,
  categoria_fiscal TEXT NOT NULL,
  disponibilidade TEXT NOT NULL            -- 'vendavel' | 'so_renovacao' | 'descontinuado'
);

-- Quanto custa: registro imutável após uso
CREATE TABLE preco (
  preco_id       TEXT PRIMARY KEY,
  produto_id     TEXT NOT NULL REFERENCES produto,
  moeda          CHAR(3) NOT NULL,
  periodicidade  TEXT NOT NULL,            -- 'mensal' | 'anual' | 'unico'
  modelo         TEXT NOT NULL,            -- 'fixo' | 'unitario' | 'faixas_volume' | 'faixas_escalonado' | 'medido'
  vigente_de     TIMESTAMP NOT NULL,
  vigente_ate    TIMESTAMP,                -- nulo = em aberto para novas vendas
  arquivado      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE preco_faixa (
  preco_id       TEXT REFERENCES preco,
  ordem          INT NOT NULL,             -- 1, 2, 3...
  ate_quantidade BIGINT,                   -- nulo = sem limite; só na última faixa
  valor_unitario BIGINT,                   -- unidade menor da moeda
  valor_fixo     BIGINT,                   -- opcional
  PRIMARY KEY (preco_id, ordem)
);

-- Capacidades e mapeamento versionado
CREATE TABLE capacidade (
  chave          TEXT PRIMARY KEY,         -- 'exportacao-avancada', 'max-projetos'
  tipo           TEXT NOT NULL             -- 'booleano' | 'limite' | 'nivel'
);
CREATE TABLE produto_capacidade (
  produto_id     TEXT REFERENCES produto,
  chave          TEXT REFERENCES capacidade,
  valor          TEXT,                     -- ex.: '50' para limite
  vigente_de     TIMESTAMP NOT NULL,
  PRIMARY KEY (produto_id, chave, vigente_de)
);

-- Desconto como entidade própria
CREATE TABLE cupom (
  cupom_id       TEXT PRIMARY KEY,
  percentual     NUMERIC(5,2),             -- ou valor fixo por moeda em tabela filha
  duracao_tipo   TEXT NOT NULL,            -- 'uma_vez' | 'n_periodos' | 'sempre'
  duracao_n      INT,
  resgatar_ate   TIMESTAMP,
  max_resgates   INT
);
CREATE TABLE desconto_aplicado (
  desconto_id    TEXT PRIMARY KEY,
  assinatura_id  TEXT NOT NULL,
  cupom_id       TEXT NOT NULL REFERENCES cupom,
  ordem          INT NOT NULL,             -- ordem de aplicação
  inicio         TIMESTAMP NOT NULL
);

-- A assinatura aponta para a VERSÃO vendida do preço
CREATE TABLE item_assinatura (
  assinatura_id  TEXT,
  preco_id       TEXT NOT NULL REFERENCES preco,   -- nunca o "preço atual do produto"
  quantidade     BIGINT NOT NULL,
  fase           TEXT NOT NULL,            -- 'teste' | 'regular'
  regra_migracao TEXT NOT NULL DEFAULT 'sem_mudanca',  -- 'sem_mudanca' | 'percentual' | 'catalogo_vigente'
  PRIMARY KEY (assinatura_id, preco_id)
);

-- Entitlements: projeção materializada, lida no caminho quente
CREATE TABLE entitlement (
  cliente_id     TEXT NOT NULL,
  chave          TEXT NOT NULL REFERENCES capacidade,
  valor          TEXT,
  origem         TEXT NOT NULL,            -- 'plano' | 'complemento' | 'teste' | 'excecao'
  origem_ref     TEXT,                     -- assinatura, teste ou ticket de suporte
  valido_de      TIMESTAMP NOT NULL,
  valido_ate     TIMESTAMP,
  versao         BIGINT NOT NULL,          -- ordena eventos; descarta antigos
  PRIMARY KEY (cliente_id, chave, origem, origem_ref)
);
```

Cálculo por faixas (pseudocódigo):

```text
funcao cobrar_faixas(preco, quantidade):
    se preco.modelo == 'faixas_volume':
        faixa = primeira faixa com quantidade <= faixa.ate (ou faixa sem limite)
        retorna quantidade * faixa.valor_unitario + (faixa.valor_fixo ou 0)
    se preco.modelo == 'faixas_escalonado':
        total = 0; restante = quantidade; piso = 0
        para cada faixa em ordem:
            qtd_na_faixa = min(restante, faixa.ate - piso)   // faixa sem limite: restante
            total += qtd_na_faixa * faixa.valor_unitario
            se qtd_na_faixa > 0 ou quantidade == 0: total += faixa.valor_fixo ou 0  // regra de zero: documentar
            restante -= qtd_na_faixa; piso = faixa.ate
            se restante == 0: pare
        retorna total
-- teste: faixas 1-5=700, 6-10=650, 11+=600
--   quantidade 6  -> volume 3900 ; escalonado 4150
```

Resolução de entitlement (caminho quente):

```text
funcao pode_usar(cliente_id, chave, agora):
    linhas = projecao.ler(cliente_id, chave)           // local, sem rede para a cobrança
    validas = filtrar(linhas, valido_de <= agora e (valido_ate nulo ou > agora))
    // antes de confiar nas linhas: a revogação pode ter se perdido
    se projecao.idade(cliente_id) > LIMITE_OBSOLESCENCIA[chave]:   // idade = desde a última confirmação com a fonte
        retorna politica_degradacao[chave](validas)    // 'ultimo_estado' usa as linhas; 'negar' as ignora;
                                                       // 'conceder_e_registrar'
    se validas nao vazia:
        retorna combinar(validas)                      // ex.: booleano = OR; limite = maior valor
    retorna NEGADO

// atualização
ao receber evento de contrato(cliente_id, estado, versao):
    se versao <= projecao.versao(cliente_id): descartar            // idempotência/ordem
    recalcular entitlements por fonte; gravar com a nova versao
job reconciliacao(): para cada cliente, em ciclo menor que o menor LIMITE_OBSOLESCENCIA:
    comparar com a fonte, corrigir e renovar o instante de confirmação
```

Migração de preço por regra na renovação:

```text
na renovacao(assinatura):
    para cada item:
        conforme item.regra_migracao:
            'sem_mudanca'      -> manter item.preco_id
            'percentual'(p)    -> criar/selecionar preco com valor*(1+p) para o mesmo produto e vigência atual
            'catalogo_vigente' -> trocar item.preco_id pelo preco vigente do produto na moeda e periodicidade
    emitir aviso ao cliente N dias antes, com data de efeito e valor novo
```

## Referências

**Livros**

- Madhavan Ramanujam e Georg Tacke, *Monetizing Innovation: How Smart Companies Design the Product Around the Price*, capítulos sobre estrutura de preço, pacotes/níveis, modelos de receita e mudança de preço — https://www.shortform.com/pdf/monetizing-innovation-pdf-madhavan-ramanujam-georg-tacke (resumo detalhado de terceiros; texto do livro não aberto) — embasa: pacotes em níveis, modelos de receita (assinatura, uso, freemium), planejar aumentos de preço e evitar cortes reativos.
- Len Silverston, *The Data Model Resource Book, Volume 1*, capítulo 3 (Products, subseção Product Pricing) e capítulo 4 (Agreements) — https://books.wiley.com/authors/len-silverston/vol-1-book (página da editora aberta; sem sumário do capítulo) (não aberto: citado por conhecimento consolidado) — embasa: preço como componente de preço com vigência e subtipos (preço base, desconto, sobretaxa) ligado a produto ou característica; preço de acordo; confirmado em conceito pelas fontes abertas de preço com vigência (Zuora, Kill Bill).

**Artigos/papers**

- Zuora, *SaaS Pricing Iteration: Managing Legacy Plans, Grandfathering, and Migrations* — https://www.zuora.com/guides/saas-pricing-iteration-versioning — embasa: não clonar produtos, versionar preço por data, grandfathering por disponibilidade, migração na renovação com três regras, tratar mudança de catálogo como implantação.
- Solvimon, *Entitlements* (glossário técnico) — https://www.solvimon.com/glossary/entitlements — embasa: serviço de entitlements como fonte única de resposta, cobrança versus acesso, fases (teste, regular, inadimplente), exceções com validade, legado como registro, fail-open versus fail-closed por funcionalidade e política de fallback testada.

**Blogs**

- Lago, *Why billing systems are a nightmare for engineers* — https://getlago.com/blog/why-billing-systems-are-a-nightmare-for-engineers — embasa: híbrido como padrão de mercado, complexidade de mudança de plano no meio do ciclo, proration e alinhamento de ciclos, idempotência no reprocessamento de eventos de uso.
- WorkOS, *Entitlements* — https://workos.com/blog/entitlements — embasa: planos como papéis e entitlements como permissões, gatear por entitlement e não por nome de plano, sincronização rápida por eventos e riscos de atualizações perdidas.
- Kill Bill, lista de usuários, *Catalog price changes causes retroactive charges* — https://groups.google.com/g/killbilling-users/c/dERiH_XIgB4 — embasa: padrão de grandfathering e causa de cobrança retroativa quando o catálogo perde as versões antigas.

**Sites/guias de referência**

- Kill Bill, documentação de assinaturas e catálogo — https://docs.killbill.io/latest/userguide_subscription.html — embasa: produto, plano, fases (teste, desconto, prazo fixo, perpétua), listas de preço, versionamento por data de vigência, data de efeito para assinaturas existentes.
- Stripe, *Como funcionam produtos e preços* — https://docs.stripe.com/products-prices/how-products-and-prices-work.md — embasa: produto versus preço, preço imutável com arquivamento, preço multimoeda, regra "linha diferente na página de preços = produto diferente".
- Stripe, *Estabeleça preços escalonados* — https://docs.stripe.com/subscriptions/pricing-models/tiered-pricing.md — embasa: modos volume versus escalonado, exemplos numéricos, valor fixo por faixa e comportamento em quantidade zero.
- Stripe, *Modelos de preços recorrentes* — https://docs.stripe.com/products-prices/pricing-models — embasa: fixo, por assento, por faixas e por uso como famílias de modelo.
- Stripe, *Cupons e códigos promocionais* — https://docs.stripe.com/billing/subscriptions/coupons.md — embasa: cupom versus código promocional versus desconto aplicado, duração, limites de resgate, ordem de descontos acumulados, exclusão sem remover descontos concedidos.
- Stripe, *Configure ofertas de teste em assinaturas* — https://docs.stripe.com/billing/subscriptions/trials.md — embasa: teste como fase com preço, duração e comportamento de fim, ação sem meio de pagamento (cobrar, cancelar, pausar), aviso antes do fim.
- Stripe, *Entitlements* — https://docs.stripe.com/billing/entitlements.md?dashboard-or-api=api — embasa: feature desacoplada de produto, chave de busca estável, resumo de entitlements ativos atualizado por evento, recomendação de persistir entitlements localmente, reconciliação após falha de entrega de evento.
