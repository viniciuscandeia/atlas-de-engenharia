---
assunto: ciclo-de-vida-dos-dados
topico: fundamentos-do-ciclo-de-vida-dos-dados
resumo: "Modelo mental dos estágios do dado (coleta, uso, compartilhamento, retenção, arquivamento, descarte), dado como passivo, minimização, limitação de finalidade, papéis de responsabilidade e perguntas obrigatórias antes de criar um novo armazenamento."
quando_ler: "Ao desenhar qualquer sistema que crie ou colete dados, antes de criar tabela, tópico, bucket, log ou campo novo, e ao traduzir requisitos legais e de negócio em requisitos técnicos de retenção e descarte."
relacionados: [ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, ciclo-de-vida-dos-dados/15-direitos-do-titular, seguranca-por-design, engenharia-de-dados-e-analitica, banco-de-dados, planejamento-e-requisitos]
---
# Fundamentos do ciclo de vida dos dados

## Conceitos

**Ciclo de vida do dado** é o conjunto de estágios pelos quais um dado passa, da criação ou coleta até o descarte. Um framework de gestão de risco de privacidade o define como "ciclo de vida completo": coleta, retenção, registro (logging), geração, transformação, uso, divulgação, compartilhamento, transmissão e descarte. Para projeto, use seis estágios. Cada um exige decisões que precisam estar escritas antes da implementação.

| Estágio | O que acontece | Decisão de projeto que ele exige |
|---|---|---|
| 1. Criação ou coleta | O dado nasce (gerado pelo sistema) ou entra (informado pelo usuário, importado, derivado). | Por que este dado? Qual finalidade? Qual a base legal ou contratual? Há alternativa que não colete? Quem é o dono? |
| 2. Uso | Leitura, transformação, enriquecimento, derivação. | Quais finalidades são compatíveis? Quem acessa? Dados derivados herdam a classificação e o prazo do original? |
| 3. Compartilhamento | O dado sai do sistema ou do domínio (outro serviço, parceiro, cópia analítica, ambiente não produtivo). | Cada cópia é um novo armazenamento com ciclo próprio: quem responde por ela, por quanto tempo existe, como é apagada? |
| 4. Retenção | O dado fica disponível para uso operacional. | Por quanto tempo e com que gatilho de início da contagem? Qual o fundamento do prazo? |
| 5. Arquivamento | O dado sai do uso corrente, mas continua guardado por obrigação ou valor residual. | Onde fica, quem acessa, em que formato, como se recupera e quando termina? |
| 6. Descarte | O dado é eliminado ou anonimizado de forma irreversível. | O que significa "eliminado" para cada réplica, backup, índice, log e cópia derivada? Como se prova? |

**Estágios não são lineares.** Um dado pode ser usado e compartilhado em paralelo, voltar do arquivo, ou ter o descarte suspenso por obrigação legal. O modelo serve para garantir que nenhum estágio fique sem decisão, não para impor sequência.

**Dado como passivo, não só como ativo.** Todo dado armazenado tem custo (armazenamento, backup, replicação, consulta, migração, indexação) e risco (vazamento, uso indevido, acesso por autoridade, obrigação de responder a pedidos de titulares, obrigação de notificar incidentes). O benefício do dado é eventual e especulativo; o custo e o risco são certos e crescem com o volume e o tempo. Guardar "por segurança" ou "porque pode ser útil" não é prudência: aumenta a superfície de ataque e a responsabilidade sem justificativa. Quem guarda deve justificar o que guarda, e não o contrário.

**Minimização de dados** (em alemão, *Datensparsamkeit*): coletar e guardar apenas o que a finalidade definida exige. Versão legal: dados "adequados, relevantes e limitados ao necessário" (princípio da necessidade na lei brasileira de proteção de dados; minimização na lei europeia). Versão de engenharia: cada campo, evento e registro precisa de um motivo declarado; sem motivo, não existe.

**Limitação de finalidade:** o dado é coletado para finalidades específicas, explícitas e legítimas, e não pode ser reutilizado de forma incompatível com elas. Consequência técnica: a finalidade é um atributo do dado (ou do conjunto), registrado e consultável, e controla quem pode usar e quando o dado deixa de ser necessário.

