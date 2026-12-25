---
assunto: ia-como-componente
topico: integracao-com-modelos-de-linguagem
resumo: "Contrato de chamada a um modelo de linguagem tratado como dependência externa: mensagens, tokens, contexto, fluxo, término, limites de taxa, isolamento do provedor e gestão de histórico."
quando_ler: "ao projetar a camada que chama um modelo de linguagem, ao escolher entre chamada síncrona, fluxo ou lote, ou ao tratar histórico longo, truncamento e recusa"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, resiliencia-e-tolerancia-a-falhas, integracao-e-legado]
---
# Integração com modelos de linguagem como dependência

## Conceitos

**Modelo de linguagem como dependência externa.** Do ponto de vista do sistema, um modelo de linguagem é um serviço remoto, caro, lento, limitado por cota, que muda sem aviso e cuja resposta não é determinística. Tudo o que vale para integrar uma dependência remota vale aqui, mais um conjunto de propriedades próprias: o custo e o limite são medidos em tokens, a entrada tem um teto compartilhado com a saída, e o resultado pode terminar por motivos que não são erro de rede.

**Elementos do contrato de chamada.** O arquiteto deve modelar explicitamente:

- **Mensagens e papéis.** A entrada é uma lista ordenada de mensagens, cada uma com um papel (instrução de sistema, usuário, assistente, resultado de ferramenta) e conteúdo (texto, imagem, documento, blocos de chamada de ferramenta). A ordem e a alternância de papéis fazem parte do contrato; muitos provedores rejeitam sequências inválidas.
- **Token.** Unidade em que entrada, saída, custo, limite de taxa e janela são medidos. Não equivale a palavra nem a caractere, e o tokenizador varia por modelo e por versão: a mesma string tem contagens diferentes em modelos diferentes.
- **Janela de contexto.** Capacidade total de tokens que o modelo enxerga em uma chamada. Conta tudo: instrução de sistema, histórico, definições de ferramentas, resultados de ferramentas, anexos, e a própria saída gerada (incluindo tokens de raciocínio interno, quando houver). Orçamento de entrada + orçamento de saída ≤ janela.
- **Limite de saída.** Teto de tokens gerados por chamada, parâmetro do chamador e também limite máximo do modelo. É distinto da janela: um modelo pode ter janela grande e teto de saída bem menor.
- **Parâmetros de amostragem.** Temperatura, amostragem por núcleo, sementes, sequências de parada. Controlam a variabilidade, não a correção. Alguns modelos fixam ou ignoram parte deles. Sementes reduzem, mas não garantem, reprodutibilidade (ver [não determinismo](./02-nao-determinismo-e-modos-de-falha-de-modelos.md)).
- **Modo de entrega.** Síncrono (resposta completa), em fluxo (fragmentos incrementais) ou em lote (job assíncrono com janela de conclusão longa e desconto).
- **Motivo de término.** Campo da resposta que diz por que a geração parou: conclusão natural, limite de saída atingido, sequência de parada, pedido de chamada de ferramenta, pausa do servidor, recusa, janela esgotada. Não é erro de transporte: chega em resposta bem-sucedida.
- **Raciocínio interno.** Parte dos modelos gera tokens de raciocínio antes da resposta, com esforço ajustável por chamada. Esses tokens são cobrados como saída, consomem o limite de saída, podem voltar resumidos ou sem texto e não são explicação fiel do resultado. Nesses modelos, alguns provedores não aceitam parâmetros de amostragem.
- **Uso medido.** A resposta informa tokens de entrada, de saída e de cache. É a única medida confiável de consumo e deve ser registrada em toda chamada.
- **Limites de taxa do provedor.** Cotas em requisições por unidade de tempo, tokens por unidade de tempo e, às vezes, por dia, por imagem ou por entradas enfileiradas. Valem por organização ou projeto e por modelo, não por usuário final. O primeiro limite atingido bloqueia.

**Por que a camada existe.** O domínio não deve conhecer formato de mensagem, tokenizador, códigos de erro nem cabeçalhos de cota de um provedor. Uma camada de integração traduz um contrato interno estável para o contrato externo variável. É a aplicação local de uma camada anticorrupção ([integracao-e-legado](../integracao-e-legado/)); aqui ela precisa, além disso, tratar orçamento de tokens, histórico e término.

**Cliente de modelo, gateway e adaptador.**

