---
assunto: custo-e-eficiencia
topico: custo-de-armazenamento-e-de-dados
resumo: "Economia dos dados em repouso e em uso: classes de armazenamento, transição automática, compressão, codificação por apagamento, multiplicadores de cópia, cobrança por volume lido e crescimento ilimitado."
quando_ler: "ao escolher onde e como guardar dados, ao projetar réplicas, índices, backups e instantâneos, ao desenhar consultas cobradas por volume lido ou ao estimar o custo de dados daqui a 12 meses"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/13-custo-de-rede-e-transferencia-de-dados, custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados, custo-e-eficiencia/16-desperdicio-de-recursos, banco-de-dados/09-indices, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, ciclo-de-vida-dos-dados]
---
# Custo de armazenamento e de dados

## Conceitos

**O custo de um dado não é o preço por unidade armazenada.** É a soma de quatro componentes, e otimizar só o primeiro costuma piorar os outros:

| Componente | O que cobra | Cresce com |
|---|---|---|
| Capacidade em repouso | unidade armazenada × tempo, ponderada pela classe | volume total, número de cópias, tempo de permanência |
| Operações | número de requisições (leitura, escrita, listagem, transição) | quantidade de objetos pequenos, frequência de acesso |
| Recuperação | volume lido de classes frias, restauração, consulta cobrada por volume varrido | acessos a dados classificados como "raros" |
| Capacidade provisionada | vazão e operações por segundo reservadas, nós de banco, memória | pico de carga, folga mantida, número de réplicas |

**Classes de armazenamento** formam um espectro: quanto mais frio, menor o preço por unidade em repouso e maiores o preço de recuperação, a latência de acesso, a permanência mínima cobrada e o tamanho mínimo faturável. A classe fria só vence quando o dado é lido raramente e fica tempo suficiente. Cada classe tem um **ponto de equilíbrio**: acessos por período acima do qual a classe "barata" sai mais cara que a "cara".

**Temperatura do dado** é a frequência de acesso como função da idade. Na maioria dos sistemas a taxa de leitura cai por ordens de grandeza nas primeiras semanas após a criação, enquanto o volume acumulado só cresce. Resultado: a maior parte dos bytes é fria, e a maior parte dos acessos é quente. Esse descompasso é a oportunidade de custo.

**Fator de replicação efetivo** é a razão entre bytes físicos gravados e bytes lógicos úteis. Réplicas, paridade, índices, cópias de backup, instantâneos retidos e dados em várias regiões multiplicam o fator. Codificação por apagamento reduz o fator de redundância (ex.: 10 blocos de dados + 4 de paridade = 1,4x) frente à replicação completa (3 cópias = 3x), ao custo de mais cálculo, mais tráfego na reconstrução e maior latência de leitura sob falha.

**Modelos de cobrança por volume lido** (consulta cobrada pelos bytes varridos, e não pelo resultado) transferem o custo da infraestrutura para cada consulta. O custo passa a depender do que o código pede, não do que está provisionado. Por isso o controle é de projeto e de governança de consultas, não de dimensionamento.

**Crescimento ilimitado** é o direcionador dominante: dado que só entra e nunca sai gera custo composto (capacidade, cópias, índices, backups e tempo de varredura crescem juntos). A política de retenção como requisito pertence a [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); aqui trata-se do mecanismo econômico e de como projetar o sistema para que descartar, resumir e esfriar dados seja barato.

## Regras

