---
assunto: erros-e-validacao
topico: validacao-de-entradas-que-nao-sao-requisicoes
resumo: "Validação nas fronteiras esquecidas: configuração na partida, respostas de dependências, mensagens consumidas, dados lidos do próprio armazenamento e sanidade da saída antes de emitir."
quando_ler: "ao projetar o carregamento de configuração, ao integrar um serviço interno ou de terceiro, ao escrever um consumidor de mensagens ou ao ler dados persistidos por versões anteriores."
relacionados: [erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/14-rigor-tolerancia-e-normalizacao-de-entrada, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/22-verificacao-dos-caminhos-de-erro, mensageria-e-processamento-assincrono, integracao-e-legado]
---
# Validação de configuração, respostas de dependências, mensagens e dados armazenados

## Conceitos

**Fronteira de confiança esquecida.** Validar o corpo de uma requisição de usuário é o caso óbvio (ver [13](./13-validacao-de-forma-e-parsing-na-fronteira.md)). Mas todo dado que entra no processo vindo de fora do código em execução é entrada: valores de configuração, respostas de outros serviços, mensagens de uma fila, arquivos, e registros lidos do próprio banco. Cada um atravessa uma fronteira e pode violar o que o código assume. O erro típico é tratar essas fontes como "internas" e portanto confiáveis.

**Quatro fontes, quatro riscos distintos:**

| Fonte | Quem produziu | Risco principal |
|---|---|---|
| Configuração | Operador, pipeline de implantação | Valor errado fica latente e só explode quando o ramo que o usa executa, tipicamente durante uma falha |
| Resposta de dependência | Outro serviço, equipe ou empresa | Contrato violado, campo ausente, versão nova, dado semanticamente absurdo com status de sucesso |
| Mensagem consumida | Produtor assíncrono, possivelmente de outra versão | Mensagem malformada ou semanticamente inválida bloqueia ou envenena o consumidor |
| Dado armazenado | Versões antigas, outros caminhos de escrita, correções manuais, importações | Registro que satisfazia regras antigas mas não as atuais, ou corrompido |

**Validação de saída.** Direção inversa: antes de emitir dados para fora (resposta, evento, arquivo, cobrança), verificar invariantes de sanidade. Não substitui validar a entrada; é a última barreira contra um bug interno ou dado ruim que passou.

**Princípio da tolerância, com limite.** A lei de Postel ("seja conservador no que emite, liberal no que aceita") fundamenta o *leitor tolerante*: o consumidor lê só o que precisa, ignora campos desconhecidos e acopla-se o mínimo à estrutura do produtor, para que o produtor evolua sem quebrá-lo. Tolerância é sobre **forma** (campos extras, ordem, adições compatíveis). Não é licença para aceitar **valores** inválidos: um campo obrigatório ausente ou um valor fora do domínio continua sendo erro. Ver [14](./14-rigor-tolerancia-e-normalizacao-de-entrada.md).

**Erro de configuração é erro de software.** Estudos empíricos de sistemas maduros mostram que configuração incorreta é causa dominante de falhas e que desenvolvedores costumam tratá-la como "culpa do usuário", sem validar valores nem apontar o parâmetro errado. O resultado são quedas, travamentos, ou pior, falhas silenciosas: o sistema ignora ou sobrescreve o valor do operador sem avisar. A resposta de engenharia é tratar o validador de configuração como código de produto.

**Falha latente.** Configurações ligadas a tratamento de falha (destino de backup, endereço de failover, limite de tentativas, caminho de log de auditoria) raramente são usadas na partida. Um valor ruim ali permanece oculto por meses e se revela justamente quando o caminho de recuperação é acionado, ou seja, quando o sistema já está em crise. Parcela grande dessas configurações críticas não tem nenhum código de checagem na inicialização.

## Regras

### Configuração

