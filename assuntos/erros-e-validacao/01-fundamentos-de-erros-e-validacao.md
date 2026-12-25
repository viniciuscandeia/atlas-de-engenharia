---
assunto: erros-e-validacao
topico: fundamentos-de-erros-e-validacao
resumo: "Vocabulário e modelo mental de erros e validação: falta, erro e falha; defeito de programação, falha esperada e entrada inválida; custo do caminho de erro; propriedades do bom tratamento; divisão entre validação e tratamento."
quando_ler: "ao iniciar o design de qualquer componente que pode falhar ou receber entrada externa, e antes de ler os demais tópicos de erros e validação"
relacionados: [erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, erros-e-validacao/22-verificacao-dos-caminhos-de-erro, resiliencia-e-tolerancia-a-falhas, design-de-codigo, seguranca-por-design]
---
# Fundamentos de erros e validação

## Conceitos

### Falta, erro e falha

Três termos distintos, encadeados em uma cadeia de causa e efeito:

- **Falta (fault)**: causa hipotética ou adjudicada de um erro. Pode ser um defeito no código, uma configuração errada, um disco com defeito, uma rede que perde pacotes, um operador que digita o comando errado. Pode ser interna ou externa ao sistema. Uma falta pode ficar **dormente** (existe, mas nunca é exercitada) ou **ativa** (produz um erro).
- **Erro (error)**: parte do **estado** do sistema que se desviou do estado correto. É interno: uma variável com valor impossível, uma estrutura corrompida, uma réplica divergente. Muitos erros nunca chegam à fronteira do sistema e são absorvidos ou mascarados.
- **Falha (failure)**: desvio do **serviço entregue** em relação ao serviço correto, observável por quem usa o sistema (usuário, outro sistema, operador). É um evento na fronteira.

Cadeia: **falta ativada → erro (estado interno) → propagação → falha (serviço observável)**. A falha de um componente é uma falta para o componente que o consome, o que repete a cadeia em cada camada e entre sistemas.

Por que a distinção muda a decisão de tratamento:

| Ponto da cadeia | Pergunta de design | Ação típica |
|---|---|---|
| Falta | Dá para impedir que exista ou que seja ativada? | Prevenção (tipos, revisão, remoção por design), remoção por teste |
| Erro | Dá para detectar o estado inválido antes que se propague? | Detecção (verificações, invariantes), recuperação do estado, compensação |
| Falha | Dá para impedir que o erro vire desvio visível? | Tolerância (mascarar, repetir, degradar), comunicação clara a quem consome |

Consequências práticas:

- Tratar a **falha** (mensagem ao usuário) sem tratar o **erro** (estado interno) deixa dados corrompidos para a próxima operação.
- Tratar o **erro** sem remover a **falta** repete o incidente. Registrar e seguir em frente não elimina a causa.
- Tolerância a falhas atua entre erro e falha: o objetivo é que a falta ativada produza erro, mas não falha visível.
- Na linguagem corrente, "erro" costuma designar também a sinalização (exceção, código de retorno). Neste conjunto de tópicos, **erro** quando for o estado inválido, **condição de erro** ou **sinal de erro** quando for o aviso que o código emite. Ver [Taxonomia de erros](./02-taxonomia-de-erros.md).

### Três origens distintas de "algo deu errado"

Fonte dominante entre as referências: separar explicitamente três categorias, porque cada uma exige tratamento oposto.

