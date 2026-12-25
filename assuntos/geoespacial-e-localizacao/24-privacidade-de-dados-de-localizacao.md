---
assunto: geoespacial-e-localizacao
topico: privacidade-de-dados-de-localizacao
resumo: "Por que trajetórias não são anonimizáveis só removendo o identificador, e como degradar precisão, generalizar, perturbar, agregar e limitar consultas de proximidade com os limites de cada técnica explícitos."
quando_ler: "ao decidir que precisão de posição coletar e armazenar, ao publicar ou compartilhar dados de mobilidade, ao expor distância ou ordenação entre usuários numa API, ou ao desenhar compartilhamento de posição em tempo real"
relacionados: [geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/20-armazenamento-e-analise-de-trajetorias, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, ciclo-de-vida-dos-dados/INDICE, seguranca-por-design/INDICE, identidade-e-acesso/INDICE]
---
# Privacidade de dados de localização

## Conceitos

**Por que localização é especial.** Posição ao longo do tempo revela residência, trabalho, rotina, saúde, religião, relações e hábitos noturnos, mesmo sem nome. É um quase-identificador: a própria trajetória identifica, porque poucas pessoas cruzam os mesmos lugares nos mesmos horários. O dado é também difícil de generalizar sem perder utilidade, porque a utilidade (rota, proximidade, fluxo) depende justamente da precisão que o torna perigoso.

**Unicidade de trajetórias.** Num estudo com 15 meses de registros de antena de 1,5 milhão de pessoas, em resolução horária, 4 pontos espaço-temporais escolhidos ao acaso bastaram para isolar 95% dos traços, 2 pontos isolaram mais da metade, e no pior caso 11 pontos isolaram todos. Reduzir a resolução (agrupar antenas, alargar a janela de tempo) derrubou a unicidade só de forma gradual, em lei de potência: com 4 pontos, dobrar a granularidade reduziu a identificabilidade em torno de 9%. Consequência de projeto: generalização espacial ou temporal isolada não anonimiza trajetória. Resultados de unicidade dependem do conjunto de dados; replicações posteriores em populações maiores estimaram valores menores, mas ainda altos, e o autor do estudo original observa que amostrar pontos ao acaso subestima o atacante, que escolhe pontos informativos.

**Casa e trabalho.** O par (local de moradia, local de trabalho) é o quase-identificador mais forte. Em dados do censo dos EUA, o conjunto de anonimato mediano de um trabalhador cujo par é conhecido foi 1 no nível de quarteirão, 21 no nível de setor e 34.980 no nível de condado. Inferir casa (ponto mais frequente à noite) e trabalho (ponto mais frequente em horário comercial) a partir de uma trajetória é trivial; a ligação a um nome vem de dados externos (endereço público, redes sociais, fotos geomarcadas).

**Reidentificação publicada como anônima.** Um conjunto público de corridas de táxi teve identificadores substituídos por resumos criptográficos de espaço de entrada minúsculo, que foram revertidos; a partir disso, cruzando horário e local com fotos e notícias, mostraram-se viagens de pessoas específicas e agrupamentos de destinos noturnos que apontavam endereços residenciais. Lição: pseudonimizar identificador com função determinística sobre domínio pequeno é equivalente a não proteger; trajetória com origem e destino exatos expõe endereços.

**Famílias de técnica.**

| Família | Ideia | Garantia | Fraqueza principal |
|---|---|---|---|
| Redução de precisão | Arredondar coordenadas ou mapear para célula de grade | Nenhuma formal; erro máximo conhecido | Fronteiras de célula, observação repetida, unicidade em lei de potência |
| Generalização espacial e temporal | Trocar ponto por região e instante por intervalo | Conjunto de anonimato se região contém k pessoas | Depende da densidade; vaza em baixa densidade e em séries |
| Camuflagem com k-anonimato de localização | Região mínima que contém ao menos k usuários naquele intervalo | Reidentificação por localização ≈ 1/k, sem outras informações | Requer intermediário confiável; pedidos sobrepostos e ligáveis quebram a garantia |
| Perturbação com ruído (indistinguibilidade geográfica) | Reportar ponto aleatório em torno do real, com densidade decrescente na distância | Probabilidade de saída varia no máximo por e^(ε·d) entre posições a distância d | Orçamento de privacidade soma a cada liberação sobre o mesmo ponto |
| Ocultação de áreas sensíveis e de início e fim | Suprimir trechos dentro de raio de locais sensíveis | Nenhuma formal | Borda do raio revela o centro; direção e malha viária permitem extrapolar |
| Agregação com limiar | Publicar contagens por célula e intervalo, suprimindo abaixo de k **titulares distintos**, com teto de contribuição por titular | Nenhuma formal sem ruído adicional | Ataque de diferença entre consultas sobrepostas, células complementares |

