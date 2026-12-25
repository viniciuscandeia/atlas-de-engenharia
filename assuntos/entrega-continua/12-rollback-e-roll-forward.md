---
assunto: entrega-continua
topico: rollback-e-roll-forward
resumo: "Como desfazer ou corrigir uma mudança ruim em produção: reverter versus corrigir avançando, pré-condições de um rollback seguro, mudanças sem volta, gatilhos automáticos, teste rotineiro do caminho de volta e tempo de recuperação como objetivo de projeto."
quando_ler: "ao desenhar o caminho de volta de uma implantação, ao classificar uma mudança como reversível ou não antes de implantar, ao definir gatilhos de rollback automático ou durante a decisão entre reverter e corrigir em um incidente"
relacionados: [entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/14-governanca-de-mudancas, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, banco-de-dados/15-migrations-de-schema, observabilidade-e-operacao, ciclo-de-vida-dos-dados, resiliencia-e-tolerancia-a-falhas, sistemas-distribuidos-e-consistencia]
---
# Rollback e roll-forward

## Conceitos

**Mitigação** é qualquer ação que faz o impacto ao usuário parar. **Rollback** é uma mitigação: devolver o sistema a um estado anterior conhecido como bom. **Roll-forward** é a outra: publicar uma nova versão que corrige o problema, sem voltar. Os dois são formas de recuperar; a diferença está em para onde o estado vai.

**Quatro coisas diferentes se "revertem"**, com custo e risco distintos:

| Objeto | O que volta | Velocidade típica | Risco principal |
|---|---|---|---|
| Código (artefato) | Reimplantar o artefato anterior, imutável e já armazenado | Minutos | Incompatibilidade com dados e contratos já alterados |
| Configuração | Reaplicar o valor ou o conjunto anterior | Segundos a minutos | Configuração tratada como "não é código" e sem histórico, sem revisão, sem teste |
| Flag | Desligar ou voltar a variante | Segundos | Dependência entre flags; flag que já gerou dados no caminho novo |
| Dados | Restaurar ou reescrever o estado persistido | Horas ou impossível | Perda de escritas feitas depois da mudança; efeitos externos já emitidos |

Reverter código, configuração e flag é problema de **implantação**. Reverter dados é problema de **compatibilidade e de compensação**, e na maioria dos casos não se faz: o dado novo fica e a versão anterior precisa saber lidar com ele (ou a correção avança).

**Mitigar antes de diagnosticar.** A prática dominante de operação é parar o impacto primeiro e investigar a causa depois. Reverter uma mudança recente é a mitigação genérica de maior valor, porque exige só saber *onde* está o problema (a última mudança), não *por que* ele ocorre. Gestão de incidente em si (papéis, comunicação, postmortem) está em [observabilidade e operação](../observabilidade-e-operacao/).

**Porta de mão única.** Uma mudança é *reversível* se existe um caminho de volta que o sistema suporta sem perda nem erro, a qualquer momento, durante uma janela definida. É *irreversível* se, depois de aplicada, voltar exige perder dados, quebrar clientes ou desfazer efeitos no mundo externo. O trabalho de engenharia é transformar mudanças irreversíveis em sequências de mudanças reversíveis (ver **Regras** 4 a 8).

**Direção da propagação.** Em uma atualização gradual, leitores e escritores de versões diferentes coexistem. Na ida, o leitor deve estar pronto antes do escritor. Na volta, o escritor deve voltar antes do leitor. Quem não respeita essa ordem produz dados que ninguém lê.

**Tempo de recuperação** (tempo até restaurar o serviço após uma falha causada por mudança) é uma métrica de projeto, não só de operação: o sistema é construído para que esse número seja pequeno e previsível. Ver [métricas e melhoria do fluxo de entrega](./15-metricas-e-melhoria-do-fluxo-de-entrega.md).