1. **Defeito de programação (bug)**: o programa violou o que o próprio programador assumia. Índice fora dos limites, valor nulo onde o contrato proibia, estado impossível, pré-condição violada por quem chama. Não era previsto. O estado do programa passa a ser **suspeito**: não há como saber o que ainda é verdadeiro. Não é recuperável no ponto onde ocorre. Resposta: detectar cedo, **abortar a unidade de execução afetada** com diagnóstico rico, corrigir o código.
2. **Falha esperada do ambiente**: o código está correto, mas o mundo não cooperou. Rede indisponível, arquivo ausente, disco cheio, dependência lenta, concorrência perdida em uma atualização, tempo esgotado. É **previsível como classe** (embora não como ocorrência). Resposta: tratar como parte da lógica normal: repetir, usar alternativa, degradar, compensar ou propagar com contexto.
3. **Rejeição legítima de entrada**: o dado vindo de fora não satisfaz as regras. Campo obrigatório vazio, formato inválido, valor fora de faixa, operação não permitida no estado atual. Não é falha do sistema nem defeito: é o sistema funcionando. Resposta: **validação**, resposta clara ao originador, nenhuma alerta operacional.

Teste prático para classificar uma condição:

| Pergunta | Se sim |
|---|---|
| O código que chama poderia ter evitado a condição com a informação que tinha? | Defeito de programação (violação de contrato) |
| A condição depende de algo fora do controle do programa e pode ocorrer com código perfeito? | Falha esperada do ambiente |
| A condição nasce do conteúdo de uma entrada vinda de fora da fronteira de confiança? | Entrada inválida (validação) |

Confundir as categorias é a causa mais comum de tratamento ruim:

- Bug tratado como falha esperada: o código "se recupera" de um estado que não deveria existir e continua operando sobre dados suspeitos.
- Falha esperada tratada como bug: o processo cai por um timeout de rede, derrubando o que estava saudável.
- Entrada inválida tratada como falha: operadores recebem alertas por erros de digitação de usuários; ou o inverso, entradas inválidas aceitas por serem tratadas como "problema do chamador".

> Nota (posição minoritária): alguns modelos de linguagem e equipes tratam todo erro como recuperável e deixam o chamador decidir, inclusive para violações de contrato. A posição dominante nas referências consultadas é separar explicitamente bug de erro recuperável e abortar no primeiro caso. A divergência aparece em sistemas onde abortar um processo é caro (processo único, estado em memória sem persistência): ali o raio de contenção do aborto precisa ser projetado antes (ver [Fail fast, asserções e programação defensiva](./03-fail-fast-assercoes-e-programacao-defensiva.md)).

### Tratamento de erros é preocupação de design

O tratamento de erros não é detalhe de implementação a preencher depois do caminho feliz. Ele define:

- a **interface** dos módulos: quais condições cada operação pode sinalizar faz parte do seu contrato, e cada condição adicional aumenta a complexidade que o consumidor precisa carregar;
- a **arquitetura**: onde ficam os pontos de decisão (quem repete, quem traduz, quem aborta, quem informa o usuário);
- a **semântica das operações**: o que significa "falhou" para operações com efeitos parciais, e qual estado resta;
- a **operação**: o que aparece em registros, métricas e alertas, e quanto custa diagnosticar.

Quando o tratamento é deixado para o fim, cada desenvolvedor improvisa: erros engolidos, mensagens inconsistentes, estados parciais, sinais de erro que escapam entre camadas.

Duas formas complementares de reduzir o problema, em ordem de preferência:

1. **Reduzir o número de condições de erro** por design: tornar a operação total sempre que o significado natural permitir (por exemplo, "garantir que o item não exista" em vez de "remover item, falhando se ausente"), usar tipos que tornam estados inválidos irrepresentáveis, projetar o caso normal para cobrir casos especiais. Ver [Redução de casos de erro por design](./21-reducao-de-casos-de-erro-por-design.md).
2. **Tratar bem as condições que sobram**, com pontos de tratamento definidos, sinalização explícita e testes dos caminhos de erro.

Contrapeso: eliminar um erro só é legítimo quando a informação não é necessária fora do módulo. Um módulo que mascara toda falha de comunicação impede a aplicação de detectar perda de mensagens ou queda de um par. O que importa para quem consome deve ser exposto; o que não importa deve ser escondido.

### Custo do caminho de erro

O código de tratamento de erro é estruturalmente o pior código do sistema:

- **Pouco exercitado**: executa raramente, muitas vezes só em produção, sob estresse. Defeitos ficam escondidos até ser tarde.
- **Difícil de testar**: exige induzir a falha (rede cortada, disco cheio, resposta malformada) e verificar o estado resultante, não só o retorno.
- **Dificuldade própria**: ao tratar uma falha o código precisa ou **continuar** (reparar e seguir) ou **abortar e restaurar** um estado consistente. Ambos são difíceis e ambos podem gerar novas falhas dentro do próprio tratamento.
- **Estado inconsistente**: operações interrompidas no meio deixam efeitos parciais. Sem desenho explícito (atomicidade, compensação, idempotência), o sistema continua em estado indefinido.
- **Diagnóstico difícil**: o erro é percebido longe da causa, com contexto perdido por tradução malfeita ou mensagem genérica.
- **Verbosidade**: a sintaxe de tratamento tende a dificultar a leitura do fluxo normal, e a relação entre o ponto de sinalização e o ponto de tratamento fica obscura.

Evidência empírica relevante: em um estudo de falhas reais em sistemas distribuídos de dados em produção (198 falhas reportadas, cinco sistemas), **92% das falhas catastróficas** vieram de tratamento incorreto de erros **não fatais que o software já havia sinalizado explicitamente**. Cerca de um terço dessas catastróficas decorria de erros triviais, visíveis por inspeção simples:

1. handler vazio ou que só registra o erro e segue;
2. handler com marcação de pendência ("TODO", "FIXME") que nunca foi concluída;
3. handler que captura uma classe genérica de erro e toma ação drástica (aborta o sistema inteiro).

Outros achados do mesmo estudo: 23% das catastróficas seriam detectadas com cobertura total de instruções do código de tratamento; 34% envolviam lógica complexa de tratamento; **77%** das falhas poderiam ser reproduzidas por um teste unitário; 98% se manifestavam com no máximo três nós. Conclusão operacional: grande parte do risco está em código de erro simples e nunca testado, não em cenários exóticos. Ver [Verificação dos caminhos de erro e da validação](./22-verificacao-dos-caminhos-de-erro.md).

### Propriedades de um bom tratamento de erros

Seis propriedades verificáveis. Um tratamento que falha em qualquer uma é suspeito.

1. **Visibilidade**: nenhum erro é ignorado sem decisão explícita. Ignorar deve exigir ato consciente e rastreável (por exemplo, marcação explícita com justificativa), nunca omissão. Um erro engolido é uma falha futura sem rastro.
2. **Preservação de invariantes**: após o erro, o sistema está em estado válido conhecido (efeito completo, efeito nenhum, ou estado intermediário documentado e recuperável). Se não é possível garantir isso, aborta-se a unidade afetada em vez de continuar.
3. **Diagnosticabilidade**: quem investiga consegue reconstruir o que aconteceu, onde, com quais entradas relevantes e qual a causa original. A causa não se perde na tradução entre camadas.
4. **Ação possível**: cada erro chega a um ponto que sabe **fazer algo** com ele (repetir, usar alternativa, informar o usuário com instrução, abortar, alertar operação). Erro propagado até um ponto sem poder de decisão vira ruído. Cada erro tem um destinatário.
5. **Proporcionalidade e contenção**: o raio do efeito do erro é o menor possível. Uma entrada inválida afeta uma requisição; um bug aborta uma unidade isolada, não o sistema todo; uma falha de dependência degrada uma função, não todas.
6. **Custo no caminho feliz baixo e comportamento previsível**: o mecanismo não pode penalizar o fluxo normal nem tornar o comportamento sob falha imprevisível (inclusive em código concorrente e assíncrono, onde o erro não tem pilha de chamadas natural).

Metas associadas a um modelo de erros completo: **usável** (o caminho correto é o mais fácil), **confiável**, **eficiente**, **concorrente**, **diagnosticável** e **componível**.

### Validação e tratamento de erro: como se dividem

