---
assunto: entrega-continua
topico: feature-flags
resumo: "Chaves de funcionalidade como mecanismo de entrega: tipos por finalidade, ponto de decisão, avaliação consistente, padrão seguro, desligamento emergencial, ciclo de vida e remoção."
quando_ler: "ao introduzir uma flag, ao desenhar o serviço de avaliação de flags, ao decidir como liberar gradualmente uma mudança ou ao limpar flags acumuladas"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/06-gestao-de-releases, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/14-governanca-de-mudancas, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas]
---
# Feature flags

## Conceitos

**Feature flag** (chave de funcionalidade, *toggle*) é um ponto de decisão em tempo de execução que escolhe entre dois ou mais comportamentos do mesmo artefato implantado, sem novo build nem nova implantação. O mecanismo separa dois eventos que, sem ela, são um só: **implantar** o código em produção e **liberar** o comportamento aos usuários (ver [fundamentos](./01-fundamentos-de-entrega-continua.md) e [implantação × liberação](./06-gestao-de-releases.md)). Com a separação, código incompleto pode ir ao tronco e à produção desligado, e a exposição passa a ser controlada por dados, não por artefatos.

**Anatomia.** Quatro peças, que devem ficar distintas:

1. **Ponto de decisão** (*toggle point*): o lugar do código que pergunta "qual comportamento?".
2. **Roteador** (*toggle router*): o componente que responde à pergunta, dado o contexto de avaliação.
3. **Contexto de avaliação**: atributos do sujeito e do ambiente (identificador estável do usuário ou conta, plano, região, versão do cliente) usados nas regras.
4. **Configuração**: o estado da flag (valor, regras de segmentação, percentual), guardada em arquivo versionado, banco ou serviço dedicado.

**Taxonomia por finalidade.** A finalidade determina longevidade, dinamismo, dono e onde a decisão deve ser tomada. Dois eixos explicam o resto: **longevidade** (dias a anos) e **dinamismo** (estática por implantação; reconfigurável sob demanda; decidida por requisição).

| Tipo | Finalidade | Longevidade | Dinamismo | Dono típico | Onde decidir |
|---|---|---|---|---|---|
| **Liberação** | Mandar trabalho incompleto ao tronco, escondido; ligar quando pronto | Dias a poucas semanas | Estática ou pouco dinâmica | Equipe que constrói a funcionalidade | Ponto de entrada da funcionalidade |
| **Operação** (kill switch, degradação) | Operadores desligam ou reduzem comportamento arriscado ou caro sob carga ou falha | Curta, mas alguns ficam por anos | Reconfigurável em segundos, sem implantação | Operação ou equipe do serviço | Dentro do serviço afetado |
| **Permissão** | Expor funcionalidade a um conjunto de usuários (plano, beta, equipe interna) | Meses a anos | Por requisição | Produto | Borda, onde há contexto do usuário |
| **Experimento** | Comparar variantes por coorte | Horas a semanas | Por requisição, configuração fixa durante o teste | Produto e dados | Borda |
| **Liberação gradual** (percentual, canário) | Expor a um percentual crescente, observando métricas | Dias | Dinâmica, em etapas | Equipe que libera | Borda ou ponto de entrada |

O desenho estatístico de experimentos pertence a [produto, UX e processo](../produto-ux-e-processo/). O modelo de autorização por plano ou papel pertence a [identidade e acesso](../identidade-e-acesso/): a flag de permissão só entrega o "quem vê" como mecanismo, não define o modelo de acesso. Configuração geral em runtime está em [infraestrutura e runtime](../infraestrutura-e-runtime/). Testes em produção como técnica de qualidade estão em [testes e qualidade](../testes-e-qualidade/).

**Por que existe o custo.** Cada flag cria um caminho de código adicional, uma condição de teste, um estado de produção que alguém precisa entender e, ao fim, uma tarefa de remoção. Flag é inventário a minimizar, não recurso a acumular. Uma flag que sobrevive à sua finalidade vira dívida; uma flag reutilizada para outro fim vira armadilha (ver Antipadrões).

**Flag é mudança de produção.** Alterar o valor de uma flag altera o comportamento de produção tanto quanto uma implantação, só que sem artefato, sem pipeline e, muitas vezes, sem revisão. Esse fato justifica tratar flags com o rigor de [governança de mudanças](./14-governanca-de-mudancas.md) e de [configuração como mudança](./13-implantacao-declarativa-e-entrega-de-configuracao.md).

