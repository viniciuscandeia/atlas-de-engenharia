---
assunto: resiliencia-e-tolerancia-a-falhas
topico: recuperacao-de-desastre-rto-e-rpo
resumo: Como planejar, dimensionar, documentar e comprovar a volta do serviço após perda grave de infraestrutura ou de dados, a partir de objetivos de tempo (RTO) e de ponto (RPO) derivados do impacto no negócio.
quando_ler: ao definir objetivos de recuperação de um sistema, escolher a estratégia de reserva ou cópia, escrever o plano de desastre ou planejar exercícios de recuperação
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Recuperação de desastre, RTO e RPO

## Conceitos

**Desastre** é um evento que torna o serviço, ou os dados dele, indisponível ou perdido por um período e em uma extensão que as defesas de alta disponibilidade não absorvem. Exemplos: perda de um local físico ou lógico inteiro (zona, região, datacenter), corrupção lógica de dados, exclusão acidental ou maliciosa, ataque destrutivo (criptografia hostil, apagamento), perda de fornecedor ou de conta, falha de um componente compartilhado do qual tudo depende.

**Alta disponibilidade (HA) versus recuperação de desastre (DR).**

- HA mascara falhas de componentes dentro do domínio de falha previsto, de forma automática, com interrupção pequena ou nula. Ver [redundância e domínios de falha](./15-redundancia-e-dominios-de-falha.md) e [detecção de falhas e failover](./16-deteccao-de-falhas-e-failover.md).
- DR trata o caso em que a redundância foi excedida, correlacionada ou corrompida junto com o dado: aceita-se uma interrupção declarada e uma perda de dados limitada, e o objetivo é voltar a operar em um ambiente alternativo ou a partir de uma cópia independente.
- HA influencia RTO e RPO (um sistema multizona tem desastres menos frequentes de nível local), mas não os substitui. HA protege contra a falha do equipamento; DR protege contra a falha do que HA assume ser independente.

**RTO (objetivo de tempo de recuperação):** tempo máximo tolerado entre o início da interrupção (ou a declaração do desastre, conforme a convenção adotada e escrita) e o serviço voltar a operar no nível acordado.

**RPO (objetivo de ponto de recuperação):** janela máxima de dados que se aceita perder, medida como o tempo entre o último ponto recuperável e o momento do desastre. Em corrupção lógica, o ponto recuperável é anterior ao momento em que o problema começou, não ao momento em que foi descoberto.

**Tempo máximo tolerável de interrupção (MTD, ou janela de interrupção tolerável):** limite além do qual o impacto no negócio se torna inaceitável. RTO deve ser menor que o MTD, com folga para validação, retomada de operações e acúmulo de pendências.

**Objetivos são metas de projeto, não garantias.** Só valem o que o último exercício comprovou. Tempo e ponto realmente obtidos são o RTO e o RPO "reais"; os declarados são hipóteses até serem medidos.

**Custo cresce de forma não linear com a redução de RTO e RPO.** Reduzir de horas para minutos exige ambiente já montado, replicação contínua e automação; de minutos para quase zero exige operar em mais de um local ao mesmo tempo, com problemas de consistência de escrita ([arquitetura multi-região](./18-arquitetura-multi-regiao.md)).

**Replicação não é cópia de segurança.** Réplicas sincronizadas propagam depressa uma linha corrompida, um deploy defeituoso ou uma exclusão. Replicação protege contra perda de local; cópias pontuais, versionadas e isoladas protegem contra erro lógico. As duas coisas se complementam e nenhuma substitui a outra. A política de cópia, retenção e teste de restauração é tema de [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) e, para o banco, de [banco de dados](../banco-de-dados/INDICE.md); este tópico trata de como elas entram na estratégia de recuperação.

**Os quatro degraus de estratégia, do mais barato e lento ao mais caro e rápido:**

