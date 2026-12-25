---
assunto: apis-e-contratos
topico: design-de-cli
resumo: "Como projetar uma interface de linha de comando que serve humanos e automação: gramática de comandos, saída estável, fluxos stdout/stderr, códigos de saída, precedência de configuração, segurança em operações destrutivas e compatibilidade."
quando_ler: "ao projetar, estender ou depreciar uma ferramenta de linha de comando, ou ao decidir o formato de saída e os códigos de saída de qualquer programa que scripts vão chamar"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/07-convencoes-de-representacao-de-dados, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/21-design-de-sdk, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor]
---
# Design de CLI

## Conceitos

**CLI como interface e como contrato.** Uma CLI é uma API cujo cliente é, ao mesmo tempo, uma pessoa digitando e um programa (script, pipeline de automação, outro processo) chamando. A pessoa tolera mudança de texto; o script não. Todo elemento observável por um script é contrato: nomes de comandos e subcomandos, nomes e semântica de opções, ordem e significado de operandos, formato da saída estruturada, códigos de saída, variáveis de ambiente lidas, arquivos de configuração lidos e escritos, e o que vai para cada fluxo de saída.

**Anatomia de uma invocação.**

- **Programa**: nome do executável.
- **Subcomando**: verbo ou grupo (`<programa> <substantivo> <verbo>`), quando a ferramenta tem várias capacidades relacionadas que compartilham opções globais, ajuda e configuração.
- **Opção (flag)**: argumento nomeado, com forma curta (`-r`, um caractere) e/ou longa (`--recursive`). Pode ser booleana ou receber valor.
- **Operando (argumento posicional)**: o objeto sobre o qual o comando age (arquivo, identificador).
- **`--`**: marca o fim das opções; tudo depois é operando, mesmo começando com hífen.
- **`-` como operando de arquivo**: significa entrada padrão ou saída padrão.

**Três canais de saída, três papéis.**

- **stdout**: resultado primário do comando, inclusive o legível por máquina. É o que será encadeado.
- **stderr**: diagnósticos, avisos, progresso, erros, logs. Chega ao humano mesmo quando stdout está redirecionado.
- **Código de saída**: veredito para o processo chamador. Zero é sucesso; não zero é falha.

**Dois públicos, uma ferramenta.** Detectar se stdout/stderr/stdin são terminais interativos (TTY) é o mecanismo que separa os modos. Em TTY: cor, tabelas alinhadas, barras de progresso, prompts. Fora de TTY: texto simples, sem animação, sem prompt, saída estável.

**Superfícies de estabilidade (do mais para o menos estável).**

1. Código de saída e separação stdout/stderr.
2. Saída estruturada explícita (`--json`, `--plain`): contrato versionado.
3. Nomes de comandos, opções e variáveis de ambiente.
4. Semântica dos operandos e valores padrão.
5. Saída humana (tabelas, frases, cores): livre para mudar, e a documentação deve dizer isso.

**Por que existe a disciplina.** Scripts escritos contra uma CLI vivem anos sem manutenção. Uma troca silenciosa de formato, de código de saída ou de padrão quebra automação de terceiros sem que o autor da CLI veja. Ao mesmo tempo, uma CLI hostil a humanos (sem ajuda, sem exemplos, erros crípticos) não é adotada. O projeto equilibra os dois.

**Filosofia herdada.** Programas pequenos que fazem uma coisa e compõem por texto de linha e fluxos padrão; regra do silêncio (nada a dizer, nada impresso, mas silêncio total pode parecer travamento: mensagem breve de sucesso em ação com efeito colateral); falhar de modo fácil de diagnosticar; construir sobre o conhecimento prévio do usuário (convenções) em vez de inventar sintaxe.

## Regras

### Gramática: comandos, subcomandos, opções, operandos

