---
assunto: erros-e-validacao
topico: fail-fast-assercoes-e-programacao-defensiva
resumo: "Falhar cedo e de forma visível: onde detectar, como distinguir asserção, checagem de argumento e validação de entrada, quando abortar e por que não mascarar defeitos."
quando_ler: "ao decidir como reagir a uma condição impossível ou a uma pré-condição violada, ao escrever guardas e asserções, ou ao revisar código com valores padrão e capturas genéricas que escondem falhas"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, erros-e-validacao/23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao, resiliencia-e-tolerancia-a-falhas]
---
# Fail fast, asserções e programação defensiva

## Conceitos

**Fail fast.** Princípio de projeto: quando o sistema detecta uma condição que não deveria existir, ele falha imediatamente e de forma visível, o mais perto possível da causa. O contrário é "falhar devagar": o programa continua após o erro, propaga estado inválido e quebra de modo estranho muito depois, longe da origem. Falhar cedo não reduz o número total de defeitos; reduz o custo de encontrá-los. Defeitos mais baratos de achar chegam menos à produção, então o sistema fica mais robusto, embora pareça mais frágil.

**Asserção.** Verificação em tempo de execução de uma condição que o programador afirma ser sempre verdadeira naquele ponto. Se falhar, é defeito no código (do próprio trecho ou de quem o chama), não condição do ambiente. A reação correta a uma asserção violada é abandonar a unidade de execução afetada, não tentar continuar.

**Os três tipos de verificação que não podem ser confundidos:**

| Verificação | Pergunta que responde | Origem do problema | Reação |
|---|---|---|---|
| Validação de entrada externa | "Este dado vindo de fora é aceitável?" | Usuário, outro sistema, arquivo, rede: esperado e frequente | Erro **recuperável** devolvido ao chamador, com mensagem útil (ver [12](./12-fundamentos-de-validacao-e-camadas.md)) |
| Verificação de argumento / pré-condição | "O chamador cumpriu o contrato desta função?" | Código chamador defeituoso | Falha imediata e visível; em fronteira pública de biblioteca, erro tipado de uso indevido |
| Asserção / invariante | "Esta condição interna, que julgo impossível, é mesmo verdadeira?" | Defeito do próprio módulo ou corrupção de estado | Abandonar (abortar a unidade), registrar contexto máximo |

Regra de bolso: se a condição pode ocorrer num sistema correto (entrada ruim, rede fora, arquivo ausente), é erro esperado e não asserção. Se só ocorre quando há bug, é asserção ou pré-condição.

**Erro de programação versus erro recuperável.** Erros recuperáveis vêm de validação deliberada de dados e de falhas do ambiente: são previsíveis e o código deve tratá-los (repetir, informar, desistir da operação). Defeitos são condições que o programador não previu; costumam ser detectados tarde, depois que efeitos secundários já danificaram o estado, e qualquer dado alcançável pelo código defeituoso passa a ser suspeito. Não se "recupera" de defeito: contém-se o dano abandonando o contexto (ver [02](./02-taxonomia-de-erros.md)).

**Abandono (abort).** Derrubar imediatamente o contexto envolvido sem executar código do usuário na derrubada. O escopo depende do isolamento disponível: a requisição, o processo, o domínio de execução. Restringir o abandono a uma única linha de execução é inseguro quando há estado compartilhado, pois ele pode ter causado a falha e já ter afetado outras linhas. O abandono só é barato e seguro quando o estado do processo é descartável e o estado persistente é protegido por transações ou pontos de verificação.

**Programação defensiva.** Escrever código que continua funcionando sob circunstâncias imprevistas: valida entradas, usa valores de reserva, desvia para caminhos alternativos. Tem dois sentidos que se opõem na prática:

- *Defensiva na fronteira*: tratar tudo que vem de fora como hostil e verificar antes de usar. Correta e necessária.
- *Defensiva no interior*: compensar silenciosamente erros do próprio código (retornar valor padrão para caso impossível, cair para implementação antiga quando a nova falha). Esconde defeitos e é o alvo da crítica de fail fast.

