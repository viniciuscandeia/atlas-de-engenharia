---
assunto: ciclo-de-vida-dos-dados
topico: restore-testado
resumo: "Backup só vale como capacidade de recuperação comprovada: restore automatizado e periódico, validação do dado restaurado, tempo medido, restauração parcial e tratamento pós-restore."
quando_ler: "ao desenhar a verificação de backups, ao definir RTO/RPO mensuráveis, ao planejar recuperação de exclusão acidental ou corrupção lógica, ou ao escrever o que fazer depois de um restore"
relacionados: [ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/09-auditoria-de-dados, ciclo-de-vida-dos-dados/15-direitos-do-titular, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Restore testado e verificação de backups

## Conceitos

**Backup não testado é hipótese.** Ninguém quer fazer backup; quer-se restaurar. A unidade de valor é o restore bem-sucedido dentro do tempo e do ponto de dados prometidos. Backup é o custo que se paga para ter essa capacidade; a capacidade só existe depois de exercida de ponta a ponta.

**Modos de falha de um backup** (todos invisíveis até o dia do restore):

- ausente ou vazio (job "sucesso" que gravou nada);
- incompleto (falta uma tabela, um volume, um segmento do log de transações);
- corrompido silenciosamente (mídia, transferência, bug de escrita);
- incompatível (versão da ferramenta de backup diferente da versão do armazenamento; formato mudou);
- inacessível (chave de criptografia perdida, credencial expirada, cofre offsite que depende de pessoa ou horário);
- lento demais (cabe no RPO, estoura o RTO);
- consistente em si, mas errado para o negócio (restaura sem erro e traz dado semanticamente quebrado, por exemplo referências órfãs).

**Termos**

- **RPO** (recovery point objective): quanto dado recente pode ser perdido. Medido no teste como a distância entre o instante-alvo e o último dado presente no restaurado.
- **RTO** (recovery time objective): tempo máximo de indisponibilidade tolerado. Medido no teste do início do restore até o fim da validação, não até o "processo terminou".
- **Restore completo**: reconstrói o armazenamento inteiro. **Restore pontual no tempo (PITR)**: reconstrói o estado em um instante escolhido, combinando uma cópia base com o log de mudanças. **Restore parcial**: recupera um subconjunto (registro, tabela, cliente) sem reverter o sistema.
- **Ponto de confiança (trust point)**: dado imutável já verificado uma vez; não precisa ser reverificado integralmente a cada ciclo.
- **Validador**: verificação fora de banda que confere invariantes do dado dentro e entre armazenamentos, de forma contínua.

**Replicação não é recuperação.** Réplicas copiam exclusões acidentais e corrupção em segundos. Elas protegem contra falha de máquina, não contra erro lógico. O mesmo vale para versionamento que não retém exclusões.

**Perda mais comum e mais difícil.** A perda visível ao usuário mais frequente vem de bug de software que apaga dados ou quebra integridade referencial. O caso mais difícil é a corrupção sutil descoberta semanas ou meses depois, quando a janela de retenção curta já expirou. Por isso o teste de restore precisa cobrir recuperação do passado, não só do dado mais recente.

**Quatro camadas de capacidade** (cada uma testada separadamente):

1. o artefato de backup existe e é íntegro;
2. o restore executa e termina no ambiente alvo;
3. o dado restaurado é correto (técnica e semanticamente);
4. a aplicação funciona sobre o dado restaurado e o tempo total cabe no RTO.

Teste que para na camada 1 ou 2 é o antipadrão mais comum.

## Regras

### Teste contínuo e automatizado

1. **DEVE** executar restore real e automatizado, em agenda, em ambiente isolado, sem depender de exercício manual esporádico. Porque: testes manuais ocasionais ficam desatualizados quando a carga e o esquema mudam, e só um teste de ponta a ponta justifica confiança.
2. **DEVE** restaurar pelo mesmo caminho e com o mesmo procedimento que será usado em produção (mesma ferramenta, mesma mídia, mesmas credenciais de recuperação). Porque: um restore por atalho de teste não prova o caminho real.
3. **DEVE** isolar o ambiente de teste de restore da produção (rede, credenciais, filas, integrações externas, envio de e-mail). Porque: um restaurado com conectores ativos pode disparar notificações, cobranças ou sincronizações reais.
4. **DEVERIA** cobrir, em rodízio, todos os níveis e locais de backup (cópia mais recente, cópia mais antiga retida, cópia offsite, cópia imutável), não só o mais conveniente. Porque: cada camada falha de modo diferente e a cópia de última linha raramente é exercida.
5. **DEVERIA** restaurar também a partir de pontos antigos escolhidos por sorteio, dentro da retenção. Porque: a corrupção tardia exige o ponto anterior à corrupção, e a cadeia de dependências de um ponto antigo pode estar quebrada.
6. **DEVE** testar restore depois de toda mudança relevante em backup, esquema, versão do armazenamento, criptografia ou topologia, além da agenda. Porque: são os eventos que quebram a compatibilidade.

### Validação do dado restaurado

7. **DEVE** definir, antes de testar, o que significa "correto" para cada fonte de dados, como critérios executáveis. Porque: sem critério, "terminou sem erro" vira o teste de sucesso.
8. **DEVE** validar em cinco níveis, do barato ao caro: (a) existência e tamanho esperados; (b) soma de verificação contra a origem no instante do backup; (c) contagens e presença da transação mais recente; (d) integridade estrutural e referencial; (e) invariantes de negócio (ver Exemplo). Porque: cada nível pega uma classe de falha que o anterior deixa passar.
9. **DEVE** executar consultas reais sobre o restaurado, inclusive as que a aplicação usa, e subir a aplicação contra ele em ao menos parte dos ciclos. Porque: dado legível não é dado utilizável (índices, restrições, permissões, dados derivados podem faltar).
10. **DEVE** escolher invariantes cuja violação seria devastadora para o usuário. Porque: validador rígido demais gera alarme falso e acaba desligado; frouxo demais não pega corrupção.
11. **DEVERIA** reutilizar os mesmos validadores que rodam em produção contra o restaurado. Porque: o mesmo código que detecta corrupção ao vivo detecta backup contaminado, e um único conjunto de invariantes evita divergência.
12. **DEVERIA** comparar o restaurado com a origem em um ponto de corte conhecido (amostragem estatística quando o volume impedir comparação total). Porque: a comparação detecta perda silenciosa que contagens simples não revelam.
13. **EVITAR** declarar sucesso pelo código de saída do processo de restore. Porque: o processo pode terminar com êxito sobre mídia vazia.

### Medição de tempo e ponto de dados

14. **DEVE** medir o tempo real de cada fase do restore (localizar e recuperar mídia, preparar recursos, copiar, reaplicar log, validar, religar a aplicação) e registrar a série histórica. Porque: o RTO é composto, e o gargalo muda com o volume.
15. **DEVE** comparar o tempo medido com o RTO e a perda medida com o RPO, e tratar a violação como falha do teste, com alerta. Porque: RTO e RPO não medidos são desejos.
16. **DEVERIA** extrapolar o tempo de restore pelo crescimento de volume e alertar quando a projeção cruzar o RTO. Porque: o restore que cabia há um ano pode já não caber.
17. **DEVERIA** dimensionar o restore para paralelismo (partições por tempo ou por fragmento) e limitar cadeias longas de incrementais dependentes. Porque: cadeias com milhares de elos aumentam o risco de um elo quebrar e o tempo de reaplicação.
18. **EVITAR** dependências críticas de recursos que não estão disponíveis o tempo todo (cofre offsite com horário, pessoa específica, hardware raro). Porque: o restore real acontece em horário imprevisível.

### Monitoramento da capacidade

19. **DEVE** emitir sinal de sucesso (heartbeat) a cada backup e a cada teste de restore concluído, e alertar pela **ausência** do sinal. Porque: o modo de falha típico é o job que parou de rodar sem erro visível.
20. **DEVE** rotear alertas de backup por canal verificado de ponta a ponta (já se provou que o alerta chega a quem pode agir). Porque: notificações por e-mail rejeitado ou caixa não monitorada deixam backup falhar por meses.
21. **DEVE** atribuir um dono nominal à durabilidade dos dados, responsável por backup, teste e runbook. Porque: procedimento sem dono não é testado.
22. **DEVERIA** acompanhar e publicar indicadores: idade do backup mais recente verificado, tempo desde o último restore bem-sucedido de cada fonte, tamanho do backup (queda brusca é sinal), duração do restore, taxa de falha de validação, cobertura de fontes testadas. Porque: degradação de capacidade aparece nesses números antes do incidente.
23. **DEVERIA** alertar sobre anomalia na taxa global de exclusão (por exemplo, acima de um múltiplo alto do percentil 95 histórico). Porque: pipelines de exclusão defeituosos apagam em silêncio por semanas e a detecção cedo reduz o que precisa ser restaurado.

### Restauração parcial e pontual

24. **DEVE** ter procedimento testado de restore parcial (um registro, uma tabela, um cliente) que não reverte o sistema inteiro. Porque: a maioria dos incidentes reais é exclusão ou alteração acidental localizada, e reverter tudo perderia as gravações legítimas posteriores.
25. **DEVE** executar o restore parcial em duas etapas: restaurar em ambiente isolado ("sala de recuperação") e depois reinserir no sistema vivo apenas o subconjunto, com reconciliação de chaves e referências. Porque: restaurar por cima do vivo sobrescreve dados novos e não permite revisão.
26. **DEVERIA** manter na retenção camadas rápidas e curtas (recuperação em minutos) para o erro humano recente e camadas mais longas (recuperação em horas) para bug detectado tarde. Porque: o tempo para detectar o erro define qual camada é necessária.
27. **DEVERIA** preferir exclusão lógica com janela de retenção como primeira defesa antes de depender de backup (ver [soft delete e hard delete](./05-soft-delete-e-hard-delete.md)). Porque: desfazer uma exclusão lógica leva segundos e dispensa restore.
28. **DEVERIA** manter ou habilitar, para sistemas críticos, recuperação a um instante (PITR) com teste periódico do instante escolhido. Porque: permite parar imediatamente antes do erro em vez de aceitar o ponto do último backup.
29. **EVITAR** recuperar corrupção lógica apenas restaurando o último backup. Porque: o backup mais recente pode já conter a corrupção; é preciso identificar o instante de origem e restaurar o ponto anterior.

### Pós-restore

30. **DEVE** manter um **registro de eliminações** e **reaplicá-lo** após todo restore, antes de a aplicação subir. Cada ordem é gravada antes de executar, e a conclusão é gravada por sistema, com o instante. Ao restaurar um sistema ao ponto P, reaplique toda ordem não anulada concluída nele depois de P menos uma margem, ou ainda sem conclusão nele, qualquer que seja a idade do pedido; na dúvida, reaplique todas, pois a operação é idempotente. Cobre pedido de titular, encerramento de conta, anonimização e expurgo por prazo (uma ordem por passada, com critério e corte; reaplicar é rodar o expurgo de novo). Filtrar pela data do pedido deixa passar o que foi pedido antes do backup e apagado depois dele. Porque: restaurar ressuscita dados já eliminados por retenção ou por direito do titular (ver [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) e [direitos do titular](./15-direitos-do-titular.md)).
31. **DEVE** reaplicar anonimizações e mascaramentos feitos depois do ponto restaurado, com base no mesmo registro de operações. Porque: o backup traz o dado identificável de antes da operação (ver [anonimização](./12-anonimizacao.md)).
32. **DEVE** manter a aplicação, usuários, integrações e jobs desligados do restaurado até a reaplicação de eliminações terminar e ser verificada. Porque: a janela entre restore e reaplicação expõe dado que não deveria existir.
33. **DEVE** testar a reaplicação como parte do exercício: incluir no dado de teste registros sentinela eliminados depois do backup, com eliminação anulada e sob suspensão, e verificar que o primeiro não reaparece e que os outros dois permanecem. Porque: é a única forma de provar que a reaplicação funciona.
34. **DEVERIA** reconciliar o restaurado com sistemas que seguiram vivos (mensageria, caches, índices de busca, réplicas analíticas, sistemas parceiros) e reindexar ou invalidar derivados. Porque: o restaurado volta no tempo e os consumidores não.
35. **DEVE** respeitar retenção legal ao restaurar: as suspensões ficam fora do domínio restaurado, seus bloqueios são remontados sobre o dado restaurado antes de qualquer descarte, e a própria reaplicação de eliminações passa pelo ponto central (ver [retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)). O que a suspensão barrar fica restrito, com a ordem pendente. Porque: hold criado depois do ponto restaurado sumiria, e o expurgo religado apagaria a prova.
36. **DEVERIA** registrar o próprio restore em trilha de auditoria (quem, quando, ponto restaurado, escopo, validações) (ver [auditoria de dados](./09-auditoria-de-dados.md)). Porque: restore é operação sensível com acesso amplo a dados.
37. **DEVERIA** renovar a política de retenção das cópias para que dados eliminados deixem os backups em prazo conhecido, e documentar esse prazo, em vez de prometer eliminação imediata em cópias imutáveis. Porque: o backup antigo contém o dado até expirar; o registro de eliminações cobre a lacuna.

### Runbooks e exercícios

38. **DEVE** ter runbook de restore escrito, versionado, executável por alguém que não o autor, com comandos exatos, pré-requisitos, onde estão as chaves e credenciais, e critérios de pronto. Porque: o incidente acontece sob pressão e fora do horário.
39. **DEVE** exercitar o runbook com pessoas, não só com automação, em periodicidade definida, incluindo rodízio de quem executa. Porque: o automático prova a técnica; o exercício prova a organização e revela passos não documentados.
40. **DEVERIA** variar os cenários do exercício: exclusão acidental, corrupção lógica descoberta tardiamente, perda de armazenamento primário, perda de credenciais, bug em pipeline de exclusão. Porque: causa, escopo e velocidade da falha mudam a resposta.
41. **DEVERIA** ensaiar com amostra de restore antes de um restore em larga escala para estimar tempo e achar gargalos, e roteirizar a recuperação em massa (milhares de jobs não se fazem à mão). Porque: a estimativa feita em simulação foi o que permitiu a recuperação em massa ocorrer dentro do previsto em incidentes reais.
42. **DEVE** tratar cada falha de teste ou exercício como defeito com dono e prazo, e reexecutar até passar. Porque: o teste que falha e não é corrigido é só documentação do risco.

### Registro de eliminações

43. **DEVE** guardar o registro de eliminações **fora do domínio de restauração** dos sistemas que ele corrige, com cópia própria, só de acréscimo, por prazo maior ou igual ao do backup mais longo que ainda contenha o dado, contado da conclusão (cópias retidas por suspensão ou travadas entram na conta). Guarda identificador interno opaco ou HMAC com chave fora do registro, nunca o dado. Porque: guardado no banco restaurado, volta ao ponto do backup e perde exatamente as ordens que deveria reaplicar.
44. **DEVE** permitir **anular** uma ordem, por novo lançamento com autor, motivo e ponto de origem do dado recuperado, e toda restauração que desfaz uma eliminação grava a anulação antes de reinserir. A reaplicação ignora a ordem anulada e, se o ponto restaurado for anterior à reinserção, refaz a reinserção. Porque: sem anulação, o próximo restore completo apaga de novo o dado recuperado e reporta sucesso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado crítico, RPO de minutos | Teste diário automatizado com PITR a um instante aleatório e validação de negócio | Teste semanal ou mensal com validação de contagem e integridade |
| Volume grande demais para restaurar e validar tudo a cada ciclo | Pontos de confiança, restore por fragmentos em rodízio e validadores diários nos piores casos | Restore completo e validação total a cada ciclo |
| Erro localizado (um registro, tabela ou cliente) | Restore em ambiente isolado e reinserção seletiva com reconciliação | Se o escopo for o sistema inteiro: restore completo ou PITR ao instante anterior ao erro |
| Erro detectado em minutos ou poucos dias | Camada rápida de recuperação ou desfazer exclusão lógica | Camada de retenção mais longa; localizar o instante de origem da corrupção |
| Corrupção lógica descoberta tarde | Achar o instante de origem, restaurar o ponto anterior em isolamento, extrair só o dado afetado | Se não houver ponto limpo: reconstruir a partir de fontes originais e aceitar perda documentada |
| Há exclusões ou anonimizações posteriores ao backup | Reaplicar o registro de eliminações antes de subir a aplicação | Não restaurar dado pessoal sem o registro; escalar para o responsável por privacidade |
| Tempo medido de restore > RTO | Tratar como falha: paralelizar, reduzir cadeia de incrementais, mover cópias para perto, revisar RTO com o negócio | Reavaliar o RTO se o custo de atender superar o valor protegido |
| Backup em mídia offsite ou offline | Incluir no rodízio de testes e medir o tempo de recuperação da mídia | Nunca excluí-la do teste por conveniência |
| Dados reproduzíveis a partir de fonte autoritativa | Testar o processo de reprodução como se fosse restore (tempo e fidelidade) | Tratar como backup comum |
| Mais de um tipo de cópia (instantâneo, lógico, log) | Testar cada tipo por seu próprio caminho de restore | Não presumir que o teste de um valida os outros |

> Nota (posição minoritária): parte dos praticantes sustenta que, em volume muito alto, a verificação por restore completo é inviável e basta confiar em soma de verificação contínua e validadores de integridade. A posição dominante, adotada aqui, é que soma de verificação e validadores são complementares e não substituem restore real, que deve ocorrer ao menos em fragmentos rodiziados.

> Nota (posição minoritária): alguns tratam a eliminação definitiva de dado pessoal em backup como obrigação de apagar a cópia; a prática dominante é expirar o backup no prazo de retenção documentado e reaplicar o registro de eliminações a cada restore. Confirme com o jurídico a aceitação desse prazo.

## Checklist

**Ao planejar**

- [ ] RTO e RPO definidos por fonte de dados e medíveis por teste.
- [ ] Critérios de "correto" definidos por fonte, nos cinco níveis de validação.
- [ ] Ambiente isolado de restore previsto, sem integrações reais ativas.
- [ ] Agenda de teste automatizada por tipo de cópia, local e idade do ponto.
- [ ] Procedimento de restore parcial e de PITR definido e com dono.
- [ ] Registro de eliminações e central de suspensões fora do domínio restaurado, com formato, anulação e retenção definidos.
- [ ] Procedimento de reaplicação de eliminações, anonimizações e marcas de retenção legal.
- [ ] Alerta por ausência de sinal de backup e de teste, com canal provado.
- [ ] Runbook escrito, com plano de exercício periódico e rodízio de executores.
- [ ] Dono nominal da durabilidade.

**Ao revisar**

- [ ] O último restore bem-sucedido de cada fonte tem data e está dentro do intervalo de teste.
- [ ] O tempo medido está dentro do RTO e a série histórica não está subindo para o limite.
- [ ] O teste valida conteúdo e negócio, não só o término do processo.
- [ ] Já se provou que o alerta de falha de backup chega a uma pessoa.
- [ ] O teste inclui registro sentinela eliminado depois do backup e verifica que não ressuscita.
- [ ] O ambiente de teste é destruído também quando o teste falha, e o de restauração parcial ao concluir.
- [ ] Todas as cópias (incluindo offsite e antigas) entram no rodízio.
- [ ] Falhas anteriores foram corrigidas e reexecutadas.
- [ ] Nenhuma cadeia de incrementais ultrapassa o limite definido.
- [ ] Restore e exercícios deixam trilha de auditoria.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| O backup "roda com sucesso" e nunca foi restaurado | Agendar restore automatizado com validação e alerta |
| O armazenamento de destino do backup está vazio ou com tamanho em queda e ninguém notou | Monitorar tamanho e contagem, validar conteúdo, alertar por anomalia |
| Ferramenta de backup em versão diferente da do armazenamento | Fixar versões, testar restore a cada upgrade |
| Alerta de falha enviado a e-mail que rejeita a mensagem | Provar o canal de ponta a ponta, redundância de destino |
| Réplica tratada como backup | Backups com ponto no tempo independentes da replicação |
| Teste de restore para no código de saída | Validar integridade, completude e negócio, e consultar o dado |
| Restore que só funciona na máquina do autor ou depende de uma pessoa | Runbook executável por terceiros, exercício com rodízio |
| Cópia offsite jamais exercida | Incluir no rodízio com medição de tempo de recuperação |
| Backup de volume restaurado por cima do vivo para recuperar um registro | Restaurar em isolamento e reinserir seletivamente |
| Restore devolve dados que o titular pediu para eliminar | Registro de eliminações e reaplicação antes de liberar acesso |
| Cliente recuperado por restauração parcial some no restore completo seguinte | Anular a ordem de eliminação antes de reinserir (regra 44) |
| Ambiente restaurado de um teste que falhou continua de pé | Destruição em bloco de finalização; alerta por idade do ambiente |
| Tempo de restore nunca medido, ou medido só até "copiou" | Medir de ponta a ponta e comparar com RTO |
| Ninguém é dono do procedimento de backup | Nomear dono de durabilidade |
| Pipeline de exclusão em massa sem alarme de taxa | Alerta de taxa global de exclusão e exclusão lógica como primeira camada |
| Validador tão rígido que gera alarmes e acaba desligado | Restringir às invariantes devastadoras, ajustar |
| Restore só testado no dado mais recente | Testar pontos antigos dentro da retenção |
| O restaurado volta em produção sem reconciliar filas, caches e índices | Etapa de reconciliação e reindexação no runbook |

## Exemplo agnóstico

Fluxo de verificação automatizada diária, em pseudocódigo. Cada execução sorteia uma fonte e um ponto no tempo, restaura em isolamento, valida em níveis, mede e alerta.

```
AGENDA diária:
  fonte  = sortear(fontes_de_dados, peso = criticidade, garantindo rodízio em N dias)
  ponto  = sortear(pontos_de_recuperação(fonte, dentro_da_retenção))
  alvo   = criar_ambiente_isolado(sem_integrações = verdadeiro, expira_em = prazo_curto)   // no inventário antes da carga
  falhas = []; perda_medida = desconhecida

  t0 = agora()
  tentar:
    restaurar(fonte, ponto, destino = alvo)          // mesmo caminho da produção
    t_restore = agora() - t0
    perda_medida = ponto - instante_do_último_dado_presente(alvo)
    falhas += validar_cópia(alvo, fonte, ponto)      // compara com o instante do backup: antes de reaplicar
    reaplicar_eliminações(alvo, ponto, registrar = falso)
    falhas += validar_pós_reaplicação(alvo)          // só aqui a aplicação sobe
  capturar erro:
    falhas += erro
  finalmente:
    t_total = agora() - t0
    destruir(alvo)                                   // roda também na falha; se não destruir, alerta por idade

  registrar_métricas(fonte, ponto, t_restore, t_total, perda_medida, falhas)
  se falhas não vazio  OU  t_total > RTO(fonte)  OU  perda_medida > RPO(fonte):
      alertar(severidade = alta, canal = escalonamento_verificado)
  senão:
      enviar_heartbeat("restore-testado", fonte)     // ausência por 2 ciclos dispara alerta

validar_cópia(alvo, fonte, ponto):                   // acesso só do verificador
  falhas = []
  // nível a: existência e tamanho
  se tamanho(alvo) < piso_esperado(fonte): falhas += "tamanho"
  // nível b: soma de verificação contra a origem no instante do backup
  se checksum(alvo) != checksum_registrado(fonte, ponto): falhas += "checksum"
  // nível c: completude
  se contagem(alvo, tabela_principal) fora de tolerância(contagem_registrada(ponto)): falhas += "contagem"
  se ausente(alvo, transação_mais_recente_registrada(ponto)): falhas += "transação_mais_recente"
  // nível d: integridade estrutural e referencial
  se existe linha em filha SEM correspondente em pai: falhas += "órfãos"
  // nível e: invariantes de negócio
  se soma(saldos_por_conta) != saldo_total_registrado(ponto): falhas += "saldo"
  se existe pedido pago SEM lançamento financeiro: falhas += "pedido_sem_lançamento"
  retornar falhas

validar_pós_reaplicação(alvo):
  falhas = []
  se existe_sentinela_eliminada(alvo): falhas += "ressurreição"
  se falta sentinela_anulada(alvo) ou sentinela_suspensa(alvo): falhas += "eliminação_indevida"
  se existe linha em filha SEM correspondente em pai: falhas += "órfãos_após_reaplicação"
  se não responde(aplicação_contra(alvo), consultas_de_fumaça): falhas += "aplicação"
  retornar falhas
```

Registro de eliminações e reaplicação. É a definição usada pelos tópicos 06, 07, 08, 10, 15 e 16:

```
registro_de_eliminações:                    // fora do domínio restaurado; cada transição é um lançamento novo
  ordem(id, tipo, escopo_opaco, efetiva_em, critério_e_corte, estado)
       tipo   = PEDIDO | ENCERRAMENTO | EXPURGO | ANONIMIZAÇÃO
       estado = AGENDADA -> INICIADA;  AGENDADA ou INICIADA -> ANULADA
  conclusão(ordem_id, sistema, em)          // vale a mais recente
  anulação(ordem_id, autor, motivo, ponto_de_origem, reinserida_em)

  transitar(ordem_id, de, para) -> bool     // comparação e troca: entre dois concorrentes, um só vence

restaurar_produção(sistema, P):
  parar jobs de descarte e escrita; exigir registro_de_eliminações e central de suspensões acessíveis
  alvo = restaurar em área sem aplicação, usuários ou integrações
  validar_cópia(alvo, sistema, P)
  reaplicar_eliminações(alvo, P, registrar = verdadeiro)
  validar_pós_reaplicação(alvo) ou parar
  subir a aplicação; reconciliar derivados; religar jobs de descarte por último

reaplicar_eliminações(alvo, P, registrar):  // repetível do começo se cair
  remontar em alvo os bloqueios dos holds ativos                       // tópico 04; antes de qualquer descarte
  para cada ordem em registro_de_eliminações:
    se ordem.estado = ANULADA:
      desfazer em alvo a carência ou a eliminação em curso dessa ordem
      se ordem tinha apagado dado e (reinserida_em ausente ou > P): refazer a reinserção a partir de ponto_de_origem
    senão se ordem.estado = AGENDADA:
      reimpor em alvo o estado de carência, com efetiva_em              // o pedido feito depois de P não se perde
    senão se conclusão(ordem, alvo.sistema) ausente ou > P - MARGEM:
      eliminar em alvo com licença de descarte                          // bloqueado: fica restrito, ordem pendente
      se registrar e nada ficou bloqueado: gravar conclusão(ordem, alvo.sistema, agora)
  executar o expurgo por prazo da política vigente sobre alvo           // tópico 06; liberação de volume prevista
```

Restauração parcial em duas etapas, para recuperar um cliente apagado por engano às 14:02:

```
// 1) anular primeiro: sub-tarefas pendentes param e um restore completo não repete o erro
ordem = registro_de_eliminações.localizar(escopo = cliente X)   // nula se o apagamento não passou pelo registro
se ordem: anular(ordem, autor, motivo, ponto_de_origem = 14:01:59)
          // ordem de expurgo por critério errado: anular a passada inteira e corrigir a política

alvo = criar_ambiente_isolado(expira_em = prazo_curto)
tentar:
  // 2) restaurar em isolamento até 14:01:59 (instante imediatamente anterior ao erro)
  restaurar_até(instante = 14:01:59, destino = alvo)
  reaplicar_eliminações(alvo, 14:01:59, registrar = falso)      // as outras ordens continuam valendo

  // 3) extrair apenas o subconjunto do titular
  conjunto = extrair(alvo, cliente_id = X, incluindo = dependentes(cliente))

  // 4) reconciliar com o vivo: chaves, versões, registros alterados depois de 14:02
  para cada linha em conjunto:
      se existe no vivo com mesma chave: aplicar regra de conflito (vivo vence, ou revisão manual)
      senão: inserir
  // 5) validar invariantes do cliente; registrar reinserida_em na anulação; auditoria de quem, quando, o quê, por quê
finalmente:
  destruir(alvo)
```

Cópia cuja chave já foi destruída não volta por este caminho: a eliminação indevida só se desfaz dentro da janela de destruição da chave (ver [Propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md), regra 29).

## Referências

**Livros**

- Laine Campbell, Charity Majors, *Database Reliability Engineering*, cap. 7 (Backup and Recovery) — https://www.oreilly.com/library/view/database-reliability-engineering/9781491925935/ch07.html — (não aberto: citado por conhecimento consolidado; a página retornou 403 e só se obteve o trecho de abertura do capítulo por resumo de busca) — embasa: backup e recuperação como prioridade de engenharia, derivação do método a partir de requisitos de serviço, participação de todo engenheiro em recuperações, escala e teste. Regras confirmadas pela fonte aberta de Beyer et al. abaixo.
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Murphy (orgs.), *Site Reliability Engineering*, cap. 26 (Data Integrity: What You Read Is What You Wrote) — https://sre.google/sre-book/data-integrity/ — embasa: recuperação como o que importa, replicação não é recuperação, defesa em profundidade (exclusão lógica, camadas de backup, replicação), validadores, pontos de confiança e cadeias de incrementais, teste contínuo e automatizado de restore, alerta por ausência de sinal de sucesso, casos de recuperação em larga escala e roteirização.

**Artigos/papers**

- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems* (controles CP-9 e melhorias, testar informação de backup quanto a confiabilidade da mídia e integridade, usar amostra em restauração durante teste de contingência) — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-34r1.pdf — embasa: testar backups com frequência definida, verificar integridade e usar restauração de amostra como parte do teste.
- AWS Well-Architected Framework, REL09-BP04, *Perform periodic recovery of the data to verify backup integrity and processes* — https://docs.aws.amazon.com/wellarchitected/latest/framework/rel09-bp04.html — embasa: critérios de validação (checksum, contagem, formato, presença da transação mais recente), ambiente isolado, medição do tempo de restore contra RTO e perda contra RPO, automação com alerta em falha.
- Google Cloud Architecture Framework, *Perform testing for recovery from data loss* — https://docs.cloud.google.com/architecture/framework/reliability/perform-testing-for-recovery-from-data-loss — embasa: critérios de integridade, RTO e RPO, teste da pilha inteira da aplicação sobre o restaurado, verificação de consistência após cada backup, alerta quando o intervalo de backup excede o RPO.

**Blogs**

- GitLab, *Postmortem of database outage of January 31* — https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ — embasa: modos de falha reais de backup (destino vazio, incompatibilidade de versão, alertas por e-mail rejeitados, mecanismos não habilitados, replicação tratada como backup), dono para durabilidade, tempo real de restore dominado por disco lento, automação do teste de restore.

**Sites/guias de referência**

- Site Reliability Engineering, cap. 26 em sre.google — https://sre.google/sre-book/data-integrity/ — embasa: o mesmo conteúdo acima, consultado como site de referência para os números (retenções de exclusão lógica, limite de cadeia de incrementais, alerta de taxa de exclusão).