1. **DEVE** carregar, tipar e validar toda a configuração na partida, antes de aceitar tráfego, e abortar com código de saída de erro se qualquer valor for inválido. Porque: falha imediata e barulhenta na implantação é barata; falha em produção horas depois, no ramo raro, é cara. Ver [03](./03-fail-fast-assercoes-e-programacao-defensiva.md).
2. **DEVE** validar a configuração inteira numa única passada e reportar todos os erros juntos, cada um com nome do parâmetro, valor recebido (mascarado se for segredo), restrição violada e valor esperado. Porque: o operador corrige tudo de uma vez e não é deixado "sem pista". Ver [16](./16-acumulacao-e-relato-de-erros-de-validacao.md).
3. **DEVE** checar semântica, não só sintaxe: faixa, unidade, relação entre parâmetros (mínimo menor que máximo, timeout de chamada menor que timeout total), caminhos existentes e com permissão, formatos de endereço e duração. Porque: a maioria dos erros reais é de significado (unidade trocada, caminho com erro de digitação), não de sintaxe.
4. **DEVE** rejeitar parâmetro desconhecido e valor não reconhecido (booleano que não é verdadeiro/falso, enum fora do conjunto) em vez de assumir um padrão em silêncio. Porque: o erro de digitação no nome do parâmetro faz o sistema rodar com o padrão enquanto o operador acha que configurou. Estudos mostram que ignorar ou sobrescrever silenciosamente a intenção do operador é mais frequente que travar.
5. **DEVE** tornar obrigatórios os parâmetros sem padrão seguro; **DEVERIA** definir padrões seguros e úteis para o resto, e registrar no log o valor efetivo final (com segredos mascarados) na partida. Porque: a maioria dos usuários mantém o padrão, e o valor efetivo é o dado essencial para diagnosticar.
6. **DEVERIA** exercitar, na partida, o que a configuração aponta, para as configurações críticas de confiabilidade: abrir a conexão, verificar o diretório de destino de backup, resolver o endereço de failover, conferir credencial. O resultado da sonda remota separa duas causas: **valor errado** (nome inexistente, credencial recusada, certificado inválido) aborta a partida; **destino indisponível** (tempo esgotado, conexão recusada) registra, alerta e segue com o recurso degradado, sem reprovar a instância. Porque: valida o valor *em uso*, o que a checagem de formato não cobre, e antecipa a falha latente; abortar por indisponibilidade de dependência compartilhada impediria a frota de reiniciar durante o incidente (ver [prontidão](../infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao.md) e [estabilidade estática](../resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md)). Limite: não executar ações com efeito colateral; apenas sondagem leve.
7. **DEVERIA** validar a configuração também antes da implantação (no commit ou na etapa do pipeline) com o **mesmo** código de validação usado na partida. Porque: o erro é pego antes de chegar ao ambiente e as duas validações não divergem. Ver [17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md).
8. **DEVERIA** manter a configuração associada à versão do software, de modo que não se possa configurar recurso inexistente ou removido. Porque: evita configuração "válida" em esquema que o binário já não entende.
9. **EVITAR** corrigir o valor inválido silenciosamente ("clamp" para o limite, trocar por padrão). Porque: esconde o erro e produz comportamento diferente do pretendido. Exceção: normalizações documentadas e registradas.
10. **EVITAR** ler configuração de forma preguiçosa, espalhada pelo código, no ponto de uso. Porque: o valor inválido só aparece quando o ramo executa. Concentrar o carregamento em um objeto imutável construído na partida.

Gestão da configuração em execução (recarga a quente, flags) está em [26](../infraestrutura-e-runtime/) e segredos em [10](../seguranca-por-design/); aqui só vale a regra: toda nova configuração que entra, na partida ou em recarga, passa pelo mesmo validador, e a recarga inválida mantém a configuração anterior e registra o erro.

### Respostas de dependências

