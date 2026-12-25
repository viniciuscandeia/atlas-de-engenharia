---
assunto: custo-e-eficiencia
topico: desperdicio-de-recursos
resumo: "Taxonomia do gasto sem valor (ocioso, órfão, superdimensionado, duplicado, acumulado, trabalho inútil, funcionalidade sem uso) e o ciclo detectar, classificar, remover com reversão, prevenir na origem e medir."
quando_ler: "ao desenhar inventário e ciclo de vida de recursos, ao planejar rotina de limpeza, ao investigar custo que cresce sem aumento de uso ou ao definir como medir desperdício"
relacionados: [custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo, custo-e-eficiencia/08-dimensionamento-orientado-a-custo, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, custo-e-eficiencia/15-padroes-de-arquitetura-orientada-a-custo, custo-e-eficiencia/17-sustentabilidade-e-carbono, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia]
---
# Desperdício de recursos: identificação e eliminação

## Conceitos

**Desperdício** é todo uso ou custo de recurso que não entrega valor à organização. A definição é deliberadamente ampla: o critério não é "está barato ou caro", e sim "se isso sumisse hoje, alguém perceberia, e o resultado ainda seria entregue?". Esse é o mesmo teste da engenharia enxuta: se a atividade ou o artefato pode ser dispensado sem perder o resultado, é desperdício.

O desperdício nasce de uma assimetria: **criar recurso é barato, rápido e automatizado; remover é arriscado, lento e sem dono**. Sem contramedida, o inventário só cresce. Por isso o tratamento é um ciclo de vida (criar com dono e prazo, observar uso, decidir, remover), não uma faxina eventual.

### Taxonomia

| Categoria | Definição | Sinal de detecção |
|---|---|---|
| Ocioso | Existe e está ligado, mas não atende demanda (ambiente fora do horário de uso, instância sem tráfego). | Utilização próxima de zero por janela longa; zero requisições. |
| Órfão | Sobrou de outro recurso removido ou de um projeto encerrado (volume desanexado, endereço sem associação, balanceador sem destino, fila sem consumidor). | Sem referência de entrada; dependente apontando para recurso inexistente. |
| Esquecido / sem dono | Criado para prova de conceito, teste ou incidente e nunca desligado. Ninguém responde por ele. | Ausência de dono ou de data de expiração; criador desligado da organização. |
| Superdimensionado | Capacidade contratada ou alocada muito acima do pico real. | Pico (percentil alto) de uso muito abaixo da alocação, de forma sustentada. |
| Duplicado | Mesma função entregue por dois ou mais recursos, ou mesma informação em várias cópias. | Recursos equivalentes por ambiente ou equipe; cópias idênticas por hash. |
| Ambiente abandonado | Ambiente inteiro (infraestrutura, dados, filas) sem uso depois de um ciclo de trabalho. | Sem deploys, sem logins e sem tráfego por N dias. |
| Dados e cópias sem dono | Backups, instantâneos, exportações e tabelas intermediárias sem consumidor nem retenção definida. | Sem leitura há N dias; sem política associada. |
| Versões e artefatos acumulados | Imagens, pacotes, builds e versões antigas que nunca serão implantadas de novo. | Contagem de versões por artefato crescendo sem teto. |
| Capacidade comprometida não usada | Compromisso de capacidade contratado (prazo, volume mínimo) acima do que a carga consome. | Cobertura de compromisso acima de 100% da base estável; compromisso ocioso. |
| Trabalho computacional inútil | Execução que gasta recurso sem produzir resultado consumido: retentativas excessivas, sondagem sem mudança, reprocessamento integral, tarefas sem consumidor, cálculos descartados. | Taxa de resultado consumido por unidade de trabalho baixa; sondagens vazias; saída nunca lida. |
| Funcionalidade sem uso | Capacidade do produto que usuários não acionam, mas que continua consumindo operação, dados e manutenção. | Telemetria de acionamento zero ou residual. |

