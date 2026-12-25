---
assunto: entrega-continua
topico: antipadroes-e-criterios-de-escolha-em-entrega
resumo: "Catálogo de antipadrões de entrega com sinal e saída, matriz de escolha entre técnicas conforme perfil do sistema, conjunto mínimo de práticas e ordem de adoção a partir de um processo manual."
quando_ler: "ao desenhar ou auditar o processo de entrega de um sistema, ao escolher combinação de ramificação, pipeline, implantação e reversão, ou ao decidir se uma prática sofisticada se justifica"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/06-gestao-de-releases, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/14-governanca-de-mudancas, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, entrega-continua/16-descomissionamento-de-sistemas]
---
# Antipadrões e critérios de escolha em entrega contínua

## Conceitos

Este tópico é a síntese de decisão do assunto. Não ensina cada técnica (cada uma tem tópico próprio); diz como reconhecer que o processo de entrega está errado, qual combinação de técnicas serve a um dado perfil de sistema e em que ordem adotar.

**Modelo mental central.** Entrega contínua é a capacidade de liberar mudanças de qualquer tipo, sob demanda, de forma rápida, segura e sustentável. O sistema permanece implantável o tempo todo; a decisão de liberar passa a ser de negócio, não técnica. Todo antipadrão abaixo é uma forma de violar uma destas propriedades: (a) lotes pequenos, (b) feedback rápido, (c) um único caminho automatizado até produção, (d) o que foi testado é o que vai para produção, (e) reverter ou corrigir é rápido e ensaiado.

**Princípio de frequência.** Atividade dolorosa fica menos dolorosa quando feita com mais frequência, porque o trabalho se decompõe em pedaços pequenos, o feedback chega cedo e a repetição revela o que automatizar. Integrar, implantar e migrar dados seguem essa lógica: o custo de um lote cresce mais que linearmente com o seu tamanho. Quase todo antipadrão é uma tentativa de reduzir risco **espaçando** a atividade, o que o aumenta.

**Deploy, release e entrega.** Implantar é copiar software para um ambiente; liberar é tornar uma funcionalidade disponível a usuários; entregar é o fluxo completo. Separar implantação de liberação (mecanismos de ocultação de trabalho em andamento) é o que permite implantar com frequência sem expor funcionalidade incompleta.

**Antipadrão versus custo de oportunidade.** Nem toda prática ausente é antipadrão. Antipadrão é um comportamento recorrente que gera sinal observável de dano (lead time alto, falhas de mudança, medo de implantar). Prática ausente sem dano observável é, no máximo, oportunidade; ver seção de decisões sobre excesso.

**Três famílias de antipadrões.**

1. *Processo*: implantação manual, build por ambiente, lotes grandes, congelamento como rotina, aprovação por reunião.
2. *Fluxo de código*: ramos longos, integração tardia, pipeline lento ou instável tolerado, trabalho em andamento que não pode ser ocultado.
3. *Arquitetura e operação*: implantação em bloco de vários serviços, dependência de ambiente integrado compartilhado, reversão nunca testada, mecanismos de ocultação eternos.

## Regras

