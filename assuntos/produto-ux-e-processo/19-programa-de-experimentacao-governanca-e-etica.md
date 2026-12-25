---
assunto: produto-ux-e-processo
topico: programa-de-experimentacao-governanca-e-etica
resumo: "Como sustentar um programa de experimentação: maturidade, revisão de desenho, pré-registro, repositório de aprendizados, decisão em resultado inconclusivo e limites éticos de experimentar com pessoas."
quando_ler: "ao institucionalizar testes A/B em uma organização, ao definir quem aprova e registra experimentos, ou ao decidir se um experimento com usuários exige revisão ética"
relacionados: [produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/16-infraestrutura-de-experimentacao, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/13-metas-e-alinhamento-por-resultados, produto-ux-e-processo/08-operacao-de-pesquisa-e-gestao-de-achados, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, sociotecnico, seguranca-por-design, ciclo-de-vida-dos-dados, entrega-continua, decisoes-e-documentacao]
---
# Programa de experimentação: governança, cultura e ética

Este tópico trata da camada organizacional da experimentação: quem pode experimentar, o que precisa ser revisto antes, como o resultado vira decisão e aprendizado, e onde estão os limites éticos. O desenho estatístico está em [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md) e [15](./15-analise-estatistica-de-experimentos.md); a plataforma em [16](./16-infraestrutura-de-experimentacao.md); a validade em [17](./17-validade-e-armadilhas-de-experimentos.md). Ética profissional geral, viés e padrões enganosos ficam em [../sociotecnico/](../sociotecnico/); privacidade e proteção de dados em [../seguranca-por-design/](../seguranca-por-design/) e [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/); governança de mudanças em produção em [../entrega-continua/](../entrega-continua/).

## Conceitos

**Programa de experimentação.** Conjunto de pessoas, papéis, processos, ferramentas e normas que faz do teste controlado o meio padrão de validar mudanças de produto. Um experimento isolado é uma técnica; o programa é o que garante que dezenas ou centenas deles sejam confiáveis, comparáveis e reaproveitáveis.

