---
assunto: entrega-continua
topico: pipeline-de-implantacao
resumo: "Projeto do caminho automatizado do controle de versão à produção: estágios ordenados por custo e feedback, portões, artefato construído uma vez e promovido, pipeline como código, etapas idempotentes, paralelismo, cache e construção seletiva."
quando_ler: "ao desenhar ou revisar o pipeline de build, teste e promoção de um serviço, ao ver o pipeline ficar lento ou instável, ou ao estruturar pipelines para muitos serviços ou um repositório único grande"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, testes-e-qualidade, infraestrutura-e-runtime, seguranca-por-design]
---
# Pipeline de implantação

## Conceitos

**Pipeline de implantação** é a implementação automatizada do caminho que uma mudança percorre do controle de versão até os usuários. Cada mudança versionada dispara uma execução. A execução passa por estágios sequenciais; cada estágio aumenta a confiança de que o artefato não contém defeitos, ao custo de mais tempo. Só uma versão que passa em um estágio é elegível para o seguinte. O pipeline é também o registro auditável de por que uma versão chegou à produção.

**Modelo mental.** O pipeline é um funil de custo crescente: filtros baratos e rápidos primeiro, caros e lentos depois. O objetivo duplo é (a) rejeitar o maior número de defeitos o mais cedo possível e (b) manter o tempo da mudança aprovada até a produção curto. A ordenação dos estágios é a otimização central do projeto.

**Termos usados neste tópico**

| Termo | Definição |
|---|---|
| Candidata a release | Versão identificada de forma única, criada pelo primeiro estágio. Cada integração produz uma. A pipeline ou a rejeita ou a promove. |
| Estágio | Conjunto de verificações ou ações com um objetivo e um critério de passagem. |
| Portão (gate) | Condição **bloqueante** de passagem entre estágios. Sinal que não bloqueia é apenas informativo. |
| Artefato | Resultado imutável do build (pacote, imagem, bundle), independente de ambiente, identificado por versão e resumo criptográfico. |
| Promoção | Mover o **mesmo** artefato para o próximo ambiente ou estágio, sem reconstruir. |
| Estágio de commit | Primeiro estágio: compila, roda testes unitários e análise estática, produz o artefato. Deve terminar em minutos. |
| Parar a linha | Quando um estágio automático falha, o time inteiro corrige antes de qualquer outra coisa. |
| Pipeline como código | Definição de estágios, condições e ambientes versionada junto ao sistema, revisada como qualquer código. |
| Construção seletiva | Executar só o que a mudança pode afetar, segundo o grafo de dependências. |

**Escopo.** O pipeline cobre código de aplicação, mas o mesmo desenho vale para infraestrutura, configuração, banco de dados e ferramentas operacionais; cada tipo de fonte tem seu pipeline (ver [13](./13-implantacao-declarativa-e-entrega-de-configuracao.md)). Este tópico não explica o projeto dos testes (ver [testes-e-qualidade](../testes-e-qualidade/)), o provisionamento de ambientes (ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/)), o uso de segredos e a segurança da cadeia de suprimentos (ver [seguranca-por-design](../seguranca-por-design/)) nem as estratégias de implantação em produção (ver [08](./08-estrategias-de-implantacao.md) e [09](./09-entrega-progressiva-e-verificacao-pos-implantacao.md)).

## Regras

### Estrutura e ordenação

1. **DEVE** ordenar os estágios por custo crescente e por poder de detecção por unidade de tempo: o que é barato e pega muito vem primeiro. Porque: feedback rápido encurta o ciclo de correção e poupa recursos caros para versões que já passaram nos filtros baratos.
2. **DEVE** ter um estágio de commit que compile, rode testes unitários e análise estática e produza o artefato, com meta de poucos minutos (ideal abaixo de cinco, teto prático de dez). Porque: se passar disso, desenvolvedores deixam de esperar o resultado e a integração frequente degrada (ver [02](./02-integracao-continua.md)).
3. **DEVE** disparar cada estágio automaticamente quando o anterior passa, exceto onde houver aprovação humana deliberada. Porque: esperas entre estágios dominam o tempo de ciclo; a maior parte de um ciclo longo costuma ser fila, não execução.
4. **DEVE** executar o primeiro estágio a cada mudança integrada; se houver fila, construir a mudança mais recente em vez de cada commit intermediário. Porque: a execução atrasada não agrega informação e consome a capacidade de quem precisa de resposta.
5. **DEVE** tratar a falha de qualquer estágio automático como parada da linha: nenhuma mudança nova é integrada sobre um estágio de commit quebrado e a correção (ou reversão da mudança) tem prioridade. Porque: um pipeline vermelho tolerado perde o poder de sinalizar e acumula mudanças não verificadas.
6. **DEVERIA** paralelizar dentro de um estágio (testes particionados, verificações independentes) e entre estágios independentes, desde que a ordem de custo seja preservada. Porque: reduz o tempo sem remover verificação.
7. **DEVERIA** executar verificações lentas (desempenho, segurança dinâmica, compatibilidade com versões antigas, ponta a ponta) em estágios posteriores ou em paralelo ao caminho crítico, e nunca no estágio de commit. Porque: verificações lentas no estágio rápido destroem o feedback.
8. **EVITAR** estágios cuja única função é esperar uma pessoa sem que haja decisão a tomar. Porque: transformam o pipeline em fila de tickets.