**Fora de escopo, com ponteiros.** Backup e restore de dados: [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/). Recuperação de desastre: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Saga e compensação como padrão de consistência: [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Mecânica de reversão de DDL: [migrations de schema](../banco-de-dados/15-migrations-de-schema.md). A parte de compatibilidade entre versões que viabiliza o rollback está detalhada em [compatibilidade entre versões durante a implantação](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) e a coordenação de migrations em [migrations sem downtime](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md).

## Regras

### Preparação (antes da implantação)

1. **DEVE** existir, para toda implantação, um caminho de volta definido e anterior à mudança: qual artefato, qual configuração, qual flag e qual ordem. Porque: construir o rollback durante o incidente é lento e propenso a erro.
2. **DEVE** o artefato anterior continuar disponível, imutável e implantável (mesmo binário, verificado por soma de integridade, com a configuração separada do artefato). Porque: reconstruir a versão antiga a partir do código reintroduz variação de dependências e de ferramentas, e transforma rollback em novo build. Ver [versionamento e gestão de artefatos](./05-versionamento-e-gestao-de-artefatos.md).
3. **DEVE** a versão N+1 ser compatível, nos dois sentidos, com o estado que a versão N produz e consome (dados persistidos, mensagens em trânsito, contratos de API, cache, sessões). Porque: sem compatibilidade bidirecional o rollback gera erros em vez de eliminá-los.
4. **DEVE** toda mudança ser classificada antes da implantação como reversível ou irreversível, e a classificação registrada no pedido de mudança. Porque: a irreversibilidade identificada na revisão custa uma conversa; identificada no incidente custa dados.
5. **DEVE** uma mudança irreversível ser decomposta em passos individualmente reversíveis (técnica de duas fases ou expandir-migrar-contrair), cada um implantado e verificado antes do seguinte. Porque: a irreversibilidade fica concentrada em um único passo final, pequeno e deliberado.
6. **DEVE** a fase que *remove* a capacidade antiga (parar de ler o formato antigo, apagar coluna, apagar endpoint, descartar campo) vir por último, depois de reescrever todos os dados antigos no formato novo e depois de uma janela de observação. Porque: remover cedo apaga o caminho de volta.
7. **DEVE** a versão preparatória (fase 1) *ler* o formato novo antes de qualquer versão *escrever* o formato novo (fase 2). Porque: se a fase 2 for revertida, o dado novo já existente continua legível pela fase 1.
8. **DEVERIA** leitores preservarem campos desconhecidos ao regravar um registro. Porque: impede que a versão antiga apague campos da versão nova e muitas vezes elimina a necessidade de duas fases.
9. **DEVERIA** o formato de serialização ter versão explícita, gravada junto ao dado e independente da versão do código, com métrica das versões lidas e escritas. Porque: permite saber, no incidente, que dados novos existem e quanto.
10. **DEVE** configuração e flags terem versionamento, histórico de alteração, revisão e a mesma estratégia de entrega progressiva do código. Porque: uma parte relevante dos incidentes vem de mudanças de configuração, não de binários. Ver [feature flags](./07-feature-flags.md) e [entrega de configuração como mudança](./13-implantacao-declarativa-e-entrega-de-configuracao.md).
11. **DEVERIA** mudanças pequenas e autocontidas serem preferidas a lotes grandes. Porque: o artefato menor reverte com menos efeito colateral e a causa de uma regressão é mais óbvia.
12. **DEVE** a ordem de implantação ser registrada: na ida, leitores antes de escritores; na volta, escritores antes de leitores. Porque: a ordem errada produz dados ilegíveis.

### Decisão e execução

13. **DEVE** a mitigação ser tentada antes do diagnóstico completo quando a degradação coincide no tempo com uma mudança. Porque: parar o impacto é o objetivo; a causa se investiga depois, com o sistema estável.
14. **DEVE** a escolha do mecanismo de mitigação seguir a ordem do mais rápido e menos amplo ao mais lento e mais amplo: desligar flag, desviar tráfego para a versão anterior (se coexistir), reverter artefato, e só então corrigir avançando. Porque: cada degrau troca velocidade por abrangência e por risco.
15. **DEVE** o rollback manual e o automático usarem o *mesmo* mecanismo e o mesmo pipeline da implantação normal. Porque: o caminho exercitado todo dia é o que funciona no incidente; um procedimento de emergência separado e raro falha quando necessário.
16. **DEVERIA** o pipeline separar *velocidade possível* de *velocidade permitida*: ser rápido o bastante para qualquer cenário e ter limites de taxa de mudança ajustáveis por política. Porque: em emergência só se altera o limite, não o sistema.
17. **DEVERIA** o rollback poder usar lotes maiores que os da implantação (implantar em lote pequeno, reverter em lote grande). Porque: o rollback tem confiança maior (versão já conhecida) e a recuperação deve ser mais rápida que a ida.
18. **DEVE** verificar, após o rollback, que o sinal de saúde voltou ao normal, com o mesmo critério que dispararia a reversão. Porque: o rollback pode não ser a causa-raiz da recuperação, ou pode ter falhado em silêncio.
19. **DEVE** o rollback de uma mudança de segurança considerar o custo de reabrir a vulnerabilidade. Porque: reverter uma correção de segurança pode reintroduzir a falha; se isso importa, prefira corrigir avançando ou use um piso de versão mínima aceitável.

### Rollback automático

20. **DEVERIA** existir rollback automático disparado por sinal de saúde para toda implantação que passa por produção. Porque: a reversão frequentemente já começou quando o humano é acionado.
21. **DEVE** o gatilho usar um conjunto pequeno de métricas ligadas ao impacto ao usuário (taxa de erro, latência, falha de verificação de saúde), comparadas entre a versão nova e o controle que roda a versão antiga. Porque: métricas ruidosas (uso de CPU isolado) geram falso positivo; métricas agregadas escondem um problema numa população pequena.
22. **DEVE** o gatilho considerar medições por versão, não só agregados globais, e também limites absolutos de nível de serviço. Porque: canário e controle podem degradar juntos, caso em que a comparação relativa não vê nada.
23. **DEVE** haver tempo de observação (assentamento) e volume mínimo de tráfego em cada estágio antes de promover. Porque: problemas lentos ou de caminhos raros só aparecem sob carga suficiente.
24. **DEVERIA** haver um alarme agregado por equipe e região que, ao disparar, reverte todas as implantações em curso dessa equipe naquele escopo. Porque: evita que várias mudanças simultâneas escondam-se entre si.
25. **DEVE** o sistema impedir *novas* implantações enquanto um alarme agregado estiver ativo, com exceção explícita e auditada para a própria correção. Porque: impede a reversão em cascata e a corrida entre rollback e novas entregas.
26. **DEVE** o rollback automático ter limites contra oscilação: no máximo uma reversão por mudança, bloqueio da mudança revertida até decisão humana e, se o alarme persistir depois da reversão, escalonamento a humano em vez de nova tentativa automática. Porque: sem isso a reversão em cascata derruba versões sadias.
27. **EVITAR** gatilho que avalia a causa errada: investigar se o problema do canário é de infraestrutura compartilhada antes de culpar a versão. Porque: isolamento imperfeito produz acusação falsa.

### Dados e efeitos colaterais

28. **DEVE** o plano de rollback declarar o que *não* volta: dados gravados no formato novo, mensagens publicadas, notificações enviadas, chamadas a sistemas de terceiros, cobranças, arquivos exportados. Porque: o rollback de código não desfaz o mundo.
29. **DEVE** a versão anterior tolerar dados no formato novo (leitura ou preservação), ou a mudança de formato ser protegida por duas fases. Porque: caso contrário o rollback quebra a leitura do que já foi escrito.
30. **DEVERIA** efeitos externos que a nova versão pode emitir ser controlados por flag ou por modo de execução ("sombra", "somente registrar") até a versão ser confiável. Porque: o que nunca foi emitido não precisa ser compensado.
31. **DEVERIA** existir compensação documentada para cada efeito externo irreversível (mensagem corretiva, estorno, reenvio, reconciliação), executada por script revisado e idempotente. Porque: a compensação feita à mão sob pressão repete ou omite itens. O padrão de saga em si está em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).
32. **EVITAR** restaurar backup como forma de rollback de aplicação. Porque: descarta todas as escritas legítimas posteriores; backup e restore têm seu próprio tratamento em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).