- *Porta* (interface interna): operações em termos do domínio ("completar conversa", "contar tokens", "listar capacidades do modelo").
- *Adaptador*: implementa a porta para um provedor específico. Traduz papéis, parâmetros, erros e motivos de término.
- *Gateway de modelos*: serviço compartilhado que expõe uma interface única a várias aplicações e concentra chaves, cotas, registro de uso, fallback e cache. Faz sentido quando há várias equipes ou aplicações; para uma aplicação só, uma biblioteca interna basta.

## Regras

1. **DEVE** definir uma porta interna para o modelo e isolar cada provedor em um adaptador. Porque: troca de provedor, de versão ou de modelo vira trabalho no adaptador, não no domínio.
2. **DEVE** tornar o domínio independente de formato de mensagem, nomes de parâmetro e códigos de erro do provedor; a porta usa tipos próprios (papel, conteúdo, motivo de término, erro classificado). Porque: o vazamento do formato externo acopla todo o código à primeira escolha.
3. **DEVE** expor na porta um conjunto de capacidades por modelo (janela, teto de saída, suporte a fluxo, a imagens, a chamada de ferramentas) lido de configuração, nunca presumido. Porque: modelos diferentes têm limites diferentes e a lógica de orçamento depende deles.
4. **DEVE** definir explicitamente o limite de tokens de saída em toda chamada, dimensionado para a resposta esperada. Porque: o padrão pode ser alto demais (custo, reserva de cota, latência) ou baixo demais (truncamento).
5. **DEVE** calcular o orçamento de contexto antes de enviar: janela − reserva de saída − instrução de sistema − definições de ferramentas = espaço disponível para histórico e dados. Porque: estourar a janela devolve erro de requisição ou resposta truncada.
6. **DEVE** tratar o motivo de término como parte do resultado, com tratamento explícito para cada valor, incluindo valores desconhecidos. Porque: um término por limite, recusa ou janela cheia chega como sucesso e vira dado corrompido silencioso se ignorado.
7. **DEVE** tratar resposta truncada como resposta incompleta: nunca entregá-la como final, nunca passá-la a um parser como se estivesse completa. Porque: texto cortado no meio de uma estrutura é inválido ou, pior, válido e errado.
8. **DEVE** tratar recusa como resultado de negócio e não como falha de infraestrutura: não repetir a mesma chamada às cegas, classificar a categoria e decidir entre outro modelo, alteração da entrada ou resposta ao usuário. Porque: repetir a mesma entrada produz a mesma recusa e gasta cota.
9. **DEVE** registrar por chamada: modelo e versão, tokens de entrada/saída/cache, motivo de término, latência (incluindo tempo até o primeiro fragmento), tentativa e identificador de correlação. Porque: custo, regressão e depuração dependem disso ([observabilidade](./23-observabilidade-de-aplicacoes-de-ia.md)).
10. **DEVE** respeitar os cabeçalhos de limite e de espera devolvidos pelo provedor e limitar a taxa de saída do próprio sistema em tokens por minuto, não só em requisições. Porque: o limite mais comum de ser atingido é o de tokens, e falhas também consomem cota.
11. **DEVE** fixar a versão do modelo por identificador explícito em configuração e não usar apelidos móveis em produção. Porque: o comportamento muda quando o apelido passa a apontar para outro modelo ([versionamento](./07-versionamento-de-prompts-e-modelos.md)).
12. **DEVE** manter chaves de acesso fora do cliente final e centralizadas em uma camada de servidor ou gateway. Porque: a chave dá acesso a cota e a custo ilimitados.
13. **DEVERIA** usar a contagem de tokens oferecida pelo provedor ou pelo tokenizador do modelo exato; contagem aproximada (caracteres ÷ constante) só como estimativa com margem de segurança. Porque: tokenizadores diferem entre modelos e a margem protege contra estouro.
14. **DEVERIA** reservar margem (por exemplo, 5 a 10% da janela) no orçamento. Porque: a contagem prévia pode divergir da contada pelo servidor (formatação interna de papéis, ferramentas).
15. **DEVERIA** gerenciar o histórico de forma ativa: janela deslizante, resumo de trechos antigos, descarte de resultados de ferramentas antigos, fixação de fatos essenciais. Porque: acurácia e recall caem à medida que o contexto cresce, mesmo dentro da janela, e custo e latência crescem linearmente com a entrada.
16. **DEVERIA** preservar a coerência estrutural ao cortar histórico: nunca separar uma chamada de ferramenta do seu resultado, nunca começar com mensagem de papel inválido, nunca cortar no meio de uma mensagem. Porque: sequências incoerentes são rejeitadas ou confundem o modelo.
17. **DEVERIA** colocar o conteúdo estável (instrução de sistema, definições, documentos de referência) no início e o variável no fim da entrada. Porque: provedores com cache de prefixo só reaproveitam prefixos idênticos.
18. **DEVERIA** usar fluxo para interação com usuário humano e para respostas longas, e lote para trabalho sem urgência. Porque: fluxo reduz a latência percebida; lote reduz custo e libera cota interativa.
19. **DEVERIA** usar fluxo, internamente, também em chamadas com saída muito longa, mesmo quando o chamador quer a resposta completa. Porque: conexões longas sem dados são derrubadas por intermediários e por tempo-limite do cliente.
20. **DEVERIA** classificar erros do provedor em categorias da porta (entrada inválida, excesso de contexto, limite de taxa, sobrecarga, autenticação, cota esgotada, recusa, falha interna) e mapear cada categoria a uma ação. Porque: retentar é correto para sobrecarga e limite de taxa, e errado para entrada inválida e cota esgotada.
21. **EVITAR** que o domínio monte mensagens no formato do provedor. Porque: reproduz o acoplamento que a porta deveria impedir.
22. **EVITAR** enviar o histórico inteiro "porque cabe". Porque: contexto longo degrada a qualidade, encarece e alonga a resposta.
23. **EVITAR** exibir ao usuário, sem validação, fragmentos de um fluxo quando houver requisito de segurança ou de conformidade sobre o conteúdo. Porque: o conteúdo já saiu antes da checagem completa. Se exigido, usar validação em janelas, atraso controlado ou entrega só após validação ([guardrails](./19-guardrails-de-entrada-e-saida.md)).
24. **EVITAR** reenviar a conversa inteira em retentativas sem verificar o orçamento de cota. Porque: cada tentativa consome tokens de entrada de novo.
25. **EVITAR** assumir que a abstração esconde diferenças de capacidade. Porque: o mínimo denominador comum perde recursos úteis; a porta deve declarar capacidades e permitir degradação explícita.
26. **DEVE** dimensionar o limite de saída como raciocínio mais resposta visível quando o modelo raciocina, e tratar resposta vazia por limite como truncamento. Porque: o raciocínio pode consumir o limite inteiro antes do primeiro token visível, e a resposta vazia chega como sucesso.
27. **DEVE** devolver ao provedor, sem alterar, os blocos de raciocínio do turno anterior quando a conversa continua com resultado de ferramenta, em provedores que os exigem. Porque: bloco ausente ou editado é rejeitado ou quebra a continuidade do raciocínio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há usuário humano esperando a resposta | Fluxo, com exibição incremental e tempo até o primeiro fragmento como métrica | Síncrono, se a resposta é curta e consumida por código |
| A resposta será consumida por código e precisa estar completa para ser válida | Síncrono (ou fluxo interno acumulado), validar só após o término | Fluxo ao usuário se houver parte exibível |
| Não há prazo curto (classificação em massa, enriquecimento, avaliação, reprocessamento) | Lote assíncrono, com identificador por item e reconciliação de resultados | Síncrono com fila interna e controle de taxa |
| Saída esperada muito longa | Fluxo interno e teto de saída explícito; prever continuação | Síncrono com teto folgado |
| Um só provedor, uma só aplicação, sem previsão de troca | Porta fina + um adaptador | Gateway de modelos se houver várias aplicações, equipes ou provedores |
| Dois ou mais provedores ou modelos em uso | Porta com capacidades declaradas e adaptadores; regras de fallback na camada de roteamento ([fallback e roteamento](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)) | Não construir roteador antes da necessidade |
| Histórico cabe com folga no orçamento | Enviar integral | Aplicar política de redução (abaixo) |
| Histórico excede o orçamento, conversa é chat livre | Janela deslizante + resumo incremental das mensagens antigas | Só janela deslizante, se o passado distante não importa |
| Histórico excede, tarefa depende de fatos antigos | Extrair fatos para memória externa e recuperá-los sob demanda ([memória de agentes](./15-memoria-e-estado-de-agentes.md)) | Resumo com campos fixos (decisões, restrições, pendências) |
| Resultados de ferramentas antigos dominam o contexto | Limpar ou substituir por referência curta, mantendo o registro fora do contexto | Resumir o resultado |
| Término por limite de saída | Se a tarefa admite continuação: reenviar com o trecho parcial como início da resposta do assistente (quando o contrato permitir) ou nova chamada pedindo continuação; senão, aumentar teto ou dividir a tarefa | Marcar como incompleto e falhar de forma visível |
| Término por janela esgotada | Tratar como truncado; reduzir histórico ou dividir a tarefa antes de repetir | Nunca repetir sem reduzir |
| Recusa | Classificar a categoria; tentar outro modelo só se a categoria permitir; informar o usuário com mensagem útil | Registrar para análise, sem retentativa automática |
| Término por pedido de ferramenta | Executar a ferramenta e continuar o ciclo, com limite de iterações ([ferramentas](./13-uso-de-ferramentas-por-modelos.md)) | — |
| Término por pausa do servidor ou por limite de iterações do provedor | Reenviar o conteúdo parcial do assistente para continuar | Limitar o número de continuações |
| Limite de taxa (requisições ou tokens) | Respeitar a espera informada; reduzir concorrência; enfileirar | Backoff exponencial com jitter e teto de tentativas ([resiliência](../resiliencia-e-tolerancia-a-falhas/)) |
| Erro de cota esgotada ou de faturamento | Não retentar; alertar operação | — |
| Entrada excede a janela | Reduzir entrada e tentar uma vez | Falhar com erro classificado |
| Conteúdo estável se repete entre chamadas | Cache de prefixo do provedor, com prefixo idêntico e estável | Cache exato local para consultas idênticas |
| Teste e avaliação precisam de repetibilidade | Temperatura baixa, semente quando existir, gravação e reprodução de respostas | Aceitar variação e medir em conjunto, com várias amostras |