Existem três origens estruturais: (1) **superalocação defensiva** (reservar pelo pico "por segurança"); (2) **falta de dono e de prazo** (ninguém é cobrado pelo que sobra); (3) **trabalho executado por inércia** (rotina que continua rodando porque sempre rodou).

### Ocioso versus raramente usado mas necessário

Baixa utilização **não** é prova de desperdício. Existem recursos legitimamente ociosos: reserva de recuperação de desastres, capacidade para pico sazonal, folga contra falha, rotina trimestral ou anual, trilha de auditoria. A distinção exige três informações além da métrica de uso:

1. **Função declarada**: para que o recurso existe (anotada no inventário, não deduzida).
2. **Padrão esperado de uso**: contínuo, sazonal, sob demanda ou só em falha.
3. **Custo da falta**: o que acontece se ele não existir quando for necessário.

Recurso cujo uso é raro **e** cuja função declarada justifica a raridade é "ocioso por projeto" e fica fora da lista de limpeza, com marca explícita. Recurso sem função declarada e sem uso é candidato.

### Reclamação de capacidade (analogia em escala)

Sistemas de agendamento em larga escala enfrentam o mesmo problema: usuários pedem mais recurso do que usam, porque o limite pedido é teto de segurança. A solução documentada é estimar o uso real de cada tarefa (reserva que decai do limite pedido em direção ao uso observado mais uma margem de segurança, e sobe rápido se o uso ultrapassar) e **reaproveitar a diferença para cargas que toleram qualidade menor**, enquanto cargas críticas continuam planejadas pelo limite pedido. Em uma célula mediana, cerca de 20% da carga rodou em capacidade reclamada. Lições transferíveis: (a) desperdício por superalocação é inevitável e deve ser recuperado por mecanismo, não por apelo; (b) margem de segurança menor aumenta ganho e aumenta risco, e o ponto deve ser escolhido com experimento medido; (c) quem pode ser interrompido (carga não crítica) absorve a capacidade devolvida.

## Regras

