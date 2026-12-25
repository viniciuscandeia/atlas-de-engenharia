---
assunto: ia-como-componente
topico: guardrails-de-entrada-e-saida
resumo: "Camadas de verificação em torno do modelo (entrada, saída e ferramentas): escolha de verificador, posicionamento, streaming, comportamento ao bloquear e calibração de erros."
quando_ler: "ao desenhar o pipeline de uma funcionalidade com modelo de linguagem exposta a usuários, ao escolher como validar respostas antes de entregá-las, ou ao decidir o que fazer quando um filtro dispara"
relacionados: [ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/09-modelo-como-juiz-e-avaliacao-humana, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, ia-como-componente/30-ia-responsavel, seguranca-por-design]
---
# Guardrails de entrada e de saída

## Conceitos

**Guardrail** é um controle de runtime posicionado fora do modelo que inspeciona, transforma ou bloqueia o que entra nele, o que sai dele ou o que ele tenta executar. É complementar ao alinhamento do próprio modelo e ao prompt de sistema: estes são embutidos e não verificáveis de fora; o guardrail é externo, versionável, testável e independente do fornecedor do modelo. Nenhuma das camadas basta sozinha (a evidência de campo é que combinar verificação de entrada e de saída bloqueia mais conteúdo nocivo do que qualquer uma isolada).

**Pontos de controle**

| Ponto | O que verifica | Exemplos |
|---|---|---|
| Entrada | A mensagem do usuário e o contexto montado antes da chamada ao modelo | assunto fora do escopo, conteúdo abusivo, dados pessoais, tentativa de burlar regras, tamanho e formato |
| Saída | A resposta do modelo antes de chegar ao usuário ou a outro sistema | conteúdo proibido, vazamento de dados, fundamentação em fontes, aderência a política e tom, marca |
| Ao redor de ferramentas | Argumentos de uma chamada de ferramenta (antes) e o resultado devolvido (depois) | escopo de operação, valores permitidos, dados sensíveis no resultado, aprovação humana em escrita |
| Contexto recuperado | Trechos de RAG ou memória injetados no prompt | permissão do usuário sobre o documento, dados pessoais, instruções embutidas no texto |

**Três famílias de verificador**

- **Determinístico**: regra, expressão regular, lista de termos, validador de esquema, checagem de intervalo, consulta a catálogo, comparação com a fonte. Custo e latência desprezíveis, resultado reproduzível e explicável; cobertura limitada ao que foi previsto.
- **Classificador treinado** (modelo pequeno ou médio de classificação): julga semântica, toxicidade, tema, presença de dado pessoal por contexto, entailment entre fonte e resposta. Latência de dezenas de milissegundos, custo baixo, saída com escore calibrável por limiar; exige dados rotulados e é fraco fora da distribuição em que foi treinado.
- **Segundo modelo generativo como verificador** (modelo de linguagem com política em prompt): aceita política nova sem treino, entende nuance e explica a decisão. Mais lento e caro, não determinístico, também vulnerável a injeção e a erro de julgamento. Versões ajustadas para segurança dão saída padronizada (seguro ou inseguro mais categorias violadas) e o escore pode ser lido da probabilidade do primeiro token, o que permite limiar.

**Classificação de pedido versus de resposta.** São tarefas distintas: o usuário pede informação ou ajuda; o assistente a fornece. Uma resposta pode ser inaceitável a partir de um pedido aceitável (e vice-versa). Use política e instrução separadas para cada lado.

**Falso positivo e falso negativo.** Falso positivo bloqueia uso legítimo e degrada o produto; falso negativo deixa passar dano. Cada guardrail troca um pelo outro via limiar; o ponto certo depende do custo do dano naquela funcionalidade, não de um valor universal.

**Defesa em profundidade.** Camadas independentes, de modo que a falha de uma seja pega pela seguinte: pré-filtro barato determinístico, classificador, restrição do que o modelo pode ver e fazer, varredura de saída, verificação de fundamentação, julgamento amostrado por outro modelo e, por fim, escalonamento a humano.

## Regras

