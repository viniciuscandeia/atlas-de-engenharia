---
assunto: componentes-comuns-de-produto
topico: correcao-manual-de-dados
resumo: "Como alterar dados de produção fora do fluxo normal com segurança: hierarquia de ferramentas, correção pela camada de domínio, simulação, aprovação por segunda pessoa, lotes, registro antes/depois, reversão e propagação."
quando_ler: "ao projetar o caminho para corrigir dados de produção em massa ou pontualmente, ao escrever ou revisar um script de correção, ou ao decidir se uma correção recorrente deve virar funcionalidade"
relacionados: [componentes-comuns-de-produto/25-arquitetura-de-backoffice, componentes-comuns-de-produto/26-impersonacao-auditada, componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Correção manual de dados em produção

## Conceitos
**Correção manual de dados** é qualquer alteração de dados de produção feita por uma pessoa fora do caminho normal do produto (tela, API pública, processo agendado). Existe porque defeitos, importações erradas, incidentes e casos de suporte deixam dados em estado que nenhuma funcionalidade sabe consertar. É uma operação de alto risco: ignora validações da interface, pode violar invariantes, não dispara (ou dispara de forma errada) efeitos colaterais e, feita direto no armazenamento, deixa derivados (índices de busca, caches, relatórios, eventos) divergentes.

**Hierarquia de preferência** (do mais seguro ao mais perigoso):

1. **Ação de produto**: tela ou endpoint existente, usado por quem tem papel para isso (inclui as ferramentas de [backoffice](./25-arquitetura-de-backoffice.md) e, quando preciso agir como o usuário, a [impersonação auditada](./26-impersonacao-auditada.md)).
2. **Comando administrativo**: operação nomeada, parametrizada, com permissão, validação, simulação e registro embutidos, que chama a camada de domínio.
3. **Script revisado e versionado**: código de uso único que também chama a camada de domínio, passa por revisão e roda por um executor controlado.
4. **Alteração direta no armazenamento** (SQL/escrita crua): último recurso; só quando as camadas acima não alcançam o dado (ex.: estado que o domínio rejeita) e com todas as salvaguardas abaixo.

**Camada de domínio** é o código que aplica regras de negócio, invariantes, máquina de estados e dispara efeitos (eventos, notificações, atualização de índice, lançamentos contábeis). Corrigir por ela reaproveita essas garantias; corrigir por baixo delas as contorna.

**Modelo mental**: a correção é uma *mudança de código de produção* com dados como alvo. Recebe o mesmo rigor de uma entrega: especificação, revisão, teste (simulação), execução controlada, observação e plano de reversão. O princípio dos "quatro olhos" (separação de funções) impede que a mesma pessoa proponha, aprove e execute.

Fora do escopo (ver tópicos próprios): migrations de schema e backfill em [banco-de-dados](../banco-de-dados/15-migrations-de-schema.md); histórico de linhas como modelagem e política de auditoria/retenção em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); restore de backup em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); resposta a incidentes em [observabilidade-e-operacao](../observabilidade-e-operacao/); revisão de código como prática em [sociotecnico](../sociotecnico/).

## Regras