11. **DEVE** tratar a resposta de qualquer dependência, interna ou de terceiro, como entrada não confiável: parsear para um tipo interno na fronteira e validar o que o código vai usar. Porque: contratos são violados por bug, por versão nova e por falha parcial, e um código que propaga o dado cru espalha o problema. Ver [13](./13-validacao-de-forma-e-parsing-na-fronteira.md).
12. **DEVE** definir um limite de tempo e um limite de tamanho para a resposta antes de lê-la. Porque: resposta lenta ou gigante é falha de integração tão comum quanto resposta malformada e consome recursos do chamador. Ver [resiliência](../resiliencia-e-tolerancia-a-falhas/).
13. **DEVERIA** aplicar leitor tolerante na **forma**: ler só os campos usados, ignorar campos extras, não falhar por adição compatível, centralizar o parsing num único adaptador. Porque: reduz quebra por evolução do produtor sem enfraquecer a validação do que é usado.
14. **DEVE** ser rigoroso no **valor** dos campos usados: obrigatórios presentes, tipo correto, faixa e enum válidos, relações coerentes (data de fim posterior à de início, total igual à soma). Porque: tolerar valor impossível transforma erro do outro lado em dado corrompido do seu lado.
15. **DEVE** distinguir três resultados: falha de comunicação (tentar de novo conforme política), resposta inválida (contrato violado; geralmente não adianta repetir) e resposta válida de negócio negativa. Porque: cada um tem tratamento diferente e misturá-los gera repetições inúteis ou erros de negócio falsos. Ver [02](./02-taxonomia-de-erros.md) e [07](./07-propagacao-traducao-e-contexto-entre-camadas.md).
16. **DEVE** traduzir a resposta inválida em erro do seu próprio domínio, com a identidade da dependência e o campo violado no contexto, sem repassar o corpo cru ao usuário final. Porque: o chamador precisa agir sobre o seu contrato, não sobre o do fornecedor, e o corpo pode conter dados sensíveis. Ver [19](./19-mensagens-de-erro-por-audiencia.md).
17. **DEVERIA** aplicar a validação mais forte a dependências de terceiros e de dados que influenciam dinheiro, permissões ou escrita; para serviço interno do mesmo time com contrato testado, basta validar o que o código usa. Porque: o custo de validar é proporcional ao dano de aceitar errado.
18. **DEVERIA** ter teste de contrato e um simulador que devolva respostas inválidas (campo ausente, tipo errado, vazio, enorme, lento). Porque: o caminho da resposta inválida quase nunca é exercitado por acaso. Ver [22](./22-verificacao-dos-caminhos-de-erro.md).
19. **EVITAR** deserializar direto em objetos de domínio com validação desligada, ou confiar no status de sucesso do protocolo como garantia de conteúdo. Porque: o sucesso de transporte não diz nada sobre a qualidade do conteúdo.
20. **EVITAR** valores padrão que mascaram campo ausente (zero, vazio, falso). Porque: o ausente vira dado válido errado. Ver [05](./05-ausencia-de-valor-e-nulos.md).

Integração com APIs de terceiros e por arquivo como disciplina está em [25](../integracao-e-legado/).

### Mensagens e eventos consumidos

21. **DEVE** validar toda mensagem no consumidor antes de qualquer efeito colateral: forma (esquema e versão), depois semântica (referências existem, estado permite). Porque: produtor e consumidor evoluem separados e o broker não valida conteúdo.
22. **DEVE** separar três situações: falha transitória (dependência fora; tentar de novo com espera), mensagem **inválida** (nunca ficará válida; repetir é inútil) e mensagem **válida que o código não sabe tratar** (bug; corrigir e reprocessar). Porque: tratar tudo como transitório gera repetição infinita e atrasa a fila inteira. Ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).
23. **DEVE** desviar a mensagem inválida para um destino separado (fila de inválidas ou de mensagens mortas) preservando o corpo original, os metadados, o motivo estruturado da rejeição, o consumidor e a versão do código, e confirmar a original para a fila principal seguir. Porque: descartar perde evidência e dado; bloquear a fila impede o resto de andar. O mecanismo de fila de mensagens mortas e mensagens venenosas está em [8](../mensageria-e-processamento-assincrono/).
24. **DEVE** alertar sobre o crescimento do destino das inválidas e ter dono e processo para reprocessar ou descartar de propósito. Porque: sem isso a fila vira cemitério e o erro sistemático do produtor passa despercebido.
25. **DEVERIA** distinguir mensagem *inválida por forma* (produtor com bug ou versão incompatível: acionar o dono do produtor) de *inválida por estado* (referência que ainda não existe por ordem de chegada: pode merecer reentrega com atraso limitado). Porque: a segunda frequentemente se resolve sozinha e a primeira nunca.
26. **DEVERIA** aceitar campos desconhecidos e versões minoritárias compatíveis (leitor tolerante) mas rejeitar versão maior desconhecida de forma explícita, sem tentar interpretar. Porque: adição é compatível, mudança de significado não.
27. **DEVE** tornar o consumidor idempotente. Porque: a rejeição e o reprocessamento reentregam mensagens.
28. **EVITAR** engolir a exceção de validação e confirmar a mensagem sem registro. Porque: é perda silenciosa de dados.
29. **EVITAR** colocar dado sensível completo no motivo da rejeição ou nos logs. Porque: a fila de inválidas costuma ter acesso mais amplo que a fonte.

