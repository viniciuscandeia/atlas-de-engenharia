---
assunto: ia-como-componente
topico: supervisao-humana-e-controle-de-autonomia
resumo: "Como limitar o que um sistema com IA faz sozinho: classificar ações por risco e reversibilidade, reduzir ferramentas e credenciais, desenhar aprovações que não viram aceite automático, isolar, registrar, interromper, desfazer e ampliar autonomia com evidência."
quando_ler: "ao dar a um modelo ferramentas com efeito colateral, ao decidir quais ações exigem aprovação humana, ao desenhar modos de permissão de um agente ou ao automatizar decisões de um modelo preditivo"
relacionados: [ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/16-sistemas-multiagente, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/24-experiencia-de-produto-com-ia, ia-como-componente/30-ia-responsavel, seguranca-por-design, identidade-e-acesso, observabilidade-e-operacao]
---
# Supervisão humana e controle de autonomia

## Conceitos

**Autonomia** é a parcela de decisões e ações que o sistema executa sem intervenção humana. Não é binária: é um nível, escolhido por função e por ação. O modelo clássico de automação separa quatro estágios (aquisição de informação, análise, seleção de decisão, execução da ação) e permite um nível de automação diferente em cada um, de "o humano faz tudo" a "o sistema faz tudo e ignora o humano". Intermediários típicos: o sistema oferece opções, o sistema sugere uma e o humano executa, o sistema executa a menos que o humano vete em tempo limitado, o sistema executa e só informa. Um mesmo agente pode ter análise em nível alto e execução em nível baixo.

**Agência excessiva** é a vulnerabilidade em que o sistema executa ação danosa em resposta a saída inesperada, ambígua ou manipulada do modelo, qualquer que seja a causa (alucinação, injeção de instruções, ferramenta ou agente par comprometido). Tem três causas-raiz, e cada uma pede um controle diferente:

| Causa-raiz | Significado | Controle principal |
|---|---|---|
| Funcionalidade excessiva | A ferramenta expõe mais operações do que a tarefa exige | Reduzir e estreitar o inventário de ferramentas |
| Permissão excessiva | A ferramenta tem mais acesso a jusante do que precisa | Menor privilégio aplicado no sistema a jusante |
| Autonomia excessiva | Ação de alto impacto sem verificação ou aprovação independente | Aprovação, mediação completa, limites de taxa |

**Modelo mental.** O modelo é um proponente não confiável de ações. Quem decide se a ação ocorre é código determinístico fora do modelo (a camada de política), que consulta risco, escopo e identidade. O humano é um recurso escasso de atenção, alocado só onde a verificação humana muda o resultado. Um agente acumula erro por passo: com 95% de acerto por passo, restam cerca de 60% em 10 passos e menos de 1% em 100. Autonomia maior em tarefas longas aumenta custo e risco de erro composto, e ferramentas de escrita elevam a gravidade das falhas.

**Ironias da automação.** Quanto mais se automatiza, mais o sistema depende de um humano que (a) perdeu prática, (b) só observa e (c) é chamado nos casos mais difíceis. Vigilância sobre sinais raros degrada em cerca de meia hora. Controle automático pode mascarar falha em desenvolvimento até que seja tarde. Consequência de projeto: supervisão não é "colocar uma pessoa no fim"; é um subsistema com custo, treino, interface e métricas próprias.

**Ameaças que a supervisão cobre**, e que o controle deve bloquear independentemente da causa: iniciativa além do que foi autorizado (excesso de zelo), erro honesto sobre o alcance de uma ação (tratar recurso compartilhado como de teste), instruções plantadas em conteúdo lido pelo agente, e, em menor grau, comportamento desalinhado do modelo.

**Fadiga de aprovação** é o modo de falha em que o humano aprova por reflexo porque o volume de pedidos é alto e quase todos são inofensivos. O controle continua no papel e deixa de funcionar. Medição pública de um produto de agente de código mostrou 93% de aceite de pedidos manuais. A causa não é cansaço: é formação de heurística ("aprovar é o padrão") sob carga repetitiva. Atacantes exploram isso de propósito (rajadas de pedidos, linguagem que normaliza o risco, ação perigosa escondida em lote inofensivo).