1. **DEVE** inventariar os dados por volume, taxa de crescimento, idade e padrão de acesso antes de escolher classe ou formato. Porque: sem medir acesso por faixa de idade, qualquer decisão de camada é palpite.
2. **DEVE** classificar cada conjunto de dados em quente, morno, frio ou arquivo pelo padrão de acesso medido, e atribuir um dono de custo. Porque: custo sem dono não tem quem decida esfriar ou descartar.
3. **DEVE** calcular o ponto de equilíbrio de cada transição (preço em repouso evitado × custo de recuperação, de operação de transição e de permanência mínima) antes de automatizá-la. Porque: classes frias penalizam leituras, remoções antecipadas e objetos pequenos.
4. **DEVE** automatizar a transição entre classes por regra (idade, último acesso ou camada automática por monitoramento), nunca por rotina manual. Porque: processo manual não escala com o crescimento e falha silenciosamente.
5. **DEVE** simular em modo de teste (sem efeito) qualquer regra de transição ou expurgo em massa e conferir quantidade, volume e custo projetado de operações antes de ativá-la. Porque: uma regra ampla demais gera custo de operações, de recuperação ou de remoção antecipada maior que a economia.
6. **DEVE** respeitar a permanência mínima e o tamanho mínimo faturável de cada classe ao desenhar a trilha de transições. Porque: mover antes do mínimo cobra o restante do período, e objetos menores que o mínimo pagam como se tivessem o mínimo.
7. **DEVE** agregar objetos pequenos em objetos maiores (lotes, arquivos compactados, segmentos) antes de enviá-los a classes frias. Porque: cobrança por operação e sobrecarga de metadados por objeto superam a economia de capacidade em objetos pequenos.
8. **DEVE** expressar o custo de dados como fator de multiplicação explícito (bytes físicos / bytes lógicos) na estimativa de cada sistema. Porque: réplicas, índices, backups e instantâneos são o gasto escondido mais comum.
9. **DEVE** definir expiração por padrão em dados derivados e temporários (resultados intermediários, caches, exportações, ambientes de teste). Antes de expirar ou apagar qualquer dado, consultar o ponto central de suspensões de descarte e o piso de retenção da classe do dado; sem resposta, não apagar (ver [retenção](../ciclo-de-vida-dos-dados/03-politica-de-retencao.md) e [suspensão de descarte](../ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte.md)). Porque: o que é recriável não deve ser retido para sempre, e o que está sob obrigação ou litígio não pode sair por regra de custo.
10. **DEVE** impor teto de bytes lidos por consulta, cota por usuário ou projeto e estimativa prévia (simulação sem execução) em qualquer motor cobrado por volume varrido. Porque: uma consulta mal escrita pode custar mais que um mês de armazenamento.
11. **DEVE** particionar e ordenar fisicamente dados varridos por consulta pelas colunas de filtro mais comuns, e selecionar só as colunas necessárias. Porque: em cobrança por volume varrido, poda de partição e leitura colunar reduzem diretamente o custo (ver [banco-de-dados/16-particionamento](../banco-de-dados/16-particionamento.md) e [banco-de-dados/21-oltp-olap-e-armazenamento-colunar](../banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md)).
12. **DEVERIA** usar formato colunar compactado para dados analíticos lidos por coluna e formato por linha para escrita intensa e leitura de registros inteiros. Porque: o formato determina quanto se lê por consulta e quanto se comprime.
13. **DEVERIA** aplicar compressão onde o dado é escrito uma vez e lido raramente, e medir o custo de CPU na leitura antes de comprimir dados quentes. Porque: compressão troca capacidade por processamento, e o troco só compensa no frio.
14. **DEVERIA** usar codificação por apagamento (ou equivalente) para dados mornos, imutáveis e volumosos, mantendo replicação completa só no quente. Porque: o fator de redundância cai de cerca de 3x para cerca de 1,4x a 2,1x, ao custo de latência maior e reconstrução mais pesada.
15. **DEVERIA** usar backup incremental, compressão de backup, retenção escalonada e camada fria para backups antigos. Porque: backup completo diário retido por muito tempo é crescimento linear garantido (a estratégia de backup em si está em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)).
16. **DEVERIA** limitar a janela de retenção de versões, histórico e instantâneos ao necessário para os cenários de perda da estratégia de backup (ver [ciclo-de-vida-dos-dados/10](../ciclo-de-vida-dos-dados/10-estrategia-de-backup.md)). Porque: bancos e armazenamentos com histórico cobram o dado substituído até o fim da janela, e reescritas frequentes multiplicam essa retenção.
17. **DEVERIA** deduplicar onde há redundância comprovada (imagens de máquina, backups, conteúdo repetido por tenant) e medir o ganho real antes de adotar. Porque: deduplicação tem custo de cálculo e de índice, e o ganho depende do dado.
18. **DEVERIA** manter registro de índices, réplicas e visões materializadas com o benefício que cada um paga (consulta que acelera, requisito de disponibilidade que atende). Porque: índice sem consulta e réplica sem requisito são custo permanente sem retorno (ver [banco-de-dados/09-indices](../banco-de-dados/09-indices.md) e [banco-de-dados/17-replicacao-e-replicas-de-leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md)).
19. **DEVERIA** guardar dados de alto volume e baixa estrutura (arquivos binários, logs brutos, eventos) em armazenamento de objetos ou de arquivos, e não em banco transacional. Porque: o preço por unidade de capacidade de banco gerenciado é muito superior, e o dado ocupa também cópias, índices e backups do banco.
20. **DEVERIA** resumir dados de alto volume e baixo valor individual (métricas, logs, eventos) em agregados após uma janela, mantendo o bruto só pelo tempo de utilidade. Porque: a resolução fina perde valor depressa e o custo dela não.
21. **DEVERIA** dimensionar capacidade provisionada de vazão e de operações por segundo pela carga medida com margem definida, e preferir modo sob demanda quando o padrão é imprevisível. Porque: capacidade reservada que não se usa é paga integralmente (ver [02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md) e [09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md)).
22. **DEVERIA** projetar a exclusão como caminho de primeira classe (chave de partição por tempo, exclusão por descarte de partição inteira, criptografia por registro com descarte de chave). Porque: apagar linha a linha em dados volumosos custa operações, locks e reescrita.
23. **DEVERIA** incluir o custo de dados por unidade de negócio (custo por cliente, por transação, por GB útil) nas métricas do sistema ([04](./04-economia-unitaria.md)). Porque: custo total crescendo é aceitável se o custo unitário cai; crescendo mais que a receita, não.
24. **EVITAR** transicionar para classe fria dados que ainda serão lidos com frequência, ou cuja leitura é imprevisível, sem camada automática por acesso. Porque: a tarifa de recuperação por unidade lida pode superar a economia em repouso.
25. **EVITAR** réplicas e cópias multirregião por padrão. Porque: cada região adicional replica capacidade, operações e transferência entre regiões ([13](./13-custo-de-rede-e-transferencia-de-dados.md)); use só onde o requisito de disponibilidade ou de latência justifica.
26. **EVITAR** reter dados "por precaução" sem dono, finalidade e prazo. Porque: retenção indefinida é custo composto e também risco de conformidade.
27. **EVITAR** varreduras completas de tabelas ou de lotes de arquivos para responder perguntas pontuais em modelo cobrado por volume. Porque: o custo é proporcional ao total varrido, não ao resultado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Acesso medido é alto e constante | Classe quente, replicação completa | Avance para a linha seguinte |
| Acesso cai com a idade de forma previsível | Regra de transição por idade com ponto de equilíbrio calculado | Camada automática por monitoramento de acesso |
| Padrão de acesso desconhecido ou mutável, objetos grandes | Camada automática por acesso (paga uma taxa de monitoramento por objeto, sem tarifa de recuperação) | Regra por idade se o padrão for conhecido |
| Objetos pequenos (abaixo do mínimo faturável da classe) | Agregar em lotes antes de esfriar ou manter na classe quente | Filtro de tamanho mínimo nas regras de transição |
| Dado lido raramente, mas precisa de resposta em milissegundos | Classe fria com acesso imediato (permanência mínima média) | Classe de arquivo, aceitando restauração em horas |
| Dado só guardado por conformidade, recuperação em horas ou dias é aceitável | Classe de arquivo profundo, sabendo que a saída é restauração e cópia | Classe fria com acesso imediato |
| Dado imutável, volumoso, morno | Codificação por apagamento | Replicação completa no quente |
| Dado recriável a partir de outra fonte | Cópia única em zona única, expiração por padrão | Replicação conforme requisito de recuperação |
| Dado crítico e não recriável | Redundância entre zonas (e entre regiões só se o requisito exigir) | Reavaliar a criticidade declarada |
| Análise de dados lidos por coluna | Formato colunar compactado, particionado pelo filtro mais comum | Formato por linha, se escrita ou leitura de registro inteiro dominam |
| Motor cobrado por volume varrido e consultas ad hoc | Tetos por consulta e por usuário, estimativa prévia, tabelas particionadas | Capacidade reservada de processamento se o volume for estável e alto |
| Consulta repetida sobre dado mudando devagar | Materializar o resultado ou cachear | Consultar o dado de origem |
| Backups crescem linearmente | Incremental + retenção escalonada + camada fria | Revisar a frequência e a classificação de criticidade |
| Banco gerenciado com capacidade provisionada ociosa | Reduzir o provisionado ou migrar para modo sob demanda | Compromisso de capacidade se a carga for estável |
| Banco transacional guarda binários grandes ou histórico antigo | Mover para armazenamento de objetos e arquivar o histórico | Manter, com justificativa de acoplamento transacional |
| Dado derivado, temporário ou de teste | Expiração automática por padrão | Retenção explícita com dono |

