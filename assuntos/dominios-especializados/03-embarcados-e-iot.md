---
assunto: dominios-especializados
topico: embarcados-e-iot
resumo: "Projeto de firmware em dispositivos restritos e da plataforma que gerencia frotas: atualização remota segura, conectividade intermitente, identidade, robustez em campo e testes em níveis."
quando_ler: "ao projetar firmware, atualização remota, protocolo dispositivo-nuvem, provisionamento ou ingestão de dados de uma frota de dispositivos em campo"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/02-sistemas-de-tempo-real, sistemas-distribuidos-e-consistencia/, seguranca-por-design/, entrega-continua/, mensageria-e-processamento-assincrono/, observabilidade-e-operacao/, testes-e-qualidade/, resiliencia-e-tolerancia-a-falhas/]
---
# Sistemas embarcados e IoT

## Conceitos

**Sistema embarcado**: software acoplado a hardware específico, executado em dispositivo com recursos limitados, sem operador humano por perto. **IoT**: embarcado conectado, mais a plataforma (gateway, servidor, gestão de frota) que o administra. Três fatos mudam todo o projeto:

1. **Recurso escasso e fixo.** A terminologia de dispositivos restritos define classes por memória: classe 0 (bem abaixo de ~10 KiB de RAM e ~100 KiB de memória de código; só fala com a rede por intermediário), classe 1 (~10 KiB / ~100 KiB; não comporta pilhas completas, usa pilhas leves) e classe 2 (~50 KiB / ~250 KiB; comporta a maioria das pilhas, mas ainda se beneficia de protocolos leves). Energia também é classificada: limitada por evento, por período, por vida útil ou sem limite. A estratégia de comunicação vai de "sempre ligado" a "normalmente desligado" (dorme por longos períodos e reconecta quando precisa).
2. **O dispositivo está fora de alcance.** Não há console, não há reinício manual, às vezes não há energia estável. Toda falha precisa ter recuperação autônoma; toda atualização precisa ser possível de aplicar sem supervisão.
3. **O ciclo de vida é longo e a frota é heterogênea.** Dispositivos operam por 10 a 20 anos, em lotes de hardware diferentes, em versões diferentes, alguns desligados por meses. A plataforma nunca pode assumir "todos estão na versão N".

**Modelo mental.** O dispositivo é um componente não confiável, intermitente e irrecuperável por humanos. A plataforma guarda a **intenção** (estado desejado) e o dispositivo converge quando puder, reportando o **fato** (estado reportado). Todo mecanismo a seguir existe para tornar essa convergência segura e barata.

**Arquiteturas de firmware** (da mais simples à mais pesada):

- **Laço principal (super loop):** sequência de tarefas em laço infinito, sem interrupções. Previsível e trivial de analisar; latência igual ao ciclo completo.
- **Laço com interrupções:** rotinas de interrupção fazem o mínimo (marcar evento, copiar dado) e o laço principal processa. Serve à maioria dos dispositivos pequenos.
- **Núcleo de tempo real (agendador preemptivo):** várias tarefas com prioridade, filas e primitivas de sincronização. Compensa quando há tarefas com prazos distintos, pilhas de comunicação com bloqueio ou equipes separadas por módulo. Teoria de escalonamento, pior caso e inversão de prioridade: ver [Sistemas de tempo real](./02-sistemas-de-tempo-real.md).
- **Sistema operacional completo:** só quando há memória e processador suficientes e se precisa de sistema de arquivos, pilha de rede completa, processos isolados ou drivers prontos. Custa consumo, tempo de boot, superfície de ataque e dependência de manutenção do próprio SO.

**Camada de abstração de hardware (HAL).** Conjunto de interfaces genéricas para acessar recursos de hardware (temporizador, porta serial, armazenamento, GPIO). A aplicação depende da interface, não do componente concreto. Ganhos: trocar componente sem reescrever lógica, compilar a lógica no computador de desenvolvimento e testá-la fora do dispositivo.

**Cadeia de confiança e inicialização.** A raiz de confiança em hardware (código imutável e chave pública gravada no dispositivo) verifica o primeiro estágio; cada estágio verifica o seguinte antes de executar. O carregador de inicialização (bootloader) é pequeno, raramente atualizado e é quem decide qual imagem executa.

**Estado desejado/reportado.** Documento por dispositivo com duas seções: o que a plataforma quer (desejado) e o que o dispositivo diz ter (reportado). A diferença entre os dois (delta) é o trabalho pendente. Funciona com dispositivo desconectado porque o servidor retém o desejado até a reconexão.

## Regras

### Restrições de recursos e projeto de firmware

1. **DEVE** definir orçamento de memória de código, RAM, armazenamento não volátil e energia no início, e medir o consumo real a cada versão. Porque: orçamento estourado em campo só se corrige com redesenho de hardware.
2. **DEVE**, em firmware sem memória virtual (laço principal, núcleo de tempo real) e em todo caminho com prazo ou função de segurança, alocar a memória estaticamente ou em reservatórios de tamanho fixo na inicialização, sem alocação dinâmica depois dela. Com sistema operacional completo, fora desses caminhos, **DEVERIA** limitar memória por processo e tratar a falha de alocação. Porque: fragmentação e falha de alocação são imprevisíveis e surgem só após semanas de operação.
3. **DEVE** dimensionar pilhas por análise (profundidade máxima de chamadas mais pior caso de interrupções) e instrumentar detecção de estouro (padrão de guarda na pilha, verificação periódica). Porque: estouro de pilha corrompe dados vizinhos em silêncio.
4. **DEVE** limitar todo laço por um número máximo de iterações verificável, evitar recursão e manter fluxo de controle simples. Porque: permite análise estática e impede travamento por laço sem fim (regras de código crítico).
5. **DEVE** tratar memória não volátil como recurso com desgaste: limitar ciclos de escrita por região, distribuir escritas (rotação de endereços, registro circular) e nunca gravar em frequência de telemetria. Porque: células têm vida finita. Com resistência típica de 10 mil a 100 mil apagamentos, regravar o mesmo setor uma vez por segundo o esgota em cerca de 3 a 28 horas. Calcule e registre no orçamento: vida em dias = ciclos × gravações por apagamento × setores em rotação ÷ gravações por dia.
6. **DEVE** projetar a gravação em memória não volátil para sobreviver a queda de energia a qualquer instante: gravar em área nova, validar (soma de verificação ou assinatura), só então marcar como válida. Porque: queda de energia no meio de uma escrita é o caso normal, não exceção.
7. **DEVERIA** usar modos de baixo consumo e ciclo de trabalho: dormir por padrão, acordar por temporizador ou evento, agrupar trabalho (rádio, sensores, gravação) em janelas curtas. Porque: o rádio e a gravação em memória dominam o consumo; o processador ocioso em sono profundo custa quase nada.
8. **DEVERIA** acordar por interrupção em vez de consultar (polling) quando houver periférico que a suporte. Porque: consulta mantém o processador ligado.
9. **EVITAR** funções de biblioteca e abstrações que escondem custo (formatação de texto com ponto flutuante, contêineres dinâmicos, exceções) em dispositivos das classes 0 e 1. Porque: custam memória de código e RAM em quantidade desproporcional.

