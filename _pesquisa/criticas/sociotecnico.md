---
assunto: sociotecnico
tipo: critica de conteudo
data: 2026-12-25
---
# Crítica: sociotecnico

## Achados

### A01 · baixa · [verificável] · `05-topologias-de-times.md` › Exemplo agnóstico
- **Problema:** o exemplo abre com "Organização hipotética de uma plataforma de pedidos, com 8 times" e lista seis (`catalogo`, `checkout`, `pos_venda`, `plataforma_dx`, `motor_precos`, `habilita_dados`).
- **Consequência:** quem usa o exemplo como molde procura dois times que não existem, ou conclui que o bloco foi cortado.
- **Correção:** trocar "com 8 times" por "com 6 times".
- **Fonte:** não se aplica (contagem no próprio arquivo).
- **Destino:** aplicado: exemplo diz 6 times.

### A02 · baixa · [verificável] · `05-topologias-de-times.md` › parágrafo de abertura (tópicos vizinhos)
- **Problema:** "Cadência e processo ágil dentro do time e escalas de on-call estão fora do escopo deste tópico (ver [trabalho distribuído](./12-...) e [entrega contínua](../entrega-continua/))". Nenhum dos dois destinos trata escala de plantão nem cadência ágil: plantão é `observabilidade-e-operacao/17-on-call.md`; cadência e processo ágil são de `produto-ux-e-processo` (o próprio 01 e o 12 dizem isso).
- **Consequência:** o agente que segue o ponteiro não encontra regra de plantão e decide sem ela.
- **Correção:** "ver [on-call](../observabilidade-e-operacao/17-on-call.md) e [produto, UX e processo](../produto-ux-e-processo/)".
- **Fonte:** não se aplica (arquivos do repositório).
- **Destino:** aplicado: ponteiros para observabilidade-e-operacao/17 e produto-ux-e-processo.

### A03 · baixa · [julgamento] · `05-topologias-de-times.md` › Decisões e `04-carga-cognitiva-de-times.md` › Decisões, Exemplo
- **Problema:** o limite de tamanho muda de tópico para tópico sem que um reconheça o outro. 05: "adicionar pessoas acima de 9 degrada confiança" (corte rígido). 04: dividir quando "ultrapassa ~10 a 15 pessoas", antipadrão só "acima de ~15", e a nota diz que os números são "heurísticas, não leis". 09 e 22: "faixa estável de 6 a 8", "acima de 8 a 10 decisões e reuniões desaceleram", time abaixo de 4 é frágil. O exemplo de 04 ainda sugere "dividir time" para o sinal "tamanho acima do limite", mas os sinais gerados chamam-se "tamanho acima do limite de confiança" e "tamanho acima da faixa recomendada": a ação nunca casa com o sinal, ou casa com os dois e manda dividir um time de 10.
- **Consequência:** um time de 10 a 12 pessoas recebe três respostas (manter, alerta, dividir) conforme o tópico lido.
- **Correção:** fixar uma tabela única em 04 e apontar para ela em 05, 09 e 22: 5 a 9 é a faixa de referência (Team Topologies); 10 a 15 é sinal para investigar sintomas, não gatilho de divisão; acima de 15, dividir. No pseudocódigo de 04, usar o mesmo texto no sinal e na ação e reservar "dividir" para > 15.
- **Fonte:** não se aplica (coerência interna).
- **Destino:** aplicado: 04 é o dono da tabela única de tamanho (menos de 4, 4, 5 a 9, 10 a 15, mais de 15); 05, 09 e 22 apontam para ela, com decisões e pseudocódigo de 09 alinhados; em 04, sinal e ação usam o mesmo texto. Mantida a divisão planejada em 8 a 10 (Larson), que é criação de time novo, não limite de tamanho.

### A04 · média · [julgamento] · `04-carga-cognitiva-de-times.md` › Como estimar a carga de um time, item 1
- **Problema:** "cada membro dá uma nota de 1 a 5 sobre o quanto entende cada sistema [...] Notas baixas apontam pessoas que precisam de apoio". A nota é individual e identificada, e o texto a usa para apontar pessoas. O próprio assunto proíbe métrica individual (11 regra 7, 13, 17 "sem ranquear pessoas"). "Frequência baixa (semanal ou mensal)" também se contradiz: semanal não é baixa.
- **Consequência:** a autoavaliação vira insumo de avaliação de desempenho; as pessoas passam a responder 4 ou 5 e o sinal morre. No Brasil, dado de autoavaliação identificado usado contra o empregado ainda cria questão de finalidade (LGPD, art. 6º, I).
- **Correção:** "coleta anônima ou agregada por time e por sistema, mensal ou trimestral; o resultado aponta sistemas que precisam de simplificação ou de mais gente capaz de mantê-los, nunca pessoas; não entra em avaliação de desempenho".
- **Fonte:** não se aplica.
- **Destino:** aplicado: nota anônima e agregada por sistema, mensal ou trimestral, fora de avaliação de desempenho; pseudocódigo com mínimo de respostas. A menção à LGPD ficou de fora por não ser necessária à regra.

### A05 · baixa · [verificável] · `04-carga-cognitiva-de-times.md` › Exemplo agnóstico
- **Problema:** `se time.horas_mecanismo_pct > 30` é um limite numérico fixo sem fonte, no mesmo bloco em que os outros limites são `LIMITE_*` "calibrados por organização". O texto final diz que o pseudocódigo "ilustra a lógica, não números universais", mas o 30 e o `media < 3` ficam escritos como constantes.
- **Consequência:** o agente copia 30% como regra.
- **Correção:** trocar por `LIMITE_MECANISMO_PCT` e `LIMITE_COMPREENSAO`, com o comentário "ex.: 30 e 3, calibrar".
- **Fonte:** não se aplica.
- **Destino:** aplicado: LIMITE_MECANISMO_PCT e LIMITE_COMPREENSAO, com exemplo e aviso de calibrar.