1. **DEVE** usar uma biblioteca de análise de argumentos madura em vez de parser artesanal. Porque: ela entrega ajuda, validação, agrupamento de opções, `--` e sugestão de erro de digitação de graça e de modo consistente.
2. **DEVE** seguir as convenções de sintaxe de utilitários estabelecidas: opções antes de operandos, `--` encerra opções, opções curtas booleanas agrupáveis, valor de opção como argumento separado (ou `--opcao=valor` na forma longa), `-` para entrada/saída padrão. Porque: usuários e scripts já conhecem; desvio gera surpresa e bugs de quoting.
3. **DEVE** dar a toda opção curta uma forma longa equivalente; forma longa é a usada em scripts e documentação. Porque: legibilidade e manutenção do script; curtas ficam para o uso interativo.
4. **DEVERIA** reservar opções curtas (um caractere) para as mais frequentes. Porque: o espaço é pequeno e curtas queimadas não voltam; opção longa sem curta é sempre possível depois, o inverso é raro.
5. **DEVE** reutilizar nomes convencionais com o significado convencional: ajuda (`-h/--help`), versão (`--version`), simulação (`-n/--dry-run`), forçar (`-f/--force`), silenciar (`-q/--quiet`), saída (`-o/--output`), todos (`-a/--all`), depuração (`--debug`), formato JSON (`--json`), porta, usuário. Porque: consistência é o que torna a CLI adivinhável.
6. **EVITAR** `-v` sem definição explícita. Porque: significa "verboso" em umas ferramentas e "versão" em outras; se usar, documente e seja consistente.
7. **DEVERIA** preferir opção nomeada a operando posicional quando houver mais de um tipo de operando. Um tipo de operando posicional é aceitável (repetível para aplicar a ação a muitos objetos); dois é suspeito; três é erro. Porque: opções nomeadas são autoexplicativas, independem de ordem, permitem autocompletar e mensagens de erro melhores, e deixam espaço para evolução. Exceção: ação primária óbvia como `copiar origem destino`.
8. **DEVE** tornar a ordem de opções irrelevante entre si, e aceitar opções globais antes e depois do subcomando quando viável. Porque: usuários acrescentam opções no fim da linha reaproveitada do histórico.
9. **DEVERIA** entregar operandos de entrada como posicionais e saída por opção (`-o/--output`). Porque: evita sobrescrever arquivo por engano e mantém a regra "posicionais são entradas".
10. **DEVE**, quando o valor de uma opção for opcional, usar palavra-chave explícita (`none`, `auto`) em vez de valor vazio. Porque: valor opcional ou vazio gera ambiguidade na análise (consome o próximo operando?).
11. **DEVE** estruturar subcomandos com padrão consistente: ou `substantivo verbo` (mais comum em ferramentas grandes) ou `verbo substantivo`, nunca misturar; mesmo verbo para a mesma ação em todos os tipos de objeto (`criar`, `listar`, `remover`, `mostrar`). Porque: quem aprendeu um grupo prevê os outros.
12. **EVITAR** subcomandos de nomes quase iguais com semânticas diferentes (`atualizar` versus `promover`, `update` versus `upgrade`). Porque: confusão e erro operacional.
13. **DEVE** fazer o comando raiz, sem argumentos, listar os subcomandos (ou mostrar ajuda concisa se a ferramenta tem comando único). **EVITAR** ação padrão implícita que roda algo sem subcomando. Porque: subcomando padrão que absorve entrada desconhecida impede criar subcomandos novos com esse nome depois.
14. **EVITAR** aceitar prefixos arbitrários de subcomandos ou opções como abreviação implícita. **DEVERIA** oferecer apelidos (aliases) explícitos e estáveis. Porque: adicionar um subcomando novo passa a mudar a interpretação de abreviações já usadas em scripts, quebrando-os.
15. **DEVE** nomear o programa em minúsculas, curto, memorável, sem colidir com utilitários comuns do sistema; hífen só se necessário. Porque: é digitado milhares de vezes e disputa o mesmo espaço de nomes do sistema.
16. **DEVERIA** escolher nomes de subcomando em uma só palavra minúscula; se precisar de várias, hífen. **EVITAR** subcomando `listar` redundante quando a raiz do substantivo já lista. Porque: reduz superfície e variação.

### Entrada, interatividade e automação

17. **DEVE** prompt apenas quando stdin for TTY. Porque: prompt em pipeline trava o job até o timeout externo.
18. **DEVE** oferecer equivalente por opção ou operando para todo prompt, e uma opção global `--no-input` (ou equivalente) que desliga todos os prompts. Com ela, se faltar dado obrigatório, **DEVE** falhar com mensagem que diz exatamente qual opção passar. Porque: interatividade é conveniência, nunca requisito; automação exige falha rápida e explicável.
19. **DEVE** ler senhas e segredos digitados com eco desligado. Porque: evita exposição na tela e em gravações de terminal.
20. **DEVE** aceitar segredos por arquivo, entrada padrão ou integração com cofre, e **EVITAR** aceitá-los como valor de opção na linha de comando. Porque: argumentos aparecem em listagem de processos e no histórico do shell. Do ponto de vista de ergonomia: ofereça uma opção do tipo `--password-file` ou leitura de stdin, e um fluxo de login interativo que guarda credencial em armazenamento adequado. Gestão de segredos em si: [../seguranca-por-design/](../seguranca-por-design/). Mecanismo de autenticação: [../identidade-e-acesso/](../identidade-e-acesso/).
21. **EVITAR** ler segredos de variáveis de ambiente como mecanismo primário. Porque: vazam por inspeção de processo, logs, metadados de contêiner e serviços; se a plataforma exigir (ambientes de automação sem arquivo), documente como exceção e ofereça a alternativa por arquivo. *Nota minoritária no fim de Decisões.*
22. **DEVE**, quando esperar dados por pipe e stdin for um terminal, mostrar ajuda ou mensagem em stderr e sair, em vez de ficar esperando em silêncio. Porque: parece travado.
23. **DEVE** garantir que Ctrl-C (SIGINT) encerra rápido, imprime mensagem imediata, tem limite de tempo na limpeza e permite segundo Ctrl-C para pular a limpeza (avisando o efeito se for destrutivo). Porque: o usuário precisa sempre de uma saída; cleanup lento não pode prender o terminal.
24. **DEVERIA** projetar para "crash-only": exigir o mínimo de limpeza, adiar limpeza para a próxima execução, e tolerar partida após execução interrompida. Porque: processos são mortos por sinal, timeout e falta de energia.