**Indistinguibilidade geográfica.** Mecanismo K satisfaz ε-indistinguibilidade geográfica se, para quaisquer posições x e x', a razão entre as probabilidades de uma saída qualquer é no máximo e^(ε·d(x,x')), com d a distância euclidiana. O nível de proteção dentro de raio r é ℓ = ε·r; o usuário especifica (ℓ, r) e obtém ε = ℓ/r. ε depende da unidade (por metro ou por quilômetro). O mecanismo clássico é o Laplace planar: densidade proporcional a e^(−ε·d) em torno do ponto real; ângulo uniforme e raio com distribuição Gama de forma 2 e escala 1/ε, logo ruído médio de 2/ε. Exemplo: ℓ = ln 4 dentro de r = 200 m dá ε ≈ 0,0069 por metro e ruído médio ≈ 290 m. A noção é uma generalização de privacidade diferencial para localização; o ruído protege a posição individual, ao contrário da privacidade diferencial clássica, que protege a presença de um registro num conjunto de dados.

**Composição.** Liberar n posições, cada uma com ε, dá nε para a tupla; n consultas independentes com o mesmo ponto também dão nε. É a mesma regra de composição simples da privacidade diferencial (os ε somam); a composição avançada troca soma linear por crescimento aproximado com raiz de k ao custo de uma probabilidade de falha δ' pequena. O mecanismo original não trata correlação entre pontos de uma trajetória, que pode reduzir a proteção real. Pós-processamento de uma saída já ruidosa não consome orçamento adicional.

**Exposição indireta por distância ou ordenação.** Uma API que devolve distância ao alvo, ou apenas ordena candidatos por distância, é um oráculo. Com um ponto de referência controlado pelo atacante, comparar a posição do alvo na lista contra um usuário-sonda movido em passos permite busca binária da distância (da ordem de 10 consultas); duas referências dão dois candidatos de posição e uma terceira escolhe o correto (trilateração); a média sobre muitas referências reduz o erro. Esconder o número da distância não resolve, porque a ordem vaza o mesmo. Em testes publicados contra um aplicativo real, o erro médio chegou a ~4,5 m com 50 conjuntos de referência. Ruído novo a cada resposta é anulado por média de consultas repetidas.

**Níveis de coleta.** Plataformas móveis oferecem permissão de posição aproximada (célula de ordem de quilômetros quadrados) e precisa (dezenas de metros), acesso em primeiro plano e em segundo plano, e acesso de uso único. O usuário pode conceder só aproximada mesmo que o aplicativo peça precisa; o sistema deve continuar funcionando assim. Coleta em segundo plano é mais invasiva e as plataformas a restringem a funcionalidades centrais.

## Regras