**Alternativas que valem antes de uma flag de liberação.** Dividir a funcionalidade em fatias pequenas que já entregam valor, ou construir tudo menos o ponto de entrada visível e adicioná-lo por último (interface "pedra angular"), evita a flag por completo. Para troca de implementação interna, a abstração em ramo (*branch by abstraction*) usa uma interface com duas implementações, o que é uma flag com ponto de decisão único (ver [trunk-based development](./03-trunk-based-development-e-estrategias-de-ramificacao.md)).

## Regras

### Tipos, dono e ciclo de vida

1. **DEVE** classificar toda flag por finalidade (liberação, operação, permissão, experimento) no momento da criação. Porque: a finalidade define longevidade, dono, onde decidir e quando remover; flag sem tipo não tem critério de remoção.
2. **DEVE** registrar para cada flag: nome, finalidade, dono (equipe, não pessoa), data de criação, data de expiração prevista, critério de remoção e descrição do comportamento com a flag desligada e ligada. Porque: sem dono e prazo, a flag se torna imortal quando o autor muda de equipe.
3. **DEVE** criar, junto com cada flag de liberação, a tarefa de remoção no backlog e o prazo de expiração. Porque: o custo de manter a flag só aparece depois da liberação, quando ninguém mais está olhando.
4. **DEVE** tratar flags de liberação e de experimento como temporárias e flags de operação e de permissão como potencialmente permanentes, com revisão periódica explícita das permanentes. Porque: a mesma política de limpeza não serve a durações tão distintas.
5. **DEVE** escopar cada flag a uma única equipe e a uma única finalidade. Porque: flag compartilhada entre equipes cria acoplamento de lançamento e ninguém pode removê-la sozinho.
6. **DEVERIA** impor um teto ao número de flags ativas por serviço, de modo que criar uma nova exija remover uma antiga. Porque: o teto transforma a limpeza em restrição de fluxo, não em boa intenção.
7. **EVITAR** flag de liberação como primeiro recurso. Porque: fatias pequenas ou ponto de entrada tardio entregam o mesmo isolamento sem criar caminho paralelo.

### Pontos de decisão no código

8. **DEVE** desacoplar o ponto de decisão da lógica de decisão: o código de negócio pergunta a uma função de nome semântico ("deve incluir cancelamento no e-mail?"), não lê a chave da flag. Porque: mudar escopo ou motivo da flag toca um lugar só, e não existem textos de chave espalhados.
9. **DEVE** manter o número de pontos de decisão por flag no mínimo, de preferência um, no ponto de entrada que leva ao novo comportamento. Porque: o custo de remoção é proporcional ao número de pontos; um ponto único torna a remoção uma edição trivial.
10. **DEVERIA**, quando a flag for de vida longa ou exigir vários pontos, inverter a decisão: a decisão é resolvida uma vez na composição do componente (injeção de configuração ou escolha de estratégia) e o componente não conhece flags. Porque: componente sem referência a flag é testável nos dois estados passando configuração, e a remoção apaga a escolha na composição, não condicionais.
11. **EVITAR** condicionais pontuais repetidos para a mesma flag em vários lugares. Porque: cada um é um ponto de erro, de teste e de remoção.
12. **DEVE** adotar a convenção de que **flag desligada significa comportamento existente ou legado**. Porque: a convenção torna o desligamento sempre seguro e viabiliza as regras de teste e de padrão seguro abaixo.
13. **DEVE** tomar a decisão da flag no servidor ou na camada que controla o dado, não no cliente, quando a flag protege lógica, dado ou funcionalidade sensível. Porque: o cliente é controlável pelo usuário; sobrescritas e regras visíveis no cliente podem vazar funcionalidade ou serem adulteradas.
14. **DEVERIA** posicionar decisões de permissão e de experimento na borda (onde há contexto do usuário) e decisões técnicas (trocar implementação, camada de cache) dentro do serviço afetado. Porque: a borda tem o contexto; o interior tem o conhecimento do que muda.
15. **DEVE** decidir uma vez por requisição e propagar o resultado adiante, em vez de reavaliar a mesma flag em etapas distintas da mesma requisição. A exceção é o kill switch (regra 21). Porque: reavaliar permite que uma mudança de configuração no meio da requisição produza caminho híbrido.

### Avaliação, segmentação e consistência