### Artefato e promoção

9. **DEVE** construir o artefato uma única vez, no estágio de commit, e promover **exatamente esse artefato** (mesmo resumo criptográfico) por todos os estágios e ambientes até a produção. Porque: o que foi testado é o que será implantado; recompilar introduz diferenças de ferramenta, dependência e configuração e invalida a evidência dos testes.
10. **DEVE** promover artefatos, nunca código-fonte, e jamais reconstruir "para produção". Porque: um build novo é uma versão nova e não testada.
11. **DEVE** manter o artefato independente de ambiente: toda diferença entre ambientes (endereços, credenciais, capacidades, parâmetros) entra por configuração externa injetada no momento da implantação, não no build. Porque: sem isso é impossível promover o mesmo binário.
12. **DEVE** armazenar o artefato em repositório de artefatos imutável, com versão única, resumo criptográfico registrado e rastreabilidade até o commit de origem (ver [05](./05-versionamento-e-gestao-de-artefatos.md)). Porque: permite verificar identidade em cada estágio e reimplantar uma versão passada.
13. **DEVE** verificar o resumo do artefato antes de cada implantação e recusar divergência. Porque: detecta adulteração e uso acidental de artefato errado.
14. **DEVE** usar o mesmo procedimento de implantação em todos os ambientes, inclusive desenvolvimento e teste; a produção é só mais uma configuração. Porque: a produção é implantada menos vezes e carrega mais risco, então o procedimento precisa ter sido exercitado muitas vezes antes.
15. **DEVERIA** versionar a configuração por ambiente (ver [13](./13-implantacao-declarativa-e-entrega-de-configuracao.md)) e registrar, por implantação, o par (versão do artefato, versão da configuração). Porque: reproduz qualquer estado passado.
16. **DEVERIA** construir de forma hermética: mesmas entradas (revisão, ferramentas e dependências com versão fixada) produzem o mesmo resultado em qualquer máquina, sem depender do que está instalado no agente nem de serviços externos durante o build. Porque: build reproduzível é pré-condição de confiar em "construir uma vez".
17. **EVITAR** ramos ou rótulos mutáveis como identidade de promoção (por exemplo "ultima" ou "producao" apontando para algo que muda sem registro). Porque: perde-se auditoria; use rótulo que se move por promoção registrada, sobre uma versão imutável.

### Portões

18. **DEVE** definir para cada verificação, antes de incluí-la, se é **portão bloqueante** ou **sinal informativo**, e registrar o motivo. Porque: verificação sem decisão explícita vira ruído ou bloqueio arbitrário.
19. **DEVE** tornar bloqueante o que, se falhar, torna a versão inapta para o próximo ambiente com alta probabilidade: compilação, testes unitários, testes de contrato e de integração do estágio correspondente, política de revisão aprovada, verificação de integridade do artefato, verificação pós-implantação (fumaça) e alarmes de saúde da produção quando se avança em produção.
20. **DEVERIA** deixar como sinal informativo o que ainda não tem precisão (nova verificação em calibração, métrica de qualidade em adoção). Promover a bloqueante quando a taxa de falso positivo for baixa e houver dono. Porque: introduzir portão novo já bloqueante paralisa o fluxo; começar como aviso e depois impor reduz resistência e ajuste.
21. **DEVE** exigir revisão e aprovação das mudanças antes de entrarem na linha principal que dispara o pipeline, e o pipeline recusar commit não revisado. Porque: a revisão é o último ponto de aprovação humana antes da produção; o pipeline garante que ninguém a contorna.
22. **DEVE** executar uma verificação automatizada de fumaça após **cada** implantação em **cada** ambiente: aplicação iniciou, dependências acessíveis, endpoints respondem. Porque: falha de implantação é distinta de falha de artefato e deve ser detectada no ponto onde ocorre.
23. **DEVE** permitir bloquear um artefato específico (por conteúdo ou identidade) em todos os pipelines que já o conhecem. Porque: remover o pacote do repositório não impede pipelines que já o referenciam.
24. **DEVERIA** permitir sobrescrita controlada e auditada de portões de tempo ou alarme para implantar uma correção emergencial. Porque: um portão sem válvula de escape bloqueia a própria recuperação.
25. **EVITAR** portões que dependem de decisão subjetiva repetitiva (por exemplo "aprovar o mesmo tipo de mudança toda vez"). Porque: aprovação rotineira vira carimbo; automatize o critério ou remova o portão.

### Aprovação manual versus automática

26. **DEVE** usar aprovação manual apenas onde a decisão exige julgamento humano que não pode ser expresso como verificação (exploração de usabilidade, decisão de negócio de momento de lançamento) e **não** como substituto de teste. Porque: aprovação manual por padrão é a principal fonte de espera e de lotes grandes.
27. **DEVERIA** separar **implantar** de **liberar**: o artefato pode estar em produção, desligado para usuários, com a liberação decidida por outro mecanismo (ver [07](./07-feature-flags.md)). Porque: remove a decisão de negócio do caminho técnico do pipeline.
28. **DEVERIA** preferir janelas e condições automáticas (horário permitido, ausência de alarme, mínimo de amostras observadas) a aprovadores. Porque: janelas de implantação em horário de operação com pessoas disponíveis reduzem risco sem criar fila.
29. **DEVE** registrar quem aprovou, o quê, quando e contra qual versão exata, quando houver aprovação manual. Porque: auditoria e reprodução (ver [14](./14-governanca-de-mudancas.md)).
30. **EVITAR** aprovação manual que revalida o que o pipeline já provou. Porque: duplica custo sem reduzir risco.

