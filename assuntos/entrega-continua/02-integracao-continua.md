---
assunto: entrega-continua
topico: integracao-continua
resumo: "Integração contínua é uma disciplina de equipe (integrar na linha principal ao menos uma vez por dia, com verificação automática e conserto imediato de quebras), não um servidor de build."
quando_ler: "ao definir como a equipe integra mudanças, ao configurar verificação automática de commits, ao tratar linha principal quebrada, ao decidir entre verificação antes ou depois da integração ou fila de integração, ou ao ver o build ficar lento"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/07-feature-flags, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, testes-e-qualidade]
---
# Integração contínua como prática

## Conceitos

**Integração contínua (IC)** é a prática em que cada pessoa da equipe integra seu trabalho na linha principal (o ramo compartilhado que representa o estado atual do produto) com alta frequência, no mínimo uma vez por dia, e cada integração é verificada automaticamente por um build que compila e executa testes. O resultado esperado é que a equipe sempre saiba qual é o estado real do código e que esse estado seja, até onde a equipe sabe, liberável.

Modelo mental:

- **Linha principal**: única fonte da verdade do que o produto é agora. Tudo que é necessário para construir e executar (código, testes, esquema de dados, configuração) vive no controle de versão.
- **Build verde**: o build de commit passou, incluindo todos os testes. Um único teste falhando torna o build vermelho; "quase verde" é vermelho.
- **Cabeça verdadeira x cabeça verde**: a cabeça verdadeira é a última mudança commitada; a cabeça verde é a última mudança verificada por um build bem-sucedido. Quanto maior a distância entre as duas, maior o risco de a equipe trabalhar sobre algo quebrado.
- **Colisão em pleno ar (mid-air collision)**: duas mudanças que passam isoladamente na verificação, mas quebram juntas quando ambas entram. É a principal razão para verificar de novo após a integração ou serializar integrações em fila.
- **Lote de mudança**: quantidade de trabalho integrada de uma vez. Quanto maior o lote, maior a chance de conflito, mais difícil achar o culpado de uma quebra e mais caro corrigir. A dor de integrar cresce de forma desproporcional com o intervalo entre integrações; por isso a resposta é integrar com mais frequência, não adiar.

**Por que existe**: integração adiada gera fusões grandes, arriscadas e demoradas, e impede refatoração segura porque ninguém sabe o que os outros estão alterando. A IC troca uma dor grande e rara por muitas dores pequenas e baratas.

**IC é fluxo de trabalho humano, não ferramenta**. Rodar um servidor de build sobre ramos de funcionalidade de longa vida, sem que todos integrem diariamente na linha principal, é teatro de IC: dá a aparência de prática sem entregar os benefícios. O servidor de build é facilitador, mas a prática são os acordos da equipe: integrar diariamente, manter o build verde, parar tudo quando ele quebra.

**Teste de fogo em três perguntas** (feito a quem diz praticar IC; aplicar em ordem; um "não" encerra): (1) todos fazem commit na linha principal ao menos diariamente? (2) cada commit dispara build e teste automáticos? (3) quando o build quebra, ele costuma voltar a verde em até dez minutos?

**Práticas que definem IC** (conjunto consolidado):

1. Linha principal única sob controle de versão, contendo tudo o que é preciso para construir.
2. Build automatizado: um comando leva de um ambiente limpo ao sistema executável.
3. Build autoverificável: suíte de testes executada em todo build; falha de qualquer teste falha o build.
4. Integração frequente na linha principal (no mínimo diária por pessoa).
5. Build em cada push da linha principal, em ambiente de referência (não só na máquina de quem fez a mudança).
6. Consertar build quebrado imediatamente, como prioridade máxima.
7. Build rápido o bastante para dar feedback em minutos.
8. Esconder trabalho inacabado (feature flags, interfaces-chave, ramificação por abstração, mudança paralela) para integrar sem expor.
9. Testar em ambiente clone da produção, na medida do possível.
10. Visibilidade: todos veem o estado do build e o histórico de mudanças.
11. Implantação automatizada (tratada em [Pipeline de implantação](./04-pipeline-de-implantacao.md)).