- **Validação** é a verificação, na **fronteira**, de que um dado externo satisfaz as regras antes de ser aceito. Sua saída é uma decisão (aceitar, rejeitar, normalizar) e uma explicação ao originador. Rejeitar uma entrada é **resultado normal**, não incidente.
- **Tratamento de erro** é a resposta do sistema a condições que impedem o cumprimento de uma operação já aceita (falhas do ambiente) ou que revelam estado impossível (bugs).
- **Complementares**: a validação reduz quantos erros chegam ao interior (um dado validado não causa falha de formato dentro); o tratamento cobre o que a validação não consegue prever (disponibilidade, concorrência, bugs).
- **Sobreposição**: algumas regras só se verificam no momento da escrita (unicidade, saldo suficiente, estado permitido). Ali a "validação" é feita pela própria operação e o resultado é uma rejeição legítima, não uma falha. Ver [Validação semântica e regras dependentes de estado](./15-validacao-semantica-e-regras-de-negocio.md).
- **Assimetria de confiança**: dentro da fronteira o código confia nos tipos e invariantes já estabelecidos e usa asserções (violação = bug). Na fronteira, nada é confiável e toda violação é entrada inválida (rejeição esperada).

Regra de ouro: **violação de entrada externa nunca é asserção; violação de contrato interno nunca é mensagem ao usuário**.

### Mapa dos demais tópicos do assunto

| Pergunta | Tópico |
|---|---|
| Como classificar os erros? | [02 Taxonomia de erros](./02-taxonomia-de-erros.md) |
| Quando abortar cedo e como verificar contratos internos? | [03 Fail fast, asserções e programação defensiva](./03-fail-fast-assercoes-e-programacao-defensiva.md) |
| Exceção, tipo resultado ou código de retorno? | [04 Mecanismos de sinalização de erros](./04-mecanismos-de-sinalizacao-de-erros.md) |
| Como modelar "não há valor"? | [05 Ausência de valor e nulos](./05-ausencia-de-valor-e-nulos.md) |
| Como desenhar tipos e códigos de erro? | [06 Design de tipos, hierarquias e códigos de erro](./06-design-de-tipos-e-codigos-de-erro.md) |
| Como o erro cruza camadas? | [07 Propagação, tradução e contexto entre camadas](./07-propagacao-traducao-e-contexto-entre-camadas.md) |
| Quem trata e como recuperar? | [08 Pontos de tratamento e estratégias de recuperação](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md) |
| Como liberar recursos e manter garantias? | [09 Limpeza de recursos e garantias de segurança diante de erros](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md) |
| Erros em código assíncrono e concorrente? | [10 Erros em código assíncrono e concorrente](./10-erros-em-codigo-assincrono-e-concorrente.md) |
| Operações em lote com falhas parciais? | [11 Falha parcial e erros por item em operações em lote](./11-falha-parcial-em-operacoes-em-lote.md) |
| Fundamentos de validação | [12](./12-fundamentos-de-validacao-e-camadas.md), [13](./13-validacao-de-forma-e-parsing-na-fronteira.md), [14](./14-rigor-tolerancia-e-normalizacao-de-entrada.md), [15](./15-validacao-semantica-e-regras-de-negocio.md), [16](./16-acumulacao-e-relato-de-erros-de-validacao.md), [17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md), [18](./18-validacao-de-entradas-que-nao-sao-requisicoes.md) |
| Mensagens e registro | [19 Mensagens por audiência](./19-mensagens-de-erro-por-audiencia.md), [20 Registro e agregação](./20-registro-e-agregacao-de-erros.md) |
| Como ter menos erros por design? | [21 Redução de casos de erro por design](./21-reducao-de-casos-de-erro-por-design.md) |
| Como verificar tudo isso? | [22 Verificação dos caminhos de erro e da validação](./22-verificacao-dos-caminhos-de-erro.md) |
| Antipadrões e escolhas | [23 Antipadrões e critérios de escolha](./23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao.md) |