1. **DEVE** manter um inventário completo e atualizado dos recursos, com dono, finalidade, ambiente, data de criação e data de expiração ou revisão. Porque: só se elimina o que se enxerga, e atribuição de dono é a precondição para decidir sobre o recurso.
2. **DEVE** exigir dono e prazo no momento da criação (rejeitar ou marcar para remoção automática o que nascer sem). Porque: prevenir na origem custa uma fração de caçar depois.
3. **DEVE** distinguir ocioso de raramente usado usando função declarada, padrão esperado de uso e custo da falta, nunca só uma métrica de utilização. Porque: remover reserva de recuperação ou rotina sazonal por parecer ociosa causa incidente.
4. **DEVE** usar janela de observação compatível com o ciclo do recurso (inclui o ciclo mais longo de uso legítimo: fim de mês, trimestre, ano). Porque: janela curta confunde sazonalidade com abandono.
5. **DEVE** remover em etapas reversíveis: marcar, notificar o dono, desligar ou isolar sem apagar, aguardar período de quarentena, preservar cópia recuperável e só então apagar. Logo antes de apagar, reconferir uso, renovação, piso de retenção e o ponto central de suspensões de descarte; sem resposta de qualquer um, não apagar (ver [suspensão de descarte](../ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte.md)). Porque: o erro de remoção é assimétrico, e apagar o que era necessário custa mais do que meses de gasto.
6. **DEVE** registrar cada remoção (o que, quem decidiu, quando, como reverter). Porque: sem trilha não há reversão nem aprendizado.
7. **DEVE** tratar a lista de candidatos como **hipótese**, com dono confirmando, e tratar falta de telemetria como dado ausente, não como falta de uso. Silêncio do dono só autoriza isolamento automático em ambiente não produtivo; em produção, escala ao gestor. Porque: ferramentas de recomendação não conhecem o contexto de negócio; aplicar recomendação às cegas é causa comum de incidente.
8. **DEVE** definir política de ciclo de vida para toda classe de recurso que acumula (ambientes temporários, instantâneos, versões de artefato, filas e tópicos, dados intermediários) com expiração padrão e renovação explícita. Porque: acúmulo sem teto é crescimento garantido.
9. **DEVE** desligar por agenda ambientes não produtivos fora do horário de uso e medir a aderência. Porque: um ambiente usado 50 horas por semana e ligado 168 desperdiça cerca de 70% do tempo contratado.
10. **DEVE** medir a taxa de desperdício (gasto sem valor sobre gasto total, por categoria, por equipe, com tendência). Porque: sem número não há meta, prioridade nem prova de melhora.
11. **DEVERIA** automatizar detecção por política declarativa (filtro sobre inventário + ação: notificar, marcar, isolar, remover) executada em periodicidade fixa. Porque: varredura manual não escala e decai.
12. **DEVERIA** ligar o resultado de detecção ao custo e à unidade de negócio responsável (ver [alocação e atribuição](./05-alocacao-e-atribuicao-de-custo.md)). Porque: desperdício atribuído a alguém é tratado; desperdício agregado é ignorado.
13. **DEVERIA** instrumentar o trabalho computacional com razão entre trabalho executado e resultado consumido (sondagens vazias, mensagens sem leitura, resultados descartados, retentativas por sucesso). Porque: é o único jeito de enxergar desperdício que não aparece como recurso parado.
14. **DEVERIA** substituir sondagem periódica por notificação por evento quando a fonte puder emitir evento. Porque: a sondagem paga toda verificação, mesmo as sem mudança.
15. **DEVERIA** impor teto no número de versões de artefato e de cópias retidas, com exceções declaradas. Porque: versão antiga raramente é reimplantada e o custo é cumulativo.
16. **DEVERIA** instrumentar acionamento de funcionalidades e revisar periodicamente as de uso residual, com decisão de manter, simplificar ou aposentar. Porque: funcionalidade sem uso mantém custo de operação, dados e teste.
17. **DEVERIA** revisar compromissos de capacidade contra a base estável de consumo antes de renovar. Porque: compromisso acima da base vira ociosidade paga com antecedência (ver [modelos de cobrança](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)).
18. **EVITAR** limpeza em massa sem dono confirmado, sem quarentena e sem cópia recuperável. Porque: é o caminho mais comum para apagar recurso necessário.
19. **EVITAR** tratar toda recomendação de redução como urgente. Porque: o ganho esperado deve superar o custo e o risco da mudança (ver [retorno da otimização](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)).
20. **EVITAR** punir quem reporta ou confessa recurso esquecido. Porque: cultura de culpa esconde o inventário real.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Recurso sem dono identificável e sem uso na janela completa de ciclo | Marque, notifique canais e ex-donos, isole (em produção, só com decisão do gestor), aguarde quarentena, preserve cópia e remova | Mantenha e registre dono e função |
| Uso baixo mas função declarada justifica (recuperação, pico, auditoria) | Marque como "ocioso por projeto", revise a necessidade de custo menor (por exemplo, modo reduzido) | Trate como candidato |
| Uso baixo e função não declarada | Peça confirmação ao dono com prazo; sem resposta, siga o fluxo de remoção em ambiente não produtivo e escale ao gestor em produção | Se o dono confirmar função, documente |
| Pico real muito menor que a alocação | Reduza o tamanho com margem e acompanhe métrica de saturação; reverta se degradar | Mantenha; investigue se há risco de pico não observado |
| Ambiente não produtivo ligado fora do horário | Agende desligamento e religamento automático | Se houver trabalho noturno legítimo, agende por janela |
| Recurso com dados que podem ser perdidos | Desligue, preserve cópia recuperável com prazo, só então apague | Se os dados forem regenerados de forma barata, apague após quarentena |
| Recurso pode ser recriado em minutos a partir de definição versionada | Quarentena curta | Quarentena longa; cópia obrigatória |
| Dependência desconhecida (não se sabe quem consome) | Isole (bloqueie acesso, reduza a zero) e observe falhas antes de apagar | Se nenhuma falha em N dias, remova |
| Recurso novo a ser criado | Exija dono, finalidade, ambiente e expiração na criação | Rejeite ou marque para remoção automática |
| Compromisso de capacidade acima da base estável | Não renove o excedente; migre a diferença para modelo flexível | Renove o que a base estável sustenta |
| Fila, tópico ou rotina agendada sem consumidor de resultado | Desligue o produtor, depois remova o canal | Se houver consumidor eventual, documente-o |
| Sondagem frequente com maioria de respostas vazias | Troque por evento ou aumente o intervalo com backoff | Mantenha se a fonte não emite evento e o intervalo é o mínimo tolerável |
| Retentativas consumindo parcela relevante de capacidade | Meça retentativas por sucesso e revise o mecanismo (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)) | Mantenha se a taxa é baixa e limitada |
| Funcionalidade com uso residual | Decida: manter, simplificar ou aposentar com aviso e prazo | Mantenha com justificativa e revisão datada |
| Dados e cópias sem leitura | Aplique a política de retenção (ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)) | Se sem política, defina dono e prazo antes de apagar |