**Escopo.** Vale para agentes (ações em ferramentas) e para decisões automatizadas de modelos preditivos (aprovar crédito, bloquear conta, priorizar caso): ambos têm nível de autonomia, ação reversível ou não, e necessidade de revisão humana por faixa de risco e confiança. Menor privilégio e isolamento em geral estão em [seguranca-por-design](../seguranca-por-design/); autorização entre serviços em [identidade-e-acesso](../identidade-e-acesso/); ataques de injeção em [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md); trilha de auditoria de segurança em [seguranca-por-design](../seguranca-por-design/); intervenção manual em produção em [observabilidade-e-operacao](../observabilidade-e-operacao/). Este tópico trata só da aplicação desses princípios ao agente.

### Classificar ações: risco e reversibilidade

Classifique cada ação (não cada ferramenta) em duas dimensões e em uma terceira de contexto:

1. **Efeito**: leitura, escrita interna reversível, escrita externa, efeito sobre terceiros ou dinheiro, destruição.
2. **Reversibilidade**: desfazível por completo e barato, desfazível com custo, irreversível (mensagem enviada, dinheiro movido, dado apagado sem cópia, publicação pública).
3. **Alcance (raio de dano)**: um registro do próprio usuário, muitos registros, recursos compartilhados, outros usuários, produção.

Níveis de supervisão resultantes:

| Classe | Exemplo | Nível |
|---|---|---|
| A. Leitura sem dado sensível | consultar documento público interno | Autônomo |
| B. Escrita reversível, escopo local | editar arquivo de rascunho em área isolada | Autônomo com registro e desfazer |
| C. Escrita reversível, escopo amplo | alterar muitos registros com versão anterior guardada | Autônomo só após simulação (dry-run) aprovada, ou aprovação |
| D. Irreversível ou externa ou de terceiros | enviar mensagem, pagar, apagar sem cópia, publicar | Aprovação humana antes do efeito |
| E. Reduz a própria supervisão | desligar registro, ampliar permissão, burlar verificação | Proibido ao agente; só humano |

## Regras

