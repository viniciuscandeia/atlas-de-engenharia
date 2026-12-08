---
assunto: resiliencia-e-tolerancia-a-falhas
topico: estabilidade-estatica-e-planos-de-controle-e-de-dados
resumo: Projetar para que o plano de dados continue servindo com o último estado conhecido e a capacidade já provisionada, sem depender de reações (provisionar, reconfigurar, consultar o plano de controle) durante a falha.
quando_ler: ao separar administração de operação em um serviço, ao dimensionar capacidade para tolerar a perda de uma zona ou célula, ao projetar distribuição de configuração, ao desenhar partida a frio ou ao automatizar recuperação.
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo]
---
# Estabilidade estática e separação entre plano de controle e plano de dados

## Conceitos

**Plano de dados.** Componentes que executam a função principal do sistema no dia a dia: atender requisições, rotear pacotes, ler e gravar objetos, responder consultas. É deliberadamente simples, com poucas dependências, alto volume e meta de disponibilidade alta.

**Plano de controle.** Componentes que alteram o sistema: criar, ler, atualizar, apagar e listar recursos, aplicar configuração, implantar software, coletar métricas, orquestrar fluxos de trabalho com muitas etapas. É complexo, com lógica de negócio e muitas dependências; se uma etapa falha, a operação inteira falha. Estatisticamente, falhas amplas ocorrem mais no plano de controle do que no de dados.

**Assimetria de metas.** O plano de dados é mais crítico e mais volumoso; o plano de controle pode ter meta de disponibilidade menor. A separação só vale se essa assimetria for real: o plano de dados **continua funcionando quando o plano de controle está indisponível**. Quem usa o sistema fica sem poder mudar coisas, mas não fica sem serviço.