### Interrupções e compartilhamento de dados

10. **DEVE** manter rotinas de interrupção curtas: copiar o dado, sinalizar (flag, fila de tamanho fixo) e sair; processar no contexto principal. Porque: interrupção longa aumenta latência de todas as outras e dificulta a análise.
11. **DEVE** proteger todo dado compartilhado entre interrupção e código principal: variável declarada como volátil para o compilador, acesso atômico ou seção crítica mínima (mascarar só o nível necessário), preferindo fila sem bloqueio de produtor único e consumidor único. Porque: leitura de valor maior que a palavra do processador pode ser interrompida no meio e produzir valor corrompido.
12. **DEVE** definir qual contexto é dono de cada dado. Porque: dois escritores sem protocolo geram corridas que só aparecem em campo.

### Abstração de hardware e portabilidade

13. **DEVE** isolar acesso a hardware atrás de interfaces pequenas, definidas pela necessidade da aplicação (ler temperatura, gravar bloco) e não pela estrutura do componente. Porque: HAL espelhando o componente herda seu acoplamento.
14. **DEVE** compilar e executar a lógica de aplicação no computador de desenvolvimento, com dublês dos drivers (stubs, spies, simuladores). Porque: ciclo de teste no alvo é lento e não automatizável em escala; o teste de lógica não precisa do chip.
15. **DEVERIA** manter três camadas: lógica de aplicação portável, camada de serviços (armazenamento, tempo, comunicação) e camada de plataforma (drivers do componente), com dependências só para baixo. Porque: troca de componente ou de fornecedor mexe numa camada só.
16. **EVITAR** que código de aplicação inclua cabeçalhos ou registradores específicos do componente. Porque: torna o código intestável fora do alvo e preso ao fornecedor.

### Inicialização e atualização remota

17. **DEVE** garantir que o dispositivo nunca fique inutilizável durante atualização: imagens redundantes (duas áreas de aplicação, ou área de aplicação mais área de preparo com troca) e troca atômica de "qual imagem é a ativa". Porque: queda de energia no meio da atualização é inevitável em frota grande.
18. **DEVE** só marcar a nova imagem como válida depois de ela estar completa e verificada; a marca (cabeçalho, bit de estado) é a última coisa gravada. Porque: uma atualização interrompida deixa a imagem sem marca e o carregador a ignora.
19. **DEVE** exigir **confirmação pós-inicialização com prazo**: a imagem nova entra em período de prova; só a própria aplicação, depois de verificar sua saúde (rede, sensores essenciais, tempo mínimo estável), a confirma. Se o prazo da prova vencer sem confirmação, a aplicação reinicia; o travamento fica com o cão de guarda. Esgotadas as tentativas, o carregador volta à imagem confirmada. O prazo é maior que a pior janela normal sem cobertura. Durante a prova, comando de atualização repetido não apaga nada. Porque: imagem que inicia mas não funciona (travamento, perda de conectividade) não reinicia sozinha, e sem prazo o dispositivo fica nela para sempre.
20. **DEVE** verificar assinatura do manifesto e da imagem antes de aplicar, e de novo na inicialização quando a cadeia de confiança exigir, usando chaves públicas ancoradas em armazenamento resistente a alteração. Porque: autenticidade e integridade são requisito mínimo de qualquer atualização remota.
21. **DEVE** verificar no manifesto: aplicabilidade ao dispositivo (fabricante, classe, identificador de hardware), número de sequência maior que o mínimo aceito (proteção contra retrocesso) e, quando houver dependências, que elas estão satisfeitas. O mínimo só sobe junto com a confirmação da imagem nova, nunca antes, e o carregador também o aplica à imagem que vai iniciar. Porque: manifesto antigo e válido pode reintroduzir vulnerabilidade já corrigida; manifesto de outro hardware pode inutilizar o dispositivo.
22. **DEVE** manter o carregador de inicialização pequeno, imutável (ou atualizável por mecanismo próprio extremamente conservador) e separado da aplicação. Porque: falha no carregador é falha sem recuperação em campo.
23. **DEVERIA** manter uma imagem de recuperação mínima (apenas conectividade e atualização) quando as duas imagens da aplicação forem inválidas. Porque: evita visita técnica.
24. **DEVERIA** usar atualização diferencial quando banda ou energia forem o gargalo, mantendo caminho de imagem completa para dispositivos cuja versão de origem não tem delta. Porque: delta depende da versão exata de origem; dispositivos meses desligados saltam muitas versões.
25. **DEVERIA** separar assinatura e autorização: o autor assina a imagem, o operador autoriza a implantação; para frotas críticas, exigir mais de uma assinatura (limiar). Porque: o comprometimento de uma chave não deve bastar para atacar a frota. Chaves de assinatura de maior valor ficam offline.
    - **DEVE** gravar mais de uma âncora de confiança na fabricação, cada uma revogável por contador que só avança, e indicar no manifesto a chave e o algoritmo usados. Porque: com carregador imutável, a raiz não se troca em campo; rotacionar é passar para a âncora seguinte.
    - **DEVERIA** escolher o algoritmo da raiz pela vida útil do dispositivo: assinatura dupla (clássica e pós-quântica padronizada) ou, se o carregador não comportar duas, só a pós-quântica padronizada. Datas e critério: regra 45 de [criptografia aplicada](../seguranca-por-design/08-criptografia-aplicada.md). Porque: o dispositivo dura mais que o prazo de aceitação das assinaturas clássicas.
