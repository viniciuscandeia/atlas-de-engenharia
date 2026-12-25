---
assunto: infraestrutura-e-runtime
topico: fundamentos-de-infraestrutura-e-runtime
resumo: "Mapa das camadas entre código e hardware, fronteira aplicação-plataforma, responsabilidade compartilhada, instâncias descartáveis, modelo declarativo com reconciliação e vocabulário comum."
quando_ler: "ao começar a desenhar onde e como um sistema vai executar, ou antes de ler qualquer outro tópico de infraestrutura e runtime"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura, resiliencia-e-tolerancia-a-falhas, sociotecnico, custo-e-eficiencia]
---
# Fundamentos de infraestrutura e runtime

## Conceitos

**Camadas entre o código e o hardware.** Um sistema em execução é uma pilha; cada camada oferece uma abstração à de cima e consome a de baixo:

| Camada | O que fornece | Quem costuma responder |
|---|---|---|
| Aplicação | Lógica de negócio, dados, configuração, saúde própria | Time da aplicação, sempre |
| Runtime da linguagem | Gestão de memória, threads, bibliotecas, versão da linguagem | Time da aplicação (escolha e atualização); provedor só em modelos gerenciados |
| Processo e sistema operacional | Processos, sinais, sistema de arquivos, rede do host, limites de recursos | Time, ou provedor em modelos gerenciados |
| Isolamento | Máquina virtual ou contêiner que separa cargas na mesma máquina (ver [isolamento e virtualização](./04-isolamento-e-virtualizacao.md)) | Provedor ou plataforma |
| Rede | Endereçamento, roteamento, nomes, balanceamento, segmentação | Dividida: o provedor opera o transporte; o time define topologia e regras |
| Plataforma de execução | Agenda cargas, reinicia, escala, expõe APIs de infraestrutura | Equipe de plataforma ou provedor |
| Hardware e instalações | Servidores, energia, refrigeração, rede física | Provedor |

Quanto mais alto o nível de abstração escolhido (máquina virtual, contêiner orquestrado, plataforma de aplicação, função gerenciada, software pronto), mais camadas passam ao provedor e menos o time controla. Controle e responsabilidade se deslocam juntos.

**Modelo de responsabilidade compartilhada.** O provedor responde pela segurança e operação "da" nuvem (instalações, hardware, virtualização e, conforme o serviço, o sistema operacional e a plataforma). O cliente responde pelo que coloca "na" nuvem: dados, identidades e permissões, configuração, código e, conforme o serviço, sistema operacional convidado e regras de rede. A linha sobe quanto mais gerenciado o serviço. Os controles se dividem em herdados (do provedor), compartilhados (provedor define requisito, cliente implementa) e específicos do cliente. A definição formal de nuvem (acesso sob demanda e autoatendimento a recursos compartilhados, provisionados e liberados com pouca interação com o provedor) usa três modelos de serviço de nível crescente: infraestrutura, plataforma e software como serviço.

**Máquina é recurso fungível; instância é descartável.** Em escala, falha de hardware é rotina. A resposta dominante é separar "máquina" de "servidor": nenhuma máquina é dedicada a um programa; uma camada de agendamento coloca tarefas idênticas onde houver capacidade, reinicia a que falhou, possivelmente em outra máquina, e distribui réplicas por domínios de falha. Clientes alcançam as tarefas por nome lógico, não por endereço de máquina.

**Servidor descartável versus servidor cuidado individualmente.** Servidor "de estimação" é único, construído e ajustado à mão, e não pode falhar. Servidor "de rebanho" é um entre vários equivalentes, construído por automação, projetado para falhar e ser substituído. A distinção não é "precisa de cuidado especial": é se o sistema tolera perder a instância. Servidor de configuração acumulada manualmente ("floco de neve") é difícil de reproduzir, de manter igual aos pares e de alterar com segurança, porque ninguém sabe quais ajustes importam. A cura é descrever a configuração em receita versionada, impedir mudança manual no servidor e reconstruir em vez de remendar.