### Pipeline como código

31. **DEVE** definir o pipeline como código versionado no repositório do sistema (ou em repositório próprio versionado, para pipelines compartilhados), revisado como qualquer mudança. Porque: o processo de entrega é parte do sistema; mudança manual em ferramenta é invisível, irrepetível e sem histórico.
32. **DEVE** garantir que cada passo do pipeline seja executável fora do servidor de automação por um comando versionado (script ou alvo de build); o servidor apenas orquestra. Porque: permite depurar localmente e trocar de ferramenta sem reescrever a lógica.
33. **DEVERIA** definir o desenho comum (estágios, ondas, tempos de espera) em um modelo reutilizável herdado por cada serviço, com lista central de ambientes e regiões. Porque: novos ambientes se propagam a todos os pipelines e há consistência sem cópia.
34. **DEVERIA** aplicar mudanças no próprio pipeline com o mesmo rigor do código: revisão, teste em pipeline de homologação do pipeline quando o modelo é compartilhado. Porque: um defeito no modelo compartilhado afeta todos os serviços.
35. **EVITAR** lógica de negócio de entrega embutida em campos de interface da ferramenta. Porque: não é versionada nem testável.

### Idempotência, reentrância e concorrência

36. **DEVE** projetar cada etapa para ser **idempotente**: executar duas vezes com as mesmas entradas deixa o sistema no mesmo estado que executar uma vez. Porque: falhas intermitentes e reexecuções são normais; sem idempotência cada nova tentativa é um risco.
37. **DEVE** projetar etapas para serem **reentrantes** após falha parcial: ao reiniciar, a etapa descobre o estado atual (o que já foi feito) e continua ou refaz com segurança, em vez de assumir ponto de partida limpo. Porque: queda do agente no meio de uma implantação deixa estado parcial.
38. **DEVE** expressar etapas de implantação como "levar o alvo ao estado desejado X" (declarativo) e não "executar a sequência A, B, C" (imperativo cumulativo). Porque: o estado desejado é naturalmente idempotente; sequências cumulativas duplicam efeitos.
39. **DEVE** impedir que duas execuções alterem **o mesmo alvo** simultaneamente: fila serial por alvo (ambiente, serviço) ou exclusão mútua com trava que expira, renovada ou mais longa que o pior caso da etapa e liberada só por quem ainda a detém. Como o dono pode pausar além da validade, toda escrita no alvo leva o token crescente da trava e o alvo recusa token menor (ver [travas distribuídas e tokens](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md)). Porque: duas implantações concorrentes no mesmo alvo produzem estado indefinido, e o prazo sozinho não impede que o dono antigo escreva depois do novo.
40. **DEVE** tornar a ordem de execuções previsível por alvo: uma execução mais antiga nunca sobrescreve uma mais nova. Compare o número de sequência da **intenção de implantar** (crescente por serviço e ambiente, emitido uma vez por execução), nunca a versão do artefato: a reversão é uma intenção nova, com sequência maior e artefato mais antigo. Execução superada **encerra por inteiro**, sem avançar para as ondas seguintes. Porque: execuções atrasadas podem implantar versão velha sobre a nova; comparar a versão do artefato recusaria a própria reversão; e seguir adiante levaria à onda seguinte um artefato que a onda anterior não provou.
41. **DEVERIA** registrar o estado de cada etapa de forma durável (iniciada, concluída com fumaça aprovada, falhou, artefato e configuração aplicados) fora do agente de execução. O atalho "já aplicado" só vale contra um registro de conclusão, nunca contra a versão lida no alvo. Porque: o agente é descartável; e uma queda entre aplicar e verificar deixa a versão nova no alvo sem verificação.
42. **DEVERIA** usar chaves de idempotência para ações com efeito externo não repetível (criação de recurso, notificação), derivadas de (execução, etapa, alvo). Porque: a segunda tentativa reconhece a primeira.
43. **DEVE** limpar ou reinicializar o ambiente de execução a cada execução (agentes efêmeros, diretório de trabalho limpo) ou provar que o estado residual não influencia o resultado. Porque: resíduo entre execuções causa resultados que dependem de histórico.
44. **EVITAR** etapas que apagam e recriam recurso compartilhado como forma de "reiniciar". Porque: abrem janela de indisponibilidade e não são seguras sob concorrência.

### Falhas intermitentes do próprio pipeline