### Arquivos recebidos

30. **DEVE** validar arquivo recebido em camadas e na ordem: limites (tamanho, número de linhas, tempo) e tipo verdadeiro (não apenas extensão), depois estrutura/codificação, depois cada registro, depois consistência do conjunto (totais de controle, contagem, duplicidade). Porque: cada camada protege a seguinte e o custo cresce a cada passo. Falha parcial por item segue [11](./11-falha-parcial-em-operacoes-em-lote.md); a disciplina de integração por arquivo está em [25](../integracao-e-legado/) e a qualidade em pipelines de dados em [30](../engenharia-de-dados-e-analitica/).
31. **DEVE** tratar o conteúdo como dado, nunca como instrução ou caminho (nomes de arquivo, entradas de pacote compactado, referências externas). Porque: é a via clássica de travessia de diretório e expansão abusiva. Ver [seguranca-por-design](../seguranca-por-design/).

### Dados lidos do próprio armazenamento

32. **DEVE** assumir que o dado armazenado pode violar as regras atuais: foi gravado por versão anterior com regras diferentes, por outro caminho (importação, script, correção manual, outro serviço), ou sofreu corrupção. Porque: a validação na escrita só garante o que passou por ela, na data em que passou.
33. **DEVE** ler o dado por meio de uma fronteira de leitura (mapeamento no repositório) que converta para o tipo de domínio e trate o registro que não converte, em vez de espalhar o dado cru pelo código. Porque: o ponto único permite decidir a política em um só lugar.
34. **DEVE** escolher explicitamente, por caso de uso, a política para o registro inválido lido: **falhar** a operação (dado crítico, ação que depende dele), **isolar** o registro e seguir (listagens, relatórios, lotes), **reparar** com regra determinística e registrada, ou **degradar** (exibir parcial marcado). Porque: o padrão acidental (exceção em tudo, ou silêncio) é quase sempre errado.
35. **DEVE** registrar e contar toda ocorrência de leitura inválida com o identificador do registro e a regra violada. Porque: sem métrica não se sabe se é um caso isolado ou milhares de linhas, nem se uma correção em massa é necessária.
36. **DEVERIA** diferenciar regra de **integridade estrutural** (tipo, obrigatório, chave estrangeira; o banco deve garantir; ver [17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md)) de regra de **negócio que mudou** (nova faixa permitida). A segunda exige estratégia de migração ou aceitação do legado, não rejeição na leitura. Porque: confundir as duas barra usuários por dado antigo legítimo. Migração e leitura de dados antigos em transições: [4](../banco-de-dados/04-chaves-e-integridade-referencial.md) e [15](../banco-de-dados/15-migrations-de-schema.md).
37. **DEVERIA** aplicar a regra nova apenas a escritas futuras e à próxima edição do registro, aceitando o legado na leitura até haver migração concluída. Porque: evita que uma regra mais estrita quebre leitura e edição de registros existentes (o usuário não consegue salvar um campo não relacionado porque outro campo antigo agora é inválido).
38. **DEVERIA** rodar verificações independentes e periódicas do armazenamento (fora do caminho da requisição) para invariantes cuja violação seria grave: contagens, referências, somas de controle. Porque: a detecção precoce limita a propagação, pois referências corrompidas se copiam e se espalham; e checagens estritas demais são abandonadas, então escolher poucos invariantes realmente graves.
39. **EVITAR** "consertar" dado inválido silenciosamente na leitura e gravar de volta. Porque: apaga a evidência e pode propagar a correção errada.