16. **DEVE** avaliar com contexto explícito e **identificador estável** do sujeito (usuário ou conta, conforme a unidade de liberação). Porque: sem identificador estável, o percentual vira sorteio por requisição e o usuário alterna entre comportamentos.
17. **DEVE** atribuir coortes por função de dispersão determinística sobre `identificador + sal próprio da flag`, mapeada em faixas fixas (por exemplo, 0 a 9999). Porque: a atribuição é reproduzível entre processos e serviços sem estado compartilhado, e o sal por flag evita correlação de coortes entre flags diferentes.
18. **DEVE** ampliar um percentual apenas aumentando o limite da faixa, nunca trocando o sal. Porque: ampliar só acrescenta usuários ao tratamento; trocar o sal reembaralha todos e quebra a consistência. Trocar o sal só se justifica de propósito, para reiniciar um experimento ou depois de variante defeituosa.
19. **DEVE** definir a unidade de atribuição (usuário, conta, dispositivo, organização) por flag e usar a mesma em todos os serviços que avaliam essa flag. Porque: unidades diferentes entre serviços dão decisões divergentes para a mesma jornada.
20. **DEVE** tratar a transição de anônimo para autenticado: ou atribuir por um identificador que sobrevive à transição, ou carregar a decisão já tomada para a identidade autenticada. Porque: sem isso, o mesmo humano vê comportamento diferente antes e depois do login.
21. **DEVE** garantir consistência entre serviços de uma mesma jornada resolvendo a decisão **uma vez na entrada** e propagando-a (cabeçalho ou campo de contexto assinado) em vez de cada serviço reavaliar de forma independente, quando a jornada exigir comportamento coerente. Isso vale para a decisão de **coorte** (liberação, experimento, permissão). O **kill switch** e as demais flags de operação são lidos localmente por cada serviço, imediatamente antes do efeito, e prevalecem sobre a decisão propagada. Em mensagem assíncrona, a decisão leva instante de emissão e validade curta; vencida, o consumidor reavalia. Porque: serviços leem a configuração em momentos diferentes e divergem durante a propagação; e um desligamento embutido na decisão da entrada não alcança o que já está em voo ou na fila.
22. **DEVERIA** usar atribuição determinística sem estado; usar atribuição persistida (registro usuário, flag, variante) quando a decisão não puder mudar nem sob alteração de regra, por exemplo em experimentos longos. Porque: a dispersão é rápida e resiliente mas depende do identificador e do sal; a persistência dá estabilidade absoluta ao custo de latência, dependência de armazenamento e estado a gerenciar.
23. **EVITAR** reduzir o percentual e depois subir de novo esperando que as mesmas pessoas voltem. Porque: dependendo da implementação, parte dos usuários perde e ganha acesso de forma diferente; trate redução como evento que invalida a expectativa de consistência.
24. **EVITAR** colocar dado pessoal ou sensível no contexto de avaliação enviado a um serviço terceiro. Porque: o contexto trafega e pode ser registrado; envie só os atributos necessários às regras (ver [segurança por design](../seguranca-por-design/)).

### Valor padrão e indisponibilidade da fonte

25. **DEVE** exigir um valor padrão em toda chamada de avaliação, definido no código e com o mesmo sentido da convenção "desligada = comportamento existente". Porque: o padrão é o que o sistema faz quando tudo mais falha.
26. **DEVE** garantir que a avaliação **nunca lança nem bloqueia indefinidamente**: erro, tipo inesperado, flag inexistente ou fonte indisponível retornam o padrão e registram o motivo (razão e código de erro) em métrica, não em log por chamada. Porque: a avaliação está no caminho quente; uma falha da fonte de flags não pode derrubar a requisição, e log por chamada degrada o desempenho.
27. **DEVE** avaliar em processo, a partir de uma cópia local das regras atualizada por varredura periódica ou por fluxo de eventos, e não por chamada de rede em cada avaliação. Porque: elimina a dependência síncrona e mantém a latência em microssegundos.
28. **DEVE** definir, para cada flag crítica, o comportamento quando a fonte está fora: manter a **última configuração conhecida** (preferido) e só então cair no padrão do código. Persista essa configuração fora da memória do processo (arquivo local, cópia embarcada na implantação, cópia no ambiente) e carregue na partida a mais recente das válidas. Porque: voltar ao padrão do código pode reverter silenciosamente uma funcionalidade liberada, e o cache em memória some justamente quando a instância reinicia ou a frota escala com a fonte fora.
29. **DEVE** definir o padrão de uma flag de funcionalidade nova como **desligado**, e o padrão de um kill switch como **desativado** (funcionalidade continua ligada). Porque: assim a perda da fonte não expõe funcionalidade inacabada. Na partida sem cópia, porém, esse padrão desfaz a liberação em curso e ignora um kill switch já acionado; quem evita isso é a cópia persistida da regra 28.
30. **DEVE** expor o estado da fonte (pronta, desatualizada, em erro, fatal) e a idade da última configuração carregada como métrica com alerta. Porque: o uso silencioso de padrões ou de configuração velha é uma falha invisível.
31. **DEVE** incluir no teste de resiliência o cenário "serviço de flags fora do ar na partida e em regime". Se voltar ao padrão for inseguro para alguma flag (dado já gravado pelo caminho novo), a partida sem nenhuma cópia válida falha, em vez de seguir com o padrão. Não ponha a fonte de flags na prontidão: ela é compartilhada pela frota (ver [verificações de saúde](../infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao.md), regra 8, e [configuração em runtime](../infraestrutura-e-runtime/13-configuracao-em-runtime.md), regra 24). Porque: a partida sem configuração e sem cópia é o caso em que o padrão do código realmente decide (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)).