### Saída e fluxos

25. **DEVE** enviar o resultado primário para stdout e tudo o mais (avisos, progresso, erros, diagnóstico, logs) para stderr. Porque: `programa | outro` e `programa > arquivo` devem carregar só dado; mensagens de aviso não podem contaminar o pipe nem se perder.
26. **DEVE** detectar TTY por fluxo (stdout e stderr separadamente) e ajustar: cor, animação, largura, paginação, prompts. Porque: `programa > arquivo` não deve gravar sequências de escape, mas stderr ainda pode ser terminal.
27. **DEVE** desativar cor quando: o fluxo não é TTY, a variável de ambiente padronizada de desativação de cor está definida com valor não vazio, o terminal declara-se "burro" (sem capacidades), há opção `--no-color`, ou há variável específica do programa. **DEVERIA** respeitar também a variável padronizada que força cor, e dar à configuração explícita do usuário (opção, arquivo) precedência sobre a variável global. Porque: a variável é dica do usuário para todas as ferramentas, e a opção por invocação é a vontade mais específica.
28. **DEVE** oferecer saída estável legível por máquina como modo explícito, nunca como efeito de TTY: ao menos `--json` (estrutura completa) e, quando a saída humana for tabular, opção de texto simples de um registro por linha, sem alinhamento decorativo, para filtros de linha. Porque: detecção de TTY muda o formato conforme o ambiente e quebra o "funciona no terminal, falha no script"; modo explícito é testável.
29. **DEVE** tratar o formato do modo estruturado como contrato versionado: acrescentar campos é permitido (consumidores devem ignorar campos desconhecidos); remover, renomear ou mudar tipo/semântica exige o processo de deprecação. Porque: ver [./14-compatibilidade-e-evolucao-de-schema.md](./14-compatibilidade-e-evolucao-de-schema.md).
30. **DEVE** documentar que a saída humana pode mudar a qualquer momento e que scripts devem usar o modo estruturado. Porque: libera a evolução da experiência humana sem culpa.
31. **DEVERIA** fazer a saída humana tabular ser "amigável a filtro de linha": uma linha por registro, uma linha de cabeçalho, colunas separadas por espaço ou tabulação, sem caixas ASCII nem seções de decoração; oferecer opções para escolher colunas, ocultar cabeçalho, não truncar, filtrar e ordenar. Porque: usuários combinam com ferramentas de linha sem precisar de analisador.
32. **DEVE** em modo estruturado imprimir somente o documento (nada de banner, aviso ou dica em stdout), e em caso de erro não imprimir JSON parcial inválido em stdout. Porque: um byte extra quebra o consumidor.
33. **DEVERIA** imprimir confirmação curta de ações que mudam estado, dizendo o que mudou (principalmente se o resultado difere do pedido) e sugerindo o próximo comando; **DEVERIA** oferecer `-q/--quiet` para suprimir mensagens não essenciais. Porque: silêncio total parece falha em uso humano; scripts querem silêncio.
34. **DEVE** deixar claro quando o programa lê/escreve arquivos não passados como argumento ou contata servidores remotos (exceto cache). Porque: efeitos ocultos surpreendem e têm implicação de segurança.
35. **DEVERIA** esconder informação de desenvolvedor (rastros, níveis de log, IDs internos) atrás de modo verboso/depuração. Porque: stderr não é arquivo de log, e ruído esconde o que importa.
36. **DEVE** paginar saída longa só se stdin e stdout forem TTY; **DEVE** respeitar a variável de ambiente de paginador do usuário. Porque: paginação quebra pipes e jobs sem terminal.
37. **DEVERIA** responder algo em até ~100 ms, imprimindo antes de iniciar chamadas de rede. **DEVERIA** manter o tempo típico de comando na faixa de centenas de milissegundos; acima de ~2 s o uso vira esporádico. Porque: a sensação de travamento leva ao abandono ou a Ctrl-C.
38. **DEVE** mostrar progresso em operações longas (contador, etapas, estimativa) apenas em TTY, em stderr; fora de TTY, imprimir linhas discretas de marco (início, fim) ou nada. Se o progresso escondeu logs e houve erro, **DEVE** exibir os logs escondidos. Porque: barras animadas poluem logs de CI e escondem a causa da falha. Operações realmente assíncronas no servidor: ver [./13-operacoes-de-longa-duracao.md](./13-operacoes-de-longa-duracao.md).

### Códigos de saída