1. **DEVE** tratar a existência de qualquer passo manual entre o commit e a produção como defeito do processo, não como etapa. Porque: passo manual é inconsistente, lento e concentra conhecimento em poucas pessoas; o processo automatizado roda sempre e por isso é testado sempre.
2. **DEVE** construir o artefato uma única vez e promover o mesmo artefato por todos os ambientes, injetando apenas configuração externa. Porque: reconstruir por ambiente invalida o que foi testado; o que roda em produção deixa de ser o que passou nos testes.
3. **DEVE** manter o ramo principal sempre em estado implantável e corrigir imediatamente uma build quebrada (reverter o commit costuma ser o caminho mais rápido). Porque: todos constroem sobre uma base vermelha, e falhas se acumulam e se mascaram.
4. **DEVE** integrar ao ramo principal ao menos uma vez ao dia por desenvolvedor, em mudanças pequenas. Porque: custo de integração cresce de forma não linear com o tempo entre integrações.
5. **DEVE** ocultar trabalho incompleto por técnica de ocultação (interruptor de funcionalidade, interface sentinela, ramificação por abstração, mudança paralela), não por ramo longo. Porque: permite integração contínua sem expor funcionalidade pela metade.
6. **DEVE** ensaiar o mecanismo de reversão (ou de correção para a frente) em ambiente representativo, rotineiramente e idealmente a cada implantação. Porque: reversão nunca exercitada falha justamente no incidente. Ver [12-rollback-e-roll-forward](./12-rollback-e-roll-forward.md).
7. **DEVE** implantar cada serviço de forma independente e manter compatibilidade entre versões adjacentes (contratos versionados, mudanças de esquema em fases). Porque: implantação em bloco exige coordenação, janelas longas e reversão conjunta. Ver [10-compatibilidade-entre-versoes-durante-a-implantacao](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) e [11-migrations-sem-downtime-coordenadas-com-a-implantacao](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md).
8. **DEVE** tratar a pipeline como produto de produção: ela entrega as correções de incidente. Porque: pipeline lenta, instável ou indisponível aumenta o tempo de restauração.
9. **DEVERIA** manter o estágio de commit (compilação, testes unitários, análise estática) em torno de dez minutos e dividir o restante em estágios progressivos, do mais rápido ao mais completo. Porque: feedback lento reduz a frequência de commits e leva ao desvio da prática.
10. **DEVERIA** tornar o estado da pipeline e a versão em execução visíveis a todos (painel, identificador de build exposto pelo sistema). Porque: sem visibilidade, ninguém sabe o que está em produção nem que a base está vermelha.
11. **DEVERIA** impor limites e prazos a mecanismos de ocultação: dono, data de remoção e remoção como tarefa de backlog. Porque: interruptores eternos multiplicam combinações de estado, dificultam testes e viram dívida.
12. **DEVERIA** adotar práticas em ordem de alavancagem, medindo antes e depois (tempo de espera de mudança, frequência, tempo de recuperação, taxa de falha, taxa de retrabalho). Porque: adotar sem medir impede saber o que funcionou. Ver [15-metricas-e-melhoria-do-fluxo-de-entrega](./15-metricas-e-melhoria-do-fluxo-de-entrega.md).
13. **EVITAR** aumentar a frequência de implantação sem mudar processo e arquitetura. Porque: a pesquisa de desempenho de entrega registra aumento de falhas e esgotamento do time quando só a cadência muda.
14. **EVITAR** congelamento de código como rotina. Porque: congelar acumula lote, e o lote acumulado aumenta o risco da liberação seguinte; congelamento é exceção, com motivo e prazo.
15. **EVITAR** comprar ferramenta no lugar de prática. Porque: um servidor de integração não entrega integração contínua; a prática (integrar com frequência, testar sozinho, consertar rápido) é o que gera valor.
16. **EVITAR** prática mais sofisticada que o risco e a escala do sistema justificam (ver Decisões). Porque: cada prática tem custo contínuo de manutenção, e o excesso retarda o fluxo que deveria acelerar.

## Decisões

### Catálogo de antipadrões: sinal e saída

