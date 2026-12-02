---
assunto: ciclo-de-vida-dos-dados
topico: propagacao-da-exclusao-e-eliminacao-definitiva
resumo: "Como fazer um dado excluído desaparecer de todas as cópias (réplicas, caches, índices, analítico, logs, eventos, backups, terceiros), com rastreio do pedido, eliminação criptográfica, tratamento de backups e evidência."
quando_ler: "ao projetar a exclusão de dados pessoais que existem em mais de um sistema, ao usar logs ou eventos imutáveis com dados pessoais, ao decidir entre descartar chave ou apagar o dado, ou ao responder a auditor sobre eliminação em backups e terceiros"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/11-restore-testado, ciclo-de-vida-dos-dados/15-direitos-do-titular, seguranca-por-design, arquitetura-e-estilos, escalabilidade-e-performance, mensageria-e-processamento-assincrono]
---
# Propagação da exclusão e eliminação definitiva

## Conceitos

**Exclusão lógica × eliminação definitiva.** Marcar um registro como excluído (ver [Soft delete × hard delete](./05-soft-delete-e-hard-delete.md)) não elimina nada. Eliminar é tornar o dado irrecuperável, para um nível de esforço definido, em todas as cópias. A LGPD define eliminação como a exclusão do dado armazenado "independentemente do procedimento usado": o método é livre, o resultado (inacessibilidade real) não é.

**Cópia derivada.** Todo dado pessoal tem uma cópia primária e N cópias derivadas, criadas por replicação, cache, indexação, ETL, exportação, log, evento, backup ou envio a terceiro. Exclusão correta é um problema de grafo: do registro primário, percorrer todas as arestas de derivação. Sem inventário dessas arestas ([Inventário e classificação](./02-inventario-e-classificacao-de-dados.md)) a propagação é impossível; o que não está mapeado não é excluído.

**Exclusão profunda.** Os efeitos da exclusão precisam se propagar por dependências de dados: contagens, agregados, modelos, extratos e relatórios derivados. Em sistemas de armazenamento que gravam fora do lugar (log estruturado, compactação em segundo plano, volumes imutáveis), "excluir" costuma ser só invalidar: o dado físico permanece até a próxima compactação ou reescrita, por tempo potencialmente ilimitado. Eliminação com prazo exige forçar essa reescrita ou usar eliminação criptográfica.

**Eliminação criptográfica (crypto-shredding).** Cifrar o dado com uma chave dedicada ao escopo da exclusão (titular, tenant, registro) e, para eliminar, destruir a chave. O texto cifrado pode permanecer em qualquer cópia, inclusive imutável e em backup, mas torna-se inacessível. Ela converte "apagar N cópias espalhadas" em "destruir 1 chave" (e todas as cópias da chave).

**Carga útil esquecível (forgettable payload).** Alternativa para eventos imutáveis: o evento guarda só identificadores e uma referência; os campos pessoais ficam num repositório separado e mutável. Excluir é apagar o repositório de payload; o evento permanece e a referência passa a resolver para vazio.

**Orquestração do pedido.** O pedido de exclusão é uma entidade de primeira classe: registrado, identificado, dividido em sub-tarefas por sistema, rastreado até a confirmação de cada uma, com evidência anexada. Arquitetura de referência com três blocos: (1) registro de sistemas e repositórios que sabe onde o dado de cada titular vive e como acionar a exclusão; (2) motor de fluxo que cria, acompanha e documenta pedidos (inclusive checagem de impedimentos como retenção legal); (3) motor de execução que dispara os comandos de exclusão em cada sistema e aguarda confirmação. Cada dono de sistema implementa e mantém o mecanismo de exclusão do seu sistema, porque a lógica varia e os sistemas estão em geografias diferentes.

**Limites legais, resumidos.** O direito de exclusão não é absoluto: exceções incluem obrigação legal, defesa de direitos em processo e fins de arquivo/pesquisa (ver [Retenção legal e suspensão de descarte](./04-retencao-legal-e-suspensao-de-descarte.md)). Quem repassou dados a terceiros deve comunicar a eliminação aos destinatários, salvo se comprovadamente impossível ou de esforço desproporcional (GDPR art. 19; LGPD art. 18, § 6º). Quem tornou o dado público deve tomar medidas razoáveis, considerando tecnologia e custo, para informar outros controladores (GDPR art. 17(2)). O fluxo de atendimento ao titular fica em [Direitos do titular](./15-direitos-do-titular.md).