### Desligamento emergencial

32. **DEVE** prover chave de desligamento (*kill switch*) para toda mudança de risco que toque dinheiro, dado persistente, integração externa ou caminho crítico, criada **antes** da liberação. Porque: no incidente, não há tempo de escrever e implantar a chave.
33. **DEVE** garantir que o kill switch seja acionável pelos operadores em segundos, sem implantação, sem aprovação em cadeia e sem depender do mesmo caminho que está falhando, e que valha também para requisições em voo e mensagens já enfileiradas (regra 21). Porque: a chave só vale se o custo de uso for menor que o do dano.
34. **DEVE** criar o kill switch como flag separada da flag de liberação, com nome próprio, e não converter a flag de liberação em kill switch no lugar. Porque: converter exige coordenar código e implantação e pode desligar por acidente uma funcionalidade lançada.
35. **DEVE** definir, antes de liberar, o que "desligado" faz com os dados já gravados pelo novo caminho (gravações novas, filas, estados intermediários). Porque: desligar a funcionalidade não desfaz efeitos; sem plano de compatibilidade, o desligamento corrompe (ver [compatibilidade](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) e [rollback](./12-rollback-e-roll-forward.md)).
36. **DEVERIA** testar o acionamento do kill switch periodicamente em produção ou ambiente equivalente. Porque: chave nunca exercitada tende a estar quebrada quando for necessária.
37. **EVITAR** manter muitos kill switches permanentes. Porque: kill switches de longa vida são ferramenta de degradação manual sob carga para funcionalidades não vitais, e cada um é inventário.

### Flag como mudança de produção

38. **DEVE** versionar a configuração das flags (valores, regras, percentuais) em repositório com histórico, ou em serviço com histórico e auditoria equivalentes, com autor, instante, valor anterior, valor novo e motivo. Porque: a pergunta de todo incidente é "o que mudou?" e a flag é uma das respostas.
39. **DEVE** restringir quem pode alterar flags de produção por papel e por tipo de flag, com revisão por segunda pessoa para flags de risco. Porque: alterar flag equivale a implantar; a ausência de revisão reproduz o risco da implantação manual sem conferência.
40. **DEVE** emitir um evento de mudança de flag para observabilidade (marcador em painéis e correlação com métricas de erro). Porque: a causa de uma regressão precisa ser achada comparando métricas com a linha do tempo das mudanças (ver [observabilidade](../observabilidade-e-operacao/)).
41. **DEVE** liberar mudanças de flag de risco **em etapas** (equipe interna, percentual pequeno, ampliação) com métricas de guarda e critério de interrupção, como em [entrega progressiva](./09-entrega-progressiva-e-verificacao-pos-implantacao.md). Porque: uma flag permite essa gradação sem nova implantação, e desperdiçá-la contradiz a razão de sua existência.
42. **DEVERIA** promover a configuração de flags por ambientes (teste, homologação, produção) com o mesmo mecanismo do código, sem copiar valores à mão. Porque: configuração divergente entre ambientes torna o teste não representativo.
43. **EVITAR** alterar flag fora da janela e dos canais de mudança acordados (sexta à noite, sem canal de comunicação). Porque: a facilidade técnica de mudar não reduz o risco da mudança.

### Teste

44. **DEVE** testar cada artefato nos dois estados da flag, não em todas as combinações. Porque: as combinações crescem exponencialmente (2^n) e a maioria das flags é independente.
45. **DEVE** executar sempre estas configurações: (a) a **configuração esperada em produção**; (b) a configuração do candidato à liberação (flags em curso ligadas); (c) **tudo desligado** (comportamento legado, o fallback); e, ocasionalmente, (d) tudo ligado. Porque: cobrem o que será executado, o que será ligado em seguida, o recuo e a regressão futura.
46. **DEVE** tornar flags que interagem (mesmo fluxo, mesmos dados) uma única flag com variantes, ou testar o par explicitamente. Porque: a independência é o que permite não testar o produto cartesiano; quando ela não vale, o produto cartesiano local precisa de teste.
47. **DEVERIA** ter um mecanismo de sobrescrita por requisição para testes automatizados e depuração (cabeçalho ou parâmetro assinado, restrito a ambientes de teste ou a usuários autorizados). Porque: permite testar o estado desejado sem alterar a configuração global.
48. **DEVERIA** fazer o teste falhar ou o serviço recusar a partida quando uma flag passa da data de expiração (bomba-relógio). Porque: converte o prazo em restrição executável.