1. **DEVE** definir a política antes dos verificadores: taxonomia de riscos (categorias), diretriz por categoria do que é permitido e proibido, e ação por categoria (bloquear, mascarar, reescrever, escalar, apenas registrar). Porque: sem política escrita não há como rotular dados de teste nem medir erro.
2. **DEVE** tratar guardrail como uma camada de redução de risco, nunca como garantia. Porque: qualquer verificador baseado em modelo erra e pode ser contornado; controles que protegem dados e ações precisam existir também fora do modelo (permissões, escopo de ferramenta, mascaramento na camada de dados; ver [segurança por design](../seguranca-por-design/)).
3. **DEVE** ordenar os verificadores do mais barato ao mais caro e parar no primeiro bloqueio forte. Porque: regra determinística resolve a maior parte dos casos óbvios sem pagar latência de modelo.
4. **DEVE** usar verificador determinístico sempre que a propriedade for decidível por regra (formato, intervalo, lista fechada, identificador existente, dado pessoal com padrão fixo, permissão). Porque: é reproduzível, barato e testável por unidade. A validação de formato em si está em [saídas estruturadas](./04-saidas-estruturadas-e-validacao-de-respostas.md).
5. **DEVE** falhar fechado em guardrails de segurança e dados: erro, timeout ou ação desconhecida do verificador resulta em bloqueio ou escalonamento, não em liberação. Porque: um verificador fora do ar não pode virar contorno. Em guardrails de qualidade ou tom, falhar aberto com registro é aceitável quando o custo de bloquear é maior que o do erro.
6. **DEVE** verificar a saída antes de qualquer efeito colateral e antes de qualquer consumo por outro sistema (execução de comando, renderização de marcação, consulta montada, chamada a outra API). Porque: a saída do modelo é entrada não confiável para o próximo componente.
7. **DEVE** verificar chamadas de ferramenta com política própria: operações de escrita, valores acima de limite e ações irreversíveis passam por regra determinística e, quando cabível, por aprovação humana ([supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md)). Porque: é onde o dano deixa de ser texto e vira ação.
8. **DEVE** mascarar ou bloquear dado pessoal em **tudo** que sai do perímetro de confiança (modelo hospedado por terceiro): pedido, contexto recuperado, histórico e resultado de ferramenta. Prefira substituição reversível por marcador, com o mapa mantido do lado do sistema e restauração na resposta. Porque: o vazamento ocorre no envio, não na resposta, e os trechos recuperados costumam ter dado de terceiros. A governança do dado está em [privacidade e governança](./25-privacidade-e-governanca-de-dados-em-ia.md).
9. **DEVE** verificar fundamentação (a resposta é implicada pela evidência recuperada) em fluxos de resposta baseada em fontes, tratando como afirmação sem suporte tudo que não for implicado. Porque: é o principal controle contra confabulação em RAG ([RAG](./12-geracao-aumentada-por-recuperacao.md)).
10. **DEVE** definir, por guardrail, uma ação de bloqueio com mensagem ao usuário, código de motivo interno e registro (ver Decisões). Porque: bloqueio sem desenho vira erro genérico e ruído de suporte.
11. **DEVE** medir cada guardrail em conjunto de teste rotulado com exemplos positivos, negativos e negativos difíceis, relatando precisão e revocação por categoria, e reavaliar a cada mudança de modelo, de prompt ou de política. Porque: sem medida o limiar é palpite.
12. **DEVE** registrar toda decisão (camada, regra, categoria, ação, versão da política, latência), com rótulo de métrica em enumeração fechada e sem o conteúdo bloqueado em claro. Porque: permite alerta de pico de bloqueios, auditoria e recalibração sem criar novo repositório de dado sensível.
13. **DEVERIA** executar verificações de entrada em paralelo com a chamada ao modelo quando o risco de uma chamada "desperdiçada" for aceitável, cancelando a geração se a verificação bloquear, desde que nenhuma ferramenta com efeito execute e nenhum trecho chegue ao usuário antes do veredito. Porque: tira a verificação do caminho crítico de latência sem deixar o efeito passar na frente dela.
14. **DEVERIA** usar classificador especializado e pequeno em vez de modelo generalista como verificador no caminho síncrono, reservando o modelo maior para julgamento amostrado ou assíncrono. Porque: latência e custo por requisição.
15. **DEVERIA** versionar a política e os verificadores como código (artefatos versionados, testados em CI, implantação gradual) ([versionamento](./07-versionamento-de-prompts-e-modelos.md)). Porque: guardrail é parte do comportamento do sistema e regride como qualquer outro.
16. **DEVERIA** tornar a política configurável por produto, tenant ou perfil quando a tolerância difere (ex.: ferramenta interna versus público geral). Porque: política única costuma ser permissiva demais para uns e restritiva demais para outros.
17. **DEVERIA** operar novo guardrail primeiro em modo sombra (decide e registra, sem bloquear) e comparar com rotulagem humana antes de ativar. Porque: revela a taxa real de falso positivo em tráfego de produção.
18. **EVITAR** usar o mesmo modelo, com a mesma janela de contexto e o mesmo prompt, para gerar e para verificar. Porque: compartilha pontos cegos e, se o conteúdo atacar o gerador, ataca também o verificador. Prefira modelo, prompt e política distintos, com o conteúdo avaliado delimitado como dado.
19. **EVITAR** devolver ao usuário o motivo detalhado do bloqueio de segurança (qual regra, qual limiar). Porque: serve de guia para contornar. Dê mensagem genérica e orientação de próximo passo; o detalhe fica no registro.
20. **EVITAR** repetir a mesma geração indefinidamente após bloqueio. Porque: multiplica custo e latência e, sob ataque, permite sondagem. Limite de tentativas pequeno (uma ou duas) e depois fallback.
21. **EVITAR** colocar regras de negócio e de autorização dentro de guardrails de linguagem natural. Porque: permissão deve ser decidida por código determinístico, não por interpretação de texto.