> Nota (posição minoritária): parte dos autores recomenda começar sem camada de abstração e chamar o provedor diretamente, porque abstrações precoces escondem capacidades e se tornam mínimo denominador comum. A posição dominante em plataformas com mais de uma aplicação é isolar o provedor desde o início, mas com porta fina e capacidades declaradas. Regra prática: porta fina sempre; gateway e roteador só com necessidade demonstrada.

> Nota (posição minoritária): cache semântico (por similaridade) é recomendado por alguns, mas outros alertam que o limiar é difícil de calibrar e que respostas erradas são servidas com confiança. Preferir chaves determinísticas ou cache exato; usar similaridade só com medição de acertos e erros.

### Política de redução de histórico

Aplicar em ordem, parando quando o orçamento fechar:

1. Remover conteúdo redundante e blocos de resultado de ferramenta já consumidos.
2. Substituir resultados grandes por referência curta ou por resumo.
3. Resumir o trecho mais antigo em um bloco único de resumo (com campos fixos: objetivo, decisões, restrições, pendências), mantendo literais as N mensagens mais recentes.
4. Extrair fatos duráveis para armazenamento externo e recuperá-los por consulta.
5. Se ainda não couber, falhar com erro classificado e pedir ao usuário que reinicie ou delimite.

Observações: o resumo é uma chamada ao modelo e herda seus riscos (perda de detalhes, alucinação); registrar o que foi resumido e manter o original fora do contexto para auditoria. A compactação do lado do provedor, quando existir, é opção equivalente, mas torna o conteúdo do contexto opaco para o sistema: registrar que ela está ativa.

