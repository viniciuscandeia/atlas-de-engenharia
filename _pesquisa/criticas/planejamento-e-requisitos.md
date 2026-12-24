---
assunto: planejamento-e-requisitos
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: planejamento-e-requisitos

## Achados

### A01 · média · [verificável] · `02-atributos-de-qualidade/INDICE.md` › Fora do escopo
- **Problema:** "Funções de aptidão (fitness functions) e verificação contínua: [arquitetura e estilos] e [testes e qualidade]". O dono do tema é `decisoes-e-documentacao` (`assuntos.json`, escopo do assunto 18) e o tópico existe em `decisoes-e-documentacao/09-fitness-functions.md`. Em `arquitetura-e-estilos` o termo só aparece de passagem em `07-monolito-modular.md`.
- **Consequência:** o agente abre dois assuntos que não tratam o tema e não chega ao tópico que diz como verificar o atributo continuamente, que é a regra 10 de `02/01` ("é preciso verificação contínua").
- **Correção:** trocar a linha por "Funções de aptidão (fitness functions) e verificação contínua: [decisões e documentação](../../decisoes-e-documentacao/09-fitness-functions.md)".
- **Fonte:** não se aplica (comparação entre arquivos do repositório).
- **Destino:** aplicado: linha aponta para `decisoes-e-documentacao/09-fitness-functions.md`.

### A02 · baixa · [verificável] · `02-atributos-de-qualidade/02-atributos-de-execucao.md` › Confiabilidade, tolerância a falhas e recuperabilidade
- **Problema:** "Um sistema que cai por 1 s a cada minuto e volta em 1 s tem alta disponibilidade e baixa confiabilidade". 1 s parado a cada 60 s dá 59/60 = 98,3% de disponibilidade, abaixo da primeira linha (99%) da tabela do mesmo arquivo: são cerca de 6 dias parados por ano.
- **Consequência:** o exemplo ensina a distinção com um número que contradiz a tabela ao lado; quem refaz a conta conclui que 98% é "alta disponibilidade".
- **Correção:** "Um sistema que cai por 1 ms a cada hora tem disponibilidade acima de 99,9999% e, mesmo assim, baixa confiabilidade para uma sessão que dura horas: toda sessão longa é interrompida."
- **Fonte:** não se aplica (aritmética: 1/60 = 1,67% de indisponibilidade; 1 ms/3.600 s = 0,00003%).
- **Destino:** aplicado: exemplo trocado por 1 ms a cada hora (1/3.600.000 de parada = 99,99997%, acima de 99,9999%).

### A03 · baixa · [verificável] · `02-atributos-de-qualidade/02-atributos-de-execucao.md` › Regras (11) e `04-conflitos-e-reforcos-entre-atributos.md` › Mapa de conflitos
- **Problema:** "EVITAR perseguir nove noves" e "Requisito de 'nove noves'". Nove noves é 99,9999999% (cerca de 30 ms por ano), nível que nenhum sistema declara; a expressão corrente para o excesso é "cinco noves", e a regra quer dizer "mais um nove".
- **Consequência:** lida ao pé da letra, a regra só proíbe um alvo absurdo e deixa passar o caso real (pedir 99,99% ou 99,999% sem custo declarado).
- **Correção:** "EVITAR pedir um nove a mais sem o custo da indisponibilidade e o custo de atendê-lo declarados"; na tabela de conflitos, "Requisito de mais noves que o custo da parada justifica".
- **Fonte:** não se aplica.
- **Destino:** aplicado: "um nove a mais sem declarar o custo" na regra 11 de 02/02 e "mais noves do que o custo da parada justifica" em 02/04.

### A04 · média · [verificável] · `01-fundamentos-de-requisitos.md` › Regras (8) e Decisões; `02-atributos-de-qualidade/05-selecao-dos-atributos-prioritarios.md` › Regras (5, 12); `INDICE.md` › regra-núcleo 2
- **Problema:** o tópico 01 manda "limitar os drivers a um conjunto pequeno (da ordem de uma dezena)" e só age quando "Há mais de ~10 ASRs 'críticos'"; o 02/05 e a regra-núcleo 2 mandam "três a cinco drivers (teto informal sete)" e "EVITAR declarar mais de cinco atributos como 'críticos'". A mesma palavra (driver) tem dois limites. A fonte do 01 fala de uma dezena de **cenários** de qualidade, não de atributos nem de drivers.
- **Consequência:** quem lê só o 01 aceita dez atributos prioritários, justo o antipadrão que o 02/05 condena ("Lista de dez atributos todos 'alta prioridade'").
- **Correção:** no 01, regra 8: "limitar a 3 a 5 atributos de qualidade prioritários (teto 7), detalhados em cerca de uma dezena de cenários; ver 02/05"; na linha de Decisões: "Há mais de 5 atributos ou mais de ~10 cenários marcados como críticos".
- **Fonte:** não se aplica (contradição interna). O vizinho `construcao-do-zero/02-requisitos-e-atributos-de-qualidade.md` trabalha com "três a cinco cenários de qualidade", alinhado ao 02/05 e não ao 01.
- **Destino:** aplicado: no 01, três a cinco atributos de qualidade prioritários (teto sete) em cerca de uma dezena de cenários, na regra 8 e em Decisões. O teto ficou nos atributos, não em "drivers", que no 01 inclui também propósito, funcionalidade e restrições. 02/05 e INDICE já estavam certos.