39. **DEVE** sair com 0 em sucesso e não zero em qualquer falha, inclusive falha parcial (ver regra 41). Porque: é o único canal confiável para encadeamento (`&&`, `if`, `set -e`).
40. **DEVE** evitar códigos já reservados pelo shell e pelo sistema: 126 (não executável), 127 (não encontrado), 128+n (morto por sinal n; 130 para Ctrl-C), e **DEVERIA** evitar 2 quando conflitar com "uso incorreto" da convenção local e 255. Porque: o chamador já os interpreta.
41. **DEVERIA** mapear os modos de falha mais importantes para poucos códigos documentados e estáveis (uso incorreto/argumento inválido; dado ausente; sem permissão; indisponibilidade de dependência; conflito; interrupção) e usar um código genérico (1) para o resto. Falha parcial em lote **DEVE** ter código distinto de sucesso total e de falha total, ou ao menos não zero. Porque: automação precisa distinguir "tente de novo" de "corrija a entrada". Os códigos documentados são contrato (superfície 1).
42. **DEVERIA** respeitar o sentido dos códigos já convencionados (64 a 78, em que 75 é falha temporária que convida a repetir) e, para sentido próprio, usar um número livre acima deles e até 113. Porque: scripts que seguem a convenção repetem sozinhos no 75; dar a ele outro sentido causa reprocessamento.
43. **DEVE** ter comandos de consulta com semântica de saída documentada: se "nada encontrado" for estado normal, definir se é 0 com saída vazia ou código próprio. Porque: ferramenta de teste/pesquisa que usa código para responder é uso legítimo, mas precisa ser explícito.
44. **EVITAR** devolver 0 após imprimir erro. Porque: scripts concluem "deu certo" e seguem.

### Erros e ajuda

45. **DEVE** capturar erros esperados e reescrevê-los para humanos: o que falhou, por que, e o que fazer (opção a corrigir, comando a rodar). **DEVERIA** incluir código de erro estável, título, descrição, correção e URL de mais informação. Porque: erro acionável reduz suporte; código estável permite busca e tratamento. Formato de erro de API: [./10-formato-de-erro.md](./10-formato-de-erro.md).
46. **DEVERIA** agrupar erros repetidos sob um cabeçalho explicativo, e pôr a informação mais importante por último (onde o olho cai). Porque: sinal sobre ruído.
47. **DEVERIA** em erro inesperado imprimir detalhe de depuração (de preferência gravado em arquivo) e instruções de reporte de defeito. Porque: o autor precisa de dados reproduzíveis.
48. **DEVE** validar entradas cedo, antes de qualquer efeito, e falhar com mensagem útil. Porque: falha após metade do efeito é a pior.
49. **DEVE** mostrar ajuda completa com `-h` e `--help` (inclusive por subcomando), ignorando os demais argumentos, e **EVITAR** reusar `-h` para outra coisa. Também aceitar a forma `help <subcomando>` em ferramentas com subcomandos. **DEVE** suportar `--version` (e `version` em ferramentas multicomando). Porque: é a primeira coisa que qualquer usuário tenta.
50. **DEVE** mostrar ajuda concisa quando faltar argumento obrigatório: descrição, um ou dois exemplos, lista das opções e ponteiro para `--help`. Porque: guia o próximo passo sem despejar manual.
51. **DEVERIA** na ajuda: exemplos primeiro, comandos e opções mais usados primeiro, link para documentação online (de preferência por subcomando), link de suporte no topo. Uma linha de descrição por comando/opção. Porque: ajuda é lida com pressa. Ver [./23-documentacao-e-experiencia-do-desenvolvedor.md](./23-documentacao-e-experiencia-do-desenvolvedor.md).
52. **DEVERIA** sugerir o comando provável em erro de digitação, perguntando antes de executar; **EVITAR** corrigir e executar automaticamente. Porque: autocorreção silenciosa esconde erro lógico e congela sintaxe não oficial.
53. **DEVERIA** oferecer autocompletar de shell para subcomandos, opções e valores dinâmicos, e documentação offline (ajuda embutida, manual de página). Porque: autocompletar é descoberta e só funciona bem com opções nomeadas; documentação embutida casa com a versão instalada.

### Operações destrutivas

54. **DEVE** escalar a confirmação à gravidade: **leve** (remover um arquivo, em comando cujo nome já diz a ação) sem confirmação, ou opcional; **moderada** (apagar diretório, recurso remoto) com confirmação e, se possível, simulação; **severa** (apagar aplicação/servidor inteiro) com confirmação difícil de dar por acidente (digitar o nome do recurso) e equivalente scriptável (`--confirm=<nome>`). Porque: confirmação constante vira reflexo e deixa de proteger.
55. **DEVE** exigir, fora de TTY, a opção explícita de forçar ou confirmar nominalmente, em vez de assumir sim ou ficar esperando. Porque: scripts não devem apagar por padrão nem travar.
56. **DEVERIA** oferecer simulação (`--dry-run`) em toda operação com efeito em lote ou irreversível; a simulação deve executar a mesma validação e produzir o mesmo plano (o que seria criado/alterado/removido), com efeito nenhum, e código de saída coerente com o que a execução real devolveria. Porque: permite revisão antes do efeito; saída da simulação em modo estruturado também é contrato.
57. **DEVERIA** tornar operações idempotentes sempre que possível (rodar duas vezes dá o mesmo estado), e retomáveis após falha transitória. Porque: scripts repetem; ver [./12-idempotency-keys.md](./12-idempotency-keys.md).
58. **DEVE** vigiar riscos escondidos, como mudança de configuração que implicitamente remove muitos recursos, e tratá-los como operação destrutiva. Porque: o usuário não leu o efeito.