### A06 · baixa · [julgamento] · `07-coordenacao-e-dependencias-entre-times.md` › Exemplo agnóstico
- **Problema:** o time do exemplo tem `tipo: "plataforma de domínio"`, tipo que não existe entre os quatro de 05, cuja regra 14 manda "EVITAR hierarquia de tipos híbridos" e cujo conceito diz "não inventar tipos híbridos". O time descrito (dono de cobrança, consumido por Checkout) é um time alinhado a fluxo que expõe serviço.
- **Consequência:** o exemplo ensina o híbrido que o tópico vizinho proíbe.
- **Correção:** `tipo: "alinhado a fluxo"` (ou "plataforma", se a intenção for capacidade comum a vários times).
- **Fonte:** não se aplica.
- **Destino:** aplicado: tipo "alinhado a fluxo".

### A07 · média · [verificável] · `08-plataforma-interna-como-produto.md` › Exemplo agnóstico (`metricas.entrega`)
- **Problema:** `entrega: frequencia_de_implantacao ; lead_time ; tempo_de_restauracao ; taxa_de_falha_de_mudanca` são as quatro métricas do modelo antigo da DORA. O modelo atual tem cinco, em dois grupos: vazão (tempo de espera de mudança, frequência de implantação, tempo de recuperação de implantação falha) e instabilidade (taxa de falha de mudança, taxa de retrabalho de implantação). `entrega-continua/15` e `observabilidade-e-operacao/25` já usam as cinco.
- **Consequência:** o painel da plataforma nasce sem a taxa de retrabalho e trata recuperação como estabilidade, em desacordo com as duas pastas vizinhas.
- **Correção:** `entrega (ver entrega-continua/15): tempo_de_espera_de_mudanca ; frequencia_de_implantacao ; tempo_de_recuperacao_de_implantacao_falha ; taxa_de_falha_de_mudanca ; taxa_de_retrabalho_de_implantacao`.
- **Fonte:** https://dora.dev/guides/dora-metrics/ (conferida na seção Conferência factual).
- **Destino:** aplicado: cinco métricas, em vazão e instabilidade, com ponteiro para entrega-continua/15.

### A08 · baixa · [julgamento] · `10-papeis-de-lideranca-tecnica.md` › Exemplo agnóstico (matriz de direitos de decisão)
- **Problema:** no terceiro bloco, `decide: arquiteto_de_dominio_com_patrocinador_executivo`. O tópico adota como posição dominante que "o papel não toma decisões pelos times: é consultor e facilitador", a regra 14 manda evitar que arquitetos decidam por times e a regra-núcleo 11 do INDICE resume "arquiteto aconselha e facilita, quem convive com a consequência decide". O exemplo mostra o contrário sem dizer que é exceção.
- **Consequência:** quem copia a matriz institui o arquiteto decisor que o texto desaconselha.
- **Correção:** ou `decide: lideres_tecnicos_dos_times_donos_de_armazenamento` com `consultados: [arquiteto_de_dominio, ...]`, ou manter e anotar "exceção: estratégia de domínio transversal sem time dono único; o arquiteto decide com mandato escrito (regra 10) e segue o mesmo processo de conselho".
- **Fonte:** não se aplica.
- **Destino:** aplicado: decide o líder técnico do time dono do armazenamento; arquiteto consultado, patrocinador informado.

### A09 · média · [verificável] · `11-cultura-de-engenharia-e-seguranca-psicologica.md` › Decisões (linha "Time tem hora extra recorrente") e regra 13; `12-trabalho-distribuido-e-comunicacao-assincrona.md` › regra 8
- **Problema:** "Se for pico pontual e voluntário, limitar duração e compensar" e, em 12, "o custo de fuso deve ser rodiziado" (reunião recorrente fora do horário) tratam hora extra e trabalho fora da jornada como escolha de gestão do time. Para empregado CLT, hora extra não depende de ser "voluntária": tem teto de 2 horas por dia (art. 59), adicional mínimo de 50% ou compensação por banco de horas formalizado (art. 59, §§ 2º, 5º e 6º), e intervalo mínimo de 11 horas entre jornadas (art. 66). Reunião fora do horário é tempo à disposição (art. 4º). O tópico vizinho `observabilidade-e-operacao/17-on-call.md` já escreve "Siga a lei local (fora do escopo)"; aqui não há ressalva nenhuma, e "compensar" fica sem critério.
- **Consequência:** o agente monta escala de pico ou rodízio de reuniões noturnas "voluntário e compensado depois" que gera passivo trabalhista e viola descanso obrigatório.
- **Correção:** em 11: "Se for pico pontual, limitar duração e registrar e pagar ou compensar as horas conforme a lei e o acordo coletivo aplicáveis (no Brasil: até 2 horas extras por dia, adicional ou banco de horas formalizado, 11 horas entre jornadas); 'voluntário' não dispensa nada disso". Em 12, regra 8: acrescentar "reunião fora da jornada conta como hora trabalhada; rodízio não substitui o registro e a compensação legais".
- **Fonte:** https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm (CLT, arts. 4º, 59, 66 e 67; texto aberto e conferido, ver Conferência factual).
- **Destino:** aplicado: 11 (Decisões) e 12 (regra 8) com a regra curta da CLT, arts. 4º, 59 e 66, e a ressalva de lei e acordo coletivo locais; texto aberto no planalto. A regra 13 de 11 não mudou: já desaconselha a hora extra recorrente.