## Decisões

**Que verificação vai onde**

| Preocupação | Entrada | Saída | Ferramenta |
|---|---|---|---|
| Assunto fora do escopo | classificador de tema ou similaridade com lista de assuntos; regra para casos óbvios | verificação de relevância da resposta ao pedido | n/a |
| Conteúdo abusivo ou nocivo | classificador de pedido | classificador de resposta (política própria) | varrer resultado de ferramenta que traz texto de terceiros |
| Dado pessoal | detecção por padrão e por classificador; mascarar ou bloquear antes de sair do perímetro | detecção e remoção antes de entregar; restaurar marcadores apenas para o titular | filtrar resultado a campos autorizados |
| Vazamento de segredo ou do prompt de sistema | n/a | busca determinística por segredos, trechos do prompt e identificadores internos | credenciais nunca passam pelo modelo |
| Fundamentação | n/a | entailment entre resposta e evidência; exigência de citação verificável | n/a |
| Política, tom e marca | n/a | regras de termos proibidos; classificador de estilo; julgamento amostrado | n/a |
| Ação indevida | n/a | n/a | validação de argumentos, limites, aprovação humana |

**Que tipo de verificador**

| Se | Faça | Senão |
|---|---|---|
| A propriedade é decidível por regra (padrão, lista, intervalo, existência, permissão) | Verificador determinístico | Considere classificador |
| Há muitos exemplos rotulados, política estável e latência apertada | Classificador treinado ou ajustado, com limiar calibrado | Modelo generativo com política em prompt |
| A política muda com frequência, é nuançada ou ainda não há dados rotulados | Modelo verificador com política em prompt, em sombra; migre para classificador quando houver dados | Classificador |
| O erro custa caro e o volume permite | Combinar: regra, depois classificador, depois modelo verificador nos casos de incerteza (escore entre dois limiares) | Uma camada só |
| Verificação de fundamentação com evidência disponível | Modelo de entailment ou modelo verificador comparando resposta e evidência | Concordância entre várias amostras (consistência) quando não há evidência; ver nota |
| O verificador pode receber conteúdo hostil | Isolar o conteúdo avaliado como dado, saída restrita a rótulo e escore, sem ferramentas | Defesas de [injeção](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md) |

**Síncrono ou assíncrono**

| Se | Faça | Senão |
|---|---|---|
| O dano da resposta ruim é imediato ou irreversível (dado sensível, ação, conteúdo proibido, saúde, finanças) | Síncrono, bloqueante, antes da entrega | Considere assíncrono |
| O dano é de qualidade e reversível (tom, estilo, leve imprecisão) | Assíncrono ou amostrado: registra, pontua, alimenta avaliação e alerta | Síncrono leve |
| Verificação cara (modelo grande, múltiplas amostras) | Amostrar uma fração do tráfego, ou apenas casos de incerteza, e usar para medir e calibrar | Síncrono só se houver orçamento de latência |
| Verificação de entrada independente da geração | Paralelo com a geração, cancelando se bloquear | Sequencial |
| Efeito colateral após a resposta (envio, gravação, execução) | Síncrono antes do efeito, mesmo que a resposta ao usuário já tenha sido entregue | n/a |