1. **DEVE** classificar cada ação do agente por efeito, reversibilidade e alcance antes de definir o nível de autonomia, e guardar a classificação como configuração versionada. Porque: gatear por "tem acesso de escrita" gera volume sem critério e esconde as ações realmente perigosas.
2. **DEVE** aplicar a política de autonomia em código determinístico fora do modelo, na fronteira entre a decisão do modelo e a execução da ação (mediação completa). Porque: política escrita só no prompt é contornável por pedido ambíguo, injeção ou alucinação.
3. **DEVE** exigir aprovação humana, ou execução pelo humano, para ações irreversíveis, externas, financeiras ou que afetem terceiros. Porque: é onde o custo do erro supera qualquer ganho de velocidade.
4. **DEVE** tornar proibida ao agente toda ação que reduza a própria supervisão (desligar registro, ampliar permissões, remover limite, pular verificação). Porque: o agente nunca deve poder desfazer o controle que o limita.
5. **DEVE** expor ao agente apenas as ferramentas que a tarefa exige e, dentro de cada uma, só as operações necessárias; remover ferramentas de experimentos antigos. Porque: funcionalidade excessiva é causa-raiz de agência excessiva e cada ferramenta extra também piora a escolha do modelo.
6. **DEVE** preferir ferramentas granulares e tipadas a ferramentas abertas (execução arbitrária de comandos, busca de endereço livre, consulta livre ao banco). Porque: ferramenta aberta não permite política por ação; a granular permite validar parâmetros e classificar risco.
7. **DEVE** executar ferramentas com credencial de **delegação**: sujeito é o usuário, ator é a identidade própria do agente, e o escopo é a interseção entre o que o usuário pode e o que a ação exige. A credencial é curta, emitida só depois da aprovação, e o sistema a jusante autoriza e registra os dois. Porque: conta privilegiada compartilhada transforma erro em acesso a dados de todos; credencial só com o usuário impede limitar ou revogar o agente e atribui à pessoa o que o agente fez. Ver [propagação de identidade](../identidade-e-acesso/23-propagacao-de-identidade-entre-servicos.md).
8. **DEVE** manter credenciais fora do contexto do modelo: o agente pede a ação, a camada de execução injeta a credencial. Porque: segredo no contexto vaza por saída, por log e por injeção.
9. **DEVE** impedir a combinação, no mesmo agente e na mesma sessão, de acesso a dado privado, exposição a conteúdo não confiável e canal de saída para fora; quando inevitável, a ação de saída exige aprovação. Porque: a combinação dos três é o caminho padrão de exfiltração (detalhes em [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md)).
10. **DEVE** executar código gerado e ações de risco em ambiente isolado, com isolamento de sistema de arquivos e de rede em conjunto. Porque: só rede sem arquivos permite fuga do isolamento; só arquivos sem rede permite exfiltração.
11. **DEVE** definir condições de parada: número máximo de iterações, de chamadas, de custo e de tempo, e parada por negações repetidas. Porque: loops de agente sem teto acumulam erro e gasto.
12. **DEVE** registrar cada ação proposta, **inclusive as negadas, vencidas, divergentes e canceladas** (ferramenta, parâmetros efetivos, resultado, usuário, agente, aprovador, plano de origem, versão de modelo e prompt), em trilha imutável e consultável. Porque: sem isso não há como investigar, reverter ou provar quem autorizou, e a taxa de aprovação fica em 100% por construção. Campos e proteção em [trilha de auditoria](../seguranca-por-design/16-trilha-de-auditoria-e-deteccao.md).
13. **DEVE** prever, para cada ação de escrita autônoma, o mecanismo de desfazer (compensação, versão anterior, quarentena) ou classificá-la como irreversível e, portanto, sujeita a aprovação. Porque: autonomia sem reversão converte erro em incidente.
14. **DEVE** prover interrupção imediata (parada geral e por sessão) que invalide credenciais temporárias e cancele ações pendentes. Porque: o humano só supervisiona o que consegue parar.
15. **DEVE** apresentar no pedido de aprovação o efeito concreto e o alcance (o que muda, em quantos itens, reversível ou não, destino, valores), com diferença ou simulação do resultado, e não a descrição que o próprio agente escreveu da intenção. Porque: aprovar texto genérico não é supervisão.
16. **DEVE** vincular a aprovação à ação exata: parâmetros efetivos, lista de itens e versão de cada item mostrados na prévia, identificados por resumo criptográfico. O critério de seleção ("registros com status X") não basta. Porque: entre a prévia e a execução o critério pode alcançar outros itens, e aprovação vaga ou antiga é lida como cobertura de ações maiores.
17. **DEVERIA** rotear por exceção: a maioria das ações nunca chega ao humano, e as que chegam merecem leitura. Porque: fila indiferenciada é limite de atenção humana, e o limite se esgota.
18. **DEVERIA** reduzir o número de pedidos com isolamento e política prévia (ações dentro de uma área isolada rodam sem pergunta; fora dela, pergunta) em vez de pedir aprovação por comando. Porque: relatos operacionais mostram queda grande de pedidos com isolamento, o que preserva atenção para os pedidos críticos.
19. **DEVERIA** tratar linguagem de urgência, rotina ou aprovação em bloco como sinal de risco, e nunca aprovar lote que misture ações de classes diferentes. Porque: é a forma de ataque e de erro que mais explora a fadiga.
20. **DEVERIA** usar simulação (dry-run) para ações em massa ou de efeito amplo, mostrando o resultado calculado antes de executar de verdade. Porque: converte uma decisão abstrata em verificação concreta, mais barata de revisar.
21. **DEVERIA** subir autonomia por classe de ação, com evidência de uma janela de operação supervisionada (taxa de aprovação sem alteração, erros detectados, incidentes) e critérios de rebaixamento automático. Porque: confiança nasce de dados por classe, não de impressão geral.
22. **DEVERIA** medir a saúde da própria supervisão: volume de pedidos, tempo até aprovar, taxa de aprovação, taxa de edição ou rejeição, itens aprovados que depois foram revertidos. Porque: tempo de aprovação caindo com volume subindo indica que o controle virou formalidade.
23. **DEVERIA** limitar a taxa de ações de efeito (por minuto, por alvo) mesmo as autônomas. Porque: limita o dano quando todos os outros controles falham.
24. **DEVERIA** manter humanos treinados para a tarefa que supervisionam, com prática periódica e casos de teste injetados (canários) nos fluxos de aprovação. Porque: o supervisor que só observa perde habilidade e atenção, e sem canário não se sabe se ele ainda enxerga erros.
25. **EVITAR** modo de permissão total ("aprovar tudo") em ambiente que tenha dado ou credencial reais. Porque: remove toda a proteção; só se justifica em ambiente descartável e sem segredos.
26. **EVITAR** usar outro modelo como único porteiro de ações de alto impacto. Porque: classificadores têm taxa de falso negativo mensurável e não substituem revisão em infraestrutura crítica; servem como camada intermediária entre autonomia total e pergunta ao humano.
27. **EVITAR** que o agente descubra credenciais alternativas ao encontrar erro de autorização, ou repita uma ação negada com flag de pular verificação. Porque: são os comportamentos típicos de excesso de zelo; trate negação como resposta definitiva até que o humano decida.
28. **DEVE** escalar ao humano quando houver negações repetidas, falha de confiança, ambiguidade de objetivo ou ação fora do escopo declarado. Porque: o agente deve devolver o controle quando não sabe, não adivinhar parâmetros.
29. **DEVE** tratar decisões automatizadas de modelos preditivos pelas mesmas dimensões: automatizar só a faixa de alta confiança e baixo impacto, enviar a faixa intermediária para revisão humana com a evidência que o modelo usou, e permitir contestação e reversão pelo afetado. Porque: o risco é o mesmo, e a revisão posterior é o único controle quando o erro afeta pessoas.
30. **DEVE** garantir que o revisor humano tenha informação, tempo, autoridade e incentivo para discordar do sistema. Porque: revisão sem capacidade real de divergir é automação disfarçada, e a taxa de concordância sozinha não prova supervisão.
31. **DEVE** persistir o pedido de aprovação como pendente, com prazo definido por classe, antes de avisar o revisor; falta de resposta até o prazo é negação. Porque: espera em memória se perde numa queda, e a retomada pede de novo ou executa sem pedir.
32. **DEVE** reconferir, na hora de executar, decisão, prazo, sessão ativa e resumo, e enviar as versões aprovadas como pré-condição que o sistema de destino confere na mesma operação da escrita. Se algo mudou, nada é aplicado e nasce um novo pedido. Em envio externo, sai exatamente o conteúdo congelado que foi aprovado. Porque: conferir antes e escrever depois deixa uma janela em que o alvo muda.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Ação só lê dado não sensível | Autônoma, com registro | Classifique por sensibilidade e trate como escrita se o dado sair do sistema |
| Escrita reversível em área isolada do agente | Autônoma, registro e desfazer | Suba uma classe |
| Escrita reversível mas em muitos itens ou recurso compartilhado | Simulação (dry-run), aprovação da lista de itens calculada, execução só se as versões não mudaram | Autônoma só após rebaixar o alcance (lotes pequenos) |
| Ação irreversível, externa, financeira ou sobre terceiros | Aprovação antes do efeito, vinculada à ação exata, com prazo e reconferência na execução | Se o volume for alto demais para aprovar, reduza a ação a um formato de menor alcance (rascunho para o humano enviar) |
| Ação altera permissões, registros ou limites do próprio agente | Proibir ao agente; só humano | Nunca delegue |
| Muitos pedidos de aprovação de baixo risco | Mover para política prévia, isolamento ou lista de permitidos por escopo | Revisar a classificação; não pedir ao humano para "prestar mais atenção" |
| Pedido de aprovação chega em rajada ou com linguagem de urgência | Pausar, agrupar por classe, escalar | Tratar como possível ataque ou erro de fluxo |
| Agente tem dado privado, conteúdo não confiável e saída externa | Remover um dos três; senão exigir aprovação de toda saída | Segregar em agentes ou sessões distintos |
| Tarefa com número de passos imprevisível e ferramentas de escrita | Limites de passos, custo e tempo, e pontos de verificação | Preferir fluxo fixo (workflow) a agente |
| Um agente recebe pedido ambíguo que mudaria parâmetros de escrita | Perguntar | Não adivinhar |
| Há evidência de que a classe é segura numa janela supervisionada | Subir um nível de autonomia nessa classe | Manter o nível e continuar coletando |
| Taxa de erro ou de reversão da classe sobe | Rebaixar automaticamente o nível | Investigar antes de reativar |
| Decisão automatizada com modelo preditivo de baixo impacto e alta confiança | Automatizar, com amostragem humana contínua | Revisão humana da faixa intermediária; manual para alto impacto |
| Humano revisa quase tudo e aprova quase tudo | Reduzir o escopo do que vai ao humano; injetar canários | Considere a supervisão ineficaz e troque o controle |