> Nota (posição minoritária): parte dos praticantes recomenda sempre a camada automática por acesso e dispensa regras por idade, argumentando que o custo operacional de manter regras supera a taxa de monitoramento. A posição dominante, adotada aqui, é usar regra por idade quando o padrão de acesso é conhecido e estável (logs, backups, artefatos) e a camada automática quando o padrão é desconhecido; para objetos pequenos, a camada automática não rebaixa nem cobra monitoramento, portanto não rende economia.

> Nota (posição minoritária): alguns tratam compressão e deduplicação como ganhos "grátis". A posição dominante registra seus custos de processamento, de latência e de complexidade, e exige medir o ganho no dado real.

## Checklist

**Ao planejar**

- [ ] Volume atual, taxa de crescimento mensal e fator de multiplicação (réplicas, índices, backups, instantâneos) estimados e registrados.
- [ ] Distribuição de acesso por idade medida ou estimada com fonte declarada.
- [ ] Classe e transições escolhidas com ponto de equilíbrio calculado (recuperação, permanência mínima, operações, tamanho mínimo).
- [ ] Distribuição de tamanhos de objeto conhecida; plano de agregação para objetos pequenos.
- [ ] Regra de expiração definida para dados derivados, temporários e de ambientes não produtivos.
- [ ] Formato e compressão escolhidos pelo padrão de leitura e escrita.
- [ ] Redundância justificada por requisito de disponibilidade e recuperação, dado a dado.
- [ ] Para motores cobrados por volume varrido: tetos, cotas, estimativa prévia, partições e colunas projetadas.
- [ ] Projeção do custo de dados em 12 e 36 meses com e sem as políticas de esfriamento e descarte.
- [ ] Dono de custo e métrica unitária (custo por GB útil, por cliente) definidos.