45. **DEVE** distinguir três classes de falha e tratar cada uma de forma diferente: (a) falha da **mudança** (teste real quebrou; para a linha), (b) falha de **infraestrutura do pipeline** (agente caiu, rede, repositório de artefatos indisponível; reexecutar), (c) **teste instável** (resultado não determinístico; tratar como defeito do teste). Porque: confundir as classes ou esconde defeitos reais ou cria reexecução cega.
46. **DEVERIA** repetir automaticamente apenas etapas idempotentes e apenas por causa de falha de infraestrutura reconhecível (tempo esgotado de rede, agente perdido), com número limitado de tentativas, espera crescente com variação aleatória e registro de cada tentativa. Porque: repetição ilimitada ou sem classificação mascara problemas e pode amplificar carga.
47. **DEVE** tratar teste instável como defeito: isolar (quarentena que **não** conta como passou silenciosamente), abrir item de correção com dono e prazo, e medir a taxa. Porque: reexecutar até ficar verde destrói a confiança no portão.
48. **EVITAR** reexecutar o pipeline inteiro "até passar" como resposta padrão. Porque: ensina o time a ignorar sinal e esconde condições de corrida reais.
49. **DEVE** definir tempo máximo (timeout) por etapa e por execução e falhar de forma explícita ao estourar. Porque: execução pendurada ocupa o alvo e bloqueia a fila.
50. **DEVERIA** medir e publicar disponibilidade e taxa de falha **do pipeline** (separada da taxa de falha das mudanças). Porque: pipeline instável é gargalo de entrega e precisa de dono (ver [15](./15-metricas-e-melhoria-do-fluxo-de-entrega.md)).
51. **DEVE** fazer a etapa de promoção falhar de forma segura: se não dá para confirmar o resultado de uma implantação (resposta perdida), consultar o estado real do alvo antes de repetir. Porque: "timeout" não significa "não aplicou".

### Velocidade, paralelismo e cache

52. **DEVE** medir o tempo de cada estágio e o tempo de espera em fila separadamente, e orçar o tempo total do caminho crítico (por exemplo, alvo de feedback do estágio de commit em minutos, do caminho até a produção em horas). Porque: sem medida, otimiza-se o estágio errado.
53. **DEVE** usar cache de build **endereçado por conteúdo**: a chave é o resumo de todas as entradas relevantes (fontes, dependências, versão de ferramenta, parâmetros). Porque: cache com chave por nome ou data serve resultado errado.
54. **DEVERIA** construir de forma incremental e reutilizar resultados de etapas cujas entradas não mudaram, inclusive entre execuções e agentes (cache compartilhado remoto). Porque: o custo passa a ser proporcional à mudança, não ao tamanho do código.
55. **DEVERIA** particionar testes lentos em fatias balanceadas por duração histórica e executar em paralelo. Porque: reduz o tempo de parede sem remover cobertura.
56. **DEVERIA** executar primeiro as verificações que mais falham e mais rápido (ordem por probabilidade de falha dividida por custo) dentro do estágio. Porque: falha mais cedo quando há defeito.
57. **DEVERIA** cancelar execuções obsoletas (mudança mais nova na mesma linha) nos estágios não promocionais. Porque: libera capacidade; não cancele execuções que já estão alterando um ambiente.
58. **EVITAR** download de dependências sem fixação de versão e sem espelho interno no meio do build. Porque: é fonte de lentidão, de falha intermitente e de irreprodutibilidade.
59. **DEVE** garantir que invalidar o cache seja fácil e que o pipeline funcione (mais lento) sem ele. Porque: cache corrompido não pode travar a entrega.

### Repositório único e múltiplos repositórios

60. **DEVE**, em repositório único com muitos componentes, construir e testar apenas o que a mudança afeta **e seus dependentes**, derivado do grafo de dependências declarado e não de heurística de pastas. Porque: o tempo de pipeline não pode crescer com o tamanho do repositório.
61. **DEVE** tratar mudança em código compartilhado, em ferramenta de build, em configuração do pipeline ou em arquivo que a detecção não consegue mapear como "afeta todos" (execução completa). Porque: o erro caro da construção seletiva é omitir um dependente.
62. **DEVE** comparar a mudança contra a base correta (último estado verde da linha principal, não apenas o commit anterior) e garantir histórico suficiente no ambiente de execução. Porque: clone raso ou base errada produzem detecção incompleta.
63. **DEVERIA** gerar o pipeline dinamicamente a partir do conjunto afetado (só os estágios relevantes). Porque: evita estágios vazios e mantém a definição coesa.
64. **DEVERIA** rodar periodicamente (por exemplo noturnamente) uma execução completa independente da seletiva e alertar sobre divergência. Porque: detecta erros no grafo de dependências e na detecção.
65. **DEVERIA** usar fila de integração serializada (cada mudança é testada contra o estado futuro esperado da linha principal, incluindo as enfileiradas à frente) quando a frequência de integração torna os conflitos semânticos comuns. Porque: mantém a linha principal verde sem reexecuções inúteis.
66. **DEVE**, em múltiplos repositórios (um por serviço), dar a cada serviço um pipeline independente que produz um artefato versionado, e tratar a compatibilidade entre serviços por **contratos testados**, não por implantação conjunta. Porque: acoplamento de implantação anula a vantagem da independência (ver [10](./10-compatibilidade-entre-versoes-durante-a-implantacao.md)).
67. **DEVERIA** oferecer um modelo de pipeline compartilhado entre repositórios (estágios, portões e política mínimos), com extensão local controlada. Porque: reduz divergência e esforço por serviço.
68. **DEVERIA**, quando uma mudança exige alteração coordenada em vários repositórios, expressá-la como sequência de mudanças compatíveis (cada uma implantável sozinha) e não como "grande lançamento conjunto". Porque: o pipeline de cada serviço permanece independente.
69. **EVITAR** pipeline único e monolítico que implanta tudo a cada mudança em um repositório com muitos componentes independentes. Porque: acopla ritmo e risco de todos.

