---
assunto: erros-e-validacao
topico: pontos-de-tratamento-e-estrategias-de-recuperacao
resumo: "Onde um erro deve ser de fato tratado (só onde há decisão a tomar), quais opções existem ao capturá-lo, o papel e os limites dos tratadores globais e fronteiras de erro, por que engolir ou capturar de forma genérica é danoso e como preservar invariantes ou encerrar o processo quando a operação é abandonada."
quando_ler: "ao decidir onde colocar um bloco de captura, ao projetar o tratador global de requisições, tarefas ou processos, ao revisar código com capturas genéricas ou vazias, ou ao definir o que fazer quando uma operação falha no meio."
relacionados: [erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes, erros-e-validacao/10-erros-em-codigo-assincrono-e-concorrente, erros-e-validacao/11-falha-parcial-em-operacoes-em-lote, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/20-registro-e-agregacao-de-erros, resiliencia-e-tolerancia-a-falhas, sistemas-distribuidos-e-consistencia]
---
# Pontos de tratamento e estratégias de recuperação

Este tópico trata de **onde** parar a propagação de um erro e **o que fazer** quando se para. Como o erro é sinalizado está em [04](./04-mecanismos-de-sinalizacao-de-erros.md); como ele atravessa camadas, é traduzido e ganha contexto está em [07](./07-propagacao-traducao-e-contexto-entre-camadas.md); limpeza de recursos está em [09](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md). Retentativas, circuit breaker e fallbacks como padrões de resiliência estão em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/), e compensação entre serviços e sagas em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).

## Conceitos

**Tratar** um erro é tomar uma decisão sobre ele e agir de acordo. Registrar em log e repropagar não é tratar: é observar. Capturar e não fazer nada (ou só logar e seguir) é **engolir**: o erro desaparece do fluxo de controle, mas a causa continua ali, agora invisível.

**Princípio central: o ponto correto de tratamento é o primeiro ponto do fluxo que tem informação e autoridade para decidir.** Informação: sabe o que a operação pretendia e o que a falha significa para ela. Autoridade: pode escolher entre as alternativas sem violar o contrato com quem chamou. Código de baixo nível costuma ter informação técnica (qual chamada falhou) e nenhuma informação de negócio; código de alto nível é o oposto. Por isso a maioria dos erros deve **subir** até o nível onde a pergunta "e agora?" tem resposta, e poucos podem ser resolvidos onde nascem.

**Classes de erro e destino natural** (detalhe em [02](./02-taxonomia-de-erros.md)):

| Classe | Origem | Destino natural |
|---|---|---|
| Fatal | recurso do ambiente esgotado ou estado do runtime comprometido | não capturar; deixar a unidade de isolamento terminar |
| Defeito (bug) | violação de contrato por erro de quem programou (argumento nulo, índice fora do intervalo, invariante quebrada) | não tratar localmente; corrigir o código; no limite, abandonar a unidade de execução |
| Exógeno | condição externa fora do controle (arquivo removido, rede caiu, dependência indisponível, dado de entrada inválido) | sempre previsto; tratar no ponto que sabe o que fazer; senão propagar |
| Vexatório | API que lança erro em situação comum e evitável | usar a variante que não lança; se inexistente, capturar de forma estreita junto da chamada e converter em valor |

**Opções ao capturar um erro.** Existem seis, e escolher uma é uma decisão de projeto, não um reflexo:

1. **Recuperar**: corrigir a causa e completar a operação com o resultado pretendido (ex.: recriar um arquivo de cache ausente; reabrir uma conexão local fechada).
2. **Substituir por padrão**: devolver um valor ou comportamento alternativo aceitável, explicitamente sinalizado como degradado quando relevante (ex.: preferência do usuário não carregada, usar a padrão). Só é legítimo se o contrato da operação admite esse resultado.
3. **Compensar**: desfazer efeitos já aplicados para devolver o sistema a um estado consistente e então reportar a falha (ex.: estornar a reserva feita antes de o pagamento falhar). Compensação entre serviços: [7](../sistemas-distribuidos-e-consistencia/).
4. **Traduzir**: converter o erro na linguagem da camada atual, preservando a causa original ([07](./07-propagacao-traducao-e-contexto-entre-camadas.md)).
5. **Propagar**: não capturar, ou capturar apenas para acrescentar contexto ou fazer limpeza e repropagar o mesmo erro.
6. **Abortar**: encerrar a operação (a requisição, a tarefa) ou o processo, deixando a decisão de reinício para um supervisor.

