---
assunto: seguranca-por-design
topico: abuso-e-fraude
resumo: "Defesa contra o uso malicioso de funcionalidades legítimas (robôs, credenciais vazadas, contas falsas, tomada de conta, raspagem, abuso de promoções, fraude de pagamento) com sinais de risco, fricção adaptativa, regras e pontuação, revisão manual e medição do custo para o usuário honesto."
quando_ler: "ao desenhar cadastro, login, recuperação de conta, checkout, promoções, envio de mensagens, conteúdo gerado por usuário ou qualquer função que entregue valor sem custo ou com custo baixo."
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/07-seguranca-de-uploads, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/19-privacidade-por-design]
---
# Abuso e fraude

## Conceitos

**Abuso** é o uso de uma funcionalidade legítima, exatamente como o sistema a oferece, para obter um resultado que o negócio não pretendia: valor grátis, acesso a conta alheia, dados em massa, capacidade de envio, reputação falsa. Não há bug de memória, injeção ou validação ausente. O código faz o que foi escrito; o que falha é a hipótese de que quem chama a função é um cliente típico, de boa-fé, agindo um por vez. Por isso scanners de vulnerabilidade não encontram esses problemas e por isso patch não resolve.

**Fraude** é abuso com ganho financeiro direto: pagamento com instrumento roubado, estorno indevido, conta tomada e esvaziada, crédito obtido com identidade falsa. A fronteira com abuso é prática; as técnicas de defesa são as mesmas.

**Modelo econômico do atacante.** Todo abuso persistente é um negócio. O atacante opera enquanto `valor extraído por tentativa bem-sucedida × taxa de sucesso > custo por tentativa`. Três consequências diretas para o projeto:

1. A defesa raramente "impede": ela eleva o custo marginal até o negócio do atacante deixar de compensar, ou desloca o atacante para outro alvo.
2. O ecossistema criminoso é industrializado e especializado: operadores de redes de máquinas comprometidas, fornecedores de credenciais e cartões, serviços de resolução de desafios, operadores de saque (cashout). Cada elo vende uma capacidade barata para os demais. Um desafio que "só um humano resolve" passa a ter preço de mercado (a ordem de grandeza medida em estudo de 2010 foi de cerca de 1 dólar por mil resoluções), então desafio isolado nunca é barreira de segurança, é apenas um custo.
3. É um jogo adversarial contínuo: cada controle eficaz muda o comportamento do atacante, e o desenho precisa prever a adaptação, não só o ataque de hoje.

**Categorias de abuso que atingem produtos em produção** (alinhadas ao catálogo de ameaças automatizadas; a coluna "motivação" é o que paga o ataque):

| Categoria | O que é | Motivação econômica |
|---|---|---|
| Preenchimento de credenciais (credential stuffing) | Testar em massa pares usuário/senha vazados em outro serviço | Credenciais válidas revendidas ou esvaziamento direto da conta; 42–51% dos usuários reutilizam senhas, então a taxa de acerto é pequena mas suficiente |
| Força bruta e pulverização de senhas (spraying) | Muitas contas, poucas senhas comuns por conta | Mesma; evita bloqueio por conta |
| Tomada de conta (account takeover) | Uso da conta alheia após credencial válida, engenharia social ou troca de SIM/recuperação fraca | Saque, compra, revenda de saldo e pontos, uso da reputação da conta |
| Criação de contas falsas | Cadastro automatizado ou semiautomatizado | Matéria-prima para spam, promoções, avaliações falsas, lavagem de reputação, cota gratuita |
| Abuso de promoções e períodos gratuitos | Múltiplas contas, autoindicação, empilhamento de cupons | Valor monetizável (crédito, desconto, produto) |
| Teste de cartões (card testing) | Pequenas cobranças ou salvamento de cartão para separar cartões válidos de inválidos | Cartão confirmado vale mais; o comerciante paga taxas, recusas e disputas |
| Fraude de pagamento | Compra com instrumento roubado | Bens revendáveis, saque |
| Estorno indevido e fraude "amigável" | Contestar compra legítima ou mentir sobre entrega | Bem recebido sem pagar |
| Raspagem (scraping) e enumeração | Extração em massa de conteúdo, preços, perfis, existência de contas | Revenda de dados, concorrência, insumo para outros ataques |
| Spam e conteúdo abusivo | Uso da plataforma como canal | Tráfego, golpes, SEO |
| Abuso de recursos computacionais e de envio de mensagens | Usar cota gratuita para minerar, hospedar, disparar e-mail/SMS/ligações | Capacidade gratuita; em envio de SMS, receita compartilhada com intermediários (fraude de tráfego inflado) |
| Negação de inventário | Reservar estoque, assento ou vaga e não concluir | Sabotagem ou revenda posterior |
| Conluio | Participantes legítimos combinados contra a plataforma (comprador e vendedor, motorista e passageiro) | Extrair incentivos ou lavar valor |
| Falha de lógica de negócio | Pular etapa, repetir ação única, valores negativos, corrida entre requisições | Valor direto, sem exigir automação |