| Antipadrão | Sinal observável | Saída recomendada |
|---|---|---|
| Implantação manual | Existe documento ou roteiro de passos; só poucas pessoas sabem implantar; implantação exige sexta à noite ou fim de semana | Automatizar um passo por vez começando pelo roteiro existente; script executável sob demanda para qualquer versão em qualquer ambiente; mesmo script em todos os ambientes |
| Build por ambiente | Artefatos diferentes por ambiente; "funciona em homologação" e quebra em produção; recompilação na promoção | Construir uma vez; versionar de forma imutável; externalizar configuração; promover o mesmo identificador |
| Ambiente de homologação como gargalo | Fila para usar o ambiente; versões travadas esperando validação; ambiente único, instável e dessemelhante de produção | Mais ambientes efêmeros por mudança ou por time; testes que rodam sem ambiente integrado (dublês de teste); testes em produção controlados (entrega progressiva); ambientes descritos como código |
| Ramos longos | Merges de dias; conflitos grandes; "integração" no fim da iteração; build de ramo verde sem build do tronco | Tronco único; integração diária; ocultação de trabalho incompleto; mudanças pequenas, revisadas por par antes da integração em horas |
| Pipeline lento ou instável ignorado | Build acima de 10-15 min; testes "intermitentes" reexecutados até passar; vermelho tolerado; desenvolvedores empilham commits para evitar esperar | Tratar vermelho como parada de linha; quarentena e conserto (ou remoção) de teste instável; dividir em estágios; paralelizar; trocar dependência externa lenta por dublê no estágio de commit; vigiar tempo de build como métrica |
| Lotes grandes | Releases mensais ou trimestrais; changelog com dezenas de itens; depurar "qual mudança quebrou" | Reduzir lote: implantar cada mudança ou poucas por vez; separar implantação de liberação; automação para tornar o custo marginal baixo |
| Implantação em bloco de vários serviços | Ordem de implantação documentada; janela única; reversão conjunta; "release train" coordenado | Compatibilidade entre versões adjacentes; contratos versionados; ordem expandir-migrar-contrair; implantação independente por serviço; quando o acoplamento é real, tratar como fronteira de serviço errada |
| Reversão nunca testada | Plano de rollback só em texto; migrações irreversíveis sem plano; reversão nunca exercitada | Ensaiar reversão na pipeline; decidir de antemão reverter ou corrigir para a frente por tipo de mudança; mudanças de dados em fases compatíveis |
| Interruptores eternos | Dezenas de interruptores sem dono; ninguém sabe o estado em produção; testes só cobrem uma combinação | Dono e data de expiração; remoção planejada; separar interruptor de liberação (curto) de interruptor operacional (longo, documentado) |
| Congelamento como rotina | "Code freeze" semanal ou mensal; filas de merge; correções urgentes por exceção | Resolver o motivo do medo (testes, reversão, observabilidade); janelas de implantação como política de risco (horário com responsáveis presentes), não como acúmulo de código |
| Aprovação por reunião | Comitê semanal aprova mudanças de baixo risco; aprovação sem relação com risco real | Aprovação por pares e controles automatizados na pipeline para mudanças padrão; revisão humana reservada a mudanças de alto risco. Ver [14-governanca-de-mudancas](./14-governanca-de-mudancas.md) |
| Banco de dados alterado à mão | Esquema em produção diverge do esperado; scripts avulsos | Migrações pequenas, versionadas e aplicadas pela pipeline junto com o código |
| Servidor floco de neve | Servidor configurado à mão, ninguém consegue reconstruí-lo | Infraestrutura como código; servidores descartáveis e reproduzíveis. Ver [13-implantacao-declarativa-e-entrega-de-configuracao](./13-implantacao-declarativa-e-entrega-de-configuracao.md) |
| Acoplamento estrutural | Mudança num componente exige mudar outros; só se testa com todos juntos | Testabilidade e implantabilidade como atributos de arquitetura; componentes encapsulados; contratos versionados e retrocompatíveis |
| Confundir CI com entrega contínua | Servidor de integração existe, mas implantação continua manual e sem testes automatizados relevantes | Integração contínua é um elemento; completar com pipeline até produção |

### Matriz de escolha por perfil

Escolha **uma combinação** de ramificação, pipeline, implantação e reversão. Cada linha é um ponto de partida; os tópicos próprios detalham a técnica.