### Sanidade de saída

40. **DEVERIA** verificar invariantes de sanidade antes de emitir para fora quando o dano de emitir errado for alto ou irreversível: valor monetário não negativo e dentro de limite plausível, totais que fecham, resposta que não contém campos de outro usuário, evento que respeita o esquema publicado, arquivo gerado com contagem declarada igual à real. Porque: é a última barreira contra bug interno, dado armazenado ruim ou regressão.
41. **DEVE** tratar violação de sanidade de saída como erro interno: não emitir, registrar com contexto, devolver erro genérico ao cliente e alertar. Porque: emitir "mesmo assim" propaga o dano para fora do seu controle (outro sistema, cliente, cobrança).
42. **DEVERIA** manter a checagem de saída barata e baseada em invariantes simples, separada da lógica de negócio. Porque: uma checagem que repete a lógica de negócio repete também seus bugs.
43. **EVITAR** usar a saída como substituto da validação de entrada ou colocar verificações caras no caminho quente sem medir. Porque: chega tarde e custa em latência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Valor de configuração inválido na partida | Abortar com todos os erros listados | Nunca seguir com padrão silencioso |
| Configuração crítica de recuperação (backup, failover) | Sondar o destino na partida e periodicamente: valor errado aborta, destino indisponível alerta e segue degradado | Ao menos validar formato e registrar o valor efetivo |
| Recarga de configuração em execução com valor inválido | Rejeitar a nova, manter a anterior, alertar | Nunca aplicar parcialmente |
| Dependência de terceiro ou que afeta dinheiro/permissão | Validação rigorosa de valor, limites de tempo e tamanho, teste de contrato | Dependência interna com contrato testado: validar só o usado |
| Resposta com campo extra desconhecido | Ignorar (leitor tolerante) | Campo usado ausente ou fora do domínio: erro de contrato |
| Resposta com status de sucesso e conteúdo absurdo | Tratar como resposta inválida, não repetir às cegas | Alertar o dono da dependência |
| Mensagem inválida por forma | Desviar para destino de inválidas com motivo; confirmar a original | Não repetir infinitamente |
| Mensagem inválida por estado que pode mudar | Reentrega com atraso e limite de tentativas, depois destino de inválidas | Falha de dependência: política de repetição normal |
| Registro armazenado viola regra atual, operação depende dele | Falhar a operação com erro claro e registrar | Registro não essencial: isolar e seguir |
| Listagem ou lote com alguns registros inválidos | Isolar os inválidos, retornar o resto, sinalizar parcial | Dado crítico para o resultado: falhar |
| Regra de negócio mudou e há dados legados | Aceitar legado na leitura, exigir regra nova na escrita, migrar | Invariante estrutural: corrigir o dado, não relaxar a regra |
| Dano da saída errada é alto e irreversível | Checagem de sanidade antes de emitir | Dano baixo e reversível: dispensar |
| Validação cara (periódica) de armazenamento | Rodar fora da requisição, em fatias, limitada em taxa | Verificar poucos invariantes graves |

> Nota (posição minoritária): defende-se, em integrações com parceiros que enviam dados imperfeitos, aceitar e normalizar o máximo possível em vez de rejeitar (liberal ao extremo). Esta base adota a posição dominante: tolerância na forma e rigor no valor usado, porque aceitar valor inválido torna a falha silenciosa e difícil de rastrear. Há também quem alerte que validação de esquema dá falsa sensação de segurança: ela garante forma, não significado.

> Nota (posição minoritária): algumas equipes preferem que o serviço inicie mesmo com configuração parcialmente inválida e degrade (desabilitando o recurso afetado) para manter disponibilidade. Só é aceitável se for decisão explícita por recurso, documentada, registrada e alertada; o padrão continua sendo falhar na partida.

