---
assunto: decisoes-e-documentacao
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: decisoes-e-documentacao

## Achados

### A01 · alta · [verificável] · `16-licencas-de-codigo-aberto.md` › Conceitos (tabela de famílias), Exemplo agnóstico
- **Problema:** o tópico manda "registrar a licença por identificador padronizado (identificadores SPDX)" (regra 2) e, na tabela de famílias e na política de exemplo, usa "BSL" e "SSPL" para as licenças de fonte disponível: `proibidas: [GPL-2.0-only, GPL-3.0-only, AGPL-3.0-only, SSPL, BSL, ...]`. Na lista SPDX, `BSL-1.0` é a **Boost Software License 1.0**, permissiva e aprovada pela OSI; a Business Source License é `BUSL-1.1`; a SSPL é `SSPL-1.0`.
- **Consequência:** quem copia a política para uma ferramenta de verificação bloqueia uma licença permissiva comum (Boost) e deixa passar a Business Source License, que era o alvo. É o erro exato que a regra 2 diz evitar ("nomes livres são ambíguos").
- **Correção:** trocar "BSL" por `BUSL-1.1` e "SSPL" por `SSPL-1.0` na política de exemplo e na tabela de famílias, e acrescentar uma linha em Antipadrões: "Sigla 'BSL' usada para Business Source License | Em SPDX, `BSL-1.0` é a Boost (permissiva); a Business Source License é `BUSL-1.1`".
- **Fonte:** https://spdx.org/licenses/ (aberta): "Boost Software License 1.0 | BSL-1.0 | OSI: Y"; "Business Source License 1.1 | BUSL-1.1"; "Server Side Public License, v 1 | SSPL-1.0".
- **Destino:** aplicado: `BUSL-1.1` e `SSPL-1.0` na tabela de famílias e na política; aviso na regra 2 e linha em Antipadrões. Conferido em spdx.org (lista 3.29.0): `BSL-1.0` = Boost, aprovada pela OSI; `BUSL-1.1` e `SSPL-1.0` não aprovadas. Todos os identificadores da política existem na lista e não estão obsoletos.

### A02 · alta · [verificável] · `16-licencas-de-codigo-aberto.md` › Exemplo agnóstico (política e `verificar`)
- **Problema:** a lista `proibidas` só tem as variantes "-only" (`GPL-2.0-only, GPL-3.0-only, AGPL-3.0-only`). Um componente `GPL-3.0-or-later`, `GPL-2.0-or-later` ou `AGPL-3.0-or-later` (forma muito comum de declaração) não está em nenhuma faixa. O pseudocódigo só falha em três casos: faixa proibida, faixa condicional sem ADR e `expr == desconhecida` (licença não identificada). Licença identificada e fora das três listas passa sem falhar. Isso contradiz a regra 8 ("acionar o jurídico quando: licença não listada na política") e a regra 6.
- **Consequência:** copyleft forte "ou posterior", `Elastic-2.0`, `EUPL`, `CDDL` e qualquer licença não prevista entram no produto distribuído sem bloqueio. A política vira lista de bloqueio, quando o texto pede lista de permissão.
- **Correção:** na política, incluir as variantes `-or-later` (ou declarar que a comparação é por família) e, no pseudocódigo, tornar a negação o padrão: `se faixa == nao_listada: falhar("licença fora da política: acionar jurídico")`. Mover o teste de `desconhecida` para antes de `classificar`.
- **Fonte:** não se aplica (execução do pseudocódigo com `GPL-3.0-or-later`); os identificadores `-only` e `-or-later` são distintos em https://spdx.org/licenses/.
- **Destino:** aplicado: política por família com `-only` e `-or-later`, recusa por padrão (`nao_listada`), licença não identificada testada antes de classificar, OR fica com a faixa menos severa e AND com a mais severa; regras 3 e 6 ajustadas. Percurso (distribuído ligado / SaaS ligado): `GPL-3.0-or-later` proibida / condicional; `Elastic-2.0` não listada, falha nos dois; `BSL-1.0` permitida; `BUSL-1.1` proibida; `GPL-3.0-only OR MIT` permitida; `MIT AND GPL-3.0-or-later` proibida / condicional; `(MIT OR GPL-3.0-only) AND Elastic-2.0` não listada, falha; desconhecida falha antes de classificar. Exceção registrada válida libera qualquer um.