### Remoção

49. **DEVE** remover a flag inteira ao fim da vida: a definição na configuração, todos os pontos de decisão, o ramo morto do código, os testes do ramo removido e a entrada no inventário. Porque: remoção parcial deixa código morto que pode ser reativado por erro de configuração.
50. **DEVE** fazer a remoção em passos que respeitem a ordem segura: (1) fixar o valor desejado em produção por tempo suficiente para cobrir um ciclo completo do negócio e a janela de rollback; (2) remover o ponto de decisão e o ramo não escolhido, implantar; (3) apagar a definição da flag só depois que a janela de rollback da implantação do passo 2 fechar **e** a métrica de avaliações da flag ficar em zero por todo esse período; em cliente instalado, só quando a última versão que avalia a flag sair da faixa suportada (ver [versões antigas em campo](../arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo.md)); (4) remover dados e esquemas do caminho antigo, se houver. Porque: enquanto existir código que avalia a flag, inclusive o que voltaria num rollback, apagar a definição o faz cair no padrão e pode reverter a funcionalidade.
51. **DEVE** tratar uma flag com 100% de liberação como candidata à remoção, não como removível automaticamente; verificar se é um kill switch ou de operação deliberado. Porque: percentual total não prova que a flag perdeu a finalidade.
52. **DEVERIA** automatizar a detecção (flags sem alteração por N semanas, flags expiradas, flags sem tráfego de avaliação) e a geração da alteração de limpeza para o dono, com lembretes. Porque: sem gatilho automático, a limpeza depende de disciplina individual, que falha.
53. **DEVE** tratar a remoção como trabalho planejado com prioridade, não como "quando sobrar tempo". Porque: o custo é pago pelo fluxo futuro de toda a equipe.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Trabalho grande precisa ir ao tronco antes de pronto | Flag de liberação com ponto único de entrada e prazo | Fatias pequenas que já entregam valor, sem flag |
| Troca de implementação interna (novo repositório de dados, novo cálculo) | Abstração em ramo com duas implementações e escolha na composição | Flag com condicional pontual, só se houver um único ponto |
| Mudança de risco precisa de recuo em segundos | Kill switch separado, criado antes da liberação | Se risco baixo e recuo por implantação é rápido, dispense a chave |
| Exposição gradual a usuários | Percentual por dispersão determinística com identificador estável e faixa fixa | Coorte persistida, se a decisão não pode mudar nem sob mudança de regra |
| Jornada passa por vários serviços | Decidir a coorte na entrada e propagar; ler o kill switch em cada serviço, antes do efeito | Cada serviço avalia, só se divergência momentânea for aceitável |
| Funcionalidade para um plano ou grupo | Flag de permissão na borda; o modelo de acesso fica em [identidade e acesso](../identidade-e-acesso/) | Se for regra de negócio permanente por papel, não use flag: modele como permissão |
| Flag protege lógica ou dado sensível | Decidir no servidor | Decidir no cliente apenas para variações cosméticas |
| A fonte de flags está indisponível | Última configuração conhecida, inclusive na partida, a partir de cópia persistida; depois padrão do código | Sem nenhuma cópia: padrão do código; se ele for inseguro para a flag, falhar a partida |
| Duas flags afetam o mesmo fluxo | Unificar em uma flag com variantes ou testar o par | Flags independentes, com testes dos dois estados de cada uma |
| Flag em 100% há várias semanas | Remover (passos da regra 50) | Se for kill switch ou operação, reclassificar e manter com revisão |
| Precisa reutilizar um nome de flag antigo | Não reutilize; crie flag nova | Nunca existe "senão" aceitável |
| Muitas flags de vida longa dividem decisões | Estratégia injetada na composição e inventário com revisão trimestral | Reduzir o escopo ou promover o comportamento a código normal |

> Nota (posição minoritária): parte da literatura recomenda que a conversão de uma flag de liberação em kill switch seja a prática ("depois de lançada, a flag vira a chave de emergência"). A posição dominante, adotada aqui, é criar chave separada, porque a conversão no lugar mistura ciclo de vida de liberação (curto) com o de operação (longo) e arrisca desligamento acidental.