**Modelo declarativo com reconciliação versus imperativo.**

- Imperativo: você descreve a sequência de passos ("crie 3 instâncias, depois abra a porta X"). O resultado depende do estado inicial; reexecutar pode duplicar ou falhar; desvios após a execução passam despercebidos.
- Declarativo: você descreve o estado desejado ("existem 3 instâncias com esta versão e esta porta aberta") e um controlador executa um laço sem fim: observa o estado atual, calcula a diferença e age para reduzi-la. É como um termostato: o alvo é a temperatura, não "ligue o aquecedor por 10 minutos".
- O laço é disparado por nível (compara estados continuamente), não por borda (reage a eventos de mudança). Evento perdido ou controlador reiniciado não deixa desvio permanente: a próxima passagem corrige. Os controladores são muitos e pequenos, cada um dono de um aspecto; o sistema pode nunca "terminar" e isso é normal.
- Consequência: toda ação do controlador precisa ser idempotente e convergente.

**Contrato entre aplicação e plataforma.** A plataforma promete: iniciar o processo, entregar configuração, rotear tráfego, reiniciar em falha, escalar réplicas, substituir instâncias. A aplicação promete: ser inicializável e substituível a qualquer momento, sem estado local indispensável, configurável externamente, observável, capaz de informar saúde e prontidão e de encerrar com graça ao receber sinal. Detalhes em [doze fatores](./02-aplicacao-de-doze-fatores.md), [inicialização e sinais](./09-inicializacao-do-processo-e-sinais.md), [verificações de saúde](./10-verificacoes-de-saude-e-prontidao.md) e [desligamento gracioso](./11-desligamento-gracioso.md).

**Vocabulário comum** (usado pelos demais tópicos):