> Nota (posição minoritária): parte dos praticantes defende remoção automática agressiva (apagar o que expirar sem confirmação humana) para forçar disciplina, aceitando perdas ocasionais. A posição dominante, adotada aqui, usa **quarentena reversível**: automatiza a detecção e o isolamento, e deixa o apagamento definitivo depois de prazo, com cópia, de modo que automatismo e segurança convivam.

> Nota (posição minoritária): alguns defendem tratar "ocioso por projeto" (reservas) como desperdício a eliminar sempre. A posição dominante é que folga declarada, com custo de falta justificado, é custo de confiabilidade, não desperdício (ver [trade-off custo, desempenho e confiabilidade](./10-trade-off-custo-desempenho-e-confiabilidade.md)).

## Checklist

**Ao planejar**

- [ ] Todo recurso novo exige dono, finalidade, ambiente e data de expiração ou revisão na criação.
- [ ] Há inventário único e consultável, com histórico de uso por recurso.
- [ ] Cada classe que acumula (ambiente temporário, instantâneo, versão, fila, dado intermediário) tem política de expiração e teto.
- [ ] Ambientes não produtivos têm agenda de desligamento e criação a partir de definição versionada (recriável).
- [ ] Reservas legítimas (recuperação, pico, auditoria) estão marcadas como "ociosas por projeto".
- [ ] Fluxo de remoção definido: marcar, notificar, isolar, quarentena, cópia, apagar, registrar.
- [ ] Métricas de desperdício definidas por categoria, com meta e dono.
- [ ] Trabalho computacional tem instrumentação de resultado consumido.
- [ ] Funcionalidades têm telemetria de acionamento e data de revisão.
- [ ] Compromissos de capacidade são revisados contra a base estável antes da renovação.

**Ao revisar**

