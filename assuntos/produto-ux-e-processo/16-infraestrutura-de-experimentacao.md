---
assunto: produto-ux-e-processo
topico: infraestrutura-de-experimentacao
resumo: "Como construir o sistema que atribui unidades a variantes de forma determinística, registra exposição no ponto certo, isola experimentos simultâneos, protege o negócio durante a rampa e valida a proporção amostral antes de qualquer análise."
quando_ler: "ao projetar ou revisar o serviço de atribuição, o registro de exposição, a coordenação de experimentos simultâneos, o desligamento por métrica de proteção ou a verificação de desbalanceamento de proporção amostral"
relacionados: [produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, entrega-continua, engenharia-de-dados-e-analitica, identidade-e-acesso, arquitetura-de-clientes]
---
# Infraestrutura de experimentação: atribuição, exposição e análise

Este tópico trata da engenharia da plataforma de experimentos. O desenho estatístico está em [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md) e a inferência em [15](./15-analise-estatistica-de-experimentos.md). As armadilhas de validade que a infraestrutura não evita sozinha estão em [17](./17-validade-e-armadilhas-de-experimentos.md) e a governança em [19](./19-programa-de-experimentacao-governanca-e-etica.md). Mecanismo e ciclo de vida de feature flags e estratégias de implantação ficam em [../entrega-continua/](../entrega-continua/). Esquema e coleta de eventos de analytics e pipelines de dados ficam em [../engenharia-de-dados-e-analitica/](../engenharia-de-dados-e-analitica/). Aqui esses assuntos aparecem só no ponto em que se ligam à experimentação.

## Conceitos

**Unidade de randomização.** A entidade que recebe a variante: usuário autenticado, identificador de dispositivo/navegador, sessão, requisição, conta/organização, par motorista-passageiro, região. A unidade define consistência da experiência, independência das observações e o que é possível medir. Regra geral: randomizar na granularidade em que o usuário percebe a mudança e na qual não há vazamento entre variantes.

**Atribuição.** Função que mapeia (unidade, experimento) para uma variante. É o coração do sistema. Deve ser determinística (mesma entrada, mesma saída), sem estado central por unidade como padrão (exceções na regra 1), independente entre experimentos e estável quando a alocação cresce.

**Atribuição por hash com sal (salt).** Concatena-se um sal por experimento (ou por camada) ao identificador da unidade, aplica-se um hash de boa difusão e reduz-se o resultado a um número uniforme em um espaço fixo de *buckets* (por exemplo, 10.000). Faixas de buckets são alocadas a experimentos e variantes. Não há tabela unidade-variante: a função recalcula a mesma resposta em qualquer serviço e linguagem, desde que a especificação do hash seja idêntica.