**Dois conceitos de apoio.**

- *Sinal*: qualquer observação sobre a requisição, o dispositivo, a conta, a rede ou o comportamento que muda a probabilidade de abuso. Nenhum sinal é prova; o poder vem da combinação e do contexto.
- *Fricção adaptativa*: a barreira exigida (nenhuma, desafio leve, verificação adicional, bloqueio, revisão manual) é proporcional ao risco estimado da ação específica, não uniforme. O usuário de baixo risco não percebe controle algum; o de alto risco paga o custo.

**Camadas de uma defesa.** (1) Reduzir o valor do abuso por desenho (limites de valor, atrasos, caps). (2) Observar: coletar sinais e registrar eventos de valor. (3) Decidir: regras e pontuação de risco por ação. (4) Responder: fricção graduada, bloqueio, revisão manual. (5) Aprender: rotular desfechos, medir erros, ajustar. (6) Apoiar: canais de denúncia, moderação, comunicação ao usuário.

## Regras

**Desenho do produto e lógica de negócio**

1. **DEVE** modelar o abuso na modelagem de ameaças de cada funcionalidade que entrega valor, usando o "usuário desonesto" como persona: alguém que usa o produto dentro das regras para extrair o máximo. Perguntas mínimas: o que acontece se a ação for repetida, executada fora de ordem, em paralelo, com valor extremo, por mil contas? Ver [Modelagem de ameaças](./02-modelagem-de-ameacas.md). Porque: scanners não enxergam regra de negócio; só quem conhece o processo encontra a falha.
2. **DEVE** tratar todo valor vindo do cliente que afete preço, desconto, propriedade, estado ou identidade como entrada não confiável e rederivá-lo no servidor a partir de fontes confiáveis. Porque: preço alterado no resumo, quantidade negativa e moeda trocada no meio da transação são as falhas de lógica mais comuns.
3. **DEVE** representar fluxos de várias etapas como máquina de estados no servidor e validar cada transição, rejeitando passos pulados, reordenados e repetidos de ações únicas. Porque: a ordem imposta só pela interface é contornada por quem forja a requisição.
4. **DEVE** tornar atômica toda sequência "verificar e então agir" sobre recurso de valor (saldo, cupom, estoque, convite): transação com isolamento adequado, atualização condicional com verificação de linhas afetadas, restrição de unicidade ou chave de idempotência. Porque: dois pedidos simultâneos passam pela mesma verificação e resgatam o mesmo cupom duas vezes. Ver [concorrência e estado](../concorrencia-e-estado/).
5. **DEVE** impor limites por funcionalidade e por entidade (conta, dispositivo, instrumento de pagamento, endereço, destino de mensagem, origem de rede), não só por endereço de rede, em toda função que gera valor ou custo: cadastro, recuperação de senha, envio de mensagem, cupom, indicação, salvamento de cartão. Porque: o atacante distribui a carga por milhares de origens; a entidade abusada é o que se repete. Algoritmos de limitação em [escalabilidade e performance](../escalabilidade-e-performance/); contrato na API em [APIs e contratos](../apis-e-contratos/).
6. **DEVE** conceder valor de forma gradual e com teto: crédito de boas-vindas, indicação e período gratuito com cap por conta, por dispositivo e por instrumento, com liberação tardia (a recompensa só vale após ação que custa algo real). Porque: reduzir o valor máximo por identidade falsa é o controle mais barato e que o atacante não consegue pagar para contornar.
7. **DEVE** tornar as ações que dão valor mais custosas que as benignas (exigir verificação mais forte, atraso, confirmação fora de banda) e deixar a leitura e a navegação livres. Porque: concentra a fricção onde o atacante lucra.
8. **DEVE** aplicar a mesma regra de negócio em todos os pontos de entrada: interface, API, ferramenta interna, webhook, integração de parceiro, aplicativo móvel. Porque: o atacante escolhe o caminho com menos controle.
9. **DEVE** autorizar no contexto do objeto e do estado atual (quem aprova o próprio pedido, cancelamento após envio, alteração após travamento), não só pelo papel. Porque: a classe de falha "aprovar o próprio pedido" passa por verificação de papel.
10. **DEVERIA** limitar a enumeração de contas: respostas idênticas em conteúdo, código e tempo para "usuário inexistente" e "senha errada", em login, recuperação e cadastro. Se o produto exigir revelar existência (cadastro com e-mail já usado), proteger a função com limites e desafio. Porque: respostas diferentes alimentam listas de contas válidas para preenchimento de credenciais.

**Sinais, decisão e resposta**