1. **DEVE** seguir a hierarquia de preferência e registrar por que degraus superiores não serviram. Porque: cada degrau abaixo perde validações, efeitos colaterais e registro.
2. **DEVE** corrigir pela camada de domínio sempre que possível, nunca por escrita crua em tabelas com regras de negócio. Porque: preserva invariantes, máquina de estados, eventos, atualização de índices e lançamentos derivados.
3. **DEVE** vincular toda correção a um chamado (motivo, solicitante, impacto), com identificador gravado no registro de execução. Porque: sem motivo rastreável a ação é inauditável e a revisão não sabe o que validar.
4. **DEVE** ter simulação (dry run) obrigatória antes da execução real, que informa a contagem de registros afetados e amostra de antes/depois, usando exatamente o mesmo seletor da execução. Porque: contagem inesperada é o sinal mais barato de seletor errado.
5. **DEVE** abortar a execução real se a contagem diferir da simulação aprovada além de tolerância definida, ou exceder um teto de impacto. Porque: o dado muda entre simulação e execução; o teto limita o dano de um seletor frouxo.
6. **DEVE** exigir aprovação de uma segunda pessoa sobre o conteúdo exato do que será executado (script + parâmetros + contagem), com quem executa distinto de quem escreveu quando o risco for alto. Porque: separação de funções reduz erro e abuso; aprovação vaga ("pode rodar") vira carimbo.
7. **DEVE** garantir que o aprovador possa recusar e tenha contexto (quem, o quê, quantos, por quê). Porque: aprovação sem contexto ou sob pressão hierárquica é teatro.
8. **DEVE** executar em lotes pequenos, com transação por lote, pausa entre lotes, progresso visível e interruptor de parada (kill switch) verificado antes de cada lote. Porque: limita bloqueios, permite abortar no meio e confina o erro.
9. **DEVE** tornar o script idempotente e reexecutável (selecionar apenas o que ainda precisa de correção; marcar o que foi feito). Porque: falha no meio de uma execução é normal e a retomada não pode duplicar efeitos.
10. **DEVE** registrar, por registro alterado, valor anterior, valor novo, executor, aprovador, chamado, versão do script e horário, em armazenamento que o executor não consiga editar. Porque: é a base da auditoria e da reversão.
11. **DEVE** ter plano de reversão pronto antes de executar: snapshot de antes ou script inverso testado, com janela de retenção definida. Porque: correção errada é mais provável que se descubra depois da execução.
12. **DEVE** corrigir dados financeiros por lançamentos compensatórios (estorno, ajuste, novo lançamento), nunca editando ou apagando lançamento existente. Porque: histórico contábil é imutável; ver [razão de partidas dobradas](./18-razao-contabil-de-partidas-dobradas.md).
13. **DEVE** propagar a correção aos sistemas derivados (índice de busca, caches, projeções, relatórios, warehouse, integrações externas) e verificar a convergência depois. Porque: escrita que ignora o domínio deixa derivados desatualizados; ver [sincronização do índice](./08-sincronizacao-e-reindexacao-do-indice.md).
14. **DEVE** guardar o script no repositório de código, versionado, com revisão e nome que referencie o chamado, e executá-lo por um executor que registre a execução. Porque: script em terminal ou colado em console é irreproduzível e inauditável.
15. **DEVE** usar credencial dedicada e de menor privilégio para o executor, concedida por tempo limitado, em vez do acesso pessoal permanente de quem executa. Porque: reduz o raio de dano e liga a execução a uma aprovação.
16. **DEVERIA** executar primeiro em um subconjunto pequeno (canário de 1 a poucos registros reais), verificar, e só então liberar o restante. Porque: erros de lógica aparecem em dados reais antes de se espalharem.
17. **DEVERIA** gerar logs em três momentos por registro (antes, depois com sucesso, depois com falha e motivo) e enviar resumo ao final aos interessados. Porque: permite reconstruir o que aconteceu sem reabrir o banco.
18. **DEVERIA** testar o script contra cópia de dados de produção (anonimizada quando exigido) ou ambiente equivalente. Porque: dado real tem casos que fixtures não têm.
19. **DEVERIA** definir risco da correção (ambiente, tabela, volume, financeiro) e escalar a aprovação conforme o risco: pequeno ajuste a um par; massa em dado financeiro a dono do dado mais responsável técnico. Porque: aprovação uniforme ou paralisa o suporte ou vira carimbo.
20. **DEVERIA** revisar periodicamente as correções executadas e transformar as recorrentes em funcionalidade (ação de produto, comando administrativo, validação preventiva ou correção da causa raiz). Porque: correção repetida é defeito ou lacuna de produto.
21. **DEVERIA** tornar óbvio em qual ambiente e em qual alvo se está operando (rótulo, cor, confirmação do nome do alvo). Porque: erro de alvo (ambiente ou servidor trocado) é causa clássica de perda de dados.
22. **EVITAR** executar SQL ou comandos ad hoc diretamente num console de produção. Porque: sem revisão, sem simulação, sem registro e sem reversão.
23. **EVITAR** seletor sem limite ou sem condição explícita, e escrita sem contagem esperada. Porque: a ausência de condição atinge a tabela inteira.
24. **EVITAR** desabilitar gatilhos, constraints, validações ou auditoria para "facilitar" a correção. Porque: elimina exatamente as proteções que a correção precisa respeitar; se for inevitável, exija aprovação específica e reative com verificação.
25. **EVITAR** tratar acesso direto como serviço rotineiro de suporte. Porque: uso frequente indica ausência da ferramenta certa e normaliza o risco; meça e elimine (regra 20).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe ação de produto que faz a correção | Use-a (pelo backoffice, com perfil adequado) | Próxima linha |
| A correção se repete ou há volume (mais que algumas dezenas) e o domínio a suporta | Crie comando administrativo com simulação, teto e registro | Script revisado chamando a camada de domínio |
| A camada de domínio rejeita o estado a corrigir (estado inválido herdado) | Script revisado com função de domínio dedicada para reparo, ou, em último caso, escrita direta com aprovação reforçada | Corrija por domínio |
| Dado financeiro/contábil | Lançamento compensatório pelo razão | Nunca editar lançamento; para dado não financeiro, atualizar com registro antes/depois |
| Dados com histórico próprio (versionados) | Crie nova versão/registro corretivo mantendo a anterior | Atualização in loco com registro antes/depois |
| Simulação deu contagem diferente da esperada | Pare, reajuste o seletor, refaça a simulação e a aprovação | Prossiga ao canário |
| Impacto pequeno e ambiente não produtivo | Revisão por um par | Em produção com dado sensível/financeiro: dono do dado + responsável técnico |
| Urgência (incidente) e não há aprovador imediato | Acesso emergencial (break-glass) com registro reforçado e revisão posterior obrigatória | Fluxo normal de aprovação |
| Mesma correção pedida pela terceira vez | Abra item para funcionalidade ou correção da causa | Manter o procedimento |
| Alteração envolve contas de cliente específicas | Registre o consentimento/base do pedido no chamado; use impersonação auditada se o objetivo for reproduzir a visão do usuário | Execução sem acesso à conta |
| Derivados dependem do dado (busca, cache, relatório) | Reindexe/invalide/recalcule os afetados após o lote e verifique | Se o domínio emite eventos, deixe o fluxo normal propagar |