### A10 · baixa · [julgamento] · `11-cultura-de-engenharia-e-seguranca-psicologica.md` › regra 17 e Exemplo (pesquisa de cultura)
- **Problema:** "pesquisa periódica anônima [...] média por time". Com times de 5 a 9 pessoas (e de 4, que 09 admite), média por time não é anônima: basta uma ausência para identificar respostas. 13 já exige "mínimo de respondentes por recorte" e usa 5 no exemplo; 11 não repete nem aponta.
- **Consequência:** a pesquisa de segurança psicológica é respondida com medo, exatamente o que ela deveria medir.
- **Correção:** na regra 17 e no exemplo: "anônima, publicada só para recortes com pelo menos 5 respostas (ver 13, regra 7); time menor é agregado ao grupo acima".
- **Fonte:** não se aplica.
- **Destino:** aplicado: regra 17 e exemplo de 11: publicação só com 5 respostas ou mais.

### A11 · baixa · [verificável] · `12-trabalho-distribuido-e-comunicacao-assincrona.md` › Conceitos ("Custo de distância medido") e `INDICE.md` › regra-núcleo 13
- **Problema:** 12 diz "dados de gerência de mudanças de duas organizações". O estudo usa dois departamentos (A e B) de uma única empresa; 07 descreve certo ("em uma empresa de telecomunicações [...] em um departamento [...] em outro"). Além disso, a regra-núcleo 13 do INDICE afirma sem ressalva "trabalho que cruza locais leva cerca de 2,5 vezes mais tempo de calendário", embora o próprio 12 avise que o estudo é de 2003, de uma empresa, e que a magnitude é "ordem de grandeza, não constante". No modelo do artigo, depois de controlar o número de pessoas envolvidas não sobra ligação direta entre "distribuído" e a duração: o efeito passa pelo número de pessoas.
- **Consequência:** o agente que lê só o INDICE cita 2,5 vezes como constante atual e a usa para estimar prazo.
- **Correção:** em 12: "de dois departamentos de uma mesma empresa". No INDICE: "Porque, no estudo de referência (2003, uma empresa), itens que cruzaram locais levaram cerca de 2,5 vezes mais tempo, efeito explicado pelo maior número de pessoas envolvidas".
- **Fonte:** https://www.st.cs.uni-saarland.de/edu/empirical-se/2006/PDFs/herbsleb03.pdf — "We chose two departments of the company to study"; Departamento A: cerca de 5 dias contra 12,7; B: cerca de 7 contra 18; "there was no direct link between MR interval and" a variável de distribuição nos modelos gráficos.
- **Destino:** aplicado: 12 fala em dois departamentos de uma empresa; regra-núcleo 13 do INDICE com data, origem e ressalva.

### A12 · baixa · [verificável] · `14-ciclos-de-feedback-rapido.md` › regra 1 e Exemplo ("Decisão de exemplo")
- **Problema:** duas contas otimistas. (a) Regra 1: reduzir um passo "de 2 minutos para 15 segundos, repetido dezenas de vezes por dia por pessoa, devolve horas por dia". O ganho é 105 s por execução; 30 execuções dão 52 min, 50 dão 87 min; "horas" só acima de ~70 execuções. (b) Exemplo: "se p95 da inicialização = 40 s e frequência = 60 por dia [...] custo = 40 min por pessoa por dia". 40 s × 60 = 40 min está certo aritmeticamente, mas multiplica o p95 pela frequência como se toda execução durasse o p95; o custo diário é frequência × média (ou a soma das durações, como o passo 2 do próprio pseudocódigo calcula).
- **Consequência:** o retorno do investimento fica superestimado e a prioridade entre melhorias sai errada.
- **Correção:** (a) "devolve de uma a duas horas por dia a quem repete o passo 50 vezes"; (b) "se a média da inicialização = 40 s e frequência = 60 por dia" e manter o p95 só como gatilho de orçamento.
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: ganho recalculado (cerca de uma hora e meia para 50 repetições) e custo pela média, não pelo p95.

### A13 · baixa · [verificável] · `15-ambiente-de-desenvolvimento-local.md` › regra 14
- **Problema:** "Porque: 90% dos problemas de ambiente são estado local". Percentual sem fonte; nenhuma das referências do tópico traz esse número.
- **Consequência:** dado inventado ganha autoridade de estatística e é repetido adiante.
- **Correção:** "Porque: a maior parte dos problemas de ambiente vem de estado local acumulado".
- **Fonte:** não se aplica (ausência de fonte no próprio tópico).
- **Destino:** aplicado: percentual sem fonte removido.

### A14 · baixa · [julgamento] · `16-onboarding-de-desenvolvedores.md` › regra 11 e Exemplo (D60)
- **Problema:** "dono de uma área (por volta de 60 dias)" e "D60 dono de uma área". Em 06, regra 2: "DEVE o dono ser um time, não uma pessoa", e 17 trata dono individual como fator ônibus 1.
- **Consequência:** o plano de onboarding cria dono individual de área aos 60 dias, o ponto único de falha que 06 e 17 mandam eliminar.
- **Correção:** "referência do time para uma área (responsável principal ou secundário, ver 17, regra 3)".
- **Fonte:** não se aplica.
- **Destino:** aplicado: referência do time para a área, com segundo responsável; dono continua sendo o time (06); mesma ressalva na regra 2 de 10.


### A15 · baixa · [verificável] · `09-evolucao-da-estrutura-de-times.md` › Referências
- **Problema:** a referência diz "Martin Fowler e James Lewis, 'Products Over Projects'". O artigo é de Sriram Narayan (20 de fevereiro de 2018), publicado no site de Martin Fowler. O intervalo de rodízio de 18 a 24 meses da regra 14 consta no artigo (como opção oferecida à pessoa e como rodízio deliberado dentro do grupo de times) e está correto.
- **Consequência:** autoria errada numa pasta em que a atribuição de estudos é o que dá peso às regras.
- **Correção:** "Sriram Narayan, 'Products Over Projects' (2018)".
- **Fonte:** https://martinfowler.com/articles/products-over-projects.html
- **Destino:** aplicado: autoria de Sriram Narayan (2018) em 09 e no INDICE; no INDICE, corrigidas também as autorias de Talk About Platforms, Developer Effectiveness e On Pair Programming.