Fora deste assunto, por serem tratados em outro lugar:

- Modos de falha de sistemas distribuídos e padrões de resiliência (timeouts, repetição, disjuntor, isolamento): ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/) e [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).
- Contratos e invariantes como técnica de modelagem de código: ver [design de código](../design-de-codigo/).
- Validação como defesa contra ataque (injeção, exploração de parsers, canonicalização hostil): ver [segurança por design](../seguranca-por-design/).

## Regras

1. **DEVE** classificar toda condição anormal em uma das três categorias (defeito de programação, falha esperada do ambiente, entrada inválida) antes de decidir o tratamento. Porque: cada categoria exige resposta oposta e a mistura gera estado corrompido ou alertas inúteis.
2. **DEVE** tratar defeito de programação como não recuperável no ponto de ocorrência: detectar cedo, abortar a menor unidade isolável e registrar diagnóstico completo. Porque: após um bug o estado é suspeito e continuar espalha o dano.
3. **DEVE** tratar rejeição de entrada inválida como resultado normal, com resposta clara ao originador e sem acionar alertas operacionais. Porque: entrada inválida é o sistema funcionando; tratá-la como incidente gera ruído e esconde incidentes reais.
4. **DEVE** tratar falhas esperadas do ambiente como parte do projeto: definir para cada dependência o que fazer quando ela falha (repetir, alternativa, degradar, propagar com contexto). Porque: elas ocorrerão e o improviso em produção é a origem das falhas catastróficas.
5. **DEVE** tornar impossível ignorar um erro por omissão: ignorar exige ato explícito e justificado. Porque: erro engolido é o padrão trivial mais comum (25% das falhas catastróficas do estudo citado acima) e é barato de detectar.
6. **DEVE** garantir que, após qualquer erro tratado, os invariantes do sistema se mantenham; quando não for possível garantir, abortar a unidade em vez de continuar. Porque: continuar sobre estado inconsistente transforma um erro local em corrupção de dados.
7. **DEVE** preservar a causa original e o contexto relevante em todo erro propagado. Porque: diagnóstico depende da causa, não do último sintoma.
8. **DEVE** validar toda entrada que cruza uma fronteira de confiança na própria fronteira, e usar asserções apenas para invariantes internos. Porque: misturar os dois faz entrada do usuário derrubar o processo ou bug interno virar mensagem de formulário.
9. **DEVE** cobrir o código de tratamento de erro com testes que induzam a falha, no mínimo cobertura de instruções dos handlers. Porque: em 58% das falhas catastróficas estudadas, um teste simples do código de tratamento teria achado o defeito.
10. **DEVERIA** definir o tratamento de erros no design (interfaces, camadas, pontos de decisão) antes de implementar o caminho feliz. Porque: tratamento improvisado fica inconsistente e custa mais para mudar depois.
11. **DEVERIA** reduzir o número de condições de erro de uma operação antes de tratá-las, tornando a operação total quando a semântica natural permitir. Porque: cada condição a mais complica a interface e multiplica o código raramente exercitado.
12. **DEVERIA** definir para cada erro seu destinatário e a ação possível. Porque: erro sem ação possível é ruído propagado.
13. **DEVERIA** limitar o raio de contenção de cada categoria (uma entrada afeta uma requisição, um bug uma unidade, uma dependência uma função). Porque: contenção transforma falhas locais em degradação, não em indisponibilidade total.
14. **EVITAR** capturar classes genéricas de erro e tomar ação drástica, e EVITAR handlers vazios ou que apenas registram e seguem. Porque: são os dois padrões triviais mais associados a falhas catastróficas em produção.
15. **EVITAR** deixar marcações de pendência ("TODO", "FIXME") em código de tratamento de erro que vai para produção. Porque: indicam caminho conhecido como incompleto, e já derrubaram sistemas inteiros.
16. **EVITAR** mascarar um erro em nível baixo quando camadas superiores precisam da informação para decidir. Porque: esconder o necessário impede detecção de perdas e quedas.
17. **EVITAR** usar o mesmo sinal para categorias diferentes (um único tipo de erro para bug, falha do ambiente e entrada inválida). Porque: o consumidor não consegue escolher a resposta certa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A condição viola pré-condição ou invariante que o próprio código deveria garantir | Tratar como defeito: asserção, abortar a unidade, diagnóstico completo | Continue a classificação |
| A condição nasce de conteúdo de entrada vindo de fora da fronteira de confiança | Validação na fronteira: rejeitar com mensagem acionável, sem alerta operacional | Continue |
| O código está correto mas o ambiente falhou (rede, disco, dependência, concorrência perdida) | Falha esperada: aplicar política definida (repetir, alternativa, degradar, propagar com contexto) | Reavalie: provavelmente é defeito ou não é erro |
| A operação pode ser redefinida de forma que o caso anormal deixe de ser erro | Redefinir (operação total, resultado vazio, "garantir estado final") | Mantenha como erro e trate |
| A informação do erro é irrelevante para quem chama | Tratar e mascarar no nível baixo | Expor ao chamador com contexto |
| Muitos erros do mesmo tipo podem ser tratados de modo uniforme | Agregar em um ponto de tratamento superior | Trate localmente quando a ação depende do contexto |
| O erro é raro, difícil de recuperar e o raio de aborto é pequeno e barato | Abortar a unidade com diagnóstico | Projete recuperação (ex.: sistemas replicados que precisam sobreviver à falha de I/O) |
| Não é possível garantir invariantes após o erro | Abortar a unidade afetada | Garantir atomicidade ou compensação e continuar |
| Uma regra só pode ser verificada no momento da escrita (unicidade, saldo, estado) | Fazer na própria operação e devolver como rejeição legítima | Validar antecipadamente apenas o que é estático |

