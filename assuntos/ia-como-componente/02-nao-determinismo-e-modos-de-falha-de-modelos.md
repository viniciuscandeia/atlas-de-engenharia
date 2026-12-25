---
assunto: ia-como-componente
topico: nao-determinismo-e-modos-de-falha-de-modelos
resumo: "Origens da variabilidade de saída de modelos generativos, modos de falha característicos (muitos silenciosos) e técnicas de projeto para tolerá-los: reprodutibilidade parcial, verificação posterior, votação, sinalização de incerteza e efeitos repetíveis."
quando_ler: "ao desenhar qualquer fluxo em que a saída de um modelo generativo alimenta outro componente, decisão ou efeito colateral, ou ao definir testes, cache e retentativas para esse fluxo"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/24-experiencia-de-produto-com-ia, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia]
---
# Não determinismo e modos de falha de modelos

## Conceitos

**Modelo como componente probabilístico.** Um modelo generativo produz, a cada passo, uma distribuição de probabilidade sobre o próximo símbolo; a saída é uma sequência escolhida dessa distribuição. Mesmo quando a escolha é a mais provável, a distribuição em si depende de milhões de operações numéricas e de uma entrada que o chamador só controla em parte. Tratar o modelo como função pura (`f(entrada) = saída`) é o erro de modelagem original deste assunto. O contrato correto é: dada a entrada, o componente devolve **uma amostra de um conjunto de saídas plausíveis**, algumas incorretas.

**Quatro fontes de variabilidade**, em ordem de controlabilidade decrescente para quem consome o modelo como serviço:

| Fonte | Mecanismo | Controlável pelo consumidor? |
|---|---|---|
| Amostragem | O decodificador sorteia o próximo símbolo conforme temperatura, corte por quantidade (top-k) ou por massa de probabilidade (top-p). Temperatura alta achata a distribuição; temperatura zero equivale a escolher sempre o mais provável (decodificação gulosa). | Sim, quando o provedor expõe os parâmetros. Alguns provedores fixam ou removem alguns deles. |
| Ruído numérico de inferência | Aritmética de ponto flutuante não é associativa: somar na ordem A ou B dá resultados levemente diferentes. A ordem de redução muda com o tamanho do lote, a quantidade e o modelo do acelerador e a precisão numérica. Em carga variável, a mesma requisição cai em lotes diferentes. Diferenças minúsculas nos primeiros símbolos podem divergir em cadeias de raciocínio inteiras. | Pouco ou nada em serviço hospedado; parcialmente em inferência própria (núcleos invariantes ao lote, precisão maior, lote fixo, ao custo de vazão). |
| Mudança silenciosa do modelo | O provedor atualiza pesos, ajuste fino, filtros de segurança, prompt de sistema oculto ou infraestrutura sob o mesmo identificador. O comportamento pode piorar em uma tarefa e melhorar em outra. | Só mitigável: fixar versão datada quando existir, monitorar, ter conjunto de regressão. |
| Sensibilidade à entrada | Diferenças semanticamente irrelevantes (ordem de itens, espaços, sinônimos, posição da informação no contexto) mudam a saída. | Sim, por normalização e por projeto do contexto, mas nunca por completo. |

**Temperatura zero não é determinismo.** A decodificação gulosa remove o sorteio, mas não o ruído numérico. A semente fixa, quando existe, remove apenas o sorteio. O que se obtém é **reprodutibilidade parcial**: saídas mais estáveis, nunca garantidas idênticas.

**Modos de falha característicos.** São falhas do tipo "resposta fluente e bem formada, mas errada ou inadequada", por isso difíceis de perceber:

- **Alucinação:** conteúdo inventado apresentado como fato (entidades, citações, números, chamadas de função inexistentes). Surge porque o modelo é treinado para continuar texto plausível, não para recusar o que não sabe; o ajuste por preferência humana pode agravar o problema ao premiar respostas confiantes. Taxas-base de 5% a 10% em tarefas comuns são citadas na prática, e baixá-las de 2% é difícil mesmo em tarefas simples como resumo.
- **Erro plausível:** resposta coerente com o raciocínio aparente, mas com um passo errado. É a forma mais perigosa porque passa em revisão superficial.
- **Excesso de confiança:** o tom e a probabilidade interna não acompanham a taxa real de acerto. Redes modernas são mal calibradas; confiança verbalizada pelo modelo ("tenho certeza") tem pouca ou nenhuma relação garantida com o acerto.
- **Recusa indevida:** o modelo se nega a responder pedido legítimo (por filtro de segurança, ambiguidade ou ajuste excessivo). Também é silenciosa quando o chamador trata a recusa como resposta válida.
- **Perda de instruções em contexto longo:** o desempenho é maior quando a informação relevante está no início ou no fim do contexto e cai quando está no meio, mesmo em modelos de contexto longo. Instruções do sistema podem ser "esquecidas" em conversas longas.
- **Inconsistência entre chamadas:** a mesma pergunta, ou duas perguntas equivalentes, dão respostas contraditórias; um fluxo de várias etapas acumula o erro.
- **Deriva de comportamento:** o mesmo identificador de modelo muda de comportamento no tempo (queda de acerto em uma tarefa, mudança de formato, mais ou menos disposição para responder).

**Composição de erros.** Em um fluxo de N etapas, cada uma com taxa de sucesso p, a probabilidade de sucesso total é aproximadamente p^N. Com p = 0,95 e N = 10, ≈ 60%. Quanto mais etapas generativas encadeadas sem verificação, pior.

**Incerteza.** Há três famílias de estimativa, da mais barata e fraca à mais cara e forte: (1) probabilidade dos símbolos gerados, quando exposta, que exige calibração antes de ser lida como probabilidade de acerto; (2) concordância entre várias amostras (autoconsistência), que usa a dispersão como sinal; (3) verificação independente (regra determinística, recuperação de fonte, segundo modelo, humano). Confiança verbalizada pelo modelo é a mais fraca e só serve como sinal auxiliar.

## Regras

