---
assunto: entrega-continua
topico: compatibilidade-entre-versoes-durante-a-implantacao
resumo: "Como projetar mudanças para que versão antiga e nova do sistema coexistam sem erro durante a troca: compatibilidade bidirecional de estado compartilhado, mudanças em duas fases (preparar, ativar), ordem produtor/consumidor e implantação independente."
quando_ler: "ao mudar formato de dado persistido, mensagem, sessão, cache ou protocolo entre componentes; ao planejar a ordem de implantação entre serviços; ao suspeitar que um serviço só pode ser implantado junto com outro"
relacionados: [entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/07-feature-flags, entrega-continua/05-versionamento-e-gestao-de-artefatos, apis-e-contratos, mensageria-e-processamento-assincrono]
---
# Compatibilidade entre versões durante a implantação

## Conceitos

**Descompasso de versão (version skew).** Durante qualquer implantação que não seja instantânea e atômica, duas ou mais versões do sistema executam ao mesmo tempo. Isso vale para: instâncias do mesmo serviço (atualização gradual, canário, azul/verde com tráfego dividido), serviços diferentes que se chamam (um já atualizado, outro não), e clientes em campo que nunca atualizam no mesmo instante que o servidor. Mesmo uma troca "instantânea" tem janela de coexistência, porque requisições, mensagens e trabalhos já em andamento foram iniciados pela versão anterior. Só um sistema de processo único, sem estado persistente e sem clientes externos, escapa disso.

**Compatibilidade para trás (backward).** Código novo lê e processa corretamente dados, mensagens e requisições produzidos por código antigo. Em geral é fácil: o autor da versão nova conhece o formato antigo e pode tratá-lo explicitamente.

**Compatibilidade para frente (forward).** Código antigo lê e processa sem falhar dados produzidos por código novo. É a direção difícil: o código antigo precisa tolerar o que nunca viu (campos extras, valores novos de enumeração, tipos de mensagem novos) e, se regravar o dado, não pode destruir o que não entende.

**Por que as duas direções são necessárias.** Em uma troca gradual, a versão nova grava e a antiga lê (exige forward). A antiga grava e a nova lê (exige backward). E, se houver reversão, a antiga volta a ler o que a nova gravou, mesmo depois de a implantação "terminar". Compatibilidade só para trás basta apenas quando nunca há instância antiga lendo dado novo, o que é falso em implantação gradual e em reversão.

**Estado compartilhado: o que precisa ser legível pelas duas versões.** Tudo que cruza a fronteira entre instâncias ou no tempo:

| Estado | Quem escreve → quem lê | Persistência típica |
|---|---|---|
| Linhas, documentos, arquivos em armazenamento durável | versão X grava, qualquer versão lê, possivelmente anos depois | muito longa |
| Mensagens em fila, tópico ou log de eventos | produtor de uma versão, consumidor de outra | de horas a retenção do log |
| Chamadas síncronas entre serviços (requisição e resposta) | cliente de uma versão, servidor de outra | só a chamada |
| Sessões, tokens e cookies | versão X emite, versão Y valida/lê | minutos a dias |
| Entradas de cache compartilhado | versão X preenche, versão Y lê | segundos a dias |
| Trabalhos agendados ou em andamento (cargas de tarefas, estado de fluxos longos) | versão X enfileira ou inicia, versão Y executa ou retoma | minutos a meses |
| Artefatos gerados (relatórios, exportações, arquivos de configuração entregues) | gerado por X, consumido por Y | variável |
| Protocolos entre pares do mesmo serviço (batimento, eleição, replicação, coordenação) | instância X fala com instância Y da mesma frota | contínua |
| Clientes instalados e chamadores externos | cliente antigo contra servidor novo | semanas a indefinida |

A regra prática: se um byte escrito por uma versão pode ser lido por outra, esse byte tem um contrato de compatibilidade, mesmo que ninguém o tenha declarado.

**Dado sobrevive ao código.** O formato gravado vive mais que qualquer binário. Por isso a evolução de formato é um problema de longa duração, não de uma implantação.