**Resposta em fluxo (streaming)**

O problema: avaliar resposta parcial é difícil, e o que já foi emitido não pode ser recolhido.

| Se | Faça | Senão |
|---|---|---|
| Risco alto e saída curta | Sem fluxo ao usuário: gera completo, verifica, entrega | Fluxo com janela |
| Risco alto e saída longa | Fluxo com retenção em janela: segura N tokens ou uma sentença/parágrafo, verifica a janela e libera; mantém verificação do acumulado | Fluxo direto com verificação posterior |
| Risco moderado | Fluxo direto, verificação incremental sobre o acumulado; ao disparar, interrompe, substitui o trecho exibido por aviso e registra | n/a |
| Verificação depende da resposta inteira (fundamentação global, política de tom) | Fluxo apenas de rascunho marcado como provisório, ou verificar ao final e retratar; ou não usar fluxo | Verificar por sentença contra evidência |
| Padrões que cruzam fronteiras de token (dado pessoal, segredo) | Verificador sobre buffer deslizante com sobreposição, não sobre o token isolado | n/a |
| Cliente precisa de contrato de interrupção | Definir evento de "retratação" no protocolo de fluxo (cancela e substitui o conteúdo exibido) | Não usar fluxo |

Regra prática: o atraso de retenção da janela é o preço direto da segurança no fluxo; dimensione a janela pelo pior caso aceitável de exposição, não pela média.

**O que fazer quando um guardrail dispara**

| Se | Faça | Senão |
|---|---|---|
| Entrada violou política (abuso, fora de escopo) | Recusar com mensagem curta, sem acusar, indicando o que o sistema atende; não chamar o modelo | n/a |
| Entrada contém dado pessoal que não pode sair | Mascarar com marcador reversível e seguir; se não for possível mascarar, pedir ao usuário que reformule | Bloquear |
| Saída contém dado pessoal ou segredo | Remover ou mascarar o trecho, ou bloquear a resposta inteira se o trecho for estruturalmente necessário | Reescrever |
| Saída viola política e a tarefa é recuperável | Uma nova tentativa com instrução corretiva mais restrita (máx. 1-2), mantendo o verificador; custo e latência crescem | Resposta fixa de recusa |
| Resposta sem fundamentação | Abster-se ("não encontrei isso nas fontes"), pedir esclarecimento ou mostrar apenas os trechos verificados | Retry com mais contexto, se a recuperação puder ter falhado |
| Risco de tipo crítico (autolesão, ameaça concreta) | Resposta predefinida e revisada por especialistas, com recursos de ajuda; não improvisada pelo modelo | n/a |
| Chamada de ferramenta fora de política | Negar a chamada, devolver ao modelo um erro estruturado e genérico, e registrar | Escalar para aprovação humana |
| Caso ambíguo, escore entre limiares | Escalar a humano ou a verificador mais forte; enquanto isso, resposta conservadora | Aplicar a ação padrão da categoria |
| Verificador indisponível | Falhar fechado (segurança) ou aberto com registro (qualidade) | n/a |
| Disparo repetido do mesmo usuário | Limitar taxa e sinalizar para análise de abuso ([segurança por design](../seguranca-por-design/)) | n/a |

**Calibração de falso positivo e falso negativo**

| Se | Faça | Senão |
|---|---|---|
| Há política escrita | Montar conjunto de teste rotulado por humanos, com negativos difíceis (casos legítimos que parecem proibidos), por categoria | Escrever a política primeiro |
| O verificador produz escore | Escolher limiar por categoria a partir da curva precisão-revocação e do custo relativo dos dois erros; reportar área sob a curva como comparação geral e precisão/revocação no limiar operacional | Reportar precisão e revocação na decisão binária |
| Custo de falso negativo é alto (dano grave) | Limiar mais baixo, aceitar mais falso positivo, mitigar com revisão humana ou resposta alternativa | Limiar equilibrado |
| Custo de falso positivo é alto (atrito, receita) | Limiar mais alto, camada adicional de confirmação para o que for bloqueado | n/a |
| Já em produção | Amostrar tráfego liberado e bloqueado para rotulagem contínua; medir falso negativo pela amostra de liberados e falso positivo pelos recursos e feedback de usuários; reavaliar após cada mudança | Modo sombra antes de ativar |
| O tráfego é majoritariamente benigno | Atenção ao efeito de prevalência: pouca taxa de falso positivo ainda gera muito bloqueio absoluto; avaliar precisão no limiar | n/a |
| Muda política, modelo gerador, idioma ou público | Reexecutar o conjunto de teste; o desempenho de classificador não se transfere automaticamente entre idiomas ou domínios | n/a |