- [ ] Nenhum recurso sem dono ou sem expiração além do prazo de tolerância.
- [ ] Toda remoção recente tem registro, consulta às suspensões de descarte e caminho de reversão testado.
- [ ] Janela de observação cobre o ciclo mais longo de uso legítimo.
- [ ] Candidatos de limpeza foram confirmados por dono, não só por ferramenta.
- [ ] Taxa de desperdício por categoria está estável ou caindo; mudança tem explicação.
- [ ] Aderência à agenda de desligamento está acima da meta.
- [ ] Sondagens, retentativas e reprocessamentos têm razão resultado/trabalho aceitável.
- [ ] Filas, tópicos e rotinas sem consumidor foram tratados.
- [ ] Versões e cópias estão dentro do teto.
- [ ] Funcionalidades de uso residual têm decisão registrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Custo cresce de forma contínua sem crescimento de uso | Reconcilie inventário com tráfego; trate categorias órfão e acúmulo primeiro |
| "Faxina trimestral" que ninguém aceita executar | Troque por política automática de detecção e expiração, com dono responsável |
| Recursos com nomes como "teste", "tmp", "antigo" há meses | Exija expiração na criação; remova o que vencer |
| Apagar por métrica de baixo uso e quebrar processo sazonal | Considere ciclo completo e função declarada |
| Recurso sem métrica de uso tratado como sem uso | Exigir cobertura mínima da coleta na janela; sem ela, instrumentar antes |
| Aplicar recomendação de redução sem validar | Valide com uso de pico, contexto e reversão |
| Superalocação "por precaução" em todos os serviços | Dimensione por pico medido com margem; reclame a diferença (ver [dimensionamento](./08-dimensionamento-orientado-a-custo.md)) |
| Ambientes de homologação ligados 24 horas | Agende desligamento e recriação |
| Fila cheia sem consumidor ou produtor ainda gerando mensagens | Remova o produtor, depois o canal |
| Reprocessamento integral a cada execução quando só uma parte mudou | Processe incrementalmente por chave de mudança |
| Sondagem a cada segundo com 99% de respostas vazias | Troque por evento ou ajuste o intervalo |
| Retentativas sem teto multiplicando carga em falha | Limite e meça (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)) |
| Contas e ambientes de ex-funcionários e equipes dissolvidas | Vincule recursos a equipe, não a pessoa; revise na saída |
| Backups e instantâneos sem política | Defina retenção e dono (ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)) |
| Imagens e builds antigos acumulados indefinidamente | Teto de versões por artefato; exceções declaradas |
| Compromisso de capacidade renovado "como no ano passado" | Recalcule contra base estável |
| Funcionalidade mantida porque "um cliente pode querer" | Meça acionamento; aposente com aviso e prazo |
| Culpar a equipe quando se encontra recurso esquecido | Foque no processo que permitiu o esquecimento |
| Medir só custo total, sem categoria de desperdício | Segmente por categoria e responsável |

## Exemplo agnóstico

Inventário neutro, política declarativa e fluxo de remoção reversível.

```
-- esquema neutro
recurso(id, tipo, ambiente, dono, finalidade, criado_em,
        expira_em, funcao_declarada, padrao_uso,   -- continuo|sazonal|sob_demanda|so_em_falha
        estado,                                   -- ativo|marcado|isolado|removendo|removido
        notificado_em, isolado_em, copia_ref, custo_mensal)
uso(recurso_id, dia, utilizacao_media, utilizacao_pico, acionamentos)   -- linha com zero = medido e sem uso
remocao(recurso_id, decidido_por, decidido_em, motivo, como_reverter, copia_ref)

-- candidatos à remoção: nunca reserva nem sazonal, nunca recém-criado, nunca por falta de telemetria
SELECT r.id, r.dono, r.custo_mensal
FROM recurso r
WHERE r.estado = 'ativo'
  AND r.padrao_uso IN ('continuo','sob_demanda')
  AND r.criado_em < HOJE - janela(r.padrao_uso)
  AND (    ( cobertura_de_uso(r.id, janela(r.padrao_uso)) >= 0.9        -- dias com medição / dias da janela
             AND NOT EXISTS (SELECT 1 FROM uso u
                             WHERE u.recurso_id = r.id
                               AND u.dia >= HOJE - janela(r.padrao_uso)
                               AND u.acionamentos > 0) )
        OR r.dono IS NULL
        OR r.expira_em < HOJE )

-- fila de REVISÃO humana, sem isolamento automático: reservas e sazonais vencidos ou sem dono, coleta falha
SELECT r.id FROM recurso r
WHERE r.estado = 'ativo'
  AND (    (    r.padrao_uso IN ('so_em_falha','sazonal')
                AND (r.expira_em < HOJE OR r.dono IS NULL) )
        OR r.padrao_uso IS NULL
        OR cobertura_de_uso(r.id, janela(r.padrao_uso)) < 0.9 )
```