> Nota (posição minoritária): algumas fontes preferem voltar ao padrão do código assim que a fonte cai. A especificação de avaliação citada só exige devolver o valor padrão quando a avaliação falha, e deixa o cache a cargo do provedor. Esta base acrescenta "usar antes a última configuração conhecida", porque o padrão do código só é seguro como último recurso e pode reverter uma liberação em curso.

> Nota (posição minoritária): para flags de liberação, parte dos autores aceita guardar a configuração em arquivo versionado e alterar só por implantação, por reprodutibilidade; para flags de operação, a configuração dinâmica é necessária. As duas posições coexistem: o dinamismo deve acompanhar a finalidade (ver [configuração como mudança](./13-implantacao-declarativa-e-entrega-de-configuracao.md)).

## Checklist

**Ao planejar**

- [ ] Alternativa sem flag (fatia pequena, ponto de entrada tardio) foi descartada com motivo.
- [ ] Finalidade, dono (equipe), data de expiração e critério de remoção registrados; tarefa de remoção criada.
- [ ] Padrão seguro definido: nova funcionalidade desligada; kill switch desativado.
- [ ] Ponto de decisão único, com função de nome semântico ou escolha na composição.
- [ ] Unidade de atribuição e identificador estável definidos; tratamento do anônimo para autenticado resolvido.
- [ ] Consistência entre serviços definida quando a jornada cruza serviços: coorte decidida na entrada e propagada com validade; kill switch lido em cada serviço antes do efeito.
- [ ] Kill switch separado definido para mudanças de risco; efeito sobre dados já gravados descrito.
- [ ] Comportamento com a fonte indisponível definido (última configuração conhecida, depois padrão), inclusive na partida, com cópia fora da memória.
- [ ] Plano de ampliação em etapas, com métricas de guarda e critério de interrupção.
- [ ] Combinações de teste decididas (produção esperada, candidato, tudo desligado, ocasional tudo ligado).
- [ ] Quem altera, quem revisa e onde a mudança é auditada.

**Ao revisar**

- [ ] A chave não aparece como texto literal espalhado; só o roteador conhece a chave.
- [ ] Número de pontos de decisão por flag é mínimo; sem condicionais repetidos.
- [ ] Flag desligada preserva o comportamento existente; teste cobre os dois estados.
- [ ] Toda avaliação tem padrão e não lança; erros viram métrica.
- [ ] O nome da flag é novo, nunca reaproveitado de flag removida.
- [ ] A flag que protege dado ou lógica sensível é decidida no servidor.
- [ ] Alteração de flag gera registro de auditoria e evento visível na observabilidade.
- [ ] Inventário: flags vencidas, sem dono, em 100% ou sem avaliação foram tratadas.
- [ ] A remoção seguiu a ordem: fixar valor, remover código, implantar, esperar a janela de rollback e as avaliações zerarem, apagar definição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nome de flag antigo reaproveitado para um novo fim, com código legado ainda reagindo ao nome | Nunca reutilizar nome; nome novo; remover o código morto antes de criar nada. Caso real (2012): flag reaproveitada reativou código morto de 8 anos em um servidor não atualizado de uma frota de oito, sem kill switch, e o prejuízo passou de 400 milhões de dólares em 45 minutos |
| Código morto de flag antiga permanece em produção "por segurança" | Remover; código sem uso é risco ativo, pois um valor errado o reativa |
| Flags de liberação com meses de idade, sem dono, ninguém sabe o efeito de desligar | Inventário com expiração; bomba-relógio; teto de flags; remoção planejada |
| Mesma chave lida em dezenas de lugares | Um roteador, uma função semântica por decisão, ponto único de entrada |
| Percentual avaliado por sorteio a cada requisição | Dispersão determinística de identificador estável com sal por flag |
| Troca do sal para "ampliar" o percentual | Aumentar só o limite da faixa; sal só muda de propósito |
| Serviços avaliam a mesma flag de modo independente e divergem durante a propagação | Decidir a coorte na entrada e propagar na jornada; só o kill switch é lido em cada serviço |
| Falha do serviço de flags derruba o sistema ou aumenta a latência por chamada de rede | Avaliação em processo com cópia local, tempo limite, padrão e métrica de estado |
| Padrão do código diferente do estado de produção, e a fonte cai | Última configuração conhecida, persistida e lida na partida, e padrão alinhado à convenção "desligada = legado" |
| Kill switch inexistente, ou criado só durante o incidente | Criar antes da liberação, separado, testado, acionável em segundos |
| Rollback parcial (retirar código de uma parte da frota) com flag ainda ligada | Desligar a flag para toda a frota primeiro; rollback consistente de sistema |
| Flag alterada em produção sem revisão, sem registro nem aviso | Auditoria, papéis, revisão por segunda pessoa, evento na observabilidade |
| Teste da matriz completa de combinações, ou nenhum teste do estado desligado | Dois estados por flag; poucas configurações nomeadas; flags acopladas viram uma |
| Flag de permissão usada como modelo de autorização | Modelar autorização em [identidade e acesso](../identidade-e-acesso/); flag só liga a funcionalidade |
| Flag de experimento alterada no meio do teste | Congelar configuração durante o experimento; coorte consistente |
| Decisão no cliente para esconder funcionalidade sensível | Decidir no servidor; tratar o cliente como não confiável |
| Conversão de flag de liberação em kill switch no lugar | Chave separada com nome próprio |
| Flag em 100% removida automaticamente sem checar se é kill switch | Verificar finalidade antes de remover |
| Padrão do kill switch "ativado" | Padrão "desativado"; a funcionalidade continua ligada se a fonte cair |