### Configuração

59. **DEVE** classificar cada parâmetro: por invocação (nível de depuração, simulação) em opção e talvez variável de ambiente; por usuário ou máquina (proxy, cor, caminhos) em opção, variável de ambiente e talvez arquivo de usuário; por projeto e compartilhado (versionado) em arquivo específico do comando. Porque: define onde cada decisão mora e quem pode mudá-la.
60. **DEVE** aplicar precedência fixa, documentada e igual em todos os subcomandos, da mais alta para a mais baixa: opção na linha de comando; variável de ambiente do processo; arquivo de projeto; arquivo de usuário; arquivo do sistema; padrão embutido. Porque: o valor mais específico e mais recente vence; precedência surpresa é a maior fonte de "por que isso está usando outro valor?".
61. **DEVERIA** oferecer comando que mostra o valor efetivo de cada parâmetro e de onde veio. Porque: depurar precedência exige proveniência.
62. **DEVERIA** seguir a convenção de diretórios padrão da plataforma para configuração, dados e cache, em vez de arquivos soltos no diretório pessoal. Porque: respeita o usuário e permite limpeza. Configuração em runtime de serviços (não de CLI) fica fora deste tópico: ver [../infraestrutura-e-runtime/](../infraestrutura-e-runtime/).
63. **DEVE** pedir consentimento antes de alterar configuração que pertence a outro programa, preferir criar arquivo novo a editar um compartilhado, e se precisar editar, marcar o trecho acrescentado com comentário datado. Porque: efeito colateral fora do território é invasivo.
64. **DEVERIA** usar prefixo próprio em variáveis de ambiente (maiúsculas, dígitos e sublinhado, sem iniciar por dígito), valor em linha única, sem reutilizar nomes amplamente conhecidos. Respeitar as variáveis padrão do ambiente: proxy, editor, paginador, diretório temporário, home, largura do terminal, cor. Porque: evita colisão e herda preferências do usuário.
65. **DEVERIA** ler variáveis de projeto de um arquivo local de ambiente apenas como conveniência, sem tratá-lo como substituto de arquivo de configuração tipado. Porque: costuma não ser versionado, não ter tipo e guardar credenciais.

### Compatibilidade, deprecação e distribuição

66. **DEVE** tratar toda superfície da seção Conceitos (1 a 4) como compromisso: mudar de forma gradual e aditiva. Porque: scripts de terceiros não mudam no ritmo da CLI.
67. **DEVE** preferir acrescentar nova opção ou subcomando a mudar o comportamento de existente; se mudar padrão, tratar como quebra. Porque: padrão mudado altera o que scripts antigos fazem sem aviso.
68. **DEVE** ao depreciar: manter o comportamento antigo por um período anunciado; avisar em stderr (não em stdout) quando o item depreciado é usado, com o caminho de migração; permitir silenciar o aviso por opção ou variável; parar de avisar quando o usuário migrou; só então remover, em versão maior. Porque: aviso em stdout corrompe o dado; aviso eterno ensina a ignorar. Política geral: [./17-deprecacao-e-sunset.md](./17-deprecacao-e-sunset.md) e [./16-versionamento-de-api.md](./16-versionamento-de-api.md).
69. **DEVERIA** deixar itens experimentais marcados como tal na ajuda e na saída estruturada, com aviso de instabilidade. Porque: dá liberdade de mudar sem violar contrato.
70. **DEVERIA** distribuir como executável único quando viável; senão, por gerenciador de pacotes da plataforma (para remoção limpa); deixar o mínimo de resíduo; documentar desinstalação junto da instalação. **DEVERIA** expor `--version` com informação suficiente para reproduzir e para o script exigir versão mínima. Porque: instalação é o primeiro contato e a versão é parte do contrato. Entrega de artefatos: [../entrega-continua/](../entrega-continua/).
71. **DEVE** pedir consentimento (de preferência opt-in) para coleta de telemetria de uso ou falha, explicar o que, por quê, como é anonimizada e por quanto tempo é guardada, e nunca bloquear a execução esperando a rede de telemetria. Porque: telemetria é efeito oculto e dependência que pode virar bomba-relógio.
72. **DEVERIA** manter dependências mínimas e sem componentes nativos específicos de plataforma. Porque: quebram na instalação do usuário e aumentam tempo e superfície.
73. **EVITAR** depender de serviços externos para funcionamento básico (verificação de atualização síncrona, por exemplo). Porque: a ferramenta deixa de funcionar offline ou quando o serviço some. Verificação de atualização, se existir, assíncrona, com cache, desligável e fora de TTY desativada por padrão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A ferramenta tem várias capacidades relacionadas | Subcomandos com padrão `substantivo verbo` consistente e opções globais compartilhadas | Comando único, sem subcomandos |
| Há mais de um tipo de operando | Opções nomeadas | Um operando posicional (repetível) |
| Scripts vão consumir a saída | `--json` (e texto simples por linha), contrato versionado | Só saída humana, avisando que não é estável |
| O comando precisa de dado que o usuário pode não dar | Prompt só em TTY, com opção equivalente e `--no-input` | Falhar com a opção que faltou |
| Operação destrutiva leve | Sem confirmação ou confirmação simples | Moderada: confirmar e oferecer simulação; severa: digitar o nome |
| Execução fora de TTY e operação destrutiva | Exigir forçar/confirmar nominalmente | Nunca assumir sim |
| Valor pode vir de várias fontes | Opção > ambiente > projeto > usuário > sistema > padrão | Documentar a precedência escolhida e mostrar proveniência |
| Precisa de segredo | Arquivo, stdin ou armazenamento de credencial; prompt sem eco | Variável de ambiente só como exceção documentada |
| Falhas têm causas distinguíveis pelo chamador | Poucos códigos de saída documentados | 0 e 1 |
| Preciso mudar nome, padrão ou formato | Acrescentar o novo, avisar em stderr sobre o antigo, remover em versão maior | Marcar como experimental desde o início |
| Progresso de operação longa | Indicador em stderr se TTY; marcos discretos se não | Nada, se rápida |
| Quero abreviações de comandos | Apelidos explícitos e estáveis | Nenhuma abreviação implícita |
| Quero "corrigir" erro de digitação | Sugerir e perguntar | Apenas falhar com a sugestão |