26. **DEVE** incluir expiração e frescor nos metadados de atualização quando houver risco de repetição de metadados antigos (ataque de congelamento), e para isso o dispositivo precisa de uma noção mínima de tempo confiável (ou de sequência monotônica). Porque: sem frescor, um intermediário pode servir sempre o último manifesto conhecido.
27. **EVITAR** que o código de atualização dependa de variáveis não inicializadas, ou de estado da aplicação anterior. Porque: o mecanismo funciona "por acaso" até uma nova versão mudar o conteúdo da pilha.

### Implantação gradual em frota

28. **DEVE** implantar em ondas (equipe interna, grupo voluntário, pequena fração, frações crescentes), com critérios de promoção definidos antes (taxa de instalação bem-sucedida, travamentos, reinícios do cão de guarda, laços de reinício, consumo de memória e de energia por coorte) e pausa automática se violados. Porque: erro em 100% da frota ao mesmo tempo é irreversível se o dispositivo perdeu conectividade.
29. **DEVE** segmentar coortes por revisão de hardware, versão de origem e região; excluir dispositivos com pouca bateria, armazenamento ou conectividade ruim da onda. Porque: regressão costuma aparecer em uma revisão específica de hardware.
30. **DEVE** manter a telemetria de falhas e de estabilidade ativa antes, durante e depois da atualização. Porque: sem linha de base não se detecta regressão.
31. **DEVE** projetar a plataforma para conviver com várias versões de firmware simultâneas por muito tempo, inclusive em protocolo e esquema de dados (campos opcionais, versão de protocolo negociada, comportamento padrão para campos ausentes). Porque: dispositivos desligados por meses reaparecem com versão antiga.
32. **DEVERIA** tratar a reversão como uma nova versão com número de sequência maior (reempacotar a versão anterior), não como reinstalação de número menor. Porque: a proteção contra retrocesso proíbe números menores.

### Conectividade intermitente

33. **DEVE** armazenar localmente e encaminhar: dados vão para fila local persistente de tamanho limitado, são enviados quando houver conexão e só saem da fila após confirmação. Porque: conexão perdida não pode perder dado, nem a fila pode esgotar a memória.
34. **DEVE** definir política explícita de estouro da fila local (descartar o mais antigo, descartar o menos importante, agregar/reduzir resolução) e registrar o descarte em contador. Porque: fila cheia é a situação normal após horas sem rede.
35. **DEVE** reconectar com recuo exponencial e espalhamento aleatório (jitter), com teto de espera e comportamento diferenciado quando a causa é conhecida (sem cobertura vs. rejeição do servidor). Porque: milhares de dispositivos reconectando juntos após uma queda derrubam o servidor.
36. **DEVE** tornar mensagens idempotentes e identificá-las de forma única e estável, aceitando entrega ao menos uma vez e duplicatas. Porque: retransmissão após perda de confirmação é normal, e o nível "exatamente uma vez" do protocolo cobre só o trecho entre dispositivo e intermediário, não a fila local, o reinício no meio do envio nem o consumidor final. Ver [semânticas de entrega](../mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md).
37. **DEVERIA** usar protocolo leve: publicação e assinatura com sessão persistente e validade de mensagem para telemetria e comandos, e requisição/resposta restrita sobre datagramas com confirmação opcional, e transferência em blocos para carga maior que um datagrama, para dispositivos classes 0 e 1; escolher nível de garantia por tipo de mensagem (sem garantia para amostra periódica substituível, ao menos uma vez para eventos importantes). Porque: cabeçalhos pequenos e garantias ajustáveis poupam banda e energia.
38. **DEVERIA** usar codificação binária compacta com esquema versionado e compactação em lote quando o custo por byte for relevante. Porque: texto verboso multiplica o custo de rádio.
39. **DEVE** dar validade a todo comando que aciona atuador, conferida pelo servidor antes de entregar e, no dispositivo, pelo tempo decorrido em relógio monotônico desde o recebimento; para os demais comandos, **DEVERIA**. Porque: ligar um atuador conforme comando de horas atrás pode ser perigoso, e a hora local não é confiável.

### Estado desejado e reportado

40. **DEVE** versionar o documento de estado e rejeitar escrita baseada em versão antiga; o dispositivo ignora mensagens com versão inferior à que já aplicou. Porque: mensagens atrasadas e fora de ordem são normais.
41. **DEVE** tratar o desejado como intenção idempotente ("alvo = X") e não como sequência de comandos; mudanças intermediárias podem ser fundidas enquanto o dispositivo estava offline. Porque: dispositivo que volta após meses não pode reexecutar mil comandos.
42. **DEVE** reportar o estado real após cada mudança e depois da reconexão; a plataforma só considera aplicado o que foi reportado. Porque: a plataforma não observa o dispositivo, só o que ele diz.
43. **DEVERIA** carregar carimbos de tempo do servidor por campo, para o dispositivo avaliar a idade de uma configuração mesmo sem relógio confiável. Porque: relógio de dispositivo reinicia ou deriva.
44. **EVITAR** vetores grandes no documento de estado atualizados por partes. Porque: vetores são comparados e substituídos por inteiro, e o delta carrega o vetor todo.

### Provisionamento, identidade e ciclo de vida