### Teste e prontidão

33. **DEVE** o caminho de rollback ser testado rotineiramente, com testes de atualização e retorno (ida, coexistência, volta) em ambiente que reproduz a topologia de produção (várias instâncias, várias zonas). Porque: com uma instância por serviço o problema de versões mistas não aparece.
34. **DEVE** o teste de rollback usar a mesma configuração e a mesma ordem de implantação da produção, com tráfego realista cobrindo todas as APIs, fluxos e tarefas em lote. Porque: implantar tudo de uma vez no teste esconde a coexistência.
35. **DEVERIA** o teste ter três etapas: implantar em cerca de metade da frota (coexistência), concluir a ida, reverter totalmente com verificação de erros em cada passo. Porque: cada etapa expõe uma classe diferente de falha.
36. **DEVERIA** o rollback ser exercitado em produção por rotina (por exemplo, como parte da implantação normal, em exercícios programados ou por reversão deliberada de mudança segura). Porque: um recurso nunca usado apodrece.
37. **DEVE** as instruções humanas de recuperação ser curtas, claras sob estresse e validadas por quem não as escreveu. Porque: o procedimento falha onde a pessoa não o entende.
38. **DEVE** o tempo de recuperação ter objetivo explícito por classe de mudança (flag, configuração, artefato, dado) e ser medido a cada execução real e de teste. Porque: o que não é medido não é mantido.