**Mascarar versus expor.** Mascarar um erro em nível baixo reduz a interface do módulo e o número de lugares que precisam tratar (o módulo "absorve" a falha, como um protocolo de transporte que retransmite pacotes perdidos). Só se pode mascarar quando o chamador não precisa da informação: se o chamador precisa saber que uma mensagem se perdeu ou que o par caiu, o mascaramento é uma mentira que o impede de decidir.

**Definir o erro para fora da existência.** A melhor redução do número de pontos de tratamento é alterar a semântica da operação para que a condição deixe de ser erro (ex.: remover algo já removido é sucesso, pois o estado pós-condição desejado já vale; uma seleção vazia substitui "sem seleção"). Mais em [21](./21-reducao-de-casos-de-erro-por-design.md).

**Agregar.** Em vez de um tratador por chamada, deixar muitos erros do mesmo tipo subirem até um único tratador acima, que sabe formar a resposta. É a base do tratador de borda (a seguir) e exige que o erro carregue dados suficientes para formar a resposta.

**Tratador global (borda).** Código na fronteira de uma unidade de trabalho que captura tudo o que escapou: o laço de requisição de um servidor, o executor de uma tarefa em segundo plano, o consumidor de uma fila, a função principal do processo. Ele é a **rede de segurança**, não a estratégia de tratamento. Funções legítimas: (a) converter erros conhecidos de domínio em respostas apropriadas ao consumidor ([19](./19-mensagens-de-erro-por-audiencia.md)); (b) para erros desconhecidos, registrar com contexto completo e correlação ([20](./20-registro-e-agregacao-de-erros.md)) e devolver resposta genérica sem vazar detalhes internos; (c) garantir que uma falha não derrube os vizinhos (contenção); (d) decidir se a unidade de execução continua ou é encerrada.

**Fronteira de erro (contenção).** Ponto deliberado onde a falha de uma parte é impedida de se propagar para o todo: uma requisição não derruba o servidor; um componente de interface que falha ao renderizar não derruba a tela inteira; uma tarefa de um lote não cancela as demais ([11](./11-falha-parcial-em-operacoes-em-lote.md)); um processo isolado cai sem afetar outros. A fronteira existe para **conter o dano**, e quem está dentro dela deve poder ser descartado ou reiniciado sem contaminar quem está fora, o que exige que estado mutável não seja compartilhado através dela.

**Separação entre trabalho e recuperação.** Em arquiteturas de supervisão, quem executa o trabalho não contém lógica de recuperação; outra unidade (supervisor) observa e reage (reinicia, escala, desiste). Vantagens: o código de trabalho fica limpo, a lógica de recuperação é genérica e reutilizável, e funciona igual quando a falha é do processo ou da máquina inteira. O corolário é a filosofia "falhar rápido, deixar quebrar": quando quem programou não sabe o que fazer diante de uma condição, **não existe código sensato de recuperação** a escrever; a ação honesta é terminar a unidade e deixar o supervisor decidir. Código defensivo que inventa uma resposta "para não quebrar" só adia e disfarça o defeito ([03](./03-fail-fast-assercoes-e-programacao-defensiva.md)).

**Abandonar no meio.** Quando uma operação é interrompida por um erro, o sistema precisa terminar em um estado válido. Isso se descreve por **garantias**, em ordem crescente de força: *sem garantia* (estado pode estar corrompido; só serve se a unidade será descartada), *básica* (invariantes preservadas, sem vazamento de recursos, mas o estado exato é indefinido), *forte* (tudo-ou-nada: ou a operação completa, ou o estado é o de antes), *sem falha* (a operação nunca falha). Que garantia oferecer é decisão por operação, e deve ser documentada no contrato. Técnicas estão na seção Regras.

**Evidência empírica da importância do tema.** Uma análise de 198 falhas reais em sistemas distribuídos de dados mostrou que 92% das falhas catastróficas resultaram de **tratamento incorreto de erros não fatais explicitamente sinalizados**; em 58% os defeitos teriam sido achados por testes simples do código de tratamento; em 35% estavam em três padrões triviais: (i) erro ignorado, com tratador vazio ou só com um log (25%), (ii) aborto do sistema inteiro ao capturar uma exceção genérica demais (8%), (iii) tratador com comentário "FIXME" ou "TODO" (2%). O código de tratamento de erro é a última linha de defesa e é o menos testado.