| Perfil | Ramificação | Pipeline | Implantação | Reversão | Ocultação de trabalho |
|---|---|---|---|---|---|
| Sistema pequeno, time pequeno, baixa criticidade, tolera breve indisponibilidade | Tronco com ramos curtos (horas) | Build único, testes automatizados, deploy automatizado com um clique ou automático, verificação de saúde | Substituição direta (recriar) ou contínua (rolling) | Reimplantar versão anterior; correção para a frente | Opcional; ramo curto basta |
| Serviço sem estado, criticidade média, sem tolerância a indisponibilidade | Tronco, integração diária | Estágios progressivos, ambiente pré-produção com configuração de produção, verificação pós-implantação automatizada | Contínua (rolling) com verificação de saúde; azul-verde se a troca instantânea compensar a duplicação | Reversão automática por falha de saúde; reimplantação do artefato anterior | Interruptores de liberação com expiração |
| Serviço crítico, alto tráfego | Tronco, mudanças pequenas, revisão por par antes da integração, em horas | Pipeline completa com testes de carga e segurança, bloqueio por alarme, janelas com responsáveis presentes | Canário ou por células com métricas de promoção; azul-verde quando há exigência de troca instantânea | Reversão automática por métrica; ensaio regular; plano para correção para a frente | Interruptores de liberação e operacionais, com dono |
| Sistema com estado e esquema de dados (banco relacional) | Tronco | Migrações na pipeline, aplicadas separadamente da troca de código | Qualquer das anteriores, desde que o esquema seja compatível com versão N e N-1 | Reverter código sim; reverter dados muitas vezes não: preferir correção para a frente e migrações em fases (expandir, migrar, contrair) | Interruptor para ativar leitura/escrita do novo esquema |
| Vários serviços acoplados por contrato | Tronco por serviço | Pipeline por serviço; testes de contrato; sem pipeline de "release do conjunto" | Implantação independente; ordem não importa | Cada serviço reverte sozinho | Contratos aditivos; remoção só após consumidores migrarem |
| Software distribuído ao usuário (aplicativo instalado, firmware, biblioteca) | Tronco com ramo de release apenas para linhas suportadas | Pipeline até artefato assinado e candidato a release; distribuição por canais (interno, beta, geral) | Distribuição escalonada por percentual ou canal; implantação em produção não é controlada pelo time | Reversão é inviável após instalação: correção para a frente com nova versão; interruptores remotos como ferramenta principal | Interruptores remotos obrigatórios para desligar funcionalidade com defeito |
| Ambiente regulado ou de segurança crítica | Tronco ainda é possível; evidências automatizadas | Pipeline gera trilha de auditoria e evidências; controles automatizados no lugar de aprovação manual repetida | Entrega progressiva com aprovação formal apenas onde exigido | Procedimento documentado e ensaiado | Interruptores com registro de mudança de estado |
| Time grande, base única | Tronco com ocultação de trabalho; ramos curtos | Pipeline em estágios com paralelização; cache e testes seletivos | Canário ou células | Automática | Interruptores com ciclo de vida e catálogo |

**Variáveis de decisão e o que cada uma empurra.**

| Variável | Valor | Efeito na escolha |
|---|---|---|
| Porte do time | Pequeno | Menos estágios, menos interruptores, sem células; automação completa de build e deploy continua obrigatória |
| | Grande | Ocultação formal de trabalho, pipeline paralelizada, propriedade clara de componentes |
| Criticidade | Baixa | Substituição direta com reversão simples |
| | Alta | Entrega progressiva, reversão automática por métrica, bloqueio por alarme |
| Tolerância a indisponibilidade | Nenhuma | Contínua, azul-verde ou canário; compatibilidade entre versões; migrações em fases |
| | Alguma | Recriar com janela curta é aceitável |
| Estado | Sem estado | Qualquer estratégia; reversão trivial |
| | Com estado | Migrações em fases; reversão limitada; correção para a frente como padrão |
| Forma de distribuição | Serviço operado pelo time | Controle total da implantação |
| | Instalado no cliente | Reversão inviável; interruptores remotos, canais e suporte a múltiplas versões. Ver [06-gestao-de-releases](./06-gestao-de-releases.md) |

### Decisões pontuais

| Se | Faça | Senão |
|---|---|---|
| Há implantação manual | Automatize antes de qualquer outra sofisticação | Siga para o próximo item da ordem de adoção |
| Há build por ambiente | Corrija antes de investir em ambientes novos | Siga adiante |
| Pipeline passa de ~10 min no estágio de commit | Divida em estágios e mova testes lentos para depois | Mantenha |
| Teste intermitente | Quarentene, corrija ou remova; nunca reexecutar até ficar verde | Mantenha |
| O ambiente de homologação tem fila | Torne ambientes efêmeros e reduza dependência de ambiente integrado | Mantenha ambiente único se não há fila |
| Mudança de esquema acompanha mudança de código | Faça em fases compatíveis (expandir, migrar, contrair) | Aplique direto apenas se for aditiva e compatível |
| Reversão inviável (dados, distribuição ao cliente) | Planeje correção para a frente e interruptor remoto | Reversão por reimplantação do artefato anterior |
| Mudança de baixo risco e padronizada | Aprovação automatizada | Revisão humana somente para alto risco |
| Equipe pequena sem tráfego crítico | Nível mínimo da seção seguinte | Suba um nível por critério mensurável (ver abaixo) |