> Nota (posição minoritária): parte da literatura de processo (ex.: gestão de mudanças ad hoc de banco) trata a alteração direta via SQL revisado como fluxo legítimo de primeira classe, com revisão automática, aprovação e snapshot; a posição dominante em engenharia de produto é manter a hierarquia e usar SQL direto só como último recurso. Se adotar o fluxo de SQL revisado, aplique todas as regras acima (simulação, aprovação, snapshot, registro) a ele.

> Nota (aprovação): a aprovação por segunda pessoa só funciona se a cultura permitir recusa. Em organizações com forte hierarquia, escale aprovadores para um grupo independente ou audite uma amostra das aprovações.

## Checklist
**Ao planejar**

- [ ] Existe ação de produto ou comando administrativo que resolve? Registrado por que não serve.
- [ ] Chamado aberto com motivo, solicitante, impacto e identificador.
- [ ] O seletor está definido por condição explícita; contagem esperada estimada.
- [ ] A correção passa pela camada de domínio (invariantes e efeitos preservados) ou há justificativa aprovada.
- [ ] Dado financeiro: plano de lançamentos compensatórios, sem edição de histórico.
- [ ] Plano de reversão (snapshot ou inverso) definido e testável; retenção definida.
- [ ] Lista de derivados a atualizar (índices, caches, projeções, relatórios, integrações) e como verificar.
- [ ] Definido quem aprova, quem executa, tamanho do lote, teto de impacto e critério de parada.
- [ ] Efeitos colaterais externos (e-mail, cobrança, webhook) avaliados: suprimir, adiar ou permitir de propósito.