11. **DEVE** coletar sinais em camadas e nunca decidir por um único: rede (reputação, tipo de origem residencial ou de hospedagem, proxy anônimo), conexão (padrão da negociação de segurança de transporte, ordem e conjunto de cabeçalhos, versão de protocolo, coerência com o agente declarado), dispositivo (identificador próprio persistente, atributos do cliente, integridade da plataforma), conta (idade, histórico, verificações concluídas), comportamento (velocidade, trajeto, tempo entre eventos, cadência) e transação (valor, mercadoria, instrumento, endereço). Porque: cada sinal isolado é evadido ou compartilhado por usuários legítimos (uma impressão de conexão de biblioteca de programação também aparece em redes corporativas).
12. **DEVE** tratar dados enviados pelo cliente (atributos de dispositivo, cabeçalhos, pontuação de desafio) como evidência forjável, a ser verificada no servidor ou cruzada com sinais que o cliente não controla. Porque: o atacante altera tudo que ele envia.
13. **DEVE** contextualizar sinal fraco com contexto de rede ou conta antes de usá-lo em bloqueio: uma regra que bloqueava uma impressão de conexão sozinha errava cerca de um usuário legítimo a cada dez mil requisições mal classificadas; restringida a redes abusivas, o erro caiu cem vezes. Porque: o custo do falso positivo cresce com o volume legítimo.
14. **DEVE** adotar resposta graduada: permitir, registrar silenciosamente, desafio leve, verificação adicional, atraso, restrição de função, bloqueio temporário, revisão manual. Bloqueios por rede ou dispositivo DEVEM expirar sozinhos quando o abuso cessa. Porque: bloqueio permanente de identificador compartilhado (rede móvel, rede corporativa) pune inocentes e se acumula.
15. **DEVE** usar verificação em etapas (segundo fator, confirmação por canal já conhecido) condicional ao risco: dispositivo novo, local atípico, origem anônima, ação sensível (troca de e-mail, de senha, de destino de saque, de dados de pagamento). Mecanismos em [Identidade e acesso](../identidade-e-acesso/). Porque: reduz o atrito para o login rotineiro sem abrir mão do segundo fator no momento de risco.
16. **DEVE** exigir, no mínimo, verificação reforçada antes de executar ações de saída de valor logo após mudança de credencial, de contato de recuperação ou de dispositivo (janela de resfriamento com atraso e aviso). Porque: a tomada de conta típica troca o contato e esvazia a conta em minutos.
17. **DEVE** validar no servidor a prova de qualquer desafio (token de uso único, ligado à ação e ao tempo, rejeitando reuso), em todas as requisições que disparam a função protegida. Porque: desafio que só a interface verifica é contornado chamando a API diretamente.
18. **DEVERIA** preferir desafios de baixo atrito e avaliação de risco invisível, reservando o desafio visível para sessões já suspeitas. Porque: o desafio visível custa conversão e acessibilidade e é vendido em escala a preço baixo.
19. **DEVE** oferecer alternativa acessível a todo desafio e não exigir que o cliente execute código ativo como único caminho sem avaliar o impacto em leitores de tela, navegadores restritos e requisitos legais. Porque: bloquear cliente sem execução de código ativo exclui usuários legítimos.
20. **DEVERIA** aplicar degradação (atraso crescente, trabalho computacional exigido do cliente, filas de baixa prioridade) a tráfego suspeito em vez de recusa explícita quando o objetivo é elevar custo sem informar o atacante. Porque: custo imposto sem confirmação de detecção não ensina o que mudar.

**Credenciais e contas**

21. **DEVE** rejeitar, no cadastro e na troca de senha, senhas presentes em conjuntos conhecidos de vazamento (consulta que não exponha a senha ao serviço consultado) e oferecer método de autenticação resistente a reuso. Porque: o reuso de senha é a condição que torna o preenchimento de credenciais lucrativo; usuários que modificam a senha base seguem regras previsíveis, então variações triviais também são frágeis.
22. **DEVE** limitar tentativas de login por conta, por dispositivo e por origem em janelas curtas e longas, sem bloquear a conta indefinidamente (bloqueio de conta permite negação de acesso dirigida). Porque: o limite só por conta falha na pulverização; só por origem falha em rede distribuída.
23. **DEVERIA** acrescentar etapas ao login que dobrem o custo do atacante (token obtido antes, formulário em duas etapas) sem revelar a existência do usuário. Porque: quebra ferramentas de uma única requisição.
24. **DEVERIA** usar identificadores de login não previsíveis ou não públicos quando o produto permitir, e nunca usar perguntas de segurança como fator. Porque: e-mail como identificador reaproveita as listas vazadas; respostas a perguntas são pesquisáveis.
25. **DEVE** notificar o usuário, por canal independente, de eventos sensíveis (login em dispositivo novo, troca de credencial, mudança de contato) e permitir listar e encerrar sessões e dispositivos. Porque: o usuário é a melhor fonte de detecção; os avisos DEVEM ser raros e específicos para não gerar fadiga.
26. **DEVE** exigir conta autenticada ou sessão validada antes de funções sensíveis a abuso (pagamento, envio de mensagem, publicação), e restringir o uso anônimo ao mínimo. Porque: cada barreira de identidade antes da função reduz a superfície de teste em massa.