> Nota (posição minoritária): parte da literatura de linguagens defende que mesmo falhas esperadas devem ser sinalizadas por valores de retorno tipados e nunca por mecanismos de desvio de fluxo, e outra parte prefere o mecanismo de desvio para tudo. Ambas concordam com a separação entre bug e erro recuperável; o desacordo é sobre o mecanismo, tratado em [Mecanismos de sinalização de erros](./04-mecanismos-de-sinalizacao-de-erros.md).

> Nota (posição minoritária): a técnica de eliminar erros por redefinição de semântica tem limite reconhecido pelo próprio autor: eliminar informação que o consumidor precisava (por exemplo, descartar silenciosamente bytes que não cabem) vira perda de dados disfarçada de robustez.

## Checklist

**Ao planejar**

- [ ] Cada operação que pode falhar tem as condições de erro listadas e classificadas (defeito, falha do ambiente, entrada inválida).
- [ ] Foi avaliada a redução de condições por redefinição da semântica antes de aceitá-las como erros.
- [ ] Os pontos de tratamento por camada estão definidos: quem repete, quem traduz, quem aborta, quem responde ao usuário.
- [ ] Cada falha esperada de dependência tem política explícita (tempo limite, repetição, alternativa, degradação).
- [ ] O raio de contenção do aborto por defeito está definido (qual unidade cai, o que acontece com o estado persistente).
- [ ] A fronteira de confiança está desenhada e cada entrada que a cruza tem validação definida.
- [ ] Os invariantes que precisam sobreviver a falhas estão listados, com a estratégia (atomicidade, compensação, idempotência).
- [ ] Está definido como o erro será diagnosticado: causa original, contexto, correlação, registro.
- [ ] Há plano de teste que induz falhas dos tipos esperados.

**Ao revisar**