## Regras

1. **DEVE** tratar um erro apenas no ponto onde existe uma decisão a tomar; onde não existe, deixar propagar. Porque: capturar sem poder decidir força a escrever uma resposta inventada, que esconde a causa e espalha lógica de erro por todo o sistema.
2. **DEVE** escolher explicitamente uma das seis opções (recuperar, substituir por padrão, compensar, traduzir, propagar, abortar) ao escrever cada captura, e ser capaz de nomeá-la. Porque: captura sem opção declarada costuma ser engolimento.
3. **DEVE** capturar o tipo mais específico que a captura sabe tratar, e apenas ao redor da menor região de código que pode produzir aquele erro. Porque: capturas amplas interceptam erros que o código não previu e tratam como se fossem os previstos (um aborto pensado para um erro específico derrubou o sistema inteiro por outro erro, em falha real documentada).
4. **DEVE** ordenar capturas múltiplas do mais específico para o mais geral. Porque: o contrário torna os ramos específicos inalcançáveis ou mascara a distinção.
5. **NÃO DEVE** capturar erros fatais nem defeitos de programação (violações de contrato) para "seguir em frente" no mesmo fluxo. Porque: o estado do programa já não é confiável; seguir transforma um defeito detectável em corrupção silenciosa.
6. **NÃO DEVE** engolir erros: captura vazia, captura que só loga e prossegue como se nada tivesse acontecido, ou captura que devolve valor neutro (nulo, zero, lista vazia) indistinguível de sucesso. Porque: o chamador passa a agir sobre um resultado falso; a falha reaparece longe da causa. Se ignorar for realmente correto (ex.: falha ao fechar um recurso já inutilizado depois de outro erro), exigir comentário com o motivo e registrar em nível de depuração.
7. **DEVE** repropagar preservando a pilha e a causa original (repropagar o mesmo objeto de erro, ou criar um novo encapsulando o original como causa). Porque: repropagar recriando o erro perde o ponto de origem e destrói o diagnóstico ([07](./07-propagacao-traducao-e-contexto-entre-camadas.md)).
8. **NÃO DEVE** logar e repropagar no mesmo ponto em todas as camadas. Porque: o mesmo erro vira N linhas de log, o que polui e engana a agregação ([20](./20-registro-e-agregacao-de-erros.md)). Logar no ponto onde o erro é de fato tratado (ou na borda), com o contexto acumulado.
9. **DEVE** ter um tratador global em toda borda de execução: requisição, tarefa em segundo plano, consumidor de mensagem, ponto de entrada do processo, laços de eventos e tarefas assíncronas soltas ([10](./10-erros-em-codigo-assincrono-e-concorrente.md)). Porque: erro que escapa sem dono some, trava a unidade silenciosamente ou derruba o processo sem registro.
10. **NÃO DEVE** usar o tratador global para recuperar-se de erro de lógica de negócio, nem para "continuar o fluxo" a partir de onde parou. Ele só pode: traduzir erros conhecidos em resposta, registrar o desconhecido com correlação, devolver resposta genérica segura e decidir entre encerrar a unidade ou o processo. Porque: ele não tem o contexto da operação para recuperar nada, e a continuação a partir de estado indefinido é corrupção.
11. **DEVE** fazer o tratador global classificar: erro conhecido de domínio vira resposta específica; erro exógeno transitório vira resposta que indica possibilidade de nova tentativa; todo o resto vira falha interna genérica ao consumidor, com identificador de correlação, e detalhe completo apenas no registro ([19](./19-mensagens-de-erro-por-audiencia.md)). Porque: mensagens internas vazam estrutura e dados.
12. **DEVE** posicionar fronteiras de erro em cada unidade que precisa falhar de forma independente (por requisição, por item de lote, por tarefa, por componente de tela, por processo). Porque: sem fronteira, uma falha localizada derruba o todo.
13. **DEVERIA** definir o erro para fora da existência quando a semântica permitir (operações idempotentes, resultados vazios em vez de ausência, pós-condição já satisfeita). Porque: cada condição eliminada é um ponto de tratamento e um caminho de teste a menos.
14. **DEVERIA** mascarar um erro em nível baixo somente se o chamador de fato não precisa saber dele, e expor quando a informação altera a decisão (perda, indisponibilidade, resultado parcial). Porque: mascarar demais deixa a camada superior cega.
15. **DEVERIA** agregar tratadores: um erro de domínio de um tipo, vindo de vários pontos, sobe até um único ponto que forma a resposta, e o erro carrega os dados para isso. Porque: reduz código duplicado e evita divergência entre respostas.
16. **DEVE** substituir por valor padrão somente quando o contrato aceita e o consumidor consegue distinguir o resultado degradado quando importa. Porque: padrão silencioso em dado crítico (preço, permissão, saldo) é erro de negócio disfarçado.
17. **NÃO DEVE** usar padrão ou valor neutro como resposta a falha de verificação de segurança ou autorização. Porque: na dúvida, o sistema deve negar (falhar fechado).
18. **DEVE** documentar, para cada operação que altera estado, a garantia oferecida quando abandonada (nenhuma, básica, forte). Porque: quem chama e quem trata precisam saber o que esperar do estado depois da falha.
19. **DEVE** preservar invariantes em toda operação abandonada no meio: ou validar tudo antes de mudar qualquer coisa, ou aplicar as mudanças em uma cópia e publicá-la numa etapa final que não falha, ou registrar desfazimento para cada passo, ou usar transação atômica do armazenamento. Porque: invariante quebrada por exceção no meio de uma atualização é a fonte clássica de corrupção.
20. **DEVE** ordenar operações de modo que as que podem falhar venham antes das que são irreversíveis. Porque: reduz o que precisa ser compensado.
21. **DEVE** permitir que unidade abandonada por defeito seja descartada junto com todo o seu estado em memória; estado persistente só pode ser alterado por operações atômicas ou com ponto de confirmação. Porque: descartar a memória é seguro só se o que sobrevive não estiver pela metade.
22. **DEVE** encerrar o processo (falhar rápido) quando: uma invariante interna foi comprovadamente violada e o estado em memória é compartilhado; o ambiente está esgotado de forma irrecuperável; o processo não consegue cumprir sua função essencial (configuração obrigatória ausente na partida); ou a continuação poderia corromper dados persistentes. Porque: continuar com estado suspeito amplifica o dano.
23. **DEVE** garantir, ao encerrar o processo por erro, que existe quem reinicie (supervisor) e que a reinicialização é segura (idempotente, sem repetição de efeitos externos já feitos). Porque: abortar sem supervisão transforma defeito em indisponibilidade; reiniciar sem idempotência repete efeitos.
24. **NÃO DEVE** encerrar o processo inteiro por erro que afeta uma requisição ou item apenas, se a unidade isolável existe. Porque: derrubar tudo por uma falha localizada é o aborto por captura ampla demais, causa documentada de falhas catastróficas.
25. **EVITAR** lançar erro dentro de blocos de limpeza ou dentro do próprio tratador de erro. Porque: o erro novo substitui o original e destrói o diagnóstico; se for inevitável, preservar o primeiro como causa ou anexo.
26. **DEVE** testar os caminhos de tratamento, derivando casos a partir dos próprios blocos de captura (qual entrada faz este tratador executar?). Porque: em 58% das falhas catastróficas estudadas, um teste simples do tratador teria achado o defeito ([22](./22-verificacao-dos-caminhos-de-erro.md)).
27. **DEVE** barrar em revisão e em análise estática: captura vazia, captura de tipo-raiz, tratador com "TODO"/"FIXME", repropagação que recria o erro sem causa, tratador que aborta fora do ponto de entrada. Porque: são os padrões triviais e detectáveis sem entender o contexto de execução.
28. **DEVERIA** tratar condição comum e esperada com verificação ou variante que devolve valor em vez de captura, e reservar erros para o que é excepcional. Porque: erro como controle de fluxo é caro, ruidoso e leva a capturas largas. Em condições com concorrência, tentar a operação e tratar a falha é mais seguro que verificar antes, pois o estado muda entre a verificação e o uso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O código atual não tem decisão a tomar sobre o erro | Propagar sem capturar | Capturar e escolher uma das opções |
| O código atual sabe corrigir a causa e o contrato se mantém | Recuperar e completar a operação | Seguir adiante nas linhas abaixo |
| Existe valor alternativo aceito pelo contrato e distinguível quando importa | Substituir por padrão, sinalizando degradação | Propagar ou traduzir |
| Efeitos parciais já foram aplicados e o erro será propagado | Compensar ou reverter antes de propagar | Propagar direto |
| O erro está na linguagem de outra camada | Traduzir e anexar a causa | Propagar sem alterar |
| Condição esperada e frequente | Verificação prévia ou variante que devolve valor | Captura estreita junto da chamada |
| Condição que pode mudar entre verificação e uso | Tentar a operação e tratar a falha | Verificação prévia basta |
| Falha transitória de dependência | Política de resiliência ([6](../resiliencia-e-tolerancia-a-falhas/)) na borda de chamada | Traduzir e propagar |
| O chamador não precisa da informação do erro | Mascarar no nível baixo | Expor ao chamador |
| Defeito (violação de contrato) detectado | Abandonar a unidade, registrar, corrigir o código | Não aplicável: defeito não se recupera em linha |
| Erro desconhecido chega à borda | Registrar com contexto, resposta genérica, isolar a unidade | Erro conhecido: resposta específica |
| Estado em memória compartilhado possivelmente corrompido | Encerrar o processo e deixar supervisor reiniciar | Descartar apenas a unidade e continuar |
| Ambiente esgotado ou configuração essencial ausente | Encerrar o processo com diagnóstico claro | Degradar se o contrato permitir |
| Operação precisa de tudo-ou-nada | Validar antes; preparar em cópia e publicar atômico; ou transação | Documentar garantia básica e compensar |
| Falha em item de lote | Fronteira por item, registrar resultado por item ([11](./11-falha-parcial-em-operacoes-em-lote.md)) | Abortar o lote inteiro só se itens forem interdependentes |
| Falha em componente isolável de interface ou resposta | Fronteira local com alternativa visível | Falha total da tela, se o componente é essencial |
| Falha ao liberar recurso depois de erro anterior | Registrar e não substituir o erro original | Propagar se foi o único erro |
| O erro pode ser eliminado alterando semântica | Redefinir a operação ([21](./21-reducao-de-casos-de-erro-por-design.md)) | Tratar normalmente |