**Razão de escala.** Em geral a frota do plano de dados é ordens de grandeza maior que a do plano de controle (100x ou mais). Essa razão define quem consegue sobrecarregar quem: se a frota grande controla o ritmo das chamadas, ela pode derrubar a pequena (ver [03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).

**Estabilidade estática.** Propriedade de um sistema que continua operando corretamente diante da falha de uma dependência **usando o estado que já possui**, sem precisar reagir (criar infraestrutura, mudar roteamento, consultar o plano de controle). Pode parar de receber atualizações durante a falha, mas o comportamento existente permanece. A ideia é preparar-se para a falha antes dela acontecer, não recuperar depois.

Duas consequências concretas:

- **Último estado conhecido.** Cada nó do plano de dados mantém localmente a configuração, as rotas e os dados de decisão de que precisa. Se o plano de controle some, o nó segue com a última versão válida.
- **Capacidade pré-provisionada.** Para tolerar a perda de um domínio de falha (zona, célula, região), os domínios restantes já rodam com folga suficiente para absorver a carga. Não se conta com lançar capacidade nova durante a crise, pois isso depende do plano de controle e de recursos disponíveis exatamente quando todos os clientes disputam o mesmo estoque.

**Comportamento bimodal.** O sistema se comporta de um jeito no modo normal e de outro no modo de falha (por exemplo, "se uma zona cair, lançar instâncias em outra", "se o cache falhar, ler direto da origem", "se a chamada falhar, recarregar toda a configuração"). O código do modo de falha roda raramente, é pouco testado e costuma gerar carga extra justo quando o sistema está frágil. A estabilidade estática é o remédio: um único modo, sempre.

**Trabalho constante.** Padrão em que o sistema executa a mesma quantidade previsível de trabalho independentemente de carga, mudanças ou falhas: complexidade O(C) em vez de O(N). Propriedades: não escala para cima nem para baixo com o estresse; não tem modos; qualquer variação apenas *reduz* o trabalho sob estresse. Exemplo típico: em vez de transformar cada mudança de configuração em um evento de fluxo de trabalho, grava-se a configuração inteira em um artefato de tamanho fixo e todos os nós o recarregam por inteiro a cada ciclo, mudou ou não.

**Dependência circular e de inicialização.** Componente A precisa de B para iniciar e B precisa de A. Na operação normal, tudo já está de pé e a circularidade fica invisível; ela só aparece na partida a frio, quando se reconstrói o sistema do zero. Dependências ocultas típicas: relógio e certificados, resolução de nomes, identidade/autenticação, registro de artefatos, cofre de segredos, sistema de implantação, canal de comunicação de incidente.

**Automação de recuperação que amplifica o problema.** Automação escala o erro tão rápido quanto escala o trabalho. Em incidente, automação que reage a sintomas (reiniciar, repovoar cache, reprovisionar, apagar, redistribuir) pode virar o mecanismo sustentador de uma falha metaestável ou executar uma ação destrutiva com premissa errada.

**Relação com metaestabilidade.** Uma falha metaestável é um estado ruim que persiste mesmo após a remoção do gatilho, sustentado por um laço de realimentação (amplificação de trabalho, perda de eficiência). Modos de recuperação bimodais são fontes clássicas desse laço. Ver [03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md).

**Evacuação de zona (deslocamento zonal).** Retirar de forma deliberada o tráfego de uma zona de disponibilidade para as demais da mesma região, sem esperar que a zona "morra". É uma **mitigação temporária** para falha parcial ou cinza (energia, hardware, implantação ruim, perda de pacotes entre zonas), em que as verificações de saúde não retiram a zona sozinhas e a decisão costuma ser humana. É a aplicação operacional da estabilidade estática: só funciona se a capacidade das zonas restantes já existe (N-1) e se o gatilho não depende do plano de controle da região afetada. A evacuação de região inteira está em [arquitetura multirregião](./18-arquitetura-multi-regiao.md); a verificação de que a perda de zona é suportável, em [redundância e domínios de falha](./15-redundancia-e-dominios-de-falha.md). Limites: conexões já abertas continuam a chegar à zona evacuada até reconectarem, e o mecanismo só remove a zona do roteamento das camadas que o suportam.

## Regras

1. **DEVE** separar explicitamente plano de controle e plano de dados em componentes distintos, com escala, implantação e domínios de falha independentes. Porque: as metas de disponibilidade, o volume e a complexidade são diferentes, e acoplá-los faz o plano de dados herdar a fragilidade do de controle.
2. **DEVE** garantir que o plano de dados sirva requisições usando apenas estado local ou dependências de plano de dados; nenhuma chamada ao plano de controle no caminho de cada requisição. Porque: se o plano de controle cair, o serviço continua.
3. **DEVE** fazer o plano de dados reter o último estado válido (configuração, rotas, listas de decisão) e continuar operando com ele quando não consegue obter atualização, emitindo alarme em vez de falhar. Porque: "operar com informação possivelmente antiga" quase sempre é melhor que "parar".
4. **DEVE** definir, para cada dado em cache local no plano de dados, a política quando ele fica velho demais (idade máxima aceitável e o que fazer ao excedê-la: continuar, degradar ou recusar). Porque: reter indefinidamente estado de segurança (revogações, permissões) pode ser incorreto; é decisão consciente, não padrão acidental.
5. **DEVE** pré-provisionar capacidade para a perda do maior domínio de falha tolerado, de modo que a recuperação seja redirecionamento de tráfego e não criação de recursos. Porque: criar capacidade em crise depende do plano de controle, de cotas e de estoque disputado por todos.
6. **DEVE** calcular a folga pelo número de domínios: com N domínios iguais e tolerância à perda de 1, cada domínio opera no máximo a (N-1)/N da sua capacidade testada; com 3 domínios, cerca de 50% de excesso total e 66% de uso por domínio; com mais domínios, a folga cai. Porque: o custo da estabilidade estática diminui à medida que o número de domínios aumenta.
7. **DEVE** testar a capacidade de cada domínio sob carga (e não presumir), e testar a perda real de um domínio. Porque: capacidade nominal não testada é a premissa que falha primeiro.
8. **DEVERIA** distribuir configuração por trabalho constante: artefato completo, tamanho fixo (com espaços reservados até o máximo), recarga periódica integral, mesma ação com ou sem mudança. Porque: remove modos, backlog de eventos e a necessidade de lógica de recuperação; um ciclo falho é corrigido pelo próximo.
9. **DEVERIA** deixar a frota menor controlar o ritmo do trabalho ("inversão de escala"): o plano de controle empurra atualizações, ou o plano de dados lê de um intermediário de leitura barata e cacheável, em vez de milhares de nós chamarem um serviço pequeno sob demanda. Porque: a frota grande, em estado de correlação (reinício em massa, retentativas), esmaga a pequena.
10. **DEVE** usar jitter e backoff nas atualizações periódicas do plano de dados e fixar a frequência (não deixá-la crescer com falhas). Porque: sincronização de relógios e reinícios cria picos correlacionados. Ver [05](./05-retentativas-backoff-e-jitter.md).
11. **DEVE** aplicar load shedding no plano de controle para continuar progredindo sob carga inesperada. Porque: um plano de controle sobrecarregado que para de fazer progresso impede a recuperação. Ver [12](./12-load-shedding.md).
12. **EVITAR** comportamento que mude de modo ao detectar falha: recarregar configuração inteira por reação a timeout, permitir que clientes contornem o cache em falha, trocar de algoritmo de roteamento "em emergência". Porque: o modo de falha é o menos testado e gera carga inesperada em outro componente.
13. **EVITAR** depender do plano de controle durante a recuperação (reiniciar nós, reprovisionar, redefinir roteamento, mudar DNS por API em massa). Porque: a recuperação passa a depender do componente com menor disponibilidade, justamente quando ele está sob maior demanda.
14. **DEVE** reservar um caminho de recuperação "mínimo": poucas dependências, sem passar pelo mesmo caminho de identidade, rede e implantação do sistema principal. Porque: você só é tão disponível quanto a soma de suas dependências.
15. **DEVE** mapear o grafo de dependências de inicialização e provar que é acíclico, incluindo relógio, DNS, identidade, segredos, registro de artefatos e sistema de implantação. Porque: ciclos só aparecem na partida a frio, quando já é tarde.
16. **DEVE** permitir mais de uma instância de qualquer serviço global singleton, mesmo na primeira implantação. Porque: reconstruir do zero é impossível se o sistema assume ser único.
17. **DEVERIA** ensaiar a partida a frio periodicamente (reconstruir um ambiente do zero, com cota, capacidade e acesso reais). Porque: é o único teste que expõe dependências circulares e escassez de capacidade.
18. **DEVE** impor limites de taxa, verificações de sanidade e escopo a toda automação que altera ou apaga recursos; tratar entrada vazia, nula ou padrão como erro, nunca como "todos". Porque: automação escala o erro com a mesma velocidade com que escala o trabalho.
19. **DEVE** fazer a automação parar e chamar uma pessoa quando o resultado da verificação for incerto ou quando um limite de falhas repetidas for atingido. Porque: retentativa cega em estado ambíguo deixa o sistema inconsistente ou agrava o problema.
20. **DEVE** tornar idempotentes os fluxos de automação, de modo que reexecução após falha parcial não cause dano adicional. Porque: operações como implantações não são atômicas e falham no meio.
21. **DEVERIA** separar mecanismo de política: construir o sistema de atualização tão rápido quanto jamais precisará ser e impor limites de taxa por política por cima; o push de emergência é o push normal com o limite elevado, não um caminho paralelo. Porque: caminhos de exceção raramente exercitados falham quando necessários.
22. **DEVERIA** manter capacidade manual de intervenção (runbooks ensaiados, acesso de emergência) mesmo com automação madura. Porque: a prática dos operadores se perde e o caminho manual pode quebrar sem ninguém notar.
23. **EVITAR** sinais implícitos de segurança como gatilho de ação destrutiva ("disco sem uso", "lista vazia"). Porque: a premissa implícita falha em casos limite e a ação é irreversível.
24. **DEVE** ter capacidade pré-provisionada nas zonas restantes antes de evacuar uma zona (folga para o pico com uma zona fora, regra 6) e conferir essa folga antes de acionar. Porque: evacuar sem folga transforma falha parcial em sobrecarga total e em cascata nas zonas sãs.
25. **DEVE** poder acionar a evacuação por mecanismo de plano de dados (chamada direta, poucas dependências, credenciais já guardadas, ferramenta hospedada fora da zona e da região afetadas), e não por fluxo que dependa do plano de controle ou do sistema degradado. Porque: o gatilho que falha junto com o incidente não existe quando é preciso.
26. **DEVE** ensaiar a evacuação e o retorno regularmente, de preferência em produção, medindo o tempo até o tráfego sair e a capacidade observada. Porque: mecanismo nunca exercitado falha na primeira vez em que é necessário.
27. **DEVERIA** tornar a evacuação reversível e com prazo (expira sozinha; estender exige decisão explícita) e restaurar o tráfego em frações crescentes, com checagem de erro a cada passo. Porque: a mitigação é temporária, e devolver tudo de uma vez a uma zona recém-recuperada, com caches frios, provoca segunda falha.
28. **DEVERIA** limitar o tempo de vida das conexões dos clientes. Porque: conexões abertas antes da evacuação ignoram o roteamento novo e mantêm parte do tráfego na zona ruim.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Operação serve requisições de usuário em alto volume | Colocar no plano de dados; sem chamada ao plano de controle por requisição | Se for administrativa e rara, pode ficar no plano de controle |
| Configuração muda pouco e tolera atraso de segundos a minutos | Plano de controle grava artefato completo; nós leem periodicamente e retêm o último válido | Se mudança precisa propagar em segundos, usar push pelo plano de controle com inventário de nós |
| Plano de dados é muito maior (100x+) que o de controle | Inverter escala: o menor empurra ou o maior lê de intermediário | Se razão pequena, pull direto com backoff e jitter é aceitável |
| Configuração é muito dinâmica e grande demais para reconstruir inteira a cada ciclo | Trabalho constante em fatias (cada ciclo envia estrutura de tamanho fixo por fatia) ou push incremental com reconciliação periódica completa | Se pequena, recarga integral |
| Falha de um domínio deve ser invisível | Pré-provisionar folga e roteamento por saúde; sem reação | Se custo inviável, aceitar degradação documentada e priorizar funções críticas |
| Poucos domínios (2 ou 3) e custo de folga alto | Reduzir custo adicionando domínios menores, ou reservar folga só para tráfego crítico (ver [13](./13-degradacao-graciosa-e-fallbacks.md)) | Se baixo custo importa mais, aceitar reação com ciência de que é bimodal e testar |
| Caminho de chamada tem muitos serviços regionais em cadeia | Manter requisições dentro do mesmo domínio (zonal chamando zonal) nos componentes de caminho de dados fundamentais | Para serviços de borda e simples, regional chama regional |
| Uma zona está degradada (falha cinza ou parcial), as demais têm folga para o pico e a causa é local à zona | Evacuar a zona por mecanismo de plano de dados, com prazo, e acompanhar erro e saturação nas zonas restantes | Se a folga não existe, evacuar piora: aplicar load shedding e degradação ([12](./12-load-shedding.md), [13](./13-degradacao-graciosa-e-fallbacks.md)) |
| A degradação é de todas as zonas (mudança ruim, dependência compartilhada, defeito de software) | Não evacuar; reverter a mudança ou isolar a dependência | Evacuar só ajuda se a falha for realmente zonal |
| A degradação é breve, autolimitada e a verificação de saúde já retira a zona | Esperar e observar, com limite de tempo definido | Se persiste além do limite ou o erro cresce, evacuar |
| Estado de segurança (revogação, permissão) fica velho | Usar o melhor dado conhecido, negar por padrão nas decisões ambíguas de alto risco, alarmar | Para dados não sensíveis, continuar com o último valor |
| Automação de recuperação pode apagar, reiniciar em massa ou repovoar | Limites de taxa, escopo mínimo, confirmação humana acima do limite | Para ações reversíveis e de pequeno raio, executar e notificar |
| Reiniciar em massa deixaria caches vazios | Aquecer cache de forma gradual, ou reduzir carga antes de reiniciar | Sem cache crítico, reiniciar em ondas |
| Dependência na partida é incerta | Mapear, ensaiar reconstrução do zero, quebrar ciclos com cópias locais ou fontes alternativas | Se não for crítico para recuperação, documentar |

> Nota (posição minoritária): a recomendação dominante é provisionar folga estática. Há argumento de custo a favor de provisionar menos e reagir com autoescalonamento. As próprias fontes reconhecem que isso é mais barato, mas funciona mal para falhas amplas (de zona ou região), pois depende do plano de controle e de recursos disponíveis nas áreas sãs. Para cargas elásticas com ociosidade cara (por exemplo, frotas de servidores web com carga muito variável), o ganho de reduzir capacidade fora do pico pode superar o benefício do trabalho constante; nesse caso, usar escalonamento elástico para a *capacidade ótima* e manter a folga estática apenas para a perda de um domínio. O custo da capacidade ociosa é tratado em [custo-e-eficiencia](../custo-e-eficiencia/), e o autoescalonamento em [escalabilidade-e-performance](../escalabilidade-e-performance/).

> Nota (posição minoritária 2): trabalho constante desperdiça recursos quando a demanda é baixa e atrasa a aplicação de mudanças até o próximo ciclo. É aceitável quando o custo é pequeno (propagar saúde, configuração) e inadequado quando o trabalho constante é caro (frota inteira de processamento).

## Checklist

**Ao planejar**

- [ ] Os planos de controle e de dados estão identificados e têm metas de disponibilidade distintas e escritas.
- [ ] Para cada requisição de dados: lista de dependências, marcando as que são de plano de controle.
- [ ] Para cada dependência de plano de controle no caminho de dados: removida, ou substituída por estado local com validade definida.
- [ ] Domínios de falha definidos e folga calculada para a perda do maior domínio tolerado, com a carga mais alta prevista.
- [ ] Recuperação desenhada como redirecionamento, não como criação de recursos.
- [ ] Razão de escala plano de dados : plano de controle calculada; quem controla o ritmo da sincronização está decidido.
- [ ] Mecanismo de distribuição de configuração escolhido (pull, intermediário, push, conexão iniciada pelo plano de dados) com justificativa.
- [ ] Estruturas de configuração dimensionadas para o máximo desde o início; tempo de propagação aceitável documentado.
- [ ] Idade máxima do estado em cache e ação ao excedê-la definidas por tipo de dado.
- [ ] Grafo de dependências de inicialização desenhado, incluindo relógio, DNS, identidade, segredos, artefatos e implantação.
- [ ] Caminho de recuperação mínimo e acesso de emergência definidos, independentes do caminho normal.
- [ ] Automação de recuperação com escopo, limite de taxa, tratamento de entrada vazia e ponto de parada humano definidos.

**Ao revisar**

- [ ] Derrubar o plano de controle em teste: o plano de dados continua servindo sem erro e sem aumento de latência?
- [ ] Derrubar um domínio de falha em teste: o tráfego redireciona sem criação de recursos e sem exceder 100% da capacidade testada dos demais?
- [ ] Existe algum `if (falha) { modo diferente }` no caminho de dados? Cada um foi eliminado ou testado regularmente?
- [ ] Nós reiniciados em massa conseguem inicializar sem o plano de controle (cópia local do último estado)?
- [ ] A frequência de atualização do plano de dados é fixa, com jitter, e não aumenta com falhas?
- [ ] Reconstrução a partir do zero foi ensaiada e o resultado registrado?
- [ ] Toda automação destrutiva tem limites, tratamento de lista vazia e idempotência verificados em teste?
- [ ] Alarme dispara quando o estado local está velho além do limite?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada requisição consulta um serviço de configuração ou de metadados | Cachear localmente com recarga periódica; reter último valor em falha |
| Nó não inicia sem acesso ao plano de controle | Embutir ou persistir o último estado válido localmente |
| Recuperação de falha de zona descrita como "o escalonador lança novas instâncias" | Pré-provisionar folga; escalonamento só repõe depois, de forma assíncrona |
| Capacidade das zonas restantes nunca testada com a carga de todas | Teste de carga por domínio e simulação de perda de domínio |
| Timeout na busca de configuração dispara recarga completa de todo o estado | Recarga em cadência fixa; em falha, usar valor anterior e alarmar |
| Clientes autorizados a contornar o cache "se houver falha" | Remover o desvio; falha de cache tem tratamento único e testado |
| Milhares de nós chamam um serviço pequeno de controle sem limite de taxa | Inverter escala, intermediário, backoff e jitter, load shedding no plano de controle |
| Fluxo de trabalho orientado a eventos propagando cada mudança, com fila que cresce em incidente | Estado completo periódico (trabalho constante) com reconciliação |
| Falha em massa gera milhões de chamadas administrativas (por exemplo, edição de registros por falha) | Publicar tabela de estado de tamanho fixo e decidir no momento da consulta |
| Serviço global único, sem possibilidade de segunda instância | Suportar várias instâncias desde o início |
| Sistema de autenticação, implantação e comunicação de incidente depende do próprio sistema que está fora do ar | Acesso de emergência e comunicação com poucas dependências, ensaiados |
| Dependência de relógio correto para recuperar (certificados parecem expirados) | Tolerar desvio de relógio na recuperação ou ter fonte de tempo local |
| Automação interpreta lista vazia como "todos" | Validação explícita: vazio, nulo ou ausente aborta |
| Automação reexecuta cegamente após erro | Limite de tentativas, parada e notificação humana |
| Reinício em massa deixa cache vazio e sobrecarrega a origem | Aquecimento gradual, prioridade para requisições novas, evitar reinício simultâneo |
| Evacuação de zona só é possível pelo console do provedor ou por ferramenta hospedada na zona afetada | Acionamento por plano de dados, ferramenta e credenciais fora da zona e da região afetadas |
| Evacuação de zona sem folga calculada, ou nunca ensaiada | Pré-provisionar N-1, conferir folga antes de acionar e ensaiar com retorno gradual |
| Zona evacuada "temporariamente" há semanas, sem prazo nem restauração | Prazo com expiração, retorno gradual e revisão da redundância perdida |
| Estabilidade estática aplicada só à computação | Aplicar também a bancos, armazenamento, balanceadores e filas |
| Equipe só consegue operar manualmente em teoria | Exercícios regulares dos caminhos manuais |

## Exemplo agnóstico

Distribuição de configuração por trabalho constante, com plano de dados estaticamente estável.

```
# Plano de controle (frota pequena): publica estado completo, tamanho fixo
MAX_ENTRADAS = 100000

funcao publicar(config_atual):
    # sempre o mesmo tamanho; slots vazios preenchidos com marcador
    artefato = preencher_ate(config_atual, MAX_ENTRADAS, VAZIO)
    artefato.versao = proxima_versao()
    artefato.assinatura = assinar(artefato)
    armazenamento_de_objetos.gravar("config/atual", artefato)

# Plano de dados (frota grande): ciclo único, sem modos
estado_local = carregar_do_disco_ou_embutido()      # existe antes de qualquer rede

laco a_cada(INTERVALO_FIXO + jitter_aleatorio()):
    tentar:
        novo = armazenamento_de_objetos.ler("config/atual")   # leitura barata, cacheável
        se verificar(novo) e novo.versao >= estado_local.versao:
            estado_local = novo
            persistir_no_disco(estado_local)
    senao_se_falhar:
        # sem retentativa em rajada, sem recarga extra, sem mudança de modo
        registrar_idade(estado_local)
        se idade(estado_local) > LIMITE_ALARME: alarmar()

funcao atender(requisicao):
    # só usa estado_local; nenhuma chamada ao plano de controle
    regra = estado_local.buscar(requisicao.chave)
    retornar processar(requisicao, regra)

# Política de validade por tipo de dado
se idade(estado_local) > LIMITE_SEGURANCA e regra.tipo == "permissao_sensivel":
    aplicar_politica_conservadora()   # decidida em projeto, não improvisada
```

Capacidade estaticamente estável com N domínios iguais:

```
carga_pico = 800 unidades/s
capacidade_por_instancia = 100 (testada sob carga)
N_dominios = 3

# tolerar perda de 1 domínio: os 2 restantes devem absorver 800
instancias_nos_2_restantes = 800 / 100 = 8  -> 4 por domínio
total = 4 * 3 = 12                      # 1,5x o mínimo de 8 (50% de excesso)
uso_por_dominio_normal = 800 / 1200 = ~66%
perda_de_1_dominio: 800 / 800 = 100% da capacidade testada nos restantes
# sem reação: só roteamento por saúde; na prática manter margem adicional
```

Automação de recuperação com guarda-corpos:

```
funcao reiniciar_nos(lista, max_por_janela, janela):
    se lista esta vazia ou nula: abortar("lista vazia não significa todos")
    se tamanho(lista) > max_por_janela: pedir_confirmacao_humana(lista)
    para cada lote em fatiar(lista, tamanho=max_por_janela / 10):
        reiniciar(lote)
        aguardar_saudavel(lote) ou parar_e_notificar()
        pausa(janela / 10)
    # idempotente: reexecutar com a mesma lista não repete lotes já saudáveis
```

## Referências

**Livros**

- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 7 "The Evolution of Automation at Google" (e cap. 1 "Introduction") — https://sre.google/sre-book/automation-at-google/ e https://sre.google/sre-book/introduction/ — embasa: riscos da automação (limite de escopo, limites de taxa, idempotência, humano no circuito, perda de habilidade manual), e a observação de que a maior parte das interrupções vem de mudanças em sistema ativo.
- Heather Adkins et al., *Building Secure and Reliable Systems*, cap. 9 "Design for Recovery" — https://google.github.io/building-secure-and-reliable-systems/raw/ch09.html — embasa: dependências circulares e partida a frio, dependências ocultas de recuperação (relógio, identidade), uso do melhor estado conhecido na falha, mecanismo separado de política (limites de taxa), reconstrução do zero.

**Artigos/papers**

- Nathan Bronson, Abutalib Aghayev, Aleksey Charapko, Timothy Zhu, *Metastable Failures in Distributed Systems*, HotOS 2021 — https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf — embasa: definição de falha metaestável (gatilho vs efeito sustentador, amplificação de trabalho), caches e retentativas como fontes, priorização e política de sobrecarga.
- AWS, *Fault Isolation Boundaries* (whitepaper), seção "Control planes and data planes" — https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/control-planes-and-data-planes.html — embasa: definições de plano de controle e de dados, assimetria de complexidade e disponibilidade.

**Blogs**

- Becky Weiss, Mike Furr, *Static stability using Availability Zones*, Amazon Builders' Library — https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones — embasa: definição de estabilidade estática, pré-provisionamento (cerca de 50% de excesso com 3 zonas), evitar plano de controle na recuperação, projeto zonal vs regional e custos.
- Colm MacCárthaigh, *Reliability, constant work, and a good cup of coffee*, Amazon Builders' Library — https://builder.aws.com/content/3F05oqNtNUWxHJ5r6L6I2HrH4rI/reliability-constant-work-and-a-good-cup-of-coffee — embasa: padrão de trabalho constante, ausência de modos, estruturas de tamanho máximo fixo, autocorreção, desperdício como compromisso.
- *Avoiding overload in distributed systems by putting the smaller service in control*, Amazon Builders' Library — https://builder.aws.com/content/3EukISjbJAGNdrxjKaN6RG0wlHG/avoiding-overload-in-distributed-systems-by-putting-the-smaller-service-in-control — embasa: razão de escala, quem inicia as chamadas, pull/push/intermediário, load shedding no controle e jitter no plano de dados.

**Sites/guias de referência**

- AWS, *Zonal shift in ARC* — https://docs.aws.amazon.com/r53recovery/latest/dg/arc-zonal-shift.html — embasa: deslocamento zonal como mitigação temporária para zona prejudicada, pré-escalonamento obrigatório antes de acionar, cancelamento a qualquer momento, expiração inicial de 1 minuto a 72 horas, prorrogável.
- AWS, *Best practices for zonal shifts in ARC* — https://docs.aws.amazon.com/r53recovery/latest/dg/route53-arc-best-practices.zonal-shifts.html — embasa: pré-escalonar folga para o pico com uma de três réplicas fora, limitar o tempo de conexão dos clientes (o roteamento afeta só novas conexões), testar o acionamento antecipadamente, preferir operações de plano de dados na recuperação, uso apenas temporário.
- Slack Engineering, *Slack's Migration to a Cellular Architecture* — https://slack.engineering/slacks-migration-to-a-cellular-architecture/ — embasa (fonte independente da AWS): drenagem de zona como mitigação genérica acionada por decisão humana em falha cinza, mecanismo que não depende da zona drenada, meta de esvaziar em 5 minutos, drenagem e retorno graduais (granularidade de cerca de 1%).
- AWS Well-Architected Framework, Reliability Pillar, REL11-BP05 "Use static stability to prevent bimodal behavior" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_withstand_component_failures_static_stability.html — embasa: definição de comportamento bimodal, antipadrões (provisionar durante a falha, estabilidade só para computação), custo vs benefício, exemplo de atualização de configuração em cadência fixa com uso do último valor em cache.