1. **DEVE** definir, por funcionalidade, a precisão mínima que atende ao propósito (bairro, cidade, célula de 1 km, ponto exato) e degradar a posição no dispositivo antes do envio quando for possível. Porque: o dado que nunca saiu do cliente não vaza e não precisa de retenção.
2. **DEVE** tratar uma trajetória, mesmo sem identificador direto, como dado pessoal identificável. Porque: poucos pontos a isolam e dados externos fecham a ligação ao nome.
3. **DEVE** tratar o par casa-trabalho, pontos noturnos frequentes e início e fim de percurso como dado pessoal de alto risco, com a mesma proteção de endereço. Porque: são os quase-identificadores mais fortes.
4. **DEVE** funcionar de forma útil com permissão aproximada e pedir precisão só no momento e na funcionalidade que a exigem, com justificativa clara. Porque: o usuário pode negar ou reduzir, e o pedido contextual preserva a confiança.
5. **DEVE** associar a coleta a propósito declarado, descartar a posição quando o propósito termina e permitir ao usuário atualizar e apagar o que for retido. Porque: retenção ilimitada converte consulta pontual em histórico de vida (para direitos do titular e retenção em geral, ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/INDICE.md)).
6. **DEVE** exigir permissão explícita antes de compartilhar posição com terceiros ou entre usuários, e dar controle de revogação visível. Porque: reencaminhamento sem consentimento é o vazamento mais comum.
7. **DEVE** dar expiração obrigatória ao compartilhamento de posição entre usuários (duração escolhida, fim automático, indicador persistente de que está compartilhando). Porque: compartilhamento esquecido vira rastreamento.
8. **DEVE** limitar coleta em segundo plano a funcionalidades que a exigem, com indicador de uso ativo. Porque: é a coleta contínua que produz trajetórias identificáveis.
9. **DEVE** quantizar posição de outros usuários antes de calcular distância ou ordem em qualquer API de proximidade entre usuários: mapear a posição para célula de grade fixa no servidor e calcular a partir do centro da célula. Porque: sem isso a distância e a ordenação formam oráculo de trilateração.
10. **DEVE** tornar a resposta de proximidade determinística por par (consultante, alvo, célula) ou limitar a cadência de consultas, em vez de adicionar ruído novo a cada requisição. Porque: ruído renovado é eliminado por média de consultas repetidas.
11. **DEVE** impor um piso de precisão de ordenação: usuários dentro de uma distância mínima são indistinguíveis na ordem e na distância exibida. Porque: abaixo do piso a busca binária não ganha resolução.
12. **DEVE** limitar a taxa de consultas de proximidade por conta e por dispositivo, e detectar contas-sonda (muitas contas novas com posições simuladas e saltos). Porque: a trilateração com sondas exige muitas consultas e controle de posições.
13. **DEVE** publicar agregados de mobilidade só depois de agregar, com tamanho mínimo de célula, limiar mínimo de **titulares distintos** por célula e janela (nunca de eventos ou leituras), teto de contribuição por titular aplicado antes de contar, supressão de células abaixo do limiar, e testar o resultado contra o ataque de diferença ([anonimização](../ciclo-de-vida-dos-dados/12-anonimizacao.md), regras 4 e 11). Porque: vinte leituras noturnas de uma pessoa passam em limiar de eventos e publicam a casa dela; consultas sobrepostas isolam indivíduos.
14. **DEVE** registrar o orçamento de privacidade consumido quando usar ruído calibrado: por usuário (com o teto de contribuição que fixa a sensibilidade), por janela de tempo, somando liberações do mesmo ponto ou de pontos correlacionados. Porque: os ε somam e a proteção nominal de uma liberação não vale depois de muitas.
15. **DEVERIA** aplicar ruído de indistinguibilidade geográfica no dispositivo quando o servidor não for confiável, escolhendo ℓ e r por funcionalidade e documentando o nível. Porque: o usuário não depende do servidor e a garantia é formal.
16. **DEVERIA** aplicar camuflagem com k-anonimato de localização só quando houver intermediário confiável e densidade suficiente, e com piso de área mínima. Porque: em baixa densidade a região cresce até perder utilidade e a garantia depende da confiança no intermediário.
17. **DEVERIA** ocultar início e fim de percurso por zona de privacidade com centro deslocado aleatoriamente ou ancorado numa célula, em vez de círculo centrado no endereço real. Porque: pontos cortados na borda de um círculo exato revelam o centro (a casa).
18. **DEVERIA** publicar trajetória individual só quando indispensável, e então remover trechos iniciais e finais, generalizar tempo, reamostrar e quebrar a série em segmentos sem identificador estável. Porque: reduz unicidade e ligação entre segmentos.
19. **DEVERIA** pesquisar a viabilidade de não liberar o dado: a lição do conjunto de táxis é que a pergunta correta antecede a técnica. Porque: nenhuma técnica local garante proteção contra auxiliar externo arbitrário.
20. **EVITAR** substituir identificador por resumo criptográfico sem segredo, ou por contador estável, e declarar o dado anônimo. Porque: reversão por força bruta em domínio pequeno e ligação por trajetória invalidam a promessa.
21. **EVITAR** esconder só o número da distância na interface enquanto a ordenação permanece exata. Porque: a ordem vaza a mesma informação.
22. **EVITAR** enviar coordenadas precisas ao servidor "por via das dúvidas" e arredondar só na exibição. Porque: o dado exato armazenado vaza por invasão, intimação e uso secundário.
23. **EVITAR** compartilhar posição exata em segundo plano como padrão. Porque: o padrão define o comportamento da maioria dos usuários.
24. **DEVE** tratar fornecedor de geocodificação, rota, matriz e mapa como destinatário de posição de pessoa: enviar a menor precisão que a função aceita, sem identificador estável de usuário, por intermédio do servidor quando possível; definir o papel do fornecedor (operador ou controlador), com contrato e registro, e incluir o fluxo na avaliação de impacto exigida para localização contínua ([privacidade por design](../seguranca-por-design/19-privacidade-por-design.md), regras 4, 24, 48 e 49). Porque: a origem da rota é a casa, e o endereço do bloco de mapa em zoom alto diz onde a pessoa está olhando.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A funcionalidade só precisa de região (clima, conteúdo local, loja da cidade) | Coletar posição aproximada ou mapear para célula grande no cliente e enviar só a célula | Coletar precisa só no instante necessário, uso único, e descartar |
| Precisa de ponto exato por tempo definido (navegação, entrega em curso) | Permissão em primeiro plano, retenção mínima, encerrar coleta ao fim da tarefa | Se for sessão contínua, justificar segundo plano e indicar uso ativo |
| Precisa de proximidade entre usuários (ver quem está por perto) | Quantizar posição em célula no servidor, calcular a partir do centro, piso de ordenação, limite de taxa, resposta determinística | Se for só filtro (dentro de raio fixo), usar célula e confirmar contra trilateração antes de liberar |
| Compartilhar posição entre usuários | Consentimento por destinatário, expiração obrigatória, indicador persistente, revogação a qualquer momento | Sem expiração: não implementar |
| Publicar mapa de calor ou fluxo agregado | Limitar a contribuição por titular, agregar por célula e janela, limiar de titulares distintos, supressão de células abaixo dele, atrasar publicação | Se o público for restrito e confiável, contratos de uso e acesso controlado em ambiente fechado |
| Contagens precisam de garantia formal e serão publicadas repetidamente | Ruído calibrado sobre os agregados (não sobre pontos), orçamento por janela, pós-processamento livre | Sem orçamento controlável: restringir a frequência e o detalhe de publicação |
| Servidor não é confiável e o serviço aceita erro de centenas de metros | Ruído de indistinguibilidade geográfica no dispositivo | Se erro aceitável for de dezenas de metros, aceitar nível fraco e documentar |
| Há intermediário confiável e alta densidade | Camuflagem com k-anonimato, região mínima, evitar pedidos sobrepostos | Baixa densidade: reduzir resolução temporal ou cair para precisão fixa grossa |
| Trajetória precisa ser publicada | Remover início e fim, reamostrar, generalizar tempo, quebrar a série em segmentos sem identificador estável | Se a análise exige trajetória completa por pessoa: não publicar; oferecer consulta em ambiente controlado |
| Múltiplos papéis consultam (suporte, motorista, administrador, usuário final) | Precisão por papel: o menor nível que cumpre o papel, e posição exata só com vínculo ativo e registro de acesso | Sem vínculo: célula grossa ou nenhuma (controle de acesso geral em [identidade-e-acesso](../identidade-e-acesso/INDICE.md)) |