As práticas 1 a 7 são o núcleo da IC; 8 a 11 a sustentam e a conectam à entrega contínua.

## Regras

1. **DEVE** todo membro da equipe integrar na linha principal ao menos uma vez por dia. Porque: é o mínimo operacional que mantém o código de todos próximo do estado compartilhado; sem isso a prática degenera em ramos longos.
2. **DEVERIA** integrar muito mais que uma vez por dia, quebrando o trabalho em pedaços de poucas horas. Porque: o limite recomendado para código não integrado é de algumas horas; quanto menor o lote, menor o conflito e mais fácil isolar uma quebra.
3. **DEVE** existir um build automatizado e reproduzível que vai do checkout limpo ao sistema executável com um único comando, definido em arquivos de texto versionados. Porque: build manual não é verificável, e definições versionadas aparecem em diffs e revisões.
4. **DEVE** o build ser autoverificável: testes automáticos executam em todo build e qualquer falha o torna vermelho. Porque: sem teste, build verde apenas indica que o código compila e dá falsa confiança.
5. **DEVE** cada mudança integrada na linha principal disparar um build em ambiente de referência controlado. Porque: "funciona na minha máquina" não prova integração; o ambiente de referência elimina diferenças locais.
6. **DEVE** o mesmo script de build rodar na estação de trabalho e no servidor de integração. Porque: divergência entre os dois cria falhas que só aparecem depois do push.
7. **DEVE** quem integra executar, antes do push, a sincronização com a linha principal, a resolução de conflitos e o build e os testes locais. Porque: protege o time de quebras triviais e mantém o build de commit verde.
8. **DEVE** o build quebrado na linha principal ser tratado como prioridade máxima: toda entrega de funcionalidade nova para até o build voltar a verde. Porque: cada commit adicional sobre uma base vermelha torna a correção e a atribuição de culpa mais caras e mistura falhas.
9. **DEVE** a correção de uma quebra ser o reverter da mudança culpada, a menos que a causa seja óbvia e a correção direta caiba em poucos minutos. Porque: restaurar o último estado bom é determinístico e rápido; investigar com a linha principal vermelha bloqueia todos.
10. **DEVE** quem causou a quebra (ou a pessoa de plantão de build, quando existir) agir primeiro; a responsabilidade é do autor da mudança, com um responsável rotativo como rede de segurança. Porque: sem dono explícito, todos assumem que outra pessoa está resolvendo.
11. **DEVE** o estado do build ser visível a todos e a notificação de falha ser imediata e dirigida a quem fez a mudança. Porque: o custo do reparo cresce com o tempo entre a quebra e o alerta.
12. **DEVE** o build de commit (primeira etapa) ser o mais rápido do pipeline, com meta de cerca de dez minutos. Porque: feedback lento faz as pessoas integrarem menos, contornarem o build ou empilharem commits.
13. **DEVERIA** a etapa de commit usar atalhos para velocidade (substitutos de dependências lentas, testes isolados) e deixar testes lentos e de ponta a ponta para etapas seguintes. Porque: o commit build responde "esta mudança quebrou algo óbvio?", e outras etapas respondem às perguntas caras.
14. **DEVE** todo defeito encontrado em etapa posterior virar um teste na etapa de commit quando possível. Porque: evita que o mesmo defeito escape de novo e mantém o feedback rápido no ponto mais barato.
15. **DEVE** o trabalho inacabado ser ocultado do usuário por técnicas de ocultação (ver [Feature flags](./07-feature-flags.md)) em vez de mantido em ramo longo. Porque: permite integrar em lotes pequenos sem expor funcionalidade incompleta.
16. **DEVE** o servidor de integração monitorar a linha principal (e, se houver verificação antes da integração, os candidatos a integrar). Porque: build em ramos longos sem integração diária não é IC.
17. **DEVERIA** o pipeline ter regras claras de quais testes bloqueiam a integração e quais rodam depois: bloqueiam apenas testes rápidos e confiáveis. Porque: teste instável ou lento no caminho bloqueante trava o fluxo de todos (a gestão de instabilidade fica em [Testes e qualidade](../testes-e-qualidade/)).
18. **EVITAR** deixar o build vermelho "para consertar depois" ou desabilitar teste que falha sem registro e dono. Porque: normaliza a linha principal quebrada e destrói a confiança no sinal.
19. **EVITAR** esperas longas por revisão antes da integração. Porque: revisão que leva dias derruba a frequência de integração e anula o ganho da IC (a prática de revisão em si está em [Testes e qualidade](../testes-e-qualidade/)).
20. **EVITAR** mudanças grandes e agrupadas na integração (reformatação massiva misturada a mudança funcional, por exemplo). Porque: aumentam o conjunto de culpados e o conflito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Equipe pequena (até cerca de três pessoas), poucos commits por dia, confiança na verificação local | Commit direto na linha principal com build em cada push; pode agrupar poucos commits por build | Adote verificação antes da integração ou build por commit individual |
| Equipe maior, ritmo médio de commits | Verificar cada commit separadamente após o push e manter reversão rápida; considerar verificação antes da integração | Verificação antes da integração obrigatória se o custo de linha principal vermelha for alto |
| Linha principal quebrada com frequência perceptível | Passar a verificar antes da integração (candidato testado contra o estado atual) | Manter apenas verificação posterior, com reversão automática ou manual |
| Ritmo alto de commits concorrentes, colisões em pleno ar frequentes | Fila de integração: cada candidato é testado contra a linha principal mais os candidatos à frente, e entra em ordem | Verificação antes da integração simples com reconstrução (rebase) manual do autor |
| Verificação completa é lenta ou instável | Deixar na verificação bloqueante apenas testes rápidos e confiáveis; mover o restante para depois da integração | Reduzir o escopo do que bloqueia, não o rigor do que roda depois |
| Quebra detectada | Reverter a mudança culpada e voltar a verde; investigar depois | Corrigir direto só se a causa é óbvia e cabe em poucos minutos |
| Correção não deixa o build verde em ~10 min | Reverter para o último build verde | Seguir tentando só se há evidência concreta de término iminente |
| Quebras de timing/colisão pegas só após a integração | Rodar o build também depois da integração e permitir reversão automática do culpado com alta confiança | Rodar só antes da integração, aceitando falsos verdes por colisão |
| Muitos candidatos esperando na fila e a fila anda devagar | Aumentar paralelismo de builds e agrupar candidatos em lotes que são testados juntos | Reduzir o tempo do build antes de aumentar o lote |
| Falha num lote agrupado | Dividir o lote automaticamente (busca binária) para achar o culpado e reprocessar os demais | Lotes menores se a taxa de falha for alta |
| Trabalho leva mais de um dia | Fatiar em pedaços verticais testáveis e esconder o incompleto atrás de mecanismo de ocultação | Aceitar integração diária de código dormente, nunca ramo longo |