| Estratégia | O que existe no local de recuperação antes do desastre | O que é feito no desastre | RTO típico | RPO típico |
|---|---|---|---|---|
| Restauração a partir de cópia | Apenas cópias de dados, imagens e definição da infraestrutura | Reconstruir toda a infraestrutura e restaurar dados | Horas a dias | Intervalo entre cópias |
| Ambiente mínimo pré-montado (luz piloto) | Dados replicados continuamente e núcleo da infraestrutura (armazenamento) ligado; computação desligada ou não provisionada | Ligar e ampliar a computação, promover o armazenamento, redirecionar tráfego | Dezenas de minutos a horas | Segundos a minutos |
| Reserva morna | Cópia reduzida, funcional e sempre ligada de todo o sistema, atendendo tráfego em capacidade reduzida | Ampliar a capacidade e redirecionar tráfego | Minutos | Segundos a minutos |
| Operação em múltiplos locais (ativo-ativo) ou reserva quente | Capacidade plena em mais de um local, com ou sem tráfego dividido | Redistribuir tráfego (ativo-ativo não tem failover) | Perto de zero a minutos | Perto de zero |

Terminologia alternativa: frio, morno e quente descrevem o mesmo espectro pela prontidão do ambiente de reserva (frio: monta-se tudo depois; morno: há recursos e ferramentas, mas é preciso parar para recuperar; quente: recuperação com pouco ou nenhum impacto imediato).

**Plano de controle e plano de dados na recuperação.** Operações de configuração (provisionar, escalar, mudar roteamento) costumam ter menor disponibilidade que as operações que servem tráfego. Um plano que depende de provisionar capacidade durante o desastre depende do componente que pode estar degradado no mesmo evento. Ver [estabilidade estática e planos de controle e de dados](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).

**Cenários e o que cada um exige.**

| Cenário | Replicação resolve? | O que resolve |
|---|---|---|
| Perda de um local (zona, datacenter) | Sim | Redundância entre locais, DR para local mais distante |
| Perda de uma região inteira | Sim, se houver réplica em outra região | Reserva em outra região, dados replicados |
| Corrupção lógica (bug, migração errada) | Não: propaga o erro | Cópia pontual ou recuperação pontual; validação para detectar cedo |
| Exclusão acidental | Não: replica a exclusão | Exclusão reversível, versionamento, cópias em camadas |
| Ataque destrutivo ou conta comprometida | Não, se a replicação usa as mesmas credenciais | Cópia imutável em domínio administrativo separado |
| Perda de fornecedor ou conta | Não, se tudo está no mesmo fornecedor | Cópia de dados e definição de infraestrutura fora do fornecedor ou da conta |
| Perda de dependência compartilhada (identidade, DNS, entrega contínua) | Depende | Caminho alternativo testado para a dependência |

## Regras