> Nota (posição minoritária): parte da literatura recente e de aplicações práticas defende que, para dados de mobilidade individuais, nenhuma generalização local garante anonimato e que só se deve liberar agregados com privacidade diferencial formal ou dados sintéticos gerados com orçamento. A posição dominante e adotada aqui é graduada: usar a técnica mais fraca que atende ao risco, com agregação como padrão e privacidade diferencial quando o dado sai para público externo ou repete. Em sentido oposto, k-anonimato de localização é criticado por depender de intermediário e de densidade; seu uso aqui é limitado a casos com ambos.

> Nota (mitigação de ordenação): relatos divergem sobre quanto resolve cada defesa contra trilateração; arredondar coordenadas para 3 casas decimais foi aplicado por alguns fornecedores (célula de ~110 m), e um piso de ~50 m aparece em outro caso. Trate esses valores como ordens de grandeza, não como garantia: valide contra o ataque com sondas.

## Checklist

**Ao planejar**
- [ ] Cada funcionalidade tem a precisão mínima definida, e a coleta se limita a ela.
- [ ] Há versão da funcionalidade que funciona com posição aproximada.
- [ ] A degradação de precisão ocorre no dispositivo, antes do envio, onde possível.
- [ ] Propósito, retenção e momento de descarte da posição estão definidos.
- [ ] Coleta em segundo plano é justificada ou removida.
- [ ] Compartilhamento entre usuários tem consentimento por destinatário, expiração e indicador persistente.
- [ ] A API de proximidade foi modelada como oráculo: quantização, piso de ordenação, determinismo, limite de taxa.
- [ ] A precisão por papel de quem consulta está definida (usuário, suporte, administrador, terceiros).
- [ ] Qualquer publicação de trajetória ou agregado tem avaliação de risco (unicidade, ataque de diferença) antes.
- [ ] Fornecedores que recebem posição (geocodificação, rota, matriz, mapa) estão listados, com precisão enviada, papel e contrato.
- [ ] Orçamento de privacidade, se houver ruído calibrado, tem unidade, escopo e contabilidade.