**Limitação de armazenamento:** o dado só é mantido pelo tempo necessário à finalidade. Terminada a finalidade (ou o prazo, ou revogado o consentimento), o dado é eliminado, salvo exceções legais estreitas (obrigação legal ou regulatória, pesquisa com anonimização quando possível, transferência a terceiro nos termos da lei, uso exclusivo do controlador com anonimização). Alternativa ao apagamento: anonimização efetiva (ver [anonimização](./12-anonimizacao.md)).

**Papéis de responsabilidade sobre o dado.** Distinguem-se pelo tipo de decisão:

| Papel | Decide | Exemplos de responsabilidade |
|---|---|---|
| **Dono do dado** (*data owner*) | O que o dado significa, para que é usado, quem acessa, quanto tempo fica, qual a classificação. É papel de negócio, sênior, nomeado. | Aprovar finalidade e prazo de retenção; aprovar acesso e compartilhamento; responder pela qualidade e pela proteção. |
| **Custodiante** (*data custodian*) | Como o dado é armazenado, protegido e eliminado tecnicamente. É papel técnico, em geral da equipe que opera o sistema. | Capturar, armazenar e descartar conforme os requisitos do dono; aplicar controles de acesso definidos pelo dono; permitir auditoria. |
| **Steward** (curador) | Operação cotidiana de qualidade e definições, em nome do dono. | Manter definições, tratar problemas de qualidade, apoiar classificação. |
| **Controlador** (termo legal) | As decisões sobre o tratamento de dados pessoais: finalidade e meios. | Responder perante titulares e autoridade; definir finalidade e prazo. |
| **Operador** (termo legal) | Trata dados pessoais em nome do controlador, sob suas instruções. | Executar só o que o controlador instruiu; eliminar ou devolver ao fim do contrato. |
| **Encarregado** (termo legal) | Canal entre controlador, titulares e autoridade. | Receber pedidos e comunicações. |

O dono tem autoridade e a responsabilidade pela decisão; o custodiante implementa. Quando a mesma pessoa ou equipe acumula papéis, a distinção continua existindo como responsabilidade distinta. Dono e controlador não são sinônimos: o primeiro é um papel de governança interna; o segundo, uma qualificação legal da organização que decide sobre dados pessoais.

> Nota (posição minoritária): parte da literatura de governança afirma que o steward "não é dono" do dado, pois o dado pertence à organização como um todo, e que "dono" seria uma metáfora imprecisa. Para engenharia a distinção prática é a mesma: precisa existir um papel nomeado com autoridade de decisão sobre finalidade e retenção, qualquer que seja o rótulo.

**Ciclo de vida como requisito não funcional.** Prazo de retenção, método de descarte, local de arquivamento, rastreabilidade e prova de eliminação são requisitos não funcionais, no mesmo nível de disponibilidade e desempenho. Têm de ser definidos no desenho, porque afetam o modelo de dados (colunas de data de início de contagem, de finalidade, de classificação), a arquitetura (separação física por prazo, particionamento por tempo, chaves de criptografia por conjunto), os custos e o fluxo de operação. Adicioná-los depois exige varrer dados já espalhados em réplicas, logs, backups e cópias analíticas, o que costuma ser caro e incompleto.

**Como os demais tópicos do assunto se encaixam**