**Pagamentos**

27. **DEVE** monitorar taxa de recusa, razão de falhas por tentativa, valores pequenos repetidos, cartões distintos por conta e contas novas por origem, e alertar sobre picos. Porque: o teste de cartões aparece primeiro como pico de falhas de baixo valor com nomes e e-mails sem sentido.
28. **DEVE** limitar cartões por conta, contas criadas por origem e por dia, tentativas por instrumento e número de salvamentos de cartão, e proteger o fluxo de salvar cartão com o mesmo rigor do pagamento. Porque: salvar cartão valida o instrumento sem aparecer no extrato do titular, então é o canal preferido.
29. **DEVE** enviar ao provedor de pagamento o máximo de dados de risco legítimos (origem de rede, e-mail, nome, endereço) e honrar seus sinais de risco. Porque: a eficácia dos modelos de quem processa o pagamento depende dos dados fornecidos.
30. **DEVE** reembolsar rapidamente cobranças fraudulentas identificadas, antes de virarem disputa, e não reexecutar cobranças recorrentes de instrumentos criados em ataque. Porque: disputas elevam a taxa de erro perante as redes de cartão e repetir cobrança replica o ataque.
31. **DEVERIA** separar a identidade do pagador da entrega e cruzar endereços, mulas e revendedores conhecidos em compras de alto valor, com revisão manual acima de limiar. Porque: o fraudador de bens físicos precisa de um endereço de recebimento.
32. **DEVE** proteger os segredos de acesso ao provedor de pagamento: chave pública exposta na interface permite ataques por terceiros, chave privada vazada permite criar cobranças. Ver [gestão de segredos](./10-gestao-de-segredos.md). Porque: sem isso o atacante testa cartões usando a conta do comerciante.

**Regras, pontuação e revisão manual**

33. **DEVE** começar com regras explícitas e legíveis sobre sinais claros (velocidade por entidade, listas de bloqueio e permissão, combinações impossíveis) e só então adicionar modelo estatístico, usando as regras também para gerar rótulos de alta confiança. Porque: regras são explicáveis, de resposta rápida em ataque e dão os dados para treinar e avaliar o modelo.
34. **DEVE** produzir uma pontuação de risco por ação (não por usuário) e mapear faixas de pontuação a respostas, e registrar a pontuação, os sinais que contribuíram e a regra disparada em cada decisão. Porque: sem a explicação, o suporte não resolve disputas e o time não sabe qual regra erra.
35. **DEVE** versionar regras e modelos, testá-los em modo sombra (calcular sem agir) contra tráfego real antes de ativar, e ter reversão rápida. Porque: regra nova sem teste derruba conversão em minutos.
36. **DEVE** fornecer fila de revisão manual para a faixa intermediária, com contexto, prazo e capacidade planejada, e registrar o desfecho como rótulo. Porque: a faixa cinza é onde o custo do erro é maior; o desfecho é o dado mais valioso do sistema.
37. **DEVE** prever recurso do usuário bloqueado ou restringido, com prazo e caminho de reversão. Porque: todo sistema de risco erra, e o usuário honesto precisa de saída.
38. **DEVERIA** usar análise de relações (dispositivos, instrumentos, endereços e contas compartilhados) para detectar redes de contas e conluio. Porque: o abuso em escala deixa atributos em comum que contas individuais não mostram.

**Medição e adaptação**

39. **DEVE** medir eficácia e custo juntos: taxa de abuso que passa, taxa de falso positivo (usuário honesto desafiado, bloqueado ou rejeitado), conversão por faixa de risco, custo de revisão manual, perda por fraude e custo operacional de disputa. Porque: controle avaliado só por bloqueios mede atividade, não proteção.
40. **DEVE** medir o falso positivo de forma ativa, porque o usuário bloqueado em silêncio quase nunca reclama: amostrar decisões de bloqueio e desafio para revisão, manter um grupo de controle com a fricção desligada em baixo risco e acompanhar desistência após desafio. Porque: o falso positivo é a métrica que o ataque não revela.
41. **DEVE** emitir métricas de volume por controle e por dimensão (origem, entidade, resultado do desafio, taxa de resolução, tempo de resolução) para detectar falha do controle e ataques desconhecidos. Porque: taxa de resolução de desafio anormalmente alta ou rápida sinaliza resolução automatizada.
42. **DEVE** tratar a defesa como processo contínuo: ciclo de revisão de incidente, hipótese de adaptação do atacante, novo controle, medição. Porque: o controle que funciona hoje se degrada à medida que o atacante se adapta.
43. **DEVERIA** coordenar controles entre equipes (borda, aplicação, pagamentos, suporte) e compartilhar rótulos e listas. Porque: cada equipe vê só um pedaço, e mudanças isoladas se anulam.