**Programação ofensiva.** Subconjunto disciplinado da defensiva: erros que vêm de fora do controle do programa são tratados; erros internos que "não podem acontecer" não são tratados, são declarados impossíveis por asserção e, se ocorrerem, falham alto. Código interno e dados internos são confiáveis; a fronteira é a linha de defesa.

**Robustez.** Não é "nunca parar". É: comportar-se de modo previsível e seguro mesmo diante do imprevisto. Parar de forma controlada ao detectar estado corrompido é robusto; produzir resposta errada com aparência de sucesso não é.

**Falhar rápido na unidade, manter o serviço no conjunto.** A tensão central do tópico: o componente falha cedo, mas o sistema não pode cair por isso. A conciliação é um manipulador global de última instância (que registra, alerta e isola a unidade de trabalho que falhou) mais supervisão e reinício fora do componente. Reiniciar o que falhou é a resposta de disponibilidade; mascarar o erro dentro do componente não é.

## Regras

1. **DEVE** detectar a condição inválida no ponto mais próximo da causa, não onde ela finalmente causa dano. Porque: o rastro de pilha de uma falha tardia leva a becos sem saída e custa horas ou dias de depuração; uma falha imediata custa segundos.
2. **DEVE** tornar a falha visível: exceção, retorno de erro não ignorável ou aborto, com mensagem que traga o contexto. Porque: falha silenciosa é equivalente a continuar com estado errado.
3. **DEVE** separar três categorias distintas: validação de entrada externa (erro esperado), verificação de pré-condição (violação de contrato pelo chamador) e asserção (condição interna impossível). Porque: cada uma tem reação diferente; misturar leva a abortar por entrada ruim do usuário ou a "tratar" defeito como erro de negócio.
4. **NÃO DEVE** usar asserção para validar entrada de usuário, dados de rede, arquivos ou qualquer condição que possa ocorrer em sistema correto. Porque: asserções expressam "isto é impossível", e a entrada externa é possível por definição; além disso asserções podem ser desligadas.
5. **DEVE** verificar pré-condições na entrada da função ou do módulo, antes de qualquer efeito colateral (guardas no topo, "cláusulas de guarda"). Porque: falhar depois de mutar estado deixa meia-operação; falhar antes não deixa rastro.
6. **DEVE** escrever as asserções sem efeitos colaterais. Porque: se a avaliação mudar estado, o programa se comporta diferente com asserções ligadas e desligadas.
7. **DEVE** incluir na mensagem da asserção o que o programador precisará para corrigir: valores relevantes, a chave ausente, o caminho do recurso. Não repetir a condição, pois o rastro de pilha já a mostra. Porque: o objetivo é dispensar o depurador e permitir diagnóstico a partir do registro em produção.
8. **DEVERIA** colocar asserções nas "costuras" do sistema: onde um módulo recebe algo de outro, onde um valor é guardado para uso posterior (um parâmetro atribuído a um campo, por exemplo) e em ramos "impossíveis" (marcar o ponto inalcançável). Porque: aí o defeito não falharia sozinho perto da causa; dentro de um método, testes automatizados são o meio melhor de garantir a correção.
9. **DEVERIA** pensar nos tipos de defeito prováveis e como ocorrem antes de espalhar asserções: se a plataforma já falha imediatamente (acesso a referência nula, índice fora do limite), não adicionar asserção; adicionar só onde o defeito se esconderia. Porque: asserção em toda atribuição afoga o código em ruído.
10. **DEVERIA** transformar comentários de suposição ("o chamador garante que x > 0") em asserções ou em tipos. Porque: o comentário apodrece e a asserção se verifica sozinha (ver [21](./21-reducao-de-casos-de-erro-por-design.md) para eliminar o caso por tipos).
11. **DEVERIA** manter asserções ativas em produção quando o custo for aceitável e a falha for contida (ver Decisões). Porque: erro que chegou ao cliente passou pelos testes, é difícil de reproduzir e é justamente o que mais se beneficia de uma mensagem precisa no registro.
12. **DEVE** pôr um manipulador global de última instância no topo de cada unidade de trabalho (requisição, mensagem, item de lote, tarefa) que registre, alerte e isole a falha. Porque: é o que concilia falhar cedo com manter o serviço no ar.
13. **DEVE** evitar capturas genéricas ("pegar tudo") no interior da aplicação. Porque: elas interceptam as falhas que deveriam chegar ao manipulador global e as engolem.
14. **DEVE** garantir limpeza de recursos em todo caminho de falha (blocos de finalização, escopos com liberação automática; ver [09](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md)). Porque: com falhas frequentes e visíveis, vazamento de recurso torna-se o efeito colateral dominante.
15. **EVITAR** valores padrão e de reserva para condição que indica defeito ou configuração errada (propriedade ausente que retorna "10"). Porque: o sistema parece funcionar e degrada de forma misteriosa mais tarde. Falhe com mensagem que nomeie a configuração e onde ela deveria estar.
16. **EVITAR** compensar no interior erros do próprio código (retornar "preto" para cor desconhecida, cair na implementação antiga quando a nova falha). Porque: transforma defeito em resultado plausível e errado; declare o caso impossível por asserção.
17. **EVITAR** o excesso de guardas contra condições que nunca ocorrem. Porque: custam tempo de execução e manutenção e criam ramos jamais testados.
18. **EVITAR** assertivas que dependem de rede, disco ou serviços externos. Porque: essas condições são erros esperados do ambiente, não invariantes do código.
19. **DEVE** ter densidade de verificação calibrada por feedback: se defeitos embaraçosos ainda chegam à QA ou ao usuário, adicione verificações; se quase tudo é capturado, relaxe. Porque: não existe taxa universal correta, embora alguns guias industriais de segurança crítica usem cerca de duas asserções por função como referência.
20. **DEVE** tratar contagem alta de asserções necessárias para "se sentir seguro" como sinal de código confuso e simplificá-lo antes. Porque: se você só afirma por não entender o que o trecho faz, o problema é o design.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A condição inválida pode ocorrer em sistema correto (entrada de usuário, resposta de dependência, arquivo, rede) | É erro esperado: valide na fronteira e devolva erro recuperável ([12](./12-fundamentos-de-validacao-e-camadas.md), [13](./13-validacao-de-forma-e-parsing-na-fronteira.md)) | Siga abaixo |
| A condição só pode ser falsa se o chamador violou o contrato | Verificação de pré-condição na entrada; falha imediata e visível. Em API pública consumida por terceiros, erro de uso indevido tipado e distinto de erro de domínio | Siga abaixo |
| A condição só pode ser falsa se o próprio módulo tem defeito ou o estado foi corrompido | Asserção/invariante; abandonar a unidade de trabalho, registrar contexto | Possivelmente é erro esperado mal classificado: reveja ([02](./02-taxonomia-de-erros.md)) |
| Estado compartilhado mutável pode estar corrompido e a linha de execução não é isolada | Abortar o processo (ou o domínio de isolamento inteiro) e deixar o supervisor reiniciar | Abortar só a requisição/unidade, se o isolamento for provado |
| Estado persistente é transacional ou idempotente e o reinício é barato | Abortar é a resposta correta; o sistema se recupera no reinício | Abortar é excessivo: mantenha o processo, falhe a operação e preserve o estado |
| Falha é transitória por natureza (timeout, dependência fora) | Não abortar: trate como erro recuperável com repetição e limites ([08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)) | Se persistir e ameaçar consistência, escalone para abortar |
| A falha vai se repetir a cada reinício (configuração inválida, dado persistente corrompido) | Abortar na partida, com mensagem clara, antes de aceitar tráfego; o orquestrador deve limitar tentativas de reinício | Evite laço de reinício infinito sem alerta |
| Asserção barata (comparação simples) em caminho quente? | Manter ligada em produção | Se o custo medido for relevante, desligar só as verificações caras e manter as de integridade e as de fronteira de módulo |
| Verificação é cara (percorre estrutura inteira, valida invariante global) | Habilitar em teste, depuração e canário; amostrar em produção | Manter ligada se o risco do defeito (dinheiro, segurança, perda de dados) justifica o custo |
| O defeito comprometeria segurança, integridade financeira ou dados | Verificação sempre ligada e abortar em caso de violação | Considere degradar o recurso afetado, não o serviço inteiro |
| Aplicação interativa para um usuário final | Manipulador global mostra mensagem genérica, oferece envio do relato e preserva o trabalho do usuário | Nunca expor o rastro técnico ao usuário ([19](./19-mensagens-de-erro-por-audiencia.md)) |
| Processamento em lote ou fila | Item que falha é isolado, registrado e alertado; o lote continua; falha do carregador do lote aborta tudo ([11](./11-falha-parcial-em-operacoes-em-lote.md)) | Não deixe um item "venenoso" derrubar o processo inteiro em laço |
| Software de segurança crítica (embarcado, médico, controle) | Asserção com ação de recuperação definida (estado seguro, reinício controlado) | Não existe "continuar como se nada tivesse acontecido" |