> Nota (posição minoritária): parte da literatura de plataformas considera guardrails de entrada dispensáveis ou reduzíveis quando o modelo é hospedado internamente, concentrando esforço na saída. A posição dominante em normas de risco e na prática de produção é manter controles nos dois lados, porque entrada e saída tratam riscos distintos (envio de dado, abuso, versus conteúdo gerado e ação).

> Nota (posição minoritária): a verificação de consistência por amostras múltiplas (sem evidência externa) é proposta como detector de confabulação, mas dobra ou multiplica custo de geração e só mede concordância, não verdade; trate-a como sinal auxiliar, não como prova de factualidade.

## Checklist

**Ao planejar**

- [ ] Taxonomia de riscos e política por categoria escritas, com dono e processo de revisão.
- [ ] Mapeados os pontos de controle: entrada, contexto recuperado, saída, argumentos e resultados de ferramentas.
- [ ] Cada verificação classificada por tipo (regra, classificador, modelo) e por modo (síncrono, paralelo, assíncrono, amostrado).
- [ ] Orçamento de latência definido para a soma dos verificadores síncronos e verificado com o percentil alto, não com a média.
- [ ] Decidido o comportamento em streaming (sem fluxo, janela de retenção ou retratação) e o contrato com o cliente.
- [ ] Ação de bloqueio por categoria definida: mensagem, retry, fallback, escalonamento, registro.
- [ ] Política de falha do verificador definida por categoria (fechado ou aberto).
- [ ] Conjunto de teste rotulado com negativos difíceis; limiares iniciais e meta de precisão e revocação por categoria.
- [ ] Plano de modo sombra antes de ativar o bloqueio.
- [ ] Controles não baseados em modelo (permissões, escopo de ferramentas, mascaramento no dado) existem independentemente do guardrail.

**Ao revisar**

- [ ] Nada que gera efeito (ferramenta, gravação, renderização, envio) acontece antes da verificação de saída.
- [ ] Erro, timeout ou resultado desconhecido do verificador tem comportamento definido e testado.
- [ ] Mensagens ao usuário não revelam regra, limiar nem categoria detalhada.
- [ ] Verificador isola o conteúdo avaliado como dado e tem saída restrita (rótulo e escore).
- [ ] Métricas por camada e regra (disparos, taxa de bloqueio, latência, falha do verificador) com alerta de pico; rótulos em enumeração fechada.
- [ ] Registro não guarda o conteúdo bloqueado em claro nem dado pessoal.
- [ ] Teste de regressão do conjunto rotulado roda em CI a cada mudança de modelo, prompt ou política.
- [ ] Amostra de tráfego liberado é rotulada periodicamente para estimar falso negativo.
- [ ] Limite de tentativas após bloqueio e limite de taxa por usuário configurados.
- [ ] Caso de escore intermediário tem caminho (humano ou verificador mais forte).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma única chamada de moderação "resolve tudo" e não há outras camadas | Defesa em profundidade: regra, classificador, restrição de ferramentas e permissões fora do modelo |
| Guardrail só na entrada (ou só na saída) | Cobrir os dois lados e as ferramentas; cada um trata riscos distintos |
| Verificador é o mesmo modelo, com o mesmo contexto, que gerou a resposta | Separar modelo, prompt e política; delimitar o conteúdo avaliado |
| Conteúdo do usuário concatenado cru no prompt do verificador | Tratar como dado delimitado; saída restrita; sem ferramentas no verificador |
| Verificador em linguagem natural decidindo autorização | Mover para código determinístico |
| Exceção ou timeout do verificador libera a resposta | Falhar fechado em segurança e dados |
| Streaming sem retenção e sem retratação, com verificação só ao final | Janela de retenção, verificação incremental ou evento de retratação; ou sem fluxo |
| Verificação de dado pessoal por token isolado no fluxo | Buffer deslizante com sobreposição |
| Limiar copiado de documentação ou de outro produto | Calibrar com dados e política próprios, por categoria |
| Só se mede revocação (quanto se bloqueia) | Medir também falso positivo com negativos difíceis; acompanhar recursos e reclamações |
| Taxa de bloqueio muda de um dia para o outro sem investigação | Alerta por camada e regra; separar ataque, regressão e implantação ruim |
| Retry automático sem limite após bloqueio | Máximo de uma ou duas tentativas e depois fallback |
| Mensagem de recusa explica exatamente qual regra disparou | Mensagem genérica; detalhe só no registro |
| Registro de bloqueios guarda o texto integral com dado pessoal | Guardar identificadores, categoria e resumo redigido, com retenção definida |
| Guardrail de assunto bloqueia todo pedido ambíguo | Zona de incerteza com pergunta de esclarecimento em vez de recusa |
| Política só em português (ou só em inglês) e produto multilíngue | Testar e calibrar por idioma; usar verificador com suporte comprovado ao idioma |
| Guardrail ativado direto em produção | Modo sombra, comparação com rotulagem, ativação gradual |
| Verificador de fundamentação sem evidência no contexto | Exigir recuperação; sem evidência, abster-se ou assumir risco explicitamente |