1. **DEVE** derivar RTO e RPO de uma análise de impacto no negócio (BIA) feita por sistema ou por função de negócio, com custo da interrupção por unidade de tempo e custo da perda de dados por unidade de tempo, e não escolher valores "redondos" por convenção. Porque: o objetivo mede o que o negócio tolera; sem isso, o custo da estratégia não tem referência para ser justificado.
2. **DEVE** classificar os sistemas em níveis de criticidade (por exemplo 3 a 5 níveis) com RTO e RPO por nível, e atribuir cada sistema a um nível. Porque: aplicar o objetivo mais exigente a tudo é caro e impraticável; aplicar o mais frouxo a tudo derruba o que é essencial.
3. **DEVE** escolher a estratégia pelo par (RTO, RPO) e pelo custo, subindo um degrau apenas quando o degrau atual não cumpre o par. Porque: cada degrau multiplica custo e complexidade operacional.
4. **DEVE** tratar RPO e RTO separadamente: RPO decide o mecanismo de dados (frequência de cópia ou replicação contínua), RTO decide o estado do ambiente de reserva. Porque: são independentes e combinam de formas diferentes (um RPO de segundos com RTO de horas é legítimo).
5. **DEVE** manter, para cada sistema crítico, pelo menos uma cópia de dados independente da replicação: pontual, versionada, em domínio administrativo e de credenciais separado, e imutável ou protegida contra exclusão. Porque: replicação propaga corrupção, exclusão e ações de uma conta comprometida.
6. **DEVE** modelar o RPO real de corrupção lógica como a distância entre o momento do erro e o momento da descoberta, e não como a defasagem de replicação. Porque: o ponto de recuperação é anterior à contaminação, e erros silenciosos podem ter semanas.
7. **DEVE** definir os cenários de desastre cobertos e os explicitamente não cobertos para cada nível de criticidade, com a justificativa. Porque: um plano para "perda de local" não cobre exclusão acidental, e declarar cobertura que não existe gera falsa confiança.
8. **DEVE** mapear dependências do sistema (dados, identidade, rede, DNS, segredos, certificados, entrega contínua, observabilidade, fornecedores externos) e definir a ordem de recuperação em camadas. Porque: sistema que volta antes de suas dependências não funciona, e a dependência circular (a ferramenta de recuperação depende do que está caído) bloqueia a recuperação.
9. **DEVE** eliminar dependências circulares da recuperação: o acesso ao ambiente, o repositório do plano, as credenciais de emergência, a ferramenta de implantação e o canal de comunicação não podem depender do sistema que se está recuperando nem do local perdido. Porque: é o modo de falha mais comum na hora real.
10. **DEVE** definir a infraestrutura, a configuração e a implantação do ambiente de recuperação como código versionado e reproduzível, mantido em sincronia com a produção. Porque: reconstrução manual consome o RTO e diverge da produção. Ver [infraestrutura e runtime](../infraestrutura-e-runtime/).
11. **DEVE** reservar capacidade e cotas no local de recuperação (limites de recursos, licenças, imagens) compatíveis com o nível de tráfego esperado, ou aceitar e documentar a degradação. Porque: no desastre, muitos clientes disputam a mesma capacidade, e cota baixa invalida o RTO.
12. **DEVERIA** preferir, no momento do failover, apenas operações de alto nível de disponibilidade (operações de dados) a operações de configuração, e restaurar cópias periodicamente em ambiente vivo, de modo que haja um armazenamento operável mesmo sem poder restaurar durante o desastre. Porque: operações de configuração podem estar indisponíveis no mesmo evento.
13. **DEVERIA** manter o disparo do failover como decisão humana sobre passos automatizados ("apertar um botão") quando o failover tem custo (perda de dados, falsos positivos). Porque: failover automático por alarme em caso de falso positivo gera perda e indisponibilidade evitáveis. Ver [detecção de falhas e failover](./16-deteccao-de-falhas-e-failover.md).
14. **DEVE** documentar o plano de recuperação em passos concretos e inequívocos, com responsável, pré-condição, comando ou ação exata, resultado esperado e critério de verificação por passo. Porque: sob pressão, instruções vagas são interpretadas de formas diferentes.
15. **DEVE** incluir no plano: critérios de declaração e de quem declara, papéis, canais de comunicação alternativos, lista de contatos, ordem de recuperação, passos de recuperação de dados e de serviços, verificação de integridade, retorno ao local original (failback) e encerramento. Porque: o plano precisa ser executável por quem não o escreveu.
16. **DEVE** guardar o plano e seus anexos em local acessível durante o desastre (cópia impressa ou fora da infraestrutura afetada), com versão e data de revisão. Porque: um plano indisponível no desastre equivale a não ter plano.
17. **DEVE** exercitar a recuperação regularmente, de ponta a ponta, medir o RTO e o RPO obtidos e comparar com os declarados; divergência abre ação corretiva com prazo. Porque: só o caminho exercitado funciona, e capacidade, dados e dependências mudam desde o último teste.
18. **DEVE** escalonar os exercícios em ordem crescente de risco e de realismo: revisão do plano, simulação em mesa, restauração em ambiente isolado, failover de um sistema não crítico, failover real planejado de sistemas críticos, desastre surpresa. Porque: confiança e correção do plano crescem juntas, e começar pelo mais arriscado sem preparação causa o próprio incidente.
19. **DEVE** automatizar a verificação contínua dos pré-requisitos do plano (cópias completas e restauráveis, replicação dentro do RPO, capacidade, cotas, acesso). Porque: degradações silenciosas entre exercícios invalidam o plano.
20. **DEVE** revisar RTO, RPO, nível de criticidade e plano após mudança relevante de arquitetura, dependência, volume de dados ou impacto no negócio, e após cada exercício e incidente real. Porque: os objetivos envelhecem com o sistema.
21. **DEVERIA** manter poucos caminhos de recuperação, bem exercitados, em vez de muitos específicos e raramente usados. Porque: o número de caminhos aumenta a superfície que ninguém testa.
22. **DEVERIA** definir o ponto de partida do RTO e do RPO no texto do objetivo (da falha, da detecção ou da declaração) e medir de forma coerente. Porque: tempo de detecção e de decisão podem dominar o total.
23. **EVITAR** declarar RTO e RPO sem exercício que os comprove. Porque: objetivo não medido é desejo.
24. **EVITAR** que um mesmo usuário ou credencial administre produção e cópias de segurança. Porque: um ataque ou erro com essa credencial destrói ambos.
25. **EVITAR** projetar a recuperação supondo que o desastre atinge uma única camada. Porque: desastres reais combinam local, dados e pessoas indisponíveis.
26. **EVITAR** que o ambiente de recuperação tenha controles de segurança, segregação de rede e permissões mais frouxos que os da produção. Porque: durante a recuperação o ambiente recebe dados reais e é alvo.
27. **DEVE** tratar os dados recuperados como dados de produção: registrar quem acessou as cópias e quem executou a recuperação. Porque: auditoria e conformidade seguem valendo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema tolera horas ou dias de interrupção e perda de dados do último intervalo de cópia | Restauração a partir de cópia, com definição da infraestrutura como código | Suba um degrau |
| O RPO é de segundos a minutos, mas o RTO tolera de dezenas de minutos a horas | Ambiente mínimo pré-montado com dados replicados continuamente e cópias pontuais | Reserva morna |
| O RTO é de minutos e o sistema tolera capacidade reduzida no início | Reserva morna com ampliação automatizada (ou capacidade suficiente para o tráfego inicial) | Capacidade plena ou ativo-ativo |
| O RTO deve ser perto de zero e o sistema aceita a complexidade de escrita em múltiplos locais | Operação em múltiplos locais com estratégia de escrita definida (escrita global, local ou particionada) | Reserva quente com failover automatizado e testado |
| A estratégia depende de ampliar a capacidade durante o desastre | Reservar capacidade suficiente para o tráfego inicial; ampliar depois | Aceitar a dependência e registrar o risco no plano |
| O cenário a cobrir é corrupção lógica, exclusão ou ataque | Cópias pontuais versionadas, imutáveis, em domínio separado; exclusão reversível; validação precoce | Replicação sozinha não atende; não declare cobertura |
| O local de recuperação precisa estar sob outro domínio de falha (conta, fornecedor, credenciais) | Separar administrativamente produção e recuperação, incluindo credenciais | Aceitar o risco de perda correlacionada e registrá-lo |
| O failover tem custo alto e o disparo automático pode errar | Failover com decisão humana e passos automatizados | Failover automático com critérios rigorosos e histerese |
| O sistema é ativo-ativo | Testar a perda de um local (o tráfego é redirecionado? os demais comportam a carga?) e testar cópia para desastre de dados | Trate como ativo-passivo e exercite o failover |
| O recurso é de baixa criticidade e compartilha dependência com crítico | Recuperar a dependência no nível do crítico | Separar a dependência |
| Há dados que não podem ser reconstruídos (origem única) | RPO mais exigente, cópia em mais de um domínio, testes de restauração mais frequentes | Dados reconstruíveis aceitam RPO maior |
| O sistema é muito grande para verificação integral | Pontos de confiança (dados imutáveis após certo tempo), cópias incrementais e particionamento para restaurar em paralelo | Verificação integral periódica |
| O tempo de detecção domina o RTO | Investir em detecção e em critério de declaração antes de investir em reserva mais cara | Reduzir só o tempo de recuperação |