| Pergunta | Tópico |
|---|---|
| Que dados existem e como se classificam? | [Inventário e classificação](./02-inventario-e-classificacao-de-dados.md) |
| Por quanto tempo cada tipo de dado fica? | [Política de retenção](./03-politica-de-retencao.md) |
| E se houver litígio ou obrigação que impeça o descarte? | [Retenção legal e suspensão](./04-retencao-legal-e-suspensao-de-descarte.md) |
| Como marcar e como apagar de verdade? | [Soft delete × hard delete](./05-soft-delete-e-hard-delete.md) |
| Como expirar milhões de registros? | [Expurgo e expiração em escala](./06-expurgo-e-expiracao-em-escala.md) |
| Como a exclusão chega a réplicas, índices e cópias? | [Propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) |
| Onde guardar o que sai do uso corrente? | [Arquivamento](./08-arquivamento-de-dados.md) |
| Como provar o que aconteceu ao dado? | [Auditoria de dados](./09-auditoria-de-dados.md) |
| Como proteger contra perda, sem violar o descarte? | [Backup](./10-estrategia-de-backup.md) e [restore testado](./11-restore-testado.md) |
| Como reduzir risco mantendo utilidade? | [Anonimização](./12-anonimizacao.md), [pseudonimização e mascaramento](./13-pseudonimizacao-tokenizacao-e-mascaramento.md), [dados fora de produção](./14-dados-de-producao-fora-de-producao.md) |
| Como atender pedidos do titular e encerrar conta? | [Direitos do titular](./15-direitos-do-titular.md), [encerramento de conta](./16-encerramento-de-conta-e-devolucao-de-dados.md) |

Fora do escopo deste tópico (consulte os assuntos indicados): controles de segurança e privacidade por design em [seguranca-por-design](../seguranca-por-design/); governança analítica, catálogo e linhagem em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); modelagem de dados em [banco-de-dados](../banco-de-dados/INDICE.md); levantamento de requisitos em [planejamento-e-requisitos](../planejamento-e-requisitos/).

## Regras