**Três momentos de verificação** e quando usar cada um:

- **Local, antes do push**: sempre. Rápida (poucos minutos), com o mesmo script do servidor.
- **Antes da integração (pré-submit, pré-merge)**: o candidato é verificado antes de entrar na linha principal. Mantém a linha principal limpa; custa tempo de espera do autor. Cabe apenas o que é rápido e confiável. É a escolha padrão quando a equipe é grande, o ritmo é alto ou quebras são caras.
- **Depois da integração (pós-submit)**: verifica a linha principal real. Pega o que a verificação anterior não cobre (testes lentos, maiores, menos determinísticos, colisões). Exige disciplina de reversão rápida.
- **Fila de integração**: serializa candidatos e testa cada um contra o estado projetado (linha principal mais os candidatos à frente). Elimina colisões em pleno ar sem exigir que o autor refaça a sincronização manualmente; o preço é a latência e o custo de reconstruir a fila quando um candidato sai por falha. Duas variáveis de ajuste: paralelismo máximo de builds e tamanho mínimo/máximo do grupo testado junto, com espera máxima para completar o grupo.
- Os dois primeiros combinam: a maioria dos candidatos passa na verificação anterior; a posterior pega a minoria que escapa. Uma mudança que passou na verificação anterior tem alta probabilidade de passar também nas etapas posteriores (ordem de 95% numa grande organização), mas nunca 100%.