- [ ] Nenhum handler vazio, nenhum handler que só registra e continua sem justificativa, nenhum "TODO" ou "FIXME" em tratamento.
- [ ] Nenhuma captura de classe genérica de erro seguida de aborto ou de engolimento.
- [ ] Violações de contrato interno não viram mensagem ao usuário; entradas externas inválidas não viram asserção.
- [ ] Todo erro propagado mantém a causa original; traduções acrescentam contexto, não o substituem.
- [ ] Após cada caminho de erro, o estado é válido ou a unidade é abortada.
- [ ] Os handlers têm testes que exercitam o caminho (cobertura de instruções de todo código de erro).
- [ ] Nenhum erro cruza a fronteira com detalhes internos além do necessário ao destinatário.
- [ ] Falhas esperadas e entradas inválidas não geram os mesmos alertas que defeitos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Bloco de tratamento vazio ou só com registro e retorno ao fluxo normal | Decidir: tratar de fato, propagar com contexto ou abortar; se ignorar for legítimo, marcar explicitamente com justificativa |
| Captura de classe genérica de erro com aborto do processo ou do serviço | Capturar condições específicas; abortar apenas a unidade afetada |
| Comentário "TODO/FIXME: tratar erro" em código de produção | Implementar o tratamento ou falhar de modo explícito e visível; bloquear a entrega com revisão automática |
| O código "se recupera" de violação de contrato e continua | Tratar como defeito: abortar a unidade e corrigir a origem |
| Processo derruba por entrada inválida do usuário ou timeout de rede | Reclassificar: validação e política de falha esperada; reservar aborto para defeitos |
| Alertas operacionais para erros de digitação de usuários | Separar rejeição legítima de falha; contar rejeições como métrica, não como incidente |
| Mesmo tipo de erro genérico para tudo | Distinguir categorias e dar a cada uma sinal e tratamento próprios |
| Erro percebido longe da causa, sem causa original | Preservar causa e contexto na tradução entre camadas |
| Código de erro com cobertura zero em testes | Induzir falhas nos testes e medir cobertura dos handlers |
| Estado parcial após falha no meio de operação | Atomicidade, compensação ou idempotência; senão abortar a unidade |
| Camada baixa mascara toda falha de comunicação | Mascarar apenas o que o consumidor não precisa saber; expor perda e queda de pares |
| Tratamento projetado "depois" pelo implementador de cada módulo | Definir política de erros no design e revisar nas fronteiras entre módulos |
| Ignorar silenciosamente dado que não cabe (truncar) para "não dar erro" | Rejeitar ou sinalizar explicitamente; redefinir semântica só quando nada de relevante se perde |

## Exemplo agnóstico

Operação de transferência entre contas, mostrando as três categorias e o ponto de cada decisão. Pseudocódigo neutro.

```
// FRONTEIRA (validação): entrada externa nunca é confiável
function handleTransfer(request):
    result = parseTransfer(request)              // forma: tipos, faixas, from != to, chave de idempotência presente
    if result.isInvalid:
        return rejection(code="INVALID_INPUT", details=result.problems)   // resultado normal, sem alerta

    cmd = result.value                           // a partir daqui o tipo garante a forma
    outcome = transfer(cmd)                      // pode devolver rejeição de regra ou falha

    match outcome:
        Ok:                   return success()
        Rejected(reason):     return rejection(code=reason)              // saldo insuficiente, conta bloqueada
        Unavailable(cause):   log(cause, context); return temporaryFailure()        // nada foi efetivado
        OutcomeUnknown(cause): log(cause, context); return outcomeUnknown(cmd.key)  // pode ter sido efetivada
        // nos dois casos o cliente repete com a MESMA chave; nunca com uma chave nova

// NÚCLEO: confia nos invariantes e verifica contratos internos
function transfer(cmd):
    assert cmd.amount > 0 and cmd.from != cmd.to // a fronteira já garantiu: violação = defeito, não mensagem ao usuário

    try:
        return atomic:                           // o return confirma; qualquer erro, inclusive defeito, desfaz tudo
            if not operations.insertIfAbsent(cmd.key, hash(cmd)):       // cópia simultânea espera esta unidade terminar
                return operations.previousOutcome(cmd.key, hash(cmd))   // chave com outros dados: Rejected("KEY_REUSED")

            (from, to) = accounts.loadForUpdate(cmd.from, cmd.to)       // travadas em ordem fixa de id: evita impasse
            if from or to is missing:           outcome = Rejected("ACCOUNT_NOT_FOUND")
            else if from.balance < cmd.amount:  outcome = Rejected("INSUFFICIENT_FUNDS")   // regra dependente de estado
            else:
                from.debit(cmd.amount); to.credit(cmd.amount)
                accounts.save(from, to)
                outcome = Ok
            operations.saveOutcome(cmd.key, outcome)                    // a rejeição também fica gravada
            return outcome
    catch StorageUnavailable as e:               // falha esperada do ambiente; causa original preservada
        if e.duringCommit: return OutcomeUnknown(cause=e)
        return Unavailable(cause=e)
    // Nenhum catch genérico: qualquer outra coisa é defeito e sobe até a unidade isolada,
    // que aborta com diagnóstico completo (pilha, entradas relevantes, correlação).

// RAIZ da unidade de execução: único lugar que traduz defeito em resposta genérica e alerta
function unitRoot(request):
    try: return handleTransfer(request)
    catch Bug as b:
        reportDefect(b, correlationId)           // alerta operacional
        abortUnit()                              // contenção: só esta unidade
        return genericFailure(correlationId)     // sem detalhes internos
```