### A16 · baixa · [verificável] · `17-distribuicao-de-conhecimento-em-times.md` › Exemplo agnóstico (função `autoria`)
- **Problema:** o pseudocódigo usa `a*primeira + b*log(1 + próprias) - c*log(1 + alheias)` e define autor só pelo corte relativo `>= 0.75 * máx`. No artigo citado (Avelino et al.), o grau de autoria é `3,293 + 1,098 × FA + 0,164 × DL − 0,321 × ln(1 + AC)`: as entregas próprias (DL) entram de forma linear, não logarítmica, e o autor precisa passar em dois cortes, o relativo (0,75 do maior) e o absoluto (3,293). Sem o corte absoluto, num arquivo em que ninguém tem autoria forte, quem fez uma alteração marginal vira "autor" e o arquivo parece coberto.
- **Consequência:** o fator ônibus calculado sai maior que o real justamente nas áreas sem dono de conhecimento, que são as que o tópico quer achar.
- **Correção:** `retorna a*primeira + b*próprias - c*log(1 + alheias)` e, em `autores_do_arquivo`, `{ p | pontos[p] >= 0.75 * máx e pontos[p] >= PISO_ABSOLUTO }`, com comentário "no artigo de origem: a = 1,098, b = 0,164, c = 0,321, constante e piso = 3,293".
- **Fonte:** https://arxiv.org/pdf/1604.06766 (seção III, passos 3 a 5; texto extraído e conferido)
- **Destino:** aplicado: fórmula e dois cortes do artigo, com a constante 3,293 na soma (a correção proposta a omitia, e o piso absoluto ficaria sem sentido); laço testa a cobertura antes de remover, como no artigo, e trata área ou arquivo sem dado.

### A17 · baixa · [verificável] · `20-vies-e-discriminacao-em-sistemas-de-software.md` › Exemplo agnóstico (passo 1, `razao[g] < 0.80`)
- **Problema:** o limiar 0,80 aparece como número solto. Ele corresponde à regra dos quatro quintos usada por agências dos Estados Unidos em seleção de pessoal; o tópico não diz a origem, não diz que é convenção de uma jurisdição e de um domínio, e não põe tamanho mínimo de grupo: com 5 pessoas num grupo, uma aprovação a mais ou a menos atravessa o corte.
- **Consequência:** o agente aplica 0,80 como critério universal de discriminação (ou de ausência dela) em crédito, benefício ou moderação, e dispara ou cala alertas por ruído de amostra pequena.
- **Correção:** comentar a linha: "0,80: convenção de triagem herdada de seleção de pessoal nos EUA (regra dos quatro quintos); trocar pelo critério do domínio e da jurisdição" e acrescentar antes do cálculo: `se contar(base onde grupo = g) < N_MINIMO: registrar("amostra insuficiente", g); continuar`.
- **Fonte:** https://www.law.cornell.edu/cfr/text/29/1607.4 (29 CFR 1607.4(D): taxa de seleção abaixo de quatro quintos da do grupo de maior taxa é, em geral, tratada pelas agências federais como evidência de impacto adverso; a própria norma ressalva diferenças baseadas em números pequenos e sem significância estatística). `ia-como-componente/30-ia-responsavel.md` não usa esse limiar.
- **Destino:** aplicado: origem do 0,80 comentada, N_MINIMO por grupo e guardas para grupo único ou nenhuma aprovação.

### A18 · baixa · [verificável] · `20-vies-e-discriminacao-em-sistemas-de-software.md` › Exemplo agnóstico (passo 4)
- **Problema:** `se reversao[g] muito diferente entre grupos: registrar_alerta("erro desigual", g)` está fora do laço `para cada grupo g`, então `g` não existe nesse ponto (ou vale o último grupo), e "muito diferente" não tem critério, ao contrário dos passos 1 e 2, que têm limiar.
- **Consequência:** quem transcreve o exemplo alerta sempre o último grupo ou nenhum; a comparação de erro por grupo, que é o passo mais forte da auditoria, fica sem regra.
- **Correção:** `se maximo(reversao) - minimo(reversao) > LIMITE_REVERSAO: registrar_alerta("erro desigual", grupo_de_maior_reversao, reversao)`.
- **Fonte:** não se aplica (passo a passo do pseudocódigo).
- **Destino:** aplicado: comparação por máximo menos mínimo com LIMITE_REVERSAO, só entre grupos com recursos suficientes.

### A19 · baixa · [verificável] · `20-vies-e-discriminacao-em-sistemas-de-software.md` › regra 8, Decisões e Exemplo agnóstico (`grupo_auditoria`)
- **Problema:** o tópico manda manter base separada com o atributo protegido de cada pessoa para auditoria e define contestação de decisão automatizada, sem remissão à lei de proteção de dados. O tópico declara que não cobre modelos de aprendizado de máquina e aponta para `ia-como-componente`, onde `30-ia-responsavel.md` cita a LGPD, art. 20; mas a regra por pontuação e a base de auditoria deste tópico, que não envolvem modelo, ficam sem a mesma ressalva. No Brasil, origem racial ou étnica, religião, saúde e vida sexual são dado pessoal sensível (LGPD, art. 5º, II), cujo tratamento só cabe nas hipóteses do art. 11; e a revisão de decisão tomada unicamente por tratamento automatizado, com informação sobre critérios e procedimentos, é direito do titular (art. 20, caput e § 1º), não boa prática opcional. `seguranca-por-design/19-privacidade-por-design.md` já exige avaliação de impacto para perfilamento e decisão automatizada, e o exemplo do 20 não remete a ele.
- **Consequência:** o agente cria a base de atributos sensíveis "só para auditoria" sem base legal, finalidade registrada, retenção e avaliação de impacto, e trata o canal de contestação como item de produto que pode ficar para depois.
- **Correção:** na regra 8, acrescentar: "Onde houver lei de proteção de dados, a revisão e a explicação dos critérios são direito do titular (no Brasil, LGPD, art. 20)". No Exemplo, antes do pseudocódigo: "A base de auditoria guarda dado sensível: exige base legal, finalidade declarada, acesso restrito, retenção definida e avaliação de impacto; ver [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md)".
- **Fonte:** https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm (arts. 5º, II, 11 e 20)
- **Destino:** aplicado: regra 8 cita o art. 20 da LGPD; exemplo exige base legal, finalidade, retenção e avaliação de impacto, com ponteiro para privacidade por design.