**Mudança de protocolo.** É a causa mais comum de reversão que falha: qualquer mudança em como componentes codificam, armazenam ou comunicam dados. Inclui mudanças que não parecem formato: compressão de payload, ordem de campos, unidade de medida, intervalo de batimento, tempo limite esperado entre pares, chave de partição, algoritmo de assinatura, semântica de um valor existente.

**Mudança em duas fases (preparar, ativar).** Técnica central: dividir uma mudança incompatível em duas implantações, cada uma segura nos dois sentidos.

1. *Preparar*: implanta versão que sabe **ler** o novo formato, mas ainda **grava** o antigo. Nada muda para o mundo externo. Reverter é seguro, pois nenhum dado novo existe.
2. *Ativar*: implanta versão que passa a **gravar** o novo formato. Instâncias ainda não atualizadas conseguem ler, porque já passaram pela fase 1. Reverter é seguro, porque todas as versões em jogo leem os dois formatos.

Regra mnemônica: ao avançar, leitores vão antes dos escritores; ao reverter, escritores voltam antes dos leitores.

**Mudança paralela (expandir, migrar, contrair).** Generalização para interfaces: *expandir* (adicionar o novo ao lado do antigo), *migrar* (mover os consumidores aos poucos) e *contrair* (remover o antigo quando ninguém mais usa). Preparar/ativar é a instância desse padrão para formato de dado: expandir = ler os dois, migrar = gravar o novo e reescrever o legado, contrair = parar de ler o antigo.

**Implantabilidade independente.** Propriedade de um serviço poder ser implantado sozinho, sem que outros precisem ser implantados junto. Ela não é decorrência de ter processos separados: é decorrência de contratos compatíveis nos dois sentidos. Dois serviços em processos distintos que só funcionam se implantados em ordem e juntos formam um monólito distribuído quanto à implantação.

**Implantação coordenada (lock-step).** Várias unidades precisam ser trocadas juntas ou em ordem rígida. É o sinal de acoplamento de implantação. Custa janelas longas, aumenta o raio de dano e torna reversão parcial impossível.

## Regras