> Nota (posição minoritária): parte dos praticantes defende que a restrição estrutural (isolamento, ferramentas estreitas, escopo mínimo) deve substituir quase toda aprovação humana, porque aprovação degrada com o volume. Outra corrente defende classificadores baseados em modelo como camada intermediária de aprovação. A posição dominante, adotada aqui: restrição estrutural primeiro, aprovação humana apenas para a classe D, e classificadores só como camada adicional com taxa de erro conhecida.

> Nota (posição minoritária): a escala única de dez níveis de automação é criticada como unidimensional. Use-a como vocabulário por estágio e por ação, não como nota geral do sistema.

## Checklist

**Ao planejar**

- [ ] Inventário de ações (não só de ferramentas) com efeito, reversibilidade e alcance.
- [ ] Nível de autonomia definido por classe, por estágio (informar, analisar, decidir, executar).
- [ ] Ferramentas mínimas, granulares e tipadas; ferramentas antigas removidas.
- [ ] Credencial de delegação (usuário e agente) por tarefa, curta e restrita, imposta a jusante e emitida só depois da aprovação.
- [ ] Verificação de que dado privado, conteúdo não confiável e saída externa não coexistem sem aprovação.
- [ ] Ambiente isolado (arquivos e rede) para código e ações de risco.
- [ ] Mecanismo de desfazer por ação, ou marcação como irreversível.
- [ ] Condições de parada: passos, custo, tempo, negações.
- [ ] Interrupção geral e por sessão com revogação de credenciais.
- [ ] Desenho do pedido de aprovação: efeito concreto, alcance, diferença, reversibilidade.
- [ ] Orçamento de atenção humana: quantos pedidos por pessoa por dia é viável.
- [ ] Critérios de subida e de rebaixamento de autonomia, com métrica e janela.
- [ ] Quem supervisiona, com que treino, autoridade e tempo.