### Ambientes e ondas de promoção

70. **DEVE** definir a sequência de ambientes por função (verificação funcional, ambiente semelhante à produção, compatibilidade com versões anteriores, produção em ondas) e não por tradição. Porque: cada ambiente existe para provar algo específico, e um ambiente sem função é custo.
71. **DEVERIA** ter ambiente de pré-produção com configuração de produção, sem tráfego de clientes, de uso exclusivo do time dono do serviço. Porque: prova que código e configuração se comportam igual em produção sem risco para clientes e sem interferência de terceiros (ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/)).
72. **DEVERIA** entrar na produção a qualquer momento: novas mudanças podem iniciar a fase de produção sem esperar lote. Porque: lotes pequenos reduzem risco e facilitam diagnóstico.
73. **DEVERIA** promover em ondas de exposição crescente, com tempo de observação e critérios automáticos entre elas (ver [08](./08-estrategias-de-implantacao.md) e [09](./09-entrega-progressiva-e-verificacao-pos-implantacao.md)), e exigir antes de cada onda que os alarmes de saúde estejam limpos. Porque: limita o raio de impacto e usa a produção como estágio final de verificação.
74. **DEVE** ter caminho de reversão automatizado para o artefato anterior, exercitado pelo próprio pipeline (ver [12](./12-rollback-e-roll-forward.md)). A reversão abre uma intenção nova (regra 40) e percorre todas as ondas do ambiente, inclusive as que a versão ruim ainda não alcançou. Porque: a promoção só é segura se a retirada também for, e uma execução antiga retomada depois da reversão precisa ser recusada em qualquer onda.

### Visibilidade e propriedade

75. **DEVE** expor para todos o estado de cada versão (em qual estágio está, o que a bloqueou, quem a aprovou) e manter trilha de auditoria. Porque: visibilidade permite colaboração e acelera diagnóstico.
76. **DEVE** ter dono nomeado para cada pipeline e para o modelo compartilhado. Porque: pipeline sem dono degrada (testes instáveis, esperas, portões obsoletos).
77. **DEVERIA** modelar primeiro o processo real de entrega como pipeline (mesmo sem promoção automática), medir gargalos e então automatizar estágio a estágio. Porque: adoção incremental evidencia onde está a espera e evita automatizar o que não faz sentido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma verificação, ao falhar, invalida a versão para o próximo ambiente com alta confiança | Portão bloqueante naquele estágio | Sinal informativo com dono e prazo para decidir se vira portão |
| A verificação é nova ou ainda tem muitos falsos positivos | Começar informativa e promover a bloqueante após calibrar | Bloquear desde o início apenas se o risco justificar e houver dono para ajustar |
| A verificação leva mais que alguns minutos | Estágio posterior ou paralelo ao caminho crítico | Manter no estágio de commit |
| Uma verificação é rápida e tem alta chance de falhar | Colocá-la primeiro no estágio | Ordenar por custo crescente |
| Duas verificações são independentes | Executar em paralelo | Manter em sequência apenas se a segunda depende da primeira |
| Ambiente precisa de comportamento diferente | Injetar configuração externa por ambiente | Nunca gerar artefato por ambiente |
| Alguém propõe reconstruir "para produção" | Recusar; promover o artefato testado | Se o artefato é inadequado, corrigir a causa e passar por todo o pipeline de novo |
| Decisão exige julgamento humano não expressável como verificação | Aprovação manual registrada, vinculada à versão | Substituir por portão automático |
| Decisão é de momento de lançamento ao usuário | Separar liberação da implantação (chave de funcionalidade) | Manter portão automático de implantação |
| Aprovação manual é sempre "sim" | Remover e automatizar o critério | Manter apenas se houver rejeições reais e relevantes |
| Falha parece de infraestrutura do pipeline | Reexecutar a etapa (se idempotente) com limite e registro | Tratar como falha da mudança |
| Teste falha de forma intermitente | Quarentena com item de correção, dono e prazo | Nunca reexecutar até passar sem registrar |
| Duas execuções podem atingir o mesmo alvo | Fila serial ou exclusão mútua com token por alvo, e checagem da sequência da intenção | Aceitar concorrência só se o alvo for particionado sem sobreposição |
| Repositório único com muitos componentes e grafo de dependências declarado | Construção seletiva por impacto + execução completa periódica | Pipeline completo, se o repositório for pequeno e o tempo for aceitável |
| Mudança em código compartilhado, ferramenta de build ou pipeline | Construção completa | Seletiva para o restante |
| Muitos repositórios, um por serviço | Pipeline por serviço, contratos testados entre serviços | Pipeline integrado só para componentes que realmente se implantam juntos |
| Muitas mudanças conflitam semanticamente na linha principal | Fila de integração serializada | Integração direta com verificação posterior |
| Pipeline passa do orçamento de tempo | Medir por estágio; atacar o maior; cache, particionamento, seleção | Não adicionar hardware antes de medir |
| Defeito exige correção emergencial | Passar pelo mesmo pipeline com sobrescrita auditada de janelas/alarmes | Não existe atalho que pule o pipeline |