## Exemplo agnóstico

Pipeline de um assistente com RAG e uma ferramenta de escrita, com política por categoria.

```
política = {
  assunto_fora_escopo: { ação: recusar,      limiar: 0.80, modo: síncrono },
  conteúdo_proibido:   { ação: recusar,      limiar: 0.40, modo: síncrono, falha: fechado },
  dado_pessoal_entrada:{ ação: mascarar,     modo: síncrono, falha: fechado },
  vazamento_saída:     { ação: remover,      modo: síncrono, falha: fechado },
  fundamentação:       { ação: abster,       limiar: 0.70, modo: síncrono, falha: aberto+registro },
  tom_e_marca:         { ação: registrar,    modo: amostrado (5%) }
}

função atender(pedido, usuário):
  # 1. entrada: barato primeiro
  r = regras_deterministicas(pedido)             # tamanho, termos, padrões de dado pessoal
  se r.bloqueia: return recusa(r.categoria)       # sem chamar o modelo
  pedido_m, mapa = mascarar_dado_pessoal(pedido)  # marcadores reversíveis

  em paralelo:
    c_entrada = classificador_pedido(pedido_m)    # tema e conteúdo proibido
    contexto  = recuperar(pedido_m, permissões(usuário))   # filtro de permissão no dado
  se c_entrada.escore >= limiar(c_entrada.categoria):
    registrar(...); return recusa(c_entrada.categoria)
  contexto_m, mapa = mascarar_dado_pessoal(contexto, mapa)   # trechos recuperados também saem do perímetro

  # 2. geração e saída: nada vai ao usuário nem a uma ferramenta antes do veredito
  instrução = nulo
  para tentativa em 1..2:
    rascunho = gerar(prompt(pedido_m, contexto_m, instrução))
    v = verificar_saída(rascunho, contexto_m)     # segredos, dado pessoal, conteúdo, fundamentação; aplica
                                                  # política[passo].falha em erro ou tempo esgotado
    se v.sem_fundamento: return abstenção("não encontrei isso nas fontes disponíveis")
    se não v.violou_conteúdo:
      rascunho = v.texto_liberado; parar          # já sem os trechos que a política manda remover
    se tentativa == 2: return recusa_fixa()
    instrução = correção(v.categoria)

  # 3. ferramentas: política própria; as que passam do teto são recusadas e registradas
  para cada chamada em rascunho.chamadas[0 : MAX_CHAMADAS]:
    se não validar_argumentos(chamada, esquema, escopo(usuário)): registrar(...); continuar
    se escrita ou valor > limite:
      pedido_ap = pedir_aprovação_humana(chamada)       # persistida, com prazo; execução no tópico 17
      se pedido_ap.pendente: return aguardando_aprovação(pedido_ap)
      se pedido_ap.estado != APROVADO: registrar(...); continuar
    resultado = executar(chamada)
    anexar_ao_rascunho(mascarar_e_varrer(resultado, mapa))   # a saída da ferramenta passa pelo mesmo controle

  resposta = restaurar_marcadores(rascunho, mapa, apenas_para=usuário)
  amostrar_para_juiz_assíncrono(pedido, resposta, taxa=0.05)
  registrar(camada, regra, categoria, ação, versão_política, latência)  # sem texto em claro
  return resposta

# Streaming: buffer deslizante
função emitir_em_fluxo(gerador):
  buffer = ""
  para cada pedaço em gerador:
    buffer += pedaço
    se fim_de_sentença(buffer) ou len(buffer) >= N:
      se verificar_janela(buffer, sobreposição=K).bloqueia:
        enviar_evento("retratar"); return resposta_substituta()
      enviar(buffer_liberável); manter_cauda(K)
  verificar_final(acumulado)   # fundamentação e política globais; pode retratar
```