> Nota (posição minoritária): parte da literatura de continuidade de negócios (normas e guias de contingência) trabalha com um intervalo de tempo adicional, o MTD, e com análise de impacto formal em várias dimensões; guias de nuvem tendem a simplificar tudo em RTO e RPO. Adote RTO e RPO como objetivos operacionais e use o MTD como teto de validação do RTO. Outra divergência: alguns guias tratam ativo-ativo como "sem failover" e dispensam exercício de failover; a posição dominante, adotada aqui, é que ele ainda exige exercício de perda de um local e de desastre de dados.

## Checklist

**Ao planejar**

- [ ] Os impactos de interrupção e de perda de dados foram estimados por função de negócio (BIA), com custo por unidade de tempo?
- [ ] Cada sistema tem nível de criticidade, RTO, RPO e cenários cobertos e não cobertos registrados?
- [ ] O ponto de partida da contagem do RTO e do RPO está definido?
- [ ] A estratégia escolhida cumpre o par (RTO, RPO) e o custo foi aprovado?
- [ ] Existe cópia independente da replicação (pontual, versionada, imutável, em domínio separado)?
- [ ] O mapa de dependências e a ordem de recuperação em camadas estão escritos?
- [ ] Nenhuma ferramenta, credencial, repositório ou canal da recuperação depende do que será recuperado?
- [ ] A infraestrutura do ambiente de recuperação é código versionado e sincronizado com a produção?
- [ ] Capacidade, cotas e licenças no local de recuperação foram reservadas ou a degradação foi aceita por escrito?
- [ ] O plano tem papéis, critérios de declaração, passos exatos, verificação, failback e encerramento?
- [ ] O plano está acessível durante o desastre?
- [ ] O calendário de exercícios está definido, com escalonamento de risco e responsável?