## Regras

1. **DEVE** tratar a exclusão como processo com identificador, estado e prazo, não como um `DELETE` isolado. Porque: sem rastreio não há como saber o que falta nem provar o que foi feito.
2. **DEVE** manter um mapa de derivação (do inventário) que liste, para cada categoria de dado pessoal, todas as cópias e o mecanismo de eliminação de cada uma. Porque: a propagação só alcança o que está mapeado.
3. **DEVE** definir um identificador de exclusão estável (chave do titular ou do escopo) presente em todas as cópias derivadas, ou ao menos resolvível para elas. Porque: cópias que não carregam a chave do titular não podem ser localizadas.
4. **DEVE** separar sub-tarefas por sistema, cada uma com dono, estado (pendente, em andamento, concluída, falhou, isenta por retenção) e evidência. Porque: o pedido só termina quando todas as sub-tarefas terminam.
5. **DEVE** tornar cada passo de exclusão idempotente e reexecutável. Porque: confirmações se perdem, filas reentregam e execuções falham no meio; reexecutar não pode causar erro nem efeito duplicado.
6. **DEVE** impedir a recriação do dado excluído a partir de fontes que o ainda contêm (réplica atrasada, reprocessamento, importação de arquivo, restore). Porque: sem isso o dado ressurge e a exclusão é desfeita.
7. **DEVE** definir, por tipo de cópia, o prazo máximo até a eliminação efetiva (ex.: ativo, réplicas, caches, índices, analítico, backups) e documentá-lo como política. Porque: a garantia é um prazo por camada, e backups terão o maior.
8. **DEVE** excluir em cadeia os dados derivados: índices de busca, caches, visões materializadas, tabelas analíticas, extratos e arquivos exportados. Porque: a cópia derivada é dado pessoal enquanto permitir reidentificação.
9. **DEVE** garantir que dados pessoais não entram em registros de log, eventos e mensagens sem decisão explícita, e que, quando entrarem, haja mecanismo de eliminação (criptográfica ou carga esquecível). Porque: apagar dentro de estruturas só de acréscimo é caro ou inviável; evitar a entrada é a solução mais barata.
10. **DEVE** executar a eliminação em backups por expiração natural (rotação com retenção conhecida) e registrar as exclusões pendentes para reaplicação após um restore. Porque: reescrever backups imutáveis é impraticável, mas restaurar sem reaplicar ressuscita o dado (ver [Estratégia de backup](./10-estrategia-de-backup.md) e [Restore testado](./11-restore-testado.md)).
11. **DEVE** manter o registro das exclusões (o que precisa ser reaplicado) sem conter o dado excluído: apenas identificador, escopo, data e tipo, e preferivelmente identificador não reversível. Porque: o registro não pode reintroduzir o dado pessoal que serve para apagar.
12. **DEVE** comunicar a eliminação aos destinatários que receberam os dados (processadores, parceiros, serviços de terceiros), exigir confirmação e registrar a resposta; quando impossível ou desproporcional, registrar a justificativa. Porque: a obrigação do controlador não termina na fronteira do sistema.
13. **DEVE** anexar evidência a cada sub-tarefa concluída (identificador da execução, sistema, escopo, momento, resultado, contagem de itens afetados) e guardar o dossiê do pedido sem dado pessoal além do mínimo. Porque: auditor e titular pedem prova, e a prova não pode ser nova cópia do dado.
14. **DEVE** checar impedimentos (retenção legal, litígio, obrigação regulatória) antes de executar e registrar a isenção por sub-tarefa, parcial quando só parte dos dados é retida. Porque: excluir dado sob suspensão é violação tão grave quanto reter indevidamente.
15. **DEVE** usar eliminação criptográfica só com chave isolada por escopo de exclusão, material cifrado de ponta a ponta nas cópias e destruição comprovada de todas as cópias da chave (incluindo backups de chaves). Porque: chave compartilhada entre titulares apaga todos juntos; cópia esquecida da chave desfaz a eliminação.
16. **DEVERIA** priorizar, no projeto, o desenho que evita cópias: referenciar em vez de copiar, derivar sob demanda, limitar vida de caches e exportações. Porque: cada cópia é uma exclusão a mais a orquestrar.
17. **DEVERIA** usar um evento de exclusão publicado em canal confiável para que consumidores apaguem suas cópias locais, com confirmação de retorno, e não depender apenas do evento sem rastreio. Porque: consumidor que perde a mensagem mantém o dado; o motor de fluxo precisa detectar a ausência de confirmação.
18. **DEVERIA** impor, por contrato e por esquema, que consumidores não persistam campos pessoais que não precisem. Porque: o melhor consumidor é o que só guarda referência.
19. **DEVERIA** versionar o procedimento de exclusão de cada sistema e testá-lo com dados sintéticos em ambiente de teste, medindo tempo e residuais. Porque: procedimento nunca exercitado falha na primeira vez real.
20. **DEVERIA** executar verificação periódica de residuais (varredura por identificador em todos os repositórios após a conclusão) e tratar achados como incidente. Porque: apenas o "terminou" dos executores não prova ausência.
21. **DEVERIA** destruir mídia física de acordo com um padrão reconhecido de sanitização, escolhendo a categoria (limpar, expurgar, destruir) pela sensibilidade, e registrar certificado de sanitização. Porque: mídia reformada ou devolvida é a última cópia.
22. **EVITAR** reescrever ou editar backups para remover um titular. Porque: quebra integridade, assinaturas e verificação, e é frágil; prefira expirar e reaplicar.
23. **EVITAR** usar a chave de cifra de volume ou de banco (de escopo amplo) como ferramenta de exclusão por titular. Porque: destruí-la apaga tudo, não apenas o titular.
24. **EVITAR** declarar "excluído" ao usuário antes de a camada primária concluir; mas EVITAR também esperar a conclusão de todas as camadas para negar acesso. Porque: acesso deve ser cortado imediatamente (bloqueio e "beyond use"), a eliminação física segue o cronograma.
25. **EVITAR** reutilizar o identificador do titular excluído para outro titular. Porque: cópias residuais passariam a pertencer, aparentemente, a outra pessoa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado pessoal reside em um único repositório mutável | Hard delete com verificação e prazo de reescrita física definido | Orquestrar exclusão por sistema (regra 4) |
| Dado reside em muitas cópias ou em repositório que reescreve devagar | Orquestração com registro de sistemas e confirmação por sub-tarefa | Considerar eliminação criptográfica para as cópias de difícil alcance |
| Evento ou log é imutável e contém dado pessoal | Mover o dado para carga esquecível ou cifrar por escopo e descartar a chave | Se o evento puder nascer sem dado pessoal, é a melhor opção |
| Titular é identificado por relações (grafo) mesmo sem campos pessoais | Avaliar anonimização real ([Anonimização](./12-anonimizacao.md)); descartar payload não basta | Apagar também as arestas que identificam |
| Precisa de eliminação por titular, recurso e escopo bem definidos | Chave por escopo (titular, tenant, conversa) e destruição auditável | Se o escopo é indefinido, apagar o dado em vez de cifrar |
| Cifrar tudo com uma chave de escopo amplo | Não usar para exclusão individual | Reservar para exclusão do escopo inteiro (ex.: encerramento de tenant) |
| Algoritmo de cifra ou chave podem ser quebrados no horizonte de retenção do texto cifrado | Reavaliar: cópias cifradas que sobrevivem têm vida longa; ressifrar ou apagar de fato | Aceitar só se o risco for baixo e documentado |
| Backups têm retenção finita e conhecida | Deixar expirar e reaplicar exclusões após restore (registro de exclusões) | Se não é possível reaplicar, restringir o uso de restore e documentar |
| Backup contém dado sob exigência de eliminação imediata (ordem, incidente) | Eliminação criptográfica do backup, se estiver cifrado por escopo | Restringir acesso (inacessível a processamento) e eliminar no ciclo seguinte |
| Terceiro recebeu o dado | Enviar pedido de eliminação e exigir confirmação | Se for impossível ou desproporcional, registrar a justificativa e o que foi tentado |
| Há retenção legal sobre parte dos dados | Eliminar o restante, restringir o retido a esse fim e registrar | Se tudo está retido, bloquear uso e agendar a eliminação ao fim da retenção |
| Mídia física sai de operação | Sanitizar conforme sensibilidade e documentar | Destruir fisicamente quando a sanitização não puder ser verificada |