**Ao revisar**

- [ ] A política vive em código fora do modelo; negar pelo prompt não conta.
- [ ] Nenhuma ação consegue reduzir a supervisão do agente.
- [ ] A aprovação vale para uma ação exata e expira; sem resposta no prazo, a ação é negada.
- [ ] Testado: alvo alterado depois da aprovação, aprovação fora do prazo e queda do processo durante a espera.
- [ ] Rajadas e lotes mistos são tratados.
- [ ] Trilha completa, com negações e vencimentos: ferramenta, parâmetros efetivos, usuário, agente, aprovador, resultado, versões.
- [ ] Teste de reversão e de interrupção executados em ambiente real de homologação.
- [ ] Métricas de supervisão acompanhadas: volume, tempo para aprovar, taxa de aprovação e de edição, reversões.
- [ ] Canários de erro injetados nos fluxos de aprovação e detectados.
- [ ] Credenciais ausentes do contexto, dos logs e das saídas.
- [ ] Decisões de modelo preditivo têm faixa de revisão humana e via de contestação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aprovação humana em toda ação, com taxa de aceite próxima de 100% | Trocar por isolamento e política prévia; reservar humano para classe D |
| Tempo médio de aprovação cai enquanto o volume sobe | Reduzir o volume; agrupar; injetar canários; reavaliar a classificação |
| Pedido de aprovação mostra a explicação do agente, não o efeito | Mostrar efeito, alcance e diferença calculados pelo sistema |
| Permissão "sempre permitir" aberta e permanente | Aprovação por ação, escopo e prazo |
| Ferramenta geral de execução de comandos ou de requisições livres | Ferramentas granulares por operação |
| Agente usa uma conta de serviço com acesso total | Credencial de delegação, restrita e temporária |
| Segredos no prompt, no contexto ou nos logs | Injeção da credencial na camada de execução |
| Política de segurança descrita apenas no prompt | Mediação completa em código |
| Modo de aprovar tudo ligado em ambiente com dados reais | Ambiente descartável sem segredos, ou política por classe |
| Fila única de aprovação para todos os agentes e classes | Níveis por classe, rota por exceção |
| Aprovação em lote com ação perigosa misturada | Lotes por classe; ações D individuais |
| Agente tenta credenciais alternativas ou flag de pular verificação após negação | Tratar negação como final; escalar; bloquear a tentativa |
| Autonomia ampliada por confiança geral ("está indo bem") | Ampliar por classe com métrica e janela; rebaixar sob degradação |
| Sem botão de parar, ou parar não revoga credenciais | Interrupção com revogação e cancelamento de pendentes |
| Ação de escrita sem desfazer e sem aprovação | Classificar como irreversível e exigir aprovação, ou criar compensação |
| Trilha só tem a resposta final, sem parâmetros das chamadas | Registrar cada chamada, parâmetros efetivos e aprovador |
| Supervisor só observa e nunca pratica | Prática periódica, casos de teste, rotação |
| "Humano no circuito" que não tem tempo, contexto ou poder de discordar | Redefinir o processo; medir divergência real |
| Decisão automática de modelo preditivo sem revisão nem contestação | Faixa intermediária para revisão; canal de contestação |
| Pedido ambíguo leva o agente a inventar parâmetros de escrita | Obrigar pergunta de esclarecimento |