## Decisões

### Reverter ou corrigir avançando

| Se | Faça | Senão |
|---|---|---|
| A degradação coincide com uma mudança e há rollback seguro (artefato anterior disponível, compatível nos dois sentidos) | Reverter já e investigar depois | Avaliar roll-forward |
| A mudança é uma flag ou uma configuração | Desligar a flag ou reaplicar o valor anterior; é a mitigação mais rápida e mais estreita | Reverter artefato |
| A versão antiga e a nova coexistem e o tráfego pode ser dirigido | Desviar tráfego para a versão anterior (ver [estratégias de implantação](./08-estrategias-de-implantacao.md)) | Reverter artefato |
| Já existem dados no formato novo e a versão anterior não os lê | Não reverter. Corrigir avançando, ou reverter só se a versão intermediária (que lê os dois formatos) estiver disponível | Reverter normalmente |
| A correção é pequena, conhecida, testável e chega à produção antes que a reversão terminaria | Corrigir avançando, pelo mesmo pipeline, em implantação progressiva | Reverter |
| Reverter reabre uma vulnerabilidade ou reverte um requisito legal | Corrigir avançando; se necessário, mitigar por flag ou por bloqueio de acesso | Reverter |
| A mudança emitiu efeitos externos irreversíveis | Reverter para parar a emissão e, em paralelo, executar a compensação | Apenas reverter |
| A causa é desconhecida e nenhuma mudança recente a explica | Outras mitigações (desviar tráfego, reduzir carga, escalar) e investigar | Reverter a última mudança como hipótese barata, se segura |
| O rollback já foi tentado e o sinal não melhorou | Parar de reverter e investigar: a causa não é a mudança | Continuar a mitigação |

### Escolha do mecanismo de mitigação, do mais rápido ao mais lento

| Se | Faça | Senão |
|---|---|---|
| Existe flag que isola a funcionalidade suspeita | Desligar a flag | Próxima linha |
| Há outra população (ambiente paralelo, instâncias antigas ainda no ar) | Redirecionar tráfego | Próxima linha |
| Artefato anterior imutável e compatível | Reimplantar o artefato anterior | Próxima linha |
| Nenhuma das anteriores é segura | Roll-forward com correção mínima pelo pipeline normal | Escalar para decisão humana |

### Classificação de reversibilidade (antes da implantação)

| Tipo de mudança | Reversível? | Tratamento |
|---|---|---|
| Código sem mudança de estado persistido ou de contrato | Sim | Rollback de artefato |
| Código que muda o formato de dado persistido ou de mensagem | Só com duas fases | Fase 1 lê o novo; fase 2 escreve o novo; contrair por último |
| Coluna ou campo novo, opcional | Sim | Expandir; reverter código sem remover o campo |
| Remover ou renomear campo, coluna, endpoint | Não, até contrair | Expandir, migrar, observar, contrair |
| Mudança de comportamento observável por terceiros | Parcialmente | Flag, versão do contrato, comunicação |
| Efeito externo (e-mail, notificação, cobrança, chamada a terceiro) | Não | Compensação preparada; modo sombra antes |
| Mudança de configuração | Sim, se versionada | Reaplicar anterior; entrega progressiva |
| Mudança de segurança (correção de vulnerabilidade) | Rollback reabre a falha | Piso de versão mínima; preferir roll-forward |