**Respostas que ensinam o atacante**

44. **EVITAR** mensagens de erro que revelem qual sinal ou regra disparou (por exemplo "dispositivo suspeito", "limite de 5 tentativas por hora", "cartão inválido" versus "recusado"); usar mensagens genéricas e iguais para causas diferentes, e detalhar apenas no registro interno. Porque: cada resposta distinta permite ao atacante calibrar o ataque por tentativa e erro.
45. **DEVERIA** variar a resposta de forma não determinística: atraso aleatório, limiares com jitter, bloqueio tardio (a conta é marcada, a ação conclui e a decisão é aplicada depois), contas "em quarentena" que operam sem efeito. Porque: o atraso entre ação e consequência impede o atacante de associar causa e efeito.
46. **DEVE** distinguir bloqueio silencioso (sem informar) de comunicação ao usuário legítimo: o usuário honesto afetado recebe instrução de como resolver sem receber o motivo técnico. Porque: não revelar o sinal não pode significar abandonar o inocente.
47. **EVITAR** código de status ou formato de erro diferente para "bloqueado por risco" na API pública. Porque: vira oráculo de sondagem; mantenha o contrato em [APIs e contratos](../apis-e-contratos/).

**Moderação e canais**

48. **DEVE** oferecer canal de denúncia, fila de moderação com triagem e sanções graduadas para conteúdo gerado por usuário e mensagens, e prever abuso do próprio canal de denúncia (denúncias em massa para silenciar alguém). Porque: o abuso de conteúdo é detectado em boa parte por quem o recebe. Segurança de arquivos enviados em [uploads](./07-seguranca-de-uploads.md).
49. **DEVE** retroalimentar a moderação com desfechos: contas sancionadas alimentam a lista de sinais e as regras. Porque: sem retroalimentação a defesa de entrada não aprende.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Função gera valor monetizável ou custo para você (crédito, envio, cota) | Cap por entidade, liberação gradual, limite por função, verificação mais forte antes da ação | Limite genérico de requisições basta |
| Pico de tentativas de login com poucas contas atingidas por origem | Limite por conta e por dispositivo, checagem de senha vazada, verificação adicional condicional a risco | Limite por origem e atraso progressivo |
| Muitos logins falhos distribuídos por muitas origens | Sinais de conexão e comportamento, segundo fator condicional, avisos ao usuário | Bloqueio temporário por origem |
| Pico de pagamentos recusados de baixo valor | Desafio em pagamento e em salvamento de cartão, limite de cartões por conta e contas por origem, exigir login | Monitorar taxas e manter regras de velocidade |
| Sinal isolado parece forte | Combinar com contexto de rede ou conta antes de bloquear; começar em modo sombra | Se já combinado, aplicar resposta graduada |
| Risco médio | Fricção adicional (desafio leve, verificação) ou revisão manual | Risco baixo: sem fricção; risco alto: bloqueio e recurso |
| Volume de revisão manual excede capacidade | Elevar o limiar com custo medido, automatizar casos de baixo valor, priorizar por valor | Manter o limiar |
| Atacante se adapta e contorna regra | Subir um nível: identidade da entidade, análise de relações, redução de valor por desenho | Ajustar regra e continuar medindo |
| Equipe quer bloquear permanentemente identificador | Bloquear com expiração e reavaliação | Bloqueio permanente só para entidade comprovadamente abusiva e não compartilhada |
| Domínio exige regra regulatória (prevenção à lavagem de dinheiro, conheça seu cliente) | Seguir [domínios especializados](../dominios-especializados/) | Regras de abuso de produto bastam |

> Nota (posição minoritária): parte da literatura prática defende desafio visível universal em funções de alto valor porque é simples de operar e auditável. A posição dominante, adotada aqui, é risco invisível com desafio sob demanda, porque o desafio universal custa conversão e acessibilidade e é contornável por serviços de resolução com preço baixo. O desafio visível continua útil como etapa da escada de fricção, nunca como único controle.

> Nota (posição minoritária): alguns guias descrevem o bloqueio por faixas de rede como controle principal de curto prazo. A posição dominante é tratá-lo como controle auxiliar, temporário e de baixa precisão, porque é facilmente evadido por redes de proxies e atinge usuários legítimos que compartilham a origem.

## Checklist

**Ao planejar**