### A03 · média · [verificável] · `16-licencas-de-codigo-aberto.md` › Regras (3), Decisões, Exemplo agnóstico
- **Problema:** a regra 3 põe na faixa proibida "copyleft forte e de rede em produto distribuído ou ofertado como serviço", e a política de exemplo proíbe `GPL-*` sem condição de modo de entrega (o campo `modo_entrega` existe, mas nenhuma faixa depende dele). A tabela de gatilhos do mesmo tópico diz que copyleft forte usado em servidor próprio, com acesso pela rede, fica "sem obrigação (o 'buraco do SaaS')", e a tabela de Decisões só trata copyleft forte em "aplicação interna" e em "distribuído ao cliente ou embarcado". Falta a linha do caso mais comum: copyleft forte no backend de um SaaS.
- **Consequência:** o leitor não sabe se GPL no backend de SaaS é proibido (regra 3 e exemplo) ou sem obrigação (tabela de gatilhos). Ou bloqueia sem motivo, ou libera sem notar que o mesmo SaaS distribui código ao navegador e imagens a clientes.
- **Correção:** regra 3: "proibidas: copyleft forte em produto distribuído; copyleft de rede em produto distribuído ou ofertado como serviço; fonte disponível; sem licença; não comercial". Nova linha em Decisões: "Dependência copyleft forte em serviço que roda só em servidor próprio | Aceitar com registro, verificando que nada dela vai ao navegador, a aplicativo cliente ou a imagem entregue a terceiros | Tratar como distribuído". No exemplo, indexar as faixas por `modo_entrega`.
- **Fonte:** não se aplica (contradição interna). A FAQ da GPL (https://www.gnu.org/licenses/gpl-faq.html) não abriu nesta sessão (ECONNRESET).
- **Destino:** aplicado: regra 3, linha nova em Decisões para copyleft forte em SaaS e faixas da política por `modo_entrega`. gnu.org não abriu; fonte usada: texto da GPL-3.0 em spdx.org, seção 0 ("Mere interaction with a user through a computer network, with no transfer of a copy, is not conveying") e seção 2.

### A04 · média · [julgamento] · `16-licencas-de-codigo-aberto.md` › Conceitos (tabela de gatilhos), Decisões (copyleft de rede)
- **Problema:** todo o tratamento do copyleft de rede gira em torno de "modificar": "Modificar e só rodar em servidor próprio [...] oferecer fonte da versão modificada" e "Tratar como proibida se você a modifica; sem modificar e só usando como serviço separado, em geral é aceitável". Falta o caso intermediário e mais frequente: **biblioteca** sob copyleft de rede ligada ao código do próprio serviço, sem alterar uma linha dela. Pela leitura dominante de obra combinada, que o próprio tópico adota para a GPL em "Ligação e obra derivada", o serviço que liga a biblioteca é uma obra baseada nela, e a oferta do fonte alcança o serviço inteiro.
- **Consequência:** o agente conclui "não modifiquei a biblioteca, logo não há obrigação" e embute dependência AGPL em serviço proprietário.
- **Correção:** acrescentar à tabela de gatilhos a linha "Ligar biblioteca copyleft de rede ao próprio serviço, sem alterá-la | ... | copyleft de rede: tratar como versão modificada: fonte do serviço combinado a quem interage pela rede"; e na linha de Decisões trocar "se você a modifica" por "se você a modifica ou a liga ao seu código".
- **Fonte:** https://www.gnu.org/licenses/agpl-3.0.html e a FAQ da GPL não abriram nesta sessão (ECONNRESET): não confirmado na fonte primária; registrado como lacuna por coerência com a seção "Ligação e obra derivada" do próprio tópico.
- **Destino:** aplicado em parte: linha nova na tabela de gatilhos e em Decisões, como leitura cautelosa que só parecer jurídico afasta. O texto da AGPL-3.0 (spdx.org e opensource.org) condiciona a seção 13 a "if you modify the Program" e não trata de biblioteca apenas ligada; o tópico diz isso. Falta confirmar a leitura do autor da licença na FAQ da GNU, que não abriu.

### A05 · média · [verificável] · `16-licencas-de-codigo-aberto.md` › Conceitos (acordos de contribuição), Regras (10)
- **Problema:** "o segundo [certificado de origem] [...] preserva a titularidade distribuída, o que torna relicenciar praticamente inviável" e regra 10: "mudar depois exige consentimento de todos os autores". Vale para projeto copyleft. Em projeto sob licença permissiva, o mantenedor pode publicar as versões futuras sob outra licença sem consentimento de ninguém, porque a licença de entrada já permite incorporar o código em obra com outros termos. Foi assim que um banco em memória muito usado saiu de BSD-3-Clause para licenças de fonte disponível em 2024; o acordo de contribuidor só passou a ser exigido depois da mudança.
- **Consequência:** ao avaliar o risco de mudança de licença de uma dependência (regra 16 e tópico 18), o leitor trata "sem acordo de contribuidor" como proteção. Em projeto permissivo de mantenedor único essa proteção não existe.
- **Correção:** "Sem acordo de contribuidor, relicenciar um projeto **copyleft** exige consentimento de todos os autores. Projeto sob licença **permissiva** pode ter as versões futuras fechadas ou relicenciadas pelo mantenedor sem consentimento; o sinal de risco é mantenedor único com modelo comercial, não a existência de acordo." Ajustar a regra 10 no mesmo sentido.
- **Fonte:** https://redis.io/blog/redis-adopts-dual-source-available-licensing/ (aberta): "transition from the BSD 3-Clause License to a dual license approach [...] RSALv2 [...] or SSPLv1 starting with Redis v7.4"; "Going forward, acceptance of the contributor license agreement (CLA) by the contributor is necessary".
- **Destino:** aplicado: Conceitos e regra 10 distinguem copyleft de permissiva; antipadrão de relicenciamento restrito a copyleft. Conferido no anúncio da mudança de licença (redis.io) e no texto da BSD de 3 cláusulas (spdx.org).

### A06 · baixa · [verificável] · `16-licencas-de-codigo-aberto.md` › Conceitos (fonte disponível; compatibilidade)
- **Problema:** (a) "licenças desse tipo costumam converter-se em código aberto após prazo fixo": só as licenças com data de mudança e as "funcionais com prazo" convertem; a SSPL, as licenças de restrição a serviço gerenciado e as "não comerciais", citadas na mesma linha da tabela, não convertem nunca. (b) "Apache-2.0 é compatível com GPLv3" omite que a compatibilidade tem um sentido só: código Apache-2.0 entra em obra GPLv3; código GPLv3 não entra em projeto Apache-2.0.
- **Consequência:** (a) contar com uma conversão que não virá ao aceitar exceção; (b) incluir trecho GPLv3 em biblioteca publicada sob Apache-2.0.
- **Correção:** (a) "Algumas (as que fixam data de mudança, em geral de dois a quatro anos por versão) convertem-se em código aberto; as demais não. Confira a cláusula de conversão de cada versão." (b) "compatibilidade tem sentido: o código da licença menos restritiva entra na obra da mais restritiva, nunca o contrário".
- **Fonte:** https://spdx.org/licenses/ (BUSL-1.1 e SSPL-1.0 como licenças distintas); lista de licenças da GNU não abriu (ECONNRESET); item (b) confirmado em https://www.apache.org/licenses/GPL-compatibility.html (aberta): "The licenses are incompatible in one direction only".
- **Destino:** aplicado: (a) só parte converte; para a `BUSL-1.1`, no máximo quatro anos por versão, conforme o texto da licença. O "de dois a quatro anos" da correção sugerida não entrou por falta de fonte. (b) compatibilidade com sentido, conforme a página da Apache.

### A07 · média · [verificável] · `17-construir-comprar-ou-adotar.md` › Exemplo agnóstico
- **Problema:** as premissas do exemplo são A = "6 pessoas-mês + 1,5 pessoa FTE/ano" e B = "0,7 FTE/ano", em 4 anos. Refazendo: A = 0,5 + 4 × 1,5 = 6,5 pessoas-ano; B = 4 × 0,7 = 2,8 pessoas-ano. A custa mais que o dobro de B em qualquer volume, mas a tabela classifica A como "baixo-med" e B como "médio" em 1x e 3x. D é "C com interface", logo custa C mais a camada, e a tabela dá "alto" para os dois em 10x. O exemplo da regra 3 ("comparar pelo custo total no mesmo horizonte") não soma nenhum valor: a alternativa C não tem preço, e a escolha D não decorre dos números.
- **Consequência:** o exemplo ensina a preencher a comparação com rótulos que contradizem as premissas; quem o segue como gabarito repete o antipadrão que o tópico condena ("estimativa de construir sem linha de manutenção").
- **Correção:** dar preço a tudo e somar. Por exemplo, com pessoa-ano = 1 unidade e assinatura de 0,5 unidade por ano em 1x: A = 6,5 (fixo); B = 2,8 + infraestrutura; C = 2,0 em 1x, 6,0 em 3x, 20,0 em 10x; D = C + 0,2 da camada. Conclusão coerente: D vence em 1x, empata com B perto de 1,4x e perde a partir daí, o que justifica os gatilhos "custo anual > B + 20%" e "volume > 5x". Corrigir a linha A para "alto" em 1x.
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: exemplo refeito em pessoa-ano, com infraestrutura de 0,05v por ano em A e B. A = 0,5 + 4 × 1,5 + 0,2v = 6,7 / 7,1 / 8,5; B = 4 × 0,7 + 0,2v = 3,0 / 3,4 / 4,8; C = 4 × 0,5v = 2,0 / 6,0 / 20,0; D = C + 0,2 = 2,2 / 6,2 / 20,2 (1x / 3x / 10x). Virada D x B: 1,8v = 2,6, v = 1,44. Gatilho de volume trocado de 5x para 1,4x, porque em 5x D já teria perdido.

### A08 · média · [verificável] · `17-construir-comprar-ou-adotar.md` › Conceitos, Regras (1, 2); `INDICE.md` › regra-núcleo 16
- **Problema:** a mesma categoria aparece com quatro nomes: "estratégica", "diferencial", "central" (tópico 17) e "núcleo" (regra-núcleo 16 do índice: "terceirizar o núcleo"; e `planejamento-e-requisitos/07`, que só usa "núcleo, suporte, genérico"). O tópico 17 nunca escreve "núcleo" no corpo e aponta para a pasta `../planejamento-e-requisitos/`, não para o tópico 07. Além disso, a regra 1 iguala "genérica (utilitária)", mas na dicotomia da fonte "utilitário" é tudo o que não diferencia, o que inclui o suporte. A regra 2 dá default para "genérica e utilitária" e para "que diferencia", e fica sem default para suporte, que a matriz trata de outro modo ("construir simples ou terceirizar").
- **Consequência:** as categorias correspondem uma a uma e o leitor atento chega lá, mas o agente que busca "núcleo" não acha o tópico 17, e quem lê só as regras 1 e 2 aplica "comprar ou adotar" ao suporte sem solução pronta.
- **Correção:** uma linha em Conceitos: "Vocabulário: diferencial = estratégica = central = **núcleo** em [subdomínios e destilação](../planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio.md); utilitária = genérica + suporte". Usar "núcleo" como termo principal nas regras e na matriz. Regra 2: acrescentar "e 'construir simples ou terceirizar' para suporte sem solução pronta".
- **Fonte:** https://martinfowler.com/bliki/UtilityVsStrategicDichotomy.html (aberta): a dicotomia tem só dois polos, utilitário e estratégico.
- **Destino:** aplicado: "núcleo" como termo principal nas regras, matriz e checklist do 17 e na regra-núcleo 16 do INDICE; linha de equivalência com link para planejamento-e-requisitos/07; default próprio para suporte na regra 2.

### A09 · baixa · [verificável] · `05-modelo-c-quatro-de-diagramas.md` › Exemplo agnóstico
- **Problema:** o texto depois do modelo diz que na visão de contexto aparecem "rótulos como 'Faz pedidos usando' e 'Envia pedidos para'". O modelo não tem relação com o rótulo "Envia pedidos para": a única ligação com o sistema externo é `pagamentos -> fila_pedido_criado "Consome pedido criado de"`, que na visão derivada vira uma seta de pagamentos para pedidos. O rótulo citado descreve a seta no sentido oposto (fluxo de dados), enquanto o modelo usa a convenção de dependência.
- **Consequência:** o exemplo viola a regra 7 do próprio tópico (uma convenção por diagrama) e contradiz a ideia de visão derivada do modelo único, que é o que o exemplo quer mostrar.
- **Correção:** trocar por "com os rótulos derivados do modelo: 'Faz pedidos usando' e 'Consome pedidos criados de'".
- **Fonte:** não se aplica (leitura do exemplo). O restante do tópico foi conferido em c4model.com e está fiel ao autor (ver Conferência factual).
- **Destino:** aplicado: rótulos trocados pelos do modelo, "Faz pedidos usando" e "Consome pedido criado de".

### A10 · baixa · [verificável] · `03-registros-de-decisao-de-arquitetura.md` › Exemplo agnóstico (ADR 0015)
- **Problema:** contexto: "p95 de 1,8 s, 40% do tempo é o envio". Tirar o envio deixa cerca de 1,8 × 0,6 = 1,08 s. O mesmo registro afirma "p95 estimado < 400 ms (prova de conceito)" e que a alternativa "cumpre RNF-09" (p95 < 600 ms).
- **Consequência:** o ADR-modelo, que ensina "justificativa com evidência verificável" (regra 10), traz números que não fecham; quem revisa pelo exemplo aprende a aceitar consequência que não decorre do contexto.
- **Correção:** "p95 de 1,8 s, 80% do tempo é o envio" (resta 0,36 s, coerente com "< 400 ms" e com o RNF-09).
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: 40% trocado por 80%. Conta: 1,8 × 0,6 = 1,08 s (não cumpria); 1,8 × 0,2 = 0,36 s, abaixo de 400 ms e de 600 ms.

### A11 · baixa · [verificável] · `11-debito-tecnico-conceito-e-taxonomia.md` › Exemplo agnóstico
- **Problema:** o registro dá os juros em percentual ("esforco_extra_por_mudanca: 30% a 50%") e o gatilho e a fórmula em dias ("juros acima de 2 dias-pessoa por mudança"; `juros_por_mes = mudancas_por_mes * esforco_extra_por_mudanca`; `principal / juros_por_mes`). Sem o tamanho médio de uma mudança, o percentual não vira dias, o gatilho não pode ser avaliado e a divisão não tem unidade.
- **Consequência:** o "cálculo de decisão" do exemplo não pode ser executado com os dados do próprio exemplo.
- **Correção:** registrar em dias, como faz o tópico 12: `esforco_extra_por_mudanca: "1 a 2 dias-pessoa (30% a 50% de uma mudança típica de 4 dias)"`, e fechar a conta: 2 mudanças/mês × 1 a 2 dias = 2 a 4 dias/mês; 15 a 25 dias ÷ 2 a 4 = 4 a 12 meses para quitar.
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: juros em dias e conta fechada. 2 mudanças por mês × 1 a 2 dias = 2 a 4 dias por mês; 15 ÷ 4 = 3,75 e 25 ÷ 2 = 12,5, cerca de 4 a 12 meses. O percentual virou 25% a 50%, porque 1 dia em 4 é 25%, não 30%.

### A12 · média · [verificável] · `12-gestao-de-debito-tecnico.md` › Conceitos (modelo mental mínimo)
- **Problema:** "Se limpar custa 5 dias e só uma mudança está prevista, o total (5 + 4 = 9) é pior que pagar os juros (6). Com duas ou mais mudanças previstas na área, limpar antes compensa." Com duas mudanças: limpar = 5 + 4 + 4 = 13 dias; não limpar = 6 + 6 = 12 dias. Limpar só compensa a partir da terceira (5 + 12 = 17 contra 18). A fonte diz "two more similar features", isto é, duas **além** da atual.
- **Consequência:** a frase que abre o tópico e fixa o critério de pagar contradiz a fórmula da regra 11 (retorno = esforço ÷ carga: 5 ÷ 2 = 2,5 mudanças) e manda pagar no caso em que pagar dá prejuízo.
- **Correção:** "Com três ou mais mudanças previstas na área (a atual e mais duas), limpar antes compensa: 5 + 3 × 4 = 17 dias contra 3 × 6 = 18."
- **Fonte:** https://martinfowler.com/bliki/TechnicalDebt.html (aberta): "If I only do it for this one feature, that's no gain, as I'd take nine days instead of six. But if I have two more similar features coming up, then I'll end up faster by removing the cruft first."
- **Destino:** aplicado: ponto de equilíbrio corrigido para três mudanças. Contas: 1 mudança, 5 + 4 = 9 contra 6; 2 mudanças, 5 + 8 = 13 contra 12; 3 mudanças, 5 + 12 = 17 contra 18.

### A13 · baixa · [verificável] · `12-gestao-de-debito-tecnico.md` › Regras (22, 33), Exemplo agnóstico
- **Problema:** (a) regra 22: "menos de 1 mês muito alta, menos de 2 alta, menos de 1 ano média, menos de 3 baixa, a partir de 3 muito baixa". As duas últimas faixas são em **anos** (na fonte: "< 3 years", "≥ 3 years"); sem a unidade, "menos de 3" depois de "menos de 1 ano" não se lê. (b) `decisao_de_alocacao` trata `retorno < 2` e `retorno >= 36` e deixa sem ramo o intervalo de 2 a 36 meses, onde cai a maioria dos itens. (c) regra 33: "sem evento concreto, no mínimo seis meses" não diz que o mínimo é a distância até a data.
- **Consequência:** faixa de prioridade aplicada com a unidade errada; item de retorno médio sem estratégia, contra a regra 25 ("escolher explicitamente uma estratégia por item").
- **Correção:** (a) "menos de 2 meses alta, menos de 1 ano média, menos de 3 anos baixa, 3 anos ou mais muito baixa"; (b) acrescentar `senao: priorizar_no_backlog_pela_faixa`; (c) "data de reavaliação a pelo menos seis meses de distância".
- **Fonte:** https://arxiv.org/html/2601.11430v2 (aberta), Tabela 10: "< 1 month very high; < 2 months high; < 1 year medium; < 3 years low; ≥ 3 years very low"; "the date should be at least 6 months (preferably more) in the future".
- **Destino:** aplicado: unidades na regra 22 (Tabela 10 da fonte reaberta), ramo de 2 a 36 meses no exemplo e "a pelo menos seis meses de distância" na regra 33.

### A14 · média · [verificável] · `09-fitness-functions.md` › Exemplo agnóstico (catraca e exceções)
- **Problema:** seguindo o pseudocódigo passo a passo: (a) a regra calcula `violacoes = dependencias(...) - linha_de_base` e a regra "baseline-so-encolhe" só exige `atual ⊆ anterior`. Nada obriga a tirar da linha de base a violação que já foi corrigida. Sequência: a violação X está na linha de base; alguém corrige X no código; a linha continua no arquivo; meses depois X é reintroduzida e a regra passa. A catraca não trava. (b) O bloco `excecoes` (com `expira`) não é lido por nenhuma regra: a exceção "dominio.relatorios -> infra.cache" não é subtraída de `violacoes` nem tem a data conferida. Ou a regra falha com a exceção válida, ou a exceção foi parar na linha de base, onde não expira.
- **Consequência:** regressão silenciosa do que já foi pago, contra a regra 7 ("permitir que a linha de base apenas encolha") e o item de revisão "a linha de base diminuiu"; exceção sem efeito, contra a regra 8.
- **Correção:** na regra, acrescentar `obsoletas = linha_de_base - dependencias_atuais; se obsoletas não vazio: falhar("remova da linha de base: " + obsoletas)` (ou regravar a linha de base automaticamente só para remover) e `violacoes = violacoes - excecoes_validas(hoje)`, com `excecoes_validas` devolvendo só as de `expira >= hoje`.
- **Fonte:** não se aplica (execução do pseudocódigo). A documentação citada pelo tópico (https://arch-test.hexdocs.pm/freezing.html) não foi reaberta nesta sessão.
- **Destino:** aplicado: a regra do exemplo falha com registro obsoleto na linha de base e subtrai só exceções dentro da validade; regra 7 ajustada. A mesma verificação de obsoletos entrou no pipeline do 10.

### A15 · média · [julgamento] · `09-fitness-functions.md` › Regras (12), Exemplo agnóstico (`latencia-rota-pedido`)
- **Problema:** `limiar = base_medida("rota-pedido", janela = 14d) * 1.10`. Um limiar só relativo à média recente aceita 10% de piora a cada janela, e a base sobe junto: em seis janelas (cerca de 12 semanas) a latência pode crescer 1,1^6 = 1,77 vez sem nenhuma falha. A regra 12 recomenda o limiar dinâmico sem exigir teto absoluto.
- **Consequência:** a função dá "verde" enquanto o atributo se degrada aos poucos, que é a erosão que o tópico quer impedir; o requisito original (o cenário de qualidade com valor absoluto) deixa de ser verificado.
- **Correção:** regra 12: "limiar dinâmico sempre limitado por um teto absoluto vindo do requisito". Exemplo: `limiar = min(base_medida(...) * 1.10, 300 ms /* origem: cenário de qualidade */)`.
- **Fonte:** não se aplica (aritmética e julgamento de projeto).
- **Destino:** aplicado: teto absoluto na regra 12, em Decisões e no exemplo (`min(base * 1.10, 300 ms)`). Conta: 1,1^6 = 1,77.

### A16 · alta · [verificável] · `15-ciclo-de-vida-e-atualizacao-de-dependencias.md` › Decisões, Exemplo agnóstico (fluxo de atualização); `INDICE.md` › regra-núcleo 15
- **Problema:** o tópico manda mesclar sozinho, assim que os testes passam, toda correção e toda versão menor: "automerge de correções e menores após testes verdes"; no fluxo, "para cada nova versao disponivel [...] se classe em {correcao, menor} e testes verdes e grupo permite: mesclar"; e a regra-núcleo 15 só exclui do automerge as "versões maiores". O assunto vizinho manda o contrário: `seguranca-por-design/13`, regra 11 ("impor uma quarentena de idade mínima para versões novas de dependências [...] antes de serem aceitas, exceto correções de segurança"), regra 9 ("revisar o diff do arquivo de travamento em todo pedido de mudança") e o antipadrão "Atualização automática que mescla sem teste ou revisão". Além disso, o próprio tópico diz que "versões `0.y.z` não prometem estabilidade alguma", e o fluxo mescla sozinho a versão "menor" de uma dependência 0.x, que pela especificação pode quebrar a compatibilidade.
- **Consequência:** versão maliciosa ou comprometida, publicada como correção, entra em produção minutos depois de publicada, porque teste verde não detecta código malicioso. É o vetor dos ataques à cadeia de suprimentos em registros públicos. O agente que lê só este tópico configura a automação contra a regra do assunto de segurança.
- **Correção:** no fluxo: `se classe em {correcao, menor} e versao >= 1.0.0 e idade_da_versao >= quarentena (ex.: 3 a 7 dias; dispensada para correção de segurança com aviso publicado) e nenhuma transitiva nova e testes verdes e grupo permite: mesclar`. Na linha de Decisões e na regra-núcleo 15: "automerge só de correções e menores de dependências estáveis, depois da quarentena de idade mínima (ver [seguranca-por-design/13](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md)); nunca de maiores, de 0.x nem de mudança que traga transitiva nova".
- **Fonte:** contradição com `assuntos/seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md` (regras 9 e 11, linha de Decisões "Esperar a quarentena e revisar o diff"); https://semver.org item 4 ("Major version zero (0.y.z) is for initial development. Anything MAY change at any time"), citado pelo próprio tópico.
- **Destino:** aplicado: regra 10 do 15 lista as condições da fusão automática (correção ou menor, a partir de `1.0.0`, quarentena cumprida ou correção de segurança com aviso, diff da trava só com a versão proposta e sem transitiva nova, testes cobrindo o uso); regra 16, Decisões, checklist, antipadrões, política, fluxo e regra-núcleo 15 do INDICE seguem a mesma lista. O prazo da quarentena ficou como parâmetro, porque a dona do tema não fixa número. Falta em assuntos/seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md: dizer se a "revisão do diff" da regra 9 pode ser verificação automática nesse caso ou se exige sempre pessoa; no segundo caso, a fusão automática do 15 deixa de existir. Fechado depois: seguranca-por-design/13, regras 9, 12 e 49, aceita a verificação automática sob a regra 10 deste tópico 15.

### A17 · baixa · [julgamento] · `15-ciclo-de-vida-e-atualizacao-de-dependencias.md` › Regras (9), Decisões (biblioteca publicada)
- **Problema:** "DEVERIA declarar intervalos (piso, com teto na próxima versão maior) para dependências de bibliotecas publicadas". O teto preventivo só é inofensivo em ecossistemas que admitem várias cópias da mesma dependência no mesmo programa. Onde há uma única versão por ambiente, o teto de uma biblioteca impede o consumidor de subir a dependência compartilhada e cria o diamante que o próprio tópico descreve; o capítulo citado como fonte principal trata o excesso de restrição como falha do modelo. A ressalva da tabela ("se o ambiente de execução é de um só servidor e duplicação não importa, fixar é aceitável") não cobre esse caso e é difícil de interpretar.
- **Consequência:** biblioteca interna publicada com teto em todas as dependências trava as atualizações dos consumidores em ecossistema de versão única.
- **Correção:** regra 9: "piso sempre; teto na próxima maior só quando o ecossistema permite cópias múltiplas ou quando a incompatibilidade com a próxima maior já é conhecida; em ecossistema de versão única por ambiente, não pôr teto preventivo e testar contra a versão mais nova na integração contínua". Reescrever ou remover a célula "Senão" da linha de biblioteca.
- **Fonte:** https://abseil.io/resources/swe-book/html/ch21.html (citada pelo tópico; não reaberta nesta sessão): não confirmado na fonte, registrado como julgamento.
- **Destino:** aplicado: regra 9, linha de biblioteca em Decisões (célula "Senão" removida), antipadrão e política. Capítulo 21 reaberto: sustenta que o teto por versão maior restringe demais ("SemVer Might Overconstrain"); a separação por ecossistema de versão única é julgamento.

### A18 · baixa · [verificável] · `08-arquitetura-evolutiva.md` › Conceitos (hipótese da resistência do design); `11` › Conceitos e Regras (6); `12` › Regras (47); `10` › Conceitos (custo)
- **Problema:** o tópico 08 trata o ponto de retorno do design como hipótese: "é uma hipótese, não fato medido; a estimativa de que o ponto chega em semanas, não meses, é juízo de valor". Os tópicos 10, 11 e 12 usam a mesma afirmação como fato e como justificativa de regra: "Relatos de campo situam esse ponto em semanas" (11), "o imprudente reduz a velocidade em semanas, não em meses" (11, regra 6), "a vantagem de velocidade do atalho se esgota em semanas, não em meses" (12, regra 47), "o horizonte [...] é de semanas, não de meses" (10).
- **Consequência:** o mesmo assunto dá dois pesos para a mesma evidência; quem lê só 11 ou 12 recusa atalho deliberado em produto de vida de poucas semanas com base em número que o 08 chama de aposta.
- **Correção:** em 10, 11 e 12, trocar por "segundo a hipótese da resistência do design (ver [08](./08-arquitetura-evolutiva.md)), em geral em semanas; é juízo de experiência, não medição".
- **Fonte:** https://martinfowler.com/bliki/TechnicalDebt.html (aberta): "teams hit that line in weeks rather than months", apresentado pelo autor como experiência.
- **Destino:** aplicado: 10, 11 (Conceitos e regra 6) e 12 (regra 47) citam a hipótese do 08 como juízo de experiência; o 08 já estava certo.

### A19 · baixa · [verificável] · `10-conformidade-e-erosao-arquitetural.md` › Conceitos (modelo de reflexão), Exemplo agnóstico (cálculo de reflexão)
- **Problema:** (a) o laço "para cada aresta em reais: se aresta em modelo.permitido: CONVERGENCIA; senão: DIVERGENCIA" marca como divergência as arestas internas de cada componente (aplicacao -> aplicacao), que `agregar` produz para toda dependência dentro do mesmo componente e que não constam em `permitido`. (b) "barato (um modelo útil em cerca de uma hora)": o resumo do artigo citado fala em "poucas horas" para vários modelos de um sistema de 250 mil linhas.
- **Consequência:** (a) a primeira execução devolve milhares de falsas divergências; (b) expectativa de esforço subestimada.
- **Correção:** (a) `reais = agregar(fonte, mapeamento) sem arestas de um componente para ele mesmo`; (b) "barato (modelos úteis em poucas horas, no relato original)".
- **Fonte:** https://cs.ubc.ca/~murphy/papers/rm/fse95.html (aberta): "In only a few hours, an engineer computed several reflexion models that provided him with a useful, global overview".
- **Destino:** aplicado: arestas internas excluídas do cálculo; "modelos úteis em poucas horas, no relato original".

### A20 · média · [verificável] · `13-avaliacao-e-selecao-de-tecnologia.md` › Exemplo agnóstico (3. Matriz)
- **Problema:** os três totais da matriz estão errados. Com os pesos declarados (20, 15, 15, 15, 15, 10, 10): A = (3×20 + 5×15 + 5×15 + 5×15 + 4×15 + 5×10 + 5×10) ÷ 100 = **4,45** (o texto dá 4,15); B = (80 + 45 + 45 + 60 + 60 + 40 + 30) ÷ 100 = **3,60** (texto: 3,55); C = (100 + 30 + 30 + 30 + 30 + 20 + 20) ÷ 100 = **2,60** (texto: 2,65). A análise de sensibilidade fica como pergunta sem resposta ("C ainda < A? (sim/não)").
- **Consequência:** a ordem não muda, mas o exemplo é o gabarito de "cada nota na matriz tem evidência" e de "matriz auditável"; quem confere perde a confiança no método, e quem copia herda a conta errada.
- **Correção:** totais 4,45, 3,60 e 2,60. Responder a sensibilidade: com C1 em peso 40 e os demais reduzidos em proporção (×0,75), A = 4,09, B = 3,65, C = 3,20: a ordem se mantém, logo a decisão não depende do peso de C1.
- **Fonte:** não se aplica (aritmética).
- **Destino:** aplicado: totais recalculados. A = (60 + 75 + 75 + 75 + 60 + 50 + 50) ÷ 100 = 4,45; B = (80 + 45 + 45 + 60 + 60 + 40 + 30) ÷ 100 = 3,60; C = (100 + 30 + 30 + 30 + 30 + 20 + 20) ÷ 100 = 2,60. Sensibilidade com C1 em 40 e demais × 0,75: A = 4,09; B = (160 + 157,5 + 52,5) ÷ 100 = 3,70, e não 3,65 como na correção sugerida; C = 3,20. A ordem se mantém.

### A21 · baixa · [verificável] · `INDICE.md` › Bibliografia essencial
- **Problema:** "Fowler, M. Avoiding Vendor Lock-in (oss-lockin). https://martinfowler.com/articles/oss-lockin.html". O artigo é de **Gregor Hohpe** e se chama "Don't get locked up into avoiding lock-in"; só está hospedado no site de Fowler. O tópico 18 cita certo.
- **Consequência:** citação atribuída à pessoa errada na bibliografia do assunto; busca pelo título dado não encontra o texto.
- **Correção:** "Hohpe, G. Don't get locked up into avoiding lock-in. https://martinfowler.com/articles/oss-lockin.html".
- **Fonte:** https://martinfowler.com/articles/oss-lockin.html (aberta): título "Don't get locked up into avoiding lock-in", autor Gregor Hohpe, 9 de setembro de 2019.
- **Destino:** aplicado: autoria e título corrigidos no INDICE.

### A22 · média · [verificável] · `14` › Regras (5); `17` › Regras (11) e Exemplo; `18` › Regras (8) e Decisões; vizinho `integracao-e-legado/17` › Regras (5, 8, 9)
- **Problema:** a mesma decisão (criar interface própria sobre um fornecedor ou pacote) tem quatro critérios diferentes. `14`, regra 5: **DEVE**, "quando ela for de execução, substituível e usada em mais de um ponto". `17`, regra 11: DEVERIA, "quando a capacidade for importante e houver alternativas", e o exemplo escolhe "comprar + camada própria" com um único fornecedor. `18`, regra 8: DEVERIA, "quando a dependência for crítica e a probabilidade de troca não for desprezível". `integracao-e-legado/17`, regra 8: DEVERIA criar interface própria "apenas quando houver segundo provedor concreto" ou fornecedor volátil com adaptador barato, e regra 9: "interface desenhada sobre um só provedor herda a forma dele". O vizinho separa duas coisas que este assunto mistura: adaptador que isola o vocabulário do fornecedor (regra 5, sempre) e interface substituível entre provedores (só com segundo provedor). Os tópicos 17 e 18 não apontam para o tópico vizinho, só para a pasta. O tópico `19` é o único que pondera: regra 21 ("interface própria proporcional ao custo e ao risco de troca") e regra 22 (não abstrair tudo).
- **Consequência:** para o mesmo fornecedor único e crítico, `14`, `17` e `18` levam a prometer interface substituível, e o vizinho manda criar só o adaptador que isola o vocabulário e esperar o segundo provedor para a interface. O agente decide conforme o arquivo que abriu. O exemplo do 17 pratica o que o vizinho chama de generalidade especulativa.
- **Correção:** adotar a distinção do vizinho nos três tópicos: "isole tipos, erros e vocabulário do fornecedor em um adaptador sempre que o uso passar de um ponto; só prometa interface substituível (com suíte de contrato) quando houver segundo provedor concreto ou probabilidade de troca estimada e registrada". Em `17` e `18`, trocar o link da pasta por `../integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores.md` e declarar a divisão: aqui a decisão e o plano de saída; lá o desenho do adaptador e o roteamento.
- **Fonte:** não se aplica (comparação entre arquivos do repositório).
- **Destino:** aplicado: 14 (regra 5, Decisões, checklist, exemplo), 17 (Conceitos, regra 11, Decisões, checklist, exemplo) e 18 (regra 8, Decisões, antipadrões, exemplo) usam "fronteira do fornecedor" e "interface substituível", com link para integracao-e-legado/17. "Use o fornecedor diretamente" saiu do 18. Mesma correção em 15 (regra 14), 19 (regras 21 e 22, nota, antipadrão) e regra-núcleo 14 do INDICE.

### A23 · baixa · [verificável] · `04-fundamentos-de-documentacao-de-arquitetura.md` › Conceitos (tabela de famílias de visões), Decisões e Referências
- **Problema:** o tópico lista seis pontos de vista de Rozanski e Woods ("funcional, informação, concorrência, desenvolvimento, implantação, operacional"). O catálogo atual do livro tem **sete**: a segunda edição acrescentou o ponto de vista de **Contexto** (relações do sistema com o ambiente), listado em primeiro lugar no site oficial citado pelo próprio tópico.
- **Consequência:** quem adota a família por este tópico deixa de fora justamente a visão que a regra 4 exige (contexto e fronteira do sistema) e conclui que ela não pertence ao catálogo.
- **Correção:** "contexto, funcional, informação, concorrência, desenvolvimento, implantação, operacional" nas três ocorrências; na referência, "sete pontos de vista (o de contexto entrou na segunda edição)".
- **Fonte:** https://www.viewpoints-and-perspectives.info/home/viewpoints/ (aberta): o catálogo lista Context, Functional, Information, Concurrency, Development, Deployment, Operational. O texto introdutório da mesma página ainda fala em "six core viewpoints", o que explica a origem do erro.
- **Destino:** aplicado: contexto incluído nas três ocorrências do 04 e no registro de fontes. A referência informa que a introdução da página ainda conta seis.

### A24 · baixa · [verificável] · `02-processo-de-decisao-e-governanca-de-arquitetura.md` › Decisões e Exemplo agnóstico (fluxo)
- **Problema:** tabela e pseudocódigo divergem sobre reabrir a discussão. Na tabela, a extensão única do prazo está na linha "Discussão não converge no prazo" (coluna Senão), e a linha "Argumentos materialmente novos aparecem no período final" manda "cancelar o encerramento e voltar ao desenvolvimento", sem limite. No pseudocódigo, é o argumento novo que dá direito a `reabrir_uma_vez_com_motivo()`, e a falta de convergência leva direto à decisão.
- **Consequência:** duas respostas para "quantas vezes se reabre e por qual motivo"; pela tabela, argumento novo reabre sem limite, e a discussão volta a não ter fim, que é o que a regra 11 quer impedir.
- **Correção:** alinhar a tabela ao pseudocódigo. Linha 1: "Discussão não converge no prazo e não há fato novo | Decisor decide, resume os trade-offs e registra a discordância | (sem alternativa)". Linha 2: "Argumento materialmente novo no período final | Reabrir uma única vez, com motivo escrito e novo prazo | Encerrar conforme o prazo".
- **Fonte:** não se aplica (comparação interna).
- **Destino:** aplicado: tabela e pseudocódigo do 02 alinhados: sem fato novo, o decisor decide; com argumento novo, uma única reabertura com motivo e novo prazo.

### A25 · baixa · [julgamento] · `06-diagramas-complementares-e-diagramas-como-codigo.md` › Exemplo agnóstico (1. sequência)
- **Problema:** o ramo "pagamento recusado ou tempo esgotado" trata os dois casos como iguais: `pagto --> pedidos: recusado / sem resposta` e `pedidos --> app: 402 recusado`. Sem resposta não é recusa: a autorização pode ter sido concedida no fornecedor. O exemplo é o modelo de "sequência que cobre as falhas que importam" (checklist do próprio tópico) e ensina a responder "recusado" a um resultado desconhecido.
- **Consequência:** quem copia o desenho devolve recusa para pagamento possivelmente autorizado; a nova tentativa só é segura porque a nota pede a mesma chave de idempotência, e o pedido fica sem estado "pendente" nem conciliação.
- **Correção:** separar em dois ramos: "recusado → 402"; "tempo esgotado → pedido fica pendente, resposta 202 ou 504 com orientação de consulta, e consulta/conciliação posterior do resultado no fornecedor". Uma linha a mais no diagrama de estados: `criado --pagamento_sem_resposta--> pendente_de_confirmacao`.
- **Fonte:** não se aplica (julgamento de engenharia; coerente com a regra de reconciliação com sistemas externos do assunto `integracao-e-legado`).
- **Destino:** aplicado: ramo próprio para tempo esgotado (202, pedido pendente, consulta posterior) e estado `pendente_de_confirmacao` com as duas saídas.

### A26 · baixa · [verificável] · `07-documentacao-viva-e-docs-como-codigo.md` › Decisões
- **Problema:** "O código-fonte é pequeno (menos de milhares de linhas) | Documento de entrada basta | Acima disso, adicionar mapa do código". "Menos de milhares de linhas" não é um limiar. A fonte citada pelo tópico dá a faixa: mapa do código recomendado para projetos de 10 mil a 200 mil linhas.
- **Consequência:** regra vaga; dois agentes decidem diferente para o mesmo repositório de 3 mil linhas.
- **Correção:** "abaixo de cerca de 10 mil linhas, o documento de entrada basta; de 10 mil a 200 mil, adicionar mapa do código; acima, mapa do código mais explicações por módulo".
- **Fonte:** https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html (aberta): "If you maintain an open-source project in the range of 10k-200k lines of code".
- **Destino:** aplicado: limiar de cerca de 10 mil linhas. A faixa "acima de 200 mil" da correção sugerida não entrou, porque a fonte não a trata.

### A27 · baixa · [verificável] · `16-licencas-de-codigo-aberto.md` › Conceitos (fonte disponível; licenciamento duplo e mudança de licença), Regras (16)
- **Problema:** o tópico descreve a mudança de licença em um só sentido (projeto aberto que passa a fonte disponível) e a volta só por conversão em prazo fixo. Desde 2025 há o movimento inverso sem prazo: o projeto acrescenta uma opção aberta de copyleft de rede ao lado das licenças de fonte disponível. O banco em memória citado em A05 é oferecido, da versão 8 em diante, sob "RSALv2 or SSPLv1 or AGPLv3"; as versões 7.4 a 7.8 seguem só com as duas primeiras, e a 7.2 e anteriores, com BSD de três cláusulas. A regra de expressões do tópico (em `A OR B`, escolher a que a política permitir) cobre o mecanismo, mas a política do exemplo proíbe as três opções, inclusive para servidor separado e não modificado, caso em que a tabela de gatilhos do próprio tópico não aponta obrigação (ver A03).
- **Consequência:** o leitor conclui que dependência que saiu do código aberto só volta por data de conversão e não reavalia a exceção quando a licença muda de novo; a política do exemplo bloqueia um servidor usado sem modificação pela mesma razão que bloqueia código ligado ao produto.
- **Correção:** em "mudança de licença", acrescentar: "a mudança também ocorre no sentido inverso (inclusão de opção aberta, em geral copyleft de rede); reavalie a exceção a cada versão maior". Na regra 16, monitorar a expressão de licença por versão, não só o nome do projeto. No exemplo, separar a faixa "copyleft de rede usado como serviço separado e não modificado: condicional, com ADR" da faixa "ligado ao código próprio: proibido".
- **Fonte:** https://redis.io/legal/licenses/ (aberta): tabela "7.2 and earlier: BSD-3-Clause; 7.4: RSALv2 or SSPLv1; 8+: RSALv2 or SSPLv1 or AGPLv3".
- **Destino:** aplicado: mudança no sentido inverso em Conceitos, licença por versão na regra 16 e faixa condicional para copyleft de rede como serviço separado e sem modificação. Percurso: `SSPL-1.0 OR AGPL-3.0-only` em SaaS é condicional como serviço separado e proibida quando ligada.

### A28 · baixa · [verificável] · `02-processo-de-decisao-e-governanca-de-arquitetura.md` › Referências (Oxide, RFD 1)
- **Problema:** a referência diz que a RFD 1 embasa "decisão por consenso na discussão". Na página aberta, quem decide é o dono da RFD: ele escolhe quais comentários aceitar e quando fundir; a palavra consenso não aparece. A nota minoritária do tópico ("alguns processos de RFC decidem por consenso aproximado") fica sem essa fonte; quem a sustenta é o processo de RFC do Rust.
- **Consequência:** atribuição errada em referência; as regras não mudam, porque o tópico já adota decisor nominal.
- **Correção:** na referência, trocar por "o dono da RFD decide o que aceitar e quando fundir; não fundir sem que outra pessoa tenha lido".
- **Fonte:** https://rfd.shared.oxide.computer/rfd/0001 (aberta): "The comments you choose to accept from the discussion are up to you as the owner of the RFD"; "3-5 business days to comment on your RFD before merging seems reasonable".
- **Destino:** aplicado: a referência diz que o dono da proposta escolhe os comentários e quando fundir, e que não se funde sem outra pessoa ter lido.

## Conferência factual

| # | Afirmação conferida | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | "BSL" e "SSPL" como identificadores de licenças de fonte disponível na política | 16 | https://spdx.org/licenses/ | **não sustenta**: `BSL-1.0` é a Boost (permissiva, aprovada pela OSI); a Business Source é `BUSL-1.1`; a SSPL é `SSPL-1.0` (A01) |
| 2 | Política em três faixas: permissivas liberadas, copyleft fraco condicional, copyleft forte e fonte disponível proibidos | 16 | https://www.apache.org/legal/resolved.html | **sustenta em parte**: a categoria X inclui BUSL 1.1, SSPL, AGPL 3 e GPL, e a B traz MPL e EPL; a LGPL está na X, e o tópico a põe na faixa condicional. Não virou achado: é escolha de política de quem não redistribui sob Apache, e o tópico não atribui a faixa à fundação |
| 3 | Mudança de licença vale para versões novas; sem acordo de contribuidor, relicenciar é "praticamente inviável" | 16 | https://redis.io/blog/redis-adopts-dual-source-available-licensing/ e https://redis.io/legal/licenses/ | **sustenta** a não retroatividade; **não sustenta** a segunda parte: projeto BSD foi relicenciado sem depender de acordo (A05); situação atual, com opção AGPLv3 desde a versão 8, fora do tópico (A27) |
| 4 | Apache-2.0 e GPLv3 são compatíveis | 16 | https://www.apache.org/licenses/GPL-compatibility.html | **sustenta em parte**: "incompatible in one direction only"; código Apache entra em projeto GPLv3, o inverso não (A06) |
| 5 | GPL sem distribuição não obriga a abrir fonte em SaaS; alcance do §13 da AGPL para biblioteca ligada sem modificação | 16 | https://www.gnu.org/licenses/gpl-faq.html e https://www.gnu.org/licenses/agpl-3.0.html | **não abriu** (quatro tentativas, erro de conexão); A03 e A04 ficam como não confirmados nessa parte |
| 6 | C4: barramento não é um contêiner único; filas e tópicos como contêineres ou notação "via"; microsserviço vira sistema quando cada time é dono do seu; contexto e contêineres bastam para a maioria; contêiner não é Docker | 05, 19 | https://c4model.com/abstractions/queues-and-topics, https://c4model.com/abstractions/microservices, https://c4model.com/diagrams e https://c4model.com/abstractions/container | **sustenta** |
| 7 | Nygard: título, contexto, decisão, status, consequências; registro substituído é mantido e marcado. MADR 4.0.0: seções, metadados e variantes | 03 | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions e https://adr.github.io/madr/ | **sustenta** |
| 8 | Exemplo de Fowler (5 dias limpo, 4 com atalho, 6 por funcionalidade seguinte) e ponto de equilíbrio | 11, 12 | https://martinfowler.com/bliki/TechnicalDebt.html | **sustenta** no 11; **não sustenta** "duas ou mais mudanças" no 12: a fonte diz "two more similar features" e a conta só empata na terceira (A12) |
| 9 | Quadrante imprudente/prudente × deliberado/inadvertido; metáfora de Cunningham não defende código ruim | 11, 19 | https://martinfowler.com/bliki/TechnicalDebtQuadrant.html e https://speakerdeck.com/player/f2e690bf34804ae49d136a52623a5a85 | **sustenta** |
| 10 | Leis de Lehman para sistemas do tipo E | 08 | https://en.wikipedia.org/wiki/Lehman%27s_laws_of_software_evolution | **sustenta**: redação confere; o tópico lista seis das oito e a referência informa que são oito |
| 11 | Modelo de reflexão calculado em "cerca de uma hora" em sistema grande | 10 | https://cs.ubc.ca/~murphy/papers/rm/fse95.html | **sustenta em parte**: a fonte diz "a few hours" (A19) |
| 12 | Juros × probabilidade, retorno em meses, faixas de prioridade, reavaliação a cada seis meses | 12 | https://arxiv.org/html/2601.11430v2 | **sustenta em parte**: faixas conferem; o tópico perdeu as unidades (A13) |
| 13 | Só 5% a 20% do software é estratégico. Custo de troca 50 com probabilidade de 5% dá exposição de 2,5 | 17, 18, INDICE | https://martinfowler.com/bliki/UtilityVsStrategicDichotomy.html e https://martinfowler.com/articles/oss-lockin.html | **sustenta** os dois números; a primeira fonte tem dois polos e o tópico mapeia três categorias (A08); **não sustenta** a autoria dada no INDICE para a segunda, que é de Gregor Hohpe (A21) |
| 14 | 0.y.z não promete estabilidade; significado de correção, menor e maior | 15 | https://semver.org/ | **sustenta** ("Anything MAY change at any time"); reforça A16, pois a fusão automática de versões menores não exclui a série 0 |
| 15 | Seis pontos de vista de Rozanski e Woods. Janela de 3 a 5 dias úteis e "decisão por consenso" na RFD 1 | 04, 02 | https://www.viewpoints-and-perspectives.info/home/viewpoints/ e https://rfd.shared.oxide.computer/rfd/0001 | **sustenta em parte**: o catálogo tem sete pontos de vista, com Contexto (A23); os 3 a 5 dias conferem, a decisão é do dono da RFD (A28) |

Também abertas, sem divergência: https://lethain.com/magnitudes-of-exploration/ (13, ordem de grandeza), https://arxiv.org/abs/2502.04011 (01, redução de ancoragem), https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html (07, ver A26).

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A08, A16, A21 |
| 01-fundamentos-de-decisoes-arquiteturais | sim | sem achados |
| 02-processo-de-decisao-e-governanca-de-arquitetura | sim | A24, A28 |
| 03-registros-de-decisao-de-arquitetura | sim | A10 |
| 04-fundamentos-de-documentacao-de-arquitetura | sim | A23 |
| 05-modelo-c-quatro-de-diagramas | sim | A09 |
| 06-diagramas-complementares-e-diagramas-como-codigo | sim | A25 |
| 07-documentacao-viva-e-docs-como-codigo | sim | A26 |
| 08-arquitetura-evolutiva | sim | A18 |
| 09-fitness-functions | sim | A14, A15 |
| 10-conformidade-e-erosao-arquitetural | sim | A18, A19 |
| 11-debito-tecnico-conceito-e-taxonomia | sim | A11, A18 |
| 12-gestao-de-debito-tecnico | sim | A12, A13, A18 |
| 13-avaliacao-e-selecao-de-tecnologia | sim | A20 |
| 14-criterios-de-escolha-de-dependencias | sim | A22 |
| 15-ciclo-de-vida-e-atualizacao-de-dependencias | sim | A16, A17 |
| 16-licencas-de-codigo-aberto | sim | A01, A02, A03, A04, A05, A06, A27 |
| 17-construir-comprar-ou-adotar | sim | A07, A08, A22 |
| 18-dependencia-de-fornecedor-e-estrategia-de-saida | sim | A22 |
| 19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao | sim | A22 |

Vizinhos consultados por busca dirigida, não lidos por inteiro: `planejamento-e-requisitos/07`, `seguranca-por-design/13`, `integracao-e-legado/17` (cabeçalho e regras) e `custo-e-eficiencia/14` (regras e decisões; os demais tópicos de custo não foram abertos). Nenhuma contradição encontrada com `custo-e-eficiencia/14`.

## Temas ausentes do Atlas

Ausência confirmada por busca em `assuntos/`, em português e em inglês.

1. **Regras legais de portabilidade e troca de provedor.** O Regulamento de Dados da União Europeia (Data Act) está em aplicação desde 12 de setembro de 2025 e trata da troca entre provedores de serviço de processamento de dados (página aberta: https://digital-strategy.ec.europa.eu/en/policies/data-act). Busca por "Data Act", "Regulamento de Dados" e "Lei de Dados": nenhuma ocorrência. `18` e `integracao-e-legado/17` tratam egresso e cláusula de saída só como negociação contratual. As regras sobre cobrança de saída não constavam da página aberta e ficam não confirmadas. Destino sugerido: uma linha em `18`, seção Decisões.
2. **Proveniência e licença de código gerado por assistente de IA.** O tópico `16` já cobre conteúdo que não é código (documentação, dados, modelos). Falta a regra para código produzido por assistente: origem, risco de trecho reproduzido de obra com licença incompatível e registro no inventário. A única menção no Atlas é `testes-e-qualidade/24`, que pede declarar o uso na revisão. Destino sugerido: regra nova em `16`.
3. **Obrigação legal sobre componentes de terceiros em produto.** O inventário de componentes aparece como prática; nenhuma regra trata de exigência regulatória para produtos com elementos digitais (Lei de Ciber-Resiliência europeia). Busca por "Cyber Resilience", "Ciber-Resiliência", "resiliência cibernética" e "CRA": nenhuma ocorrência. Fonte primária não aberta: registro como lacuna, não como erro.

## Veredito

O assunto está bem estruturado e as fontes de C4, ADR, débito técnico e leis de Lehman conferem com os originais. Os problemas concentram-se nos exemplos e nas fronteiras com os vizinhos. São 28 achados: 3 altos, 10 médios, 15 baixos.

1. **Fusão automática contra quarentena (A16).** O tópico 15 e o INDICE mandam fundir correções e versões menores assim que os testes passam; `seguranca-por-design/13` exige idade mínima e revisão do diff do lockfile. É a contradição mais perigosa: o agente que lê só o 15 abre a porta que o outro assunto fecha.
2. **Política de licenças que deixa passar o que proíbe (A01, A02, A03).** Identificadores errados (BSL é a Boost), lista de proibidas sem as variantes "or-later" e sem negação por padrão, e regra de GPL em SaaS que contradiz a tabela de gatilhos do próprio tópico.
3. **Contas erradas nos exemplos que servem de gabarito (A07, A12, A20, A10).** Totais da matriz do 13, esforço das opções no 17, ponto de equilíbrio no 12 e latência no ADR do 03.

Em seguida vêm a regra de interface própria com quatro versões (A22) e o vocabulário de subdomínios do 17 (A08), que se resolve com uma linha de equivalência e um link.