> Nota (posição minoritária): a convenção dominante é não ler segredos de variáveis de ambiente. Na prática, ambientes de automação (jobs efêmeros sem sistema de arquivos persistente) usam a variável como forma de injeção de credencial, e ferramentas populares a aceitam. Adote como exceção documentada, nunca como único caminho.

> Nota (posição minoritária): a convenção de nomes de utilitário e de opção em POSIX (2 a 9 caracteres, só opções de um caractere) é mais restritiva que a prática moderna (opções longas, subcomandos, nomes mais longos). Adote o núcleo de sintaxe (opções antes de operandos, `--`, `-`) e as opções longas da prática GNU; trate a restrição de tamanho como conselho. Também há divergência de estilo para subcomandos aninhados (espaço versus dois-pontos): escolha um e mantenha.

> Nota (posição minoritária): alguns guias recomendam nunca usar comando `listar` e deixar a raiz do substantivo listar; outros usam `listar` explícito. Importa a consistência dentro da ferramenta.

## Checklist

**Ao planejar**

- [ ] Listei a superfície de contrato: comandos, opções, variáveis de ambiente, arquivos de configuração, formato estruturado, códigos de saída, fluxos.
- [ ] Defini quem chama (humano, script, ambos) e o modo estruturado que scripts devem usar.
- [ ] Escolhi o padrão de nomes (`substantivo verbo` ou outro) e o vocabulário de verbos, e o apliquei a todos os grupos.
- [ ] Mapeei cada prompt a uma opção equivalente e defini `--no-input`.
- [ ] Classifiquei as operações por gravidade e defini confirmação, simulação e opção de forçar/confirmar nominalmente.
- [ ] Defini a tabela de códigos de saída (sucesso, uso incorreto, falhas principais, falha parcial, interrupção) e evitei os reservados.
- [ ] Defini a precedência de configuração e o comando que mostra o valor efetivo e sua origem.
- [ ] Defini como credenciais entram (arquivo, stdin, login interativo), sem valor em argumento.
- [ ] Defini política de compatibilidade e deprecação (prazo, aviso em stderr, versão de remoção).
- [ ] Defini a forma de distribuição, atualização, desinstalação e a política de telemetria (opt-in).

**Ao revisar**