### Escolha entre modos de entrega

- **Síncrono**: o mais simples; latência total igual ao tempo de geração completa. Para saídas curtas, ou para consumo por código.
- **Fluxo**: o chamador recebe uma sequência ordenada de eventos: início da mensagem, blocos de conteúdo com incrementos, fim de cada bloco, atualização do motivo de término e do uso, fim da mensagem; podem existir eventos de manutenção de conexão e eventos de erro no meio do fluxo. O erro em fluxo pode ocorrer depois de parte da resposta ter sido entregue: o sistema deve distinguir "falhou antes de qualquer fragmento" (retentar é seguro) de "falhou no meio" (descartar o parcial ou retomar com política explícita). Argumentos de ferramenta chegam como texto parcial e só podem ser interpretados após o fim do bloco. O motivo de término só é conhecido ao final do fluxo.
- **Lote**: submissão de muitos pedidos independentes, resultado em janela de horas, custo menor, cota própria. Exige identificador por pedido, tratamento de itens com falha individual, expiração e reconciliação. Não serve para fluxo interativo nem para conversas em que cada passo depende do anterior.

## Checklist

**Ao planejar**

- [ ] A porta interna está definida em termos do domínio, sem tipos do provedor.
- [ ] Existe um adaptador por provedor, com tradução de papéis, parâmetros, erros e motivos de término.
- [ ] Capacidades por modelo (janela, teto de saída, fluxo, imagens, ferramentas) estão em configuração.
- [ ] O orçamento de contexto está calculado: instrução de sistema, ferramentas, histórico, dados recuperados, reserva de saída, margem.
- [ ] Há política de redução de histórico definida e testada, preservando pares de chamada e resultado de ferramenta.
- [ ] O modo de entrega (síncrono, fluxo, lote) foi escolhido por caso de uso.
- [ ] O limite de saída foi definido por caso de uso.
- [ ] Todos os motivos de término possíveis têm tratamento, inclusive o desconhecido.
- [ ] A cota do provedor (requisições, tokens) foi comparada com a carga prevista, com folga para picos.
- [ ] A versão do modelo é fixada por identificador explícito.
- [ ] A estratégia de chaves, segredos e propriedade da cota (por aplicação, por equipe) está definida.
- [ ] Os campos de registro por chamada estão definidos (modelo, tokens, término, latência, correlação).
- [ ] Há plano para a indisponibilidade total do provedor (degradar, enfileirar, informar).