## Checklist

**Ao planejar**

- [ ] Existe um esquema de configuração único (nomes, tipos, faixas, relações, padrões, obrigatoriedade) e um carregador que valida tudo na partida.
- [ ] Todas as fontes de entrada do processo foram listadas: configuração, dependências, filas, arquivos, banco.
- [ ] Para cada dependência: limites de tempo e tamanho, adaptador de parsing único, política para resposta inválida.
- [ ] Para cada consumidor: esquema e versão aceitos, destino das inválidas, dono e alerta, idempotência.
- [ ] Para cada leitura de armazenamento: política para registro inválido (falhar, isolar, reparar, degradar) decidida por caso de uso.
- [ ] Dados legados: plano de aceitação na leitura e migração antes de endurecer uma regra.
- [ ] Pontos de saída de alto dano têm invariantes de sanidade definidos.
- [ ] Configurações de recuperação (backup, failover, limites de repetição) têm checagem de uso real, não só de formato.

**Ao revisar**

- [ ] Nenhum parâmetro de configuração é lido fora do carregador; nenhum valor desconhecido ou inválido é aceito em silêncio.
- [ ] A mensagem de erro de configuração nomeia o parâmetro, o valor (segredo mascarado) e a restrição.
- [ ] O valor efetivo final da configuração é registrado na partida.
- [ ] Nenhuma resposta externa é deserializada direto em objeto de domínio sem validar valores.
- [ ] Campos ausentes não viram zero, vazio ou falso como padrão.
- [ ] Nenhum consumidor engole exceção de validação e confirma sem registro; nenhum repete indefinidamente mensagem inválida.
- [ ] O destino das inválidas preserva corpo original e motivo, e é monitorado.
- [ ] Nenhum "reparo" silencioso de dado lido é gravado de volta.
- [ ] Existem testes com configuração inválida, resposta inválida, mensagem inválida e registro legado.
- [ ] Violação de sanidade de saída bloqueia a emissão e alerta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Serviço sobe com sucesso mas falha horas depois ao usar uma configuração | Validar e sondar na partida; carregamento centralizado e imutável |
| Parâmetro com erro de digitação não gera erro e o sistema usa o padrão | Rejeitar parâmetros desconhecidos |
| Booleano ou enum inválido tratado como "desligado" | Aceitar só valores reconhecidos, falhar nos demais |
| Operador corrige um erro de configuração por vez, reiniciando a cada um | Acumular e reportar todos os erros na mesma passada |
| Mensagem "configuração inválida" sem parâmetro | Nome, valor mascarado, restrição e valor esperado |
| Desenvolvedor responde "é erro do usuário" a falha por configuração | Tratar como defeito de validação e mensagem |
| Backup ou failover nunca testado e com caminho errado descoberto no incidente | Sondar o destino na partida e em verificações periódicas |
| Resposta de terceiro usada sem validação porque o status foi 200 | Parsear e validar valores; status de transporte não garante conteúdo |
| Deserialização em objeto de domínio que quebra quando o produtor adiciona um campo | Leitor tolerante na forma via adaptador com tipo próprio |
| Campo ausente vira zero e gera cálculo errado | Tratar ausência como erro ou como ausência explícita |
| Mensagem inválida reentregue em laço, bloqueando a fila | Desviar para destino de inválidas após classificar |
| Mensagem inválida descartada sem rastro | Preservar corpo, motivo e contexto no destino de inválidas |
| Destino de inválidas cresce meses sem ninguém olhar | Alerta de volume, dono e rotina de reprocesso |
| Tela quebra ao abrir registro antigo porque uma regra nova é mais estrita | Aceitar legado na leitura, migrar, aplicar regra nova a escritas |
| Leitura "conserta" dado e grava de volta sem registro | Registrar, contar e reparar só com regra determinística e auditável |
| Verificação de armazenamento exige tudo e é abandonada por falsos alertas | Poucos invariantes graves, limiar adequado, execução fora do caminho quente |
| Resposta ou evento emitido com valor absurdo que o cliente ou parceiro percebe antes de você | Invariantes de sanidade de saída que bloqueiam e alertam |

