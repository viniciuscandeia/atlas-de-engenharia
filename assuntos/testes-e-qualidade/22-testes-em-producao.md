---
assunto: testes-e-qualidade
topico: testes-em-producao
resumo: "Como verificar o sistema no ambiente real com sondas sintéticas, espelhamento, execução paralela de versões e dados de teste isolados, sob salvaguardas que limitam o dano."
quando_ler: "ao decidir o que verificar depois do deploy, ao desenhar sondas sintéticas ou espelhamento de tráfego, ou ao criar contas e dados de teste dentro do ambiente de produção"
relacionados: [testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/21-testes-de-carga, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, entrega-continua, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas, multi-tenancy]
---
# Testes em produção

## Conceitos

**Teste em produção** é qualquer verificação que exercita o sistema implantado no ambiente que atende usuários reais, usando as dependências, os dados, a configuração e a escala reais. Não substitui o teste antes da implantação. Complementa-o para as classes de defeito que só o ambiente real expõe.

**Por que pré-produção não basta.** Produção é a combinação de infraestrutura, versões de componentes, configuração, tráfego, tempo e operadores humanos. Nenhum ambiente de homologação reproduz essa combinação. Além disso, cada implantação é um evento único (artefato + estado do ambiente + momento): o teste que passou descreve um sistema que já mudou. Mesmo a produção nunca é hermética: lançamentos graduais fazem coexistir versões e configurações que nenhuma revisão do repositório descreve sozinha.

**Classes de defeito que tendem a aparecer só em produção:**

- Condições de corrida e ordenação, que dependem de concorrência e latência reais.
- Interações entre retentativas, recuo exponencial e tempos-limite de clientes e serviços.
- Rebanho trovejante, vizinho barulhento, acúmulo em filas, comportamento de cache sob padrão real de acertos e erros.
- Cauda longa de entradas: dados históricos malformados, volumes e formas de payload que nenhum gerador de teste produz.
- Defeitos dependentes de tempo: virada de hora, dia, mês, expiração de certificados e credenciais, tarefas agendadas.
- Defeitos de longa duração: vazamento de memória, esgotamento gradual de recursos.
- Discrepâncias de configuração e de versão entre componentes que liberam em cadências distintas.
- Falhas de inicialização, reinício e substituição de instâncias.
- Comportamento de integrações externas reais (limites de taxa, latência, respostas fora do contrato).

**Taxonomia por fase.** Organize as técnicas por quando ocorrem em relação à exposição de usuários:

| Fase | Exposição de usuários | Técnicas (neste tópico) |
|---|---|---|
| Implantado, sem tráfego de usuários | Nenhuma | Smoke test pós-implantação, teste de configuração, verificação de integração, sondas, espelhamento, reprodução |
| Liberação gradual | Fração pequena e crescente | Observação de coorte exposta (mecanismo em [Entrega contínua](../entrega-continua/)) |
| Já liberado | Todos ou parte | Sondas sintéticas contínuas, execução paralela com comparação, conta de teste, observação de indicadores de negócio |

**Sonda (monitoramento sintético, semântico).** Subconjunto de testes automatizados executado em intervalos regulares contra produção, com resultados enviados ao sistema de monitoramento, que alerta na falha. Detecta requisitos de negócio quebrados, não apenas processos fora do ar. Move o foco de prevenir falhas (tempo médio entre falhas) para recuperar-se rápido (tempo médio de recuperação).

**Transação sintética.** Operação de negócio completa disparada pela sonda (cadastrar, pagar, consultar) cujo estado final é verificado. Em processamento em lote ou assíncrono, injeta-se uma entrada sintética e verifica-se o estado final: registro, mensagem na fila, arquivo.

**Espelhamento (shadowing, tráfego-sombra).** Cópia de requisições reais para uma segunda implantação, fora do caminho crítico, sem esperar resposta e descartando-a. O usuário nunca vê o resultado da cópia.

**Reprodução (replay).** Requisições reais capturadas e reenviadas depois a uma implantação, para depuração ou regressão. Compartilha os riscos do espelhamento, com o agravante de dados que envelheceram.