45. **DEVE** dar a cada dispositivo uma identidade e credencial únicas, geradas e gravadas na fabricação, com a chave privada nunca saindo de um elemento seguro ou de armazenamento protegido por hardware. Porque: credencial compartilhada por lote transforma um comprometimento em comprometimento de todos.
46. **DEVE** permitir revogar e rotacionar credencial por dispositivo, e registrar o estado do ciclo de vida (fabricado, provisionado, ativo, suspenso, aposentado). Porque: dispositivo roubado, clonado ou descartado deve parar de ser aceito.
47. **DEVE** desativar interfaces de depuração em produção, ou protegê-las por autenticação, e não deixar segredos em texto claro no firmware. Porque: acesso físico é parte do modelo de ameaça de dispositivo.
48. **DEVERIA** planejar fim de vida (**DEVE** quando o mercado-alvo exigir): janela de suporte declarada, apagamento seguro de dados e credenciais, e remoção da identidade na plataforma. Porque: dispositivo descartado com credencial válida é vetor de ataque e de vazamento de dados.
    - **DEVE** levantar, antes do projeto, a regulação de segurança de produto conectado de cada mercado-alvo e tratá-la como requisito. No Reino Unido, desde 29/04/2024, produto de consumo conectável exige senha única por produto ou definida pelo usuário, canal para relatar vulnerabilidade e período mínimo de atualização publicado. Na União Europeia, o regulamento de resiliência cibernética obriga a notificar vulnerabilidade explorada desde 11/09/2026 (alerta em 24 h, notificação em 72 h) e aplica as obrigações principais a partir de 11/12/2027. Porque: esses itens mudam provisionamento, atualização e operação, e não se acrescentam na homologação. Confirme o texto legal com o jurídico.
Para criptografia, gestão de segredos e modelagem de ameaças em geral, ver [Segurança por design](../seguranca-por-design/); para autenticação e autorização em geral, ver [Identidade e acesso](../identidade-e-acesso/).

### Robustez em campo

49. **DEVE** usar cão de guarda de hardware, com janela maior que o pior ciclo legítimo e, havendo atuador, menor que o tempo que o processo físico tolera com a saída travada (sem atuador, segundos a dezenas de segundos), alimentado só quando **todas** as tarefas essenciais confirmarem progresso, e não por uma tarefa de baixa prioridade que alimenta incondicionalmente. Porque: alimentação incondicional não detecta travamento (deadlock) das demais tarefas.
50. **DEVERIA** complementar com cão de guarda de software, com limite menor que o de hardware, que roda antes do reinício e salva registradores, pilha e causa. Porque: o reinício de hardware dá pouco ou nenhum tempo para registrar a causa.
51. **DEVE** ler e registrar a causa do último reinício (energia, cão de guarda, queda de tensão, software) em cada inicialização, e limpar o registro depois de lido. Porque: sem causa, falha em campo não é diagnosticável.
52. **DEVE** habilitar detecção de queda de tensão (brownout) e entrar em estado seguro antes de a tensão sair da faixa em que memória e lógica funcionam; durante a queda, evitar gravação em memória não volátil. Porque: gravação com tensão baixa corrompe dados e imagens.
53. **DEVE** definir **modo seguro**: estado mínimo e conhecido (atuadores em posição segura, só comunicação e atualização) para o qual o dispositivo vai após falhas repetidas ou inconsistência; sair dele exige condição explícita. Porque: reiniciar em laço com atuador ativo pode causar dano físico.
54. **DEVE** limitar reinícios em sequência (contador persistente) e evitar laço de reinício: após N falhas, ir ao modo seguro ou reverter a imagem. Porque: laço de reinício esgota bateria e memória não volátil.
55. **DEVE** manter registro persistente e circular de falhas (causa, versão, contadores, últimos eventos) com custo limitado de gravação, enviado quando houver conexão. Porque: o time só vê o que o dispositivo guardou.
56. **DEVERIA** usar asserções com ação de recuperação definida (e não apenas abortar) e verificar retorno de toda chamada que possa falhar. Porque: erro ignorado em campo vira falha distante da causa.

### Gestão e observabilidade de frota

57. **DEVE** definir orçamento de telemetria por dispositivo (bytes por dia, energia por envio) e priorizar: saúde essencial (versão, reinícios, causa, bateria, memória livre) em todo contato; amostras detalhadas por amostragem e por demanda. Porque: telemetria completa esgota banda e bateria.
58. **DEVERIA** habilitar diagnóstico remoto sob demanda (aumentar nível de log por período limitado, pedir dump) por estado desejado, com expiração automática. Porque: depurar frota sem acesso físico exige ligar detalhe só onde precisa.
59. **DEVERIA** versionar a configuração remota, validar no dispositivo antes de aplicar (limites, coerência), reportar aplicação ou rejeição, e manter a última configuração válida. Porque: configuração inválida enviada a toda a frota é o equivalente a um firmware defeituoso.
60. **DEVERIA** agregar métricas por coorte (revisão de hardware, versão, região, lote) e não só por dispositivo. Porque: padrões de falha são de população. Para observabilidade genérica de serviços, ver [Observabilidade e operação](../observabilidade-e-operacao/).

### Borda, gateway e nuvem

61. **DEVE** decidir onde processar por critério: latência exigida pelo controle (borda), custo de transmissão (filtrar, agregar e compactar antes de enviar), privacidade (dado bruto fica no local), autonomia sem rede (decisões de segurança nunca dependem da nuvem) e custo de manutenção (lógica que muda sempre fica no lado fácil de atualizar). Porque: mover processamento muda energia, banda e superfície de atualização.
62. **DEVERIA** usar gateway quando os dispositivos forem de classe 0, usarem rádio ou protocolo local sem acesso direto à rede, ou quando houver agregação, tradução de protocolo e armazenamento intermediário a fazer. Porque: o gateway concentra capacidade e segurança que o dispositivo não suporta, ao custo de ser ponto único de falha, que também precisa de atualização e identidade.
63. **EVITAR** colocar controle de segurança física na nuvem. Porque: o controle deve funcionar com a rede desligada.

### Ingestão no servidor