> Nota (posição minoritária): parte das práticas defende que o pipeline **modele** o processo existente, incluindo estágios manuais, e só depois automatize (adoção incremental). Outra posição, dominante nas equipes de alto desempenho, defende que **toda** passagem até a produção seja automática e que a aprovação humana ocorra uma única vez, na revisão de código antes da integração. Adote a segunda como destino e a primeira como caminho de migração.

> Nota (posição minoritária): alguns times constroem uma vez **por ambiente alvo** (por exemplo por arquitetura de processador ou por região regulatória). Isso é aceitável se cada variante for construída uma vez, promovida entre ambientes **da mesma variante** e produzida por entradas idênticas; o que continua proibido é reconstruir para o mesmo alvo.

> Nota (posição minoritária): em ambientes com requisitos regulatórios rígidos, aprovação manual antes da produção pode ser obrigatória. Mantenha-a como portão de política registrado, vinculado ao resumo do artefato, e automatize todo o resto (ver [14](./14-governanca-de-mudancas.md)).

## Checklist

**Ao planejar**

- [ ] A lista de estágios tem objetivo e critério de passagem explícitos para cada um.
- [ ] Estágios ordenados por custo crescente; o estágio de commit tem orçamento de minutos.
- [ ] Cada verificação classificada como portão bloqueante ou sinal informativo, com motivo registrado.
- [ ] O artefato é construído uma vez, é independente de ambiente e tem identidade (versão + resumo).
- [ ] Configuração por ambiente é externa, versionada e injetada na implantação.
- [ ] O repositório de artefatos é imutável e rastreável até o commit.
- [ ] O procedimento de implantação é o mesmo em todos os ambientes.
- [ ] Verificação de fumaça após cada implantação em cada ambiente.
- [ ] Cada etapa é idempotente e reentrante; estado persistido fora do agente.
- [ ] Fila serial ou exclusão mútua com token por alvo; checagem da sequência da intenção, que recusa execução atrasada e aceita reversão.
- [ ] Política de falhas: classes (mudança, infraestrutura, teste instável), repetições limitadas e timeouts.
- [ ] Pipeline definido como código versionado, com passos executáveis fora do servidor de automação.
- [ ] Plano de caminho crítico: orçamento de tempo, paralelização e cache endereçado por conteúdo.
- [ ] Repositório único: grafo de dependências declarado, regra de "afeta todos", execução completa periódica.
- [ ] Múltiplos repositórios: pipeline por serviço, modelo compartilhado e contratos testados.
- [ ] Aprovações manuais justificadas, registradas e vinculadas à versão.
- [ ] Dono nomeado para cada pipeline.
- [ ] Caminho de reversão automatizado para a versão anterior.

**Ao revisar**

- [ ] O artefato em produção tem o mesmo resumo que o artefato aprovado no estágio de commit.
- [ ] Nenhum estágio recompila fontes.
- [ ] Nenhum passo existe só na interface da ferramenta de automação.
- [ ] Reexecutar qualquer etapa, duas vezes seguidas, deixa o alvo no mesmo estado.
- [ ] Duas execuções simultâneas no mesmo alvo não são possíveis.
- [ ] Nenhuma reexecução automática cobre etapa não idempotente.
- [ ] Testes em quarentena têm dono, prazo e contagem visível.
- [ ] Tempo de estágio de commit, fila e caminho total estão medidos e dentro do orçamento.
- [ ] Cache tem chave por conteúdo e o pipeline funciona sem ele.
- [ ] A construção seletiva foi comparada com execução completa recentemente.
- [ ] Portões informativos não estão sendo tratados como bloqueantes (nem o inverso).
- [ ] Aprovações manuais ainda têm rejeições reais; as que sempre aprovam foram automatizadas.
- [ ] A correção emergencial passa pelo mesmo pipeline.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Artefato diferente por ambiente (um build para homologação, outro para produção) | Construir uma vez; mover as diferenças para configuração externa |
| "Recompilar a partir da tag" na implantação de produção | Promover o artefato armazenado e verificar seu resumo |
| Estágio de commit com testes lentos (dezenas de minutos) | Mover verificações lentas para estágios posteriores; paralelizar; cache |
| Pipeline vermelho por dias, time continua integrando | Parar a linha; reverter a mudança ou corrigir imediatamente |
| Reexecutar até ficar verde | Classificar a falha; quarentena e correção do teste instável |
| Etapas que só funcionam do estado "limpo" e quebram na segunda execução | Reescrever como "levar ao estado desejado"; tornar idempotente e reentrante |
| Duas implantações simultâneas no mesmo ambiente produzem estado misto | Exclusão mútua ou fila serial por alvo |
| Execução antiga reaplicada e sobrescreve versão mais nova | Checar a sequência da intenção antes de aplicar; encerrar a execução superada. A reversão entra como intenção nova |
| Lógica de entrega só em formulários da ferramenta de automação | Pipeline como código versionado; passos como scripts versionados |
| Procedimento de implantação diferente na produção | Mesmo procedimento em todos os ambientes; só a configuração muda |
| Aprovações manuais em fila antes de cada ambiente | Automatizar critérios; aprovação humana apenas onde há julgamento |
| Aprovador sempre aprova | Remover o portão manual e automatizar a regra |
| Pipeline único que constrói e testa tudo em repositório único grande | Construção seletiva por impacto + execução completa periódica |
| Construção seletiva que deixa passar dependentes de código compartilhado | Usar grafo declarado; mudança compartilhada aciona dependentes ou execução completa |
| Clone raso ou base de comparação errada em repositório único | Histórico suficiente e comparação contra o último verde da linha principal |
| Muitos serviços implantados em conjunto "porque dependem uns dos outros" | Contratos testados e mudanças compatíveis por etapas |
| Cache com chave por data ou nome serve resultado velho | Chave por resumo das entradas; invalidação simples |
| Dependências baixadas sem versão fixada durante o build | Fixar versões; espelho interno; build hermético |
| Portão novo nasce bloqueante e paralisa o fluxo | Começar informativo; promover após calibração |
| Portão sem sobrescrita auditada impede correção emergencial | Sobrescrita controlada de janelas e alarmes, com registro |
| Falha de infraestrutura do pipeline tratada como falha da mudança (ou o inverso) | Classes de falha com tratamentos distintos e métricas separadas |
| Nenhum dono; pipeline degrada (esperas, instabilidade) | Dono nomeado e métricas de saúde do pipeline |
| Tentativa automática infinita de etapa não idempotente | Repetição limitada só para idempotentes e falhas reconhecidas |
| Etapa após timeout é repetida sem consultar o estado do alvo | Verificar o estado real antes de repetir |