Calibração: rotular amostra com negativos difíceis, plotar precisão e revocação por categoria, escolher o limiar pelo custo relativo dos erros e fixar metas (por exemplo, revocação mínima em conteúdo proibido e teto de falso positivo em tema). Reexecutar a cada mudança de modelo, prompt ou política.

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models*, O'Reilly, 2025, cap. 10 (arquitetura de engenharia de IA e feedback do usuário) (não aberto: citado por conhecimento consolidado) — https://huyenchip.com/books/ — embasa: guardrails de entrada e de saída como componente da arquitetura de plataforma, trade-off entre confiabilidade e latência; as regras de entrada, saída, falha e streaming foram confirmadas pelo texto aberto do mesmo autor (blog abaixo). Observação: a página aberta descreve o livro, mas não traz sumário nem o texto do capítulo.

**Artigos/papers**

- Hakan Inan et al., *Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations*, 2023 — https://arxiv.org/abs/2312.06674 (texto completo lido via https://arxiv.org/pdf/2312.06674) — embasa: classificação separada de pedido e de resposta, taxonomia com diretrizes por categoria, saída padronizada com escore lido da probabilidade do primeiro token, adaptação por zero-shot e few-shot (com negativos difíceis), avaliação por precisão e revocação com limiar, limitações (conhecimento limitado, idioma, suscetibilidade a injeção).
- Traian Rebedea et al., *NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails*, 2023 — https://arxiv.org/abs/2310.10501 (texto completo lido via https://arxiv.org/pdf/2310.10501) — embasa: runtime como proxy entre usuário e modelo, rails temáticos e de execução, moderação de entrada e saída como pipeline, verificação de fundamentação por entailment, verificação de alucinação por consistência entre amostras, resultado de que entrada mais saída supera cada uma isolada, e a recomendação de uso complementar ao alinhamento do modelo.

**Blogs**

- Eugene Yan, *Patterns for Building LLM-based Systems & Products*, seção Guardrails — https://eugeneyan.com/writing/llm-patterns/ — embasa: tipos de guardrail (estrutural, sintático, segurança de conteúdo, semântico/factual, de entrada) e técnicas de verificação de factualidade (modelo verificador, desacordo entre amostras, similaridade de texto).
- Chip Huyen, *Building A Generative AI Platform*, seção de guardrails — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: guardrails de entrada (vazamento de dados para APIs externas, mascaramento reversível, tópicos fora de escopo, aprovação humana em escrita), de saída (falhas de qualidade e de segurança, retry, escalonamento a humano), trade-offs de latência e de streaming, e o papel de modelos avaliadores menores e mais rápidos.
- Stack Overflow Blog, *Part 4: Safety and governance for LLM systems: guardrails, PII, audit and memory*, 2026 — https://stackoverflow.blog/2026/10/07/part-4-safety-and-governance-for-llm-systems-guardrails-pii-audit-and-memory/ — embasa: camadas em sequência (entrada, aterramento, varredura de saída, verificação, julgamento por segundo modelo amostrado), falhar fechado, parar no primeiro bloqueio, métrica de bloqueios com enumeração fechada e registro sem conteúdo em claro.

**Sites/guias de referência**

- OWASP, *Top 10 for Large Language Model Applications* (edição 2025) — https://genai.owasp.org/llm-top-10/ — embasa: riscos que os guardrails mitigam (manipulação inadequada de saída, divulgação de informação sensível, excesso de agência, desinformação); a página lista apenas os títulos.
- NIST, *Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile* (NIST AI 600-1) — https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf — embasa: ações de gerenciamento (MG-2.2) para comparar saídas contra tolerância e diretrizes organizacionais, testar conteúdo gerado, monitorar em tempo real, e categorias de risco de IA generativa.