- [ ] Resultado em stdout; mensagens, progresso e erros em stderr.
- [ ] Sem TTY: sem cor, sem animação, sem prompt, sem paginador.
- [ ] Cor desligada por: não TTY, variável padronizada, terminal sem capacidades, `--no-color`.
- [ ] `--json` imprime só o documento; nada mais em stdout; erro não deixa JSON truncado.
- [ ] Tabela humana tem uma linha por registro e funciona com filtros de linha.
- [ ] Todo erro esperado diz o que, por que e como corrigir; erro retorna não zero.
- [ ] `-h/--help` funciona em qualquer posição e em subcomandos; `--version` existe; há exemplos na ajuda.
- [ ] Opções curtas têm longas; nomes convencionais com significado convencional; `-v` não ambíguo.
- [ ] Comando raiz sem argumentos não executa nada; não há subcomando padrão implícito nem abreviações implícitas.
- [ ] Operação destrutiva: confirmação proporcional; fora de TTY exige forçar/confirmar nominalmente; simulação disponível.
- [ ] Precedência opção > ambiente > arquivos > padrão é testada com um teste por camada.
- [ ] Ctrl-C encerra rápido; segunda interrupção pula limpeza; reexecução após interrupção funciona.
- [ ] Mudança de formato estruturado, código de saída ou padrão passou pelo processo de deprecação; teste de contrato (golden) cobre saída estruturada e códigos.
- [ ] Telemetria desligada por padrão ou claramente divulgada e desativável; sem chamada de rede bloqueante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mensagem de erro impressa em stdout e código de saída 0 | Erro em stderr, saída não zero |
| Aviso ou banner misturado ao JSON em stdout | Tudo que não é dado vai para stderr; modo estruturado só emite o documento |
| Formato muda conforme a saída é terminal ou pipe, sem opção explícita | Modo estruturado explícito (`--json`, texto simples); TTY só altera cosmética |
| Script quebra após "melhoria" da tabela humana | Documentar que a saída humana é instável; mover o contrato para o modo estruturado |
| Comando trava esperando "Continuar? [s/N]" em CI | Prompt só em TTY; exigir opção de forçar/confirmar nominalmente fora de TTY; `--no-input` |
| Prompt sem opção equivalente | Toda pergunta tem opção ou operando |
| Senha como `--password valor` | Arquivo, stdin, prompt sem eco, login interativo |
| Três operandos posicionais com significados diferentes | Opções nomeadas |
| Subcomando padrão que "adivinha" o que fazer | Exigir subcomando; sem argumentos, listar ajuda |
| Abreviação implícita de subcomando que virou dependência de scripts | Apelidos explícitos; congelar o que já foi exposto |
| Exit code 1 para toda falha | Poucos códigos documentados por modo de falha |
| Código personalizado 127 ou 130 | Evitar códigos reservados |
| Opção destrutiva é o padrão e não há simulação | Padrão seguro, `--dry-run`, confirmação proporcional |
| Confirmação em toda operação, até a trivial | Escalar por gravidade; confirmação trivial vira reflexo |
| Precedência diferente por subcomando ou não documentada | Uma regra, central, com comando de proveniência |
| Arquivos de configuração espalhados no diretório pessoal | Diretórios padrão da plataforma |
| Barra de progresso em log de CI | Animação só em TTY; marcos discretos fora dele |
| Silêncio de minutos sem mensagem | Mensagem inicial rápida e progresso |
| Renomear opção ou subcomando sem aviso | Manter o antigo como apelido, avisar em stderr, remover em versão maior |
| Aviso de deprecação em stdout, ou que nunca cessa | Aviso em stderr, silenciável, cessa após migração |
| Verificação de atualização síncrona no início | Assíncrona, em cache, desligável |
| Telemetria ativada sem aviso | Opt-in ou divulgação clara e desativação fácil |
| Ajuda só em página web | Ajuda embutida, versionada com o binário, com exemplos |
| Autocorreção silenciosa de comando digitado errado | Sugerir e perguntar |

## Exemplo agnóstico

Ferramenta fictícia `gerenciador` que administra "recursos" remotos.

**Gramática (substantivo verbo; opções longas; opções globais aceitas em qualquer posição)**

```
gerenciador recurso criar  --nome <nome> [--tamanho <n>] [--json]
gerenciador recurso listar [--filtro <expr>] [--ordenar <campo>] [--json | --plain]
gerenciador recurso mostrar <id> [--json]
gerenciador recurso remover <id>... [--dry-run] [--force | --confirm <nome>] [--no-input]
gerenciador configuracao mostrar [--origem]
gerenciador ajuda [<subcomando>]
opções globais: -h --help  --version  -q --quiet  --no-color  --no-input  --debug
```

**Contrato de fluxos e códigos**

```
stdout : resultado primário (tabela humana em TTY; documento em --json; linhas em --plain)
stderr : progresso, avisos, erros, dicas, avisos de deprecação
saída  : 0 sucesso
         1 falha genérica
         64 uso incorreto (opção desconhecida, operando ausente)
         69 serviço indisponível
         77 sem permissão
         75 falha temporária: vale repetir o mesmo comando
         80 falha parcial em lote (alguns itens falharam; ver stderr e --json antes de repetir)
         81 recurso não encontrado
         82 conflito (já existe com configuração diferente)
         130 interrompido por Ctrl-C
```

**Saída estruturada (contrato versionado, campos aditivos)**

```
$ gerenciador recurso listar --json
{ "versao_schema": 1,
  "itens": [ { "id": "r-001", "nome": "alfa", "tamanho": 3, "estado": "ativo" } ] }
```

**Remoção com proteção graduada**

```
funcao remover(ids, dry_run, force, confirm, no_input, tty):
    validar(ids)                                   # antes de qualquer efeito
    plano = resolver_recursos(ids)
    se dry_run:
        imprimir_stderr_ou_stdout_estruturado(plano)   # mesma validação, zero efeito
        sair(0 se plano_valido senao 64)
    gravidade = classificar(plano)                 # leve | moderada | severa
    se gravidade == severa:
        se confirm != plano.nome_do_recurso:
            se tty e nao no_input:
                se ler("digite o nome para confirmar") != plano.nome: sair(1)
            senao:
                erro("operação severa: passe --confirm <nome>"); sair(64)
    senao se gravidade == moderada e nao force:
        se tty e nao no_input:
            se nao confirmar("remover N recursos?"): sair(1)
        senao:
            erro("passe --force para remover sem confirmação"); sair(64)
    resultado = executar(plano)
    stderr("removidos: N")                         # confirmação curta
    sair(0 se resultado.ok senao 80 se resultado.parcial senao 1)
```