> Nota (posição minoritária 1): parte da prática tradicional de entrega recomenda **desligar** asserções em produção por desempenho e porque o código pode "disparar" na frente do cliente. A posição dominante nas fontes consultadas é manter as verificações de integridade ligadas e conter o dano com manipulador global e supervisão; compilação sem asserções é aceitável apenas para as caras, de caminho quente, e mesmo assim com amostragem.

> Nota (posição minoritária 2): há defesa de que em sistemas de missão crítica com requisito de continuidade (controle em tempo real, por exemplo) o abort do processo é inaceitável e a resposta à violação deve ser mover-se para um modo seguro predefinido. É compatível com fail fast: a falha continua visível e imediata, muda apenas a ação posterior.

> Nota (posição minoritária 3): nem todas as comunidades concordam em tornar o estouro aritmético um defeito que aborta; algumas o tratam como comportamento definido. Ao escolher, decida explicitamente e documente por tipo numérico e por contexto (dinheiro e segurança favorecem abortar).

## Checklist

**Ao planejar**

- [ ] Classificar cada condição de falha em: erro esperado do ambiente, entrada externa inválida, violação de pré-condição, ou defeito interno (invariante).
- [ ] Definir o escopo de abandono (requisição, processo, domínio) e o supervisor que reinicia.
- [ ] Definir o manipulador global de última instância por tipo de unidade de trabalho (requisição, mensagem, item, tarefa, sessão de interface).
- [ ] Garantir que o estado persistente suporta aborto a qualquer momento (transações, escrita atômica, operações idempotentes) antes de adotar abortar como resposta.
- [ ] Decidir a política de asserções por ambiente e por custo (ligadas em produção, amostradas, ou só em teste) e registrá-la como decisão de arquitetura.
- [ ] Prever o que alerta e o que é registrado quando uma asserção dispara (contexto, correlação, versão).
- [ ] Definir limites de reinício para evitar laços de queda e reinício.
- [ ] Listar onde a plataforma já falha cedo sozinha e onde precisa de asserção explícita (atribuição para campo, entrada de módulo, ramo inalcançável).