**Ao revisar**

- [ ] Nenhum tipo, nome de parâmetro ou código de erro do provedor aparece no domínio.
- [ ] Nenhuma chamada usa limite de saída implícito.
- [ ] Nenhum caminho entrega resposta truncada ou recusada como se fosse válida.
- [ ] A contagem de tokens usa o tokenizador do modelo de destino, com margem.
- [ ] O corte de histórico nunca separa chamada de ferramenta do resultado.
- [ ] Retentativas não repetem erros de entrada, de cota esgotada ou de recusa.
- [ ] A taxa de saída é limitada em tokens e há reação aos cabeçalhos de espera.
- [ ] Erros no meio do fluxo têm comportamento definido e testado.
- [ ] Chaves não chegam ao cliente final nem aos registros.
- [ ] O prefixo estável vem antes do conteúdo variável para aproveitar cache de prefixo.
- [ ] O uso real informado pelo provedor é registrado e reconciliado com a estimativa local.
- [ ] Existem testes com um adaptador falso que simula cada motivo de término, erro e erro no meio do fluxo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chamadas ao SDK do provedor espalhadas por serviços de domínio | Introduzir porta e adaptador; mover as chamadas para o adaptador |
| Nome do modelo e parâmetros escritos em código | Configuração versionada com identificador explícito |
| Apelido de modelo "mais recente" em produção | Fixar identificador datado; migrar por avaliação |
| Teto de saída omitido; textos cortados em produção | Definir teto por caso de uso; tratar término por limite |
| Resposta final com fim abrupto ou JSON incompleto | Verificar motivo de término antes de interpretar; falhar ou continuar |
| Histórico enviado integralmente até o erro de "entrada longa" | Orçamento prévio e política de redução |
| Corte de histórico por número de mensagens, ignorando tokens | Cortar por tokens, preservando pares coerentes |
| Resumo recursivo sem limite que degrada fatos ao longo do tempo | Resumo com campos fixos, fatos duráveis em armazenamento externo, referência ao original |
| Estimativa de tokens por contagem de caracteres | Tokenizador do modelo ou contagem do provedor, com margem |
| Retentativa imediata e sem limite após erro de taxa | Respeitar espera informada; backoff com jitter; teto |
| Tempo-limite curto em chamada síncrona de saída longa | Fluxo interno ou tempo-limite proporcional ao teto de saída |
| Recusa tratada como erro 5xx e repetida em laço | Classificar a recusa; fallback condicional ou resposta ao usuário |
| Fragmentos do fluxo mostrados sem validação em contexto sensível | Validação incremental ou entrega após validação |
| Falha no meio do fluxo mostra texto parcial como se fosse completo | Marcar o parcial, descartar ou retomar com política explícita |
| Lote usado em fluxo interativo | Reservar lote para trabalho sem urgência |
| Todo o tráfego em uma só chave e uma só cota | Separar cotas por aplicação e criticidade; gateway com limites |
| Abstração que só expõe o mínimo comum e esconde capacidades | Capacidades declaradas na porta; degradação explícita |
| Registros sem tokens e sem término | Registrar uso, término, versão e latência por chamada |
| Chave do provedor no cliente móvel ou web | Intermediar por servidor ou gateway com autenticação própria |
| Cache de resposta por similaridade sem medição | Cache exato; medir acertos e erros antes de ampliar |