> Nota (posição minoritária): parte dos praticantes entende que o artigo de exclusão se satisfaz removendo o dado das projeções de leitura e mantendo o log de eventos intacto, dependendo da interpretação jurídica. A posição dominante em engenharia é não confiar nisso: o log com dado pessoal legível ainda é tratamento; use carga esquecível ou cifra por escopo.

> Nota (posição minoritária): há quem critique a eliminação criptográfica por depender de que a cifra permaneça forte durante toda a vida do texto cifrado e por exigir rotação; a recomendação dominante a mantém como técnica válida, desde que se registre o risco e se limite a vida do texto cifrado quando possível.

## Checklist

**Ao planejar**

- [ ] Existe inventário atualizado com todas as cópias e derivações de cada categoria de dado pessoal.
- [ ] Cada repositório tem um dono, um procedimento de exclusão e um prazo de eliminação efetiva.
- [ ] Há identificador comum para localizar o titular em todas as cópias.
- [ ] A entidade "pedido de exclusão" tem estados, sub-tarefas, evidência e prazo.
- [ ] Logs, eventos e mensagens foram revistos: dado pessoal evitado ou protegido por carga esquecível ou cifra por escopo.
- [ ] Backups: retenção, rotação e registro de exclusões a reaplicar após restore estão definidos.
- [ ] Os terceiros e seus contratos exigem eliminação e confirmação.
- [ ] Impedimentos legais são consultados antes da execução.
- [ ] Sanitização de mídia física está contratada e prevê certificado.