Leitura: a validação rejeita sem alarme; a falha do ambiente recebe política definida e preserva causa; a violação de contrato aborta a unidade; o estado persistente só muda dentro de unidade atômica que desfaz em qualquer saída por erro, com as contas travadas, logo qualquer caminho de erro termina em estado válido. Falha na confirmação é resultado desconhecido: a chave gravada na mesma unidade faz a repetição devolver o desfecho anterior em vez de transferir de novo (ver [idempotência](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md)).

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, cap. 10 "Define Errors Out of Existence" — https://lamb.github.io/a-philosophy-of-software-design/define-errors-out-of-existence.html (resumo detalhado do capítulo) e https://lethain.com/notes-philosophy-software-design/ (resumo por capítulo) — embasa: exceções como parte da interface, custo do tratamento, redefinir semântica, mascarar, agregar, abortar, e os limites dessas técnicas. Livro não aberto no original; lido por resumos detalhados.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures: An Analysis of Production Failures in Distributed Data-Intensive Systems* (OSDI 2014) — https://www.eecg.utoronto.ca/~stumm/Papers/Yuan-OSDI-14.pdf (PDF aberto, legibilidade parcial) e https://blog.acolyer.org/2016/10/06/simple-testing-can-prevent-most-critical-failures/ (resumo com os números) — embasa: 92% das falhas catastróficas por tratamento incorreto de erros sinalizados, três padrões triviais, 77% reproduzíveis por teste unitário, cobertura dos handlers.
- Avizienis, Laprie, Randell e Landwehr, *Basic Concepts and Taxonomy of Dependable and Secure Computing* (2004) — https://drum.lib.umd.edu/items/6b297ffc-373b-404f-be3a-70cc849e21fd (página de metadados e resumo aberta; texto integral não lido) — embasa: existência da taxonomia de ameaças (falta, erro, falha) e dos meios de tratá-las (prevenção, tolerância, remoção, previsão). As definições individuais e a cadeia falta, erro, falha vêm de conhecimento consolidado da área (não aberto: citado por conhecimento consolidado), consistente com o uso nos demais artigos.

**Blogs**

- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ (lida a parte inicial; o final do texto não foi lido) — embasa: separação entre bugs e erros recuperáveis, abandono (fail fast) para bugs, limitações de códigos de retorno e exceções, contratos e asserções, metas do modelo de erros.

**Sites/guias de referência**

- OWASP, *Error Handling Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html — embasa: tratamento global, resposta genérica ao cliente, detalhes completos só no servidor, separação entre erro do cliente e falha do servidor, monitoramento das falhas do servidor.