### Quando automatizar o rollback

| Se | Faça | Senão |
|---|---|---|
| O sinal é claro, ligado ao impacto e comparável com controle | Rollback automático por alarme | Alarme com humano na decisão |
| A mudança tem dados no formato novo | Rollback automático só até o ponto em que ainda é compatível; depois, humano | Rollback automático |
| A frota é pequena e há uma única instância | Verificação de saúde com reversão da própria instância | Automático por frota |
| O mesmo alarme disparou após a reversão | Escalar a humano e bloquear novas entregas | Verificar e encerrar |

> Nota (posição minoritária): parte das equipes, especialmente com entrega contínua muito rápida e pipelines curtos, trata roll-forward como padrão e rollback como exceção, com o argumento de que uma correção publicada em minutos é mais segura que reverter para código que pode já ser incompatível com o estado. A posição dominante nas fontes consultadas é manter o rollback como mitigação primária e preferir roll-forward quando há dado incompatível, risco de segurança ou correção trivial e rápida. Uma segunda posição minoritária, em sistemas com requisitos fortes de segurança, defende nunca permitir rollback (somente roll-forward) por causa do risco de reintroduzir vulnerabilidades; a posição intermediária mais comum é permitir rollback com um piso de versão mínima aceitável, elevado só depois que a correção provou estabilidade.

## Checklist

**Ao planejar**

- [ ] A mudança foi classificada como reversível ou irreversível e a classificação está registrada.
- [ ] Se irreversível, foi decomposta em passos reversíveis; o passo que remove a capacidade antiga é o último.
- [ ] O artefato anterior está armazenado, imutável, verificado e implantável sem novo build.
- [ ] A versão nova lê o que a anterior escreve e a anterior lê (ou preserva) o que a nova escreve.
- [ ] A ordem de ida (leitores antes de escritores) e de volta (escritores antes de leitores) está escrita.
- [ ] Formatos persistidos e mensagens têm versão explícita junto ao dado.
- [ ] Configuração e flags têm histórico, revisão e entrega progressiva.
- [ ] Os efeitos externos possíveis estão listados, com flag, modo sombra ou compensação preparada.
- [ ] Gatilhos de rollback automático definidos: métricas por versão, limites absolutos, tempo de observação, tráfego mínimo.
- [ ] Limites contra reversão em cascata definidos (uma reversão por mudança, bloqueio de novas entregas durante alarme, escalonamento).
- [ ] Objetivo de tempo de recuperação definido por tipo de mudança.
- [ ] Teste de ida, coexistência e volta existe e roda no pipeline em topologia de produção.
- [ ] Se for correção de segurança, decidiu-se rollback, roll-forward ou piso de versão.

**Ao revisar**