### A20 · baixa · [verificável] · `21-padroes-enganosos-e-design-manipulativo.md` › Conceitos › Evidência de efeito (segundo item)
- **Problema:** "Triplicar o preço não mudou a adesão" está no item do segundo experimento (n ≈ 3.777). No artigo, o preço triplicado (US$ 2,99 para US$ 8,99 por mês) é do primeiro experimento; no segundo, o preço foi de US$ 8,99 para US$ 38,99, mais de quatro vezes, também sem diferença significativa.
- **Consequência:** o dado fica atribuído ao experimento errado e subestima o achado (nem quadruplicar o preço mudou a adesão).
- **Correção:** "Preço mais alto não reduziu a adesão em nenhum dos dois experimentos (triplicado no primeiro; mais que quadruplicado no segundo)."
- **Fonte:** https://academic.oup.com/jla/article/13/1/43/6180579
- **Destino:** aplicado: efeito do preço descrito para os dois experimentos.

### A21 · baixa · [verificável] · `21-padroes-enganosos-e-design-manipulativo.md` › Exemplo agnóstico (`auditar`)
- **Problema:** a especificação declara `saida.oferta_retencao`, `preco.taxas_ocultas` e `recorrencia.aviso_antes_primeira_cobranca_dias`, mas `auditar` não lê nenhum dos três. Um fluxo com `oferta_retencao: "obrigatoria"`, `taxas_ocultas: true` ou aviso de 0 dia passa sem achado, embora as regras 2 e 17 e a linha "Teste grátis converte em cobrança" os proíbam.
- **Consequência:** a auditoria de exemplo aprova exatamente a retenção obrigatória e a cobrança sem lembrete que o tópico chama de infração mais comum.
- **Correção:** acrescentar `se fluxo.saida.oferta_retencao != "opcional_pulavel" e != nulo: achados.add("retencao obrigatoria")`, `se fluxo.preco.taxas_ocultas: achados.add("taxa oculta")` e `se fluxo.recorrencia.aviso_antes_primeira_cobranca_dias < 1: achados.add("sem lembrete antes da cobranca")`.
- **Fonte:** não se aplica (passo a passo do pseudocódigo).
- **Destino:** aplicado: auditar lê os três campos e trata campo não declarado como achado, em vez de aprovar.

### A22 · média · [verificável] · `21-padroes-enganosos-e-design-manipulativo.md` › Decisões › Posição regulatória; regra 18; nota minoritária 2
- **Problema:** a posição regulatória só descreve regimes dos Estados Unidos e da Europa, e a regra 18 e a nota 2 tratam projeto de engajamento como "alvo de propostas regulatórias" e "regulação futura". No Brasil já é lei: a Lei 15.211/2025 (proteção de crianças e adolescentes em ambientes digitais), em vigor desde 17 de março de 2026, veda projetar ou manipular interfaces de modo a comprometer a autonomia ou a escolha do usuário (art. 18, § 2º), exige configuração padrão que evite uso compulsivo (art. 8º, IV), manda limitar recursos que estendem artificialmente o uso, citando reprodução automática e recompensa por tempo de uso (art. 17, § 4º, II), e veda caixas de recompensa em jogos para esse público (art. 20). O tópico também não cita a lei de consumo brasileira ao falar de cancelamento e preço.
- **Consequência:** para produto acessível a menores no Brasil, o agente classifica como "risco de revisão ética, sem proibição expressa" o que é vedação legal vigente.
- **Correção:** acrescentar item à posição regulatória: "Brasil: a lei de proteção de crianças e adolescentes em ambientes digitais (Lei 15.211/2025, em vigor desde março de 2026) veda interface que comprometa a autonomia do usuário, exige padrão que evite uso compulsivo, limita reprodução automática e recompensa por tempo de uso e proíbe caixas de recompensa para esse público; a lei de consumo cobre publicidade enganosa e prática abusiva em geral". Na regra 18, trocar "alvo de propostas regulatórias" por "alvo de regulação, já vigente em algumas jurisdições para o público infantil". Ajustar a nota 2 no mesmo sentido.
- **Fonte:** https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm (texto aberto; a parte de lei de consumo não foi conferida em fonte primária)
- **Destino:** aplicado: item sobre a Lei 15.211/2025 na posição regulatória, regra 18 e nota 2 ajustadas. Precisão em relação ao achado: o art. 17, § 4º, trata da configuração padrão da supervisão parental. Lei de consumo não citada: não foi aberta.

### A23 · baixa · [verificável] · `22-antipadroes-e-criterios-de-escolha-sociotecnicos.md` › Referências (Accelerate)
- **Problema:** a referência descreve "as quatro medidas de entrega (lead time, frequência de implantação, tempo de restauração, taxa de falha de mudança) como métricas de sistema" sem dizer que o modelo atual tem cinco, em vazão e instabilidade, como já escrevem `entrega-continua/15` e `observabilidade-e-operacao/25`.
- **Consequência:** junto com o exemplo de 08 (A07), as duas listas nomeadas como medidas de entrega na pasta são as quatro antigas (a regra 36 de 23 já inclui retrabalho, sem nomear o modelo).
- **Correção:** "as quatro medidas originais do livro; o modelo atual tem cinco, ver [métricas de fluxo](../entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega.md)".
- **Fonte:** https://dora.dev/guides/dora-metrics/
- **Destino:** aplicado: referência de 22 diz que o livro traz quatro e o modelo atual tem cinco; regra 36 de 23 com os nomes atuais.