## Exemplo agnóstico

Pseudocódigo neutro. Cadastro, roteador, ponto de decisão, avaliação consistente e padrão seguro.

```text
// 1. Cadastro (versionado, revisado, auditado)
flag "novo-calculo-frete":
  finalidade:   liberacao
  dono:         equipe-checkout
  criada_em:    2026-03-01
  expira_em:    2026-04-15            // gera falha no teste/partida depois desta data
  remover_quando: 100% por 14 dias sem incidente
  padrao_codigo: DESLIGADO            // desligada = comportamento legado
  regras:
    - segmento "interno"  -> LIGADO
    - percentual 10% de unidade="conta", sal="novo-calculo-frete-v1" -> LIGADO
    - senao -> DESLIGADO

flag "desligar-novo-calculo-frete":   // kill switch: separado, criado antes
  finalidade:   operacao
  dono:         equipe-checkout
  padrao_codigo: DESATIVADO            // fonte caiu => funcionalidade segue como está
  regras:
    - global -> DESATIVADO

// 2. Roteador (em processo; cópia local atualizada por eventos ou varredura)
funcao avaliar(chave, contexto, padrao):
  tentar:
    cfg = copia_local.obter(chave)                 // sem rede na chamada
    se cfg == nulo:           registrar_metrica(chave, "inexistente"); retornar padrao
    se cfg.tipo != tipo(padrao): registrar_metrica(chave, "tipo"); retornar padrao
    se contexto.id_estavel == nulo e cfg.exige_id: retornar padrao
    retornar aplicar_regras(cfg.regras, contexto)
  capturar qualquer erro:
    registrar_metrica(chave, "erro")               // nunca lança, nunca bloqueia
    retornar padrao

funcao pertence_ao_percentual(id, sal, limite_em_10000):
  faixa = dispersao_uniforme(id + sal) mod 10000   // determinística, sem estado
  retornar faixa < limite_em_10000                 // ampliar = subir o limite; sal fica

// 3. Funções semânticas: únicas que conhecem as chaves
funcao coorte_do_frete_novo(contexto):               // propagável
  retornar avaliar("novo-calculo-frete", contexto, padrao=DESLIGADO) == LIGADO

funcao frete_novo_desligado(contexto):               // nunca propagada: lida em cada serviço
  retornar avaliar("desligar-novo-calculo-frete", contexto, padrao=DESATIVADO) == ATIVADO

// 4. Ponto de decisão único, na composição (inversão de decisão)
funcao montar_servico_de_frete(contexto, na_coorte):  // chamada imediatamente antes do efeito
  se na_coorte e nao frete_novo_desligado(contexto):
    retornar CalculoFreteNovo()
  retornar CalculoFreteLegado()
// remoção: apagar as funções semânticas e a escolha; fica CalculoFreteNovo.
// A definição só sai depois da janela de rollback e com zero avaliações (regra 50).

// 5. Consistência na jornada: a coorte é decidida na entrada e propagada; o kill switch, não
na_entrada(requisicao):
  decisoes = { "frete_novo": coorte_do_frete_novo(contexto(requisicao)),
               "valida_ate": agora() + VALIDADE_CURTA }
  requisicao.cabecalho["decisoes"] = assinar(decisoes)   // segue também nas mensagens publicadas

em_cada_servico(entrada):                                // requisição ou mensagem
  d = verificar_assinatura(entrada.cabecalho["decisoes"])
  na_coorte = d.frete_novo se d é válida e agora() <= d.valida_ate
              senao coorte_do_frete_novo(contexto(entrada))
  servico = montar_servico_de_frete(contexto(entrada), na_coorte)   // lê o kill switch aqui
  // operação que já gravou por um caminho termina por ele ou é compensada, conforme a regra 35

// 6. Testes
rodar_suite(configuracao = producao_esperada)
rodar_suite(configuracao = producao_esperada + flags_em_curso_ligadas)
rodar_suite(configuracao = tudo_desligado)               // fallback legado
rodar_suite(configuracao = tudo_ligado)                  // periódico
teste_expiracao: falha se alguma flag.expira_em < hoje
```