O fluxo roda em periodicidade fixa e pode rodar em paralelo ou cair no meio. Cada mudança de estado é um `UPDATE ... WHERE id = ? AND estado = <anterior>`; quem não altera nenhuma linha para. As ações externas são repetíveis e vêm **antes** do estado que afirma que elas aconteceram.

```
para cada candidato c:
    mudar(c, 'ativo' -> 'marcado')                       -- mesma transação grava o aviso a enviar

para cada c em estado 'marcado':
    se renovado(c): mudar(c, 'marcado' -> 'ativo', limpando datas); próximo
    se c.notificado_em é nulo:
        enviar aviso a dono, ou a equipe_do_ambiente(c)   -- chave = c.id + data da marcação
        gravar c.notificado_em; próximo                   -- o prazo conta do aviso enviado
    se houve_uso(c, janela) ou uso sem medição: cobrar dono e renovação; próximo   -- em uso nunca é isolado
    se HOJE < c.notificado_em + 14 dias: próximo
    se c.ambiente é produtivo e não há decisão registrada do gestor: escalar_uma_vez(c); próximo
    c.copia_ref = garantir_copia(c)                       -- repetível; falhou: não isola
    isolar(c)                                             -- reduzir a zero e bloquear acesso; repetível
    mudar(c, 'marcado' -> 'isolado', isolado_em = agora)  -- quarentena conta do isolamento confirmado

para cada c em estado 'isolado':
    se renovado(c) ou houve_tentativa_de_uso(c) ou há falha atribuível a c:
        religar(c); mudar(c, 'isolado' -> 'ativo', limpando datas); registrar; próximo
    se HOJE < c.isolado_em + 30 dias: próximo
    se medição de uso indisponível na quarentena
       ou não restauração_testada(c.copia_ref): manter; alertar; próximo
    mudar(c, 'isolado' -> 'removendo', se não renovado)   -- daqui em diante renovar() é recusado; resta a cópia

para cada c em estado 'removendo':                        -- também retoma o que caiu no meio
    adquirir trava exclusiva de c; ocupada: próximo       -- só retoma quando a execução anterior terminou
    se há licença aberta para c:
        se existe(c): encerrar_licenca(licença, "desfeita")
        senão: encerrar_licenca(licença, "executada")
    se não existe(c): registrar remoção; mudar(c, 'removendo' -> 'removido'); próximo
    se antes_do_piso_de_retencao(c) ou piso desconhecido:
        mudar(c, 'removendo' -> 'isolado'); registrar; próximo
    lic = autorizar_descarte("limpeza", c.id, [c], "prazo")   -- erro ou tempo esgotado: não apaga, tenta depois
    se c não está em lic.permitidos:
        encerrar_licenca(lic, "desfeita"); mudar(c, 'removendo' -> 'isolado'); registrar; próximo
    apagar(c); confirmar que não existe
    encerrar_licenca(lic, "executada")
    registrar remoção; mudar(c, 'removendo' -> 'removido')
```

A licença impede que uma suspensão criada entre a consulta e o apagamento passe despercebida. A cópia tem prazo próprio e, ao vencer, segue o mesmo caminho de descarte.

```
-- política de ciclo de vida (por classe)
classe ambiente_temporario: expiração 14 dias, renovação explícita por dono
classe instantaneo:         expiração 30 dias ou a retenção da estratégia de backup, a que for maior
classe versao_artefato:     manter N=10 mais recentes + as em produção
classe fila/topico:         candidata após 30 dias sem consumidor; mensagens retidas contam como dado
-- expirar aqui é virar candidato: todo apagamento passa pela licença de descarte e pelo piso de retenção

-- taxa de desperdício (por categoria e por equipe, semanal)
taxa_desperdicio = SUM(custo_mensal dos recursos em categoria desperdício) / SUM(custo_mensal total)

-- trabalho útil por rotina
razao_util = resultados_consumidos / execuções
sondagem_vazia = respostas_sem_mudança / respostas_totais
retentativas_por_sucesso = tentativas_extras / sucessos
```