1. **DEVE** presumir que, em qualquer implantação, versão antiga e nova coexistem e que a versão antiga pode voltar (reversão). Porque: projetar para troca atômica é projetar para um cenário que não ocorre em sistemas distribuídos.
2. **DEVE** garantir compatibilidade nos dois sentidos para todo estado compartilhado listado em Conceitos antes de iniciar a troca: a versão nova lê o que a antiga gravou e a antiga lê o que a nova grava. Porque: sem isso a janela de coexistência produz erros ou corrupção.
3. **DEVE** quebrar toda mudança incompatível de formato, semântica ou protocolo em duas implantações (preparar, ativar), cada uma reversível. Porque: uma implantação única que muda leitura e escrita ao mesmo tempo não tem ordem segura nem reversão segura.
4. **DEVE** implantar leitores antes de escritores ao avançar e inverter a ordem ao reverter. Porque: o escritor novo só pode gravar o que todos os leitores em operação já entendem.
5. **DEVE** concluir e verificar a fase de preparar em **todas** as instâncias, e em todos os serviços envolvidos, antes de iniciar a fase de ativar. Porque: uma instância esquecida na versão anterior falha ao ler o primeiro dado novo. Não aceitar como concluída uma implantação que apenas atingiu um mínimo de instâncias saudáveis.
6. **DEVE** deixar um período de maturação (bake) entre preparar e ativar, de tamanho proporcional ao tempo de detecção de defeitos, tipicamente dias para estado durável. Porque: sem ele, reverter a preparação após ativar deixaria versões que não leem o novo formato.
7. **DEVE** reescrever (backfill) todo dado existente para o novo formato antes de remover o suporte à leitura do formato antigo. Porque: remover a leitura antes do backfill torna ilegível o dado legado. A reescrita deve poder rodar junto de leituras e escritas ativas: o valor é calculado a partir do dado atual da linha e a condição é repetida no comando que grava. Quando o novo é gravado **ao lado** do antigo, preencher os ausentes não basta: uma etapa de reparo recalcula os que divergem do campo antigo (exemplo da fase 3). Ordem das fases e escrita segura do backfill: [migrations de schema](../banco-de-dados/15-migrations-de-schema.md), regras 22, 26 e 38.
8. **DEVE** separar mudança de compatibilidade de mudança de funcionalidade: a versão que passa a suportar o novo esquema não traz funcionalidade nova que dependa dele; a funcionalidade vem na versão seguinte. Porque: se uma das duas for defeituosa, reverte-se o binário sem reverter o esquema e sem rodar um binário nunca testado contra o esquema.
9. **DEVE** dar a cada formato serializado uma versão explícita, independente da versão do artefato, gravada junto do dado ou nos seus metadados, e emitir métrica de versões lidas e gravadas. Porque: permite saber quem ainda escreve o formato antigo e decidir com dados quando contrair.
10. **DEVE** projetar leitores tolerantes: ignorar campos desconhecidos, não falhar com valor de enumeração desconhecido (cair em tratamento padrão explícito), extrair apenas o que precisa e isolar o ponto de leitura em um só lugar. Porque: é o que habilita compatibilidade para frente e evita muitas implantações em duas fases.
11. **DEVERIA** preservar campos desconhecidos quando uma versão antiga lê e regrava um registro. Porque: caso contrário a versão antiga apaga silenciosamente dados que a nova gravou; nos casos em que o formato não permite preservar, tratar a mudança como exigindo duas fases. Preservar não basta quando o campo desconhecido é **cópia derivada** de um campo que a versão antiga altera: ela muda o original e devolve intacta a cópia vencida. Nesse caso, a leitura continua no campo antigo até não haver escritor antigo, nem possibilidade de ele voltar, e as cópias divergentes terem sido reparadas.
12. **DEVE** usar formatos de serialização com regras de evolução definidas (campos identificados por tag ou nome estável, opcionalidade, valores padrão) em vez de serialização nativa de objetos da linguagem ou de estruturas de bibliotecas que você não controla. Porque: atualizar a linguagem ou biblioteca quebra a desserialização; formatos próprios repetem erros já resolvidos.
13. **DEVE** adicionar campos como opcionais com valor padrão definido, nunca remover nem reaproveitar identificador de campo, nem mudar o significado ou a unidade de campo existente. Porque: mudar significado é incompatível e não é detectável por esquema.
14. **DEVE** tratar remoção como a última etapa de um ciclo: parar de escrever, confirmar por métrica que nenhum produtor ou consumidor usa, aguardar o prazo de retenção de dados e artefatos antigos, só então remover. Porque: remoção prematura é a fonte comum de falha em reversão e em clientes antigos.
15. **DEVE** versionar sessões, tokens, entradas de cache e cargas de trabalho enfileiradas, ou garantir que a nova versão leia as antigas até o fim de sua vida máxima. Porque: esses estados são criados antes da troca e consumidos depois.
16. **DEVERIA** invalidar o cache por mudança de chave (prefixo com a versão do formato) em vez de depender de expirar entradas, quando o formato da entrada muda. Porque: versão antiga e nova não leem a mesma entrada, e a chave versionada isola as duas populações sem purga arriscada.
17. **DEVE** manter tarefas e fluxos de longa duração interpretáveis por todas as versões que possam retomá-los, ou drená-los antes da troca. Porque: um fluxo iniciado pela versão antiga pode ser retomado pela nova semanas depois.
18. **DEVE** tratar mudanças que parecem operacionais (intervalo de batimento, tempo limite, tamanho de lote, compressão, política de repetição) como mudanças de protocolo e aplicar duas fases. Porque: a versão antiga interpreta o comportamento novo com as premissas antigas (por exemplo, considera o par morto).
19. **DEVE** definir a ordem entre produtor e consumidor conforme o tipo de mudança (tabela em Decisões) e registrá-la no plano de implantação. Porque: a ordem é a parte do plano que, se errada, causa a falha.
20. **DEVERIA** presumir que qualquer dependência pode reverter uma versão: um serviço só passa a depender de recurso introduzido na versão r+1 do fornecedor quando o fornecedor já estiver em r+2 ou mais. Porque: reversão do fornecedor de r+1 para r deixaria o consumidor dependendo de algo inexistente.
21. **DEVE** manter cada serviço implantável de forma independente: nenhuma implantação exige que outro serviço seja implantado antes, junto ou depois, além da ordem de duas fases já cumprida e verificável. Porque: cada dependência de ordem rígida transforma uma implantação em evento coordenado.
22. **EVITAR** liberar produtor e consumidor da mesma mudança de formato na mesma implantação ou na mesma janela. Porque: não há ordem atômica entre processos distintos.
23. **EVITAR** depender de "implantar tudo ao mesmo tempo" como estratégia de compatibilidade. Porque: nunca é simultâneo, não é reversível parcialmente e falha pior quanto maior a frota.
24. **EVITAR** esquemas de identificação de versão que exijam que clientes antigos sejam desligados no instante da troca. Porque: clientes que o servidor não controla permanecem em campo por semanas ou indefinidamente (política de versões mínimas em [arquitetura de clientes](../arquitetura-de-clientes/)).
25. **DEVE** validar compatibilidade antes de produção com teste de atualização e de reversão em ambiente de topologia realista, com instâncias múltiplas e implantação gradual igual à de produção (ver Checklist e Exemplo). Porque: ambiente com uma única instância torna toda implantação atômica e esconde o problema.
26. **DEVE** rodar, no ambiente de teste, tráfego contínuo que exercite todas as operações, incluindo criar e ler o mesmo registro em sequência rápida, e os trabalhos periódicos, em cada estágio da validação. Porque: a incompatibilidade só aparece quando a operação que cruza versões é executada.
27. **DEVE** medir erro, latência e versão por versão do artefato em produção. Porque: um defeito que afeta fração pequena do tráfego só aparece depois de a maioria das instâncias atualizar; ver [entrega progressiva](./09-entrega-progressiva-e-verificacao-pos-implantacao.md).