**Ao revisar**

- [ ] O último exercício mediu RTO e RPO reais e os comparou com os declarados?
- [ ] As ações corretivas dos exercícios e incidentes anteriores foram fechadas?
- [ ] A replicação está dentro do RPO e há alerta quando passa dele?
- [ ] As cópias são restauradas em teste automatizado e completam dentro do RTO?
- [ ] Mudanças de arquitetura, dados e dependências desde a última revisão foram refletidas no plano e nos objetivos?
- [ ] Credenciais de emergência e acesso alternativo foram verificados?
- [ ] O plano pode ser executado por alguém que não o escreveu?
- [ ] Os controles de segurança do ambiente de recuperação equivalem aos da produção?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| RTO e RPO iguais para todos os sistemas, ou valores sem BIA | Classificar por criticidade e derivar do impacto |
| "Temos réplica, logo temos DR" | Adicionar cópia pontual, versionada e imutável; cobrir corrupção e exclusão |
| Nenhum exercício de recuperação registrado nos últimos 12 meses | Calendarizar exercícios escalonados e medir tempos reais |
| Cópias existem, mas ninguém restaurou uma de ponta a ponta | Teste de restauração automatizado com verificação e medição de tempo |
| O plano está no sistema que caiu | Cópia fora da infraestrutura afetada, inclusive impressa |
| A ferramenta de implantação ou de identidade fica no local perdido | Caminho alternativo testado, fora do domínio de falha |
| Plano com frases como "restaurar o banco" sem comando, responsável ou verificação | Passos concretos, inequívocos, com critério de verificação |
| Ambiente de recuperação criado manualmente há meses, divergente da produção | Infraestrutura como código e reconstrução periódica |
| A recuperação exige ampliar capacidade, mas as cotas do local reserva são pequenas | Reservar capacidade e validar cotas periodicamente |
| O RTO declarado ignora detecção, decisão e comunicação | Contar o tempo desde o início do evento e medi-lo em exercício |
| Produção e cópias administradas pela mesma credencial | Separar domínios e credenciais; cópia imutável |
| O failover automático dispara por falso positivo | Decisão humana com passos automatizados, ou critérios com histerese |
| Dependências não mapeadas: o serviço sobe, mas falha por identidade, DNS ou segredo ausente | Mapa de dependências e ordem de recuperação, validados em exercício |
| Exercícios só cobrem perda de local, nunca corrupção ou exclusão | Incluir cenários de dados no calendário |
| Plano só conhecido por um autor | Treinar vários executores, rodízio de papéis nos exercícios |
| Exercício é "aprovado" sem ações corretivas | Todo exercício produz achados e ações com prazo |