**Ao revisar**
- [ ] Nenhum identificador estável liga pontos de usuário em dados "anônimos".
- [ ] Resumos criptográficos de identificadores usam segredo ou foram substituídos por identificadores aleatórios não reversíveis.
- [ ] Casa, trabalho e início e fim de percurso não saem em dados publicados em precisão exata.
- [ ] A resposta de distância ou ordem não permite busca binária (testado com contas-sonda).
- [ ] Ruído de proximidade não é renovado a cada requisição sem limite.
- [ ] O limiar conta titulares distintos, com teto por titular (teste: uma pessoa com muitas leituras não faz a célula aparecer).
- [ ] Células agregadas abaixo do limiar são suprimidas, inclusive por diferença entre consultas sobrepostas e por complemento de totais.
- [ ] Zonas de privacidade não são círculos exatos centrados no endereço real.
- [ ] Posição exata armazenada tem retenção, acesso por papel e registro de acesso.
- [ ] Compartilhamento entre usuários expira e pode ser revogado.
- [ ] O app funciona quando o usuário concede só posição aproximada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Conjunto de dados "anonimizado" removendo nome e id, mas com trajetória completa por usuário | Tratar como identificável; agregar ou generalizar com teste de unicidade; não publicar |
| Identificador substituído por resumo criptográfico de entrada pequena e sem segredo | Usar identificador aleatório novo por finalidade e rotacionado; ou segredo gerenciado; ou remover |
| Resposta de API devolve distância exata ou ordem exata de outros usuários | Quantizar, impor piso de ordenação, resposta determinística, limite de taxa |
| Interface esconde a distância mas a lista continua ordenada por distância real | Ordenação por faixa; embaralhar dentro de faixas; remover ordenação quando não essencial |
| Ruído novo adicionado a cada resposta de proximidade | Fixar o ruído por par e janela, ou limitar consultas; contabilizar orçamento |
| Zona de privacidade circular centrada na casa do usuário | Deslocar o centro aleatoriamente ou ancorar em célula; suprimir o trecho inteiro, não só dentro do círculo |
| Publicação de mapa de calor com células de 1 a 3 pessoas | Limiar mínimo de titulares distintos, supressão e fusão de células, atraso na publicação |
| Limiar aplicado ao número de leituras; célula residencial aparece com um só morador | Contar titulares distintos e limitar a contribuição de cada um antes de agregar |
| Coordenada exata do usuário, com identificador de sessão, na chamada ao geocodificador ou ao roteador contratado | Reduzir a precisão, remover o identificador, passar pelo servidor e registrar o fornecedor (regra 24) |
| Duas publicações da mesma área e janelas diferentes permitem subtrair e isolar uma pessoa | Janelas disjuntas, arredondamento de totais, ou ruído com orçamento sobre séries |
| App pede posição precisa em segundo plano na primeira abertura | Pedir aproximada em primeiro plano, subir de nível no contexto de uma funcionalidade |
| Compartilhamento de posição sem prazo de fim e sem indicador | Expiração obrigatória e indicador persistente |
| Servidor armazena coordenadas exatas, arredonda só na exibição | Degradar antes de armazenar (preferencialmente no cliente) |
| Ruído com ε escolhido sem referência de raio ou unidade | Definir (ℓ, r), registrar unidade, calcular ε = ℓ/r e o ruído médio ≈ 2/ε |
| Tratar ε de uma liberação como proteção de longo prazo para usuário observado muitas vezes | Contabilizar nε; limitar liberações por usuário e janela; usar ponto fixo e determinístico ou perturbação sticky |
| Camuflagem com k fixo em área rarefeita (madrugada, zona rural) | Piso de área mínima; ampliar intervalo de tempo; recusar o serviço nessas condições |