1. **DEVE** definir, para todo conjunto de dados persistente novo, os seis itens: finalidade, dono, classificação, prazo de retenção com gatilho de início, método de descarte e destino pós-retenção (arquivo ou eliminação). Porque: sem essas respostas o dado nasce sem fim previsto e vira passivo permanente.
2. **DEVE** nomear um dono individual (papel ou pessoa, não "o time") para cada conjunto de dados. Porque: sem dono ninguém aprova prazo, acesso nem descarte, e as decisões ficam por omissão.
3. **DEVE** justificar cada campo coletado por uma finalidade declarada; campo sem finalidade não é criado. Porque: minimização é mais barata na coleta do que na limpeza posterior.
4. **DEVE** tratar prazo de retenção, método de descarte e prova de eliminação como requisitos não funcionais com critério de aceite testável. Porque: requisito não verificável não é cumprido.
5. **DEVE** registrar a finalidade e o gatilho de início da contagem do prazo (evento, não "data de criação" por padrão) como dados consultáveis. Porque: o descarte automático depende deles, e a contagem a partir da data errada gera retenção excessiva ou eliminação precoce.
6. **DEVE** considerar toda cópia (réplica, cache, índice de busca, exportação, tópico, log, ambiente de teste, cópia analítica, backup) como parte do ciclo de vida do dado original. Porque: eliminar na origem sem alcançar as cópias não elimina o dado.
7. **DEVE** impedir o uso de dado para finalidade incompatível com a de coleta sem nova decisão do dono (e, para dado pessoal, nova base legal). Porque: reutilização silenciosa é a causa típica de violação de limitação de finalidade.
8. **DEVE** definir o que ocorre ao fim do prazo: eliminar, anonimizar de forma efetiva ou arquivar com justificativa e novo prazo. Porque: "guardar para sempre" não é uma opção de descarte, é a ausência de decisão.
9. **DEVE** permitir suspender o descarte de um conjunto específico quando houver obrigação legal (ver [retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)). Porque: descartar prova sob litígio é infração; ainda assim a suspensão deve ser explícita e com prazo de revisão.
10. **DEVERIA** priorizar não coletar, depois coletar menos granular (faixa em vez de valor exato, país em vez de endereço completo, resumo irreversível em vez do original), depois coletar com prazo curto. Porque: cada degrau reduz risco sem perder a finalidade.
11. **DEVERIA** revisar periodicamente (ao menos uma vez por ano, e a cada mudança de finalidade) se cada conjunto ainda é necessário e se o prazo continua adequado. Porque: finalidades terminam sem aviso e prazos envelhecem.
12. **DEVERIA** separar fisicamente (por esquema, partição ou armazenamento) dados com prazos ou classificações diferentes. Porque: apagar por prazo é simples quando a unidade de descarte coincide com a unidade de armazenamento.
13. **DEVERIA** incluir o ciclo de vida na definição de pronto de qualquer funcionalidade que crie armazenamento. Porque: é a única barreira de custo baixo contra acúmulo.
14. **EVITAR** guardar dado "por precaução", "caso o analytics precise" ou "porque o armazenamento é barato". Porque: o custo dominante é risco e obrigação, não disco.
15. **EVITAR** que o ciclo de vida dependa de ação humana periódica não rastreada (script manual, lembrete). Porque: tarefas manuais são esquecidas e não deixam prova.
16. **EVITAR** tratar backup como arquivo ou como prova de retenção. Porque: backup serve a recuperação de desastre, tem ciclo próprio e não substitui política de arquivamento (ver [backup](./10-estrategia-de-backup.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A finalidade pode ser atendida sem o dado | Não colete | Colete o mínimo e registre a finalidade |
| A finalidade pode ser atendida com dado menos granular ou derivado irreversível | Guarde só a forma reduzida | Guarde o dado original com prazo e acesso restrito |
| O dado é pessoal | Aplique necessidade, finalidade e prazo; registre base legal; planeje atendimento a direitos do titular ([fluxo](./15-direitos-do-titular.md)) | Aplique ainda classificação e prazo por valor de negócio e custo |
| Há obrigação legal ou regulatória de guardar | O prazo mínimo é o legal; fundamente e registre; após o prazo, descarte | Defina prazo pelo valor de negócio e pelo risco, com dono aprovando |
| O dado ainda tem valor, mas não de uso corrente | Arquive com acesso restrito e novo prazo ([arquivamento](./08-arquivamento-de-dados.md)) | Descarte |
| A análise exige histórico longo sem identificar pessoas | Anonimize de forma efetiva e documente o risco residual ([anonimização](./12-anonimizacao.md)) | Mantenha identificado só pelo prazo da finalidade |
| Houve litígio, auditoria ou investigação aberta | Suspenda o descarte do conjunto afetado, com responsável e data de revisão | Siga a política normal |
| Dado derivado ou cópia nasce de um original | Herde classificação e prazo do original, ou documente por que difere | Trate como conjunto novo com dono próprio |
| O conjunto é compartilhado com terceiro | Defina contratualmente finalidade, prazo, devolução ou eliminação e prova | Não compartilhe |
| Equipe não consegue responder às perguntas do checklist | Não crie o armazenamento; leve a decisão ao dono | Crie, registrando as respostas |

> Nota (posição minoritária): parte dos times de dados defende guardar dados brutos indefinidamente porque o reprocessamento futuro tem valor e o armazenamento é barato. A posição dominante em engenharia de privacidade, em guias de reguladores e em frameworks de risco é a contrária para dado pessoal: o valor especulativo não justifica a retenção. Para dado não pessoal e sem obrigação, a retenção longa é aceitável se houver dono, justificativa de valor, custo conhecido e revisão periódica.

## Checklist

**Ao planejar** (antes de criar tabela, tópico, bucket, fila, log, índice de busca ou cópia)

- [ ] Qual a finalidade específica deste dado? Está escrita?
- [ ] Existe forma de atender à finalidade sem coletar, ou coletando menos ou menos granular?
- [ ] Quem é o dono (decisão) e quem é o custodiante (operação)?
- [ ] O dado é pessoal, sensível, financeiro, sigiloso? Qual a classificação?
- [ ] Qual o prazo de retenção, com que gatilho de início e com que fundamento (legal, contratual, operacional, de risco)?
- [ ] O que acontece ao fim do prazo: eliminação, anonimização ou arquivamento? Com que método?
- [ ] Onde estarão todas as cópias (réplicas, caches, índices, exportações, logs, backups, ambientes não produtivos, terceiros)? Cada uma tem prazo e responsável?
- [ ] Como se atende um pedido de eliminação, acesso ou correção para este dado?
- [ ] Que obrigação legal ou regulatória impõe prazo mínimo ou máximo?
- [ ] Como será suspenso o descarte em caso de litígio?
- [ ] Como se prova que o descarte ocorreu (registro de execução, contagem, verificação)?
- [ ] Qual o custo de armazenamento, replicação e backup ao longo do prazo?
- [ ] Requisitos de ciclo de vida estão no documento de requisitos não funcionais, com critério de aceite?

**Ao revisar**

- [ ] Todo conjunto tem dono, finalidade, classificação, prazo e método de descarte registrados?
- [ ] Existe tabela, tópico, bucket ou log sem prazo ou sem job de expiração?
- [ ] Campos coletados e não usados nos últimos ciclos de revisão foram removidos?
- [ ] Cópias derivadas e ambientes não produtivos seguem o prazo do original?
- [ ] O descarte já executou ao menos uma vez em produção e deixou evidência?
- [ ] Suspensões de descarte têm responsável, motivo e data de revisão?
- [ ] O dono ainda existe (saiu da empresa, mudou de área)?
- [ ] A finalidade mudou desde a coleta? Há base legal para a nova?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabelas ou tópicos sem coluna de data de início de contagem nem processo de expiração | Definir gatilho de retenção e job de expurgo antes de ir a produção |
| "Guardamos tudo, depois a gente vê" | Exigir finalidade e prazo na criação; revisar o que existe com o dono |
| Dono registrado como "equipe de dados" ou "TI" | Nomear papel individual com autoridade de decisão; custodiante é outro papel |
| Prazo de retenção definido pelo custodiante por conveniência técnica | Prazo é decisão do dono, fundamentada; custodiante implementa |
| Exclusão na tabela principal, mas dado intacto em índice de busca, cache, lago analítico e backup | Inventariar cópias e propagar a exclusão ([propagação](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)) |
| Campo coletado "porque o formulário do concorrente tem" | Remover; exigir finalidade por campo |
| Logs com dado pessoal completo, mantidos sem prazo | Reduzir o conteúdo do log, aplicar prazo curto e classificação |
| Cópia de produção em ambiente de teste sem prazo nem mascaramento | Gerar dados sintéticos ou mascarar ([dados fora de produção](./14-dados-de-producao-fora-de-producao.md)) |
| Descarte previsto na política, mas nunca executado nem testado | Executar, medir, registrar evidência e tratar falha como incidente |
| Arquivo morto sem acesso controlado, sem índice e sem fim | Arquivamento com dono, prazo e controle de acesso ([arquivamento](./08-arquivamento-de-dados.md)) |
| Dado reutilizado para nova finalidade sem decisão | Registrar a nova finalidade, obter aprovação do dono e base legal, ou separar um conjunto novo |
| Ciclo de vida tratado como tarefa de limpeza do fim do projeto | Incluir nos requisitos e na definição de pronto |
| Suspensão de descarte antiga, sem revisão | Todo hold com motivo, responsável e data de revisão |
| Backup considerado "cópia de segurança do arquivo legal" | Separar política de backup da política de arquivamento e retenção |

## Exemplo agnóstico

Registro de ciclo de vida por conjunto de dados, usado como porta de entrada antes de criar qualquer armazenamento (ficha de decisão em esquema neutro):

```yaml
conjunto: pedidos_cliente
dono: gerente_de_produto_vendas        # papel com autoridade de decisão
custodiante: equipe_plataforma_pedidos # opera, protege, elimina
finalidade: "executar e dar suporte ao pedido; cumprir obrigação fiscal"
classificacao: pessoal_comum + financeiro
base: [contrato, obrigacao_legal]
campos:
  - nome: documento_fiscal_cliente
    finalidade: emissao_nota
    justificativa_minimo: "exigido por norma fiscal"
  - nome: endereco_entrega
    finalidade: entrega
    reduzivel_para: nenhum
  - nome: data_nascimento
    decisao: NAO_COLETAR                # sem finalidade
retencao:
  gatilho_inicio: data_conclusao_pedido  # evento, não data de criação
  uso_operacional: 24_meses
  arquivo: 5_anos_apos_conclusao         # fundamento: prazo fiscal
  fim: eliminar
copias:
  - {tipo: indice_busca,       prazo: segue_original, remocao: evento_de_exclusao}
  - {tipo: copia_analitica,    prazo: segue_original, forma: sem_identificador_direto}
  - {tipo: ambiente_teste,     prazo: 0, forma: dados_sinteticos}
  - {tipo: backup,             prazo: 35_dias, restauracao_reaplica_exclusoes: true}
descarte:
  metodo: eliminacao_logica_seguida_de_expurgo_fisico_em_ate_30_dias
  evidencia: registro_de_execucao_com_contagem
suspensao_possivel_por: [litigio, auditoria, ordem_regulatoria]
revisao: anual
```

Ficha de decisão em pseudocódigo (gate de criação):

```
function podeCriarArmazenamento(ficha):
    exigir ficha.dono, ficha.finalidade, ficha.classificacao
    exigir ficha.retencao.gatilho_inicio e ficha.retencao.fim
    para cada campo em ficha.campos:
        exigir campo.finalidade                 # sem finalidade, não existe
    para cada copia em ficha.copias:
        exigir copia.prazo e copia.forma de remoção
    exigir ficha.descarte.metodo e ficha.descarte.evidencia
    se ficha.classificacao inclui pessoal:
        exigir ficha.base e plano de atendimento a direitos do titular
    retornar aprovado_pelo(ficha.dono)
```

## Referências

**Livros**

- DAMA International, *DAMA-DMBOK: Data Management Body of Knowledge* (2ª ed.), capítulos de governança de dados e papéis — https://www.dama.org/cpages/body-of-knowledge — embasa: existência do framework e escopo (princípios, funções, papéis, governança). Página oficial aberta; o texto do livro não foi aberto (citado por conhecimento consolidado: capítulo 3, Governança de Dados, e a noção de dono e steward). A distinção de papéis foi confirmada pela fonte aberta de governo do Reino Unido listada em Sites.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 1 (confiabilidade, escalabilidade, manutenibilidade) e capítulo 12 (privacidade e uso de dados, "Doing the Right Thing") — https://dataintensive.net/ — embasa: tratamento de dados como parte do desenho do sistema e como responsabilidade, e não só como ativo. Página oficial aberta; texto dos capítulos não aberto (não aberto: citado por conhecimento consolidado). A regra de dado como passivo está confirmada pelo artigo do blog abaixo.

**Artigos/papers**

- NIST, *NIST Privacy Framework: A Tool for Improving Privacy through Enterprise Risk Management, Version 1.0* (16/01/2020) — https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.01162020.pdf — embasa: definição de ciclo de vida completo (coleta a descarte); subcategorias CT.PO-P4 (ciclo de vida alinhado ao desenvolvimento do sistema), CT.DM-P4 e CT.DM-P5 (acesso para exclusão; destruição conforme política) e GV.PO-P1 (retenção como condição de política); alinhar o ciclo de vida de dados ao ciclo de vida do sistema.

**Blogs**

- Martin Fowler, *Datensparsamkeit* — https://martinfowler.com/bliki/Datensparsamkeit.html — embasa: minimização; dado como alvo e passivo; o ônus de justificar a coleta é de quem coleta; exemplos de coleta reduzida (hash de IP, octetos parciais).

**Sites/guias de referência**

- UK Government (Central Digital and Data Office), *Data ownership model* — https://www.gov.uk/government/publications/data-ownership-in-government/data-ownership-model — embasa: papéis de dono e custodiante (o dono define retenção e acesso; o custodiante captura, armazena e descarta conforme os requisitos do dono) e steward.
- Presidência da República (Brasil), Lei nº 13.709/2018 (LGPD), texto compilado — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13709compilado.htm — embasa: art. 5º (controlador, operador, encarregado, eliminação), art. 6º (finalidade, necessidade, transparência, segurança, prevenção, responsabilização), art. 15 (término do tratamento) e art. 16 (eliminação e exceções de conservação).
- ICO (autoridade de proteção de dados do Reino Unido), orientação sobre limitação de armazenamento e minimização — as páginas oficiais retornaram erro 403 ao acesso automatizado e não foram abertas; o conteúdo (política com prazos padrão, revisão periódica, apagar ou anonimizar) foi confirmado apenas por resumo de busca e por isso não é citado como fonte aberta.