64. **DEVE** projetar a ingestão para rajadas de reconexão (limitação de taxa por cliente, filas amortecedoras, rejeição com instrução de recuo, espalhamento no lado do cliente). Porque: eventos de rede ou de energia sincronizam a frota inteira.
65. **DEVE** deduplicar por (dispositivo, época, sequência) e aceitar mensagens fora de ordem e atrasadas; ordenar pelo carimbo de evento (quando confiável) ou pelo número de sequência do dispositivo, nunca só pela ordem de chegada. A época muda a cada inicialização e fica gravada em área que atualização e restauração de fábrica não apagam. A memória de "já visto" é limitada: maior sequência contígua por época mais um conjunto pequeno acima dela. Porque: retransmissão e armazenar-e-encaminhar quebram a ordem, e um contador que volta a zero faz a mensagem nova parecer repetida.
66. **DEVE** registrar dois tempos: tempo do evento (do dispositivo) e tempo de recebimento (do servidor), e tratar o primeiro como não confiável (relógio zerado, deriva, salto): marcar a qualidade do relógio, corrigir pela diferença conhecida na sincronização, rejeitar datas impossíveis. Porque: relógio sem bateria reinicia em data fixa antiga.
67. **DEVERIA** aceitar lote de amostras com sequência por dispositivo e tratar lacunas explícitas, inclusive na troca de época. Porque: o consumidor precisa distinguir "sem dado" de "dado perdido".
Mensageria, garantias de entrega e filas em geral: [Mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Sincronização offline e resolução de conflitos: [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Séries temporais analíticas: [Engenharia de dados e analítica](../engenharia-de-dados-e-analitica/).

### Testes

68. **DEVE** testar em níveis, sabendo o que cada um não pega (ver tabela em Decisões): unidade no computador de desenvolvimento, simulação/emulação do processador, hardware no laço, bancada e campo. Porque: cada nível tem cegueira própria.
69. **DEVE** testar atualização e recuperação com falhas injetadas: corte de energia em pontos aleatórios de download e gravação, perda de pacotes, imagem corrompida, imagem que falha ao iniciar, manifesto antigo, assinatura inválida. Porque: o caminho de falha é o que decide se há dispositivo inutilizado.
70. **DEVE** testar cão de guarda, queda de tensão e modo seguro provocando as falhas de propósito (espera infinita, deadlock, laço dentro de interrupção). Porque: mecanismo de recuperação nunca exercitado provavelmente não funciona.
71. **DEVERIA** executar testes em hardware real a cada alteração relevante (bancada automatizada com alimentação controlável, sensores simulados, registro serial). Porque: temporização, periféricos e consumo só aparecem no alvo.

### Segurança funcional e normas de codificação

72. **DEVE**, quando a falha puder causar dano físico, identificar a norma funcional do setor (cada setor tem a sua; ponto de partida em Referências, Normas), classificar o nível de integridade exigido e conduzir análise de perigos antes de projetar. Porque: o nível de integridade define processo, cobertura de teste e independência de verificação, e custa muito mudá-lo depois.
73. **DEVE** adotar norma de codificação para código crítico (subconjunto restrito da linguagem, análise estática obrigatória, avisos do compilador no máximo rigor tratados como erro) e fazer revisão por pares depois da análise estática. Porque: a norma elimina construções que dificultam análise e revisão.
74. **DEVERIA** aplicar as dez regras de código crítico: fluxo simples, laços limitados, sem alocação dinâmica após inicialização, funções curtas (~60 linhas), duas asserções por função em média, menor escopo de dados, verificar retornos e parâmetros, pré-processador restrito, ponteiros restritos, zero avisos com análise estática diária. Porque: tornam o código analisável.
75. **DEVERIA** projetar com defesa em profundidade para segurança (monitor independente, limites de atuador em hardware, intertravamentos) e não depender de uma só rotina de software. Porque: software falha; o estado seguro precisa existir fora dele.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucas tarefas, sem prazos rígidos distintos, memória muito pequena | Laço principal com interrupções curtas | Considere núcleo de tempo real |
| Várias atividades com prazos e prioridades distintos, pilha de comunicação bloqueante | Núcleo de tempo real preemptivo | Mantenha laço com máquina de estados |
| Precisa de sistema de arquivos, processos isolados, pilha de rede completa, memória e processador sobrando | Sistema operacional completo | Núcleo de tempo real |
| Dispositivo com memória para duas imagens | Duas áreas de aplicação (A/B) com troca atômica e confirmação | Área de preparo com troca de imagens, mantendo cópia de recuperação |
| Banda ou energia limitada e versões de origem conhecidas | Atualização diferencial, com caminho de imagem completa | Imagem completa comprimida |
| Frota crítica ou chave de assinatura de alto valor | Múltiplas assinaturas, chaves offline, expiração de metadados | Assinatura única com chave protegida e rotação |
| Dispositivo fica offline por longos períodos | Estado desejado retido no servidor, convergência ao voltar | Comando direto com validade curta |
| Amostras periódicas substituíveis | Sem garantia de entrega, sem fila persistente | Garantia ao menos uma vez e fila local |
| Evento importante (alarme, medição de cobrança) | Ao menos uma vez com identificador único e deduplicação | Sem alternativa: identificador estável e deduplicação na ingestão valem em qualquer nível de garantia do protocolo |
| Classe 0, rádio local ou protocolo sem rede IP | Gateway | Conexão direta |
| Decisão de segurança física ou latência de controle estrita | Borda | Nuvem |
| Dado bruto grande, lógica que muda sempre, modelos pesados | Nuvem (ou gateway) | Borda com atualização remota segura |
| Relógio do dispositivo sem fonte confiável | Ordenar por sequência; carimbar chegada no servidor; registrar qualidade do relógio | Confiar no relógio apenas após sincronização recente |
| Revisão de hardware nova ou imagem que alterou driver | Onda menor, coorte separada, critério de promoção mais rígido | Escada padrão de ondas |
| Falha pode causar dano físico | Norma funcional do setor, análise de perigos, nível de integridade | Norma de codificação robusta e prática de código crítico |

**Níveis de teste: o que cada um deixa de pegar**

| Nível | Pega | Não pega |
|---|---|---|
| Unidade no computador de desenvolvimento (HAL com dublês) | Lógica, máquina de estados, parsers, regras de fila e de estado | Temporização real, periféricos, tamanho de código, ordem de interrupções |
| Simulação/emulação do processador | Fluxo de inicialização, parte do código de atualização, integração sem placa | Comportamento analógico, consumo, erratas do componente |
| Hardware no laço (placa real com ambiente simulado) | Drivers, temporização, consumo, queda de energia injetada, atualização completa | Variação de lotes, ambiente físico real, escala |
| Bancada de longa duração | Vazamento lento, desgaste, estabilidade térmica, laço de reinício | Condições de rede e de uso reais |
| Campo (coortes, implantação gradual) | Variação real de hardware, rede e uso | Nada deve ser descoberto só aqui: use telemetria e reversão |

> Nota (posição minoritária): parte da literatura de firmware recomenda **não** usar camada de abstração genérica em projetos pequenos, de um só componente, para poupar memória e complexidade, e abstrair só quando houver segunda plataforma ou necessidade de teste fora do alvo. A posição dominante é manter ao menos uma fronteira fina para o hardware, porque ela viabiliza o teste.

> Nota (posição minoritária): alguns autores preferem confirmar a imagem nova no próprio carregador (após N inicializações bem-sucedidas) em vez de exigir confirmação da aplicação. O consenso é que só a aplicação sabe se está saudável; a contagem de inicializações apenas limita tentativas.

> Nota (posição minoritária): o cão de guarda de software com tratamento antes do reinício é recomendado por parte dos autores para capturar causa; outros preferem só o de hardware, por simplicidade. Quando houver armazenamento e tempo para registrar a causa, os dois juntos dão melhor diagnóstico.

## Checklist

**Ao planejar**

- [ ] Classe do dispositivo, orçamento de memória, armazenamento, energia e banda definidos.
- [ ] Arquitetura de firmware escolhida por critério (laço, núcleo de tempo real, sistema completo) e registrada.
- [ ] Camada de abstração de hardware com interfaces mínimas e plano de teste fora do alvo.
- [ ] Layout de memória com carregador imutável, duas imagens ou área de preparo, área de configuração e registro de falhas.
- [ ] Desenho de atualização: manifesto, assinatura, número de sequência, confirmação, reversão, imagem de recuperação, delta (se necessário).
- [ ] Política de chaves: raiz de confiança, separação autor/operador, várias âncoras para rotação e revogação, algoritmo compatível com a vida útil.
- [ ] Provisionamento na fabricação, identidade única, estados do ciclo de vida e fim de vida.
- [ ] Protocolo dispositivo-plataforma: garantia por tipo de mensagem, versão de protocolo, codificação, política de fila local e de recuo.
- [ ] Modelo de estado desejado/reportado, versionamento e validade de comandos.
- [ ] Plano de convivência de versões e de dispositivos meses desligados.
- [ ] Plano de implantação em ondas, coortes e critérios de promoção e de pausa.
- [ ] Orçamento de telemetria e conjunto mínimo de saúde por contato.
- [ ] Estratégia de cão de guarda, queda de tensão, modo seguro e causa de reinício.
- [ ] Divisão borda/gateway/nuvem decidida por latência, custo, privacidade e autonomia.
- [ ] Análise de perigos e norma funcional identificadas se houver dano físico possível; regulação de produto conectado levantada por mercado.
- [ ] Plano de testes por nível, com injeção de falhas em atualização e energia.

**Ao revisar**

- [ ] Nenhuma alocação dinâmica depois da inicialização no firmware sem memória virtual e nos caminhos com prazo; pilhas dimensionadas e monitoradas.
- [ ] Dados compartilhados com interrupções protegidos; rotinas de interrupção curtas.
- [ ] Escritas em memória não volátil com limite de frequência e resistência a queda de energia.
- [ ] Imagem só marcada como válida depois de verificada; confirmação só pela aplicação saudável, dentro de prazo; sem confirmação, o dispositivo reinicia e volta à anterior.
- [ ] Verificação de assinatura, aplicabilidade e número de sequência antes de instalar.
- [ ] Cão de guarda alimentado só com progresso de todas as tarefas essenciais.
- [ ] Causa de reinício lida e registrada; laço de reinício limitado.
- [ ] Fila local limitada com política de estouro e contador de descarte.
- [ ] Reconexão com recuo exponencial e espalhamento aleatório.
- [ ] Mensagens com identificador único que sobrevive a reinício e atualização; ingestão deduplica e aceita fora de ordem.
- [ ] Servidor guarda tempo do evento e tempo de recebimento, com qualidade do relógio.
- [ ] Credencial por dispositivo, depuração desativada em produção, revogação testada.
- [ ] Atualização testada com corte de energia em cada gravação, imagem corrompida, imagem que inicia e não fica saudável, comando repetido e manifesto antigo.
- [ ] Zero avisos do compilador, análise estática limpa, revisão feita após a análise.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dispositivos "inutilizados" após atualização com falta de energia | Imagens redundantes, marca de validade gravada por último, confirmação e reversão |
| Imagem nova confirma-se no primeiro boot | Confirmar só após verificação de saúde pela aplicação |
| Dispositivo parado em período de prova, sem confirmar nem reverter | Prazo na prova: vencido, reiniciar e consumir uma tentativa |
| Servidor aceita firmware sem checar sequência | Número de sequência no manifesto e proteção contra retrocesso |
| Mesma chave/credencial em todo o lote | Identidade única por dispositivo, gerada na fabricação |
| Cão de guarda alimentado por temporizador ou laço ocioso | Alimentar só com confirmação de progresso de cada tarefa |
| Laço de reinício sem fim após versão defeituosa | Contador persistente de falhas, reversão e modo seguro |
| Memória não volátil gasta muito antes da vida útil | Orçamento de escrita, registro circular, agrupar gravações |
| Todos os dispositivos reconectam juntos após queda e derrubam o servidor | Recuo exponencial com jitter, limitação de taxa, rejeição com instrução de espera |
| Fila local cresce até esgotar a memória | Fila limitada e política explícita de descarte |
| Dados duplicados ou fora de ordem corrompem agregados | Identificador único, deduplicação, ordenar por sequência |
| Carimbos em data fixa antiga ou futura | Registrar qualidade do relógio, tempo de recebimento do servidor, rejeitar impossíveis |
| Comando de horas atrás executado ao reconectar | Estado desejado idempotente e validade para comandos |
| Firmware defeituoso em 100% da frota ao mesmo tempo | Ondas, coortes, critérios de promoção e pausa automática |
| Regressão só em uma revisão de hardware passa despercebida | Coortes por revisão de hardware e métricas por coorte |
| Lógica só testável na placa | HAL com dublês e compilação no computador de desenvolvimento |
| Uso de alocação dinâmica, recursão ou laços sem limite | Regras de código crítico e análise estática |
| Interrupção longa ou variável compartilhada sem proteção | Interrupção mínima, fila sem bloqueio, acesso atômico |
| Telemetria completa a cada ciclo, bateria esgotada | Orçamento de bytes, conjunto mínimo de saúde, detalhe por demanda |
| Controle de segurança física na nuvem | Controle na borda, nuvem só supervisiona |
| Atualização do carregador de inicialização sem proteção | Carregador mínimo e imutável, ou atualização dele com redundância própria |
| Atualização diferencial como único caminho | Manter imagem completa para versões sem delta |
| Descartar dispositivos com credencial válida | Ciclo de vida com revogação e apagamento seguro |

## Exemplo agnóstico

Estados e transições de atualização no dispositivo, com troca atômica e reversão.

```
// Layout: [carregador imutável][recuperação][imagem A][imagem B][metadados x2][registro de falhas]
// Metadados em duas cópias, com contador e soma de verificação: grava sempre na mais antiga.
// Queda no meio da gravação preserva a outra cópia, então cada gravar_metadados é tudo ou nada.
// meta = { estado: CONFIRMADA | EM_PROVA, ativa, sequencia_minima,
//          tentativa, sequencia_tentativa, tentativas_restantes, sequencia_reprovada }
// Invariante: "ativa" é sempre a última imagem confirmada; só a confirmação a troca.

funcao carregador_inicio():
    meta = ler_metadados_redundantes()
    registrar(ler_causa_reinicio()); limpar_causa()
    imagem = meta.ativa
    se meta.estado == EM_PROVA:
        se meta.tentativas_restantes > 0 e valida(meta.tentativa, minimo = meta.sequencia_tentativa):
            meta.tentativas_restantes -= 1; gravar_metadados(meta)      // desconta antes de saltar
            imagem = meta.tentativa
        senao:                                                          // reverte: "ativa" não mudou
            meta.estado = CONFIRMADA; meta.sequencia_reprovada = meta.sequencia_tentativa
            gravar_metadados(meta)
    se imagem == meta.ativa e !valida(imagem, minimo = meta.sequencia_minima):
        entrar_em_recuperacao()     // a outra área tem versão anterior ou incompleta: iniciá-la seria retrocesso
    saltar_para(imagem)             // valida = assinatura confere e sequência assinada >= minimo

funcao aplicacao_atualizar(manifesto):               // uma por vez; o comando pode chegar repetido
    se atualizacao_em_curso ou meta.estado == EM_PROVA: responder("em andamento"); retornar
    verificar_assinatura(manifesto, ancoras_confianca)
    exigir manifesto.hardware == este_hardware
    se manifesto.sequencia == meta.sequencia_minima: responder("já instalada"); retornar
    exigir manifesto.sequencia > max(meta.sequencia_minima, meta.sequencia_reprovada)
    destino = outra(meta.ativa)                      // fora da prova, a imagem em execução é a ativa
    se progresso.hash != manifesto.hash: gravar_progresso(manifesto.hash, setor = 0)
    para cada setor a partir de progresso.setor:     // retomável: refazer um setor é inofensivo
        apagar(destino, setor); gravar(destino, setor); gravar_progresso(manifesto.hash, setor + 1)
    se hash(destino) != manifesto.hash: zerar_progresso(); responder("falhou"); retornar
    meta.tentativa = destino; meta.sequencia_tentativa = manifesto.sequencia
    meta.tentativas_restantes = 3; meta.estado = EM_PROVA
    gravar_metadados(meta); reiniciar()              // única gravação que põe a imagem nova em jogo

funcao aplicacao_apos_boot():
    se meta.estado != EM_PROVA: retornar             // na prova, quem executa é a tentativa
    esperar até saudavel(rede, sensores_essenciais, tempo_estavel) ou vencer T_PROVA
    se !saudavel: reiniciar()                        // gasta uma tentativa; travamento: cão de guarda
    meta.ativa = meta.tentativa; meta.sequencia_minima = meta.sequencia_tentativa
    meta.estado = CONFIRMADA
    gravar_metadados(meta)                           // troca, mínimo e estado na mesma gravação
    reportar({versao: esta_versao})
```

Queda de energia em qualquer gravação leva a um destes finais: a imagem confirmada anterior ou a nova já confirmada. Uma sequência reprovada não é tentada de novo: o dispositivo a reporta, e a correção sai com número maior (regra 32), mesmo que a prova tenha falhado por causa externa. Contra quem consegue escrever na memória, a soma de verificação não basta: autentique os metadados ou guarde a sequência mínima em contador de hardware, elevado só depois da confirmação gravada.

Estado desejado e reportado de um dispositivo que volta depois de meses.

```
documento (servidor):
  versao: 42
  desejado:  { firmware: {sequencia: 120}, intervalo_telemetria_s: 600 }
  reportado: { firmware: {sequencia: 97 }, intervalo_telemetria_s: 3600, bateria: 61 }
  delta (calculado) = { firmware: {sequencia: 120}, intervalo_telemetria_s: 600 }

ao reconectar (dispositivo):
  espera = recuo_exponencial_com_jitter(tentativa)
  abrir_sessao(retomar = verdadeiro)
  receber(delta)                          // só o que difere, versão >= última aplicada
  para cada campo do delta, na ordem de prioridade:
      validar(campo) -> aplicar() -> reportar(campo)
  esvaziar_fila_local()                   // cada mensagem mantém a época e a sequência de quando foi gerada

ao receber (servidor):
  // id = (dispositivo, epoca, sequencia); época gravada antes do primeiro envio de cada inicialização
  se ja_visto(id): confirmar e descartar  // janela por época: maior contígua + conjunto limitado
  gravar(evento, tempo_evento, tempo_recebido, qualidade_relogio, epoca, sequencia); confirmar
  ordenar para consumo por (dispositivo, epoca, sequencia)
  lacuna na sequência ou época nova: marcar "possível dado perdido"
```

## Referências

**Livros**

- James W. Grenning, *Test Driven Development for Embedded C*, sumário e descrição (test doubles, spy, ligação em tempo de execução, camada de isolamento de SO) — https://pragprog.com/titles/jgade/test-driven-development-for-embedded-c/ — embasa: teste de lógica fora do alvo com dublês e camada de isolamento (regras 13 a 16 e 68).
- Elecia White, *Making Embedded Systems: Design Patterns for Great Software*, 2ª ed. (O'Reilly, 2024) — https://www.google.com/books/feeds/volumes?q=Making+Embedded+Systems+Elecia+White — embasa: descrição do livro (obra para programadores intermediários e experientes). (não aberto: citado por conhecimento consolidado) Capítulos sobre arquitetura de sistema, camadas e abstração de hardware, máquinas de estados, interrupções e consumo; confirmado pelas demais fontes abertas.
- Philip Koopman, *Better Embedded System Software* (não aberto: citado por conhecimento consolidado), capítulos sobre watchdog, projeto de código e análise estática; confirmado pelo blog do autor listado abaixo.

**Artigos/papers e padrões**

- C. Bormann, M. Ersue, A. Keranen, *RFC 7228 — Terminology for Constrained-Node Networks* — https://www.rfc-editor.org/rfc/rfc7228.html — embasa: classes de dispositivos, classes de energia, estratégias de comunicação, ciclo de trabalho.
- B. Moran, H. Tschofenig, D. Brown, M. Meriac, *RFC 9019 — A Firmware Update Architecture for the Internet of Things* — https://www.rfc-editor.org/rfc/rfc9019.html — embasa: requisitos de atualização, manifesto, anti-retrocesso, recuperação, autorização separada, carregador (ou uma parte mínima dele) que não é atualizado.
- Z. Shelby, K. Hartke, C. Bormann, *RFC 7252 — The Constrained Application Protocol (CoAP)* — https://www.rfc-editor.org/rfc/rfc7252.html — embasa: mensagens confirmáveis/não confirmáveis, retransmissão com recuo exponencial, cabeçalho binário curto, proxies. Ler com as atualizações: RFC 7959 (transferência em blocos), https://www.rfc-editor.org/rfc/rfc7959.html; RFC 8613 (segurança de objeto fim a fim), https://www.rfc-editor.org/rfc/rfc8613.html; RFC 9175 (frescor da requisição), https://www.rfc-editor.org/rfc/rfc9175.html.
- OASIS, *MQTT Version 5.0* — https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html — embasa: níveis de garantia, sessão persistente, validade de mensagem, última vontade, keep alive. (Leitura parcial da especificação.)
- Gerard J. Holzmann, *The Power of Ten: Rules for Developing Safety-Critical Code* (IEEE Computer, 2006). O PDF original estava ilegível na ferramenta; as dez regras foram confirmadas pela página de resumo abaixo.

**Blogs**

- Memfault, *Device Firmware Update Cookbook* (Interrupt) — https://interrupt.nordicsemi.com/blog/device-firmware-update-cookbook (endereço novo; na conferência de 2026-12-25 respondeu 403 e o texto não foi relido) — embasa: separação do DFU, bootloader imutável, marca de validade gravada por último, contador de boot, armadilhas (variável não inicializada, laço de reinício).
- Memfault, *Firmware Watchdog Best Practices* (Interrupt) — https://interrupt.nordicsemi.com/blog/firmware-watchdog-best-practices (endereço novo; na conferência de 2026-12-25 respondeu 403 e o texto não foi relido) — embasa: cão de guarda de hardware e de software, alimentação por todas as tarefas, causa do reinício, testes.
- Memfault, *OTA Testing 101* — https://memfault.com/blog/ota-testing-101-the-ultimate-guide/ — embasa: cenários de falha, ondas de implantação, critérios de promoção, testes de recuperação.
- Memfault, *OTA Update Checklist for Embedded Devices* — https://memfault.com/blog/ota-update-checklist-for-embedded-devices/ — embasa: coortes, monitoramento durante a implantação, reversão, delta com imagem completa.
- Philip Koopman, *Better Embedded System SW* — https://betterembsw.blogspot.com/ — embasa: análise estática, revisão por pares depois dos avisos do compilador, longevidade de produto e problema de tempo de 32 bits em 2038.

**Sites/guias de referência**

- AWS IoT Core, *Device Shadow service documents* — https://docs.aws.amazon.com/iot/latest/developerguide/device-shadow-document.html — embasa: modelo desejado/reportado/delta, versão do documento, carimbos de tempo por campo, vetores tratados como valor.
- Uptane, *Threat Model* — https://uptane.org/learn-more/threat — embasa: ataques de retrocesso, congelamento, mix-and-match e comprometimento de chave em atualização.
- Wikipedia, *The Power of 10: Rules for Developing Safety-Critical Code* — https://en.wikipedia.org/wiki/The_Power_of_10:_Rules_for_Developing_Safety-Critical_Code — embasa: lista das dez regras de código crítico.
- Wikipedia, *Flash memory* — https://en.wikipedia.org/wiki/Flash_memory — embasa: resistência típica de 10 mil a 100 mil apagamentos, até 1 milhão.
- Comissão Europeia, *Cyber Resilience Act* — https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act e https://digital-strategy.ec.europa.eu/en/policies/cra-reporting — embasa: datas de vigência e prazos de notificação. O texto do regulamento não abriu; o período mínimo de suporte ficou de fora por isso.
- Governo do Reino Unido, *Product Security and Telecommunications Infrastructure (product security) regime* — https://www.gov.uk/government/publications/the-uk-product-security-and-telecommunications-infrastructure-product-security-regime — embasa: vigência em 29/04/2024 e os três requisitos.

**Normas** (só a página oficial foi aberta, não o texto; consulte a edição vigente)

- IEC 61508, segurança funcional genérica — https://webstore.iec.ch/en/publication/5515
- IEC 62304, software de dispositivo médico — https://webstore.iec.ch/en/publication/22794
- IEC 62443-4-2, componentes de automação industrial — https://webstore.iec.ch/en/publication/34421
- DO-178C, software aeronáutico, pela circular AC 20-115D da autoridade de aviação dos EUA — https://www.faa.gov/regulations_policies/advisory_circulars/index.cfm/go/document.information/documentID/1032046
- ETSI EN 303 645, segurança de IoT de consumo — https://www.etsi.org/deliver/etsi_en/303600_303699/303645/
- MISRA C, codificação restrita — https://misra.org.uk/
- O setor automotivo tem norma própria de segurança funcional; a página oficial não abriu nesta pesquisa e por isso não é citada aqui.