### Conjunto mínimo e escada de criticidade

**Mínimo para qualquer sistema (inclusive pequeno).**

1. Controle de versão para código, configuração, scripts de build e implantação e esquema.
2. Build automatizado, executável com um comando em máquina limpa.
3. Testes automatizados na build; qualquer falha reprova a build.
4. Tronco único como fonte de verdade; ramos de horas.
5. Artefato único e imutável, promovido entre ambientes.
6. Implantação automatizada e idêntica em todos os ambientes, com verificação de fumaça.
7. Versão em execução identificável.
8. Reversão ou reimplantação da versão anterior por comando, testada ao menos uma vez.

**Acrescentar conforme a criticidade cresce.**

| Nível | Gatilho de subida | Acrescentar |
|---|---|---|
| 1 (mínimo acima) | | |
| 2 | Falhas de mudança chegam a usuários; indisponibilidade dói | Ambiente de pré-produção com configuração de produção; verificação pós-implantação automatizada; implantação contínua com verificação de saúde; interruptores de liberação com expiração; migrações versionadas na pipeline |
| 3 | Incidentes custosos; tráfego alto; várias equipes | Entrega progressiva (canário ou células) com métricas de promoção; reversão automática por alarme; bloqueio de pipeline por alarme; testes de carga e segurança na pipeline; tráfego sintético contínuo |
| 4 | Ambiente regulado, múltiplos times, múltiplas regiões | Trilha de auditoria gerada pela pipeline; controles automatizados no lugar de aprovação manual; catálogo e ciclo de vida de interruptores; padronização organizacional de pipeline com prazos de adoção |

### Ordem de adoção a partir de um processo manual

Cada passo remove a restrição dominante. Meça lead time e taxa de falha antes e depois; pule o passo se a medição mostra que ele não é o gargalo.

1. **Tornar o processo visível e medir.** Mapear o fluxo do commit à produção (tempo decorrido e tempo de trabalho efetivo, retrabalho por etapa). Adotar as cinco medidas de [15](./15-metricas-e-melhoria-do-fluxo-de-entrega.md): tempo de espera de mudança, frequência de implantação, tempo de recuperação, taxa de falha de mudança, taxa de retrabalho.
2. **Colocar tudo em controle de versão.** Código, configuração, scripts, esquema.
3. **Automatizar a build** e fazê-la autoteste. Servidor de integração constrói cada push no tronco.
4. **Fixar o hábito de integrar no tronco.** Ramos curtos, integração diária, build quebrada tratada como parada de linha.
5. **Automatizar a implantação** codificando o roteiro manual atual como script; depois remover etapas manuais uma a uma. Mesmo script para todos os ambientes.
6. **Construir uma vez e promover o artefato**; configuração externa; versão identificável.
7. **Pipeline em estágios**: estágio de commit rápido, depois testes mais lentos; visibilidade do estado.
8. **Verificação de fumaça e reversão** por comando, ensaiada.
9. **Compatibilidade entre versões e migrações em fases**, para implantar sem indisponibilidade.
10. **Ocultação de trabalho incompleto** (interruptores, mudança paralela) e separação de implantação e liberação.
11. **Entrega progressiva e verificação pós-implantação** com métricas e reversão automática.
12. **Governança por controles automatizados** em vez de aprovação manual repetida.
13. **Melhoria contínua**: reler as medidas, reduzir o maior gargalo, repetir.

**Padrão de adoção.** Melhoria costuma seguir uma curva em J: desempenho pode piorar antes de melhorar, porque a dívida técnica aparece e controles manuais extras são adicionados. Reserve capacidade de time para a melhoria; sem ela, a transformação estaciona. Codifique o processo existente primeiro e simplifique depois; ao mover processo para pipeline, simplificações costumam surgir naturalmente.

### Quando a prática sofisticada é excesso