**Ao revisar**

- [ ] Execuções repetidas do mesmo pedido não causam erro nem dupla exclusão.
- [ ] Sub-tarefa sem confirmação dentro do prazo gera alerta e escalonamento.
- [ ] Não há caminho que recrie o dado excluído (réplica, reprocessamento, importação, restore).
- [ ] Chaves usadas para eliminação criptográfica são isoladas por escopo, e suas cópias, inclusive em backup, são destruídas.
- [ ] O registro de exclusões não contém o dado excluído.
- [ ] A verificação de residuais roda e seus achados são tratados.
- [ ] O dossiê de evidência do pedido existe, é consultável e não duplica dados pessoais.
- [ ] Teste de restore inclui a reaplicação de exclusões e o resultado é verificado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Exclusão só atualiza uma flag no banco primário | Orquestrar eliminação física nas cópias e prazo de reescrita |
| Titular some do produto, mas continua em busca, cache, relatório e arquivo exportado | Incluir derivados no mapa e na orquestração; exclusão em cadeia |
| "Apagamos" e ninguém sabe dizer em quais sistemas | Registro de sistemas e evidência por sub-tarefa |
| Dado pessoal em log de aplicação, evento ou mensagem sem estratégia de eliminação | Retirar do payload; carga esquecível; cifra por escopo |
| Chave única para todos os titulares usada como "eliminação criptográfica" | Chave por escopo de exclusão |
| Cópia da chave destruída permanece em backup de chaves ou em cache | Inventariar e destruir todas as cópias; rotacionar |
| Restore em produção sem reaplicar exclusões | Procedimento de restore que reexecuta o registro de exclusões antes de liberar o acesso |
| Registro de exclusões guarda o CPF, e-mail ou nome do titular em claro | Guardar identificador interno estável ou hash com sal, e escopo |
| Tarefa de exclusão assíncrona sem confirmação, sem retentativa e sem alerta | Idempotência, retentativa, confirmação e alerta de prazo |
| Terceiros nunca são avisados | Fluxo de comunicação com confirmação ou justificativa registrada |
| Backups reescritos manualmente para remover um titular | Expirar, restringir e reaplicar após restore |
| Mídia devolvida ou reciclada sem sanitização documentada | Procedimento padronizado com certificado |
| Prazo de eliminação prometido sem considerar backups e compactação | Prazo por camada, incluindo o pior caso |