**Ao revisar**

- [ ] Script no repositório, versionado, com referência ao chamado, idempotente e reexecutável.
- [ ] Simulação executada com o mesmo seletor; contagem e amostra antes/depois anexadas.
- [ ] Execução aborta se a contagem diverge ou o teto é excedido.
- [ ] Lotes com transação, pausa, kill switch e progresso.
- [ ] Registro por registro (antes, depois, executor, aprovador, chamado, versão) em armazenamento protegido.
- [ ] Credencial dedicada, temporária; executor distinto do autor quando o risco é alto.
- [ ] Constraints, gatilhos e auditoria permanecem ativos.
- [ ] Verificação pós-execução: contagem, invariantes, convergência dos derivados, amostra manual.
- [ ] Correção recorrente? Item aberto para virar funcionalidade.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Engenheiro cola `UPDATE` num console de produção | Executor controlado com script versionado, simulação e aprovação |
| Correção por SQL em tabela com regra de negócio; índice de busca ou saldo derivado divergente depois | Corrigir pela camada de domínio; reindexar/recalcular afetados |
| Seletor sem condição ou sem limite; "atualizou 2 milhões de linhas" no lugar de 200 | Contagem esperada, teto de impacto e abortar na divergência |
| Aprovação por "ok" no chat sem ver o script ou a contagem | Aprovação sobre o conteúdo exato (script, parâmetros, contagem, amostra) |
| Quem escreve o script também aprova e executa | Separar funções; escalar o risco ao dono do dado |
| Valor anterior perdido; impossível desfazer | Registro antes/depois e snapshot por lote, com retenção |
| Lançamento financeiro editado ou apagado | Lançamento compensatório de estorno e novo lançamento |
| Script roda uma segunda vez e duplica efeito | Idempotência por marcação de itens já tratados |
| Script grande em transação única, bloqueando tabelas e sem como parar | Lotes, pausa, kill switch e progresso |
| Constraint ou auditoria desligada "só para esta correção" | Corrigir de forma que respeite as constraints; exceção com aprovação específica e reativação verificada |
| Mesmo tipo de correção a cada mês | Funcionalidade, validação preventiva ou correção da causa |
| Acesso de escrita permanente para suporte ou engenharia | Credencial temporária ligada à aprovação e ao chamado |
| Engenheiro apagou o servidor errado | Identificação clara do alvo, confirmação do nome, credenciais separadas por ambiente |
| Correção dispara e-mails ou cobranças em massa ao cliente | Avaliar e suprimir efeitos colaterais externos antes do lote |

## Exemplo agnóstico
Esquema neutro do registro de correções e do script de um comando administrativo.