| Prática | Excesso quando | Alternativa suficiente |
|---|---|---|
| Entrega progressiva por células e métricas de promoção | Poucos usuários, baixa criticidade, sem métricas confiáveis para decidir | Implantação contínua com verificação de saúde e reversão simples |
| Azul-verde | Custo de duplicar ambiente supera o dano de uma breve indisponibilidade, ou há estado compartilhado difícil de duplicar | Contínua (rolling) |
| Interruptores de funcionalidade | Mudanças pequenas que se integram em horas sem exposição parcial | Ramo curto e integração diária |
| Microsserviços para obter implantação independente | Time pequeno, domínio ainda instável | Monólito modular com testes e implantação automatizados; modularidade interna já dá testabilidade |
| Muitos ambientes permanentes | Cada ambiente extra aumenta fila e deriva | Ambientes efêmeros descritos como código |
| Pipeline com estágios demais | Estágio sem decisão que o justifique, só tempo adicionado | Colapsar estágios que não mudam a confiança |
| Aprovações manuais em cadeia | Risco baixo, mudança padrão | Controles automatizados e revisão por pares |
| Implantação contínua em produção a cada commit | Software distribuído ao usuário, validação regulatória por release, falta de cobertura de testes | Entrega contínua (sempre liberável) com liberação decidida por negócio |

Critério geral: justifique uma prática por um **sinal observável de dano** que ela reduz (falha de mudança, lead time, tempo de restauração, medo de implantar). Sem o sinal, adie.

> Nota (posição minoritária): parte da literatura trata a implantação em produção a cada commit (implantação contínua) como destino natural de toda a adoção; a posição dominante é que entrega contínua (sempre liberável, liberação sob demanda) é o objetivo e a implantação automática a cada commit depende do tipo de software e do contexto regulatório.

> Nota (posição minoritária): parte das equipes de entrega contínua revisa só depois da integração, para não atrasá-la. A posição dominante, e a desta base, é a revisão por par antes da linha principal, feita em horas sobre mudanças pequenas; programação em par vale como revisão quando fica registrada. Revisão só posterior cabe onde a integração sozinha não chega à produção e outra barreira garante a segunda pessoa. Ver [03](./03-trunk-based-development-e-estrategias-de-ramificacao.md) (regra 14), [14](./14-governanca-de-mudancas.md) (regra 2), [revisão de código](../testes-e-qualidade/24-code-review.md) e [cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md).

## Checklist

**Ao planejar**

- [ ] Mapeei o fluxo do commit à produção e medi lead time, frequência, taxa de falha e tempo de restauração.
- [ ] Classifiquei o sistema nas cinco variáveis (porte, criticidade, tolerância a indisponibilidade, estado, forma de distribuição) e escolhi a combinação da matriz.
- [ ] Defini o nível mínimo que o sistema precisa já e o gatilho mensurável para subir de nível.
- [ ] Defini a ordem de adoção e o gargalo atual; cada prática nova tem um sinal de dano que ela corrige.
- [ ] Decidi, por tipo de mudança, entre reversão e correção para a frente.
- [ ] Reservei capacidade do time para melhoria (curva em J).
- [ ] Separei o que depende de arquitetura (acoplamento, compatibilidade) do que depende só de pipeline.

**Ao revisar**

- [ ] Nenhum passo manual entre commit e produção, exceto aprovação deliberada de alto risco.
- [ ] O artefato em produção é o mesmo que passou nos testes (mesmo identificador, mesma soma de verificação).
- [ ] Ramos vivem horas, não dias; o tronco está verde ou sendo consertado agora.
- [ ] Estágio de commit em torno de dez minutos; testes instáveis em quarentena com dono e prazo.
- [ ] Reversão (ou correção para a frente) foi exercitada recentemente em ambiente representativo.
- [ ] Cada serviço implanta sozinho; não há ordem de implantação documentada nem janela conjunta.
- [ ] Interruptores têm dono e data de remoção; nenhum fica ativo sem motivo registrado.
- [ ] Congelamentos são exceção com motivo e prazo.
- [ ] Ambientes de teste não formam fila; ambiente diverge pouco de produção.
- [ ] Nenhuma prática sofisticada sem sinal de dano que a justifique.

## Antipadrões

Antipadrões **deste tópico**, sobre a própria adoção e escolha (os antipadrões de entrega propriamente ditos estão no catálogo da seção Decisões).