## Exemplo agnóstico

Serviço de proximidade entre usuários, com quantização no servidor, piso de ordenação e limite de taxa. Pseudocódigo neutro:

```
CONSTANTES
  LADO_CELULA_M  = 500         // resolução mínima da posição usada para distância
  PISO_ORDEM_M   = 500         // abaixo disso, mesma faixa e mesma ordem aleatória estável
  FAIXA_M        = 500         // largura das faixas de distância exibidas
  CONSULTAS_MAX  = 30 por hora por conta

funcao celula_de(posicao)
  // grade fixa em plano projetado; centro da célula é a posição efetiva
  (x, y) = projetar(posicao)
  i = piso(x / LADO_CELULA_M); j = piso(y / LADO_CELULA_M)
  retorna centro_da_celula(i, j)

funcao proximos(consultante, raio_m)
  se consultas_na_ultima_hora(consultante) >= CONSULTAS_MAX: retorna erro "limite"
  registrar_consulta(consultante)
  c0 = celula_de(posicao_atual(consultante))
  candidatos = usuarios_visiveis_com_celula_a_ate(c0, raio_m + LADO_CELULA_M)
  resultado = []
  para cada u em candidatos
    cu = celula_de(posicao_atual(u))        // nunca usa a posição exata de u
    d  = distancia(c0, cu)
    faixa = teto(max(d, PISO_ORDEM_M) / FAIXA_M) * FAIXA_M
    chave_desempate = hash_com_segredo(segredo_servico, consultante.id, u.id, janela_de_tempo_1h)
    resultado.adicionar({u, faixa, chave_desempate})
  ordenar resultado por (faixa, chave_desempate)   // ordem estável e opaca dentro da faixa
  retorna [{u, "até " + faixa + " m"} para cada item]  // sem distância exata, sem coordenadas

// Agregado publicado: limiar em titulares distintos, com teto de contribuição por titular
funcao publicar_agregado(eventos, celula_m, janela_h, limiar_k, teto_celulas)
  chave_de(e) = (celula(e.posicao, celula_m), janela(e.tempo, janela_h))
  // cada titular conta no máximo 1 vez por célula e janela, e em no máximo teto_celulas células por janela
  contribuicoes = distintos(eventos, por: (titular, chave_de))
  contribuicoes = limitar_por(contribuicoes, grupo: (titular, janela), max: teto_celulas, escolha: aleatória)
  titulares = agrupar_contar(contribuicoes, por: chave)      // contar ANTES de remover o identificador
  para cada (chave, k) em titulares
    se k < limiar_k: suprimir(chave)             // não publicar nem informar o zero
  suprimir_complementares(titulares)             // evita recuperar célula pequena por subtração de totais
  retorna titulares                              // publica pessoas, não leituras

// Ruído de localização no cliente (indistinguibilidade geográfica), ε em 1/m
funcao reportar_com_ruido(posicao_real, nivel_l, raio_m)
  eps = nivel_l / raio_m                         // ex.: l = ln 4, r = 200 -> eps ~ 0,0069 por m
  theta = uniforme(0, 2*pi)
  r = amostra_gama(forma = 2, escala = 1/eps)    // média 2/eps; equivale à inversa da CDF radial
  retorna deslocar(posicao_real, r, theta)       // contabilizar eps por liberação sobre o mesmo ponto
```