Registro de auditoria mínimo (esquema neutro):

```text
mudanca_de_flag(
  id, flag, autor, aprovador, instante,
  valor_anterior, valor_novo, motivo,
  ambiente, referencia_do_chamado
)
```

## Referências

**Livros**

- Pete Hodgson e Patricio Echagüe, *Feature Flag Best Practices* (O'Reilly, 2019), práticas sobre consistência de flag, transição anônimo para autenticado, decisão no servidor, decisão perto da lógica de negócio, escopo por equipe, testabilidade, flags em escala e ciclo de retroalimentação (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403, e os títulos das práticas foram confirmados por busca) — embasa: regras 5, 13, 14, 16, 20, 44 a 47, confirmadas em acesso aberto pelo artigo de Hodgson abaixo.
- Jez Humble e David Farley, *Continuous Delivery* (Addison-Wesley, 2010), capítulos 1 e 14 (não aberto: citado por conhecimento consolidado) — embasa: separação entre implantação e liberação e valor de manter o tronco liberável, confirmado pelo artigo de Fowler abaixo.
- Michael T. Nygard, *Release It!* (2ª ed., Pragmatic Bookshelf, 2018), padrões de estabilidade, disjuntor e desligamento (não aberto: citado por conhecimento consolidado) — embasa: kill switch como disjuntor manual e a necessidade de degradar de modo controlado; a relação entre kill switch e disjuntor foi confirmada por fonte aberta (Unleash e o incidente do artigo de Doug Seven).

**Artigos/papers**

- Pete Hodgson, "Feature Toggles (aka Feature Flags)" — https://martinfowler.com/articles/feature-toggles.html — embasa: taxonomia por longevidade e dinamismo, roteador e configuração, decisão desacoplada, inversão de decisão, estratégia em vez de condicional pontual, teste sem produto cartesiano, coortes consistentes, sobrescritas por requisição, borda × núcleo, dívida de flags, expiração e bomba-relógio.
- Martin Fowler, "FeatureToggle" (bliki) — https://martinfowler.com/bliki/FeatureToggle.html — embasa: flag de liberação como último recurso, pontos de decisão mínimos, remoção da definição e do código, duas configurações de teste.
- Doug Seven, "Knightmare: A DevOps Cautionary Tale" — https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/ — embasa: reutilização de flag antiga que ativou código morto em uma frota parcialmente atualizada, ausência de kill switch, rollback parcial agravando o dano, perda de cerca de 460 milhões de dólares em 45 minutos.

**Blogs**

- Uber Engineering, "Introducing Piranha: An Open Source Tool to Automatically Delete Stale Code" — https://www.uber.com/blog/piranha/ — embasa: flags obsoletas como dívida, limpeza automatizada com dono e lembretes, detecção por inatividade, cuidado ao tratar 100% de liberação como obsoleto.
- Unleash, "Kill switches best practice" — https://www.getunleash.io/blog/kill-switches-best-practice — embasa: kill switch com nome próprio e separado da flag de liberação, padrão desativado, minimizar kill switches de longa vida.

**Sites/guias de referência**

- OpenFeature, especificação — https://openfeature.dev/specification/ (introdução), https://openfeature.dev/specification/sections/flag-evaluation (valor padrão obrigatório, avaliação que nunca lança, razão e código de erro), https://openfeature.dev/specification/sections/providers (razões de resolução, estados do provedor, inicialização, cache) e https://openfeature.dev/specification/sections/evaluation-context (chave de direcionamento e precedência na fusão do contexto) — embasa: regras 16, 25, 26, 30 e o desenho do roteador em processo.
- Spotify Confidence, glossário "Sticky assignments" — https://confidence.spotify.com/glossary/sticky-assignments — embasa: atribuição determinística por dispersão com sal por flag × persistida, ampliação por faixas sem reatribuir, troca de sal reembaralha.