| Sinal observável | Correção |
|---|---|
| Adotou-se ferramenta ou plataforma e nada mudou no fluxo (servidor de integração sem integração frequente) | Voltar à prática: integração diária, testes que reprovam a build, conserto imediato |
| Aumentou-se a cadência de implantação sem mudar processo, testes ou arquitetura; falhas e esgotamento subiram | Reduzir lote, automatizar testes e verificação, melhorar reversão, depois subir cadência |
| Copiou-se a pipeline de uma empresa grande para um sistema pequeno | Aplicar o nível mínimo e subir por gatilho mensurável |
| Entrega progressiva implementada sem métricas confiáveis de saúde | Primeiro observabilidade e critérios de promoção, depois canário |
| Cada time inventa seu processo, com várias pipelines divergentes | Um processo de liberação por aplicação e padrão organizacional, com avisos e prazos de adoção antes de impor |
| Adoção conduzida só pelo time de ferramentas, sem donos de produto | Incluir representantes de todos os envolvidos na definição do fluxo futuro e na cadeia de ferramentas |
| Transformação abandonada na queda inicial da curva em J | Comunicar a queda esperada; manter capacidade reservada; acompanhar medidas |
| Testes e liberação delegados a outra equipe a jusante, com transferências sucessivas | Equipe responsável pelo fluxo completo, com o mínimo possível de transferências |
| "Release train" como solução de coordenação | Tratar como sintoma de acoplamento; atacar contratos, compatibilidade e independência de implantação |
| Medidas usadas como meta de ranking entre pessoas | Usar medidas para localizar gargalos do fluxo; não para avaliar indivíduos. Ver [15-metricas-e-melhoria-do-fluxo-de-entrega](./15-metricas-e-melhoria-do-fluxo-de-entrega.md) |

## Exemplo agnóstico

Diagnóstico por pontuação e saída de combinação, em pseudocódigo.

```
função diagnosticar(sistema):
    achados = []

    se existe_passo_manual(sistema.caminho_commit_producao):  achados += "implantação manual"
    se sistema.artefatos_distintos_por_ambiente:              achados += "build por ambiente"
    se sistema.idade_media_de_ramo > 1 dia:                   achados += "ramos longos"
    se sistema.tempo_estagio_commit > 15 min:                 achados += "pipeline lenta"
    se sistema.taxa_reexecucao_de_testes > 5%:                achados += "pipeline instável"
    se sistema.fila_ambiente_homologacao > 0:                 achados += "homologação como gargalo"
    se sistema.itens_por_release > 20:                        achados += "lotes grandes"
    se sistema.servicos_por_janela_de_implantacao > 1:        achados += "implantação em bloco"
    se não ensaiou_reversao_nos_ultimos(90 dias):             achados += "reversão não testada"
    se sistema.interruptores_sem_dono_ou_vencidos > 0:        achados += "interruptores eternos"
    se sistema.dias_congelados_por_mes > 0 e sem_motivo:      achados += "congelamento como rotina"

    retornar achados ordenados por impacto no lead time

função escolher_combinacao(perfil):
    se perfil.distribuicao == "instalado_no_cliente":
        combinacao = {ramificacao: tronco, pipeline: nivel_2, implantacao: canais_escalonados,
                      reversao: corrigir_para_a_frente, ocultacao: interruptor_remoto}
    senão:
        combinacao = {ramificacao: tronco, pipeline: nivel_1, implantacao: recriar,
                      reversao: reimplantar_anterior, ocultacao: ramo_curto}
        se perfil.tolera_indisponibilidade == nenhuma:
            combinacao.implantacao = contínua
            combinacao.pipeline    = nivel_2
        se perfil.criticidade == alta:
            combinacao.implantacao = canario_com_metricas
            combinacao.reversao    = automatica_por_metrica
            combinacao.pipeline    = nivel_3
            combinacao.ocultacao   = interruptores_com_dono

    # os dois blocos abaixo valem para todo perfil e só acrescentam; não trocam o que já foi escolhido
    se perfil.tem_estado:
        combinacao.migracoes         = fases_compativeis(expandir, migrar, contrair)
        combinacao.reversao_de_dados = corrigir_para_a_frente    # a do artefato continua a de cima
    se perfil.regulado:
        combinacao.extras = [trilha_de_auditoria, controles_automatizados, segregacao_de_funcoes]

    retornar combinacao

função proximo_passo(achados, medidas):
    # remove a restrição dominante, na ordem de adoção
    para passo em ORDEM_DE_ADOCAO:
        se passo.corrige_algum(achados) e passo.alvo_é_gargalo(medidas):
            retornar passo
    retornar "manter e medir"
```