## Exemplo agnóstico

Classificação e derivação de objetivos (pseudocódigo):

```
funcao derivar_objetivos(funcao_negocio):
    custo_hora_parado  = estimar_receita_perdida_e_multas_por_hora(funcao_negocio)
    custo_hora_de_dados = estimar_custo_de_reconstruir_ou_perder_uma_hora_de_dados(funcao_negocio)
    mtd = tempo_ate_impacto_inaceitavel(funcao_negocio)

    rto = escolher_rto(custo_hora_parado, mtd)   # rto < mtd, com folga para validacao e retomada
    rpo = escolher_rpo(custo_hora_de_dados)
    return {rto, rpo}

niveis = {
  N1: { rto: "15 min", rpo: "1 min",  estrategia: "multi-local ou reserva quente" },
  N2: { rto: "1 h",    rpo: "5 min",  estrategia: "reserva morna" },
  N3: { rto: "8 h",    rpo: "1 h",    estrategia: "ambiente minimo pre-montado" },
  N4: { rto: "3 dias", rpo: "24 h",   estrategia: "restauracao a partir de copia" }
}
```

Fichas por sistema e cenário:

```
sistema: pagamentos        nivel: N1
cenarios_cobertos:
  perda_de_local:        reserva quente + replicacao continua       rto 15m / rpo 1m
  corrupcao_logica:      copia pontual imutavel, dominio separado   rto 4h  / rpo 15m + tempo de detecção
                                                                    # 15m é a granularidade da cópia; meta de
                                                                    # detecção: 1h, por validação contínua de invariantes
  exclusao_acidental:    exclusao reversivel + versionamento        rto 1h  / rpo 0..15m
  conta_comprometida:    copia imutavel em outra conta              rto 8h  / rpo 1h
cenarios_nao_cobertos: [perda simultanea de ambos os fornecedores]  # registrado e aceito
dependencias_ordem: [identidade, rede e dns, segredos, dados, servicos base, aplicacao, filas, bordas]
```

Ordem de recuperação em camadas, com portões de verificação:

```
camadas = [
  C0: canal de comunicacao, acesso de emergencia, repositorio do plano,
  C1: identidade, rede, resolucao de nomes, segredos e certificados,
  C2: armazenamentos de dados (restaurar ou promover) + verificacao de integridade,
  C3: servicos base (mensageria, cache, configuracao),
  C4: servicos de negocio por criticidade (N1 antes de N4),
  C5: bordas (balanceamento, redirecionamento de trafego), retomada de filas e reconciliacao
]
para cada camada em camadas:
    executar(passos(camada))              # passos concretos, com responsavel
    se nao verificar(criterios(camada)):  # criterio objetivo, ex.: consulta de contagem e soma de controle
        parar_e_escalar()
    registrar(timestamp, camada, responsavel)
```