## Decisões

**Que mudança é esta e em que ordem implantar**

| Se a mudança é | Ordem de avançar | Fases | Observação |
|---|---|---|---|
| Adicionar campo opcional a mensagem ou resposta, consumidores tolerantes | produtor pode ir primeiro | 1 | Consumidores antigos ignoram. Verificar que de fato ignoram (teste). |
| Adicionar campo que o consumidor passa a exigir | consumidor lê com padrão se ausente → produtor passa a enviar → consumidor passa a exigir | 3 | Exigir é a fase de contrair; só depois que todo produtor envia. |
| Remover campo | consumidores deixam de ler → produtores deixam de enviar → remover do contrato | 3 | Confirmar por métrica que ninguém lê. |
| Renomear ou mudar tipo ou significado de campo | tratar como adicionar novo + migrar + remover antigo | 3 ou mais | Nunca alterar no lugar. |
| Mudar formato de dado persistido (codificação, estrutura) | preparar (ler os dois) → ativar (gravar novo) → backfill → contrair (parar de ler antigo) | 3 a 4 | Maturação entre preparar e ativar. |
| Mudar formato de mensagem em fila ou log com retenção | consumidores leem os dois → produtores passam a publicar o novo → aguardar drenagem ou retenção → consumidores param de ler o antigo | 3 | Em log retido ou reprocessado, o consumidor precisa ler o formato antigo durante toda a retenção. |
| Mudar chamada síncrona entre serviços | servidor aceita antigo e novo → clientes migram → servidor remove antigo | 3 | Em chamadas internas com um só dono, ainda assim não fazer em uma implantação. |
| Mudar comportamento entre pares da mesma frota (batimento, protocolo de replicação) | relaxar expectativa do receptor → depois mudar o emissor | 2 | Efeito de reversão é pior em frota grande. |
| Mudar formato de sessão, token ou cache | nova versão lê os dois; grava novo em fase posterior; chave de cache versionada | 2 | Sessões têm vida máxima definida: esperar esse tempo antes de contrair. |
| Mudar formato de carga de trabalho enfileirada | executores leem os dois → produtores enfileiram novo → drenar fila antiga | 3 | Trabalhos agendados no futuro contam como fila. |
| Mudança de esquema relacional coordenada com código | ver [migrations sem downtime](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md) | n/a | Este tópico define a ordem do código; aquele, a do esquema. |
| Mudança estritamente interna a uma instância, sem estado compartilhado | uma fase | 1 | Confirmar que nada persiste nem é enviado. |

