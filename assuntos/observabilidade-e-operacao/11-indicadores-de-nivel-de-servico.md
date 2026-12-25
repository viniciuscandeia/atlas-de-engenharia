---
assunto: observabilidade-e-operacao
topico: indicadores-de-nivel-de-servico
resumo: "Como definir SLIs: razão de eventos bons sobre válidos, ligada a jornadas críticas do usuário, com ponto de medição, exclusões e validação contra incidentes explícitos."
quando_ler: "ao definir o que significa serviço bom para um sistema novo ou existente, antes de fixar metas, alertas ou painéis de confiabilidade"
relacionados: [observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes]
---
# SLI: indicadores de nível de serviço

## Conceitos

**SLI (indicador de nível de serviço)** é uma medida quantitativa, cuidadosamente definida, de um aspecto do nível de serviço entregue. A forma recomendada é uma razão: **SLI = eventos bons / eventos válidos**, expressa de 0% (todos os usuários com experiência péssima) a 100% (todos com experiência plena). A forma única permite que ferramentas de meta, alerta e relatório consumam qualquer SLI com o mesmo modelo de entrada (numerador, denominador).

**Especificação × implementação.** A especificação diz o que importa ao usuário, sem dizer como medir ("proporção de pedidos de abertura da tela inicial atendidos em menos de 100 ms"). A implementação é a especificação mais um método concreto de medição. Uma especificação admite várias implementações, que trocam **qualidade** (quanto reflete a experiência real), **cobertura** (quantos usuários e interações enxerga) e **custo**.

**Evento válido** é o que entra no denominador: representa uma interação que o serviço deveria atender. **Evento bom** é o válido que atingiu o resultado esperado (resposta correta, dentro do limite de tempo, dado fresco). Tudo o que não é válido (robôs conhecidos, requisição malformada, erro causado pelo cliente) fica fora da conta e não afeta o indicador.

**Jornada crítica do usuário (JCU)** é uma sequência de passos central à experiência (buscar, adicionar ao carrinho, pagar). Jornadas raramente coincidem com um único SLI de infraestrutura: cada passo falha por motivos distintos e o sucesso ponta a ponta nem sempre é inferível dos registros. A jornada é a origem dos SLIs, não o contrário.

**Tipos de SLI por tipo de sistema** (menu de partida, não lista fechada):

| Tipo de sistema | SLIs | Definição como razão |
|---|---|---|
| Requisição-resposta | Disponibilidade | respostas bem-sucedidas / requisições válidas |
| | Latência | requisições mais rápidas que o limite / requisições válidas |
| | Qualidade | respostas não degradadas / respostas válidas |
| Pipeline de dados | Frescor | dados atualizados dentro do limite / dados consumíveis |
| | Corretude | registros com saída correta / registros de entrada |
| | Cobertura | lotes que processaram a quantidade-alvo / lotes; ou registros processados na janela / registros recebidos |
| Armazenamento | Durabilidade | registros gravados e legíveis depois / registros gravados |
| | Disponibilidade e latência | como em requisição-resposta, aplicadas a leitura e escrita |

**Pontos de medição** e seus vieses:

| Ponto | Vê | Não vê / viés | Uso típico |
|---|---|---|---|
| Registros ou métricas do servidor de aplicação | resposta que o serviço produziu | requisições que nunca chegaram; falhas de rede e de balanceamento; superestima disponibilidade | primeiro SLI barato |
| Balanceador ou borda | inclui rejeições e timeouts na entrada; mais perto do usuário | não vê rede do cliente nem lentidão no navegador ou aplicativo | bom ponto padrão para requisição-resposta |
| Instrumentação no cliente | experiência real, incluindo rede e renderização | chega tarde; amostra enviesada (só quem conseguiu reportar); exige confiabilidade própria da coleta; ruído de dispositivos | qualidade e cobertura; calibração; não deve ser a única fonte de alerta |
| Sonda sintética | cobertura constante, inclusive sem tráfego; falhas antes da rede | cobre só os roteiros escritos; não representa mistura real de usuários nem falhas parciais | complemento e serviços de baixo volume |
| Medida de transação de alto nível | sucesso da jornada inteira | exige junção de eventos; mais caro | substitui SLI de baixo nível que não reflete dano |

Regra de leitura: quanto mais perto do usuário, maior a qualidade; quanto mais amplo, maior a cobertura. Medir mais perto costuma custar mais e chegar mais tarde.