## Exemplo agnóstico

Pseudocódigo de um pipeline com construção única, promoção do mesmo artefato, portões, etapas idempotentes e exclusão mútua por alvo.

```text
# Definição versionada junto ao sistema (pipeline como código)

pipeline "servico-pedidos":
  gatilho: mudança integrada na linha principal (após revisão aprovada)
  cancelar_obsoletas: true          # só nos estágios sem alteração de ambiente
  timeout_execucao: 90min

  estagio "commit":                  # orçamento: <= 5 min; só aqui há compilação
    em_paralelo:
      - compilar_e_empacotar          -> artefato   # imutável, com resumo
      - testes_unitarios
      - analise_estatica
    portao: todos_passam              # bloqueante
    publicar(artefato) -> repositorio_de_artefatos
    # a partir daqui, só se referencia artefato.id e artefato.resumo

  estagio "aceitacao":
    para_cada_particao em particionar(testes_aceitacao, por: duracao_historica):
      em_paralelo: executar(particao, contra: ambiente_de_aceitacao)
    portao: todos_passam              # bloqueante
    informativo: relatorio_de_cobertura, tendencia_de_tempo   # nao bloqueia

  estagio "pre-producao":
    implantar(artefato.id, config: config_do("pre-producao"))
    portao: fumaca_ok                 # bloqueante
    em_paralelo: [testes_de_compatibilidade, teste_de_carga_curto]
    portao: ambos_passam

  estagio "producao-onda-1":
    antes: exigir(alarme_agregado == "ok") e dentro_da_janela_permitida()
    intencao = abrir_intencao("servico-pedidos", "producao", artefato, config_do("producao"))
                                      # emitida uma vez; a reexecução reusa a mesma
    r = implantar(intencao, alvo: onda_1)
    se r == superada: encerrar_execucao("superada")        # não segue para a onda 2
    se r == falhou:   reverter("servico-pedidos", "producao"); encerrar_execucao("falhou")
    observar(minimo_de_amostras: N, tempo_minimo: T)       # só vale enquanto a onda segue nesta intenção
    portao: observacao_limpa          # superada no meio: encerrar; alarme, ou sem dados até o prazo: reverter

  estagio "producao-onda-2": ...      # mesmo esqueleto e mesma intenção, alvo maior

# Etapa de implantação: idempotente, reentrante, exclusiva por alvo

# intencao = { sequencia, artefato, config }
# sequencia: ordem das intenções. token: posse da trava. Uma reexecução mantém a sequência e recebe token novo.

funcao implantar(intencao, alvo):
  token = adquirir_trava(alvo, dono: id_da_execucao, validade: V)   # V > LIMITE_APLICAR + LIMITE_FUMACA
  tente:
    # atômico e durável no alvo: recusa token menor; recusa sequência menor que a maior já vista;
    # aceita sequência igual (reexecução) e guarda as duas
    se alvo.assumir(token, intencao.sequencia) == recusada:
       registrar("superada"); retornar superada
    ultimo = ultimo_registro(alvo)                               # durável, fora do agente
    se ultimo.situacao == "concluida" e ultimo.artefato == intencao.artefato.id
       e ultimo.config == hash(intencao.config):
       retornar ok                                               # aplicado E verificado
    exigir(resumo_calculado(intencao.artefato.id) == intencao.artefato.resumo)   # integridade
    registrar_estado(alvo, intencao, "iniciada", token)          # queda daqui em diante: reaplica e verifica
    levar_ao_estado_desejado(alvo, intencao, token, limite: LIMITE_APLICAR)      # declarativo
    se executar_fumaca(alvo, limite: LIMITE_FUMACA) != ok:       # sem resposta também não é ok
       registrar_estado(alvo, intencao, "falhou", token); retornar falhou
    registrar_estado(alvo, intencao, "concluida", token)
    retornar ok
  finalmente:
    liberar_trava(alvo, token)                                   # sem efeito se a trava já é de outro

funcao reverter(servico, ambiente):
  bom  = ultima_liberacao_observada_limpa(servico, ambiente)     # artefato e configuração anteriores
  nova = abrir_intencao(servico, ambiente, bom.artefato, bom.config)   # sequência maior, artefato antigo
  para cada onda em todas_as_ondas(ambiente):                    # também as ainda não alcançadas
     se implantar(nova, onda) != ok: acionar_plantao(onda)

# Política de falhas do próprio pipeline

classificar(falha):
  se falha_de_infraestrutura(reconhecivel) e etapa.idempotente:
     repetir(max: 3, espera: crescente_com_variacao); registrar_cada_tentativa
  senao se teste_instavel_detectado:
     colocar_em_quarentena(teste); abrir_item(dono, prazo); contar_na_metrica
  senao:
     parar_a_linha()                  # falha da mudança

# Construção seletiva em repositório único

funcao pipeline_dinamico(mudanca):
  base = ultimo_estado_verde(linha_principal)
  alterados = arquivos_alterados(base, mudanca)
  se algum alterado em [codigo_compartilhado, ferramentas_de_build, definicao_do_pipeline]
     ou algum alterado nao mapeado a um componente:
        afetados = todos_os_componentes
  senao:
        afetados = fecho_de_dependentes(componentes_de_origem(alterados), grafo_declarado)
  gerar_estagios_para(afetados)
  # agendado: execução completa noturna; alerta se resultado divergir da seletiva
```