**Tamanho do lote**: a unidade de integração é o menor incremento que mantém o sistema funcional. Meta prática: itens de trabalho concluíveis em até dois dias, integrados em pedaços de poucas horas. Se um ramo ou mudança dura dez dias, reduza para cinco antes de falar em "frequência diária".

**Tempo máximo de build**: referência dominante de cerca de dez minutos para o build de commit; um build de uma hora é considerado irrazoável. O build local antes do push deve levar poucos minutos. Etapas seguintes podem levar horas, mas não bloqueiam a integração. Como manter: (a) paralelizar testes e distribuir o build entre agentes; (b) executar apenas os testes afetados pela mudança (grafo de dependências); (c) usar testes isolados e herméticos no caminho bloqueante; (d) mover testes lentos e não funcionais para etapas posteriores; (e) cache de artefatos e de dependências; (f) tratar tempo de build como métrica monitorada com orçamento, não como constante.

> Nota (posição minoritária): equipes grandes e algumas ferramentas adotam ramos curtos com verificação e revisão antes da integração (pull request). Fowler classifica ramos com atualização regular a partir da linha principal como "semi-integração", e não IC plena, e aponta que a revisão antes da integração atrasa horas ou dias. A posição de trunk-based development admite ramos de vida curta como compromisso aceitável para equipes grandes, desde que a revisão seja priorizada. Ver [Trunk-based development e estratégias de ramificação](./03-trunk-based-development-e-estrategias-de-ramificacao.md).

> Nota (posição minoritária): o limiar de "integrar uma vez por dia" é um piso. Em organizações com milhares de commits diários, a frequência efetiva é de dezenas de integrações por hora e a IC só funciona com infraestrutura de verificação escalada, execução seletiva de testes e reversão automática. A regra do piso diário continua valendo; o que muda é a engenharia que a sustenta.

> Nota (posição minoritária): a regra "parar toda funcionalidade quando o build está vermelho" é aplicada literalmente por algumas fontes; outras admitem que apenas uma ou duas pessoas tratem a quebra enquanto os demais seguem, desde que ninguém integre sobre o vermelho. O consenso prático: ninguém integra trabalho novo sobre uma linha principal vermelha.

**O que distingue IC de apenas ter um servidor de build**:

| Servidor de build apenas | IC de verdade |
|---|---|
| Builda ramos de longa vida | Todos integram na linha principal ao menos diariamente |
| Build vermelho convive por horas ou dias | Build vermelho volta a verde em minutos ou é revertido |
| Build roda "quando dá" ou à noite | Todo commit na linha principal dispara build |
| Verde significa que compila | Verde significa compila e passa em todos os testes de commit |
| Responsabilidade difusa | Autor responde pela quebra; há responsável rotativo |
| Resultado ignorado ou escondido | Estado visível e notificação imediata |

## Checklist

**Ao planejar**

- [ ] Linha principal única definida e protegida contra commits que não passaram pela verificação acordada.
- [ ] Build com um comando, de ambiente limpo ao sistema executável, versionado como texto.
- [ ] Suíte de testes do build de commit definida, com meta de duração (~10 min) e dono.
- [ ] Separadas as etapas: local (poucos minutos), commit (rápida), etapas posteriores (lentas).
- [ ] Decidido o modelo de verificação (apenas pós, pré mais pós, ou fila) conforme tamanho da equipe, ritmo de commits e custo de quebra.
- [ ] Acordo de equipe escrito: integração diária mínima, build vermelho para tudo, regra de reversão em até dez minutos.
- [ ] Definido quem conserta cada quebra (autor) e quem é a rede de segurança (responsável rotativo).
- [ ] Mecanismo de ocultação de trabalho inacabado escolhido para itens maiores que um dia.
- [ ] Mecanismo de notificação imediata e painel de estado visível a todos.
- [ ] Política de testes instáveis: quais saem do caminho bloqueante, com dono e prazo (detalhes em [Testes e qualidade](../testes-e-qualidade/)).