## Exemplo agnóstico

Porta e adaptador, orçamento, tratamento de término e redução de histórico, em pseudocódigo neutro.

```text
// Tipos próprios do domínio
type Papel = SISTEMA | USUARIO | ASSISTENTE | RESULTADO_FERRAMENTA
type Mensagem = { papel, partes[], tokens_estimados? }
type Termino = CONCLUIDO | LIMITE_SAIDA | PARADA | PEDIDO_FERRAMENTA
             | PAUSA | RECUSA | JANELA_ESGOTADA | DESCONHECIDO
type Capacidades = { janela, teto_saida, fluxo, ferramentas, imagens, lote }
type Resultado = { mensagem, termino, uso{entrada, saida, cache}, modelo, detalhes? }

interface ModeloDeLinguagem {
  capacidades(): Capacidades
  contar_tokens(sistema, mensagens, ferramentas): int
  completar(pedido): Resultado             // síncrono
  completar_em_fluxo(pedido): Fluxo        // eventos ordenados + resultado final
  enviar_lote(pedidos[]): IdLote
}

// Orçamento
func orcar(cap, sistema, ferramentas, reserva_saida, margem):
  fixo = contar_tokens(sistema, [], ferramentas)
  return cap.janela - reserva_saida - fixo - (cap.janela * margem)

// Montagem do histórico dentro do orçamento
func montar(historico, dados, orcamento):
  msgs = historico + dados
  passos = [limpar_resultados_consumidos, resumir_resultados_grandes,
            resumir_trecho_antigo, extrair_fatos_duraveis]
  for passo in passos:
    if contar(msgs) <= orcamento: break
    msgs = passo(msgs)                       // cada passo preserva pares chamada/resultado
  if contar(msgs) > orcamento: lancar ErroContexto(CLASSIFICADO)
  return msgs

// Chamada com tratamento explícito de término
func chamar(modelo, sistema, historico, dados, caso_de_uso):
  cap = modelo.capacidades()
  teto = min(caso_de_uso.teto_saida, cap.teto_saida)
  msgs = montar(historico, dados, orcar(cap, sistema, caso_de_uso.ferramentas, teto, 0.05))
  r = modelo.completar({sistema, msgs, teto_saida: teto, temperatura: caso_de_uso.temp})
  registrar(r.modelo, r.uso, r.termino, latencia, correlacao)

  switch r.termino:
    CONCLUIDO, PARADA:     return Ok(r.mensagem)
    LIMITE_SAIDA:          return caso_de_uso.admite_continuacao
                              ? continuar(modelo, msgs, r.mensagem, tentativas_max = 2)
                              : Incompleto(r.mensagem)
    JANELA_ESGOTADA:       return Incompleto(r.mensagem)      // nunca tratar como final
    PEDIDO_FERRAMENTA:     return ExecutarFerramentaEContinuar(r, limite_iteracoes)
    PAUSA:                 return continuar_do_ponto(modelo, msgs, r.mensagem)
    RECUSA:                return tratar_recusa(r.detalhes)   // classifica; fallback condicional
    DESCONHECIDO, default: return Falha(TERMINO_INESPERADO)   // não presumir sucesso

// Classificação de erros do provedor feita no adaptador
func classificar(erro):
  switch erro:
    entrada_invalida, contexto_excedido -> NAO_RETENTAR (ou reduzir e tentar uma vez)
    limite_de_taxa, sobrecarga          -> RETENTAR_COM_ESPERA(erro.espera ?? backoff_jitter)
    cota_esgotada, autenticacao         -> NAO_RETENTAR, ALERTAR
    falha_interna                       -> RETENTAR_LIMITADO

// Fluxo com falha no meio
func consumir(fluxo, ui):
  acumulado = ""
  try:
    for evento in fluxo:
      if evento.tipo == INCREMENTO_TEXTO: acumulado += evento.texto; ui.mostrar(evento.texto)
    r = fluxo.resultado_final()              // aqui o término e o uso são conhecidos
    return tratar_termino(r)
  catch ErroNoFluxo:
    if acumulado == "": return RETENTAR            // nada entregue: seguro
    ui.marcar_incompleto(); return Incompleto(acumulado)
```