**Ao revisar**

- [ ] Nenhuma asserção valida entrada externa ou condição de ambiente.
- [ ] Nenhuma asserção tem efeito colateral na condição.
- [ ] Pré-condições são verificadas antes de qualquer mutação.
- [ ] Mensagens de falha dizem o que estava sendo feito, qual valor ou chave e qual recurso; não repetem a condição.
- [ ] Não há valor padrão que mascara configuração ausente ou defeito.
- [ ] Não há captura genérica que engole falha interna; capturas existem só onde há tratamento específico ou no manipulador global.
- [ ] Todo recurso adquirido é liberado nos caminhos de falha.
- [ ] Ramos "impossíveis" (`default` de enumerações, `else` final) afirmam a impossibilidade em vez de devolver valor plausível.
- [ ] Verificações caras estão explicitamente classificadas e a política de produção é conhecida.
- [ ] Aborto de processo possui supervisor, limite de reinício e alerta; não há laço silencioso.
- [ ] O abandono de uma requisição não deixa estado compartilhado parcialmente atualizado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função de leitura de configuração retorna valor padrão quando a chave está ausente | Falhar na partida com mensagem que nomeia a chave e o arquivo; valores padrão só para opções documentadas como opcionais |
| Bloco de captura vazio, ou que apenas registra e segue, em torno de código que não deveria falhar | Remover; deixar a falha subir ao manipulador global |
| Captura genérica em todas as camadas "para não derrubar" | Uma captura de última instância no topo da unidade de trabalho; as internas só para exceções específicas tratáveis |
| Asserção para validar parâmetro vindo de requisição externa | Trocar por validação de fronteira com erro recuperável |
| Asserções desligadas em produção "por desempenho", sem medição | Medir; manter as baratas e as de integridade; amostrar as caras |
| Asserção cuja condição chama função que muda estado (consumir iterador, incrementar contador) | Extrair o efeito para fora e asserir sobre o resultado |
| Ramo "impossível" devolve valor neutro (cor "preta", total zero, lista vazia) | Asserção de código inalcançável com mensagem contextual |
| Fallback automático para implementação antiga quando a nova lança erro | Falhar alto; corrigir a nova; usar liberação gradual em vez de fallback oculto |
| Ocorre o mesmo defeito esporadicamente, "corrigido" com nova tentativa | Investigar causa; repetir só erros transitórios classificados |
| Reinício em laço rápido após abortar na partida | Limitar reinícios, aplicar recuo crescente, alertar e manter falha visível na partida |
| Aborto derruba processo inteiro por causa de um item venenoso em fila | Isolar por item/unidade; mover item para quarentena após N falhas |
| Mensagem "erro inesperado" sem contexto | Incluir ação, valores, recurso e identificador de correlação (sem dados sensíveis) |
| Asserções em todo getter e setter trivial | Remover; manter só nas costuras e onde defeito se esconderia |
| Pré-condições verificadas após o primeiro efeito colateral | Mover as guardas para o topo ou tornar a operação atômica |
| Muitas asserções para "entender" o que um trecho faz | Simplificar o código antes; cada asserção deve afirmar o que já se entende |
| Erro de uso de API pública tratado como erro de negócio | Erro de uso indevido distinto e documentado; não deve ser capturado e "tratado" |
| Teste unitário que depende de asserção interna disparar em vez de testar o comportamento | Testar o comportamento público; asserção interna é rede de proteção, não substituto de teste |