**Precedência (valor de "região")**

```
regiao = primeiro_definido(
    opcao("--regiao"),             # por invocação
    ambiente("GERENCIADOR_REGIAO"),
    arquivo_projeto("regiao"),     # versionado com o projeto
    arquivo_usuario("regiao"),
    arquivo_sistema("regiao"),
    "padrao-embutido")
# "configuracao mostrar --origem" imprime: regiao = X (origem: arquivo_usuario)
```

**Deprecação**

```
# versão N   : opção antiga --tamanho-maximo continua aceita; stderr: "obsoleta; use --tamanho; remoção na versão (N+2).0"
# versão N+1 : mesmo aviso; silenciável por GERENCIADOR_SEM_AVISO_DEPRECACAO=1
# versão N+2 : removida; usar a antiga é erro de uso (64) com a instrução de migração
```

## Referências

**Livros**

- Eric S. Raymond, *The Art of Unix Programming*, cap. 1 (filosofia: regras de composição, silêncio, reparo, menor surpresa) e cap. 10 (configuração) — (não aberto: citado por conhecimento consolidado). As 17 regras do cap. 1 foram confirmadas na lista aberta em https://en.wikipedia.org/wiki/Unix_philosophy (a página lista as regras sem explicação) — embasa: composição por programas pequenos, "evite saída desnecessária", "falhe de modo fácil de diagnosticar", "construa sobre o conhecimento esperado do usuário".
- Brian W. Kernighan e Rob Pike, *The Unix Programming Environment*, cap. 4 (Filters) — (não aberto: citado por conhecimento consolidado; só o sumário do cap. 4 apareceu em resultado de busca, sem abrir a página) — embasa: programas que sem operandos leem stdin e escrevem stdout (filtros).
- David Bryant Copeland, *Build Awesome Command-Line Applications in Ruby 2*, cap. 1 e 2 — (não aberto: citado por conhecimento consolidado) — embasa: o conceito de CLI como ferramenta composta com opções curtas e longas, ajuda e códigos de saída; confirmado em essência por https://clig.dev/.

**Artigos/papers**

- The Open Group, *Base Specifications, Utility Conventions (cap. 12: Utility Argument Syntax e Utility Syntax Guidelines)* — https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap12.html (edição de 2024) — embasa: guidelines 1 a 14 de sintaxe (opções, operandos, `--`, `-`, agrupamento, opção antes de operando, option-arguments não opcionais).
- Free Software Foundation, *GNU Coding Standards, Command-Line Interfaces* — https://www.gnu.org/prep/standards/html_node/Command_002dLine-Interfaces.html — embasa: `--version` e `--help`, opções longas equivalentes às curtas, nomes longos consistentes, saída por `-o/--output`.
- *sysexits.h(3head)*, página de manual do Linux — https://man7.org/linux/man-pages/man3/sysexits.h.3head.html — embasa: códigos 64 a 78 e o sentido de cada um; 69 indisponível, 75 falha temporária a repetir depois.
- Mendel Cooper, *Advanced Bash-Scripting Guide, Appendix E: Exit Codes With Special Meanings* — https://tldp.org/LDP/abs/html/exitcodes.html — embasa: códigos reservados 2, 126, 127, 128+n, 130 e a faixa de códigos de usuário 64 a 113.

**Blogs**

- Jeff Dickey, *12 Factor CLI Apps* (lido na transcrição resumida em https://www.charlesreid1.com/wiki/12_Factor_CLI_Apps; a página original em medium.com retornou 403) — https://www.charlesreid1.com/wiki/12_Factor_CLI_Apps — embasa: ajuda, opções em vez de operandos, `--version`, stdout/stderr, erros com código/título/descrição/correção/URL, cor e fallback sem TTY, prompt sem exigir, tabelas simples, velocidade 100–500 ms, subcomandos sem ação padrão, diretórios padrão.

**Sites/guias de referência**

- Aanand Prasad, Ben Firshman, Carl Tashian, Eva Parish, *Command Line Interface Guidelines* — https://clig.dev/ — embasa: filosofia, saída (TTY, JSON, `--plain`), cor, progresso, erros, argumentos e opções, confirmação por gravidade, configuração e precedência, variáveis de ambiente, segredos, compatibilidade futura, distribuição, telemetria.
- Heroku, *CLI Style Guide* — https://devcenter.heroku.com/articles/cli-style-guide — embasa: preferir opções a operandos, prompts sempre contornáveis, stdout versus stderr, tabelas amigáveis a filtro de linha, `--json`, estabilidade de saída após disponibilidade geral (acrescentar pode, modificar não).
- no-color.org, *NO_COLOR* — https://no-color.org/ — embasa: variável de ambiente padronizada de desativação de cor, valor não vazio, precedência de opção e arquivo do usuário, só cor (não negrito/sublinhado).