**Ao revisar**

- [ ] Todas as pessoas integraram na linha principal nas últimas 24 horas?
- [ ] Existem ramos com mais de um ou dois dias sem integração?
- [ ] Último tempo do build de commit está dentro da meta? A tendência é de alta?
- [ ] Qual o tempo médio de linha principal vermelha? Há quebras que ficaram horas?
- [ ] Alguma quebra foi corrigida "para frente" quando uma reversão bastava?
- [ ] Houve integração sobre linha principal vermelha?
- [ ] Algum teste foi desabilitado sem registro, dono e prazo?
- [ ] Defeitos encontrados em etapas posteriores viraram teste na etapa de commit?
- [ ] O ambiente de referência do build diverge do local ou da produção em algo relevante?
- [ ] O paralelismo da fila ou do build acompanha o crescimento do número de commits?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Servidor de build existe, mas há ramos com semanas de vida | Impor integração diária na linha principal; fatiar o trabalho e ocultar o incompleto |
| Build vermelho há horas e ninguém assume | Nomear dono (autor) e responsável rotativo; reverter sem discussão após o limite de tempo |
| Pessoas empilham commits sobre build quebrado | Bloquear integração enquanto vermelho; avisar o time inteiro |
| Build de commit passa de 20 a 30 minutos e as pessoas deixam de esperar | Paralelizar, executar testes afetados, mover testes lentos para depois, orçar o tempo |
| Todo teste de ponta a ponta roda no caminho bloqueante | Manter só testes rápidos e confiáveis bloqueando; o resto após a integração |
| Teste instável reexecutado até ficar verde | Registrar, tirar do caminho bloqueante, atribuir dono e prazo; não normalizar nova tentativa cega |
| "Verde" significa só que compilou | Tornar o build autoverificável com testes obrigatórios |
| Build só roda à noite | Rodar em cada commit; manter a noite para etapas lentas adicionais |
| Linha principal quebra por colisões entre mudanças concorrentes | Fila de integração ou verificação pós-integração com reversão automática |
| Reconstruir o ramo manualmente a cada merge porque a linha principal anda rápido | Fila de integração que testa contra o estado projetado |
| Pull requests esperam dias por revisão | Priorizar revisão (horas, não dias) ou substituir por programação em par |
| Correção "rápida" de build leva horas | Reverter e investigar depois |
| Build local e do servidor usam scripts diferentes | Unificar o script; o servidor só orquestra |
| Equipe trata IC como ferramenta e ninguém revisa a prática | Aplicar o teste das três perguntas periodicamente e medir frequência de integração e tempo de recuperação |
| Lotes grandes por "quase terminar" | Quebrar em pedaços verticais testáveis; integrar a cada poucas horas |

## Exemplo agnóstico

Fluxo diário de uma mudança, com verificação antes da integração, fila e verificação posterior:

```text
# 1. Local (poucos minutos)
atualizar_de(linha_principal)
resolver_conflitos()
executar("build_completo_rapido")        # mesmo script do servidor
se falhou: corrigir antes de qualquer push

# 2. Antes da integração
enviar_candidato(mudanca)
verificação_candidato = executar("build_de_commit", base=linha_principal, mudanca=mudanca)
se verificação_candidato falhou: notificar(autor); parar

# 3. Fila de integração (para ritmo alto)
enfileirar(mudanca)
loop:
    grupo = pegar_proximos(fila, min=1, max=N, espera=T)
    estado_projetado = linha_principal + candidatos_a_frente(grupo) + grupo
    resultado = executar("build_de_commit", base=estado_projetado)   # em paralelo, até P builds
    se resultado ok:
        integrar_em_ordem(grupo)
    senão:
        culpado = bisseccionar(grupo)          # divide o grupo e retesta
        remover(culpado); notificar(culpado.autor)
        reconstruir_fila_sem(culpado)

# 4. Depois da integração
em cada novo estado da linha principal:
    executar("build_de_commit")                # confirma contra o estado real
    executar_em_segundo_plano("etapas_lentas") # a partir da última cabeça verde
    se falhou:
        notificar(autor, responsável_rotativo)
        se não corrigido em 10 min: reverter(mudanca_culpada)
        enquanto linha_principal vermelha: nenhuma mudança nova é integrada

# 5. Métricas mínimas
registrar(frequência_de_integração_por_pessoa)
registrar(duração_build_de_commit, percentil_90)
registrar(tempo_vermelho_da_linha_principal)
registrar(fração_de_candidatos_que_falham_na_fila)
```

Pseudoconfiguração de política:

```text
politica_integracao:
  linha_principal: protegida
  verificação_bloqueante: [compilar, testes_rápidos_e_confiáveis]
  verificação_posterior: [testes_lentos, testes_ponta_a_ponta, testes_não_funcionais]
  orçamento_build_commit: 10 min
  limite_recuperação_vermelho: 10 min  # depois disso, reverter
  fila:
    ativa_quando: colisões_frequentes OU ritmo_alto
    paralelismo_max: P
    grupo: {min: 1, max: N, espera_max: T}
    timeout_verificação: X min
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 23 "Continuous Integration" — https://abseil.io/resources/swe-book/html/ch23.html — embasa: feedback rápido, cabeça verdadeira x cabeça verde, verificação pré e pós-submissão, colisões em pleno ar, responsável rotativo pelo build, reversão como correção preferida, agrupamento e busca binária de culpado, números de tempo de espera e custo de testes.
- Jez Humble, David Farley, *Continuous Delivery*, cap. 3 "Continuous Integration" — (não aberto: citado por conhecimento consolidado) — embasa: build de commit rápido, disciplina de não commitar sobre build quebrado, reverter se a correção não sai em poucos minutos; confirmado pelas fontes abertas de Fowler e do guia minimumcd.org.

**Artigos/papers**

- Martin Fowler, "Continuous Integration" — https://martinfowler.com/articles/continuousIntegration.html — embasa: lista de práticas, integração ao menos diária, build de dez minutos, reverter em vez de consertar, etapas de verificação, "semi-integração" em ramos, IC x serviço de build.
- Martin Fowler, "Continuous Integration Certification" — https://martinfowler.com/bliki/ContinuousIntegrationCertification.html — embasa: as três perguntas do teste (depois da pergunta inicial sobre praticar IC), "teatro de IC", regra de reverter se não voltar a verde em dez minutos.

**Blogs**

- Martin Fowler, "Frequency Reduces Difficulty" — https://martinfowler.com/bliki/FrequencyReducesDifficulty.html — embasa: por que integrar com mais frequência reduz a dor e o tamanho do lote.

**Sites/guias de referência**

- minimumcd.org, "Continuous Integration" — https://minimumcd.org/minimumcd/continuous-integration/ — embasa: atividades mínimas de IC, integração diária, parar trabalho com build vermelho, revisão em menos de quatro horas, itens de trabalho concluíveis em menos de dois dias.
- trunkbaseddevelopment.com, "Continuous Integration" — https://trunkbaseddevelopment.com/continuous-integration/ — embasa: verificação antes e depois da integração, importância da rapidez da notificação, equipes com mais de três pessoas precisam de IC automatizada, branches curtos e custo da revisão lenta.
- Documentação de fila de merge de uma plataforma de hospedagem de código, "Managing a merge queue" — https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue — embasa: fila que testa cada candidato contra a linha principal mais os candidatos à frente, paralelismo, tamanho de grupo, remoção de candidato com falha e reconstrução.