### A24 · baixa · [verificável] · `22-antipadroes-e-criterios-de-escolha-sociotecnicos.md` › Exemplo agnóstico (`diagnosticar`)
- **Problema:** três defeitos de passo a passo. (1) `proposta` é usada nos blocos 2 e 3, mas a função recebe só `(sintoma, dados)`; `sintoma` nunca é lido. (2) Quando a espera entre times é maior e nenhuma das três condições internas vale, a função segue sem diagnóstico nem retorno. (3) O corte `> 0.6` de mudanças que cruzam camadas não tem fonte nem aviso de que é parâmetro, enquanto o outro corte é o nome `limite_de_acoplamento`.
- **Consequência:** o exemplo não roda como escrito e o 0,6 tende a ser copiado como regra.
- **Correção:** assinatura `diagnosticar(dados, proposta)`; trocar `0.6` por `LIMITE_CRUZAMENTO_DE_CAMADAS  # calibrar`; ao fim do primeiro bloco, `return acao("investigar: espera entre times sem causa mapeada")`.
- **Fonte:** não se aplica (passo a passo do pseudocódigo).
- **Destino:** aplicado: função separada em diagnosticar(dados) e avaliar_proposta(proposta), porque o retorno do primeiro bloco impediria a avaliação da proposta; todo caminho retorna, dado ausente é tratado e o 0,6 virou LIMITE_CRUZAMENTO.

### A25 · média · [verificável] · `23-engenharia-de-software-assistida-por-ia.md` › Conceitos › Percepção versus medição; primeira nota minoritária; Referências (METR)
- **Problema:** o tópico apoia a regra "não decida por impressão" no estudo controlado de 2025 (19% mais lento) como último dado disponível. Em 24 de fevereiro de 2026, os mesmos autores publicaram a continuação: com ferramentas do fim de 2025, a estimativa virou ganho de tempo (cerca de 18% mais rápido entre os participantes que voltaram, intervalo de 38% mais rápido a 9% mais lento; cerca de 4% entre os novos), e eles declaram o resultado pouco confiável por seleção (desenvolvedores que se recusaram a trabalhar sem IA, tarefas não submetidas) e dizem estar redesenhando o estudo.
- **Consequência:** em dezembro de 2026, o texto ainda apresenta "piora de 19%" como o estado da evidência controlada; o agente usa um número que os próprios autores já não sustentam como retrato atual.
- **Correção:** depois de "(cerca de 20%)", acrescentar: "A continuação do mesmo estudo, publicada em fevereiro de 2026 com ferramentas do fim de 2025, estimou ganho de tempo em vez de perda, com intervalo largo e viés de seleção declarado pelos autores; o sinal mudou de direção em um ano e segue incerto". Na nota, trocar "resultados de 2023 a 2025" por "resultados de qualquer ano". Incluir a referência nova.
- **Fonte:** https://metr.org/blog/2026-02-24-uplift-update/
- **Destino:** aplicado: estimativas e intervalos da continuação de fevereiro de 2026 e ressalva dos autores; nota, referências e INDICE atualizados.

### A26 · baixa · [verificável] · `08-plataforma-interna-como-produto.md` › Conceitos › Autosserviço
- **Problema:** "a ordem citada na literatura é 10 a 12 vezes". A fonte é um único relato: colegas do autor mediram, no centro de entrega de uma operadora de telecomunicações australiana, que tarefa à espera de outro time levou de 10 a 12 vezes mais tempo decorrido.
- **Consequência:** uma observação de um caso vira constante "da literatura" e tende a entrar em conta de retorno de plataforma.
- **Correção:** "um relato de caso mediu 10 a 12 vezes mais tempo decorrido; trate como ordem de grandeza ilustrativa e meça a sua fila".
- **Fonte:** https://martinfowler.com/articles/talk-about-platforms.html (Evan Bottcher, 2018)
- **Destino:** aplicado: 10 a 12 vezes descrito como relato de um caso.

### A27 · baixa · [verificável] · `04-carga-cognitiva-de-times.md` › Referências (InfoQ)
- **Problema:** a referência InfoQ traz como título o lema do site ("Facilitating the Spread of Knowledge and Innovation in Professional Software Development") e o endereço termina cortado em `cognitive-loa`. Os números de Dunbar do tópico se sustentam sem ela: 5 e 15, time de cerca de 8 e 190 caminhos estão na página de Team Topologies; 150 e a faixa de 7 a 10 estão na página da AWS. Só a frase sobre dinâmicas de "nós e eles" em torno de 150 e a "autoavaliação de 1 a 5" dependem dessa referência.
- **Consequência:** dois trechos ficam apoiados em referência que não se consegue abrir nem identificar.
- **Correção:** corrigir título e endereço da referência depois de reabri-la; se não abrir, marcar os dois trechos como "(não aberto: citado por conhecimento consolidado)", como o modelo de tópico exige.
- **Fonte:** https://teamtopologies.com/news-blogs-newsletters/when-teams-grow-too-large-solving-cognitive-load-issues e https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.bcl.8-determine-team-sizes-based-on-cognitive-capacity.html (abertas); o endereço InfoQ registrado devolveu conteúdo vazio (não confirmado se a página existe com outro endereço).
- **Destino:** aplicado: título real recuperado pela cópia do Internet Archive (o endereço termina mesmo em cognitive-loa); o artigo sustenta os dois trechos.