1. **DEVE** tratar toda saída de modelo como entrada não confiável para o restante do sistema, com validação e verificação antes de qualquer efeito irreversível. Porque: a falha mais comum é fluente e correta na forma.
2. **DEVE** projetar o contrato do componente como "amostra de um conjunto de saídas aceitáveis" e especificar o que torna uma saída aceitável (propriedades verificáveis), não o texto exato esperado. Porque: igualdade exata de texto é inatingível.
3. **DEVE** tornar idempotentes ou deduplicáveis todos os efeitos disparados por uma geração, com chave de idempotência derivada da intenção de negócio, não do texto gerado, e gravar a decisão antes do efeito. Porque: regenerar, retentar ou reexecutar produz saídas diferentes; efeitos duplicados ou divergentes são o dano real. Receita em [uso de ferramentas](./13-uso-de-ferramentas-por-modelos.md), regra 40; idempotência em geral em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
4. **DEVE** persistir a saída aceita (e a versão do modelo, do prompt e dos parâmetros que a produziu) e reutilizá-la em reprocessamentos, em vez de regenerar. Porque: o registro persistido é a única fonte de reprodutibilidade real; regenerar dá outra resposta.
5. **DEVE** fixar a versão do modelo quando o provedor oferece versões datadas, e manter um conjunto de regressão rodado a cada troca ou periodicamente. Porque: a mudança silenciosa de comportamento sob o mesmo nome é documentada e pode ser grande. Detalhes em [versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md) e [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).
6. **DEVE** registrar em log, por chamada, entrada efetiva, versão do modelo, parâmetros de amostragem, saída bruta, motivo de término (completo, truncado, recusa) e resultado da verificação. Porque: sem isso, falhas silenciosas e deriva são indetectáveis.
7. **DEVE** distinguir e contar separadamente: resposta válida, recusa, truncamento, saída vazia e falha de verificação. Porque: tratar recusa ou truncamento como resposta é falha silenciosa.
8. **DEVE** verificar de forma independente quando o custo do erro é alto: checagem determinística (regras, cálculo, execução de código, consulta ao dado-fonte), citação verificável contra a fonte fornecida, ou revisão humana ([supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md)). Porque: o próprio modelo não é fiador confiável da própria resposta.
9. **DEVERIA** reduzir a variabilidade onde ela não agrega valor: temperatura baixa ou zero, corte de amostragem estreito e semente fixa onde o modelo aceita, prompt e formatação de entrada normalizados, ordem de itens determinística. Porque: reduz a variância evitável, mesmo sem eliminar o resíduo numérico. Modelos com raciocínio nativo podem não aceitar parâmetros de amostragem.
10. **DEVERIA** aumentar deliberadamente a variabilidade só quando o produto exige diversidade, e então controlá-la fora do modelo (embaralhar a ordem dos itens, lista curta de saídas recentes para rejeitar repetições, variar a redação do prompt). Porque: temperatura alta sozinha não garante diversidade útil e pode inventar conteúdo.
11. **DEVERIA** usar votação por maioria ou autoconsistência (várias amostras independentes, agregar a resposta final) em tarefas com resposta curta e verificável por igualdade (classificação, aritmética, escolha entre alternativas). Porque: marginalizar caminhos diversos de raciocínio melhora acerto e a discordância serve de sinal de incerteza.
12. **DEVERIA** posicionar instruções críticas no início e/ou repetir no fim do contexto, manter o contexto curto e reinserir regras em conversas longas. Porque: informação no meio de contexto longo é usada com menos fiabilidade. Veja [engenharia de prompts e de contexto](./05-engenharia-de-prompts-e-de-contexto.md).
13. **DEVERIA** quebrar tarefas longas em etapas verificáveis e preferir um plano fixo executado de forma estruturada a deixar o modelo decidir livremente cada passo. Porque: a probabilidade de sucesso cai exponencialmente com o número de etapas sem verificação, e plano fixo localiza a falha. Veja [arquiteturas de agentes](./14-arquiteturas-de-agentes.md).
14. **DEVERIA** permitir ao modelo responder "não sei", "informação insuficiente" ou escolher uma categoria "nenhuma", e medir a taxa de uso. Porque: sem saída de escape, o modelo é forçado a inventar.
15. **DEVERIA** calibrar qualquer sinal de confiança contra acertos reais medidos (uma amostra rotulada) antes de usá-lo como limiar de decisão. Porque: confiança não calibrada leva a limiares arbitrários.
16. **EVITAR** que testes automatizados comparem texto exato de saída de modelo em caminho crítico. Porque: tornam-se intermitentes sem que nada tenha quebrado. Use propriedades, asserções e rodadas repetidas ([avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md); testes intermitentes em geral: [testes e qualidade](../testes-e-qualidade/)).
17. **EVITAR** retentativa cega, no mesmo formato, como resposta a saída ruim. Porque: retentar com a mesma entrada pode repetir o erro ou trocar um erro por outro; retente com verificação, com variação deliberada ou escale. Retentativas de infraestrutura seguem [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
18. **EVITAR** cache por texto exato como se a chamada fosse pura sem decidir a política. Porque: cache congela uma amostra (bom para estabilidade e custo) e esconde melhorias e regressões; defina chave, validade e invalidação por versão.
19. **EVITAR** validar formato e assumir correção de conteúdo. Porque: saída com formato válido pode ter conteúdo alucinado; validação de formato é tratada em [saídas estruturadas e validação de respostas](./04-saidas-estruturadas-e-validacao-de-respostas.md) e não substitui verificação semântica.
20. **EVITAR** usar a probabilidade dos símbolos ou a confiança verbalizada como medida de acerto sem calibração. Porque: modelos modernos são tipicamente mal calibrados (excesso de confiança).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A saída tem resposta única verificável por igualdade (rótulo, número, escolha) | Autoconsistência/votação com 3 a 9 amostras; use concordância como confiança; abaixo do limiar, escale | Para texto livre, verifique por propriedades (cobertura de fatos, citação contra fonte) em vez de votar por igualdade |
| O efeito é irreversível ou de alto custo (dinheiro, dado de terceiros, comunicação externa) | Verificação independente obrigatória + aprovação humana ou regra determinística + efeito idempotente | Em baixo risco, verificação amostral e monitoramento bastam |
| Precisa de resultado estável e barato para a mesma intenção | Persistir a saída aceita e reutilizá-la; cache com chave de intenção e versão | Regenerar a cada vez e aceitar variação, registrando |
| Precisa reproduzir uma execução passada | Reler o registro persistido (entrada, parâmetros, saída) | Não prometa reexecução idêntica; a repetição só é "equivalente em propriedades" |
| Inferência própria e reprodutibilidade bit a bit é requisito (auditoria, ciência) | Fixar lote, precisão, hardware e núcleos invariantes ao lote; aceitar perda de vazão | Serviço hospedado: projetar para tolerar a variação |
| A resposta depende de fatos externos ou recentes | Fornecer a fonte no contexto e exigir citação verificável ([RAG](./12-geracao-aumentada-por-recuperacao.md)) | Sem fonte, não aceite fatos novos como verdade |
| Contexto longo com instruções críticas | Instruções no início e no fim; reduzir contexto; recuperar só o relevante | Dividir a tarefa em chamadas menores |
| Modelo em serviço de terceiro sem versão fixa | Conjunto de regressão em cadência regular + alerta de deriva + pipeline-sombra com o modelo novo | Com versão datada, planejar a migração antes do fim de vida |
| Recusa indevida frequente | Reescrever a tarefa com contexto legítimo, categoria de escape, ou trocar modelo; contar recusas | Não mascarar recusa com retentativa cega |
| Precisa de diversidade de saída | Variar o contexto/prompt, embaralhar, rejeitar repetição | Evite depender só de temperatura alta |
| Saída de uma etapa alimenta outra | Verificar entre etapas; interromper no primeiro desvio | Sem verificação, estime o sucesso total como p^N e rejeite se inaceitável |

> Nota (posição minoritária): parte da literatura trata a votação por maioria e a autoconsistência como padrão amplo para raciocínio; a prática de produção mostra que o custo (N chamadas) e a limitação a respostas comparáveis restringem o uso a tarefas de resposta curta e de risco médio ou alto. Outra posição minoritária sugere que, para casos simples, uma única amostra a temperatura baixa mais verificação determinística é suficiente e mais barata.

> Nota (posição minoritária): a ideia de que "temperatura zero resolve o não determinismo" é comum, mas a evidência recente de ruído numérico em inferência mostra que não resolve; reprodutibilidade forte exige controle da pilha de inferência.

## Checklist

**Ao planejar**

- [ ] O contrato do componente descreve propriedades aceitáveis da saída, não um texto exato.
- [ ] Todo efeito disparado pela saída tem chave de idempotência baseada na intenção, não no texto.
- [ ] Há política escrita para reprocessamento: reutiliza o registro ou regenera? Com que versão?
- [ ] Os modos de falha relevantes (alucinação, erro plausível, recusa, truncamento, contexto longo) foram listados com custo e detecção.
- [ ] Existe verificação independente proporcional ao custo do erro.
- [ ] A versão do modelo é fixada ou há plano de monitoramento de deriva e conjunto de regressão.
- [ ] Parâmetros de amostragem definidos e justificados (baixos por padrão; altos só com motivo).
- [ ] Há saída de escape ("não sei", "nenhuma") e destino definido para ela.
- [ ] Estimativa de sucesso de fluxos multietapa (p^N) feita e aceitável.
- [ ] Política de cache (chave, validade, invalidação por versão) decidida.
- [ ] Estratégia de teste usa propriedades e repetição, não comparação exata.

**Ao revisar**

- [ ] Nenhum teste de caminho crítico compara texto bruto do modelo.
- [ ] Recusas, truncamentos e saídas vazias são contados e tratados à parte.
- [ ] Logs trazem versão do modelo, parâmetros, entrada efetiva, saída bruta e resultado da verificação.
- [ ] Reexecutar a mesma operação duas vezes não duplica nem contradiz efeitos.
- [ ] Limiares de confiança foram calibrados com dados rotulados.
- [ ] Instruções críticas não estão apenas no meio de contexto longo.
- [ ] Retentativa tem limite, variação ou verificação, e não repete cegamente.
- [ ] Há alerta para mudança de distribuição de saídas ou de taxa de recusa/falha.
- [ ] Revisão humana tem contexto suficiente para discordar (evita aprovação automática).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Testes intermitentes em caminhos com modelo, "resolvidos" com retentativa de teste | Trocar por asserções de propriedade, múltiplas rodadas e limiar de taxa de acerto |
| Confiar que temperatura zero dá resultado idêntico e construir auditoria sobre isso | Persistir saída e parâmetros; reproduzir lendo o registro |
| Efeitos (e-mail, cobrança, escrita) disparados direto da saída, sem chave de idempotência | Derivar chave da intenção; deduplicar no consumidor do efeito |
| Reprocessamento regenera e sobrescreve resultados antigos | Versionar resultados; manter o aceito; comparar o novo antes de substituir |
| "Está confiante" do modelo usado como filtro de qualidade | Calibrar sinal real (concordância entre amostras, verificação) |
| Taxa de recusa não medida; recusa tratada como resposta | Contar, classificar, alertar |
| Cadeia de dez chamadas sem verificação entre etapas | Verificar por etapa; reduzir etapas; plano determinístico |
| Mesmo nome de modelo sem fixar versão e sem regressão; usuários reportam piora | Fixar versão; regressão periódica; pipeline-sombra |
| Instruções importantes enterradas no meio de histórico longo | Reposicionar, resumir histórico, reinserir regras |
| Cache por texto exato sem versão na chave | Chave com intenção + versão de modelo/prompt; invalidar ao trocar |
| Validação de formato tratada como prova de correção | Adicionar verificação semântica independente |
| Retentativa cega até "passar" na validação | Limite de tentativas, variação deliberada, escalada para fallback ou humano |
| Revisão humana apenas confirma o que o modelo disse (viés de automação) | Mostrar fonte e evidência; amostrar para auditar; medir discordância |
| Diversidade pedida apenas aumentando temperatura | Variar contexto, embaralhar, rejeitar repetidos |

## Exemplo agnóstico

Fluxo: classificar solicitações de clientes e, para algumas, abrir um chamado. Pseudocódigo neutro.

```text
função processar(solicitacao):
    intencao_id = hash(solicitacao.id, "classificacao-v3")      # intenção de negócio, não o texto gerado
    dono = registro.reservar(intencao_id, prazo_da_posse)       # inserção com unicidade; posse vencida é retomável
    se nao dono:
        retornar registro.aguardar_ou_ler(intencao_id, prazo)   # quem perde a corrida relê; vencido o prazo, erro tentável

    decisao = registro.decisao(intencao_id)                     # retomada: a decisão gravada não é votada de novo
    se decisao == nulo:
        decisao = decidir(solicitacao)
        registro.gravar_decisao(intencao_id, dono, decisao)     # antes do efeito; falha se a posse mudou de dono
    se decisao.acao == "abrir_chamado":
        resultado = abrir_chamado(solicitacao, chave_idempotencia = intencao_id)
    senao se decisao.acao == "humano":
        resultado = encaminhar_para_humano(solicitacao, decisao, chave_idempotencia = intencao_id)
    senão:
        resultado = {decisao.rotulo, decisao.concordancia}
    registro.gravar_resultado(intencao_id, dono, resultado)
    retornar resultado

função decidir(solicitacao):
    contexto = normalizar(solicitacao.texto)                    # reduz sensibilidade a variações triviais
    amostras = [modelo.gerar(contexto, amostragem=VARIADA) para i em 1..N (N=5)]   # autoconsistência
    contagem = agrupar_por_rotulo(valido(amostras))             # descarta recusa, truncado, formato inválido
    registrar_metricas(recusas, truncados, invalidos)           # falhas silenciosas ficam visíveis
    se contagem está vazia: retornar {acao: "humano", motivo: "sem amostra válida", amostras}

    rotulo, votos = mais_frequente(contagem)
    concordancia = votos / N                                    # sinal de incerteza (não é probabilidade calibrada)
    se concordancia < LIMIAR_CALIBRADO ou rotulo == "nenhuma":
        acao = "humano"
    senao se rotulo == "abrir_chamado":
        acao = "abrir_chamado" se regra_deterministica(solicitacao) senão "humano"   # ex.: cliente existe
    senão: acao = "devolver"
    retornar {acao, rotulo, concordancia, versao_modelo, versao_prompt, parametros, amostras}
```

Propriedades do desenho: a reserva única impede duas execuções de votarem rótulos diferentes; a decisão gravada antes do efeito faz a reexecução retomar em vez de votar de novo; resultado reproduzível pela leitura do registro; falhas silenciosas contadas; incerteza sinalizada por concordância; efeito só depois de verificação determinística; o limiar vem de calibração com dados rotulados, não de palpite.

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models*, cap. 2 (modelos de fundação, amostragem, alucinação) e cap. 3-4 (avaliação) — https://www.oreilly.com/library/view/ai-engineering/9781098166298/ (página da editora bloqueada com erro 403; não aberto: citado por conhecimento consolidado) — embasa: amostragem como origem da variabilidade e alucinação como modo de falha; as regras sobre taxa-base de alucinação e fixação de versão foram confirmadas pela fonte aberta do blog abaixo.

**Artigos/papers**

- Wang et al., *Self-Consistency Improves Chain of Thought Reasoning in Language Models* — https://arxiv.org/abs/2203.11171 — embasa: votação/autoconsistência por amostragem de caminhos diversos, ganhos em benchmarks de raciocínio.
- Liu et al., *Lost in the Middle: How Language Models Use Long Contexts* — https://arxiv.org/abs/2307.03172 — embasa: perda de informação no meio de contextos longos, posicionamento de instruções.
- Chen, Zaharia, Zou, *How Is ChatGPT's Behavior Changing over Time?* — https://arxiv.org/abs/2307.09009 — embasa: mudança silenciosa de comportamento sob o mesmo nome de serviço, necessidade de monitoramento.
- Guo et al., *On Calibration of Modern Neural Networks* — https://arxiv.org/abs/1706.04599 — embasa: modelos modernos mal calibrados, calibração pós-processada por um parâmetro.
- *Understanding and Mitigating Numerical Sources of Nondeterminism in LLM Inference* — https://arxiv.org/abs/2506.09501 — embasa: ruído de ponto flutuante dependente de lote, hardware e precisão; reprodutibilidade frágil mesmo com decodificação gulosa.

**Blogs**

- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: variação de saída e embaralhar/lista de recentes, planos determinísticos, cache, guardrails, taxa-base de alucinação, fixação de versão e pipeline-sombra, regressão de prompt entre versões de modelo.
- Chip Huyen, *RLHF: Reinforcement Learning from Human Feedback* — https://huyenchip.com/2023/05/02/rlhf.html — embasa: causas de alucinação (imitação de conhecimento que o modelo não tem, ajuste por preferência), limitação do prompt "diga que não sabe".

**Sites/guias de referência**

- (nenhum aberto neste tópico)