**Quando aceitar implantação coordenada**

| Se | Faça | Senão |
|---|---|---|
| Produtor e consumidor têm o mesmo dono, mudança é pequena, volume de dado em trânsito é zero e dá para drenar | Ainda preferir duas fases; coordenar só se o custo das duas fases superar o risco e houver janela de manutenção aceita | Duas fases |
| Dois serviços sempre mudam juntos (histórico de implantações) | Tratar como sinal de fronteira errada: fundir ou redesenhar o contrato | Manter separados e remover o acoplamento do contrato |
| Há clientes fora do seu controle | Compatibilidade nos dois sentidos por prazo definido de suporte | n/a |

**Preparar e ativar dentro de uma só implantação**

| Se | Faça | Senão |
|---|---|---|
| Formato permite leitor tolerante e preserva desconhecidos, e a mudança é só adicionar | Uma implantação (campo opcional) | Duas fases |
| Novo dado nunca persistido nem lido por outra instância | Uma implantação | Duas fases |
| Qualquer instância antiga pode ler o dado novo | Duas fases | n/a |

**Como separar o momento de ativar do momento de implantar**

| Se | Faça | Senão |
|---|---|---|
| Existe mecanismo de [feature flag](./07-feature-flags.md) | Implantar a versão que lê os dois com a escrita nova desligada; ligar a flag gradualmente depois de confirmada a preparação em toda a frota | Fazer a ativação como segunda implantação |

> Nota (posição minoritária): parte da literatura defende evitar versionamento explícito de contratos e de interface e depender só de leitores tolerantes e de expansão de payload, tratando versionamento como último recurso. A posição dominante em operação em larga escala é combinar leitor tolerante com duas fases para tudo que muda semântica ou persiste, porque tolerância não cobre mudança de significado, compressão, tempos e ordem. Esta base adota a combinação.

> Nota (posição minoritária): alguns times preferem sempre reverter só o binário e nunca o esquema. É compatível com esta base, que apenas exige que o binário reverso leia o esquema novo (regra 8).

## Checklist

**Ao planejar**

- [ ] Listei todo estado compartilhado tocado pela mudança (tabela de Conceitos) e, para cada um, quem escreve, quem lê e por quanto tempo vive.
- [ ] Classifiquei a mudança como somente-adicionar, remoção, mudança de significado, mudança de protocolo ou mudança de comportamento entre pares.
- [ ] A mudança incompatível foi dividida em fases, cada uma reversível, e cada fase tem um critério de conclusão mensurável por instância.
- [ ] A ordem de implantação (avançar e reverter) entre produtor e consumidor está escrita, inclusive entre serviços de times distintos.
- [ ] Defini o período de maturação entre preparar e ativar e o responsável por autorizar o avanço.
- [ ] Defini como será o backfill, como ele convive com tráfego ativo e como saber que terminou.
- [ ] Defini o fim de vida de mensagens, sessões, entradas de cache e trabalhos criados pela versão anterior, e como serão lidos, convertidos ou drenados.
- [ ] Identifiquei clientes fora do meu controle e o período em que precisam funcionar.
- [ ] Verifiquei se a funcionalidade nova depende do novo formato e, se sim, separei compatibilidade e funcionalidade em versões distintas.
- [ ] Verifiquei dependências: nenhuma exige que o fornecedor esteja numa versão que ele pode reverter.
- [ ] O formato tem versão explícita e há métrica de versões lidas e gravadas.
- [ ] Planejei a validação de atualização e reversão em ambiente com topologia realista (ver Exemplo).