> Nota (posição minoritária): uma escola defende tratar o erro "o mais perto possível de onde ocorre", pelo argumento de que o contexto técnico é mais rico ali. A posição dominante (adotada aqui) é tratar onde há decisão, o que costuma ser mais acima, e enriquecer o erro durante a subida. Há convergência: no ponto de origem se trata só o que se sabe resolver localmente (variante que devolve valor, recriar recurso ausente).

> Nota (posição minoritária): em linguagens com checagem estática de erros declarados, parte da literatura vê a obrigação de tratar ou declarar como causa de capturas vazias para "calar o compilador". A posição dominante não rejeita o mecanismo, mas reforça que a captura vazia é defeito de revisão, não de linguagem.

## Checklist

**Ao planejar**

- [ ] Cada classe de erro esperada tem um dono (o ponto que decide) e uma das seis opções definida.
- [ ] Toda borda de execução (requisição, tarefa, consumidor, processo, laço de eventos) tem tratador global com o conjunto de funções permitidas.
- [ ] Fronteiras de erro estão posicionadas em requisição, item de lote, tarefa e componente isolável, e não há estado mutável compartilhado atravessando-as.
- [ ] Para cada operação que altera estado, a garantia em caso de abandono está definida e documentada.
- [ ] Existe supervisor e política de reinício para processos que podem abortar; reinício é idempotente.
- [ ] Os critérios de "encerrar o processo" estão escritos (invariante violada, ambiente esgotado, configuração essencial ausente).
- [ ] Casos que podem virar não-erro por semântica foram avaliados antes de criar tratadores.
- [ ] Respostas padrão e degradadas estão listadas, com o consumidor sabendo distingui-las.