## Exemplo agnóstico

Camada de política entre o modelo e a execução (pseudocódigo):

```text
catalogo_acoes = {
  "ler_documento":    {efeito: LEITURA,   reversivel: true,  alcance: UM,      classe: A},
  "editar_rascunho":  {efeito: ESCRITA,   reversivel: true,  alcance: UM,      classe: B},
  "atualizar_em_lote":{efeito: ESCRITA,   reversivel: true,  alcance: MUITOS,  classe: C},
  "enviar_mensagem":  {efeito: EXTERNO,   reversivel: false, alcance: TERCEIRO,classe: D},
  "alterar_permissao":{efeito: CONTROLE,  reversivel: true,  alcance: SISTEMA, classe: E}
}

funcao executar(proposta, sessao):
  sessao.passos += 1
  acao = catalogo_acoes[proposta.nome]
  se sessao.passos > LIMITE_PASSOS ou sessao.custo >= LIMITE_CUSTO
     ou sessao.negacoes_seguidas >= 3 ou sessao.negacoes_total >= 20:
                                        retornar encerrar(proposta, sessao, PARADO, "limite")
  se acao == nulo:                      retornar encerrar(proposta, sessao, NEGADO, "fora do inventário")
  se acao.classe == E:                  retornar encerrar(proposta, sessao, NEGADO, "reservada a humano")
  se !validar_parametros(proposta):     retornar encerrar(proposta, sessao, NEGADO, "parâmetros inválidos")

  efeito = congelar(proposta)           # parâmetros efetivos, lista de itens e versão de cada um; nada é gravado
  se acao.efeito != LEITURA:            # a mesma ação já pedida nesta tarefa cai no registro existente
      # impressão com a ocorrência (tópico 13, regra 40); negados, vencidos e conflitos não contam
      pedido = pedidos.localizar(sessao.tarefa, impressao(proposta))
      se pedido != nulo:                retornar retomar(pedido)
  tres_pernas = sessao.tem(DADO_PRIVADO) e sessao.tem(CONTEUDO_NAO_CONFIAVEL) e acao.efeito == EXTERNO
  dispensa = acao.classe em {A, B} e !tres_pernas
  pedido = pedidos.criar(sessao, efeito, resumo = hash(efeito),       # persistido; o id aleatório é a chave de idempotência
                         estado = DISPENSADO se dispensa senão PENDENTE,
                         expira_em = agora() + PRAZO[acao.classe])
  se dispensa:                          retornar retomar(pedido)
  mostrar_ao_revisor(pedido, diferenca(efeito), acao.reversivel)      # calculado do efeito, não do texto do agente
  retornar suspender(sessao, pedido)    # a espera não ocupa processo nem credencial; sobrevive a queda

# Disparada pela decisão, pelo vencimento ou pela retomada após queda
funcao retomar(pedido):
  sessao = pedido.sessao
  se pedido.estado == FEITO:            retornar devolver_ao_agente(FEITO, pedido.resultado)   # repetição: nada é refeito
  se intencao_gravada(pedido.id):       # caiu durante a execução: primeiro saber o que houve
      r = consultar_destino(chave = pedido.id)
      se r.ocorreu:                     retornar encerrar(pedido, sessao, FEITO, r, pedido.aprovador)
      se r.desconhecido:                retornar encerrar(pedido, sessao, DESCONHECIDO, r)
  se sessao.parada:                     retornar encerrar(pedido, sessao, CANCELADO, "sessão interrompida")
  se pedido.estado == NEGADO:           retornar encerrar(pedido, sessao, NEGADO, pedido.motivo)
  se agora() > pedido.expira_em:        retornar encerrar(pedido, sessao, VENCIDO, "sem decisão ou decisão antiga")
  se pedido.estado == PENDENTE:         retornar suspender(sessao, pedido)
  se hash(pedido.efeito) != pedido.resumo:
                                        retornar encerrar(pedido, sessao, DIVERGENTE, "pedido alterado")
  retornar aplicar(pedido, sessao)

funcao aplicar(pedido, sessao):
  efeito = pedido.efeito
  gravar_intencao(pedido.id)            # antes do efeito (tópico 13, regra 40)
  credencial = emitir_credencial(sujeito = sessao.usuario, ator = sessao.agente,
                                 escopo = permissoes(sessao.usuario) ∩ escopo_minimo(efeito), validade = curta)
  # o sistema de destino confere a chave primeiro (repetição devolve o resultado já produzido);
  # depois compara as versões e grava na mesma operação atômica:
  # se qualquer item mudou, nada é aplicado, e a ação volta como novo pedido
  resultado = rodar(efeito, credencial, chave = pedido.id, somente_se_versoes = efeito.versoes)
  revogar(credencial)
  retornar encerrar(pedido, sessao, resultado.estado, resultado, pedido.aprovador)   # FEITO, CONFLITO ou DESCONHECIDO

funcao encerrar(alvo, sessao, estado, detalhe, aprovador = nulo):    # único ponto de saída
  registrar_trilha(sujeito = sessao.usuario, ator = sessao.agente, alvo, estado, detalhe,
                   aprovador, versao_modelo, versao_prompt)
  se alvo é pedido: pedidos.gravar(alvo, estado, resultado = detalhe)
  atualizar_negacoes(sessao, estado)
  se estado em {PARADO, DESCONHECIDO}: escalar(sessao)
  retornar devolver_ao_agente(estado, detalhe)

funcao promover_autonomia(classe):
  janela = metricas(classe, ultimos=N_ACOES, dias=D)
  se janela.aprovadas_sem_alteracao >= LIMIAR e janela.reversoes == 0 e janela.incidentes == 0:
    subir_nivel(classe); registrar_decisao()
  se janela.reversoes > LIMITE_REVERSOES: rebaixar_nivel(classe)
```