**Exposição (ou diversão/*triggering*).** Momento em que a unidade realmente encontra a diferença entre variantes. Atribuição responde "em que grupo você está"; exposição responde "você chegou a viver o ponto em que os grupos diferem". Só unidades expostas entram na análise de efeito, nos dois braços.

**Registro contrafactual.** No controle, registra-se o evento "teria sido exposto" no mesmo ponto de código em que o tratamento é exposto. Sem ele, a condição de exposição é assimétrica e a comparação é enviesada.

**Domínio, camada e experimento.** Modelo de coordenação de experimentos simultâneos:

- *Domínio*: segmentação do tráfego (fatia do espaço de buckets).
- *Camada*: subconjunto dos parâmetros do sistema. Um parâmetro pertence a uma única camada.
- *Experimento*: segmento de tráfego dentro de uma camada que altera valores de parâmetros dessa camada.
Experimentos de camadas diferentes se sobrepõem de forma independente (cada unidade está em, no máximo, um experimento por camada). Experimentos da mesma camada são mutuamente exclusivos. Domínios podem conter camadas e camadas podem conter domínios.

**Camada de lançamento.** Camada que cobre todo o tráfego e cujos experimentos fornecem um valor padrão alternativo; é o veículo da rampa gradual de uma mudança vencedora sem atrapalhar experimentos em curso.

**Grupo de retenção (*holdout*).** Fração de unidades excluída de um conjunto de mudanças (de um domínio, de um trimestre, de uma superfície) para medir o efeito cumulativo e de longo prazo do que foi lançado.

**Desbalanceamento de proporção amostral (SRM, *sample ratio mismatch*).** O número observado de unidades por variante difere de forma estatisticamente significativa da proporção configurada. É sintoma, não doença: indica que a atribuição, a execução, o processamento de logs ou a análise introduziu viés. Resultados com SRM não são confiáveis até o diagnóstico da causa raiz.

**Métrica de proteção (*guardrail*).** Métrica que não deve piorar além de uma margem, independentemente do ganho na métrica-alvo (latência, taxa de erro, falhas de cliente, receita por usuário). Sustenta o desligamento automático.

**Modelo mental.** A plataforma é um pipeline com quatro blocos: (1) portal e configuração (definir experimento, camada, tráfego, métricas, validar conflitos); (2) serviço de execução (avaliar a atribuição e entregar valores de parâmetros); (3) processamento de logs (juntar atribuição, exposição e métricas por unidade); (4) serviço de análise (calcular métricas, SRM, intervalos). Confiança vem de três propriedades: atribuição correta, exposição bem registrada e dados completos.

## Regras

### Atribuição

1. **DEVE** derivar a variante por função determinística de (sal do experimento, identificador da unidade), sem estado por unidade como padrão; persistir a atribuição quando ela não pode mudar nem sob alteração de configuração (experimento longo, grupo de retenção), conforme a regra 22 de [feature flags](../entrega-continua/07-feature-flags.md). Porque: a função garante a mesma experiência em visitas repetidas e em serviços diferentes sem armazenamento central, mas depende de faixa e sal inalterados.
2. **DEVE** usar sal distinto por experimento (ou por camada), concatenado ao identificador antes do hash. Porque: sem sal único, quem está no controle de um experimento tende a estar no controle de outro, criando atribuições correlacionadas e interação não medida.
3. **DEVE** usar hash de boa difusão (criptográfico truncado ou não criptográfico, 64 bits ou mais), com especificação idêntica (algoritmo, codificação da cadeia, separador, redução ao intervalo) em todos os serviços e linguagens, e validar uniformidade e independência entre experimentos antes de adotar (regra 6). Custo de CPU é critério de escolha, não obrigação. Porque: diferenças mínimas de implementação quebram a consistência entre camadas, e hashes de baixa difusão já produziram SRM e dependência entre experimentos em teste real.
4. **DEVE** separar a decisão de "entra no experimento" (exposição de tráfego, por exemplo 10%) da decisão "qual variante", usando valores derivados do mesmo hash de modo que a primeira só dependa da faixa alta e a segunda da faixa baixa, ou dois hashes com sufixos distintos e **validar** a independência estatística entre os dois. Porque: uma implementação ingênua em que o grau de exposição altera a distribuição dentro dos braços gera SRM quando a exposição é menor que 100%.
5. **DEVE** fazer a rampa de forma monotônica: aumentar a fração de tráfego só adiciona unidades; quem já estava atribuído mantém a variante. Porque: unidade que muda de variante durante o teste contamina ambos os braços e distorce efeitos de aprendizado.
6. **DEVE** testar o serviço de atribuição com testes A/A contínuos e testes estatísticos de uniformidade (qui-quadrado) e de independência entre pares de experimentos. Porque: erros de atribuição são silenciosos e só aparecem como SRM ou como falsos positivos.
7. **DEVE** tornar impossível configurar um experimento para ser atribuído a uma unidade específica; só frações de espaço de buckets. Porque: atribuição manual quebra a randomização. Exceção: lista de override para QA, marcada e excluída da análise.
8. **DEVERIA** manter o serviço de atribuição leve e sem dependência de rede no caminho quente (biblioteca compartilhada e configuração em cache local). Porque: a avaliação ocorre em cada requisição e latência extra degrada a variante, não só o experimento.
9. **EVITAR** reembaralhar unidades (trocar o sal) com experimento em curso. Porque: invalida a consistência e o efeito acumulado.

### Identidade e unidade

10. **DEVE** escolher a unidade de randomização pela granularidade da percepção e do vazamento: usuário autenticado quando há login e a experiência é persistente; dispositivo/navegador quando o tráfego é anônimo; requisição só quando a mudança é invisível ao usuário e sem efeito de aprendizado. Porque: randomizar por requisição faz a mesma pessoa ver as duas variantes; randomizar por usuário quando só o dispositivo é conhecido a fragmenta.
11. **DEVE** usar o mesmo identificador para atribuição, exposição e métricas, e registrar o tipo de identificador. Porque: junções por chaves diferentes são causa clássica de SRM e de perda de dados.
12. **DEVE** tratar a transição anônimo para autenticado: ou manter a atribuição pelo identificador anônimo durante toda a sessão, ou estabelecer regra explícita de promoção do identificador e aceitar (e medir) a fração que troca de variante. Porque: a troca silenciosa de identificador produz usuários nas duas variantes.
13. **DEVE** analisar na mesma unidade em que se randomiza, ou corrigir a variância quando a unidade de análise é menor (por exemplo, métricas por requisição com randomização por usuário). Porque: observações da mesma unidade não são independentes e os intervalos ficam estreitos demais (ver [15](./15-analise-estatistica-de-experimentos.md)).
14. **DEVERIA** randomizar em nível de agrupamento (conta, região, rede, mercado de dois lados) quando houver interferência entre unidades, aceitando perda de poder. Porque: se o tratamento de um usuário afeta o controle de outro, a estimativa individual é viesada (ver [17](./17-validade-e-armadilhas-de-experimentos.md) e [18](./18-alternativas-ao-teste-a-b-classico.md)).
15. **EVITAR** cookies ou identificadores efêmeros como unidade para efeitos de longo prazo. Porque: são apagados e a unidade "renasce" em outra variante.

### Exposição e registro

16. **DEVE** registrar a exposição no ponto de código em que a variante afeta o que o usuário vê ou o que o sistema faz, e não no momento da atribuição ou do carregamento da página. Porque: registrar antes dilui o efeito com unidades que nunca viram a diferença; registrar depois, só no tratamento, enviesa.
17. **DEVE** executar a mesma lógica de exposição no controle (contrafactual): o controle registra o evento quando o tratamento teria sido exposto. Porque: sem simetria a condição de seleção produz SRM e efeito falso.
18. **DEVE** registrar no evento de exposição: unidade, identificador do experimento, variante, versão da configuração, timestamp e identificador da requisição. Porque: permite reconstruir a análise, depurar SRM e deduplicar.
19. **DEVE** deduplicar exposições (primeira exposição por unidade por experimento) e garantir entrega confiável do evento (reenvio idempotente, buffer em cliente). Porque: perda diferencial de eventos entre variantes, por exemplo a variante pesada que faz o cliente travar antes de enviar o log, vira SRM.
20. **DEVERIA** restringir a análise à população exposta e comparar com a população atribuída como verificação cruzada. Porque: o efeito medido sobre os expostos é maior e exige menos tráfego, e a população não exposta deve estar livre de SRM e de efeito.
21. **DEVERIA** registrar a exposição também em chamadas feitas no servidor para o cliente leve (renderização no servidor) e marcar a versão do cliente. Porque: a mesma atribuição pode ser avaliada em vários pontos e é preciso saber em qual a unidade viu a diferença.
22. **EVITAR** condições de exposição que dependam de comportamento posterior influenciado pela variante (clicou, rolou). Porque: seleciona por resultado e cria viés. A condição deve depender apenas de fatos pré-tratamento ou do próprio ponto de contato.

### Onde atribuir: servidor, borda e cliente

23. **DEVE** atribuir no servidor (ou em serviço central de configuração) quando a mudança altera lógica, dados ou renderização de resposta, e propagar a decisão tomada ao cliente em vez de reavaliar. Porque: uma única avaliação evita divergência entre camadas.
24. **DEVERIA** atribuir na borda (CDN, proxy, balanceador) quando a variante muda a página inteira e o desempenho de cache importa, incluindo a variante na chave de cache. Porque: evita ida à origem, mas a chave de cache sem a variante serve conteúdo errado e fragmentar demais derruba a taxa de acerto.
25. **DEVERIA** atribuir no cliente só para mudanças visuais ou de comportamento local, com configuração pré-buscada e valor padrão seguro enquanto a configuração não chega. Porque: a avaliação no cliente expõe o espaço de buckets e dependência de rede, e a espera pela configuração causa cintilação (*flicker*) e perda de exposição.
26. **DEVE**, em cliente móvel, tratar versões antigas do aplicativo: configuração versionada, parâmetros desconhecidos ignorados e sempre com padrão seguro. Porque: não se controla quando o usuário atualiza, e variantes inconsistentes entre versões geram viés de seleção por versão.
27. **EVITAR** mais de um ponto de avaliação independente para o mesmo experimento (servidor e cliente com implementações próprias). Porque: divergência de hash ou de configuração faz a mesma unidade ver variantes diferentes.

### Experimentos simultâneos

28. **DEVE** particionar os parâmetros em camadas e impedir que dois experimentos modifiquem o mesmo parâmetro sem exclusão mútua. Porque: dois experimentos sobre o mesmo parâmetro sem coordenação produzem resultado indefinido.
29. **DEVE** derivar a atribuição por camada com o identificador da camada no sal. Porque: garante ortogonalidade (independência) entre camadas.
30. **DEVE** validar a configuração antes da publicação: campos obrigatórios, unicidade de identificadores, parâmetro na camada correta, existência de controle na mesma camada e com a mesma condição de tráfego, tráfego suficiente, conflitos de faixa de buckets. Porque: configuração é código de risco e erro de configuração é causa comum de experimento inválido.
31. **DEVERIA** manter um domínio não sobreposto (exclusivo) para experimentos que alteram muitos parâmetros ou que se sabe que interagem. Porque: a sobreposição só é segura para mudanças que não interagem.
32. **DEVERIA** compartilhar um grande controle por camada entre vários experimentos quando as condições são idênticas. Porque: reduz o tráfego necessário (relação de tamanho efetivo passa de 2N para cerca de N).
33. **DEVERIA** medir interação entre experimentos concorrentes de camadas diferentes olhando a interseção, e usar camadas de lançamento (grandes) para detectar interações. Porque: experimentos pequenos têm interseção pequena e baixo poder para detectar interação.
34. **DEVE** tratar a alteração de tamanho de um domínio como mudança de risco: ela move tráfego entre domínios e altera o que os experimentos veem. Porque: a mudança é feita sob experimentos ativos.
35. **DEVE**, quando houver condições de elegibilidade (país, idioma, versão), marcar com um identificador "enviesado" o tráfego que satisfaz o critério de desvio mas não nenhuma condição de experimento, e impedir que ele seja atribuído em tipos de desvio posteriores. Porque: esse resíduo é um subconjunto não aleatório e contamina experimentos seguintes.
36. **DEVERIA** usar reuso de buckets (poucos buckets fixos, sal escolhido uma vez, vários experimentos reaproveitando os mesmos buckets) quando houver programa extenso de experimentos exclusivos, e estimar a janela de histórico que pode enviesar o resultado (efeito residual do experimento anterior). Porque: mantém todo o tráfego utilizável com viés limitado e controlável.
37. **EVITAR** reutilizar imediatamente o mesmo conjunto de unidades que acabou de sair de um experimento em outro que mexe no mesmo parâmetro. Porque: efeitos residuais (*carry-over*) contaminam o novo experimento; reembaralhar com novo sal e quarentenar amostras com experiência defeituosa mitiga.

### Rampa, grupos de retenção e desligamento

38. **DEVE** subir a exposição em etapas pré-definidas (por exemplo, canário pequeno, depois frações crescentes), mantendo o equilíbrio entre variantes em todas as etapas e permanecendo em cada etapa tempo suficiente para cobrir ciclo semanal quando o objetivo é medir o efeito. Porque: rampa desigual entre variantes é causa de SRM, e efeito de dia da semana distorce etapas curtas.
39. **DEVE** distinguir rampa de segurança (detecta regressões, tolera decisão rápida) de rampa de medição (detecta efeito, exige poder). Porque: objetivos diferentes pedem durações e critérios diferentes.
40. **DEVE** ter desligamento automático ou semiautomático por métrica de proteção: limites esperados por métrica, alerta imediato fora do intervalo e ação definida (zerar exposição do experimento, voltar ao padrão). Porque: permite testar de forma agressiva sem esperar o fechamento do relatório, e o dano é limitado.
41. **DEVE** definir limites das métricas de proteção como margem de não inferioridade pré-registrada, com correção para múltiplas comparações e testes sequenciais quando monitorado continuamente. Porque: olhar repetidamente sem correção gera falsos alarmes e paralisia.
42. **DEVERIA** monitorar saúde técnica em tempo quase real (erros, latência, falhas de cliente) separadamente das métricas de produto, que exigem mais dados. Porque: regressões técnicas aparecem em segundos; efeitos de produto, em dias.
43. **DEVERIA** manter grupos de retenção por superfície ou período (por exemplo, trimestral): unidades que nunca recebem os lançamentos do período, liberadas ao final após um único teste que expõe a combinação de tudo que foi lançado. Porque: mede o efeito cumulativo e de longo prazo, que testes curtos individuais superestimam ou não veem.
44. **DEVE** excluir os grupos de retenção da atribuição dos novos experimentos do domínio, e aplicar a compensação de tráfego ao alocar (fator igual a 1 dividido pela fração disponível). Porque: sem isso o holdout é contaminado ou o tamanho real dos experimentos fica errado.
45. **EVITAR** iniciar novos experimentos quando o espaço livre cai tanto que o fator de compensação fica grande (a prática de referência é parar acima de cerca de 5). Porque: o espaço desperdiçado explode e o experimento não alcança poder.

### Análise e verificação de SRM

46. **DEVE** executar o teste de SRM antes de qualquer leitura de efeito e bloquear a exibição do resultado quando falhar. Porque: resultado com SRM não é confiável e o painel que mostra o efeito mesmo assim induz decisão errada.
47. **DEVE** usar teste de qualidade de ajuste (qui-quadrado) sobre contagens de unidades por variante contra a proporção configurada, nunca a razão bruta. Porque: a razão não considera o tamanho da amostra.
48. **DEVE** bloquear o resultado quando o teste de SRM der p < 0,0005 e alertar para investigação quando der p < 0,01. É o limiar único deste assunto; os outros tópicos apontam para cá. Porque: o teste roda em todo experimento e todo dia e limiares comuns geram alarmes falsos em massa; p-valor extremamente baixo indica causa grave.
49. **DEVE** rodar a verificação de SRM em cada nível: população atribuída, população exposta, cada segmento relevante (país, plataforma, versão do cliente) e cada dia. Porque: a localização do desvio aponta a causa.
50. **DEVE** calcular as métricas em um único serviço de análise, com definições, filtros (robôs, spam) e computação compartilhados, versionados e testados em integração contínua. Porque: definições divergentes entre equipes tornam resultados incomparáveis.
51. **DEVE** mostrar intervalos de confiança corretos, com indicação de poder insuficiente, e avisar sobre comparações impróprias (entre camadas diferentes) e sobre múltiplas métricas. Porque: sem isso se confundem "não houve efeito" e "dados insuficientes" (ver [15](./15-analise-estatistica-de-experimentos.md)).
52. **DEVERIA** permitir fatiamento por segmento e alertar para mudança de composição (paradoxo de Simpson). Porque: uma mudança agregada pode vir de mistura de segmentos, não do efeito.
53. **DEVERIA** usar períodos pré e pós-experimento com o mesmo tráfego e sem mudança (comparação de controle contra controle) para validar a comparabilidade e detectar efeito de aprendizado. Porque: robôs e vieses de seleção aparecem no pré-período.
54. **DEVERIA** dimensionar experimentos com ferramenta canônica alimentada por testes de uniformidade (A/A) contínuos, que medem variância empírica por tipo de desvio. Porque: experimentos com desvio por usuário têm variância por unidade diferente de desvio por requisição.

### Ciclo de vida e limpeza do código

55. **DEVE** registrar, ao criar o experimento, os responsáveis, a data prevista de encerramento e o ticket de remoção das variantes perdedoras. Porque: sem dono e data, o código condicional vira dívida permanente.
56. **DEVE** remover o ramo perdedor, o parâmetro e a camada de lançamento após a decisão: promover o valor vencedor para o padrão do parâmetro, apagar a camada de lançamento, excluir o código do ramo que perdeu e os testes dele. Porque: cada ramo condicional multiplica a carga de testes e o risco de ativação acidental.
57. **DEVERIA** impor expiração: experimento sem decisão na data limite gera alerta, e depois falha de teste ou de compilação (bomba-relógio) para o código que referencia o parâmetro. Porque: lembretes sozinhos são ignorados.
58. **DEVERIA** limitar o número de experimentos e parâmetros ativos por equipe (para criar um, remove-se outro). Porque: trata os condicionais como estoque com custo de carregamento.
59. **DEVERIA** automatizar a detecção de código morto: parâmetro de experimento encerrado cuja avaliação ainda existe no código gera tarefa ou pedido de alteração automático. Porque: a remoção manual não escala.
60. **DEVE** arquivar a configuração, os resultados e a decisão de cada experimento em repositório consultável. Porque: evita repetir experimentos e permite meta-análise.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há login e a experiência persiste entre dispositivos | Unidade = usuário autenticado, hash do identificador interno | Unidade = identificador de dispositivo/navegador e aceite a perda de consistência entre dispositivos |
| Usuário anônimo vira autenticado durante o experimento | Mantenha a atribuição pelo identificador anônimo até o fim do experimento, ou promova com regra explícita e meça a troca | Não misture identificadores na mesma análise sem tabela de equivalência |
| A mudança é invisível ao usuário (por exemplo, otimização de back-end sem efeito de aprendizado) | Randomização por requisição, mais poder | Randomização por usuário |
| Existe interferência entre unidades (mercado de dois lados, rede social, oferta limitada) | Randomizar por agrupamento ou usar desenho alternativo ([18](./18-alternativas-ao-teste-a-b-classico.md)) | Unidade individual |
| A mudança altera lógica ou dados | Atribuir no servidor e propagar | Cliente leve só para mudança visual local |
| A variante muda a página inteira e a taxa de acerto de cache importa | Atribuir na borda e incluir a variante na chave de cache | Servidor de origem |
| Mudança puramente visual em cliente com configuração pré-buscada | Cliente, com padrão seguro e sem cintilação | Servidor ou borda |
| Dois experimentos mexem no mesmo parâmetro | Mesma camada, mutuamente exclusivos | Camadas diferentes, sobreposição ortogonal |
| Experimentos provavelmente interagem | Domínio exclusivo ou mesma camada | Camadas sobrepostas e análise de interseção |
| Programa extenso de experimentos exclusivos, muitos usuários | Reuso de buckets com estimativa da janela de viés | Reembaralhar com novo sal a cada experimento e quarentenar amostras |
| O espaço livre ficou pequeno (fator de compensação alto) | Pare de iniciar novos experimentos no domínio e revise a alocação | Prossiga normalmente |
| Mudança vencedora precisa ir a 100% | Camada de lançamento com rampa, depois promover ao padrão e apagar a camada | Mudar o padrão direto e perder o controle |
| Precisa medir efeito cumulativo e de longo prazo | Grupo de retenção por período ou superfície | Estimativa somando efeitos individuais (superestima) |
| Métrica de proteção fora do intervalo | Zerar a exposição (desligamento) e notificar o dono | Seguir até o fim do período planejado quando não há dano |
| SRM com p-valor muito baixo | Bloquear o efeito, diagnosticar por etapa (atribuição, execução, logs, análise) | Descartar o experimento se a causa não for corrigível |
| Exposição só ocorre depois de processamento de runtime | Registrar exposição factual no tratamento e contrafactual no controle, no mesmo ponto | Condição de exposição estática no desvio (só se não depender de processamento tardio) |
| Experimento encerrado | Remover ramo, parâmetro e camada de lançamento em prazo fixo | Manter o condicional (tolerável apenas para desligamento de emergência de longa duração, com dono) |

> Nota (posição minoritária): parte das plataformas faz o balanceamento por alocação em tabela (bucket por unidade armazenado) em vez de hash. A posição dominante é o hash com sal, por ser sem estado, mas a alocação explícita é defensável quando se exige auditoria por unidade e atribuição manual para grupos de estudo qualitativo. Outra divergência: alguns times modelam "exposição" apenas no momento da atribuição; a posição dominante é registrar no ponto de contato, com contrafactual, porque a diluição reduz o poder e a seleção assimétrica enviesa.

> Nota (posição minoritária): o desligamento automático total (sem humano) é visto como arriscado por parte dos times, que preferem notificar o dono e deixar a decisão manual, reservando o corte automático a regressões técnicas graves. Adote automático para saúde técnica e semiautomático para métricas de produto.

## Checklist

**Ao planejar**

- [ ] Unidade de randomização definida, com justificativa de percepção, independência e identidade (anônimo, autenticado, dispositivo)
- [ ] Ponto de atribuição escolhido (servidor, borda ou cliente) e ponto de exposição identificado no código
- [ ] Função de atribuição especificada: hash, codificação, sal por experimento/camada, intervalo de buckets, redução ao intervalo
- [ ] Especificação do hash compartilhada em biblioteca única para todos os serviços e linguagens
- [ ] Camada e domínio do experimento definidos; parâmetros alterados pertencem apenas àquela camada
- [ ] Controle na mesma camada e com a mesma condição de tráfego e exposição
- [ ] Contrafactual no controle planejado quando a exposição depende de processamento tardio
- [ ] Tamanho e duração calculados com ferramenta de dimensionamento (variância por unidade correta)
- [ ] Métricas-alvo, de proteção e margens de não inferioridade pré-registradas
- [ ] Etapas de rampa e critérios de avanço definidos; plano de desligamento documentado
- [ ] Grupo de retenção definido para o domínio quando houver programa contínuo de mudanças
- [ ] Dono, data de encerramento e tarefa de remoção do código criados junto com o experimento
- [ ] Validação automática da configuração habilitada (conflitos de faixa, camadas, controle)

**Ao revisar**

- [ ] A/A recente confirma uniformidade e independência da atribuição
- [ ] Teste de SRM passou na população atribuída, na exposta e por segmento relevante
- [ ] Exposição registrada no ponto de contato, deduplicada, com versão de configuração e identificador da requisição
- [ ] Nenhuma unidade trocou de variante durante a rampa
- [ ] Identificador usado em atribuição, exposição e métricas é o mesmo
- [ ] Nenhuma mudança de domínio ou de tamanho de camada com experimentos ativos sem avaliação de risco
- [ ] Métricas calculadas pelo serviço único de análise, com filtros de robôs e spam padronizados
- [ ] Cálculo de intervalos considera a unidade de randomização
- [ ] Interação entre experimentos concorrentes avaliada quando os parâmetros podem se afetar
- [ ] Após a decisão: valor vencedor promovido ao padrão, ramo perdedor, parâmetro, camada de lançamento e testes removidos
- [ ] Resultado e decisão arquivados

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Resultado com efeito alto e proporção de unidades 50,6%/49,4% em milhões | Executar teste de SRM; tratar como invalidado até achar a causa |
| Atribuição consulta tabela central em toda requisição, sem cache nem valor padrão | Hash determinístico com sal; atribuição persistida só onde a regra 1 pede, com cache e valor padrão |
| Mesmo sal em vários experimentos | Sal por experimento/camada; teste de independência |
| Usuário aparece nas duas variantes | Verificar identificadores (anônimo e autenticado), reembaralhamento de sal, versão de cliente |
| Exposição registrada ao carregar a página, mesmo sem a funcionalidade visível | Mover para o ponto de contato; registrar contrafactual |
| Condição de exposição só no tratamento (por exemplo, "usou o campo novo") | Replicar a condição no controle e registrar contrafactual |
| Variante que trava o cliente antes de enviar logs | Entrega confiável de eventos; comparar eventos esperados e recebidos por variante; SRM por versão de cliente |
| Filtro de robôs elimina usuários muito engajados em uma variante | Aplicar o filtro depois de verificar SRM e revisar o critério; corrigir e reanalisar |
| Rampa liberando 10% no tratamento e 5% no controle | Rampa equilibrada e monotônica; aguardar estabilização |
| Experimento com 10% de exposição e SRM apenas nesse grau | Revisar a derivação: exposição e variante a partir do mesmo valor, validar independência |
| Troca de sal com experimento em andamento | Proibir; novo experimento, nova alocação |
| Dois experimentos no mesmo parâmetro sobrepostos | Mesma camada com exclusão mútua; validação de configuração |
| Experimentos de camadas diferentes comparados no painel como se fossem iguais | Sinalizar comparação imprópria; comparar apenas dentro da camada com o controle correspondente |
| Controle de um experimento reaproveita o conjunto exato de unidades do experimento anterior | Reembaralhar ou usar reuso de buckets com janela de viés estimada; quarentena |
| Holdout "informal" que acaba atribuído a novos experimentos | Exclusão explícita na alocação; auditoria |
| Desligamento exige alguém ler o relatório diário | Monitoramento em tempo real com intervalo esperado e ação automática |
| Vários meses depois, condicional do experimento ainda no código | Data de expiração, bomba-relógio, tarefa automática, limite de parâmetros ativos |
| Variante da borda servida a todos por falta da variante na chave de cache | Incluir variante na chave ou desativar cache para o experimento |
| Cliente aplica variante antes de receber configuração (cintilação) | Valor padrão seguro, pré-busca e exposição só após a renderização final |
| Cada equipe calcula suas métricas | Serviço único de análise com definições versionadas |

## Exemplo agnóstico

Pseudocódigo de atribuição determinística com exposição, camada e rampa monotônica.

```
CONST ESPACO = 10000                       // espaço de buckets por camada

funcao bucket(camada, unidade):
    s = camada.sal + "." + camada.id + "." + string(unidade.tipo) + ":" + string(unidade.id)
    h = hash64_bom(s)                      // especificação única em todos os serviços
    return h mod ESPACO                    // inteiro de 0 a 9999

// Configuração de experimento (dado, não código)
experimento = {
  id: "checkout_resumo_v2",
  camada: "checkout",
  faixa: [2000, 3999],                     // 20% do espaço da camada
  variantes: [("controle", 50), ("tratamento", 50)],   // percentuais dentro da faixa
  sal_variante: "checkout_resumo_v2.v1",
  parametros: {"resumo.layout": {"tratamento": "compacto"}},
  condicao: pais == "BR",
  dono: "equipe-pagamentos",
  encerra_em: "2026-03-01",
  ticket_remocao: "TKT-123"
}

funcao atribuir(camada, unidade, contexto):
    b = bucket(camada, unidade)
    para exp em camada.experimentos ordenados por id:
        se b dentro de exp.faixa e exp.condicao(contexto):
            // segunda derivação independente para a variante
            v = hash64_bom(exp.sal_variante + "." + string(unidade.tipo) + ":" + string(unidade.id)) mod 100
            return (exp, escolher(exp.variantes, v))
    // tráfego elegível e não atribuído: marcado como enviesado para tipos de desvio posteriores
    se elegivel_por_desvio(camada, b):
        marcar_residuo_enviesado(unidade)
    return nada

// Rampa monotônica: aumentar a faixa só inclui buckets novos ([2000,3999] -> [2000,5999]);
// quem já estava dentro mantém b e mantém v.

// Devolve sempre (valor, exp, variante); exp = nada quando não há exposição a registrar
funcao ler_parametro(nome, unidade, contexto):
    camada = camada_do_parametro(nome)
    r = atribuir(camada, unidade, contexto)
    se r == nada:
        return (padrao(nome), nada, nada)
    (exp, variante) = r
    se nome nao esta em exp.parametros:    // outro experimento da camada, que não altera este parâmetro
        return (padrao(nome), nada, nada)
    se variante tem valor em exp.parametros[nome]:
        return (exp.parametros[nome][variante], exp, variante)
    return (padrao(nome), exp, variante)   // controle: contrafactual, registra exposição

// Ponto de exposição: ao lado da decisão que muda o que o usuário vê
funcao renderizar_resumo(unidade, contexto):
    (layout, exp, variante) = ler_parametro("resumo.layout", unidade, contexto)
    se exp != nada:
        // sem pré-condição baseada no resultado; contrafactual igual no controle
        registrar_exposicao_uma_vez(unidade, exp.id, variante, versao_config, id_requisicao)
    se layout == "compacto": desenhar_compacto()
    senao: desenhar_padrao()

// Verificação de SRM (antes de qualquer efeito)
funcao verificar_srm(contagens_obs, proporcoes_esperadas):
    n = soma(contagens_obs)
    esperado = [p * n para p em proporcoes_esperadas]
    qui2 = soma((o - e)^2 / e para (o, e) em pares(contagens_obs, esperado))
    p = cauda_qui_quadrado(qui2, graus = len(contagens_obs) - 1)
    se p < 0.0005: return "SRM_BLOQUEIA_RESULTADO"
    se p < 0.01:   return "SRM_ALERTA"
    return "OK"

// Desligamento por métrica de proteção
cada minuto, para cada experimento ativo:
    para cada metrica_protecao:
        se fora_do_intervalo(metrica_protecao, exp, margem, correcao_sequencial):
            exposicao(exp) = 0             // volta ao padrão
            notificar(exp.dono, motivo)
```

Esquema neutro do evento de exposição:

```
exposicao(
  unidade_tipo, unidade_id, experimento_id, variante, camada_id,
  versao_config, id_requisicao, instante, plataforma, versao_cliente
)  -- chave de deduplicação: (experimento_id, unidade_id)
```

## Referências

**Livros**

- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, Cambridge University Press, 2020. Capítulos 4 (plataforma e cultura de experimentação), 12 (experimentos no cliente), 14 (escolha da unidade de randomização), 15 (rampa), 19 (teste A/A), 20 (*triggering*), 21 (SRM e métricas de proteção), 22 (vazamento e interferência) — https://experimentguide.com/ (página aberta: descreve o livro e oferece o capítulo 1; o texto dos demais capítulos não foi aberto: citado por conhecimento consolidado) — embasa: conceito de unidade, exposição, SRM, rampa e métricas de proteção; as regras sobre esses temas estão confirmadas também pelas fontes abertas abaixo.

**Artigos/papers**

- Diane Tang, Ashish Agarwal, Deirdre O'Brien e Mike Meyer, *Overlapping Experiment Infrastructure: More, Better, Faster Experimentation* (KDD 2010) — https://research.google.com/pubs/archive/36500.pdf (aberto) e página de resumo https://research.google/pubs/overlapping-experiment-infrastructure-more-better-faster-experimentation/ — embasa: domínios, camadas, camadas de lançamento, tipos de desvio e ordem, condições, resíduo enviesado, validação de arquivos de configuração, monitoramento em tempo real, dimensionamento, *triggering* e contrafactual, períodos pré e pós.
- Eytan Bakshy, Dean Eckles e Michael Bernstein, *Designing and Deploying Online Field Experiments* (WWW 2014) — https://arxiv.org/pdf/1409.3174 (aberto) — embasa: hash com sal por experimento e variável, namespaces de parâmetros, segmentação em milhares de buckets, exclusão mútua para parâmetros compartilhados e iteração de experimentos.
- Qike Li, Samir Jamkhande, Pavel Kochetkov e Pai Liu, *Assign Experiment Variants at Scale in Online Controlled Experiments* — https://arxiv.org/pdf/2212.08771 (aberto) — embasa: algoritmo de atribuição com exposição e variante derivadas do mesmo hash, rampa monotônica, testes de uniformidade e independência por qui-quadrado, falha de hashes de baixa difusão, SRM causado por atribuição ingênua.
- Aleksander Fabijan et al., *Diagnosing Sample Ratio Mismatch in Online Controlled Experiments: A Taxonomy and Rules of Thumb for Practitioners* (KDD 2019) — resumo e síntese da taxonomia em https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/ (aberto; o PDF direto retornou 404) — embasa: taxonomia (atribuição, execução, processamento de logs, análise, causas transversais), teste qui-quadrado, limiar conservador de p-valor, exemplos de *triggering* assimétrico e de filtro de robôs.
- Netflix (autores do artigo sobre plataforma de análise centrada em ciência), *Engineering for a Science-Centric Experimentation Platform* — https://arxiv.org/pdf/1910.03878 (aberto, texto parcialmente extraído) — embasa: separação entre cálculo de métricas e visualização, serviço único de métricas e testes em integração contínua.
- Somit Gupta et al., *The Anatomy of a Large-Scale Experimentation Platform* (ICSA 2018) — apenas resumo e metadados vistos em resultado de busca; não aberto — não usado como base de regra.
- Ron Kohavi, Randal Henne e Dan Sommerfield, *Practical Guide to Controlled Experiments on the Web* (KDD 2007) — https://exp-platform.com/Documents/GuideControlledExperiments.pdf (aberto) — embasa: independência entre experimentos como requisito do hash; nos testes de 2007, só o MD5, que é criptográfico, não gerou correlação (resultado da época, não condena hashes atuais).

**Blogs**

- Spotify Engineering, *Spotify's New Experimentation Platform (Part 2)* — https://engineering.atspotify.com/2020/11/spotifys-new-experimentation-platform-part-2/ (aberto) — embasa: sal e buckets, reembaralhamento por novo sal, fator de compensação, grupos de retenção trimestrais, SRM, métricas de proteção com não inferioridade, testes sequenciais, ciclo de vida.
- Spotify Engineering, *Spotify's New Experimentation Coordination Strategy* — https://engineering.atspotify.com/2021/03/spotifys-new-experimentation-coordination-strategy/ (aberto) — embasa: reuso de buckets, programas de experimentos exclusivos, viés limitado por janela de histórico, escolha de 1 milhão de buckets.
- Microsoft Research, *A/B testing infrastructure changes at Microsoft ExP* — https://www.microsoft.com/en-us/research/articles/a-b-testing-infrastructure-changes-at-microsoft-exp/ (aberto) — embasa: métricas de proteção de produto além das de back-end, desligamento rápido pela flag, divisão do tráfego cedo, iterações de rampa.

**Sites/guias de referência**

- Martin Fowler (Pete Hodgson), *Feature Toggles* — https://martinfowler.com/articles/feature-toggles.html (aberto) — embasa: experimentos como coortes consistentes por identificador, configuração estática durante o experimento, remoção de toggles por expiração, bombas-relógio e limite de toggles ativos.
- Ronny Kohavi et al., site do livro — https://experimentguide.com/ (aberto) — embasa: existência de cursos e material complementar; sem conteúdo técnico adicional lido.

**Divergências e lacunas registradas**

- A página do Google Books bloqueou o acesso automatizado e não foi usada; o livro conta por conhecimento consolidado nos capítulos indicados, com as regras confirmadas pelos artigos e blogs abertos.
- A fórmula de tamanho efetivo e as constantes 16 e 10,5 do dimensionamento vêm do artigo de Tang et al.; o limiar de SRM da ordem de 0,0005 vem da síntese da taxonomia de Fabijan et al.; o limite de fator de compensação (cerca de 5) é a prática relatada em um único blog, não um consenso.