## Exemplo agnóstico

Leitura de configuração: falha lenta versus falha rápida.

```
# Falha lenta (evitar)
função limiteDeConexoes():
    valor = configuração.obter("limiteDeConexoes")
    se valor é nulo: retornar 10          # defeito de configuração vira comportamento
    retornar paraInteiro(valor)

# Falha rápida
função limiteDeConexoes():
    valor = configuração.obter("limiteDeConexoes")
    se valor é nulo:
        falhar(ConfiguraçãoInválida,
               "propriedade 'limiteDeConexoes' ausente em " + configuração.origem)
    retornar paraInteiro(valor)           # conversão inválida também falha, com a origem no erro
```

Camadas de verificação numa operação:

```
operação transferir(idOrigem, idDestino, valor, usuário):
    # 1. validação de entrada externa: erro esperado, recuperável
    se valor <= 0: retornar Erro(ValorInválido, campo="valor")
    se idOrigem == idDestino: retornar Erro(ContasIguais, campo="destino")

    # 2. pré-condição (contrato com o chamador interno): antes de qualquer efeito
    exigir(usuário != nulo, "transferir chamado sem usuário")

    emTransação:                              # confirma ao chegar ao fim; retorno de Erro, asserção ou falha desfazem
        # leitura e checagem dentro da transação, com as contas travadas em ordem fixa de id
        contas = repositório.carregarParaAtualizar(idOrigem, idDestino)
        se falta alguma conta: retornar Erro(ContaInexistente)
        origem = contas[idOrigem]; destino = contas[idDestino]

        # 3. regra de negócio dependente de estado: erro esperado
        se origem.saldo < valor: retornar Erro(SaldoInsuficiente)

        somaAntes = origem.saldo + destino.saldo
        origem.debitar(valor)
        destino.creditar(valor)
        # 4. invariante: se falhar, é defeito. Abandonar; a transação é desfeita.
        afirmar(origem.saldo + destino.saldo == somaAntes,
                "transferir: soma mudou; origem=" + idOrigem + " destino=" + idDestino)
        repositório.salvar(origem, destino)
    retornar Ok
```