- **Instância/réplica**: cópia em execução de uma carga. **Carga**: o que a plataforma executa.
- **Plano de controle**: parte que decide e reconcilia; **plano de dados**: parte que executa e serve tráfego (separação como técnica de resiliência: ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
- **Estado desejado / estado atual**: declaração versus realidade observada.
- **Imutável**: artefato que não é alterado após construído; mudança = novo artefato.
- **Domínio de falha**: conjunto de recursos que falham juntos (máquina, rack, zona).
- **Efêmero**: que não sobrevive à substituição da instância.
- **Nativo de nuvem**: sistemas projetados para aproveitar elasticidade e automação: contêineres, malhas, microsserviços, infraestrutura imutável, APIs declarativas, com baixo acoplamento, resiliência e observabilidade.

## Regras

1. **DEVE** projetar toda instância da aplicação como substituível a qualquer momento: sem estado de negócio ou configuração manual só na instância. Porque: a plataforma reinicia, move e escala instâncias sem aviso.
2. **DEVE** manter estado durável fora das instâncias (armazenamento gerenciado, banco, fila). Porque: perder a instância não pode perder dado (ver [armazenamento no runtime](./12-armazenamento-no-runtime.md)).
3. **DEVE** descrever infraestrutura em definição versionada e reaplicável, nunca por alteração manual em produção. Porque: sem receita não há reprodução, revisão nem auditoria (ver [infraestrutura como código](./15-infraestrutura-como-codigo.md)).
4. **DEVE** preferir interfaces declarativas de estado desejado a scripts de passos quando a plataforma as oferecer. Porque: reconciliação corrige desvio e é segura para reexecutar.
5. **DEVE** tornar idempotente toda operação que um controlador ou pipeline possa repetir. Porque: o laço reaplica a mesma ação até convergir.
6. **DEVE** mapear, para cada camada, quem opera, quem corrige falha e quem atualiza (a linha de responsabilidade), antes de escolher o nível de abstração. Porque: responsabilidade não mapeada vira lacuna de segurança e de operação.
7. **DEVE** tratar como do time: dados, identidades, permissões, configuração, código da aplicação e regras de rede definidas por ele, em qualquer modelo de serviço. Porque: nenhum nível de abstração transfere isso ao provedor.
8. **DEVE** declarar a aplicação como contrato explícito com a plataforma (configuração externa, porta, saúde, sinais, recursos necessários). Porque: a plataforma só pode cumprir o que a aplicação declara.
9. **DEVERIA** alcançar dependências por nome lógico, nunca por endereço de máquina. Porque: o destino muda quando a instância é substituída (ver [descoberta de serviços](./23-descoberta-de-servicos.md)).
10. **DEVERIA** escolher o nível de abstração mais alto que ainda atenda aos requisitos de controle, desempenho e conformidade. Porque: cada camada transferida ao provedor é operação a menos para o time (comparação em [modelos de computação](./03-modelos-de-computacao-e-criterios-de-escolha.md)).
11. **DEVERIA** reconstruir e substituir instâncias em vez de corrigi-las no lugar. Porque: evita deriva de configuração entre instâncias.
12. **DEVERIA** espalhar réplicas por domínios de falha distintos. Porque: falha correlacionada derruba réplicas colocadas juntas.
13. **EVITAR** acesso interativo a instâncias de produção para mudar configuração. Porque: cria floco de neve e mudança sem registro.
14. **EVITAR** tratar a plataforma como caixa-preta: conhecer ao menos o que ela garante sobre reinício, agendamento e desligamento. Porque: o desenho da aplicação depende dessas garantias.
15. **EVITAR** confundir "carga com estado" com "servidor de estimação". Porque: dados persistentes exigem identidade e armazenamento estáveis, mas cada réplica ainda deve ser reconstruível a partir de definição e dados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga sem estado local e tolerante a reinício | Trate como rebanho: réplicas idênticas, substituição automática | Isole o estado em armazenamento durável até que a carga fique sem estado |
| Há ação que precisa rodar em sequência única (migração pontual) | Use passos imperativos controlados, versionados e idempotentes | Declare o estado final e deixe o controlador convergir |
| Plataforma oferece API declarativa para o recurso | Declare estado desejado e deixe reconciliar | Encapsule os passos imperativos em rotina idempotente que verifica antes de agir |
| Requisito de controle fino do sistema operacional, kernel ou hardware | Desça uma camada (máquina virtual ou servidor próprio) e assuma patch e operação | Suba a camada (contêiner gerenciado, plataforma, função) e delegue |
| Equipe pequena, carga comum, sem requisito especial de controle | Nível alto, gerenciado | Reavalie quando custo ou limite de controle justificar descer |
| Requisito regulatório exige controle sobre camada específica | Escolha o nível que permita evidenciar o controle e registre a divisão | Use serviço gerenciado e herde os controles do provedor |
| Servidor existente configurado à mão | Capture a configuração em receita, reconstrua do zero, desative acesso manual | Congele-o, registre como risco e planeje a substituição |
| Carga com estado durável (banco, fila) | Dê identidade e armazenamento estáveis; prefira serviço gerenciado | Operar o próprio serviço exige backup, restauração testada e plano de falha |

> Nota (posição minoritária): parte da literatura de operação argumenta que a dicotomia rebanho/estimação é simplista e que sistemas com estado legítimo (bancos) merecem cuidado individual, inclusive identidade fixa por réplica. A posição dominante, adotada aqui, é manter a dicotomia como guia de desenho e tratar cargas com estado como exceção explícita, com tratamento próprio, não como licença para servidores artesanais. O autor da analogia original também alerta contra usá-la para designar "o que precisa de tratamento especial".

> Nota (posição minoritária): defensores de scripts imperativos apontam que ordem explícita é mais fácil de depurar e que certas mudanças (migração de dados) não são declaráveis. Prevalece o declarativo como padrão; o imperativo fica para ações pontuais e ordenadas.

## Checklist
**Ao planejar**

- [ ] Desenhei a pilha de camadas do sistema e marquei quem opera cada uma (time, plataforma, provedor).
- [ ] Escolhi o nível de abstração justificando controle necessário versus operação assumida.
- [ ] Listei o que a aplicação exige da plataforma e o que a plataforma garante.
- [ ] Defini onde mora cada estado durável e confirmei que a instância pode ser perdida sem perda de dado.
- [ ] Defini a infraestrutura como definição versionada, com estado desejado declarado.
- [ ] Identifiquei domínios de falha e distribuí réplicas entre eles.
- [ ] Mapeei as responsabilidades que continuam do time mesmo no nível mais gerenciado (dados, identidade, configuração, regras de rede).

**Ao revisar**

- [ ] Nenhuma instância depende de configuração feita à mão ou de arquivo local indispensável.
- [ ] Reaplicar a definição duas vezes produz o mesmo resultado (idempotência).
- [ ] Mudanças em produção passam pela definição versionada, sem acesso interativo.
- [ ] Dependências são alcançadas por nome lógico.
- [ ] Reiniciar ou substituir qualquer instância não causa perda de dado nem erro visível ao usuário além do previsto.
- [ ] A divisão de responsabilidade com o provedor está documentada e coberta por controles (patch, backup, acesso).
- [ ] Cargas com estado têm tratamento explícito e restauração testada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Não mexa naquele servidor, ninguém sabe como foi configurado" | Capturar a configuração em receita versionada e reconstruir |
| Instâncias da mesma carga com versões ou ajustes diferentes | Gerar todas a partir do mesmo artefato e definição |
| Correção aplicada por acesso interativo em produção | Mudar a definição e reaplicar; bloquear o acesso manual |
| Dados ou sessões gravados no disco local da instância | Mover para armazenamento externo ou sessão compartilhada |
| Script de provisionamento que quebra ao rodar duas vezes | Tornar a operação idempotente ou migrar para declaração de estado |
| Pipeline que cria recursos mas nunca detecta desvio | Reconciliar periodicamente ou usar controlador de nível |
| Endereço fixo de máquina em configuração de cliente | Nome lógico resolvido pela plataforma |
| Todas as réplicas na mesma máquina ou zona | Impor distribuição por domínio de falha |
| Equipe assume que o provedor cuida de dados, acesso ou regras de rede | Registrar a linha de responsabilidade e implementar o lado do time |
| Escolha do nível de abstração por moda, sem mapear controle e operação | Decidir pelos requisitos e pela capacidade operacional do time |
| Banco crítico tratado como instância descartável sem backup restaurável | Tratar como carga com estado: identidade estável, backup e teste de restauração |

## Exemplo agnóstico
Definição declarativa e laço de reconciliação, em pseudocódigo:

```
# Estado desejado (versionado, revisado)
carga "api-pedidos":
  artefato:      "registro/api-pedidos@v42"      # imutável, referenciado por identificador fixo
  replicas:      3
  recursos:      { cpu: 0.5, memoria: 512MB }
  saude:         { viva: "/vivo", pronta: "/pronto" }
  espalhar_por:  dominio_de_falha
  config:        referencia("config/api-pedidos")  # fora do artefato

# Controlador (executa para sempre; nível, não borda)
loop a cada N segundos ou a cada evento (uma passagem por vez, um controlador ativo):
  desejado = ler_declaracao("api-pedidos")
  atual    = observar_instancias("api-pedidos")
  se atual ainda não reflete o último pedido e ele tem menos que PRAZO_DO_PEDIDO: esperar a próxima passagem
  existentes = atual.nao_terminando                # prontas ou ainda iniciando
  remover(existentes nao prontas ha mais que PRAZO_DE_PARTIDA), com recuo e alerta
  se alguma em existentes tem versao != desejado.artefato:
      avancar_substituicao(existentes, desejado)   # um passo: cria até replicas + 1; com nova pronta, remove uma antiga
  senao:
      diferenca = desejado.replicas - contar(existentes)
      se diferenca > 0: criar(diferenca, escolhendo domínios menos ocupados)
      se diferenca < 0: remover(-diferenca, preferindo as nao prontas)
  # repetir não duplica porque a conta usa o que já foi pedido, não o que já ficou pronto
```

Contraste imperativo (frágil): `criar instancia; criar instancia; criar instancia; abrir porta`. Se uma criação falha no meio, ou uma instância some depois, nada corrige.

Contrato da aplicação com a plataforma: ler configuração do ambiente; escutar na porta informada; responder `/vivo` e `/pronto`; ao receber sinal de término, continuar atendendo enquanto a retirada do roteamento se propaga, então parar de aceitar, concluir as em curso e sair ([11](./11-desligamento-gracioso.md)); não gravar estado de negócio localmente.

## Referências
**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, cap. 2 "The Production Environment at Google, from the Viewpoint of an SRE" — https://sre.google/sre-book/production-environment/ — embasa: camadas (hardware, software de sistema, agendador de cluster, armazenamento, rede), máquinas fungíveis, tarefas substituíveis, nome lógico em vez de endereço, distribuição por domínio de falha.
- Kief Morris, *Infrastructure as Code*, 3ª ed., sumário (caps. 1-5, 11-13) — https://infrastructure-as-code.com/book/ — embasa: estrutura de fundamentos e princípios de infraestrutura em nuvem, plataformas, servidores como código e infraestrutura de runtime para aplicações (apenas sumário aberto; os princípios de sistemas descartáveis e reproduzíveis vêm de conhecimento consolidado, confirmados pelas fontes de blog abaixo) (não aberto: citado por conhecimento consolidado, caps. 2 e 5).
- Justin Garrison, Kris Nova, *Cloud Native Infrastructure* — https://www.oreilly.com/library/view/cloud-native-infrastructure/9781491984291/ (página da editora retornou acesso negado; não aberta) (não aberto: citado por conhecimento consolidado, cap. 1) — embasa: infraestrutura aplicável como software, reconciliação e estado desejado; confirmado por Kubernetes docs e SRE book.

**Artigos/papers**

- NIST, *The NIST Definition of Cloud Computing*, SP 800-145 — https://csrc.nist.gov/pubs/sp/800/145/final — embasa: definição de nuvem (acesso sob demanda a recursos compartilhados, provisionamento rápido) e modelos de serviço de infraestrutura, plataforma e software (somente a página-resumo foi aberta).

**Blogs**

- Randy Bias, *The History of Pets vs Cattle and How to Use the Analogy Properly* — https://cloudscaling.com/blog/cloud-computing/the-history-of-pets-vs-cattle/ — embasa: definição de servidor de estimação e de rebanho, uso correto da analogia.
- Martin Fowler, *SnowflakeServer* — https://martinfowler.com/bliki/SnowflakeServer.html — embasa: custo do servidor configurado à mão e cura por receita versionada e reconstrução.

**Sites/guias de referência**

- Kubernetes, *Controllers* — https://kubernetes.io/docs/concepts/architecture/controller/ — embasa: laço de controle, estado desejado versus atual, termostato, controladores pequenos e independentes (a distinção nível versus borda é conhecimento consolidado, não confirmada nesta página).
- CNCF, *Cloud Native Glossary: Cloud Native Tech* — https://glossary.cncf.io/cloud-native-tech/ — embasa: definição de tecnologias nativas de nuvem e propriedades (contêineres, malhas, microsserviços, infraestrutura imutável).
- AWS, *Shared Responsibility Model* — https://aws.amazon.com/compliance/shared-responsibility-model/ — embasa: divisão segurança "da" nuvem e "na" nuvem, variação por tipo de serviço, controles herdados, compartilhados e específicos do cliente.