## Referências

**Livros**

- Jez Humble e David Farley, *Continuous Delivery*, cap. 5 "Anatomy of the Deployment Pipeline" (trecho publicado pela editora) — https://www.informit.com/articles/article.aspx?p=1621865&seqNum=3 — embasa: construir binários uma vez, promover binários e não fonte, mesmo procedimento de implantação em todos os ambientes, teste de fumaça, propagar mudanças imediatamente, parar a linha, fila que constrói a mudança mais recente.
- Betsy Beyer, Chris Jones, Jennifer Petoff e Niall Murphy (orgs.), *Site Reliability Engineering*, cap. 8 "Release Engineering" (publicado abertamente pelo Google) — https://sre.google/sre-book/release-engineering/ — embasa: builds herméticos, autoatendimento, imposição de política, pacotes versionados e assinados com rótulos de promoção, execução de fluxos em paralelo, retestes na candidata, configuração entregue como pacote, estratégias de implantação proporcionais ao risco.
- Humble e Farley, *Continuous Delivery*, cap. 5 e 7 (meta de cinco a dez minutos para o estágio de commit) — citado como confirmado em resumo de busca (não aberto na íntegra: citado por conhecimento consolidado, caps. 5 e 7); a regra 2 também se apoia em https://continuousdelivery.com/implementing/patterns/ , que descreve o estágio de commit como etapa de poucos minutos.
- David Farley, *Continuous Delivery Pipelines*; Christie Wilson, *Grokking Continuous Delivery* (cap. 5 sobre testes instáveis) — (não aberto: citado por conhecimento consolidado; as regras 45 a 48 sobre classificação de falhas e tratamento de testes instáveis, apoiadas também pelas fontes abertas acima e por prática consolidada) — embasa: tratar teste instável como defeito.

**Artigos/papers**

- Martin Fowler, "DeploymentPipeline" — https://martinfowler.com/bliki/DeploymentPipeline.html — embasa: estágios com confiança crescente a custo de tempo, estágios paralelos, estágios manuais ou automáticos, visibilidade e trilha de auditoria.
- Clare Liguori, "Automating safe, hands-off deployments", Amazon Builders' Library — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: fases do pipeline por tipo de fonte, ambientes por função, revisão como última aprovação, bloqueio de commit não revisado, promoção contínua sem lote, janelas de implantação, bloqueio por alarme com sobrescrita, pipelines como código com herança e lista central de regiões, pacotes imutáveis verificados por resumo.
- Amazon Builders' Library, "Going faster with continuous delivery" — https://builder.aws.com/content/3F08Mhh186qOa4VhG19egs06NJa/going-faster-with-continuous-delivery — embasa: construir uma vez e promover, pré-produção com configuração de produção e uso exclusivo do time, bloqueio de artefato específico em todos os pipelines, verificações que começam como aviso e depois são impostas, adoção estágio a estágio a partir do modelo do processo manual, maior parte do ciclo antigo era espera.

**Blogs**

- Buildkite, "Monorepo CI best practices" — https://buildkite.com/blog/monorepo-ci-best-practices — embasa: construção seletiva por caminhos e grafo de dependências, pipelines dinâmicos, armadilhas (dependentes omitidos, clone raso, checkout esparso, linha principal quebrada), fila de integração.

**Sites/guias de referência**

- continuousdelivery.com, "Deployment Pipeline" e padrões — https://continuousdelivery.com/implementing/patterns/ — embasa: construir pacotes uma vez, estágio de commit como falha rápida, ambientes configurados por arquivos versionados, mesmo processo de implantação em todos os ambientes, teste de fumaça de implantação.