- [ ] O diff contém alteração de formato, tempo, compressão, ordenação ou protocolo que a versão anterior não tolera? Mudanças sutis (uma constante de tempo) contam.
- [ ] O diff remove leitura de formato antigo antes de todos os dados terem sido reescritos?
- [ ] O diff remove coluna, campo, endpoint ou evento que a versão anterior ainda usa?
- [ ] Há efeito externo novo sem flag nem compensação?
- [ ] O rollback usa o mesmo caminho da implantação normal?
- [ ] O teste de rollback foi executado com versões mistas, não com tudo implantado de uma vez?
- [ ] Cada fase de uma implantação em duas fases foi verificada como concluída em *todas* as instâncias, não só em um mínimo saudável?
- [ ] O plano diz quem decide entre reverter e corrigir avançando, com quais critérios?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Rollback é só reimplantar a versão anterior", sem teste com dados novos | Teste ida, coexistência e volta; fases de preparação e ativação |
| Migração que remove coluna ou formato na mesma implantação que muda o código | Expandir, migrar, observar, contrair em implantações separadas |
| Rollback que aplica o artefato antigo, mas deixa dados e mensagens no formato novo sem leitura | Versão de preparação que lê os dois formatos; preservar campos desconhecidos |
| Procedimento de emergência diferente do caminho normal e executado raramente | Usar o mesmo pipeline, só ajustando limites de taxa |
| Rollback construído durante o incidente | Ferramenta e instruções existentes e testadas antes da implantação |
| Reconstruir a versão antiga a partir do código | Reimplantar o artefato imutável original |
| Configuração editada em produção sem histórico, revisão ou entrega gradual | Tratar configuração como mudança com versão e reversão |
| Gatilho de rollback baseado em CPU ou em média global | Métricas de impacto ao usuário por versão mais limites absolutos |
| Gatilho único e sem tempo de observação: problema lento aparece depois da promoção | Tempo de assentamento e volume mínimo de tráfego por estágio |
| Reversão automática que repete até a frota inteira estar na versão mais velha, ou alterna entre duas versões | Uma reversão por mudança, bloqueio da versão revertida, escalonamento a humano |
| Várias mudanças simultâneas; ninguém sabe qual reverter | Uma mudança por vez por escopo; alarme agregado; bloqueio de entregas em alarme |
| Corrigir avançando uma mudança que escreveu dados incompatíveis sem versão intermediária | Publicar versão que lê os dois formatos, depois corrigir; reescrever dados em segundo plano |
| Rollback que reabre falha de segurança | Piso de versão mínima aceitável; mitigação por flag; roll-forward |
| Reverter repetidas vezes sem que o sinal melhore | Parar e investigar; a mudança pode não ser a causa |
| Usar restauração de backup como rollback de aplicação | Rollback por artefato; restauração só como último recurso e com perda de escritas assumida |
| Efeito externo emitido (notificação, cobrança) sem registro nem compensação | Modo sombra, registro de efeitos emitidos, compensação idempotente |
| Nunca ter executado o rollback em produção | Exercitar rollback por rotina e medir o tempo |
| Rollback testado só em ambiente com uma instância | Topologia realista, ordem de implantação real, coexistência |

## Exemplo agnóstico

Mudança: o serviço passa a gravar um registro de pedido com um campo de preço em formato novo (inteiro em centavos no lugar de texto decimal). Há várias instâncias, e a versão antiga precisa continuar funcionando durante e depois da ida.