### A28 · baixa · [julgamento] · `23-engenharia-de-software-assistida-por-ia.md` › regra 42
- **Problema:** "manter dono humano nominal para cada área" remete a 06, cuja regra 2 diz que o dono é um time, não uma pessoa (mesma tensão de A14).
- **Consequência:** a regra pode ser lida como nomear uma pessoa dona por área, o ponto único de falha que 06 e 17 mandam evitar.
- **Correção:** "manter um time humano dono de cada área, com pessoas que a compreendem (ver 06 e 17), independentemente de quanto dela foi gerada".
- **Fonte:** não se aplica.
- **Destino:** aplicado: regra 42 e checklist falam em time humano dono da área.

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A11 (regra-núcleo 13) |
| 01-fundamentos-de-sistemas-sociotecnicos.md | sim | sem achados |
| 02-lei-de-conway.md | sim | sem achados (números dos estudos não conferidos) |
| 03-alinhamento-entre-times-e-arquitetura.md | sim | sem achados |
| 04-carga-cognitiva-de-times.md | sim | A03, A04, A05, A27 |
| 05-topologias-de-times.md | sim | A01, A02, A03 |
| 06-ownership-de-codigo-e-servicos.md | sim | sem achados |
| 07-coordenacao-e-dependencias-entre-times.md | sim | A06 |
| 08-plataforma-interna-como-produto.md | sim | A07, A26 |
| 09-evolucao-da-estrutura-de-times.md | sim | A03, A15 |
| 10-papeis-de-lideranca-tecnica.md | sim | A08 |
| 11-cultura-de-engenharia-e-seguranca-psicologica.md | sim | A09, A10 |
| 12-trabalho-distribuido-e-comunicacao-assincrona.md | sim | A09, A11 |
| 13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md | sim | sem achados |
| 14-ciclos-de-feedback-rapido.md | sim | A12 |
| 15-ambiente-de-desenvolvimento-local.md | sim | A13 |
| 16-onboarding-de-desenvolvedores.md | sim | A14 |
| 17-distribuicao-de-conhecimento-em-times.md | sim | A16 |
| 18-etica-e-responsabilidade-profissional.md | sim | sem achados |
| 19-avaliacao-de-impacto-e-danos.md | sim | sem achados |
| 20-vies-e-discriminacao-em-sistemas-de-software.md | sim | A17, A18, A19 |
| 21-padroes-enganosos-e-design-manipulativo.md | sim | A20, A21, A22 |
| 22-antipadroes-e-criterios-de-escolha-sociotecnicos.md | sim | A03, A23, A24 |
| 23-engenharia-de-software-assistida-por-ia.md | sim | A25, A28 |

## Temas ausentes do Atlas

Busca feita em `assuntos/` antes de listar.

- **Lei trabalhista aplicada a plantão, sobreaviso, hora extra e reunião fora da jornada.** Os únicos trechos são `observabilidade-e-operacao/17-on-call.md`, que declara o tema fora do escopo, e menções de retenção de dados. Nenhum tópico diz o que a lei exige ao montar escala, rodízio de fuso ou pico de entrega (ver A09).
- **Carreira técnica, níveis e avaliação de desempenho individual.** Não há ocorrência de plano ou trilha de carreira nem de níveis de senioridade; "avaliação de desempenho" só aparece como aviso de não usar métrica. O tópico 10 trata papéis, não critérios de progressão nem como avaliar sem métrica individual.
- **Contratação e entrevista técnica.** As ocorrências de "recrutamento" e "entrevista" são de pesquisa com usuários. Não há nada sobre desenho de processo seletivo, que é onde 09 (crescimento) e 20 (viés) se encontrariam.
- **Lei brasileira de consumo e de proteção de crianças em interface.** "Defesa do consumidor" só aparece de forma genérica; a Lei 15.211/2025 não é citada em pasta alguma (ver A22).

## Veredito

Pasta sólida: os 23 tópicos estão coerentes entre si na tese central (ownership por time, carga cognitiva como restrição, métrica como diagnóstico), as leis e estudos clássicos estão bem atribuídos e quase sempre com a ressalva certa (espelhamento "prevalente, não lei natural", cultura que "prediz", números de fornecedor como correlação). Nenhum achado de severidade alta; 5 médios e 23 baixos.

Conferência com as pastas vizinhas já corrigidas: `entrega-continua/15` e `observabilidade-e-operacao/25` (cinco métricas de entrega: só 08 e 22 destoam, A07 e A23); `observabilidade-e-operacao/17-on-call` (mínimo de 8 pessoas na escala, compatível com 09 e 22; a lei trabalhista fica fora do escopo lá e sem ressalva aqui, A09) e `21-postmortem` (investigação sem culpado, compatível com 11); `testes-e-qualidade/24-code-review` (cerca de 100 linhas típicas, 400 como teto, compatível com "centenas" e 200 em 23; métrica fora da avaliação individual, compatível com 13) e `19-testes-flaky` (intermitência como defeito, compatível com 14); `decisoes-e-documentacao` (processo de conselho, compatível com 10, salvo o exemplo de A08); `arquitetura-e-estilos` e `planejamento-e-requisitos` (Conway e um time por contexto, compatíveis com 02 e 03). Nenhuma contradição nova além das registradas.

Os três problemas principais:

1. **A lei fica de fora onde decide a regra.** Hora extra e reunião fora da jornada tratadas como escolha do time (A09), base de atributo sensível sem remissão à lei de dados (A19), design manipulativo sem a lei brasileira vigente (A22).
2. **Dados que envelheceram.** Exemplo e referência ainda com as quatro métricas de entrega (A07, A23) e estudo de 2025 sobre IA apresentado como último, quando há continuação de 2026 com sinal oposto (A25).
3. **Números sem lastro e exemplos que não fecham.** Limites de tamanho de time divergentes entre 04, 05, 09 e 22 (A03), limiares soltos em pseudocódigo (A05, A17, A24), fórmula de autoria diferente da fonte (A16) e três pseudocódigos com defeito de passo a passo (A18, A21, A24).