**Ao revisar**

- [ ] Nenhuma mudança altera leitura e escrita do mesmo formato na mesma implantação.
- [ ] Campos adicionados são opcionais com padrão; nenhum identificador de campo foi reaproveitado; nenhum significado ou unidade mudou no lugar.
- [ ] Leitores ignoram campos desconhecidos e tratam valor de enumeração desconhecido com comportamento definido.
- [ ] Código que lê e regrava registro preserva campos desconhecidos, ou há justificativa explícita.
- [ ] Com o campo novo derivado do antigo, os leitores preferem o antigo até o reparo terminar com zero divergências.
- [ ] A remoção do suporte antigo só ocorre depois de backfill, evidência de que ninguém mais escreve o formato e o prazo de retenção.
- [ ] A implantação não é declarada concluída com base em quórum de instâncias, e sim em todas as instâncias.
- [ ] Mudanças de intervalo, tempo limite, compressão e política de repetição foram tratadas como mudança de protocolo.
- [ ] A reversão de cada fase foi pensada e, quando possível, exercitada.
- [ ] Nenhum serviço tem requisito do tipo "implante X antes de mim" fora da ordem de fases documentada.
- [ ] O histórico de implantações não mostra pares de serviços sempre implantados juntos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma única implantação muda o formato gravado e a leitura dele | Dividir em preparar e ativar, com maturação entre as duas |
| Plano diz "implantar A e B ao mesmo tempo" ou "janela de manutenção para trocar os dois" | Tornar o contrato compatível nos dois sentidos e implantar em ordem, de forma independente |
| Erros de leitura em instâncias antigas logo após implantação parcial | Ausência de forward compatibility: tornar leitores tolerantes e acrescentar fase de preparar |
| Reversão de uma versão recém-lançada falha ou corrompe dados | A versão nova gravou formato que a antiga não lê: reintroduzir reversibilidade com duas fases e testar reversão |
| Fila com mensagens que o consumidor novo rejeita (ou o antigo rejeita após reversão) | Consumidor lê os dois formatos até a drenagem; produtor muda só depois |
| Sessões invalidadas em massa ou usuários deslogados a cada implantação | Validar sessão antiga na versão nova; mudar o formato de sessão em duas fases |
| Entradas de cache lidas incorretamente por versão diferente da que as gravou | Chave de cache versionada ou entrada com versão embutida |
| Trabalho agendado na semana passada falha ao executar após implantação | Executor lê todos os formatos de carga ainda possíveis na fila; drenar antes de contrair |
| Versão antiga apaga campo que a nova gravou ao atualizar o registro | Preservar campos desconhecidos na regravação ou impedir escrita de versão antiga naquele registro |
| Versão antiga atualiza o campo antigo, preserva a cópia nova e o leitor devolve o valor vencido | Ler o campo antigo durante a frota mista; reparar divergências; só então trocar a leitura |
| Mudança "só de configuração" (intervalo, tempo limite) derruba pares durante a implantação | Duas fases: primeiro relaxar a expectativa do receptor, depois mudar o emissor |
| Ambiente de teste com uma instância por serviço, tudo implantado de uma vez | Ambiente com várias instâncias e implantação gradual igual à de produção, com teste de reversão |
| Dois serviços sempre implantados juntos, com mensagem "implante o outro antes" em todo pedido de mudança | Redesenhar contrato (expandir e migrar) ou rever a fronteira, tratando-os como uma unidade se o acoplamento for inerente |
| Campo removido do produtor sem confirmação, e um consumidor esquecido quebra | Remover só após métrica de uso zero e prazo de retenção |
| Formato serializado derivado de estruturas internas da linguagem ou da biblioteca | Definir contrato de serialização explícito, desacoplado da representação interna |
| Fase de preparar considerada concluída quando "a maioria" das instâncias reportou saudável | Verificação por instância, bloqueando a fase de ativar até 100% |
| Compatibilidade e funcionalidade nova no mesmo binário, e esquema novo atrelado | Versão intermediária só de compatibilidade, depois a de funcionalidade |
| Dependência em recurso da última versão de outro serviço, sem pensar em reversão dele | Esperar o fornecedor estar uma versão além, ou usar flag com fallback |
| Código antigo mantido por "só mais um pouco" e nunca removido | Registrar a fase de contrair com dono e data, e acompanhar a métrica de uso do caminho legado |