Os limiares (1 dia, 15 min, 5%, 20 itens, 90 dias) são ponto de partida: calibre-os contra as medidas do próprio sistema.

## Referências

**Livros**

- Jez Humble e David Farley, *Continuous Delivery*, capítulo 1 (antipadrões de entrega de software: implantar manualmente, implantar só depois de o desenvolvimento terminar, gestão manual de configuração) — https://www.informit.com/articles/article.aspx?p=1621865 — embasa: antipadrões de processo, pull system e feedback por pipeline (página de trecho na editora; não é o livro completo).
- Jez Humble e David Farley, *Continuous Delivery* (padrões da pipeline, construir uma vez, implantar igual em todos os ambientes, padrões de liberação de baixo risco) — https://continuousdelivery.com/implementing/patterns/ — embasa: problemas e correções de pipeline e lotes grandes (página do site dos autores).
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate* (pesquisa que associa práticas de entrega a desempenho; aumento de cadência sem mudar processo) (não aberto: citado por conhecimento consolidado), capítulos sobre capacidades técnicas e medição; a regra sobre cadência sem mudança de processo está confirmada pela página da capacidade de entrega contínua listada abaixo.
- Michael T. Nygard, *Release It!* (estabilidade, implantação sem indisponibilidade, reversão) (não aberto: citado por conhecimento consolidado), capítulos sobre padrões de estabilidade e implantação; usado só como apoio às regras de reversão e implantação independente, confirmadas pelas fontes abertas de arquitetura e pipeline abaixo.

**Artigos/papers**

- Martin Fowler, *Continuous Integration* — https://martinfowler.com/articles/continuousIntegration.html — embasa: práticas e antipadrões de integração (ramos longos, build quebrada, build lenta, ocultação de trabalho, integração diária).
- AWS Builders' Library, *Going faster with continuous delivery* — https://builder.aws.com/content/3F08Mhh186qOa4VhG19egs06NJa/going-faster-with-continuous-delivery — embasa: pipeline em estágios, adoção gradual (codificar o processo atual e automatizar por estágios), células e canário, reversão automática, bloqueio por alarme, janelas de implantação, mudanças pequenas, aplicação gradual de práticas com avisos e prazos.
- AWS Well-Architected, *Anti-patterns for continuous delivery* — https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/anti-patterns-for-continuous-delivery.html — embasa: lotes grandes, implantação manual, construir mais de uma vez, sistemas fortemente acoplados.
- Martin Fowler, *Frequency Reduces Difficulty* — https://www.martinfowler.com/bliki/FrequencyReducesDifficulty.html — embasa: princípio de frequência (decomposição, feedback, prática e automação).

**Blogs**

- Dave Farley, Dave Farley's Weblog — https://www.davefarley.net/ — embasa: crítica a release trains e a transferências de testes e liberação para equipes a jusante, diferença entre implantar, liberar e entregar, pipeline como caminho crítico das correções.
- Martin Fowler, *Software Delivery Guide* — https://www.martinfowler.com/delivery.html — embasa: conjunto de práticas de entrega, adoção gradual, antipadrões (servidor floco de neve, ramos isolados longos, transferências tardias).

**Sites/guias de referência**

- DORA, *Continuous delivery* (capacidade) — https://dora.dev/capabilities/continuous-delivery/ — embasa: definição, práticas-chave, como começar (mapa de fluxo de valor), armadilhas (cadência sem mudança, ferramenta sem prática, CI igual a CD, curva em J), medidas.
- continuousdelivery.com, *Architecture for continuous delivery* — https://continuousdelivery.com/implementing/architecture/ — embasa: testabilidade e implantabilidade, antipadrões de implantação em bloco e dependência de ambiente integrado, evolução arquitetural incremental.
- minimumcd.org — https://minimumcd.org/minimumcd/ e https://practices.minimumcd.org/ — consultados; o conteúdo útil não estava disponível em texto (árvore interativa), portanto não embasa nenhuma regra.