**Por que governar.** Três forças corroem a experimentação sem governança: (1) análise flexível depois de ver os dados, que infla falsos positivos; (2) autoridade hierárquica que sobrepõe o resultado (a opinião de quem tem mais poder, conhecida pela sigla HiPPO, *highest paid person's opinion*); (3) resultados que se perdem, de modo que a organização repete testes e erros. Governança é o conjunto mínimo de regras que neutraliza essas forças sem transformar cada teste em burocracia.

**Modelo de maturidade.** A literatura de referência descreve a evolução em quatro estágios, usualmente chamados de *crawl* (engatinhar), *walk* (andar), *run* (correr) e *fly* (voar), ao longo de três dimensões: técnica, organizacional e de negócio. Resumo operacional:

| Estágio | Técnica | Organização | Negócio e cultura |
|---|---|---|---|
| Crawl | Instrumentação e catálogo central de eventos; poucos experimentos, sem plataforma. | Equipe central de ciência de dados apoia as equipes de produto. | Primeiros testes servem para ganhar tração e justificar investimento; primeira versão do critério geral de avaliação (OEC). Ordem de grandeza: poucos experimentos por ano. |
| Walk | Métricas derivadas dos sinais, plataforma básica, análise de poder, testes A/A. | O dono de produto passa a ser dono dos experimentos; cientistas de dados embutidos nas equipes. | OEC inclui métricas de sucesso, de guarda (*guardrail*) e de qualidade de dados. |
| Run | Escalonamento gradual de tráfego, alertas e desvio automático para controle, controle de efeitos residuais, experimentos de aprendizado com degradação pequena e intencional. | Cientistas de dados contratados pelas equipes de produto. | Experimentar é "o que se faz" para novos recursos; ordem de 100 experimentos por ano. |
| Fly | Detecção de interação entre experimentos simultâneos, desligamento automático quase em tempo real, registro institucional de experimentos e resultados. | Capacidade distribuída e autosserviço. | Teste controlado é a norma para qualquer mudança, inclusive correção de defeito; OEC estável e padronizado. |

**Volante (*flywheel*).** A evolução não é linear: cada experimento bem-sucedido em valor e em confiabilidade aumenta a adesão, o que justifica investir em plataforma, o que reduz o custo do próximo experimento. Falhas de confiabilidade (resultado errado, atraso) desaceleram o volante.

**Pré-registro.** Registrar, antes de ligar o experimento: hipótese, métrica primária, métricas de guarda, população, duração ou tamanho de amostra, e regra de decisão. Existe para impedir que o critério mude depois de o resultado ser conhecido.

**Resultado inconclusivo.** Intervalo de confiança que inclui tanto efeito relevante positivo quanto relevante negativo, ou efeito dentro da margem de equivalência com poder insuficiente. É um resultado legítimo e frequente, não uma falha do processo.

**Ética de experimentos com pessoas.** Os três princípios da pesquisa com seres humanos (respeito às pessoas, beneficência e justiça) aplicam-se por analogia a experimentos de produto: consentimento informado e voluntário, razão risco/benefício favorável, e distribuição justa de ônus e benefícios entre os participantes.

**Taxa de ideias que não funcionam.** Evidência publicada de organizações maduras: cerca de dois terços das ideias testadas não melhoram a métrica que deveriam melhorar, e em domínios muito otimizados a taxa de fracasso chega a 80–90%. Em um estudo sobre experimentação em entrega contínua, só cerca de um terço dos experimentos termina com o código disponibilizado a todos. A consequência de projeto é que o programa deve ser dimensionado para que a maioria dos experimentos "perca" e isso ser considerado normal e valioso (evitou-se lançar a mudança).

## Regras

1. **DEVE** exigir pré-registro de hipótese, métrica primária, guardas, população, tamanho/duração e regra de decisão antes de ativar qualquer experimento. Porque: sem isso, o critério se adapta ao resultado e a taxa de falsos positivos deixa de ser conhecida.
2. **DEVE** definir a regra de decisão em forma de tabela resultado → ação (lançar, não lançar, iterar, ampliar amostra), incluindo o caso inconclusivo e o caso de métrica de guarda degradada. Porque: a ambiguidade posterior é o espaço onde a opinião de maior autoridade vence.
3. **DEVE** submeter todo experimento a uma revisão de desenho leve antes da execução, feita por um par com treino em experimentação (cientista de dados ou líder técnico da prática). Porque: a maioria dos erros que invalidam um teste (unidade de randomização errada, poder insuficiente, métrica mal escolhida) é detectável no papel.
4. **DEVE** distinguir o sucesso do experimento do sucesso da ideia testada. Um teste que impede o lançamento de uma regressão é um experimento bem-sucedido. Porque: sem essa distinção, equipes passam a evitar riscos ou a "empurrar" resultados.
5. **DEVE** manter repositório central e pesquisável de experimentos, incluindo os negativos e inconclusivos, com hipótese, desenho, resultado, decisão e aprendizado. Porque: sem memória institucional, ideias refutadas voltam e o custo de aprendizado é pago várias vezes.
6. **DEVE** instrumentar controles automáticos de segurança (guardas, verificação de razão de amostras, escalonamento gradual de tráfego, desligamento automático) antes de permitir experimentos em autosserviço. Porque: a democratização sem trava multiplica incidentes.
7. **DEVE** aplicar triagem ética a todo experimento e revisão ética formal aos que passam dos gatilhos da seção Decisões. Porque: legalidade e termos de uso não esgotam a obrigação de respeito aos participantes.
8. **DEVE** aplicar o mesmo critério ético ao experimento e à implantação universal não testada da mesma mudança. Porque: lançar a todos sem medir impõe o mesmo risco, e ainda sem aprender nada; exigir consentimento só do teste é inconsistente.
9. **DEVE** tratar preço, acesso a funcionalidades essenciais e condições contratuais como áreas de risco ético elevado e de risco legal, com revisão obrigatória. Porque: tratamento desigual nessas dimensões afeta diretamente o bem-estar financeiro dos participantes.
10. **DEVE** garantir que a decisão final siga a regra pré-registrada e que quem a contrarie registre por escrito a justificativa e o dono da decisão. Porque: torna visível a sobreposição de autoridade e permite medir sua frequência.
11. **DEVERIA** pedir previsões aos decisores antes de revelar resultados e registrá-las; priorizar testes em que as partes discordam. Porque: calibra a intuição, revela o valor do aprendizado e enfraquece o argumento de que "já sabíamos".
12. **DEVERIA** definir metas de programa por capacidade e qualidade (experimentos por trimestre, percentual com pré-registro, percentual com sinal de alerta de confiabilidade, tempo da ideia ao resultado), e não por percentual de "vitórias". Porque: meta de vitórias incentiva escolher testes fáceis e manipular análise.
13. **DEVERIA** institucionalizar a difusão: boletim periódico, apresentações dos melhores experimentos, inclusão no treinamento de novos funcionários e reunião de decisão de lançamento que revisa os resultados. Porque: cultura se forma pela repetição visível, não por decreto.
14. **DEVERIA** evoluir por estágios de maturidade e só investir no estágio seguinte quando o atual estiver estável (ver Decisões). Porque: plataforma sofisticada sem cultura e instrumentação básica gera resultados em que ninguém confia.
15. **DEVERIA** limitar o tráfego exposto no início de experimentos com risco de dano e ampliar conforme os guardas permanecem estáveis. Porque: reduz o dano esperado de tratamentos piores.
16. **EVITAR** punir equipes pela proporção de experimentos negativos. Porque: leva a esconder resultados, a escolher só ideias seguras e a manipular análise.
17. **EVITAR** reexecutar o mesmo teste até aparecer um resultado favorável ou "ajustar" a análise após ver os dados sem declarar isso. Porque: é busca seletiva de significância e invalida a inferência.
18. **EVITAR** tratar a ausência de efeito como "prova de que não há efeito" sem poder e margem de equivalência declarados. Porque: confunde falta de evidência com evidência de ausência.
19. **EVITAR** que o repositório seja apenas um arquivo morto: ele deve ser consultado na revisão de desenho ("já testamos isso?"). Porque: registro sem consulta não gera reaproveitamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não há instrumentação confiável nem pessoas treinadas | Estágio crawl: instrumentar, rodar poucos testes bem escolhidos (alto valor, simples, fáceis de medir), divulgar o resultado para obter patrocínio | Siga para o estágio walk quando houver métricas padronizadas e um responsável por experimento por equipe |
| Há plataforma básica, mas resultados divergentes ou desconfiados | Priorizar confiabilidade (testes A/A, verificação de razão de amostras, métricas de qualidade de dados) antes de escalar volume | Escalar volume e autosserviço (estágio run) |
| Equipes experimentam por padrão, mas sem detecção de interação ou registro institucional | Investir em estágio fly: interações, desligamento automático, repositório e métricas estabilizadas | Manter e otimizar |
| Experimento novo, sem revisão de desenho | Bloquear a ativação até revisão por par | — |
| Experimento de baixo risco, mudança reversível e idêntica a variações já aprovadas | Revisão de desenho leve, assíncrona, com lista de verificação | Revisão síncrona com pessoa treinada |
| Experimento alvo da triagem ética positiva (ver gatilhos abaixo) | Revisão ética formal por grupo com pessoas de fora da equipe do experimento; decidir aprovar, modificar (consentimento, salvaguardas, limitação de exposição) ou recusar | Seguir o fluxo normal e registrar a triagem |
| Resultado favorável, significativo, mas guarda crítica degradada | Não lançar; investigar a causa ou ajustar o tratamento | Lançar conforme a regra pré-registrada |
| Resultado inconclusivo e a mudança é barata de manter e reversível | Decidir pelo critério não estatístico pré-declarado (custo de manutenção, benefícios qualitativos, alinhamento estratégico); registrar | Se a mudança tem custo ou risco, não lançar |
| Resultado inconclusivo e o efeito mínimo relevante é plausível | Ampliar amostra ou duração **uma vez**, conforme plano sequencial pré-registrado, com o alfa dividido entre as análises; ou refazer com variante mais forte | Encerrar, registrar como "sem evidência de efeito" e liberar a capacidade |
| Resultado inconclusivo e o objetivo era descartar dano (teste de não inferioridade) | Lançar se o limite superior do intervalo de dano estiver dentro da margem aceita | Não lançar ou ampliar a amostra |
| Decisor de alta autoridade discorda do resultado pré-registrado | Aplicar a regra pré-registrada; se for contrariada, registrar justificativa e responsável, e acompanhar o desfecho | Seguir o resultado |
| O mesmo tema foi testado antes | Consultar o repositório e justificar por que o contexto mudou (usuário, produto, época) | Prosseguir normalmente |
| Mais de uma equipe quer testar ao mesmo tempo no mesmo fluxo | Coordenar camadas/exclusão e checar interação | Executar em paralelo com independência confirmada |

**Gatilhos da triagem ética (qualquer um exige revisão formal):**

| Gatilho | Pergunta que o revisor responde |
|---|---|
| Altera estado emocional, comportamento de saúde, decisões financeiras ou crenças políticas | O dano esperado é maior que o de uso cotidiano do produto? |
| Preço, taxa, limite de crédito, elegibilidade, acesso a recurso essencial ou condição contratual diferente entre grupos | A diferença é justificável e transitória? Quem perde e quanto? Há obrigação legal de tratamento igual? |
| Participantes são pessoas vulneráveis (menores, pessoas em crise, dependentes, pessoas com autonomia diminuída) | Existe proteção adicional e a necessidade de usar esse grupo é real? |
| Exposição deliberada a conteúdo ou fricção ruim para medir o efeito (experimento de degradação) | Magnitude, duração e reversibilidade estão limitadas? Há ponto de parada? |
| Tratamento esconde informação relevante ou induz a erro | O participante pode se sentir enganado? Há alternativa sem engano? |
| O experimento coleta dado novo ou usa dado para finalidade distinta da informada | Qual a base legal do tratamento? A recusa de rastreamento é respeitada na atribuição e na coleta? Verificar com o fluxo de privacidade ([ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados.md)) |
| O experimento será publicado ou usado como pesquisa generalizável | Aplicar o regime de pesquisa com humanos da instituição; não usar parceria corporativa para contornar a revisão |

**Revisão de desenho: itens obrigatórios.** Hipótese em uma frase; métrica primária, guardas e métrica de qualidade de dados; unidade de randomização; população elegível; efeito mínimo relevante e poder; duração e regra de parada; regra de decisão (incluindo inconclusivo); riscos aos participantes e plano de desligamento; resultado da triagem ética; ligação com o repositório (testes anteriores).

> Nota (posição minoritária): parte da literatura de ética de dados defende que todo experimento com usuários deveria passar por comitê formal. A posição dominante na prática da indústria é revisão proporcional ao risco, porque a maioria das mudanças testadas (ordem de itens, texto, cor) tem risco comparável ao uso normal do produto. A evidência empírica também mostra que as pessoas tendem a reprovar o teste A/B mais do que a implantação universal não testada das mesmas opções (o "efeito A/B"); há contestação metodológica sobre a robustez desse efeito, o que reforça que o critério deve ser o dano real, e não a percepção de que "randomizar é manipular".

> Nota (posição minoritária): alguns autores propõem que o pré-registro formal (publicado e imutável) é excessivo para experimentos de produto de baixo risco, bastando registro interno com data. Adote o registro interno imutável como padrão, e o externo apenas quando houver publicação.

## Checklist

**Ao planejar**

- [ ] Estágio de maturidade da organização identificado e investimento coerente com ele.
- [ ] Papéis definidos: dono do experimento, revisor de desenho, mantenedor da plataforma, responsável pela revisão ética.
- [ ] Modelo de pré-registro e regra de decisão com caso inconclusivo adotados.
- [ ] Repositório de experimentos com campos mínimos e responsável por curadoria.
- [ ] Gatilhos de triagem ética publicados e conhecidos por quem propõe experimentos.
- [ ] Controles automáticos de segurança (guardas, desligamento, escalonamento) disponíveis antes do autosserviço.
- [ ] Metas do programa por capacidade e qualidade, não por vitórias.
- [ ] Previsões dos decisores registradas antes do resultado.

**Ao revisar**

- [ ] Hipótese, métricas e regra de decisão foram registradas antes da ativação (verificar data/hora no registro).
- [ ] Repositório consultado: não há teste equivalente anterior ignorado.
- [ ] Efeito mínimo relevante, poder e duração coerentes com o tráfego disponível.
- [ ] Triagem ética feita; se positiva, há decisão do revisor registrada.
- [ ] Nenhuma variante afeta preço, acesso essencial ou condições contratuais sem revisão.
- [ ] Decisão tomada conforme a regra; desvios têm justificativa e dono.
- [ ] Resultado, inclusive negativo ou inconclusivo, registrado com aprendizado.
- [ ] Prazo para desligar o tratamento perdedor e limpar o código verificado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Hipótese e métrica escritas depois de o resultado sair | Pré-registro obrigatório com carimbo de data; bloquear ativação sem ele |
| Cada resultado inconclusivo vira "mais uma semana" | Duração fixa, ou plano sequencial pré-registrado em que a extensão é uma das análises e já consome alfa |
| Resultado inconclusivo reportado como "sem efeito" | Reportar intervalo de confiança e efeito mínimo detectável; "sem evidência", não "prova de ausência" |
| Executivo decide contra o resultado sem registro | Registro de desvio com justificativa e responsável; revisar taxa de desvios |
| Só experimentos vencedores aparecem em apresentações | Prêmio e espaço para melhores aprendizados, inclusive de testes negativos |
| Equipes avaliadas pela taxa de vitória | Avaliar por qualidade de decisão, velocidade e aprendizado |
| Experimentos repetidos por equipes diferentes | Consulta obrigatória ao repositório na revisão de desenho |
| Repositório com resultados sem hipótese nem desenho | Campos obrigatórios; rejeitar entrada incompleta |
| Autosserviço sem guardas: incidentes e desconfiança | Controles automáticos antes de ampliar acesso |
| Plataforma complexa, mas ninguém confia nos números | Voltar a testes A/A, verificação de razão de amostras e qualidade de dados |
| Ética é decidida pela equipe que quer lançar | Revisor independente da equipe do experimento |
| "Está nos termos de uso, logo é permitido" | Termos de uso não substituem consentimento significativo; aplicar gatilhos e proporcionalidade |
| Preço ou acesso testado sem revisão | Revisão obrigatória; limitar duração e magnitude; avaliar obrigação legal |
| Recusar o teste por receio, mas lançar a mudança a todos sem medir | Aplicar o mesmo critério ao teste e à implantação universal; comparar com o que já acontece sem teste |
| Experimento de degradação sem limite | Teto de magnitude, duração e ponto de parada declarados |
| Parceria com instituição acadêmica para publicar dados de teste sem revisão da instituição | Seguir o regime de pesquisa com humanos antes de publicar |

## Exemplo agnóstico

Registro de experimento (esquema neutro) e regra de decisão pré-registrada.

```text
experimento {
  id: EXP-0412
  dono: equipe-checkout
  revisor_desenho: cientista-dados-B
  data_registro: 2026-03-02T10:14Z          // imutável, anterior à ativação
  hipotese: "Mostrar o total com frete na página de produto reduz abandono no checkout"
  unidade_randomizacao: usuario
  populacao: novos_visitantes_pais_X
  metrica_primaria: taxa_conclusao_compra
  metricas_guarda: [latencia_p95, taxa_erro_pagamento, reclamacoes_suporte]
  metrica_qualidade_dados: razao_amostras (bloqueia se p < 0.0005; tópico 16)
  efeito_minimo_detectavel: +0.5 ponto percentual    // dimensiona a amostra
  limiar_pratico: +0.25 ponto percentual             // menor ganho que paga lançar e manter
  analises: 2 (dia 14 e dia 28, contados do patamar de 50%) ; alfa_por_analise: 0.029 (total 0.05)
  poder_da_regra: lança com efeito real de +0.5pp em 73% ate o dia 14 e 97% ate o dia 28 (simulado)
  escalonamento: 1% -> 10% -> 50% se guardas estaveis por 24h
  previsoes_decisores: [ {pessoa: P1, delta_previsto: +1.0pp}, {pessoa: P2, delta_previsto: 0.0pp} ]
  triagem_etica {
    afeta_preco_ou_acesso: nao
    publico_vulneravel: nao
    degradacao_deliberada: nao
    novo_dado_pessoal: nao
    resultado: "sem revisao formal"; triado_por: revisor-etico-C
  }
  regra_decisao {
    // IC de 97.1% (alfa por analise); vale a primeira linha verdadeira, em cada analise
    1. guarda_critica degradada (IC fora da margem) -> NAO lancar
    2. limite_superior < limiar_pratico -> NAO lancar; registrar "efeito menor que o limiar"
    3. limite_inferior > 0 e estimativa >= limiar_pratico -> lancar
    4. outro caso, no dia 14 -> seguir ate o dia 28
    5. outro caso, no dia 28 -> encerrar como inconclusivo; decidir pelo criterio nao estatistico declarado
       (lancar so se custo_manutencao baixo e reversivel); registrar que nao ha evidencia de ganho
  }
}

resultado {
  data: 2026-03-18
  efeito: +0.2pp ; IC97.1: [-0.19, +0.59] ; guardas: ok
  decisao_aplicada: "linha 4 -> seguir ate o dia 28 (analise 2 de 2)"
  desvio_da_regra: nenhum
  aprendizado: "ainda nao separa efeito nulo de efeito acima do limiar; preparar variante com destaque maior"
  ligacoes: [EXP-0388]
}
```

Por que alfa de 0,029: duas análises a 5% dão cerca de 8% de falso positivo; a 2,9% cada, o total fica em 5%. Com efeito real nulo, a regra acima lança pela linha 3 em 2,5% das vezes (só o lado positivo lança) e descarta em 46% até o dia 28; o resto é inconclusivo. Com esta amostra, toda estimativa significativa já passa do limiar prático; a condição "estimativa >= limiar_pratico" só decide em amostras maiores.

Fluxo do programa, em pseudocódigo:

```text
funcao submeter(experimento):
    se repositorio.buscar_similares(experimento) nao vazio e sem justificativa: rejeitar
    se campos_obrigatorios incompletos: rejeitar
    revisao = revisor_desenho.avaliar(experimento)
    se revisao.reprovada: devolver com os pontos a corrigir
    se experimento.triagem_etica.gatilho_positivo:
        decisao = comite_etico.avaliar(experimento)   // pessoas de fora da equipe
        se decisao != aprovado: devolver com modificacoes ou recusar
    registrar_imutavel(experimento)
    ativar(experimento, tráfego = 1%)

funcao concluir(experimento):
    r = analisar(experimento)           // conforme plano
    acao = aplicar(experimento.regra_decisao, r)
    se decisor_contraria(acao): exigir justificativa_escrita e dono
    repositorio.salvar(experimento, r, acao, aprendizado)
```

## Referências

**Livros**

- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, cap. 4 (plataforma e cultura, maturidade) e cap. 9 (ética em experimentos controlados) — (não aberto: citado por conhecimento consolidado; estrutura de capítulos vista apenas em resultados de busca) — embasa: estágios crawl/walk/run/fly, necessidade de cultura de experimentação e capítulo dedicado à ética; confirmado por outras fontes abertas abaixo (modelo de maturidade em https://blog.acolyer.org/2017/09/29/the-evolution-of-continuous-experimentation-in-software-product-development/ e taxas de falha em https://exp-platform.com).
- Stefan Thomke, *Experimentation Works* — (não aberto: citado por conhecimento consolidado; as páginas do HBS e da HBS Working Knowledge retornaram 403) — embasa: experimentação como capacidade da organização, aceitação de falhas como parte do aprendizado e participação ampla dos funcionários; confirmado de forma indireta pelos materiais de cultura em https://www.lukasvermeer.nl/publications/2021/01/01/it-takes-a-flywheel-to-fly.html.

**Artigos/papers**

- Fabijan, Dmitriev, Holmström Olsson e Bosch, *The Evolution of Continuous Experimentation in Software Product Development*, ICSE 2017 — https://research.chalmers.se/en/publication/251573 — embasa: modelo de evolução em três dimensões (técnica, organizacional, de negócio). Detalhes dos estágios: https://blog.acolyer.org/2017/09/29/the-evolution-of-continuous-experimentation-in-software-product-development/ (resumo do artigo) — embasa: conteúdo por estágio e ordem de grandeza de experimentos.
- Michelle N. Meyer et al., *Objecting to Experiments that Compare Two Unobjectionable Policies or Treatments*, PNAS, 2019 — https://pmc.ncbi.nlm.nih.gov/articles/PMC6561206 — embasa: efeito A/B, inconsistência de exigir consentimento só do teste, razões legítimas de objeção e a recomendação de aplicar o mesmo critério ao teste e à implantação universal.
- Kohavi e colaboradores, *Online Randomized Controlled Experiments at Scale: Lessons and Extensions to Medicine*, Trials, 2020 — https://pmc.ncbi.nlm.nih.gov/articles/PMC7007661 — embasa: taxas de ideias que não melhoram a métrica (cerca de dois terços; 80–90% em domínios otimizados) e a diferença de implicações éticas entre tecnologia e medicina.
- Ron Kohavi e Stefan Thomke, *The Surprising Power of Online Experiments*, Harvard Business Review, 2017 — https://hbr.org/2017/09/the-surprising-power-of-online-experiments — embasa: dificuldade de especialistas em prever o valor de ideias e o custo baixo de testar (somente a introdução do artigo foi aberta).

**Blogs**

- Lukas Vermeer, *It takes a Flywheel to Fly* — https://www.lukasvermeer.nl/publications/2021/01/01/it-takes-a-flywheel-to-fly.html — embasa: volante da experimentação, previsões antes do teste, distinguir sucesso do teste e da ideia, divulgação e revisão ampla dos resultados.
- Microsoft Research, *It takes a Flywheel to Fly: Kickstarting and Keeping the A/B Testing Momentum* — https://www.microsoft.com/en-us/research/articles/it-takes-a-flywheel-to-fly-kickstarting-and-keeping-the-a-b-testing-momentum/ — embasa: escolha dos primeiros testes, A/A e verificação de razão de amostras, métricas de guarda e programa de comunicação.
- Evan Miller, *How Not To Run an A/B Test* — https://www.evanmiller.org/how-not-to-run-an-ab-test.html — embasa: com uma espiada além da leitura final, é preciso 2,9% em cada análise para 5% no total.

**Sites/guias de referência**

- Experimentation Platform (exp-platform.com) — https://exp-platform.com — embasa: índice de trabalhos sobre cultura, ouvir clientes e não o HiPPO, e estimativa de que cerca de um terço dos experimentos chega a todos os usuários.
- *The Belmont Report* (cópia institucional do texto, UNR) — https://www.unr.edu/research-integrity/human-research/human-research-protection-policy-manual/50-ethical-foundation-the-belmont-report — embasa: os três princípios (respeito às pessoas, beneficência, justiça) e suas aplicações (consentimento informado, avaliação risco/benefício, seleção justa de sujeitos). A página original em hhs.gov retornou 403.

**Caso de contágio emocional (Kramer, Guillory e Hancock, PNAS, 2014)** — mencionado como exemplo de motivação do tema; a nota editorial de preocupação do periódico foi vista apenas por meio de resultados de busca (o texto do artigo não pôde ser lido), portanto não é usada como fonte de regra neste tópico.