## Exemplo agnóstico

Cenário: o serviço de pedidos grava cada pedido em armazenamento durável com o campo `endereco` como texto livre e publica em uma fila o evento `PedidoCriado` consumido por três outros serviços. O objetivo é trocar `endereco` por um objeto estruturado `endereco_v2` com rua, número e cidade.

Estado compartilhado envolvido: registros em armazenamento, eventos na fila (retenção de 7 dias), chamadas síncronas de consulta, cache de pedidos.

Pseudocódigo da versão de leitura tolerante (usada da fase 0 em diante):

```
funcao lerEndereco(registro):
    preferirNovo = flag("endereco.leitura_nova")    // desligada até a fase 4
    se registro tem "endereco_v2" e (preferirNovo ou registro nao tem "endereco"):
        retorne registro.endereco_v2
    senao se registro tem "endereco":               // durante a frota mista, a fonte da verdade
        retorne interpretar(registro.endereco)      // pode retornar parcial
    senao:
        retorne enderecoVazio()
    // campos desconhecidos permanecem no registro e são regravados intactos:
    // por isso a versão antiga muda "endereco" e devolve um "endereco_v2" vencido
```

Fases (cada uma é uma implantação reversível):

```
Fase 0  Expandir contrato:
        - definir endereco_v2 como campo OPCIONAL com padrão "ausente"
        - cada consumidor passa a usar lerEndereco() e ignora campos desconhecidos
        - gate: teste de atualização/reversão passa; 100% das instâncias de
          todos os consumidores na versão da fase 0 (verificado por instância)

Fase 1  Preparar (consumidores e leitores):
        - o serviço de pedidos ainda grava SÓ "endereco"
        - métrica: versão lida e versão gravada por serviço
        - maturação: aguardar o período definido; sem erros nem reversões

Fase 2  Ativar (produtor):
        - pedidos passa a gravar AMBOS os campos ("endereco" e "endereco_v2")
          (escrita dupla evita quebrar versão antiga que ainda leia só o antigo)
        - eventos novos carregam os dois campos
        - leitores e consumidores continuam preferindo "endereco"
        - gate: 100% das instâncias gravando os dois campos (verificado por instância)
        - chave de cache inclui a versão do formato

Fase 3  Backfill e reparo (só depois do gate da fase 2):
        - em lotes, retomável, convivendo com tráfego ativo
        - backfill: grava endereco_v2 = interpretar(endereco) onde endereco_v2 está ausente
        - reparo: faz o mesmo onde endereco_v2 difere de interpretar(endereco)
          (registros que uma instância antiga alterou durante a fase 2)
        - condição e cálculo no próprio comando que grava, sobre o valor atual do registro
        - concluída quando ausentes e divergentes chegam a zero

Fase 4  Trocar a leitura:
        - ligar "endereco.leitura_nova" aos poucos; leitores passam a preferir endereco_v2
        - pedidos segue gravando os dois campos, então desligar a flag é seguro

Fase 5  Contrair:
        - condições: (a) métrica mostra zero leituras do campo "endereco"
          por consumidores, (b) retenção da fila já expirou desde a fase 2,
          (c) sessões e trabalhos criados antes da fase 2 expiraram
        - consumidores deixam de ler "endereco"; o reparo é desligado
          (daqui em diante ele copiaria um "endereco" vencido sobre o valor novo)
        - depois, pedidos deixa de gravar "endereco"; a leitura não volta mais ao campo antigo
        - por fim, remover "endereco" do contrato e do armazenamento
```