## Exemplo agnóstico

Pedido de exclusão com sub-tarefas por sistema, evidência e registro para reaplicação após restore.

```text
entidade PedidoExclusao:
  id, escopo (tipo=TITULAR, ref=titular_id), aberto_em, prazo_limite
  estado: ABERTO | EM_EXECUCAO | CONCLUIDO | CONCLUIDO_COM_ISENCAO | FALHOU
  subtarefas: lista de SubTarefa

entidade SubTarefa:
  sistema, mecanismo (APAGAR | DESCARTAR_CHAVE | REFERENCIA | NOTIFICAR_TERCEIRO)
  estado: PENDENTE | EM_ANDAMENTO | CONCLUIDA | FALHOU | ISENTA
  evidencia: { execucao_id, itens_afetados, concluido_em, resultado }
  motivo_isencao (opcional)

funcao abrir_pedido(titular_id):
  se existe_retencao_legal(titular_id):
      isencoes = consultar_retencoes(titular_id)
  p = novo PedidoExclusao(escopo=titular_id)
  para cada sistema em registro_de_sistemas.onde_vive(titular_id):
      p.subtarefas += SubTarefa(sistema, sistema.mecanismo, PENDENTE)
  para cada terceiro em destinatarios(titular_id):
      p.subtarefas += SubTarefa(terceiro, NOTIFICAR_TERCEIRO, PENDENTE)
  registro_de_exclusoes.gravar(id_interno(titular_id), escopo, data_pedido)  // sem dado pessoal
  bloquear_acesso_imediato(titular_id)
  publicar("exclusao.solicitada", p.id)
  retornar p

funcao executar(subtarefa):                // idempotente
  se subtarefa.estado em {CONCLUIDA, ISENTA}: retornar
  se subtarefa.sistema tem retencao ativa para o escopo:
      subtarefa.estado = ISENTA; motivo = retencao.id; retornar
  r = subtarefa.sistema.excluir(subtarefa.escopo)      // pode demorar horas
  se r.ok:
      subtarefa.evidencia = r.evidencia
      subtarefa.estado = CONCLUIDA
  senao:
      agendar_retentativa(subtarefa)

funcao fechar_pedido(p):
  se todas subtarefas em {CONCLUIDA, ISENTA}:
      verificar_residuais(p.escopo)   // varredura por identificador em todos os repositorios
      p.estado = (algum ISENTA ? CONCLUIDO_COM_ISENCAO : CONCLUIDO)
      dossie.gravar(p, sem_dado_pessoal=true)
  senao se agora > p.prazo_limite: escalar(p)

// carga esquecivel em eventos
evento PedidoCriado { id, cliente_ref, itens_ref, payload_ref }
repositorio_payload[payload_ref] = { nome, endereco, ... }   // mutavel, acesso restrito
excluir(cliente) = repositorio_payload.remover(payload_ref); evento permanece

// cifra por escopo
ao_gravar(dado, titular_id):
  chave = cofre_de_chaves.obter_ou_criar(escopo=titular_id)
  gravar(cifrar(dado, chave))
eliminar(titular_id):
  cofre_de_chaves.destruir(escopo=titular_id)   // todas as copias e versoes da chave
  registrar_evidencia(destruicao_de_chave, titular_id)

// apos restore
procedimento_restore():
  restaurar(backup)
  para cada e em registro_de_exclusoes onde e.data_pedido > backup.data:
      reaplicar(e)             // executa de novo a eliminacao
  validar(zero_residuais_dos_titulares_excluidos)
  liberar_acesso()
```

Cópias e como cada uma é tratada:

| Cópia | Mecanismo preferido | Prazo típico a definir |
|---|---|---|
| Banco primário | Apagar fisicamente (e forçar reescrita) | curto |
| Réplicas e standby | Propagação da exclusão + verificação | curto |
| Cache | Evicção por chave e TTL | curto |
| Índice de busca | Remoção do documento + reindexação | curto a médio |
| Armazém analítico | Remoção por chave do titular ou reconstrução da partição | médio |
| Logs e eventos imutáveis | Não gravar o dado, carga esquecível ou cifra por escopo | conforme mecanismo |
| Exportações e arquivos | Apagar por inventário, expirar por política | médio |
| Backups | Expiração natural + reaplicação após restore (ou descarte de chave) | até o fim da retenção |
| Terceiros | Notificação e confirmação | contratual |
| Mídia física | Sanitização com certificado | no descarte da mídia |

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 11 (derivação de dados, imutabilidade e exclusão em logs) e 12 (privacidade e rastreamento) — (não aberto: citado por conhecimento consolidado) — embasa: a exclusão em estruturas de acréscimo ser, na prática, tornar o dado difícil de recuperar, e o dado derivado precisar acompanhar a fonte; a regra é confirmada por https://disc.bu.edu/papers/debull22-athanassoulis e https://arxiv.org/pdf/1911.00498.
- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers* — (não aberto: citado por conhecimento consolidado) — embasa: tratamento da exclusão como fluxo de engenharia sobre inventário; a regra é confirmada pela arquitetura de https://arxiv.org/pdf/1910.13784.

**Artigos/papers**

- "Forgotten@Scale: A Practical Solution for Implementing the Right To Be Forgotten in Large-Scale Systems" — https://arxiv.org/pdf/1910.13784 — embasa: registro de sistemas, motor de fluxo, motor de execução, evidência por sub-tarefa, retenção que pode sobrepor a exclusão e sistemas com exclusão que levam horas ou dias.
- "Building Deletion-Compliant Data Systems" — https://disc.bu.edu/papers/debull22-athanassoulis — embasa: exclusão lógica em armazenamento fora do lugar não garante eliminação persistente nem prazo.
- "GDPR Anti-Patterns: How Design and Operation of Modern Cloud-scale Systems Conflict with GDPR" — https://arxiv.org/pdf/1911.00498 — embasa: eliminação efetiva em nuvem pode levar até 180 dias, com backups redundantes e distribuídos, e a ausência de prazo claro de exclusão como antipadrão.
- NIST SP 800-88 Rev. 1 (retirada em 26/09/2025) — https://csrc.nist.gov/pubs/sp/800/88/r1/final — embasa: sanitização como tornar o acesso ao dado inviável, escolha pela classificação de confidencialidade, existência de certificado de sanitização e de eliminação criptográfica (apenas como palavra-chave na página aberta).
- NIST SP 800-88 Rev. 2, *Guidelines for Media Sanitization* (set/2025) — https://csrc.nist.gov/pubs/sp/800/88/r2/final — embasa: versão vigente do padrão de sanitização (só o resumo da página foi lido).
- GDPR, art. 17 — https://gdpr-info.eu/art-17-gdpr/ — embasa: fundamentos, dever de informar outros controladores e exceções do direito de exclusão.
- GDPR, art. 19 — https://gdpr-info.eu/art-19-gdpr/ — embasa: notificação aos destinatários, salvo impossibilidade ou esforço desproporcional.
- LGPD (Lei 13.709/2018), arts. 5º XIV, 15, 16 e 18 VI e § 6º — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: definição de eliminação, hipóteses de conservação e comunicação a agentes com quem os dados foram compartilhados.

**Blogs**

- Mathias Verraes, "Forgettable Payloads" — https://verraes.net/2019/05/eventsourcing-patterns-forgettable-payloads/ — embasa: separação do payload pessoal em repositório mutável, custo de acoplamento e limite quando a reidentificação ocorre por relações.
- Michiel Rook, "Event sourcing and the GDPR" — https://www.michielrook.nl/2017/11/event-sourcing-gdpr/ — embasa: cifra por titular e descarte de chave, carga fora do evento, remoção apenas das projeções, e a crítica sobre vida útil das chaves.

**Sites/guias de referência**

- Documentação pública de segurança de um provedor de nuvem, "Data deletion on Google Cloud" — https://docs.cloud.google.com/docs/security/deletion — embasa: pipeline de pedido, exclusão lógica com janela de recuperação, remoção dos sistemas ativos, expiração de backups no ciclo normal, eliminação criptográfica antecipando a expiração, destruição de mídia e prazo máximo de cerca de 180 dias.