```
tabela correcao_execucao(
  id, chamado_id, script_nome, script_versao,
  autor, aprovador, executor,
  parametros_json, conteudo_hash,   -- hash(script e versão, parâmetros, contagem_simulada), fixado na aprovação
  contagem_simulada, contagem_executada,
  teto_impacto, estado,           -- simulada | aprovada | executando | pausada | concluida | abortada
  posse_ate,                      -- validade da posse do executor, renovada a cada lote
  criada_em, aprovada_em, concluida_em)

tabela correcao_item(
  execucao_id, entidade, entidade_id,
  antes_json, depois_json, resultado, erro, aplicado_em)
  -- somente inserção para o executor; sem update/delete; único (execucao_id, entidade, entidade_id)

funcao simular(script, parametros):
  alvo = script.selecionar(parametros)        -- mesmo seletor da execução
  exec = criar_execucao(estado="simulada", contagem_simulada=contar(alvo))
  retornar exec, amostra(alvo, n=20, com_depois=script.calcular(item))

funcao aprovar(exec_id, aprovador):
  exigir aprovador != exec.autor
  exigir aprovador != exec.executor quando risco(exec) == alto
  atualizar exec: estado = "aprovada", conteudo_hash = hash(script, versao, parametros, contagem_simulada)
    onde estado = "simulada"                  -- o aprovador viu exatamente isto

funcao executar(exec_id):
  atualizar exec: estado = "executando", posse_ate = agora + prazo
    onde id = exec_id e (estado em ("aprovada", "pausada") ou (estado = "executando" e posse_ate < agora))
  se afetou 0 linhas: sair                            -- outro executor está com ela
  se hash(script, versao, parametros, contagem_simulada) != exec.conteudo_hash: abortar(exec, "conteúdo mudou"); retornar
  alvo = exec.script.selecionar(exec.parametros)      -- só o que falta corrigir
  restante = exec.contagem_simulada - contar(correcao_item de exec)   -- na retomada, desconta o já feito
  se contar(alvo) fora de tolerancia(restante) ou contar(alvo) > exec.teto_impacto:
      abortar(exec, "contagem divergente"); retornar
  para cada lote em particionar(alvo, tamanho=100):
      se kill_switch_ligado(): estado = "pausada"; retornar     -- retomável; divergência é que aborta
      iniciar transacao
        travar exec, exigir que a posse ainda seja minha; renovar posse_ate
        para item em lote sem correcao_item nesta execução:
          antes = ler(item)
          depois = camada_de_dominio.corrigir(item, exec.script)  -- invariantes e eventos
          gravar correcao_item(exec.id, item, antes, depois, "ok")
      confirmar transacao
      esperar(pausa); publicar_progresso(exec)
  exec.estado = "concluida"
  disparar verificacao_de_derivados(exec)   -- reindexar, invalidar cache, recalcular projeções

-- dado financeiro: corrigir(item) emite lançamentos compensatórios:
--   estorno(lançamento_original)  +  novo_lançamento(valor_correto)
-- reversao(exec_id): para cada correcao_item, aplicar o inverso pela camada de dominio,
--   registrando nova execução vinculada à original
```

## Referências
**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 26 "Data Integrity: What You Read Is What You Wrote" — https://sre.google/sre-book/data-integrity/ — embasa: replicação não é recuperabilidade, defesa em profundidade (exclusão lógica, backups, detecção precoce), validação fora de banda, perigo de operações destrutivas em lote, testar a recuperação.
- Adkins, Beyer, Blankinship, Lewandowski, Oprea, Stubblefield, *Building Secure and Reliable Systems*, cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: autorização por múltiplas partes, aprovação granular, risco de carimbo, justificativas estruturadas, registro à prova de adulteração, uso excepcional de break-glass.
- Campbell, Majors, *Database Reliability Engineering* (não aberto: citado por conhecimento consolidado), caps. sobre gestão de risco e mudanças — embasa: tratar mudança em dados como mudança de produção com revisão e reversibilidade (regra confirmada também pelas fontes abertas acima).

**Artigos/papers**

- NIST SP 800-53, controle AC-5 Separation of Duties (resumo por espelho secundário, não o texto oficial) — https://www.upguard.com/compliance/nist-sp-800-53/ac/ac-5 — embasa: separação de funções, quem inicia não aprova, matriz de funções conflitantes, controles compensatórios como aprovação dupla.

**Blogs**

- Bytebase, "How to handle adhoc database data change" — https://bytebase.com/blog/how-to-handle-adhoc-database-data-change/ — embasa: fluxo solicitar/autorizar/executar/registrar, contagem prévia, aprovação por risco, snapshot e reversão, vínculo ao chamado, correções recorrentes fora do fluxo.
- Aseder, "Updating production data script checklist" (DEV Community) — https://dev.to/aseder/updating-production-data-script-checklist-50jn — embasa: reversibilidade, logs antes/depois, kill switch, execução parcial, progresso, tratar o script como código de produção.
- GitLab, "Postmortem of database outage of January 31" — https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ — embasa: erro de alvo em operação manual destrutiva, identificação do host, replicação não é backup, recuperação praticada.

**Sites/guias de referência**

- Google SRE Book (índice online) — https://sre.google/sre-book/table-of-contents/ — embasa: localização do capítulo de integridade de dados e dos capítulos de cultura de postmortem e testes.