### A05 · baixa · [verificável] · `01-fundamentos-de-requisitos.md` › Exemplo agnóstico 2
- **Problema:** o resultado rotula como "**Qualidade**" a frase "somente usuários com perfil de auditoria acessam relatórios de movimentação; todo acesso gera trilha com usuário, data e relatório". A regra 1 do tópico manda aplicar as perguntas na ordem e parar na primeira afirmativa, e a primeira ("especifica comportamento, dado, entrada ou reação?") é afirmativa aqui. A frase também junta duas exigências (controle de acesso e trilha), contra a regra 5 e o item de revisão "procurar 'e', 'ou', 'mas'".
- **Consequência:** o exemplo desmente o procedimento que acabou de ensinar; o leitor não sabe se classifica pela pergunta ou pela preocupação de origem.
- **Correção:** dividir em dois requisitos e declarar tipo e representação como pede a regra 16: "tipo: qualidade específica (segurança); representação: operacional", com uma linha dizendo que a pergunta 1 se aplica à preocupação que motivou o requisito, não à redação.
- **Fonte:** Glinz, RE 2007 (https://files.ifi.uzh.ch/rerg/amadeus/publications/papers/RE07_Glinz.pdf): não abriu nesta sessão (tempo esgotado); registrado como incoerência interna, não como erro de leitura da fonte.
- **Destino:** aplicado: exemplo dividido em dois requisitos com tipo e representação; Conceitos e Decisões do 01 dizem que as perguntas se aplicam à preocupação de origem, não à redação. Corrigido por coerência interna: o artigo de Glinz continuou sem responder.

### A06 · alta · [verificável] · `02-atributos-de-qualidade/01-modelos-de-qualidade-e-classificacoes.md` › Modelo 1 (qualidade em uso); `02-atributos-de-qualidade/INDICE.md` › Respostas às perguntas-chave
- **Problema:** "Modelo de qualidade em uso (conceito do mesmo conjunto de normas): ... (eficácia, eficiência, satisfação, ausência de risco, cobertura de contexto)" e, no índice, "9 características e subcaracterísticas (edição 2023), mais o modelo de qualidade em uso". As cinco características são as da edição de 2011. Na revisão de 2023 a 25010 ficou só com a qualidade do produto, e a qualidade em uso passou para a ISO/IEC 25019:2023, com três características. O próprio tópico marca o trecho como "não aberto".
- **Consequência:** quem mapeia requisitos para a norma vigente (auditoria, contrato) cita um modelo que a edição de 2023 da 25010 não contém e uma lista que a 25019 não tem.
- **Correção:** "A qualidade em uso saiu da 25010 na revisão de 2023 e está na ISO/IEC 25019:2023, com três características (beneficialness, freedom from risk, acceptability). A lista de cinco (eficácia, eficiência, satisfação, ausência de risco, cobertura de contexto) é a da 25010:2011." Ajustar a linha do `02/INDICE.md` para "mais o modelo de qualidade em uso, hoje na ISO/IEC 25019".
- **Fonte:** https://www.iso.org/standard/78177.html (ISO/IEC 25019:2023, publicada em novembro de 2023: "quality-in-use model composed of three characteristics"). Os nomes das três não aparecem na página da ISO; constam em https://quality.arc42.org/standards/iso-25019 (fonte secundária, aberta): Beneficialness, Freedom from Risk, Acceptability.
- **Destino:** aplicado: 02/01 e 02/INDICE trazem a ISO/IEC 25019:2023 com três características. Número e data (24/11/2023) conferidos no resumo oficial em https://webstore.iec.ch/en/publication/90105; nomes (beneficialness, freedom from risk, acceptability) em https://quality.arc42.org/standards/iso-25019, fonte secundária que reproduz a numeração 3.2.1 a 3.2.3 da norma. iso.org devolveu 403. A lista de cinco da 25010:2011 segue marcada como não aberta.

### A07 · baixa · [verificável] · `04-analise-de-trade-offs.md` › Decisões, "Como comparar"
- **Problema:** "Se o ranking inverte com pequena mudança de peso, a decisão não é sensível aos números: decida por restrição ou reversibilidade". Está invertido: ranking que inverte com pouco peso é ranking **sensível** aos pesos. O exemplo 1 do mesmo tópico conclui o certo ("a decisão NÃO deve ser tomada pela matriz").
- **Consequência:** leitura literal leva a confiar na matriz justo quando ela não discrimina.
- **Correção:** "Se o ranking inverte com pequena mudança de peso, a matriz não discrimina as alternativas: decida por restrição, reversibilidade ou pelo atributo que o negócio aceita perder."
- **Fonte:** não se aplica.
- **Destino:** aplicado: "a matriz não discrimina as alternativas: decida por restrição, por reversibilidade ou pelo atributo que o negócio aceita perder".

### A08 · baixa · [julgamento] · `04-analise-de-trade-offs.md` › Exemplo agnóstico 2
- **Problema:** "custo_esperado_flex = custo_flexivel = 150": o exemplo supõe custo zero para exercer a opção na alternativa flexível, sem dizer. A regra 11 e o conceito de opção do mesmo tópico falam em custo de troca "previsível", não nulo.
- **Consequência:** o ponto de equilíbrio (p = 0,20) fica otimista a favor da flexibilidade; com troca de 50 na alternativa flexível ele sobe para 0,25.
- **Correção:** acrescentar `custo_troca_flex` ao exemplo e a fórmula geral `p = (custo_flexivel - custo_base) / (custo_troca_depois - custo_troca_flex)`, ou declarar a premissa "troca na alternativa flexível custa ~0".
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: premissa `custo_troca_flex = 0` declarada e fórmula geral escrita. Contas: 50/250 = 0,20; com troca de 50, 50/200 = 0,25.

### A09 · média · [verificável] · `05-riscos-premissas-e-incertezas.md` › Exemplo agnóstico, pseudocódigo "parar de planejar e construir"
- **Problema:** o laço `repita por no máximo ORCAMENTO_TEMPO_DE_REDUCAO` sai por dois caminhos (risco do topo abaixo do não técnico, ou orçamento esgotado) e os dois caem em `registrar_argumento_de_parada(...)` e `iniciar_construcao_com_monitoramento(...)`. Quando o orçamento acaba com o risco do topo ainda acima do limiar, o pseudocódigo começa a construir. A regra 46 diz que o estouro é "sinal (o risco é maior do que se pensava, ou o time está em paralisia de análise)" e a tabela de Decisões diz "Risco ainda alto após o ciclo: mais um ciclo de redução".
- **Consequência:** um agente que executa o pseudocódigo compromete arquitetura e prazo com o risco principal em aberto, sem escalar a decisão.
- **Correção:** depois do laço, acrescentar: `se exposicao(riscos.topo) >= exposicao_nao_tecnica: escalar_ao_dono(riscos.topo)  # opções: pagar mais um ciclo com novo orçamento, mudar de abordagem, reduzir escopo ou aceitar o risco por escrito` e só então registrar o argumento e iniciar a construção.
- **Fonte:** não se aplica (execução passo a passo do pseudocódigo contra as regras 44 a 46 do mesmo tópico).
- **Destino:** aplicado: o orçamento esgotado agora escala ao dono dentro do laço. A correção sugerida (só acrescentar a chamada depois do laço) ainda caía em iniciar a construção. Percurso: risco abaixo do limiar, constrói; esgotado e aceito por escrito, constrói; esgotado e novo ciclo ou nova abordagem, volta com orçamento; esgotado e escopo reduzido, prioriza de novo e, se o risco seguir alto, escala outra vez; encerrar, não constrói.

### A10 · baixa · [verificável] · `05-riscos-premissas-e-incertezas.md` › Exemplo agnóstico, ficha de spike S-03
- **Problema:** a pergunta do spike é "a biblioteca X processa o arquivo de 2 GB do cliente em menos de 10 min com 4 GB de memória?", mas o campo diz "Risco/premissa atacado: R-07, P-02". R-07 é latência da emissão fiscal em pico e P-02 é a vazão de 50 requisições/s do serviço externo: o spike não responde a nenhum dos dois.
- **Consequência:** o exemplo ensina o contrário da regra 27 (spike formulado a partir do risco que ataca); copiado como modelo, legitima spike sem ligação com o registro de riscos.
- **Correção:** trocar a pergunta por uma que ataque P-02, por exemplo "o serviço externo de emissão sustenta 50 requisições/s por 10 min com erro < 1% no ambiente de homologação?", ou criar um risco próprio (R-09, importação de arquivo grande) e referenciá-lo.
- **Fonte:** não se aplica.
- **Destino:** aplicado: pergunta, prazo (2 dias), critério e decisões do spike S-03 alinhados à premissa P-02.

### A11 · baixa · [verificável] · `07-subdominios-e-destilacao-do-dominio.md` › Exemplo agnóstico (registro e `verificar_registro`)
- **Problema:** o verificador do exemplo emite "alerta se algum s nao tem gatilho_de_revisao e tipo != GENERICO", e o registro logo acima traz `gestao_da_frota` (núcleo) sem `gatilho_de_revisao` (e sem `volatilidade`, um dos quatro critérios da regra 2). O exemplo reprova no próprio teste. Além disso `classificar` só trata os valores `alta` e `baixa`, enquanto o registro usa `media_resolvida`, e devolve SUPORTE para "diferenciação baixa, complexidade alta, sem produto maduro", caso que a tabela de leitura do gráfico chama de genérico.
- **Consequência:** quem usa o registro como gabarito herda um núcleo sem gatilho de reclassificação, justamente o tipo que a regra 9 manda rever; quem implementa `classificar` obtém resultado diferente da tabela.
- **Correção:** acrescentar `volatilidade: alta` e `gatilho_de_revisao` a `gestao_da_frota`; em `classificar`, tratar o caso "diferenciação baixa e complexidade alta" como `INVESTIGAR` (comprar se houver produto; senão, é custo de suporte caro a registrar como risco) e declarar que os valores aceitos são alta, média e baixa.
- **Fonte:** não se aplica (execução do pseudocódigo sobre o registro do exemplo).
- **Destino:** aplicado: `volatilidade`, `produto_maduro` e gatilho preenchidos; valores aceitos declarados. Percurso: roteirização e frota = núcleo; faturamento = suporte; contas e atendimento = genérico; nenhum alerta. Não adotado o retorno INVESTIGAR para diferenciação baixa com complexidade alta sem produto: a tabela de Decisões já manda tratar como suporte; alinhei a leitura do gráfico a ela.

### A12 · baixa · [verificável] · `08-bounded-contexts.md` (regra 9, Decisões, canvas, checklist) e `09`/`07`/`INDICE.md`
- **Problema:** o tópico 08 chama o tipo de subdomínio de "central" ("subdomínios centrais", "Central, suporte, genérico", "domínio central"); o 07, que é o dono do conceito, e a regra-núcleo 7 do INDICE usam "núcleo". O tópico 06 do mesmo assunto exige um termo canônico por conceito.
- **Consequência:** busca por "núcleo" não acha as regras do 08 sobre como fatiar contextos no núcleo, e o leitor pode supor duas classificações diferentes.
- **Correção:** padronizar em "núcleo (core)" no 08 e nos demais tópicos; manter "central" só como sinônimo rejeitado. O vizinho `decisoes-e-documentacao/17-construir-comprar-ou-adotar.md` usa "subdomínio central" e "diferencial" para o mesmo conceito; alinhar na mesma passada.
- **Fonte:** não se aplica.
- **Destino:** aplicado; termo canônico "núcleo" ("subdomínio núcleo", core), com "central" e "diferencial" como sinônimos rejeitados, registrado no 07 e usado no 08. O mesmo termo entrou em decisoes-e-documentacao/17, design-de-codigo/26, integracao-e-legado/04, componentes-comuns-de-produto/01, sociotecnico/10, construcao-do-zero/04 e na lição do site sobre fronteiras do domínio.

### A13 · alta · [verificável] · `09-context-mapping.md` › Regras (18)
- **Problema:** "DEVERIA declarar o upstream como cliente do downstream, em customer/supplier". Os papéis estão trocados: em customer/supplier o **downstream é o cliente** e o upstream é o fornecedor. A tabela de padrões do mesmo tópico diz o certo ("as prioridades do downstream entram no planejamento do upstream").
- **Consequência:** lida como regra, inverte quem prioriza para quem: o time que depende passa a atender pedidos do time de que depende, e os testes de aceitação conjuntos perdem o sentido (são os testes do downstream que rodam na integração do upstream).
- **Correção:** "DEVERIA, em customer/supplier, tratar o downstream como cliente do upstream: os requisitos do downstream são negociados e orçados no planejamento do upstream, e testes de aceitação escritos em conjunto rodam na integração contínua do upstream."
- **Fonte:** Evans, DDD Reference, "Customer/Supplier Development" (https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf): "Agile teams can make the downstream team play the customer role to the upstream team".
- **Destino:** aplicado: regra 18 trata o downstream como cliente e o upstream como fornecedor. Conferido no PDF da DDD Reference, seção Customer/Supplier Development ("make the downstream team play the customer role to the upstream team"). A tabela de padrões já estava certa.

### A14 · média · [verificável] · `09-context-mapping.md` › Decisões, "Quem é upstream"
- **Problema:** na tabela, à pergunta "A falha do outro contexto impede este de entregar?" a resposta "sim" leva a "Há dependência mútua: considere partnership". Depender do outro para entregar é a definição de **downstream**, não de dependência mútua. O próprio tópico define "mutuamente dependentes" como "as entregas de ambos só funcionam juntas" e diz que "o upstream pode ter sucesso independentemente do destino do downstream".
- **Consequência:** um downstream comum (que depende de um upstream indiferente) é levado a declarar partnership, padrão que a regra 20 manda evitar sem colaboração real, em vez de conformist, ACL ou customer/supplier.
- **Correção:** dividir a linha em duas: "A falha do outro impede este de entregar, e o outro entrega sem este? Este é downstream: escolha customer/supplier, conformist ou ACL conforme o poder" e "A falha de qualquer um dos dois impede o outro de entregar? Dependência mútua: considere partnership, se houver cadência comum".
- **Fonte:** não se aplica (contradição com as definições do mesmo arquivo).
- **Destino:** aplicado: linha dividida em duas (downstream comum e dependência mútua).

### A15 · baixa · [verificável] · `09-context-mapping.md` › Exemplo agnóstico 1 e 2
- **Problema:** o pseudocódigo de leitura de risco não reproduz os riscos do registro acima dele. R1 (downstream conformista, voz consultiva, upstream de outro time) soma 2 e está marcado "baixo"; R3 (ACL, sem voz, fornecedor externo) soma os mesmos 2 e está marcado "alto". O pseudocódigo trata "sem voz" e "consultiva" como iguais e só pontua instabilidade do upstream quando o downstream é conformista, embora o risco de R3 seja justamente "mudança do fornecedor sem aviso".
- **Consequência:** aplicado a um mapa real, o pseudocódigo classifica igual uma integração estável e uma dependência de fornecedor sem aviso prévio.
- **Correção:** pontuar `sem_voz` acima de `consultiva`, somar instabilidade do upstream com qualquer padrão do downstream (a ACL reduz o custo da mudança, não a probabilidade) e subtrair quando o upstream oferece OHS com linguagem publicada versionada; conferir que os seis riscos do registro saem do cálculo.
- **Fonte:** não se aplica (execução do pseudocódigo sobre o registro do exemplo).
- **Destino:** aplicado: pontuação e limiares refeitos (até 1 baixo, 2 ou 3 médio, 4 ou mais alto) e campos que faltavam no registro; influência informal pontua como voz consultiva. Percurso: R1 = 0 baixo; R2 = 2 médio; R3 = 4 alto; R4 = 4 alto; R5 = 0 baixo; R6 aceito. Todos iguais ao registro.

### A16 · baixa · [verificável] · `10-event-storming.md` › Exemplo agnóstico
- **Problema:** a leitura do trecho afirma "Todo comando tem disparador: ator, política ou sistema externo", mas na linha `{evt} Estoque reservado -> (cmd) Solicitar pagamento` o comando vem direto do evento, sem política nem ator. A gramática do tópico é `evento -> política -> comando` e a regra 11 usa esse critério para dar o nível de processo por fechado.
- **Consequência:** o exemplo aprova um mural que a regra 11 reprovaria; a política omitida (quando solicitar pagamento: sempre? só pré-pago?) é exatamente a decisão que o tópico chama de "detector de mentiras".
- **Correção:** `{evt} Estoque reservado -> <pol> "Sempre que o estoque for reservado, solicitar pagamento" -> (cmd) Solicitar pagamento -> ...`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: política acrescentada entre "Estoque reservado" e "Solicitar pagamento".

### A17 · baixa · [verificável] · `11-domain-storytelling-e-modelagem-colaborativa.md` › Exemplo agnóstico (event model e fluxo de mensagens)
- **Problema:** (a) o evento é `ReservaConfirmada(reservaId, equipamento, periodo, valor)` e a visão é `ReservasDoCliente(clienteId)`: o evento não carrega o cliente, e o cenário de visão usa um campo que a definição não tem (`ReservaConfirmada(R1, cliente=C1)`). O exemplo reprova na "verificação de completude" que a regra 8 torna obrigatória ("cada evento carrega os campos necessários à transição seguinte"). (b) No fluxo de mensagens, Reservas consulta Estoque (mensagem 2) e Estoque consome o evento de Reservas (mensagem 6); a frase seguinte trata a relação bidirecional como "sinal de alerta" hipotético, quando ela já está no diagrama.
- **Consequência:** o exemplo mostra como válido justamente o defeito que a técnica existe para pegar antes de codificar.
- **Correção:** (a) incluir `clienteId` no comando e no evento: `ReservaConfirmada(reservaId, clienteId, equipamento, periodo, valor)`; (b) trocar a frase por "Reservas depende da consulta de Estoque e Estoque depende do evento de Reservas: dependência nos dois sentidos; avaliar se Estoque deve reagir ao evento ou se a baixa de disponibilidade pertence a Reservas (ver 09)".
- **Fonte:** não se aplica.
- **Destino:** aplicado: `clienteId` no comando SolicitarReserva e no evento, com a origem dos campos (ReservaSolicitada); mesma assinatura do evento no fluxo de mensagens, onde também faltava `equipamento`; dependência nos dois sentidos dita como fato.

### A18 · média · [verificável] · `12-casos-de-uso-e-especificacao-funcional.md` › Exemplo agnóstico, caso de uso "Fechar pedido"
- **Problema:** seguindo as extensões passo a passo, o estado final contradiz as garantias do próprio caso de uso. (a) Em 6a, "Sistema libera a reserva e oferece outra forma de pagamento. Cliente informa outra: volta ao passo 6": o fluxo autoriza a cobrança e registra o pedido (passo 7) com o estoque já liberado, violando a garantia de sucesso "pedido registrado, estoque reservado, cobrança autorizada". (b) Em 3a, o caso termina no passo 3 com "pedido pendente; estoque reservado", mas a reserva só acontece no passo 4. (c) Em 3a o pedido aprovado depois nunca passa pelos passos 5 a 7 (pagamento), e nenhuma extensão ou caso de uso referenciado diz como ele é cobrado.
- **Consequência:** é o exemplo que o tópico oferece como "contrato de tratamento de exceção" (regras 6 e 8) para um fluxo com dinheiro e estoque; copiado, produz pedido cobrado sem estoque.
- **Correção:** 6a1: "Sistema mantém a reserva e oferece outra forma de pagamento"; 6a2: "Cliente informa outra: volta ao passo 6. Desiste: sistema libera a reserva; falha". 3a: mover a extensão para depois da reserva (4b) ou escrever "3a1. Sistema reserva o estoque (passo 4), registra o pedido como pendente e notifica o aprovador"; acrescentar "a cobrança ocorre no caso de uso 'Aprovar pedido pendente'".
- **Fonte:** não se aplica (execução do fluxo contra as garantias declaradas).
- **Destino:** aplicado: percurso de cada extensão contra as garantias. 3a reserva antes de ficar pendente e nomeia onde ocorre a cobrança; 6a mantém a reserva até desistência ou prazo; 6b registra o pedido pendente em vez de "manter" um pedido que ainda não existia. O percurso revelou dois finais sem dono, cobertos por 5a (desistência com estoque reservado) e 7a (registro falha depois da autorização). Fatia 3 atualizada.

### A19 · baixa · [verificável] · `13-historias-de-usuario-e-fatiamento.md` › Exemplo agnóstico (itens 2, 3 e 4)
- **Problema:** a história da fatia 1 é restrita a "estoque fixo" e a divisão "manual versus automático" diz que o estoque é "planilha atualizada à mão na fatia 1", mas a confirmação da mesma história exige "pedido 'confirmado', estoque -1" e "estoque inalterado" na recusa. A confirmação testa a baixa automática de estoque que a restrição deliberada deixou de fora.
- **Consequência:** o exemplo de "restrição deliberada e visível" (regra 6) tem critério de confirmação que contradiz a restrição; quem copia o modelo não sabe se a baixa está ou não na fatia.
- **Correção:** ou tirar o estoque da confirmação ("pedido 'confirmado'; estoque não é alterado pelo sistema nesta fatia") e listar "baixa automática de estoque" em "Fora desta fatia", ou remover "estoque fixo" e a linha do corte manual.
- **Fonte:** não se aplica.
- **Destino:** aplicado: o sistema não altera o estoque na fatia 1; baixa automática listada em "Fora desta fatia".

### A20 · baixa · [verificável] · `14-criterios-de-aceite-e-bdd.md` › Exemplo agnóstico
- **Problema:** dois exemplos descumprem as regras 4, 5 e 8 do próprio tópico. (a) Regra 3 ("o limite vale por região") tem um único exemplo sem valor algum ("O de região sem limite definido: usa o padrão global"), e nenhum exemplo da regra em si (duas regiões com limites diferentes). (b) O cenário de carga diz "500 consultas simultâneas por segundo", que mistura concorrência com vazão, e encadeia três resultados (p95, taxa de erro, CPU) sendo o terceiro uma métrica interna, contra a regra 10 (Então observável por quem usa).
- **Consequência:** o modelo de critério "binário com valores concretos" inclui um critério que não é binário e um cuja carga admite duas leituras (500 req/s ou 500 usuários concorrentes).
- **Correção:** (a) "região Sul com limite 150,00, subtotal 120,00: frete cobrado; região sem limite próprio, padrão global 100,00, subtotal 120,00: frete 0,00"; (b) "Quando 500 consultas por segundo são enviadas por 30 minutos" e mover o limite de CPU para um alerta de capacidade, fora do critério de aceite.
- **Fonte:** não se aplica.
- **Destino:** aplicado: dois exemplos com valores na regra 3; carga como vazão (500 consultas por segundo); limite de CPU fora do critério de aceite.

### A21 · média · [verificável] · `17-estimativa.md` › Exemplo agnóstico 1 (três pontos)
- **Problema:** conta errada no item C. Com a=1, m=2, b=10, `E = (1 + 4×2 + 10)/6 = 19/6 = 3,17`, não 3,0. O erro se propaga: `E_total = 5,0 + 5,33 + 3,17 = 13,5` (o tópico traz 13,3) e a faixa de ~90% fica `13,5 ± 1,645 × 2,46 = 9,5 a 17,5` (o tópico traz 9,3 a 17,4). Os desvios (1,67; 1,00; 1,50; total 2,46) estão certos. Além disso, o exemplo aplica a aproximação normal a três itens, logo depois de Conceitos dizer que ela "pede dezenas de itens", sem avisar.
- **Consequência:** é o único exemplo numérico da fórmula PERT do Atlas neste assunto; quem confere o método contra o exemplo não reproduz os números, e o item escolhido (o mais assimétrico) é justamente o que mostra o efeito da cauda pessimista sobre a média.
- **Correção:** linha C com `E = 3,2`; `E_total = 5,0 + 5,3 + 3,2 = 13,5`; `faixa ~90%: 13,5 ± 1,645*2,46 -> 9,5 a 17,5 dias-pessoa`; acrescentar à ressalva: "com três itens a aproximação normal é grosseira; a faixa é ilustrativa".
- **Fonte:** fórmula do próprio tópico, conta refeita à mão; fonte externa não foi necessária nem aberta.
- **Destino:** aplicado: C = (1 + 8 + 10)/6 = 19/6 = 3,17; total = 30/6 + 32/6 + 19/6 = 81/6 = 13,5; desvio = raiz(2,78 + 1,00 + 2,25) = 2,46; 13,5 ± 4,04 = 9,46 a 17,54, ou 9,5 a 17,5. Ressalva sobre três itens acrescentada.

### A22 · baixa · [verificável] · `17-estimativa.md` › Exemplo agnóstico 2 (simulação por vazão)
- **Problema:** caminho de falha do pseudocódigo. O laço termina por `periodos < LIMITE` e a rodada grava `periodos = LIMITE` como se o trabalho tivesse terminado. Quando o crescimento de escopo amostrado iguala ou supera a vazão (a situação em que a previsão mais importa), boa parte das rodadas não converge e os percentis altos saem iguais a LIMITE, lidos como prazo.
- **Consequência:** a simulação devolve "p95 = LIMITE períodos" em vez de avisar que o backlog não esvazia; a mensagem comunicada vira um prazo que não existe.
- **Correção:** após o laço, `se faltam > 0: resultados.adicionar(NAO_TERMINA)`; ao final, `se fração(NAO_TERMINA) > 1 − confiança pedida: retornar "não converge: escopo cresce mais rápido que a vazão"`, e calcular percentis só quando a fração de rodadas concluídas cobre o percentil pedido.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: rodada não terminada entra como INFINITO e cada percentil é decidido à parte. Simulação executada: vazão acima do escopo dá números; vazão igual ou menor dá "não converge".

### A23 · média · [verificável] · `18-priorizacao-de-escopo.md` › Exemplo agnóstico 4 (pipeline de priorização)
- **Problema:** percorrendo o pseudocódigo: (a) no passo 6, `dentro = obrigatorios + prefixoQueCabe(ordem, capacidade - reservaParaHabilitadores)`: o esforço dos obrigatórios não é descontado da capacidade, então o corte aceita mais trabalho do que cabe; (b) a reserva para habilitadores é subtraída, mas os habilitadores continuam em `candidatos` disputando a capacidade não reservada, e a reserva nunca é usada (a regra 31 manda o contrário); (c) `scoreEfetivo` só é atribuído a itens com dependentes, e o passo 5 ordena todos por ele; (d) no passo 3, `i.score = subirNaFila(...)` atribui uma posição a um quociente.
- **Consequência:** o exemplo é o roteiro completo de corte e ordem do tópico; seguido à letra, estoura a capacidade exatamente pelo tamanho dos itens inegociáveis e deixa a reserva de capacidade ociosa.
- **Correção:** passo 6: `livre = capacidade - soma(o.duracao para o em obrigatorios)`; `dentro_hab = prefixoQueCabe(ordem filtrada por habilitadores e NFRs, reserva)`; `dentro = obrigatorios + dentro_hab + prefixoQueCabe(ordem - dentro_hab, livre - reserva)`; `se livre < 0: escalar (os inegociáveis não cabem)`. Passo 4: iniciar `i.scoreEfetivo = i.score` para todos. Passo 3: trocar por `i.ajuste = +2 ciclos | -n | +1 ciclo` aplicado na ordenação.
- **Fonte:** não se aplica (execução do pseudocódigo contra as regras 4 e 31).
- **Destino:** aplicado: obrigatórios descontados da capacidade, reserva usada pelos técnicos, `scoreEfetivo` iniciado para todos e ajuste em posições. A duração passou a ser calculada também para os obrigatórios, e a sobra da reserva volta à fila. Percurso executado com capacidade 20 e reserva 4: o novo corte ocupa 18; o antigo ocupava 21. Obrigatórios acima da capacidade: escala.

### A24 · baixa · [verificável] · `19-roadmap-incremental.md` › Exemplo agnóstico
- **Problema:** quatro incoerências internas no roadmap de exemplo. (a) O critério de saída de I1 "cenário de carga base executado (ver CEN-01)" é atividade, não evidência, contra a regra 8 do próprio tópico. (b) T1 se justifica com "teste de carga em I1 mostrou saturação em 2x" e, na linha seguinte, `depende_de: [resultado do teste de carga de I1]`, com I1 ainda em andamento: o resultado é citado como fato e como pendência. (c) `release_plan I1..I3`: I3 não existe no roadmap. (d) `folga_desconhecido: 20%` é declarada e não entra no cálculo das bandas (`entra: total <= 8 * 6`), contra a regra 13.
- **Consequência:** o modelo de marco "por evidência" traz um critério por atividade, e o de bandas com folga não mostra onde a folga é aplicada.
- **Correção:** (a) "CEN-01 aprovado: carga base com p95 <= 800 ms"; (b) `justificativa: "O2 exige 5x; entra em Agora se o teste de carga de I1 mostrar saturação abaixo de 5x"`; (c) `release_plan I1..I2 + T1`; (d) `entra: itens cujo total * 1,2 <= 8 * 6` (48 pontos comportam 40 de escopo conhecido), `pode_entrar: total * 1,2 entre 48 e 72`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: (a) CEN-01 aprovado; (b) justificativa condicional; (c) plano de I1, I2 e T1; (d) folga no cálculo: 48/1,2 = 40 e 72/1,2 = 60 pontos.

### A25 · baixa · [verificável] · `12-casos-de-uso-e-especificacao-funcional.md` › Conceitos, EARS
- **Problema:** "Seis padrões, cada um marcado por uma palavra-chave". O padrão ubíquo não tem palavra-chave (a própria tabela do tópico mostra a sintaxe sem nenhuma), e o complexo é combinação das palavras dos outros. São quatro palavras-chave (Enquanto, Quando, Onde, Se/Então) para seis padrões.
- **Consequência:** pequena: quem classifica requisitos pela palavra-chave não reconhece o ubíquo como padrão EARS.
- **Correção:** "Seis padrões: o ubíquo não tem palavra-chave; estado, evento, opcional e indesejado têm uma cada; o complexo combina as anteriores."
- **Fonte:** https://alistairmavin.com/ears/ ("Ubiquitous requirements are always active (so there is no EARS keyword)").
- **Destino:** aplicado: ubíquo sem palavra-chave; conferido em https://alistairmavin.com/ears/.

## Cobertura
| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A04 |
| 01-fundamentos-de-requisitos | sim | A04, A05 |
| 02/INDICE | sim | A01, A06 |
| 02/01-modelos-de-qualidade-e-classificacoes | sim | A06 |
| 02/02-atributos-de-execucao | sim | A02, A03 |
| 02/03-atributos-de-evolucao-e-operacao | sim | sem achados |
| 02/04-conflitos-e-reforcos-entre-atributos | sim | A03 |
| 02/05-selecao-dos-atributos-prioritarios | sim | A04 |
| 03-cenarios-de-atributos-de-qualidade | sim | sem achados |
| 04-analise-de-trade-offs | sim | A07, A08 |
| 05-riscos-premissas-e-incertezas | sim | A09, A10 |
| 06-linguagem-ubiqua | sim | sem achados |
| 07-subdominios-e-destilacao-do-dominio | sim | A11 |
| 08-bounded-contexts | sim | A12 |
| 09-context-mapping | sim | A13, A14, A15 |
| 10-event-storming | sim | A16 |
| 11-domain-storytelling-e-modelagem-colaborativa | sim | A17 |
| 12-casos-de-uso-e-especificacao-funcional | sim | A18, A25 |
| 13-historias-de-usuario-e-fatiamento | sim | A19 |
| 14-criterios-de-aceite-e-bdd | sim | A20 |
| 15-mvp-produto-minimo-viavel | sim | sem achados |
| 16-arquitetura-minima-viavel | sim | sem achados |
| 17-estimativa | sim | A21, A22 |
| 18-priorizacao-de-escopo | sim | A23 |
| 19-roadmap-incremental | sim | A24 |

## Temas ausentes do Atlas

Busca feita em `assuntos/` antes de listar; só entram temas sem tópico próprio.

- **Identificação e mapeamento de partes interessadas.** Nenhum tópico diz como descobrir quem precisa ser ouvido, nem como tratar interesse e poder de cada parte (buscas por "mapeamento de stakeholders", "análise de stakeholders", "poder × interesse" e "identificação de partes interessadas" não retornam tópico de requisitos; "RACI" só aparece em custo e em decomposição de serviços). Os tópicos 01, 02/05, 03 e 12 pressupõem a lista de interessados pronta.
- **Elicitação fora de oficina.** O assunto cobre bem as oficinas (QAW, event storming, domain storytelling, example mapping), mas não há orientação sobre entrevista com especialista, observação do trabalho, análise de documentos e de sistema legado como fontes de requisito ("elicitação" só aparece em modelagem de ameaças e, com outro sentido, em estimativa). A pesquisa com usuários de `produto-ux-e-processo` cobre o lado de produto, não o de regra de negócio e restrição.
- **Controle de mudança de requisitos depois de acordados.** Os tópicos 18 e 19 tratam de repriorizar e replanejar, mas não há regra sobre como registrar, avaliar impacto e aprovar a mudança de um requisito já comprometido, nem sobre rastrear requisito até teste e decisão ("rastreabilidade de requisitos" aparece só de passagem; "controle de mudança de escopo" e "aumento de escopo" não aparecem). Pesa em contrato de escopo fixo e em domínio regulado, casos que o tópico 12 cita.

## Veredito

Assunto de boa qualidade: conceitos, autoria e números conferidos nas fontes sustentam por inteiro 17 das 21 afirmações conferidas (duas em parte, uma não, uma fonte não abriu), a ISO/IEC 25010:2023 está certa no modelo de produto, e as contas de matriz ponderada, CBAM, custo do atraso, RICE e pesos relativos fecham. Os tópicos 02/03, 03, 06, 15 e 16 saem sem achados. Os problemas se concentram nos exemplos e pseudocódigos, que em vários tópicos não passam nas regras do próprio tópico.

Os três problemas mais importantes:

1. **A13 e A14 (context mapping, A13 alta):** a regra 18 inverte cliente e fornecedor em customer/supplier, e a tabela de decisão manda considerar partnership para o que é simples dependência de downstream.
2. **A18 e A23 (exemplos que decidem errado):** o caso de uso "Fechar pedido" cobra com estoque já liberado, e o pipeline de priorização não desconta os itens obrigatórios da capacidade.
3. **A06 (alta), A04 e A21 (norma e números):** qualidade em uso ainda descrita pela edição de 2011 (hoje ISO/IEC 25019:2023, três características), teto de drivers divergente entre o tópico 01 e o 02/05 (dezena contra 3 a 5), e conta errada no exemplo de três pontos.

Vizinhos conferidos por busca (construcao-do-zero, decisoes-e-documentacao, produto-ux-e-processo, arquitetura-e-estilos): nenhuma contradição de regra; só a divergência de termo registrada em A12 e o alinhamento registrado em A04.

## Conferência factual
| Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|
| Retrabalho consome 30% a 50% do custo e 70% a 85% dele vem de requisitos | 01 | https://learn.microsoft.com/en-us/archive/blogs/microsoft_press/review-software-requirements-third-edition | sustenta ("rework can consume 30–50% of project cost, and errors in requirements drive 70–85% of rework cost"; resenha de Robert L. Glass) |
| arc42 tem nove dimensões que se sobrepõem por desenho | 02/01 | https://quality.arc42.org/dimensions | sustenta (9 dimensões; "overlap by design and are not orthogonal") |
| ISO/IEC 25010 vigente tem 9 características; "usabilidade" virou "capacidade de interação" | 02/01 | https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 | sustenta ("nine quality characteristics"; Interaction Capability com 8 subcaracterísticas) |
| Qualidade em uso tem cinco características e pertence ao mesmo modelo | 02/01 | https://www.iso.org/standard/78177.html | não sustenta para a edição vigente (25019:2023, três características); ver A06 |
| arc42: 191 características e 37 apelidos | 02/01 | https://quality.arc42.org/ | sustenta (191 e 37 na data da consulta; número muda com o catálogo) |
| 75% de 530 requisitos "não funcionais" descrevem comportamento | 01 | https://arxiv.org/pdf/1611.08868 | sustenta ("75% of the requirements labeled as non-functional"; 530 NFRs de 11 especificações) |
| Taxonomia de Glinz e ordem das perguntas | 01 | https://files.ifi.uzh.ch/rerg/amadeus/publications/papers/RE07_Glinz.pdf | não abriu (servidor sem resposta) |
| Customer/supplier: prioridades do downstream entram no planejamento do upstream; o downstream é o cliente | 09 | https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf | sustenta a tabela de padrões e não sustenta a regra 18 ("make the downstream team play the customer role to the upstream team"); ver A13 |
| Declaração de visão com cerca de uma página; núcleo destacado com três a sete páginas; fragmentação do modelo já com três ou quatro pessoas | 07, 08 | https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf | sustenta ("about one page"; "three to seven sparse pages"; "three or four people can encounter serious problems") |
| Ponto de trade-off: propriedade que afeta mais de um atributo e é ponto de sensibilidade para mais de um; exemplo do nível de criptografia | 04 | https://www.sei.cmu.edu/documents/629/2000_005_001_13706.pdf | sustenta; a duração de "três dias" também consta ("three consecutive days") ("A tradeoff point is a property that affects more than one attribute and is a sensitivity point for more than one attribute") |
| INVEST é de Bill Wake e as seis letras são Independent, Negotiable, Valuable, Estimable, Small, Testable | 13 | https://xp123.com/invest-in-good-stories-and-smart-tasks/ | sustenta (artigo de 17/08/2003 assinado por Bill Wake) |
| Três Cs (cartão, conversa, confirmação) são de Ron Jeffries | 13 | https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/ | sustenta (artigo de 30/08/2001) |
| EARS: zero ou mais pré-condições, zero ou um gatilho, um sistema, uma ou mais respostas; padrões ubíquo, estado (While), evento (When), opcional (Where), indesejado (If/Then), complexo | 12 | https://alistairmavin.com/ears/ | sustenta em parte: regras de contagem e padrões conferem; o padrão ubíquo não tem palavra-chave ("there is no EARS keyword"), e o tópico diz "cada um marcado por uma palavra-chave"; ver A25 |
| CD3 pressupõe recurso escasso; a duração no denominador premia lotes menores; o numerador importa mais | 18 | https://blackswanfarming.com/cost-of-delay-divided-by-duration/ | sustenta |
| RICE: impacto 3/2/1/0,5/0,25; confiança 100%/80%/50%; esforço em pessoa-mês | 18 | https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/ | sustenta |
| Mapa de Wardley: quatro estágios (gênese, sob medida, produto, commodity) | 11, 07 | https://www.wardleymaps.com/glossary/evolution-stages | sustenta; atenção: o domínio citado é de terceiros e a página se anuncia "for sale" (não é o site do autor); trocar por fonte do próprio Wardley quando o tópico for revisto |
| Example mapping: história bem compreendida mapeada em cerca de 25 minutos; autoria de Matt Wynne | 14 | https://cucumber.io/blog/bdd/example-mapping-introduction/ | sustenta ("in about 25 minutes") |
| Mini-QAW: cerca de 30 requisitos de qualidade a partir de mais de 50 cenários brutos em menos de meio dia | 03 | https://re-magazine.ireb.org/articles/discover-quality-requirements-with-the-mini-qaw | sustenta ("30 quality requirements through 50+ rough scenarios in less than half a day") |
| Risco de premissa = impacto × (10 − confiança) | 05 | https://services.blog.gov.uk/2022/11/03/prioritise-the-riskiest-assumptions-in-big-problem-spaces | sustenta ("Risk score = impact × (10 - confidence)") |
| Kniberg propõe earliest testable/usable/lovable e a metáfora do skateboard | 15 | https://blog.crisp.se/2016/01/25/henrikkniberg/making-sense-of-mvp | sustenta |
| QAW: oito passos, de 5 a 30 participantes, votos iguais a 30% do número de cenários consolidados (30 cenários = 9 votos, arredondados para 10 em duas rodadas) | 03 | https://www.sei.cmu.edu/documents/716/2003_005_001_14249.pdf | sustenta ("at least 5 and no more than 30"; "votes equal to 30% of the total number of scenarios generated after consolidation"; oito passos listados) |