## Exemplo agnóstico

```
// 1. Configuração: esquema declarativo + validação total na partida
esquema = {
  porta:            inteiro(faixa 1024..65535, obrigatório),
  timeout_chamada:  duracao(faixa 100ms..30s,  padrão 2s),
  timeout_total:    duracao(faixa 1s..120s,    padrão 10s),
  destino_backup:   caminho(existe, gravável,  obrigatório),
  url_dependencia:  url(esquema https,         obrigatório),
  modo_estrito:     enum(verdadeiro|falso,     padrão verdadeiro)
}
regras_relacionais = [ timeout_chamada < timeout_total ]

funcao carregar_configuracao(fonte):
    erros = []
    para chave em fonte onde chave não está em esquema:
        erros.adicionar("parâmetro desconhecido: " + chave)
    efetivo = aplicar_padroes(fonte, esquema)     // as relações valem sobre o valor que será usado
    para cada (nome, regra) em esquema:
        r = regra.validar(efetivo[nome])          // ausente + sem padrão => erro
        se r.invalido: erros.adicionar(nome, mascarar(efetivo[nome]), r.motivo, r.esperado)
    para cada rel em regras_relacionais onde todos os campos de rel são válidos:
        se não rel.vale(efetivo): erros.adicionar(rel.descricao)
    se erros não vazio: log(erros); sair(codigo_erro)   // lista completa de uma vez
    cfg = congelar(construir(efetivo))
    log("configuração efetiva", mascarar(cfg))

    escolha sondar(cfg.url_dependencia):          // uso real, sem efeito colateral, com tempo limite curto
        OK:           segue
        CONFIG_ERRADA(motivo): log(motivo); sair(codigo_erro)   // nome inexistente, credencial recusada, certificado inválido
        INDISPONIVEL(motivo):  log(motivo); alertar(motivo)     // tempo esgotado, conexão recusada: sobe com o recurso degradado
    retorna cfg

// 2. Resposta de dependência: adaptador único, tolerante na forma, rígido no valor
funcao obter_cliente(id):
    resp = chamar(dep, id, timeout = cfg.timeout_chamada, max_bytes = LIMITE)
    se resp.falha_de_transporte: lançar ErroDeComunicacao
    campos = parse(resp.corpo)                    // ignora campos extras
    se não campos.tem("id", "situacao"):          lançar ContratoViolado(dep, "campo ausente")
    se campos.situacao não em {ATIVO, INATIVO}:   lançar ContratoViolado(dep, "situacao fora do domínio")
    retorna Cliente(campos.id, campos.situacao)   // tipo interno; ausência nunca vira padrão

// 3. Consumidor de mensagens
funcao ao_receber(msg):
    se msg.versao_maior > VERSAO_SUPORTADA:  desviar(msg, "versão não suportada"); confirmar(msg); retorna
    resultado = validar_forma(msg)
    se resultado.invalido: desviar(msg, resultado.motivo); confirmar(msg); retorna
    tentar:
        processar_idempotente(msg)
        confirmar(msg)
    capturar ErroDeNegocioPermanente e: desviar(msg, e.motivo); confirmar(msg)
    capturar ErroTransitorio e:         reentregar_ou_desviar(msg, e, LIMITE_TRANSITORIO)
    capturar qualquer outro erro e:     alertar(e); reentregar_ou_desviar(msg, e, LIMITE_DEFEITO)   // defeito do consumidor

funcao reentregar_ou_desviar(msg, e, limite):
    se msg.entregas < limite: reentregar_com_espera(msg)   // entregas é contado pelo broker: cobre queda do processo
    senão: desviar(msg, "tentativas esgotadas: " + e.tipo); alertar(e); confirmar(msg)

// confirmar só depois de desviar com sucesso: se a publicação falhar, a mensagem original continua na fila
funcao desviar(msg, motivo):
    destino_invalidas.publicar({corpo_original: msg.corpo, cabecalhos: msg.cabecalhos,
                                motivo, consumidor, versao_codigo, instante})
    metricas.contar("mensagem_invalida", motivo)

// 4. Leitura do armazenamento com política por caso de uso
funcao ler_pedidos(filtro, politica):             // politica: FALHAR | ISOLAR
    saida, invalidos = [], []
    para linha em armazenamento.consultar(filtro):
        r = para_dominio(linha)                   // aplica regras atuais, tolera legado documentado
        se r.valido: saida.adicionar(r.pedido)
        senão:
            metricas.contar("leitura_invalida", r.regra); log(linha.id, r.regra)
            se politica == FALHAR: lançar DadoInconsistente(linha.id, r.regra)
            invalidos.adicionar(linha.id)
    retorna {itens: saida, ignorados: invalidos}  // o chamador exibe "resultado parcial"

// 5. Sanidade de saída
funcao emitir_cobranca(c):
    se c.valor <= 0 ou c.valor > LIMITE_PLAUSIVEL ou c.total != soma(c.itens):
        alertar("sanidade de saída violada", c.id); lançar ErroInterno   // não emite
    enviar(c)
```