**Ao revisar**

- [ ] Simulação de regras de transição e expurgo executada antes da ativação; custo de operações conferido.
- [ ] Nenhuma transição antes da permanência mínima da classe de origem.
- [ ] Nenhum objeto menor que o mínimo faturável foi movido para classe com mínimo.
- [ ] Taxa de recuperação das classes frias monitorada; alerta se superar o ponto de equilíbrio.
- [ ] Instantâneos, versões e backups órfãos ou acima da retenção listados e removidos.
- [ ] Índices e réplicas sem uso identificados e eliminados.
- [ ] Capacidade provisionada comparada à utilização medida.
- [ ] Consultas mais caras por volume lido revisadas; consultas sem filtro de partição sinalizadas.
- [ ] Crescimento mensal de dados comparado à projeção e ao crescimento do negócio.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Custo de dados cresce linearmente ou mais rápido que o negócio, sem política de descarte | Definir expiração, resumo e esfriamento; atribuir dono; medir custo unitário |
| Toda a base fica na classe mais cara "por segurança" | Inventariar acesso por idade e aplicar transição automática |
| Regra de transição envia milhões de objetos minúsculos para classe fria e a fatura de operações sobe | Agregar objetos em lotes; filtrar por tamanho mínimo |
| Dados movidos para arquivo e lidos semanas depois, gerando fatura de recuperação | Reclassificar; usar classe fria com acesso imediato ou camada automática |
| Objetos movidos e removidos antes da permanência mínima, cobrando o restante | Ajustar a trilha de transição ao mínimo de cada classe |
| Cópia completa diária de backup retida por anos na classe quente | Incremental, retenção escalonada, camada fria, expurgo programado |
| Instantâneos e volumes desanexados acumulados sem dono | Inventário periódico; marcar com dono e prazo; remover órfãos |
| Réplicas em várias regiões para dado que não exige | Reduzir a uma região ou zona conforme requisito |
| Índices criados "para o caso de" e nunca consultados | Medir uso; remover os sem leitura |
| Dados binários e históricos antigos em banco transacional | Mover para armazenamento de objetos; arquivar histórico |
| Consulta sem filtro de partição varre a tabela inteira em motor cobrado por volume | Obrigar filtro, particionar, impor teto de bytes e cota |
| Consulta com `LIMIT` assumida como barata | `LIMIT` normalmente não reduz o volume lido; usar partição, ordenação física ou amostragem |
| Capacidade provisionada de vazão no pico, usada em 10% do tempo | Modo sob demanda ou ajuste por carga medida |
| Logs brutos retidos com resolução máxima por anos | Resumir após janela curta; reter o bruto só pelo tempo de investigação |
| Compressão ativada em dado quente, elevando CPU e latência | Comprimir só dados frios ou medir o saldo |
| Dado derivado e temporário sem expiração | Expiração padrão no destino de resultados |
| Estimativa de custo considera só o dado lógico | Multiplicar por réplicas, índices, backups, instantâneos |