"Origem igual ao destino" é validação porque os identificadores vêm da escolha do usuário; só vira pré-condição (`exigir`) quando a fronteira já garantiu que são diferentes. Se a confirmação falhar, o resultado é desconhecido, e repetir exige chave de idempotência: ver o exemplo de [fundamentos](./01-fundamentos-de-erros-e-validacao.md).

Manipulador de última instância por unidade de trabalho:

```
processarLote(itens):
    para cada item em itens:
        tentar:
            processar(item)
        capturar falhaInesperada f:                  # inclui asserções
            registrar(f, contexto=item.id)
            alertarPlantão(f)
            quarentena.adicionar(item)               # isola; não repete indefinidamente
            continuar com o próximo item
    # falha do próprio carregador do lote: não capturada aqui; aborta e o supervisor reinicia
```

Supervisão: o processo que aborta por violação de invariante é reiniciado por um supervisor externo com limite de tentativas e recuo; a partida só aceita tráfego depois de validar configuração e dependências.

## Referências

**Livros**

- Andrew Hunt e David Thomas, *The Pragmatic Programmer* (20th Anniversary Edition), tópicos "Design by Contract", "Dead Programs Tell No Lies" e "Assertive Programming" — https://www.informit.com/articles/article.aspx?p=2982114 — embasa: capítulo de amostra com a ideia de travar cedo no local do problema, a ligação entre contratos, asserções e falha cedo, e as limitações das asserções como substituto do contrato. Os textos completos dos tópicos de crash early e asserções não foram abertos; a regra de que "um programa morto causa menos dano que um aleijado" vem da resenha em https://www.doc.ic.ac.uk/~dcw/PSD/article2/ (aberta).
- Steve McConnell, *Code Complete*, 2ª ed., capítulo 8 "Defensive Programming" (barricadas, asserções, tratamento de erros) — (não aberto: citado por conhecimento consolidado) — embasa: separação entre fronteira validada e interior confiável (barricada) e a regra de usar asserções para condições que nunca devem ocorrer e tratamento de erro para as esperadas; coincide com Shore, Duffy e o texto de Artima abaixo.
- Bertrand Meyer, *Object-Oriented Software Construction*, 2ª ed., capítulo 11 "Design by Contract" — (não aberto: citado por conhecimento consolidado) — embasa: distinção entre pré-condição como obrigação do chamador e asserção como verificação de contrato; confirmado pela descrição de contratos em Duffy.

**Artigos/papers**

- Jim Shore, "Fail Fast", *IEEE Software*, set/out 2004 — https://martinfowler.com/ieeeSoftware/failFast.pdf — embasa: definição de falhar rápido, exemplo de configuração, onde colocar asserções, mensagem de asserção com contexto, não desligar asserções em produção, manipulador global e evitar capturas genéricas.
- George Candea e Armando Fox, "Crash-Only Software", HotOS IX, 2003 — https://www.usenix.org/legacy/events/hotos03/tech/full_papers/candea/candea.pdf — embasa: reinício como resposta à falha, modelo de falha simples (toda falha detectada vira queda do componente), estado em repositórios dedicados, e por que abortar só é barato com estado protegido (aprofundado em [outro assunto](../resiliencia-e-tolerancia-a-falhas/)).

**Blogs**

- Joe Duffy, "The Error Model" — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separação entre defeitos e erros recuperáveis, abandono como fail fast, asserções de release e de depuração, contratos como pré e pós-condições, motivos para não restringir o abandono a uma linha de execução.
- "Programming Defensively" (texto baseado em *The Pragmatic Programmer*), Artima — https://www.artima.com/articles/programming-defensively — embasa: asserções para condições que nunca deveriam ocorrer e não para entrada de usuário, calibrar verificação por feedback, asserções em excesso como sinal de código confuso.

**Sites/guias de referência**

- Wikipedia, "Defensive programming" — https://en.wikipedia.org/wiki/Defensive_programming — embasa: distinção entre programação defensiva e ofensiva, risco de ocultar defeitos, custo de defesa excessiva e fronteira de confiança.