Observações: o desempate é estável por par e por hora, então consultas repetidas não permitem média; o piso e a faixa limitam a resolução da busca binária; a posição exata do alvo nunca entra no cálculo. Esse arranjo reduz a trilateração, mas um atacante que controla muitas sondas ainda localiza o alvo no nível da célula (500 m): a resolução máxima do atacante é a célula, e é por isso que a escolha do lado deve vir do propósito.

## Referências

**Livros**
- Cynthia Dwork e Aaron Roth, *The Algorithmic Foundations of Differential Privacy*, cap. 2 (definição de privacidade diferencial e Proposição 2.1 de pós-processamento), cap. 3 (mecanismo de Laplace; composição simples, Teorema 3.16; composição avançada, Teorema 3.20; privacidade de grupo) — https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf — embasa: regra de que os ε somam sob composição, imunidade a pós-processamento, base formal da perturbação com ruído e do orçamento de privacidade.

**Artigos/papers**
- Y.-A. de Montjoye, C. A. Hidalgo, M. Verleysen, V. D. Blondel, *Unique in the Crowd: The privacy bounds of human mobility*, Scientific Reports, 2013 — https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247 — embasa: 4 pontos isolam 95% de 1,5 milhão de traços; lei de potência na perda de unicidade com a redução de resolução; 11 pontos como pior caso.
- M. Andrés, N. Bordenabe, K. Chatzikokolakis, C. Palamidessi, *Geo-Indistinguishability: Differential Privacy for Location-Based Systems*, ACM CCS 2013 — https://ar5iv.arxiv.org/html/1212.1984 (resumo em https://arxiv.org/abs/1212.1984) — embasa: definição, ℓ = ε·r, mecanismo de Laplace planar, discretização e truncamento, composição nε para n liberações.
- M. Gruteser, D. Grunwald, *Anonymous Usage of Location-Based Services Through Spatial and Temporal Cloaking*, MobiSys 2003 — https://www.winlab.rutgers.edu/~gruteser/papers/mobsys03.pdf — embasa: k-anonimato de localização, cloaking adaptativo por quadrantes, limitação por pedidos sobrepostos e ligáveis, dependência de intermediário.
- P. Golle, K. Partridge, *On the Anonymity of Home/Work Location Pairs*, Pervasive 2009 — https://crypto.stanford.edu/~pgolle/papers/commute.html — embasa: conjunto de anonimato mediano 1 (quarteirão), 21 (setor) e 34.980 (condado) para o par casa-trabalho.

**Blogs**
- Anthony Tockar, *Riding with the Stars: Passenger Privacy in the NYC Taxicab Dataset*, 2014 — https://agkn.wordpress.com/2014/09/15/riding-with-the-stars-passenger-privacy-in-the-nyc-taxicab-dataset/ — embasa: reidentificação em dados divulgados como anônimos, falha do resumo criptográfico do identificador, inferência de endereços e hábitos, agregar antes de adicionar ruído.
- Check Point Research, *The illusion of privacy: geolocation risks in modern dating apps*, 2024 — https://research.checkpoint.com/2024/the-illusion-of-privacy-geolocation-risks-in-modern-dating-apps/ — embasa: ataque por trilateração e por ordenação de resultados, precisão obtida, insuficiência de esconder a distância e de ruído renovável, piso de precisão da ordenação.

**Sites/guias de referência**
- W3C, *Geolocation API*, seção de considerações de privacidade — https://www.w3.org/TR/geolocation/#privacy — embasa: permissão explícita, duração limitada, descarte após o propósito, não retransmitir sem permissão, contextos seguros.
- Android Developers, *Request location permissions* — https://developer.android.com/develop/sensors-and-location/location/permissions — embasa: localização aproximada (≈ 3 km²) versus precisa (≈ 50 m), primeiro plano versus segundo plano, acesso de uso único, aplicativo deve funcionar só com aproximada.
- Electronic Frontier Foundation, *Location Privacy* — https://www.eff.org/issues/location-privacy — embasa: riscos de coleta por operadoras, GPS e aplicativos e a sensibilidade jurídica de dados de movimento.