## Referências

**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, cap. 26 "Data Integrity: What You Read Is What You Wrote" — https://sre.google/sre-book/data-integrity/ — embasa: validadores independentes de armazenamento, detecção precoce, validar só invariantes graves, "confiar mas verificar" o armazenamento.
- Betsy Beyer et al., *The Site Reliability Workbook*, cap. "Configuration Design and Best Practices" — https://sre.google/workbook/configuration-design/ — embasa: validar semântica de configuração no commit, padrões seguros, configuração ligada à versão, implantação gradual e reversão.
- Betsy Beyer et al., *Site Reliability Engineering*, cap. 1 "Introduction" (seção de gestão de mudanças) — https://sre.google/sre-book/introduction/ — embasa: mudanças em sistema vivo, incluindo configuração, como grande fonte de interrupções.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões "Invalid Message Channel" e "Dead Letter Channel" (páginas oficiais do livro) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/InvalidMessageChannel.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html — embasa: destino separado para mensagens sem sentido, distinção entre mensagem inválida e falha de entrega.
- Michael Nygard, *Release It!*, 2ª ed., capítulos sobre pontos de integração e Fail Fast (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 e as resenhas abertas só citam os temas) — embasa: toda integração falha de algum modo e deve ter limites de tempo e checagem; confirmado pelas fontes abertas acima sobre configuração, integração e validação.

**Artigos/papers**

- Tianyin Xu et al., "Early Detection of Configuration Errors to Reduce Failure Damage", OSDI 2016 — https://www.usenix.org/conference/osdi16/technical-sessions/presentation/xu — embasa: erros latentes de configuração em itens de confiabilidade, ausência de checagem na inicialização em parcela grande desses parâmetros, checagem na partida que emula o uso.
- Tianyin Xu et al., "Do Not Blame Users for Misconfigurations", SOSP 2013 — https://sigops.org/s/conferences/sosp/2013/papers/p244-xu.pdf — embasa: erro de configuração como defeito do sistema, falhas silenciosas (violação e ignorância silenciosas) mais comuns que quedas, restrições não documentadas, mensagens sem apontar o parâmetro.
- Ding Yuan et al., "Simple Testing Can Prevent Most Critical Failures", OSDI 2014 — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan — embasa: tratamento de erro como última linha de defesa e a importância de testar os caminhos de erro.

**Blogs**

- Martin Fowler, "Tolerant Reader" — https://martinfowler.com/bliki/TolerantReader.html — embasa: ler só o necessário, ignorar campos extras, centralizar o parsing, e a ressalva de que validação de esquema dá falsa sensação de segurança.
- Yevgeniy Brikman, resenha de *Release It!* — https://www.ybrikman.com/blog/2016/11/20/release-it/ — embasa: pontos de integração frágeis e Fail Fast como padrões de estabilidade (resenha superficial).

**Sites/guias de referência**

- The Twelve-Factor App, "III. Config" — https://12factor.net/config — embasa: configuração separada do código, variando por implantação, valores gerenciados de forma independente por ambiente.