Orçamento ilustrativo (valores arbitrários): janela de 200 mil tokens; reserva de saída 4 mil; instrução de sistema 1,5 mil; ferramentas 2 mil; margem de 5% (10 mil). Espaço para histórico e dados: 200 000 − 4 000 − 1 500 − 2 000 − 10 000 = 182 500 tokens. Acima disso, a política de redução entra em ação. Mesmo que a janela permita mais, a política deve ter um alvo operacional bem menor que o teto quando a tarefa degradar com contexto longo.

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models*, O'Reilly, 2025, caps. sobre arquitetura de aplicações e inferência (não aberto: citado por conhecimento consolidado; a página oficial https://huyenchip.com/books/ foi aberta e só traz a descrição; as regras de gateway, cache e guardrails estão confirmadas pela fonte aberta do mesmo autor abaixo) — https://huyenchip.com/books/ — embasa: papel do gateway de modelos, camadas de uma aplicação com modelo, tratamento de falha de inferência.
- Jay Alammar e Maarten Grootendorst, *Hands-On Large Language Models*, O'Reilly, 2024, caps. sobre tokens, tokenizadores e arquitetura (não aberto: a página da editora respondeu 403; citado por conhecimento consolidado; as regras sobre tokenizadores e janela estão confirmadas pelas fontes abertas de guia e documentação) — https://www.oreilly.com/library/view/hands-on-large-language/9781098150952/ — embasa: tokens como unidade, variação de tokenizador entre modelos.

**Artigos/papers**

- Vaswani et al., *Attention Is All You Need*, 2017 — https://arxiv.org/abs/1706.03762 — embasa: arquitetura baseada em atenção que originou os modelos de linguagem atuais; resumo aberto (a página não trata de custo por comprimento de sequência; o crescimento de custo com o contexto é conhecimento consolidado, confirmado pela documentação de janela de contexto).

**Blogs**

- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: gateway de modelos como camada de abstração e fallback, cache (exato, semântico, de prefixo), guardrails e tensão com fluxo, métricas de latência e de taxa.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: decomposição de tarefas, evals antes de escolher modelos, cache por chaves determinísticas, guardrails de saída, experiência defensiva e feedback.
- Simon Willison's Weblog, tag de modelos de linguagem — https://simonwillison.net/tags/llms/ — embasa: variação do custo por tokens de raciocínio, preço por faixa de tamanho de prompt, endpoints compatíveis como protocolo de fato entre provedores.

**Sites/guias de referência**

- Documentação de API de provedor (guia de janelas de contexto) — https://platform.claude.com/docs/en/build-with-claude/context-windows — embasa: o que conta para a janela (sistema, mensagens, ferramentas, saída, raciocínio), degradação de acurácia com contexto longo, contagem prévia de tokens, comportamento no estouro, compactação e limpeza de resultados de ferramentas.
- Documentação de API de provedor (guia de streaming) — https://platform.claude.com/docs/en/build-with-claude/streaming — embasa: sequência de eventos em fluxo, eventos de manutenção e de erro no meio do fluxo, argumentos de ferramenta em JSON parcial, uso de fluxo interno para saídas longas.
- Documentação de API de provedor (motivos de término) — https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons — embasa: lista de motivos de término, recusa como resposta bem-sucedida e não como erro HTTP, tratamento de truncamento, pausa e janela esgotada, término só conhecido ao final do fluxo.
- Documentação de API de provedor (raciocínio) — https://platform.claude.com/docs/en/build-with-claude/thinking — embasa: raciocínio conta no limite de saída, volta resumido ou sem texto, blocos devolvidos sem alteração com resultado de ferramenta, parâmetros de amostragem não aceitos (consulta em 25 de dezembro de 2026).
- Documentação de API de provedor (limites de taxa) — https://developers.openai.com/api/docs/guides/rate-limits — embasa: limites por requisições e tokens, escopo por organização e projeto, cabeçalhos de limite e espera, backoff com jitter, não retentar erros de cota, impacto do teto de saída na reserva de cota, lote para trabalho sem urgência.