**SLI baseado em requisições × em janelas de tempo.** O SLI por requisições conta eventos (bons/válidos) e é o padrão. Tem dois vieses conhecidos: não é sensível ao tempo (uma hora de indisponibilidade de madrugada pesa pouco porque há poucas requisições; uma rajada de falhas em horário de pico pesa muito) e não é sensível ao usuário (um usuário muito ativo, ou um cliente com repetição automática de tentativas, pesa mais que vários usuários ocasionais). O SLI por janelas classifica cada intervalo curto como bom ou ruim (por exemplo, o intervalo é bom se a taxa de sucesso nele passa de um limite) e conta a fração de intervalos bons. Uma variante estudada em escala industrial, a **disponibilidade por janela de tempo do usuário** (user-uptime em janelas), pondera pelo tempo em que o usuário está ativo e calcula a métrica sobre várias janelas de tamanhos diferentes, o que distingue muitas falhas curtas de poucas longas e correlaciona melhor com a percepção do usuário.

**Ponderação por usuário.** Contar requisições favorece quem faz mais requisições. Contar usuários (ou contas, ou sessões) afetados aproxima a pergunta "quantos sofreram". É escolha de especificação: declare qual unidade o SLI conta.

**Validação.** Um SLI é hipótese sobre a felicidade do usuário. Propriedades desejadas: sobe quando usuários melhoram, cai quando pioram, difere materialmente entre incidente e normalidade e oscila em faixa estreita na operação normal. Valida-se por correlação com sinais independentes de dor do usuário (reclamações, abandono de transação, incidentes conhecidos).

## Regras