## Exemplo agnóstico

Esquema neutro de política de camadas para um conjunto de objetos de log e anexos, com cálculo do ponto de equilíbrio.

```
// Parâmetros por GB, em múltiplos do repouso mensal da classe quente (ordem de grandeza de uma
// tabela pública consultada em 2026; substituir pelos reais, inclusive a permanência mínima)
classe QUENTE   { repouso: 1.00,  recuperacao: 0.00, permanencia_min_dias: 0,   tam_min_kb: 0 }
classe MORNA    { repouso: 0.55,  recuperacao: 0.50, permanencia_min_dias: 30,  tam_min_kb: 128 }
classe FRIA     { repouso: 0.18,  recuperacao: 1.00, permanencia_min_dias: 90,  tam_min_kb: 128 }
classe ARQUIVO  { repouso: 0.05,  recuperacao: 2.50, permanencia_min_dias: 180, tam_min_kb: 128 }
custo_transicao_por_objeto = 0.000005

// Ponto de equilíbrio: leituras do dado inteiro por mês acima das quais
// a classe barata deixa de compensar frente à classe de comparação.
funcao equilibrio(barata, cara):
    economia_repouso = cara.repouso - barata.repouso          // por unidade e mês
    return economia_repouso / barata.recuperacao              // leituras integrais/mês

equilibrio(MORNA, QUENTE)    // (1.00-0.55)/0.50 = 0.90 leitura integral/mês
equilibrio(FRIA, QUENTE)     // (1.00-0.18)/1.00 = 0.82
equilibrio(ARQUIVO, QUENTE)  // (1.00-0.05)/2.50 = 0.38
// ler o conjunto inteiro uma vez por mês já anula o ganho de esfriar

// Transição só compensa se o dado ficar tempo suficiente e for grande o bastante:
funcao compensa_transicao(objeto, destino, meses_previstos):
    origem = objeto.classe_atual                              // nem sempre é a quente
    se objeto.tamanho_kb < destino.tam_min_kb: retorne falso
    ganho  = (origem.repouso - destino.repouso) * objeto.tamanho_gb * meses_previstos
    custo  = custo_transicao_por_objeto
           + (destino.recuperacao - origem.recuperacao) * objeto.tamanho_gb
             * leituras_previstas(objeto, meses_previstos)
           + penalidade_saida_antecipada(origem, objeto.dias_na_classe_atual)
           + penalidade_remocao_antecipada(destino, meses_previstos)
    retorne ganho > custo

// Política declarativa
politica anexos_e_logs:
    escopo: objetos com tamanho >= 128 KB            // pequenos agregados antes
    regra_1: apos 30 dias sem leitura -> MORNA
    regra_2: idade >= 120 dias E >= 30 dias em MORNA  -> FRIA      // só a idade não garante a permanência
    regra_3: idade >= 365 dias E >= 90 dias em FRIA   -> ARQUIVO
    expirar: idade >= 1095 dias E >= 180 dias em ARQUIVO E idade >= piso_de_retencao(objeto)
             -> remover pelo executor que obtém licença do ponto central de suspensões
                (sem resposta: não remover; nunca por expiração nativa que não consulta a central)
    modo: simulacao primeiro, relatorio de objetos/volume/custo de operacoes, depois ativar

// Multiplicador de cópias para a estimativa
fator = replicacao(3x | 1.4x por apagamento) * (1 + indices_pct) 
      + (backups_retidos * tamanho_incremental / tamanho_logico)
      + (instantaneos_retidos * taxa_de_mudanca)
custo_dado_mensal = tamanho_logico * fator * preco_classe_media

// Controle de consulta cobrada por volume varrido
antes de executar(consulta):
    exigir filtro na coluna de particionamento
    bytes = estimar_varredura(consulta)               // simulação sem execução
    se bytes desconhecido: bytes = teto_por_consulta  // reserva o pior caso; o motor corta nele
    se bytes > teto_por_consulta: rejeitar
    se não reservar(usuario, consulta.id, bytes, cota_usuario): rejeitar   // soma e teste num passo atômico
executar(consulta, teto_de_bytes_no_motor = bytes)    // o motor aborta se passar
ao terminar, com sucesso ou falha:
    acertar(consulta.id, bytes_cobrados)              // repetível; reserva sem acerto expira e é conferida na fatura
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 3 (formatos de armazenamento colunar e codificação) e 5 (replicação) — https://www.google.com/books/feeds/volumes?q=isbn:9781449373320 — embasa: o custo de réplicas e a opção por formato por linha ou por coluna (página aberta só com a descrição do livro; o conteúdo dos capítulos é citado por conhecimento consolidado, "não aberto: citado por conhecimento consolidado", e confirmado pelas fontes abertas de artigo e de guia sobre replicação, codificação e formatos).
- J.R. Storment e Mike Fuller, *Cloud FinOps*, caps. sobre otimização de taxa e de uso — https://www.google.com/books/feeds/volumes?q=isbn:9781492054610 — embasa: enquadramento do custo de nuvem como responsabilidade compartilhada e contínua (página aberta só com a descrição do livro; detalhes por capítulo "não aberto: citado por conhecimento consolidado" e confirmados pelos guias de arquitetura abaixo).

**Artigos/papers**

- Comparação de custo e desempenho entre replicação e codificação por apagamento (arXiv 1308.1887) — https://ar5iv.labs.arxiv.org/html/1308.1887 — embasa: sobrecarga de 8+3 contra 3 cópias, custo de reconstrução, latência de leitura sob falha, e a conclusão de que replicação serve ao quente e apagamento ao frio.

**Blogs**

- Adrian Colyer, "f4: Facebook's warm BLOB storage system" (resumo do artigo de Muralidhar et al., OSDI 2014) — https://blog.acolyer.org/2014/12/16/f4-facebooks-warm-blob-storage-system/ — embasa: correlação entre idade e temperatura, fator de replicação efetivo de 3,6 (triplicação com RAID) caindo para 2,8 e 2,1 com apagamento e XOR entre sítios, aumento de latência de 14 ms para 17 ms e recuperação mais lenta, descarte por exclusão de chave.

**Sites/guias de referência**

- Microsoft, *Azure Well-Architected Framework: Optimize data costs* — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/optimize-data-costs — embasa: componentes de custo (capacidade, transações, latência), camadas, políticas de ciclo de vida, simulação antes de transição em massa, compressão, deduplicação, formatos por padrão de acesso, replicação e backup incremental.
- Amazon Web Services, *Amazon S3 storage classes* — https://aws.amazon.com/s3/storage-classes/ — embasa: espectro de classes por padrão de acesso, tarifa de recuperação, permanência mínima (30, 90, 180 dias), tamanho mínimo de 128 KB, camada automática por acesso com taxa de monitoramento.
- Amazon Web Services, *S3 Lifecycle: transition considerations* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html — embasa: objetos pequenos não devem ser transicionados (custo da requisição supera a economia), cobrança do restante da permanência mínima, sobrecarga de metadados por objeto arquivado, restauração gera cópia temporária paga, aconselhamento de agregar objetos pequenos.
- Amazon Web Services, *Amazon S3 pricing* — https://aws.amazon.com/s3/pricing/ — embasa: dimensões de cobrança (capacidade, requisições, recuperação, transição, remoção antecipada, transferência).
- Amazon Web Services, *AWS Well-Architected Framework: Cost Optimization Pillar* — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: custo como prática contínua, gestão do ciclo de vida de recursos, equilíbrio entre custo e valor de negócio.
- Google Cloud, *Cloud Storage pricing* — https://cloud.google.com/storage/pricing — embasa: ordem de grandeza das razões do exemplo (recuperação por GB de 0,5, 1 e 2,5 vezes o repouso mensal da classe padrão nas classes de 30, 90 e 365 dias de permanência mínima, em uma região dos Estados Unidos, consulta de dezembro de 2026).
- Google Cloud, *BigQuery: Control costs* — https://docs.cloud.google.com/bigquery/docs/best-practices-costs — embasa: prévia gratuita, estimativa por simulação, teto de bytes cobrados, cotas diárias, `LIMIT` não reduz leitura em tabela sem agrupamento, janela de histórico e armazenamento de longo prazo com preço menor, expiração de tabelas de resultado.