Ordem ao avançar: leitores (consumidores) → escritor (produtor). Ordem ao reverter: primeiro a leitura volta a preferir `endereco` (flag da fase 4); só depois o produtor volta à versão da fase 1. Consumidores permanecem, porque seguem lendo os dois formatos. Se a fase 2 foi revertida e refeita, backfill e reparo recomeçam do início: as escritas feitas no intervalo deixaram cópias vencidas em registros já percorridos.

Validação antes de produção (ambiente com topologia realista, várias instâncias por serviço):

```
estagio 1: implantar a nova versão em cerca de metade das instâncias
           tráfego contínuo: criar pedido, ler pedido logo em seguida,
           atualizar pedido, consumir evento, tarefas em lote
           esperar que cada operação e cada trabalho periódico rode ao menos uma vez
estagio 2: concluir a implantação na frota inteira; repetir o tráfego
estagio 3: reverter para a versão anterior (mesma ordem inversa), repetir o tráfego
           até que todas as instâncias estejam na versão antiga
aprovado somente se não houve erro nem comportamento inesperado em nenhum estágio
```

Detecção de acoplamento de implantação (executar periodicamente):

```
para cada par de serviços (A, B):
    contar quantas implantações de A ocorreram na mesma janela que uma de B
    se a proporção for alta ou se o plano de implantação exige ordem entre eles:
        sinalizar o par; investigar o contrato entre eles
        (expandir e migrar) ou a fronteira entre eles
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo "Encoding and Evolution" (cap. 4 na 1ª edição; cap. 5 na 2ª) — não aberto (citado por conhecimento consolidado); trechos de busca na web e o artigo da AWS abaixo confirmam as regras — embasa: compatibilidade para trás e para frente, atualização gradual com versões coexistentes, dado que sobrevive ao código, preservação de campos desconhecidos, formatos de serialização com regras de evolução.
- Sam Newman, *Building Microservices*, capítulos sobre implantação e evolução de serviços — página oficial da editora retornou erro de acesso (não aberto: citado por conhecimento consolidado); confirmado pelo artigo de Fowler e Lewis e pela página do podcast abaixo — embasa: implantabilidade independente, evitar implantação em lock-step, contratos tolerantes.

**Artigos/papers**

- Amazon Web Services, "Ensuring rollback safety during deployments" (Builders' Library) — https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments (aberto após redirecionamento de https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/) — embasa: preparar e ativar em duas fases, verificação de conclusão em todas as instâncias, período de maturação, backfill antes de limpar, versão explícita de serializador, leitores antes de escritores ao avançar e o inverso ao reverter, teste de atualização e reversão em topologia realista, exemplo de intervalo de batimento.
- Martin Fowler e James Lewis, "Microservices" — https://martinfowler.com/articles/microservices.html — embasa: implantação independente, leitor tolerante, contratos dirigidos pelo consumidor, versionamento como último recurso.
- Danilo Sato, "ParallelChange" (martinfowler.com) — https://martinfowler.com/bliki/ParallelChange.html — embasa: expandir, migrar e contrair; risco de não contrair.

**Blogs**

- Google Cloud, "Reliable releases and rollbacks: CRE life lessons" — https://cloud.google.com/blog/products/gcp/reliable-releases-and-rollbacks-cre-life-lessons/ — embasa: versão de compatibilidade sem funcionalidade antes da mudança de esquema e depois a versão com funcionalidade, suposição de reversão de uma versão por dependência (r+2), monitorar por versão, testar reversão regularmente.
- Martin Fowler, "Tolerant Reader" — https://martinfowler.com/bliki/TolerantReader.html — embasa: leitor tolerante, ler só o necessário, isolar o ponto de leitura, evitar ligação rígida gerada por esquema.

**Sites/guias de referência**

- Pragmatic Engineer, página do episódio com Sam Newman — https://newsletter.pragmaticengineer.com/p/building-resilient-systems-with-sam — embasa: definição de microsserviço como serviço implantável sem implantar outros (apenas a definição; a página tem pouco detalhe adicional).