**Ao revisar**

- [ ] Nenhuma captura vazia, nem só com log seguido de continuação normal.
- [ ] Nenhuma captura de tipo-raiz fora de borda; nenhuma captura que cubra mais código do que o necessário.
- [ ] Nenhum tratador com "TODO" ou "FIXME".
- [ ] Toda repropagação preserva pilha e causa; nenhum erro é logado em cada camada.
- [ ] Nenhum valor neutro (nulo, zero, vazio) devolvido em falha sem distinção de sucesso.
- [ ] Nenhuma decisão de segurança falha aberta.
- [ ] Operações multi-etapas: o que falha vem antes do irreversível; há compensação ou atomicidade; invariantes valem em cada ponto de falha possível.
- [ ] Tratador global não tenta "continuar" a lógica de negócio.
- [ ] Nenhum aborto de processo fora do ponto de entrada ou da regra de encerramento; nenhum aborto por erro de escopo menor.
- [ ] Cada tratador tem pelo menos um teste que o executa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Bloco de captura vazio ou só com linha de log, e o fluxo segue | Remover a captura (propagar) ou escolher uma opção real; se ignorar for certo, comentar o motivo |
| Captura do tipo-raiz de erros no meio da lógica | Capturar o tipo específico; deixar o restante subir até a borda |
| Tratador com "TODO", "FIXME" ou "handle later" | Implementar a decisão ou propagar; barrar em revisão |
| Função devolve nulo, zero ou lista vazia ao falhar | Devolver erro tipado ([04](./04-mecanismos-de-sinalizacao-de-erros.md), [05](./05-ausencia-de-valor-e-nulos.md)) ou ausência explícita distinguível |
| Captura que aborta o processo ao pegar erro de escopo amplo | Capturar o erro específico que justifica abortar; tratar o resto por unidade |
| Logar e repropagar em toda camada | Logar só onde se trata ou na borda |
| Repropagar recriando o erro sem causa | Repropagar o original ou encapsular com causa |
| Tratador global que tenta "terminar o serviço" mesmo assim | Limitar a traduzir, registrar, responder genérico e isolar |
| Mensagem interna (consulta, caminho, pilha) na resposta ao consumidor | Resposta genérica com correlação; detalhe só no registro |
| Tratamento defensivo que inventa resposta para condição que ninguém sabe resolver | Abandonar a unidade e deixar o supervisor agir; escrever a invariante como asserção |
| Operação multi-etapas que deixa estado pela metade ao falhar | Ordenar, tornar atômica, preparar em cópia ou registrar desfazimento |
| Falha de um item derruba o lote todo (ou de um componente derruba a tela) | Fronteira por item ou componente |
| Erros de condição comum e frequente tratados por captura em laço | Variante que devolve valor ou verificação prévia |
| Erro lançado dentro de limpeza apaga o erro original | Registrar a falha de limpeza e preservar o primeiro erro |
| Processo reinicia em laço rápido sem limite | Política de reinício com limite e espera; escalar ao supervisor superior |
| Tarefa assíncrona sem dono, cuja falha nunca é observada | Tratador na borda da tarefa e política de falha explícita ([10](./10-erros-em-codigo-assincrono-e-concorrente.md)) |