- [ ] Cada funcionalidade que entrega valor tem cenário de abuso na modelagem de ameaças, incluindo o usuário desonesto, fluxo fora de ordem, repetição e concorrência.
- [ ] Há uma estimativa de quanto vale uma conta falsa, uma tentativa bem-sucedida e uma credencial tomada; o teto de valor por identidade foi decidido.
- [ ] Limites por entidade (conta, dispositivo, instrumento, destino de mensagem, origem) estão definidos para cadastro, login, recuperação, envio, cupons, indicações e pagamentos.
- [ ] Os sinais disponíveis por camada foram listados e a captura é compatível com a base legal e a privacidade (ver [Privacidade por design](./19-privacidade-por-design.md)).
- [ ] A escada de fricção (nenhuma, leve, reforçada, bloqueio, revisão) está desenhada por ação, com alternativa acessível.
- [ ] Mensagens de erro e códigos não distinguem causas de risco; o suporte tem forma de diagnosticar sem revelar ao usuário.
- [ ] A capacidade de revisão manual e o prazo de resposta ao recurso estão dimensionados.
- [ ] Métricas de eficácia, de falso positivo e de custo estão definidas antes do lançamento, com grupo de controle onde possível.
- [ ] Registro de eventos de valor (concessão, saque, troca de contato, resgate) está previsto e alimenta detecção ([Trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md)).
- [ ] Há plano de ação para ataque ativo: quem decide, que chaves de ação existem (endurecer limites, ligar desafio global, suspender função) e como reverter.

**Ao revisar**

- [ ] Nenhum valor financeiro ou de estado é aceito do cliente sem rederivação no servidor.
- [ ] Toda transição de fluxo é validada contra o estado armazenado; ações únicas rejeitam repetição.
- [ ] Verificações "verificar e agir" são atômicas e testadas com requisições concorrentes.
- [ ] A prova do desafio é validada no servidor, é de uso único e ligada à ação.
- [ ] Login, recuperação e cadastro respondem de forma uniforme em conteúdo, código e tempo.
- [ ] Senhas vazadas são rejeitadas; tentativas de login são limitadas por conta, dispositivo e origem sem bloqueio permanente de conta.
- [ ] Salvamento de cartão e pagamento têm limites e desafios equivalentes; chaves do provedor estão protegidas.
- [ ] Regras novas passaram por modo sombra; há reversão e registro de qual regra decidiu o quê.
- [ ] Bloqueios expiram; há recurso para o usuário bloqueado.
- [ ] A taxa de falsos positivos é medida ativamente, e a conversão por faixa de risco é monitorada.
- [ ] Testes adversariais derivados da especificação cobrem pular, repetir, reordenar e correr em paralelo cada fluxo de valor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Único limite global de requisições por endereço de rede em login e cadastro | Limites por entidade e por função; origem como um sinal entre vários |
| Desafio exibido a todos, em toda tentativa | Avaliação de risco invisível; desafio sob demanda; alternativa acessível |
| Desafio validado apenas na interface | Validar prova no servidor, uso único, ligada à ação |
| Preço, desconto ou quantidade vindos do cliente aceitos como estão | Rederivar no servidor; rejeitar valores fora de domínio e combinações inválidas |
| Cupom ou crédito resgatado com leitura e depois escrita sem atomicidade | Atualização condicional, restrição de unicidade ou transação |
| Mensagem "limite excedido, tente em 60 minutos" ou "dispositivo suspeito" | Resposta genérica; detalhes só no registro interno; atraso variável |
| Erros diferentes para "usuário não existe" e "senha incorreta" | Resposta uniforme; proteger a função de verificação de e-mail com limites |
| Bloqueio permanente por rede ou dispositivo | Expiração automática e reavaliação; contexto antes de bloquear |
| Regra de bloqueio baseada em uma única impressão de conexão | Combinar com contexto de rede ou conta; medir falso positivo antes de ativar |
| Bloqueio de conta por tentativas falhas sem outro controle | Atraso progressivo, desafio e segundo fator condicional; evitar negação de acesso dirigida |
| Pagamento e salvamento de cartão com controles distintos | Mesmos limites e desafios nos dois caminhos |
| Fluxo de pagamento aberto a anônimos sem sessão | Exigir sessão ou conta e limites por instrumento |
| Métrica de sucesso é "número de bloqueios" | Medir abuso residual, falso positivo, conversão e custo de revisão |
| Regra nova ativada direto em produção | Modo sombra, rollout gradual, reversão rápida |
| Fila de revisão manual sem prazo nem retroalimentação | Capacidade planejada, prazo, desfecho registrado como rótulo |
| Controles de borda, aplicação e pagamentos sem coordenação | Rótulos e listas compartilhados; responsável único pelo risco de abuso |
| Programa de indicação sem teto, sem atraso e sem verificação | Cap por entidade, liberação tardia, verificação de identidade mais forte |
| Aviso ao usuário para todo evento | Avisos raros e específicos de eventos sensíveis |
| Falsa sensação de segurança após um ataque cessar | Manter métricas por controle e revisar a cada incidente; o atacante migra |

## Exemplo agnóstico

Decisão de risco por ação, com escada de fricção, resposta uniforme e registro. Pseudocódigo neutro.