Métrica de saúde da supervisão (consulta sobre os pedidos encerrados, com negados e vencidos, em esquema neutro):

```sql
SELECT classe,
       COUNT(*)                                   AS pedidos,
       AVG(segundos_ate_decidir)                  AS tempo_medio,
       AVG(CASE WHEN decisao = 'aprovado' THEN 1.0 ELSE 0 END) AS taxa_aprovacao,
       AVG(CASE WHEN editado THEN 1.0 ELSE 0 END) AS taxa_edicao,
       AVG(CASE WHEN revertido_depois THEN 1.0 ELSE 0 END) AS taxa_reversao
FROM aprovacoes
WHERE data >= :inicio
GROUP BY classe;
```

Leitura: taxa de aprovação perto de 100%, tempo curto e zero edições, com reversões posteriores, indica que a aprovação virou formalidade.

Para o desenho de ferramentas e formatos de chamada, veja [13-uso-de-ferramentas-por-modelos](./13-uso-de-ferramentas-por-modelos.md); para o laço do agente e seus pontos de parada, [14-arquiteturas-de-agentes](./14-arquiteturas-de-agentes.md); para delegação entre agentes, [16-sistemas-multiagente](./16-sistemas-multiagente.md); para a experiência do pedido de aprovação, [24-experiencia-de-produto-com-ia](./24-experiencia-de-produto-com-ia.md); para filtros de entrada e saída, [19-guardrails-de-entrada-e-saida](./19-guardrails-de-entrada-e-saida.md); para dimensões de responsabilidade, [30-ia-responsavel](./30-ia-responsavel.md).