## Conferência factual

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | Métricas de entrega DORA são quatro (lead time, frequência, tempo de restauração, taxa de falha) | 08 (Exemplo), 22 (Referências) | https://dora.dev/guides/dora-metrics/ | não sustenta: hoje são cinco, em vazão e instabilidade (A07, A23) |
| 2 | Conway, "How Do Committees Invent?", 1968; tese das cópias da estrutura de comunicação; homomorfismo | 02, 03 | https://www.melconway.com/Home/Committees_Paper.html | sustenta (Datamation, abril de 1968) |
| 3 | Gerente apoia 6 a 8 engenheiros; time com menos de 4 não é time; crescer até 8 a 10 e dividir em 4 a 5 | 09, 22 | https://lethain.com/sizing-engineering-teams/ | sustenta |
| 4 | Trabalho entre locais leva cerca de 2,5 vezes mais tempo; "duas organizações" | 07, 12, INDICE | https://www.st.cs.uni-saarland.de/edu/empirical-se/2006/PDFs/herbsleb03.pdf (texto extraído) | sustenta em parte: dois departamentos de uma empresa; efeito mediado pelo número de pessoas (A11) |
| 5 | Referências de onboarding: primeiro PR e décimo PR por percentil | 16 | https://docs.getdx.com/onboarding/ | sustenta |
| 6 | Dunbar 5, 15 e 150; time de cerca de 8; 190 caminhos em 20 pessoas | 04 | https://teamtopologies.com/news-blogs-newsletters/when-teams-grow-too-large-solving-cognitive-load-issues | sustenta: 5, 15, cerca de 8 e 190 na primeira página; 150 e 7 a 10 em https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.bcl.8-determine-team-sizes-based-on-cognitive-capacity.html. A referência InfoQ não abriu (A27) |
| 7 | Tarefa na fila de outro time leva 10 a 12 vezes mais ("literatura") | 08 | https://martinfowler.com/articles/talk-about-platforms.html | sustenta em parte: um relato de caso (A26) |
| 8 | "Products Over Projects" é de Martin Fowler e James Lewis; rotação a cada 18 a 24 meses | 09 | https://martinfowler.com/articles/products-over-projects.html | não sustenta a autoria (Sriram Narayan, 2018); 18 a 24 meses sustenta (A15) |
| 9 | Tipologia de Westrum em três tipos; questionário de seis afirmações em escala de 7; cultura generativa "prediz" desempenho | 11 | https://dora.dev/capabilities/generative-organizational-culture/ | sustenta (a fonte usa "predicts") |
| 10 | Avelino et al.: 133 sistemas, 65% com fator menor ou igual a 2; forma do grau de autoria | 17 | https://arxiv.org/abs/1604.06766 e PDF | números sustentam; fórmula do pseudocódigo não corresponde (A16) |
| 11 | Luguri e Strahilevitz: 11,3%, 25,8%, 41,9%; 14,8% para 30,1%; 19,2% para 33,4%; preço triplicado no segundo experimento | 21 | https://academic.oup.com/jla/article/13/1/43/6180579 | sustenta, salvo o preço (A20) |
| 12 | Catálogo de 18 tipos de padrão enganoso, com projeto aditivo | 21 | https://www.deceptive.design/types | sustenta (rolagem infinita e reprodução automática são exemplos do tópico, não da página) |
| 13 | Peng et al.: tarefa delimitada, cerca de 56% menos tempo | 23 | https://arxiv.org/abs/2302.06590 | sustenta (55,8%) |
| 14 | Pearce et al.: 89 cenários, 1.689 programas, cerca de 40% vulneráveis | 23 | https://arxiv.org/abs/2108.09293 | sustenta |
| 15 | Estudo controlado com desenvolvedores experientes: 19% mais lento, é o dado mais recente | 23 | https://metr.org/blog/2026-02-24-uplift-update/ | sustenta em parte: o número de 2025 confere; há continuação de 2026 com sinal oposto e incerto (A25). A percepção de "20% mais rápido" não foi conferida |
| 16 | Hora extra pontual "voluntária" basta compensar | 11, 12 | https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm | não sustenta frente à CLT, arts. 4º, 59 e 66 (A09) |
| 17 | Projeto de engajamento é só "alvo de propostas regulatórias" | 21 | https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm | não sustenta no Brasil desde março de 2026 (A22) |
| 18 | Revisão de decisão automatizada como boa prática | 20 | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm | sustenta em parte: no Brasil é direito do titular (A19) |
| 19 | Limiar 0,80 de razão de seleção | 20 | https://www.law.cornell.edu/cfr/text/29/1607.4 | sustenta em parte: é a regra dos quatro quintos de seleção de pessoal nos EUA, com ressalva de amostra pequena que o tópico não traz (A17) |
| 20 | Nagappan et al.: oito medidas organizacionais; precisão e revocação 86,2% e 84,0% contra as de código | 02 | https://www.cs.umd.edu/users/basili/publications/proceedings/P125.pdf (texto extraído) | sustenta (todos os seis pares de números conferem; Windows Vista) |
| 21 | SPACE (2021, cinco dimensões) e DevEx (2023, três dimensões) | 13 | https://queue.acm.org/detail.cfm?id=3454124 e https://queue.acm.org/detail.cfm?id=3595878 | não abriu (403 nas duas) |
| 22 | Colfer e Baldwin: 142 estudos; 70%, 22%, 8%; 56% | 02 | https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf | não abriu (405) |

Não conferidos em fonte primária (nenhum achado registrado sobre eles): Edmondson 1999 (51 times), números de MacCormack em 02, fórmula n(n−1)/2 no capítulo de Brooks, tempo de retomada após interrupção em 14, tempo de rampa em 16, "cerca de um terço" de capacidade para divulgação e "50 a 80 engenheiros" em 08, anulação da regra norte-americana de cancelamento em 21 e seu estado em 2026.