**Comparação lado a lado (tap compare, execução paralela).** Executa-se a implementação atual (controle) e a nova (candidata) para a mesma entrada. O chamador recebe sempre o resultado do controle. Divergências de valor, de erro e de duração são registradas e investigadas. Em nível de serviço, compara-se resposta espelhada com resposta real. Em nível de código, executam-se os dois caminhos no mesmo processo.

**Lançamento escuro (dark launch).** A lógica nova roda no fluxo real para usuários reais sem que eles vejam o resultado, para medir carga e desempenho antes da exposição. A execução paralela é uma variante.

**Raio de impacto.** Conjunto de usuários, dados e dependências que um teste ou uma mudança pode afetar. Toda técnica deste tópico existe para manter esse raio pequeno e conhecido.

**O que este tópico não cobre.** Mecanismo de sinalizadores de funcionalidade, canário e blue/green, e rollback: [Entrega contínua](../entrega-continua/). Experimentação de produto e testes A/B: [Produto, UX e processo](../produto-ux-e-processo/). Engenharia do caos: [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Alertas, objetivos de nível de serviço e depuração em produção: [Observabilidade e operação](../observabilidade-e-operacao/). Carga e desempenho em geral: [Testes de carga e de desempenho](./21-testes-de-carga.md).

## Regras

1. **DEVE** tratar testes em produção como complemento, nunca substituto, dos testes antes da implantação. Porque: sem uma base de testes automatizados e implantação rápida, defeitos custam mais e a correção em produção introduz novas quebras.
2. **DEVE** garantir, antes de qualquer teste em produção, três pré-requisitos: observabilidade que distingue tráfego de teste do real, capacidade de reverter rápido e limitação do raio de impacto. Porque: sem eles o teste é apenas um incidente em potencial.
3. **DEVE** executar um smoke test pós-implantação automatizado, curto e não destrutivo, que bloqueie a promoção ou dispare a reversão quando falhar. Porque: confirma que o artefato certo subiu com a configuração certa antes de receber tráfego.
4. **DEVE** marcar todo tráfego, conta e dado de teste de forma inequívoca e propagá-la a todos os serviços a jusante (metadado de requisição, prefixo de identificador, atributo do tenant). A marca **DEVE** nascer na borda, da identidade autenticada da conta de teste (lista fechada): a borda remove qualquer marca vinda de fora (ver [monitoramento sintético](../observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta.md), regra 8). Porque: sem marca, nada pode ser excluído de métricas, cobranças, notificações e analítica; e marca aceita do cliente deixa qualquer um fugir da cobrança.
5. **DEVE** fazer cada componente que respeita a marca de teste suprimir efeitos de negócio: cobrança, comissões, notificações a clientes, e-mails, mensagens, eventos para parceiros e analítica de produto. Porque: o dano real de teste em produção vem dos efeitos colaterais, não da carga.
6. **DEVE** neutralizar efeitos externos irreversíveis por padrão (pagamento, envio de mensagem, ordem a parceiro, emissão de documento fiscal): usar ambiente de teste do provedor quando existir, valor simbólico reembolsável com reversão automática, ou parar antes da chamada irreversível e verificar o payload que seria enviado. Porque: o que saiu do sistema não volta com rollback.
7. **DEVE** restringir espelhamento e reprodução a operações idempotentes ou sem efeito de escrita, e bloquear a escrita no último ponto possível do alvo (descarte da escrita, banco isolado, dublê da dependência com estado). Porque: requisição duplicada com escrita real corrompe dados ou duplica efeitos.
8. **DEVE** fazer o alvo espelhado ou reproduzido ser identificável como sombra (cabeçalho ou sufixo de host) e impedir que suas respostas cheguem ao usuário. Porque: sombra que responde ao usuário é uma implantação sem teste.
9. **DEVE** garantir que o candidato de uma execução paralela nunca altere o resultado entregue nem lance erro ao chamador. Exceção do controle é repassada. Exceção do candidato é registrada e engolida. Porque: o experimento não pode criar falha nova.
10. **DEVE** limitar execução paralela a leituras, ou a escritas sem efeito externo executadas contra cópia isolada. Porque: o candidato que escreve, invalida cache ou notifica contamina produção.
11. **DEVE** definir, antes de iniciar, critérios objetivos de interrupção (limiares de erro, latência, divergência, consumo de orçamento de erro) e uma ação automática (pausar, desligar, reverter). Porque: critério decidido durante o incidente chega tarde e enviesado.
12. **DEVE** comparar a coorte exposta contra uma coorte de controle simultânea, e não contra o período anterior. Porque: variações de tráfego (dia da semana, horário) mascaram ou imitam regressões.
13. **DEVE** medir indicadores atribuíveis ao comportamento do usuário (taxa de erro, latência, conclusão de transações de negócio) em vez de métricas de recurso de máquina. Porque: recursos de máquina são ruidosos e sofrem influência externa.
14. **DEVE** isolar dados de teste por tenant, conta ou partição dedicados, com ciclo de vida e limpeza definidos, e com permissões mínimas. Porque: dados de teste misturados a dados reais poluem relatórios e viram risco de privacidade.
15. **DEVE** impedir que a conta de teste enxergue dados reais de clientes. Tráfego real pode alimentar sombra e candidato enquanto ficar dentro da fronteira de produção, com os mesmos controles de acesso; toda captura persistida, registro de divergência ou cópia que saia dessa fronteira é mascarada na captura, continua dado pessoal e segue [dados de produção fora de produção](../ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao.md). Porque: tráfego capturado carrega dados pessoais sujeitos a conformidade.
16. **DEVE** respeitar conformidade: finalidade de uso dos dados, retenção, mascaramento de dados pessoais e de pagamento em capturas, trilhas de auditoria, e consentimento quando o teste expõe funcionalidade a usuários reais. Porque: o ambiente real não suspende obrigações legais.
17. **DEVE** restringir o autor dos testes a serviços sob seu controle direto e ativo, e registrar quem iniciou cada teste. Porque: testar sistemas de terceiros em produção transfere o risco a quem não consentiu.
18. **DEVERIA** executar sondas sintéticas de forma contínua, em intervalo fixo, por jornada crítica de negócio, com alerta ligado a falha sustentada, e não a falha isolada, e também à ausência de resultados. Porque: reduz falso positivo, dá detecção antes que o usuário reclame, e sonda muda parece saudável.
19. **DEVERIA** executar sondas a partir de mais de uma localização e passando pelo caminho completo do usuário (borda, autenticação, dependências). Porque: falhas de rota, DNS e certificado só aparecem de fora.
20. **DEVERIA** reaproveitar testes de aceitação e de contrato existentes como sondas, com dados e asserções adequados a produção. Porque: evita manter duas suítes.
21. **DEVERIA** dar a cada execução de sonda uma conta própria, de identificação reconhecível, ou reiniciar o estado de uma conta compartilhada no início de cada execução. Porque: conta compartilhada impede execuções concorrentes, e conta sem reinício acumula estado e produz falso resultado.
22. **DEVERIA** expor tráfego de teste a verificação de saúde ponta a ponta (jornada completa) e não só a verificação superficial de processo vivo. Porque: processo vivo não prova que o negócio funciona.
23. **DEVERIA** amostrar espelhamento e execução paralela por percentual configurável e aumentar gradualmente. Porque: duplicar carga e executar dois caminhos tem custo e pode degradar o fluxo real.
24. **DEVERIA** remover o experimento ou o espelhamento quando a confiança for suficiente. Porque: execução paralela permanente é custo e risco permanentes.
25. **DEVERIA** registrar, em toda divergência, a entrada (mascarada), o resultado de cada lado, a ordem de execução e as durações. Porque: sem contexto a divergência não é depurável.
26. **DEVERIA** randomizar a ordem de execução de controle e candidato em execução paralela. Porque: expõe defeitos que dependem de ordem.
27. **DEVERIA** gerar testes de regressão a partir de defeitos de primeira ordem (que crescem linearmente com o tráfego) encontrados em produção. Porque: o que se descobre uma vez em produção deve ser pego antes da próxima.
28. **DEVERIA** manter testes de configuração que comparam a configuração implantada com a versionada e relatam diferenças. Porque: o atraso da produção em relação ao repositório é fonte de defeito.
29. **DEVERIA** usar sondas como portão de liberação: nova versão só entra em serviço quando as sondas passam. Porque: impede que uma versão defeituosa receba tráfego.
30. **DEVERIA** monitorar toda combinação de versões em uso em cada interface entre serviços e bloquear combinações problemáticas. Porque: frontends e backends liberam em cadências distintas.
31. **DEVERIA** limitar o conjunto de sinais observados a poucos indicadores de alto valor (da ordem de 3 a 10 por teste). Porque: excesso de sinais gera alerta ruidoso, que é desligado ou ignorado.
32. **EVITAR** usar produção como único ambiente de verificação de um comportamento. Porque: não estabelece se o sistema está correto, apenas observa o que acontece.
33. **EVITAR** substituir testes por monitoramento antes de a suíte e a implantação automática serem confiáveis. Porque: aumenta o custo do defeito em produção.
34. **EVITAR** mudanças de configuração ou de dados de teste aplicadas ao ambiente inteiro de uma só vez. Porque: o raio de impacto passa a ser todos os usuários.
35. **EVITAR** mecanismos de emergência que pulam os testes de liberação sem registrar depois o resultado dos testes ignorados. Porque: o erro permanece escondido até afetar usuários.
36. **EVITAR** usar técnicas estatísticas não repetíveis (injeção aleatória de entradas, experimentos de falha) como prova de correção. Porque: repetir a execução não demonstra que a correção funcionou.
37. **EVITAR** ferramentas que agem sobre produção sem barreiras (por exemplo, réplica de risco mantida fora de serviço até verificada). Porque: a ferramenta de teste não pode ser o vetor do incidente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Acabou de implantar uma versão | Smoke test não destrutivo + verificação de configuração antes de abrir tráfego; promova só se passar | Sem automação de promoção, bloqueie manualmente a abertura de tráfego |
| Precisa saber se uma jornada de negócio funciona agora | Sonda sintética contínua com conta de teste marcada | Se a jornada tem efeito externo irreversível, sonda para antes dele ou usa ambiente de teste do provedor |
| Mudança é leitura, sem efeito colateral | Espelhamento do tráfego real para a nova versão, com comparação de respostas | Sem comparação possível, observe só erro e latência |
| Mudança envolve escrita | Espelhe com a escrita bloqueada no último ponto, ou aponte a sombra para armazenamento isolado | Não espelhe; use sonda sintética com conta de teste e coorte exposta pequena |
| Substitui uma implementação por outra com mesmo contrato (migração, reescrita, novo motor) | Execução paralela com controle/candidato, só leitura, amostragem crescente | Se não é só leitura, rode o candidato contra cópia isolada ou comparação offline com tráfego capturado |
| Quer reproduzir um defeito ou carga | Reprodução de tráfego capturado e mascarado contra ambiente isolado de produção | Se os dados envelheceram a ponto de invalidar a captura, gere tráfego sintético com a mesma forma |
| Dados de teste precisam persistir em produção | Tenant ou partição de teste dedicados, marcados e com limpeza automática | Dado marcado no mesmo esquema só com exclusão obrigatória em todas as consultas de negócio |
| Teste toca pagamento, mensagem, integração externa | Modo de teste do provedor; senão valor simbólico com reversão; senão interrompa antes da chamada | Não execute em produção; cubra com teste de contrato ([Testes de contrato](./10-testes-de-contrato.md)) |
| Teste exige usuários reais (comportamento, volume, cauda longa) | Exposição gradual com critérios de parada ([Entrega contínua](../entrega-continua/)) | Mantenha em dark launch até haver confiança |
| Sistema é de alto risco de dano (saúde, finanças, segurança) | Mais verificação antes da implantação; testes em produção restritos a sondas não destrutivas e comparação em sombra | Em produtos de baixo risco, desloque mais verificação para produção, mantendo as salvaguardas |
| Sondas falham sozinhas e de forma intermitente | Trate como defeito da sonda: estabilize antes de alertar | Se a falha é real, abra incidente e reverta |
| Sinal da coorte exposta diverge do controle | Pause, reverta ou escale para humano, conforme critério pré-definido | Sinal similar nos dois: continue, mas confira também o objetivo absoluto de nível de serviço |

> Nota (posição minoritária): parte da prática popular defende que, a partir de certo ponto, o investimento em pré-produção rende cada vez menos e deve ir para observabilidade e resiliência pós-implantação, e que "testar em produção" é inevitável porque cada implantação e cada usuário já são um teste. A posição dominante em fontes de engenharia de confiabilidade e de entrega contínua é mais conservadora: produção complementa a suíte automatizada, e substituí-la cedo aumenta o custo de defeitos. Este tópico adota a posição dominante e registra a minoritária como justificativa para investir em observabilidade e limitação do raio de impacto.

> Nota (posição minoritária): fontes divergem quanto ao espelhamento de escrita. A recomendação dominante é restringi-lo a operações idempotentes ou com a parte com estado dublada. Há abordagens de marcar requisições como teste e fazer o banco reconhecê-las, mas questões como poluição de cache e leitura de escritas de teste permanecem em aberto. Na dúvida, não espelhe escrita.

## Checklist

**Ao planejar**

- [ ] Listei as classes de defeito que só produção expõe e que esta verificação cobre (concorrência, cauda longa, configuração, tempo, integrações).
- [ ] Defini a técnica (smoke, sonda, espelhamento, reprodução, execução paralela, conta de teste) pela fase e pelo tipo de operação (leitura, escrita, efeito externo).
- [ ] Defini o raio de impacto máximo: quem, quantos, quais dados, quais dependências.
- [ ] Defini os critérios de interrupção, os indicadores e a ação automática antes de começar.
- [ ] Defini como o tráfego de teste é marcado e como cada componente a jusante o trata (métricas, cobrança, notificações, analítica, relatórios).
- [ ] Mapeei os efeitos externos irreversíveis e escolhi a neutralização para cada um.
- [ ] Defini onde ficam os dados de teste, quem os acessa, por quanto tempo existem e como são limpos.
- [ ] Verifiquei requisitos de conformidade: dados pessoais em capturas, retenção, consentimento, trilha de auditoria.
- [ ] Confirmei que a reversão é rápida e testada e que há observabilidade para separar teste de tráfego real.
- [ ] Defini o responsável por observar o teste e por acionar a parada.

**Ao revisar**

- [ ] A sonda não deixa resíduo (conta, pedido, registro) fora da partição de teste e não depende de estado deixado pela execução anterior.
- [ ] Nenhuma métrica de negócio, cobrança, comissão, notificação ou relatório inclui dados de teste.
- [ ] O espelhamento ou a reprodução não alcança escrita real nem efeitos externos, e as respostas da sombra não chegam ao usuário.
- [ ] O candidato da execução paralela não altera o resultado entregue nem lança erro ao chamador.
- [ ] Capturas de tráfego e registros de divergência estão mascarados, com retenção definida, e a sombra que recebe dado real tem os controles de produção.
- [ ] A coorte exposta é comparada a controle simultâneo, e o objetivo absoluto de nível de serviço também é checado.
- [ ] Os critérios de interrupção estão automatizados e foram exercitados.
- [ ] A sonda emite resultado também quando falha ou estoura o prazo, e a falta de resultados alerta.
- [ ] Alertas da sonda têm limiar sustentado e dono.
- [ ] Defeitos achados em produção geraram teste de regressão antes da implantação.
- [ ] Experimento e espelhamento têm data ou condição de remoção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Testamos em produção" porque não há homologação nem testes automatizados | Construir a base de testes e a implantação automatizada antes; produção só complementa |
| Receita, conversões ou usuários ativos oscilam no ritmo das sondas | Excluir tráfego marcado de métricas, cobrança e analítica; propagar a marca a jusante |
| Contas de teste enviam e-mails, SMS ou notificações a pessoas reais | Suprimir canais externos para tenants marcados; usar destinatários de teste controlados |
| Espelhamento duplica pedidos, pagamentos ou registros | Bloquear escrita no alvo, restringir a requisições idempotentes, identificar sombra |
| Candidato de execução paralela escreve em banco compartilhado ou invalida cache | Restringir a leituras; para escrita, usar cópia isolada |
| Divergência é encontrada, mas ninguém sabe a causa | Registrar entrada mascarada, resultado dos dois lados, ordem e duração |
| Uma conta de teste compartilhada com estado acumulado, execuções que se atropelam | Conta por execução com prefixo reconhecível, ou reinício de estado antes de cada execução |
| Sonda só verifica "responde 200" | Verificar estado final da transação de negócio (registro, mensagem, arquivo) |
| Sonda alerta a cada falha isolada e é silenciada | Limiar sustentado, estabilizar a sonda, tratar flaky como defeito |
| Sonda quebra (credencial expirada, borda fora) e o painel continua verde | Emitir o resultado no bloco que sempre executa, com FALHA por padrão, e alertar por ausência de dados |
| Canário comparado a "ontem" | Comparar com coorte de controle simultânea |
| Agregado do serviço esconde canário falhando | Quebrar métricas por coorte exposta e controle |
| Janela de agregação maior que a duração do teste | Janela menor ou igual à duração da exposição |
| Critério de parada decidido durante o incidente | Critérios e ação automática definidos antes |
| Captura de tráfego com dados pessoais armazenada sem prazo | Mascarar na captura, definir retenção e acesso, auditoria |
| Dados de teste aparecem em relatórios regulatórios ou financeiros | Partição ou tenant dedicado, exclusão obrigatória em consultas de negócio |
| Mecanismo de emergência pula testes de liberação sem registro | Manter os testes rodando e anotar depois as falhas |
| Teste ainda em curso durante rollout, resultado atribuído à versão errada | Fixar a versão sob teste e não sobrepor rollouts à verificação |
| Execução paralela ou espelhamento permanecem por meses | Definir condição de remoção, remover ao atingir confiança |
| Sondas e monitoramento quebram a cada mudança de interface por falta de coordenação de versões | Monitorar combinações de versões e bloquear as problemáticas |

## Exemplo agnóstico

Sonda sintética de jornada "criar pedido" com marca de teste, tenant isolado e neutralização de efeitos externos.

```text
# Configuração da sonda (executada a cada 5 min, por região)
probe criar_pedido:
  tenant        = "sintetico"                    # partição dedicada, sem dados reais
  conta         = "sonda-" + run_id             # conta por execução, prefixo reconhecível
  credencial    = da conta sintética            # a borda põe "x-trafego: teste" para contas da lista fechada
  cabecalho     = { "x-run": run_id }           # "x-trafego" enviado pelo cliente é removido na borda
  timeout_total = 20s

procedimento executar(probe):
  resultado = FALHA; pedido = nulo                            # sucesso só se tudo abaixo passar
  tentar (até timeout_total):
    sessao  = autenticar(probe.conta)                         # caminho completo, incluindo borda
    pedido  = POST /pedidos { item: "item-sintetico", qtd: 1,
                              pagamento: "meio-de-teste" }    # provedor em modo de teste
    esperar pedido.status == "CONFIRMADO" dentro de 10s
    esperar evento com run_id em "eventos-pedido" dentro de 5s   # estado final, não só HTTP 200
    esperar registro "notificação suprimida" com run_id dentro de 5s
    verificar nenhum e-mail/SMS emitido com run_id            # só depois do sinal de que o envio foi decidido
    resultado = SUCESSO
  finalmente:                                                 # roda com exceção e com prazo estourado
    emitir metrica(probe, duracao, resultado)                 # rótulo trafego=teste; antes da limpeza
    se pedido != nulo:
      tentar DELETE /pedidos/{pedido.id}; se falhar: emitir metrica(probe, "limpeza_falhou")
    # POST sem resposta pode ter criado o pedido: o coletor por TTL do tenant remove

# Regra de alerta (pertence à observabilidade; aqui, só o contrato)
alerta se: falhas >= 3 em 4 execuções consecutivas, em >= 2 regiões
        ou nenhuma execução registrada em 2 intervalos (10 min)     # a própria sonda morreu

# Em todo serviço a jusante (dentro do perímetro; suprimir cobrança confere também a conta):
se requisicao.cabecalho["x-trafego"] == "teste":
    nao_contar_em(metricas_de_negocio, analitica, cobranca, comissao)
    nao_enviar(email, sms, push, webhook_parceiro)
    chamar_integracao_externa_em_modo_de_teste_ou_simular()
```

Execução paralela de leitura (controle e candidato), com sombra segura.

```text
procedimento consultar(entrada):
  se amostra(percentual = P):                       # P pequeno, aumenta aos poucos
    ordem = aleatoria(["controle", "candidato"])
    para lado em ordem:
      resultado[lado], duracao[lado], erro[lado] = executar_isolado(lado, entrada)
    se erro["candidato"]: registrar(erro)           # nunca propaga
    se resultado["controle"] != resultado["candidato"] ou erro difere:
        publicar_divergencia(mascarar(entrada), resultado, duracao, ordem)
    se erro["controle"]: propagar(erro["controle"])
    retornar resultado["controle"]                  # usuário só vê o controle
  senão:
    retornar controle(entrada)

# Candidato roda com credencial somente leitura; escrita, cache e notificação são proibidos.
# Critério de parada: taxa de divergência > X% ou aumento de latência do fluxo > Y% ⇒ P = 0.
```

Espelhamento de tráfego com escrita bloqueada na sombra.

```text
roteador:
  principal  = versao_atual
  sombra     = versao_nova                   # recebe copia, nao responde ao usuario
  copiar(p = 5%) requisicoes de leitura para sombra, fire-and-forget,
      acrescentando host += "-sombra" e cabecalho "x-trafego: sombra"
  descartar respostas da sombra
  se requisicao.metodo muda estado: nao copiar

sombra (na entrada do repositório de dados):
  se cabecalho "x-trafego" == "sombra":
      operacao_de_escrita => descartar e retornar sucesso simulado
```

## Referências

**Livros**

- Betsy Beyer et al. (eds.), *Site Reliability Engineering: How Google Runs Production Systems*, cap. 17 "Testing for Reliability" (testes de produção, testes de configuração, canário, sondas, riscos de testar em produção) — https://sre.google/sre-book/testing-reliability/ — embasa: definição de testes de produção, sondas como portão de liberação, risco de rollouts sobrepostos, variação de versões, canário como aceitação estruturada.
- Betsy Beyer et al. (eds.), *Site Reliability Engineering: How Google Runs Production Systems*, sumário (capítulos de monitoramento, engenharia de liberação e testes de confiabilidade) — https://sre.google/sre-book/table-of-contents/ — embasa: relação da prática com monitoramento e engenharia de liberação.
- Betsy Beyer et al. (eds.), *The Site Reliability Workbook*, cap. 16 "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: tamanho e duração da coorte, seleção de métricas, comparação com controle simultâneo, armadilhas de isolamento e de tráfego espelhado em sistemas com estado.

**Artigos/papers**

- Scientist, artigo de engenharia que descreve a execução paralela de controle e candidato em produção (GitHub Engineering) — https://blog.github.com/developer-skills/application-development/scientist/ — embasa: execução de controle/candidato, tratamento de exceções, ordem aleatória, amostragem, restrição a leituras.

**Blogs**

- Rouan Wilsenach, "QA in Production", martinfowler.com — https://martinfowler.com/articles/qa-in-production.html — embasa: indicadores críticos de negócio, logs e métricas estruturados, riscos (fadiga de alertas, privacidade), pré-requisitos (testes automatizados, entrega contínua), anti-padrão de testar só em produção.
- Martin Fowler, "SyntheticMonitoring" — https://martinfowler.com/bliki/SyntheticMonitoring.html — embasa: definição de monitoramento sintético, jornada em intervalo regular, cuidados com analítica, conta por execução e marcação por cabeçalho.
- Martin Fowler, "DarkLaunching" — https://martinfowler.com/bliki/DarkLaunching.html — embasa: lançamento escuro, execução paralela, desligamento por sinalizador, risco de desempenho.
- Charity Majors, "I test in prod", Increment — https://increment.com/testing/i-test-in-production/ — embasa: insuficiência de pré-produção, classes de defeito só de produção, pré-requisitos de observabilidade e propriedade, limitação do raio de impacto.
- Notas de leitura sobre "Testing in Production, the safe way" de Cindy Sridharan (o texto original não pôde ser aberto; HTTP 403) — https://alex-ii.github.io/notes/2018/07/21/testing_in_production.html — embasa: taxonomia por fase, espelhamento, tap compare, tratamento de escritas, salvaguardas. Posição confirmada por outras fontes abertas (SRE e Scientist).
- Honeycomb, "Testing in production" — https://www.honeycomb.io/blog/testing-in-production — embasa: falhas que só aparecem em produção, salvaguardas (canário automatizado, reversão rápida, limitação do raio de impacto).

**Sites/guias de referência**

- Documentação de espelhamento de tráfego de uma malha de serviços (Istio) — https://istio.io/latest/docs/tasks/traffic-management/mirroring/ — embasa: cópia fora do caminho crítico, fire-and-forget, descarte da resposta, sufixo de host para sombra, controle por percentual.