## Referências

**Livros**

- Mary Poppendieck, Tom Poppendieck, *Lean Software Development: An Agile Toolkit*, cap. 1 (eliminar desperdício; tabela de desperdícios, p. 4) — https://en.wikipedia.org/wiki/Lean_software_development — embasa: critério "o que não agrega valor ao cliente é desperdício" e mapeamento estoque→trabalho parcialmente feito, superprodução→funcionalidades extras, troca de tarefas, espera, defeitos (livro não aberto: citado por conhecimento consolidado; a tabela foi confirmada nesta página aberta, que reproduz a Tabela 1.1 do livro)
- J.R. Storment, Mike Fuller, *Cloud FinOps*, capítulo de otimização de uso ("Using Less": origem do desperdício, remover/mover, redimensionar, "nem todo desperdício é desperdício") (não aberto: citado por conhecimento consolidado; o sumário apareceu em resultado de busca, a página da editora retornou 403); a distinção ocioso x necessário e a definição de desperdício foram confirmadas pelo artigo da InfoQ abaixo — embasa: taxonomia de ocioso/superdimensionado e distinção de desperdício legítimo

**Artigos/papers**

- Abhishek Verma et al., *Large-scale cluster management at Google with Borg*, EuroSys 2015, §5.5 (reclamação de recursos), §3.2 (pontuação, fragmentação e recursos presos) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf — embasa: reserva estimada que decai do limite pedido ao uso real mais margem, cerca de 20% da carga em capacidade reclamada, experimento de margem de segurança, recursos presos e pontuação híbrida
- Resumo e metadados do paper — https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/ — embasa: utilização alta por admission control, empacotamento, supercompromisso

**Blogs**

- Werner Vogels, *The Frugal Architect* (leis I a VII; destaque IV "sistemas não observados geram custos desconhecidos", V controles de custo com camadas de criticidade, VI otimização incremental) — https://thefrugalarchitect.com/laws/ — embasa: observabilidade de custo como precondição, classificação por criticidade para decidir o que cortar primeiro, otimização contínua
- InfoQ, *Cloud waste management* — https://www.infoq.com/articles/cloud-waste-management — embasa: definição de desperdício (uso ou custo sem valor), categorias ocioso e superdimensionado, causas (prova de conceito, provisionamento manual, legado), detecção por política com filtros e ações, tag obrigatória, métricas de aderência à agenda e conformidade de tags, não aplicar recomendação às cegas

**Sites/guias de referência**

- AWS Well-Architected Framework, Cost Optimization Pillar (áreas de conscientização de gasto e uso, gestão do ciclo de vida de recursos, otimização contínua) — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: estrutura de ciclo de vida de recursos (decommission, rastreamento, automação) e foco em melhor razão custo/valor, não só redução (a página de ciclo de vida abriu só com título e três práticas; o detalhe foi tomado de outras fontes aqui)
- Google Cloud Architecture Framework, *Energy efficient software* — https://docs.cloud.google.com/architecture/framework/sustainability/energy-efficient-software — embasa: eliminar lógica redundante e funcionalidades em excesso, auditar periodicamente, substituir sondagem e laços ocupados por eventos, evitar trabalho repetido (cache, lote)
- Green Software Foundation, *Green Software Patterns* (categoria operações / ciclo de vida de recursos: apagar armazenamento não usado, política de retenção, desligar ambientes fora do horário) — https://patterns.greensoftware.foundation/ — embasa: remoção controlada de armazenamento não usado por política de retenção, desligamento de ambientes não produtivos fora do expediente (página do padrão específico retornou só o esboço; detalhes confirmados via resultados de busca)