1. **DEVE** partir de jornadas críticas do usuário, listadas por impacto no negócio, e derivar os SLIs delas. Porque: SLI escolhido pela métrica disponível mede o que é fácil, não o que o usuário sente.
2. **DEVE** expressar cada SLI como razão eventos bons / eventos válidos, com numerador e denominador explicitamente definidos por escrito. Porque: a forma única padroniza meta, alerta e relatório, e a definição de "válido" é onde ficam as decisões de projeto.
3. **DEVE** registrar a especificação (o que importa ao usuário) separada da implementação (como se mede), com caveats e trade-offs. Porque: permite trocar o método de medição sem renegociar o que se promete.
4. **DEVERIA** limitar-se a poucos SLIs por serviço (cerca de cinco tipos ou menos, cobrindo as jornadas mais críticas). Porque: indicadores demais diluem a atenção e cada SLI custa atenção contínua; de menos deixa comportamento sem observação.
5. **DEVE** escolher os tipos de SLI pelo tipo de sistema (tabela de Conceitos): disponibilidade, latência e qualidade para requisição-resposta; frescor, corretude e cobertura para pipelines; durabilidade para armazenamento. Porque: disponibilidade e latência sozinhas não detectam dado velho, perdido ou errado.
6. **DEVE** expressar latência como proporção de requisições abaixo de um limite, com mais de um limite quando a cauda importa (por exemplo, 90% abaixo de L1 e 99% abaixo de L2). Porque: proporções são agregáveis entre instâncias e janelas; média e percentil pré-calculado não se agregam e escondem a cauda.
7. **DEVE** medir pelo ponto mais próximo do usuário que o custo permitir (borda ou balanceador como piso razoável), e documentar o que esse ponto não vê. Porque: medição só no servidor superestima a disponibilidade percebida.
8. **DEVERIA** combinar fontes: borda ou servidor para alerta rápido, cliente para calibração e custo de orçamento, sonda sintética para cobertura sem tráfego. Porque: cada ponto cobre o viés do outro.
9. **DEVE** excluir do denominador tráfego que o serviço não deve ser cobrado por atender: erro causado pelo cliente (requisição malformada, não autorizada por culpa do chamador), robôs e varreduras identificados, tráfego de teste e sintético. Quando a sonda for fonte do indicador (baixo tráfego, cobertura fora de horário), definir um SLI próprio de sonda ou declarar por escrito que o SLI soma sonda e tráfego real, com a proporção máxima da sonda. Porque: tráfego inválido polui o SLI e gera falsos incidentes ou falsa tranquilidade, e sonda bem-sucedida somada sem limite dilui erro de usuário.
10. **DEVE** tratar como erro do serviço, não excluir, qualquer falha de rejeição causada por limite de capacidade do próprio serviço ou por erro de configuração dele. Porque: excluir "erro do cliente" de forma ampla demais esconde falhas reais (por exemplo, uma validação defeituosa que rejeita requisições legítimas).
11. **DEVERIA** separar tráfego em categorias (interativo × lote, camada de cliente, jornada) e medir cada uma ou rotular o evento para quebrar o relatório. Porque: tráfego em lote tolera latência que o interativo não tolera, e misturá-los distorce os dois.
12. **DEVE** definir a unidade contada (requisição, sessão, usuário, registro) e o tratamento de repetições automáticas de tentativa. Porque: um cliente com laço de repetição infla o denominador e muda o sentido do indicador.
13. **DEVERIA** usar SLI por janelas de tempo, ou ponderar por usuário, quando o tráfego for muito desigual ao longo do dia ou concentrado em poucos usuários. Porque: o SLI por requisições ignora indisponibilidade em horário de baixo tráfego e sobrepesa usuários intensos.
14. **DEVE** validar cada SLI contra incidentes reais e sinais independentes de dor do usuário, na criação e a cada poucos meses. Porque: o SLI que não se move quando o usuário sofre não protege nada.
15. **DEVE** tratar "usuário insatisfeito com SLI estável" como lacuna de monitoramento, registrá-la no postmortem (ver [Postmortem e aprendizado com incidentes](./21-postmortem-e-aprendizado-com-incidentes.md)) e gerar SLI novo ou mais apertado. Porque: sem esse laço o conjunto de SLIs envelhece.
16. **DEVERIA** começar pela implementação mais barata disponível (métricas ou registros já coletados) e iterar. Porque: quase qualquer SLI é melhor que nenhum; ele já focaliza a discussão antes de dirigir alertas.
17. **EVITAR** usar reclamações de usuários como SLI. Porque: chegam com atraso de dezenas de minutos e são ruidosas e enviesadas; servem para calibrar, não para medir.
18. **EVITAR** uso de média como SLI de latência ou de taxa em janela longa. Porque: esconde cauda e rajadas curtas.
19. **EVITAR** SLI que se confunde com métrica de causa (CPU, fila, memória). Porque: recurso saturado não implica usuário afetado; causas servem a diagnóstico (ver [Seleção de sinais](./05-selecao-de-sinais-de-monitoramento.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema serve requisições e respostas | Disponibilidade e latência (razão com limite), mais qualidade se houver modo degradado | Ver linhas seguintes |
| Sistema transforma dados em lote ou fluxo | Frescor, corretude e cobertura; frescor ponderado pelo acesso dos consumidores quando possível | Se só armazena, durabilidade |
| Sistema armazena dados | Durabilidade medida sobre o dado que o usuário precisa (verificação de leitura por amostra, varredura de integridade) mais disponibilidade e latência de acesso | Se há dado raramente lido, trate cobertura da verificação como SLI |
| Há várias jornadas | Um conjunto pequeno de SLIs por jornada; extraia passos compartilhados (autenticação) como jornada própria | Um SLI por serviço, se ele só tiver uma função |
| Medição só existe no servidor | Aceite como SLI inicial e anote a lacuna (falhas antes do servidor) | Se existir borda, meça nela |
| Servidor e borda não bastam para o dano ao usuário | Medida de transação de alto nível ou instrumentação no cliente | Sonda sintética como proxy |
| Tráfego quase nulo em parte do dia | Sonda sintética ou SLI por janelas de tempo | SLI por requisições |
| Poucos usuários dominam o tráfego | Ponderar por usuário ou conta | SLI por requisições |
| Erro tem origem no chamador (validação legítima, credencial inválida do próprio chamador) | Excluir do denominador, mas monitorar a taxa separadamente | Se a rejeição é causada pelo serviço, conte como ruim |
| Tráfego de lote polui o SLI interativo | Separar rota ou rotular o evento e filtrar | Medir em nível mais alto |
| Há dependência fora do controle (terceiro) | Medir o que o usuário percebe e registrar a dependência como caveat | Medir a dependência como SLI à parte |
| Etapas sequenciais com falha por etapa | Medir sucesso da transação inteira; lembrar que falhas por etapa se multiplicam | Medir por etapa e calcular a composição |
| Há dúvida se o SLI é bom | Alinhar o SLI a sinais de dor em planilha e marcar eventos de dor | Aceitar provisoriamente e revisar em ciclo fixo |

> Nota (posição minoritária): a literatura de livro (Hidalgo) enfatiza que o passo mais importante é pensar na experiência do usuário antes de qualquer SLO, e admite SLI não ligado a uma razão de eventos (medida de limite sobre valor bruto, ou baseada em tempo). A posição dominante em guias de implementação é a razão bons/válidos. Adote a razão como padrão e use medida de limite apenas quando não houver contagem de eventos.

> Nota (posição minoritária): parte das fontes usa "eventos totais" no denominador; outras, "eventos válidos", com exclusões explícitas. Adote "válidos" e documente as exclusões, que são equivalentes a um denominador "totais" filtrado.

## Checklist

**Ao planejar**

- [ ] Listar as jornadas críticas por impacto no negócio, com diagrama de fluxo e pontos em que o usuário desiste.
- [ ] Definir por jornada: SLIs candidatos (tipos da tabela), especificação em linguagem de usuário e, só depois, implementação.
- [ ] Definir numerador, denominador e exclusões por escrito, com o motivo de cada exclusão.
- [ ] Escolher o ponto de medição e registrar o que ele não vê.
- [ ] Definir a unidade contada e o tratamento de repetição de tentativas.
- [ ] Decidir entre SLI por requisições, por janelas ou ponderado por usuário.
- [ ] Limitar o conjunto (cerca de cinco tipos ou menos) e descartar o que não corresponde a problema visível ao usuário.
- [ ] Planejar como separar tráfego de lote, robôs, teste e sintético.
- [ ] Definir fonte de verdade de dor do usuário para validar (suporte, abandono, incidentes).

**Ao revisar**

- [ ] Todo SLI é razão com numerador e denominador definidos e versionados.
- [ ] Latência usa proporção abaixo de limite, não média.
- [ ] O SLI cobre o que acontece antes do servidor (borda, cliente ou sonda)?
- [ ] Exclusões não escondem falha do próprio serviço (rejeição por capacidade, erro de configuração).
- [ ] Pipelines e armazenamento têm SLI de frescor, corretude, cobertura ou durabilidade, não só disponibilidade.
- [ ] Houve comparação do SLI com os últimos incidentes (o SLI caiu quando os usuários sofreram, no horário certo)?
- [ ] Há SLI que nunca se move? Justificar ou remover.
- [ ] Postmortems têm campo para "usuário achou antes" e ação de novo SLI.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| SLI definido a partir das métricas que já existem, sem jornada | Voltar às jornadas críticas e derivar a especificação |
| Dezenas de SLIs por serviço, ninguém sabe quais importam | Reduzir a poucos por jornada |
| Latência da média ou de percentil pré-agregado entre instâncias | Proporção de requisições abaixo do limite |
| Disponibilidade medida só no servidor, usuários reclamam de falha que o gráfico não mostra | Medir na borda, no cliente ou com sonda; acrescentar medida de transação |
| Erro do cliente excluído de forma ampla e uma regressão de validação passa despercebida | Excluir só erros comprovadamente do chamador e vigiar a taxa de rejeição |
| Robôs ou varreduras derrubam o SLI e disparam incidente falso | Identificar e excluir do denominador; manter alerta separado de abuso |
| Tráfego em lote junto do interativo, SLI oscila sem relação com usuários | Separar rota ou rótulo; relatar por categoria |
| Cliente com repetição agressiva de tentativas distorce a razão | Contar por usuário ou deduplicar por chave de requisição |
| Pipeline monitorado só por disponibilidade do job | Acrescentar frescor, corretude e cobertura |
| Armazenamento medido pelo tamanho total de dados e não pelo dado que o usuário lê | Medir durabilidade sobre o conjunto relevante com verificação de leitura |
| SLI alto durante incidente conhecido | Reabrir a definição: ponto de medição, exclusões ou unidade |
| Usuários reclamam e o SLI estável nunca vira ação | Tratar como lacuna de monitoramento; novo SLI ou limite mais apertado |
| Reclamações de suporte usadas como indicador de alerta | Usar só para calibrar; alertar pelo SLI |
| SLI de jornada multietapa medido só por etapa | Medir a transação inteira e composição das etapas |
| SLI de infraestrutura (CPU, fila) apresentado como SLI | Rebaixar a sinal de diagnóstico |
| SLI nunca revisado depois da criação | Ciclo de revisão contra incidentes a cada poucos meses |

## Exemplo agnóstico

Serviço de pedidos com duas jornadas críticas: "consultar catálogo" (requisição-resposta) e "confirmar pagamento" (transação de várias etapas). Um pipeline noturno alimenta o catálogo.

```
# Especificação (linguagem de usuário)
SLI-disponibilidade-catalogo:
  proporção de consultas válidas ao catálogo que recebem resposta bem-sucedida
SLI-latencia-catalogo:
  proporção de consultas válidas atendidas em menos de 300 ms
  (limite secundário: 99% em menos de 1000 ms)
SLI-sucesso-pagamento:
  proporção de tentativas válidas de pagamento que concluem a jornada
SLI-frescor-catalogo:
  proporção do catálogo (ponderada por acessos) atualizada nas últimas 6 h

# Implementação (como medir)
ponto_de_medicao: borda (balanceador) para catálogo; evento de transação para pagamento
unidade: requisição; pagamento contado por usuário e tentativa deduplicada por chave
# sonda fora daqui: se for fonte (baixo tráfego), tem SLI próprio, com a mesma forma bom/válido
valido(evento) :=
    evento.origem NOT IN (robo_conhecido, teste_interno, sonda_sintetica)
    AND NOT evento.erro_do_cliente        # malformado, credencial inválida do chamador
    AND evento.categoria = "interativo"   # lote medido em SLI separado

bom_disponibilidade(evento) := valido(evento) AND evento.resultado = "sucesso"
bom_latencia(evento)        := valido(evento) AND evento.duracao_ms < 300

# Erros causados pelo próprio serviço NÃO são excluídos:
#   rejeição por limite de capacidade, timeout, falha de configuração
#   contam como evento válido e ruim.

SLI = contar(bom) / contar(valido)      # 0.0 .. 1.0 por janela de agregação
      # contar(valido) == 0 ou ausente -> SLI indefinido (nunca 100%); tratar como ausência de dados

# Frescor ponderado por acesso
frescor = soma(acessos(item) onde idade(item) <= 6h) / soma(acessos(item))

# Validação (mensal)
para cada incidente I com dor registrada (suporte, abandono, postmortem):
    esperado: SLI cai no intervalo [I.inicio_visivel, I.fim]
    se SLI não cai: registrar lacuna, abrir ação de novo SLI ou ajuste de exclusão
    se SLI cai sem dor registrada: investigar poluição (lote, robô) ou queixa não capturada
```

## Referências

**Livros**

- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 2 "Implementing SLOs" — https://sre.google/workbook/implementing-slos/ — embasa: SLI como razão bons/válidos, especificação × implementação, menu de SLIs por tipo de sistema, jornadas críticas, pontos de medição, janelas de conformidade.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 4 "Service Level Objectives" — https://sre.google/sre-book/service-level-objectives/ — embasa: definição de SLI, SLIs típicos por sistema, agregação, percentis em vez de média, poucos indicadores, padronização.
- Hidalgo, *Implementing Service Level Objectives*, cap. 3 "Developing Meaningful Service Level Indicators" — https://www.oreilly.com/library/view/implementing-service-level/9781492076803/ch03.html — (não aberto: citado por conhecimento consolidado; o acesso ao texto foi negado, apenas o sumário e a descrição foram vistos por busca) — embasa: ênfase em medir do ponto de vista do usuário antes de qualquer SLO; regra confirmada pelas fontes abertas acima.

**Artigos/papers**

- Hauer, Hoffmann, Lunney, Ardelean, Diwan, "Meaningful Availability", NSDI 2020 — https://www.usenix.org/conference/nsdi20/presentation/hauer — embasa: disponibilidade por janela de tempo do usuário e vieses da razão de requisições (apenas o resumo foi aberto; o texto integral não foi lido, e os detalhes de ponderação por tempo do usuário vêm do resumo e de conhecimento consolidado).
- Treynor, Dahlin, Rau, Beyer, "The Calculus of Service Availability", ACM Queue 2017 — não aberto (acesso retornou 403) e por isso não citado como fonte de regra.

**Blogs**

- Hilton, Aknin, "Tune up your SLI metrics" (série CRE Life Lessons), Google Cloud Blog, 2019 — https://cloud.google.com/blog/products/management-tools/tune-up-your-sli-metrics-cre-life-lessons/ — embasa: propriedades de um bom SLI, validação contra sinais de dor, SLI poluído por lote, lacuna quando o usuário reclama e o SLI não se move, vieses servidor × cliente.
- "How to design good SLOs, according to Google SREs", Google Cloud Blog — https://cloud.google.com/blog/products/devops-sre/how-to-design-good-slos-according-to-google-sres/ — embasa: perguntas sobre jornadas críticas, latência por proporção agregável, documentar caveats e trade-offs.

**Sites/guias de referência**

- OpenSLO, especificação v1, objeto SLI — https://openslo.com/schema/v1/sli/ — embasa: formalização do SLI como razão (bons/total ou total menos ruins) ou medida de limite sobre valor bruto.
- OpenSLO, página inicial — https://openslo.com/ — embasa: SLOs como código, definição declarativa independente de plataforma.