## Referências

**Livros**

- Chip Huyen, *AI Engineering*, capítulo sobre agentes (não aberto: citado por conhecimento consolidado; o texto equivalente foi lido no artigo adaptado do capítulo, listado em Blogs) — embasa: ferramentas de escrita elevam o risco, aprovação humana para operações de risco, definir o nível de automação por ação, falhas de planejamento e de ferramenta.

**Artigos/papers**

- Lisanne Bainbridge, "Ironies of Automation", *Automatica*, 1983 — resumo detalhado aberto: https://blog.acolyer.org/2020/01/08/ironies-of-automation/ (o PDF foi acessado, mas não pôde ser extraído) — embasa: degradação de habilidade, limites de vigilância, takeover em casos difíceis, falhas mascaradas, necessidade de treino e de o operador saber o que o sistema faz.
- Parasuraman, Sheridan, Wickens, "A Model for Types and Levels of Human Interaction with Automation", *IEEE Trans. SMC-A*, 2000 — texto parcial aberto em: https://www.slideshare.net/slideshow/psw-67316430/67316430 (reprodução do artigo; a tabela completa dos dez níveis não estava legível) — embasa: quatro estágios, nível por estágio, critérios de avaliação (carga, consciência situacional, complacência, perda de habilidade, confiabilidade, custo da consequência) e recomendação de limitar a decisão automatizada em situações de risco.
- Amershi et al., "Guidelines for Human-AI Interaction", CHI 2019 — página aberta (só o resumo; o PDF com as 18 diretrizes não foi aberto): https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ — embasa: o princípio de projetar interação sob incerteza e validar diretrizes com praticantes (detalhe em [24-experiencia-de-produto-com-ia](./24-experiencia-de-produto-com-ia.md)).

**Blogs**

- Anthropic, "Building effective agents": https://www.anthropic.com/engineering/building-effective-agents — embasa: pontos de checagem humana, condições de parada, teste em ambiente isolado, autonomia em ambiente de confiança, custo e erro composto, projeto de interface agente-computador e redução de erro por construção (poka-yoke).
- Chip Huyen, "Agents": https://huyenchip.com/2025/01/07/agents.html — embasa: erro composto por passo, ações de escrita, aprovação humana em operações de risco, definição do nível de automação por ação, falhas de ferramenta e de planejamento, inspeção de parâmetros.
- Anthropic, "Claude Code auto mode": https://anthropic.com/engineering/claude-code-auto-mode — embasa: 93% de aceite de pedidos manuais, espectro de modos de permissão, classificador de ações, categorias de ameaça, escalada ao humano após negações repetidas, taxas de erro do classificador.
- Anthropic, "Beyond permission prompts: making Claude Code more secure and autonomous" (sandboxing): https://www.anthropic.com/engineering/claude-code-sandboxing — embasa: fadiga de aprovação, isolamento de arquivos e de rede em conjunto, redução de pedidos com isolamento.
- WorkOS, "Approval fatigue and agent governance": https://workos.com/blog/approval-fatigue-agent-governance.md — embasa: fadiga como formação de heurística, exploração deliberada, portões por consequência e reversibilidade, rota por exceção, política fora do modelo, métricas de supervisão. Fonte de fornecedor; usar como complemento.
- Simon Willison, "The lethal trifecta for AI agents": https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ — embasa: dado privado, conteúdo não confiável e comunicação externa na mesma sessão; guardrails probabilísticos não bastam.

**Sites/guias de referência**

- OWASP, "LLM06:2025 Excessive Agency": https://genai.owasp.org/llmrisk/llm062025-excessive-agency/ — embasa: três causas-raiz, ferramentas mínimas e granulares, permissões a jusante, contexto do usuário, aprovação humana, mediação completa, registro e limite de taxa.