## Exemplo agnóstico

Pseudocódigo de transferência com tratamento no ponto certo, unidade atômica e borda global. As duas contas estão no mesmo armazenamento.

```
// Camada de domínio: decide, pois conhece a regra (garantia: forte, dada pela unidade atômica)
function transferir(idOrigem, idDestino, valor, chave):
    exigir valor > 0 e idOrigem != idDestino       // contrato: violação = defeito, não capturar
    tentar:
        // executarUmaVez: numa só unidade atômica, grava a chave, aplica os efeitos e grava o desfecho
        // (sucesso ou rejeição de domínio). Repetição devolve o desfecho gravado. Qualquer outro erro desfaz tudo.
        devolver unidade.executarUmaVez(chave, () -> {
            (origem, destino) = contas.carregarParaAtualizar(idOrigem, idDestino)   // travadas em ordem fixa
            se origem.saldo < valor:
                lançar SaldoInsuficiente(origem.id, valor)   // erro de domínio, previsto; nada mudou ainda
            origem.retirar(valor)
            destino.depositar(valor)
            contas.salvar(origem, destino)
        })
    capturar FalhaNaConfirmacao como e:            // específico, não o tipo-raiz
        lançar ResultadoDesconhecido(chave, causa = e)       // traduzir: pode ter sido efetivada
    // qualquer outro erro sobe sem captura: a unidade já foi desfeita e aqui não há decisão a tomar

// Componente de leitura: substituir por padrão é aceito pelo contrato
function carregarPreferencias(usuario):
    tentar:
        devolver repo.ler(usuario)
    capturar ArmazenamentoIndisponivel como e:
        métrica.contar("preferencias_padrao")
        devolver Preferencias.padrao(degradado = verdadeiro)  // sinalizado

// Borda da requisição: rede de segurança, sem lógica de negócio
function tratarRequisicao(req):
    id = novoIdDeCorrelacao()
    tentar:
        devolver rotear(req)
    capturar ErroDeDominio como e:                 // conhecido: resposta específica
        devolver resposta(e.codigoPublico, e.mensagemPublica, id)
    capturar ResultadoDesconhecido como e:
        registrar(e, id)
        devolver resposta(EM_VERIFICACAO, "consulte ou repita com a mesma chave", id)
    capturar ErroTransitorio como e:               // nada efetivado; a repetição leva a mesma chave
        registrar(e, id)
        devolver resposta(INDISPONIVEL_TEMPORARIAMENTE, "tente novamente", id)
    capturar QualquerErro como e:                  // permitido só na borda
        registrar(e, id, contexto_completo)
        se e.violaInvarianteCompartilhada:
            sinalizarEncerramento()                // processo sai; supervisor reinicia
        devolver resposta(ERRO_INTERNO, "falha interna", id)  // sem detalhes

// Ponto de entrada do processo
function principal():
    configuração = carregar()                      // ausência essencial: falha rápida na partida
    se configuração inválida: sair(código_de_erro, diagnóstico)
    servir(tratarRequisicao)                       // supervisor externo cuida do reinício
```