Exercício e medição:

```
exercicio:
  nivel_de_risco: restauracao_em_ambiente_isolado     # depois: failover de nao critico, failover real planejado, surpresa
  inicio = agora()                                    # ponto de partida do RTO definido no objetivo
  executar_plano(sem_ajuda_do_autor=true)
  rto_real = agora() - inicio
  rpo_real = inicio_do_evento - timestamp_do_ultimo_dado_recuperado
  comparar(rto_real, rto_declarado); comparar(rpo_real, rpo_declarado)
  registrar_achados(passos_ambiguos, dependencias_ocultas, cotas, acessos)
  abrir_acoes_corretivas(prazo)
  se rto_real > rto_declarado ou rpo_real > rpo_declarado:
      revisar_objetivo_ou_estrategia()
```

Verificação contínua entre exercícios:

```
continuo (intervalo <= rpo / 4): alerta se defasagem_de_replicacao > rpo * 0.5
diario:       restaurar_ultima_copia(ambiente_isolado); validar(contagens, somas_de_controle); medir(tempo)
semanal:      conferir cotas e capacidade reservadas no local de recuperacao
mensal:       conferir acesso de emergencia, contatos e versao do plano
```

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 26 "Data Integrity: What You Read Is What You Wrote" — https://sre.google/sre-book/data-integrity/ — embasa: replicação não substitui cópia de segurança, tipos de perda de dados (causa, escopo, taxa), defesa em camadas (exclusão reversível, cópias em camadas, validação precoce), necessidade de exercitar a recuperação de ponta a ponta, exemplos reais de restauração.

**Artigos/papers**

- (Nenhum artigo foi aberto de fato; a ACM Queue e o PDF do NIST SP 800-34 Rev. 1 não puderam ser lidos. Itens sugeridos pelo curador ficam fora desta lista por não terem sido abertos.)

**Blogs**

- Google Cloud Blog, "SRE principles in practice for business continuity" — https://cloud.google.com/blog/products/management-tools/sre-principles-in-practice-for-business-continuity/ — embasa: exercícios regulares coordenados de recuperação de desastre, começo por testes pequenos por serviço, "esperança não é estratégia", papéis e comunicação em incidentes, teste que revela pontos cegos.

**Sites/guias de referência**

- AWS, *Disaster Recovery of Workloads on AWS: Recovery in the Cloud* (whitepaper), "Disaster recovery options in the cloud" — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — embasa: quatro estratégias (backup e restauração, luz piloto, reserva morna, ativo-ativo), plano de controle versus plano de dados no failover, replicação não protege contra corrupção e exclusão, cópias entre contas, failover automático versus manual, estratégias de escrita em múltiplos locais.
- AWS, *Disaster Recovery of Workloads on AWS*, "Disaster recovery is different in the cloud" — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-is-different-in-the-cloud.html — embasa: HA em múltiplas zonas versus DR, tipos de desastre, cópia para outra região como forma barata de ampliar o escopo.
- AWS Well-Architected Framework, Reliability Pillar, REL13-BP03 "Test disaster recovery implementation to validate the implementation" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_dr_tested.html — embasa: testar regularmente o failover, caminho de recuperação raramente exercitado falha, poucos caminhos de recuperação, uso dos runbooks para registrar problemas.
- Google Cloud Architecture Center, "Disaster recovery planning guide" — https://docs.cloud.google.com/architecture/dr-scenarios-planning-guide — embasa: definições de RTO e RPO, derivação a partir de análise de impacto no negócio, padrões frio, morno e quente, conteúdo do plano (passos inequívocos, controles preventivos, entrega contínua, segurança e conformidade, dados recuperados como produção), dependências (acesso de usuários, caminho alternativo de acesso, licenças, logs) e testes.