```
function decidirAcao(ctx):
    # ctx: acao, conta, dispositivo, instrumento, origem, valor, requisicao
    sinais = coletarSinais(ctx)            # rede, conexao, dispositivo, conta, comportamento, transacao
    # limites por entidade (janelas curta e longa)
    estouros = []
    for entidade in [ctx.conta, ctx.dispositivo, ctx.instrumento, ctx.destino, ctx.origem]:
        if contador(entidade, ctx.acao, janela="10min") > limiteCurto(ctx.acao, entidade):
            estouros.add(entidade)
        if contador(entidade, ctx.acao, janela="24h") > limiteLongo(ctx.acao, entidade):
            estouros.add(entidade)

    pontos = 0
    pontos += peso("origem_hospedagem")        * sinais.origemHospedagem
    pontos += peso("conexao_incoerente")       * sinais.conexaoIncoerente      # agente declarado x padrao da conexao
    pontos += peso("dispositivo_novo")         * sinais.dispositivoNovo
    pontos += peso("conta_nova")               * (sinais.idadeContaDias < 2)
    pontos += peso("cadencia_nao_humana")      * sinais.cadenciaNaoHumana
    pontos += peso("muitos_instrumentos")      * (sinais.instrumentosPorConta24h > 3)
    pontos += peso("estouro_limite")           * tamanho(estouros)
    pontos += peso("valor_alto")               * (ctx.valor > limiarValor(ctx.acao))
    if not sinais.mudancaRecente:              # credencial, contato ou dispositivo: conta antiga pode ter sido tomada
        pontos -= min(peso("historico_bom")    * sinais.mesesSemIncidente, TETO_HISTORICO)

    # regras duras antes da faixa de pontuacao; so as versoes ativas decidem
    if em_lista_de_bloqueio(ctx) or regraDura(ctx, sinais, regrasAtivas()):
        faixa = "BLOQUEAR"
    else:
        faixa = faixaDe(pontos, ctx.acao)      # BAIXO, MEDIO, ALTO, MUITO_ALTO

    resposta = escada(ctx.acao, faixa)
    #   BAIXO     -> PERMITIR (sem friccao)
    #   MEDIO     -> DESAFIO_LEVE ou VERIFICACAO_EM_ETAPAS (se acao sensivel)
    #   ALTO      -> RESTRINGIR_FUNCAO_E_REVISAO_MANUAL (acao concluida em quarentena se aplicavel)
    #   MUITO_ALTO/BLOQUEAR -> BLOQUEIO_TEMPORARIO_COM_EXPIRACAO

    registrarDecisao({                          # nunca devolver estes campos ao cliente
        acao: ctx.acao, entidades: ids(ctx), pontos, faixa, resposta,
        regras: regrasDisparadas(), versaoRegras,
        sombra: avaliarCandidatas(ctx, sinais)  # regra ou modelo em teste: registra o que faria, nao age
    })                                          # o modo sombra e por regra: as ja ativas continuam valendo

    return respostaUniforme(resposta)           # mesma forma e codigo para causas distintas

# verificacao da prova do desafio: sempre no servidor
function verificarDesafio(prova, ctx):
    if not tokenValido(prova) or expirado(prova) or prova.acao != ctx.acao:
        return FALHA
    if prova.sujeito not in [ctx.conta, ctx.sessao]: return FALHA   # prova resolvida para outra conta nao serve
    # consumo atomico: insercao unica do id da prova; so uma requisicao concorrente vence
    if not consumir(prova.id, ate=prova.expiraEm): return FALHA     # ja usada, ou erro ao gravar
    return OK

# concessao de valor com atomicidade e teto
function resgatarCupom(conta, cupom):
    em uma transacao:                          # qualquer saida antes do fim, ou queda, desfaz tudo
        # unicidade conta+cupom primeiro: quem ja resgatou nao consome uso
        if not inserir_unico(resgate(conta, cupom, estado="A_LIBERAR")):
            return resgateExistente(conta, cupom)      # repeticao apos resposta perdida: mesmo resultado
        linhas = executar("UPDATE cupom SET usos = usos + 1
                           WHERE id = :id AND usos < limite AND estado = 'ATIVO'")
        if linhas == 0: desfazer e return recusa_generica()
    return resgate aceito
# tarefa periodica: passa resgates de A_LIBERAR para LIBERADO (atualizacao condicional ao estado)
# quando a acao que custa algo real tiver ocorrido

# ciclo de medicao
semanalmente():
    revisarAmostra(decisoes(faixa in [MEDIO, ALTO, MUITO_ALTO]), n=200)   # estima falso positivo
    comparar(grupoControleSemFriccaoBaixoRisco, grupoComFriccao)           # conversao e abuso residual
    reportar(abusoResidual, falsoPositivo, conversaoPorFaixa, custoRevisao, perdaFraude)
    ajustarPesosELimiares(rotulosDeRevisaoManual)                          # sempre via modo sombra
```