Se as contas estivessem em armazenamentos distintos, não haveria unidade atômica comum e a garantia cairia para básica com compensação: o progresso é gravado antes de cada passo, os passos e a compensação são idempotentes por chave, resultado desconhecido do depósito é resolvido antes de desfazer a retirada, e falha da compensação é registrada para reconciliação sem substituir o erro original. Ver [saga](../sistemas-distribuidos-e-consistencia/15-saga.md) e [idempotência](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md).

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, cap. 10 "Define Errors Out of Existence" (mascarar, agregar, "just crash", projetar casos especiais para fora) — https://lamb.github.io/a-philosophy-of-software-design/define-errors-out-of-existence.html (resumo detalhado por capítulo, aberto; seção de índice em https://yingang.github.io/aposd-zh/en/ch10.html) — embasa: mascarar versus expor, agregar tratadores em um ponto acima, aborto para erros raros e irrecuperáveis, redefinir semântica para eliminar a condição de erro. O texto integral do capítulo não foi aberto; o conteúdo vem de resumos e é consistente com as demais fontes.
- Joshua Bloch, *Effective Java*, itens sobre exceções (capturar o específico, não ignorar exceções, atomicidade de falha) (não aberto: citado por conhecimento consolidado), cap. 10 — embasa: atomicidade de falha e proibição de capturas vazias; confirmado em termos equivalentes pelas fontes abertas (guia de boas práticas, Lippert).
- Armstrong, J., *Making reliable distributed systems in the presence of software errors* (tese de doutorado, tratado aqui como obra de referência de livro/tese), cap. 4 "Programming techniques", seções 4.3 a 4.4 — https://erlang.org/download/armstrong_thesis_2003.pdf — embasa: filosofia de tratamento remoto de erros, separação entre trabalhadores e supervisores, "deixar quebrar" e rejeição de programação defensiva para casos que ninguém sabe resolver.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures* (OSDI 2014) — https://www.eecg.utoronto.ca/~stumm/Papers/Yuan-OSDI-14.pdf (página oficial: https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan) — embasa: 92% das falhas catastróficas por tratamento incorreto de erros não fatais, 58% detectáveis por teste simples, 35% em três padrões triviais (erro ignorado 25%, aborto em captura ampla demais 8%, "TODO"/"FIXME" 2%).

**Blogs**

- Eric Lippert, *Vexing exceptions* — https://ericlippert.com/2008/09/10/vexing-exceptions/ — embasa: classes fatal, defeito ("boneheaded"), vexatório e exógeno e a política de captura de cada uma; preferir variante que devolve valor; tentar e tratar em vez de verificar-depois-usar.
- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: distinção entre erro recuperável e defeito, abandono (falhar rápido) por unidade isolada, processo como unidade de isolamento, contratos substituindo exceções de validação de argumento.

**Sites/guias de referência**

- Microsoft Learn, *Best practices for exceptions* — https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions — embasa: capturar somente o que se pode recuperar, ordenar do mais específico ao mais geral, restaurar estado quando o método não completa, repropagar preservando pilha, não lançar em blocos de limpeza, evitar o erro com verificação quando a condição é comum (e a ressalva de corrida entre verificar e usar).