```text
# Classificação
mudança: formato persistido do campo preco
reversível_em_um_passo: NÃO  -> decompor

# Fase 0 (já em produção): versão V0 escreve preco_texto, lê preco_texto

# Fase 1 - preparar (V1): lê os dois, escreve o antigo
leitura(registro):
    se registro.versao_formato == 2: return centavos(registro.preco_centavos)
    senão:                            return parse(registro.preco_texto)
escrita(registro): grava preco_texto, versao_formato = 1
preserva campos desconhecidos ao regravar
métrica: versoes_lidas{1,2}, versoes_escritas{1,2}
rollback de V1 para V0: seguro (nenhum dado novo existe)
verificação: 100% das instâncias em V1  (não "mínimo saudável")
observação: vários dias

# Fase 2 - ativar (V2): escreve o novo; lê os dois (mesma leitura de V1)
escrita(registro): grava preco_centavos, versao_formato = 2
rollback de V2 para V1: seguro (V1 lê formato 2)
rollback de V2 para V0: NÃO é seguro
=> piso: não reverter abaixo de V1 depois da fase 2

# Fase 3 - reescrever dados antigos (processo em segundo plano, idempotente)
início: 100% das instâncias em V2
para cada lote, em um só comando atômico por registro:
    preco_centavos = centavos(preco_texto), versao_formato = 2   SE versao_formato == 1
    # condição e conversão usam o valor atual no próprio comando: valor lido antes desfaria escrita mais nova
condição de término: contagem(versao_formato == 1) == 0 durante a janela de observação
se V2 for revertida para V1 no meio: V1 volta a gravar formato 1; refazer a fase 3 depois de voltar a V2

# Fase 4a - contrair o código (V3): remove a leitura do formato 1 e não toca em preco_texto
=> piso: sobe para V2 antes de implantar V3 (V1 voltaria a gravar formato 1, que V3 não lê)
rollback de V3 para V2: seguro (a coluna antiga continua lá)

# Fase 4b - contrair o esquema: migration separada, depois da janela de rollback de V3
=> piso: sobe para V3 (V2 ainda consulta preco_texto)
passo 1: tornar preco_texto inacessível (renomear) e observar; reversível
passo 2: remover a coluna; é o único passo sem volta

# Pipeline de qualquer fase
estágio 1: uma unidade (uma instância) com métricas próprias
  gatilho: se taxa_erro(nova) > taxa_erro(controle) + margem  OU  p99(nova) > limite
           OU taxa_erro_absoluta > teto  ->  reverter automático
  observação: tempo T_min E tráfego >= N_min E métricas presentes
  T_max vencido sem isso: não promover, reverter e acionar o plantão   # comparação sem dados nunca dispara o gatilho
estágio 2..n: ondas por zona, uma zona por vez; observação a cada onda
alarme agregado da equipe: se disparar -> reverter todas as implantações em curso
                           e bloquear novas até decisão humana
reversão: no máximo 1 por mudança; se o alarme persistir -> escalar a humano

# Teste rotineiro (CI e antes da produção)
1. implantar V2 em metade da frota; tráfego realista; checar coexistência com V1
2. concluir a ida para V2
3. reverter para V1; checar erros em cada passo; registrar o tempo

# Decisão no incidente
sintoma + coincide com mudança:
  há flag?                -> desligar flag
  há dado no formato novo?-> V1 lê -> reverter para V1; não reverter para V0
  efeito externo emitido? -> reverter para parar emissão + compensar
  reverteu e não melhorou -> parar; investigar; causa não é a mudança
```

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 8 (Release Engineering) — https://sre.google/sre-book/release-engineering/ — embasa: artefatos reproduzíveis, configuração separada do binário, cherry-picks em ramos de lançamento, reversão de funcionalidades como parte da estratégia de lançamento.
- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems*, cap. 9 (Design for Recovery) — https://google.github.io/building-secure-and-reliable-systems/raw/ch09.html — embasa: rollback como primeira mitigação, risco de reabrir vulnerabilidade, roll-forward versus rollback, piso de versão mínima aceitável, emergência como o caminho normal em velocidade máxima, teste dos caminhos de recuperação.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 16 (Canarying Releases) — https://sre.google/workbook/canarying-releases/ — embasa: canário versus controle, métricas por versão, limites absolutos, papel das flags no rollback, a maioria dos incidentes vem de mudança em binário ou configuração.
- Jez Humble, David Farley, *Continuous Delivery*, cap. 10 (Deploying and Releasing Applications) — (não aberto: citado por conhecimento consolidado) — embasa: a necessidade de ter estratégia de reversão (reimplantar a versão anterior, ambiente paralelo) e de que migrações de dados sejam compatíveis com o rollback. A regra vem confirmada por outras fontes abertas desta lista.

**Artigos/papers**

- AWS Builders' Library, *Ensuring rollback safety during deployments* — https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments — embasa: implantação em duas fases, assentamento entre fases, o que torna o rollback inseguro, versão explícita de serializador, preservar campos desconhecidos, ordem de ida e de volta, teste de ida e volta em três etapas.
- AWS Builders' Library, *Automating safe, hands-off deployments* — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: rollback automático por alarme, alarme agregado por equipe, tempo de observação e tráfego mínimo, estágio de uma unidade, ondas por zona, bloqueio de implantações durante alarme, rollback em lotes maiores.

**Blogs**

- Martin Fowler, *Parallel Change* (expandir, migrar, contrair) — https://martinfowler.com/bliki/ParallelChange.html — embasa: a estrutura que mantém o caminho de volta até a fase de contração.
- Martin Fowler, página do livro *Continuous Delivery* — https://martinfowler.com/books/continuousDelivery.html — embasa: a abordagem de pipeline de implantação do livro (sumário parcial; não detalha rollback).

**Sites/guias de referência**

- Google SRE Workbook, *Incident Response* — https://sre.google/workbook/incident-response/ — embasa: mitigar antes de diagnosticar, reverter versão recente como mitigação genérica, construir a ferramenta de reversão antes do incidente.
- DORA, *Continuous delivery* — https://dora.dev/capabilities/continuous-delivery/ — embasa: tempo de restauração do serviço como métrica de entrega e implantação automatizada, de baixo risco, sob demanda.