Quando o abuso do tipo teste de cartões surge, o plano de resposta ativável sem implantação: ligar desafio em salvamento e pagamento, baixar o limite de cartões por conta e de contas por origem, exigir sessão, reembolsar cobranças fraudulentas, monitorar queda da taxa de recusa e só depois relaxar.

## Referências

**Livros**

- Ross Anderson, *Security Engineering* (3ª ed.), cap. 2 "Who is the Opponent?" (seções de cibercrime, infraestrutura criminosa, botnets, spam, saque por operadores e mulas) — https://www.cl.cam.ac.uk/~rja14/Papers/SEv3-ch02.pdf (capítulo disponibilizado pelo autor; índice em https://www.cl.cam.ac.uk/~rja14/book.html) — embasa: ecossistema industrializado e especializado do cibercrime, saque como jogo contínuo de ataque e defesa, custo imposto à indústria.
- Gilit Saporta e Shoshana Maraney, *Practical Fraud Prevention* (O'Reilly, 2022) — (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 e a busca só trouxe o sumário por partes: análise de fraude, fraude em comércio eletrônico, bancário, marketplace e conformidade) — cap. 4 "Fraud Prevention Evaluation and Investment" — embasa: avaliar controles por eficácia e custo, e não só por bloqueios; confirmado também pelo guia de pagamentos e pelos guias OWASP abaixo.

**Artigos/papers**

- Motoyama, McCoy, Levchenko, Savage, Voelker, "Re: CAPTCHAs — Understanding CAPTCHA-Solving Services in an Economic Context", USENIX Security 2010 — https://www.usenix.org/legacy/event/sec10/tech/full_papers/Motoyama.pdf (também https://cseweb.ucsd.edu/~savage/papers/UsenixSec10.pdf) — embasa: serviços de resolução de desafios com mão de obra humana a cerca de 1 dólar por mil resoluções e remuneração de trabalhadores em fração disso; desafio avaliado em termos econômicos (preço da solução versus valor do ativo protegido).
- Das, Bonneau, Caesar, Borisov, Wang, "The Tangled Web of Password Reuse", NDSS 2014 — https://www.ndss-symposium.org/ndss2014/programme/tangled-web-password-reuse/ (resumo oficial) — embasa: 42–51% dos usuários reutilizam senhas entre serviços e as modificam por regras previsíveis, o que sustenta a economia do preenchimento de credenciais.

**Blogs**

- Cloudflare, post de blog sobre defesas de bots por cliente (modelos de anomalia treinados no tráfego de cada site) — https://blog.cloudflare.com/per-customer-bot-defenses — embasa: raspadores com navegadores sem interface e proxies residenciais, linha de base de tráfego por cliente, sinais comportamentais e de impressão de conexão, adaptação do adversário.
- Cloudflare, post de blog sobre heurísticas de detecção de bots — https://blog.cloudflare.com/bots-heuristics/ — embasa: regras estáticas como verdade de referência para treinar modelos, falso positivo de uma impressão de conexão compartilhada com tráfego legítimo (0,01% caindo para 0,0001% ao restringir por contexto de rede), compromissos de complexidade das regras.
- Stripe, "Protect yourself from card testing" (guia de prevenção) — https://docs.stripe.com/disputes/prevention/card-testing — embasa: teste de cartões por salvamento de cartão e por pagamentos pequenos, consequências (disputas, taxa de recusa, tarifas), sintomas, desafio, exigir sessão, limites de fluxo, combinação de mitigações, tentativa de cobrança com cuidado, dados de risco, proteção de chaves.

**Sites/guias de referência**

- OWASP, Automated Threats to Web Applications — https://owasp.org/www-project-automated-threats-to-web-applications/ — embasa: definição de ameaças automatizadas como uso indevido de funcionalidade válida e não exploração de falha, e confusão com negação de serviço.
- OWASP, Credential Stuffing Prevention Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html — embasa: segundo fator condicional a risco, impressão de dispositivo e de conexão, desafios e seus limites, bloqueio de origem como controle auxiliar com expiração, login em etapas sem enumeração, senhas vazadas, notificações, métricas e defesa em camadas.
- OWASP, Business Logic Security Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html — embasa: rederivar valores no servidor, máquinas de estado, atomicidade, proteção de funções propensas a abuso, modelagem do usuário desonesto, autorização contextual, testes adversariais.
- OWASP, Web Security Testing Guide, seção 14 "Business Logic" — https://wstg.owasp.org/latest/14-Business_Logic/00-Introduction_to_Business_Logic e https://wstg.owasp.org/latest/14-Business_Logic/07-Defenses_Against_Application_Misuse (índice em https://wstg.owasp.org/latest/) — embasa: falhas de lógica específicas da aplicação que scanners não detectam, defesas localizadas insuficientes, monitoramento de padrões de uso indevido e resposta ativa, incluindo limites de uso e negação de inventário.
