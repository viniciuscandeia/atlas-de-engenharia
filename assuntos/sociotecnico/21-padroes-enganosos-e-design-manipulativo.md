---
assunto: sociotecnico
topico: padroes-enganosos-e-design-manipulativo
resumo: "Taxonomia de dark patterns (padrões enganosos de interface e de fluxo), critério para separar persuasão de manipulação, tratamento regulatório, posição do engenheiro e métricas que não premiam a manipulação."
quando_ler: "ao receber ou revisar demanda de fluxo de cadastro, assinatura, cancelamento, checkout, consentimento, notificação ou qualquer tela que otimize uma métrica de conversão ou retenção"
relacionados: [sociotecnico/18-etica-e-responsabilidade-profissional, sociotecnico/19-avaliacao-de-impacto-e-danos, sociotecnico/20-vies-e-discriminacao-em-sistemas-de-software, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, produto-ux-e-processo, arquitetura-de-clientes, identidade-e-acesso, ciclo-de-vida-dos-dados, decisoes-e-documentacao]
---
# Dark patterns e design manipulativo

## Conceitos

**Definição de trabalho.** Dark pattern (também "deceptive design pattern" ou padrão enganoso) é uma escolha de projeto de interface ou de fluxo que engana, pressiona ou desgasta o usuário para que ele faça algo que provavelmente não faria com informação clara e esforço simétrico, em benefício de quem projetou e em prejuízo do usuário. O termo foi cunhado em 2010 por um especialista em UX e hoje é usado por reguladores, academia e imprensa. A literatura não tem uma definição única: há um conjunto de preocupações próximas (subversão da autonomia, exploração de vieses, assimetria de informação, dano econômico ou de privacidade, efeito sobre vulneráveis).

**Persuasão versus manipulação.** Não existe fronteira nítida, mas há testes práticos que concordam entre si:

1. **Teste da transparência**: o usuário continuaria a escolher o mesmo se visse, explicado, o que o design está fazendo? Persuasão sobrevive à divulgação; manipulação depende de o usuário não perceber.
2. **Teste da simetria**: aceitar e recusar custam o mesmo (cliques, destaque visual, texto, tempo)? Entrar em um fluxo em um passo e sair em seis é assimetria.
3. **Teste do interesse**: a escolha induzida serve ao objetivo declarado do usuário? Alertar que um estoque realmente está acabando serve; inventar a escassez serve só ao vendedor.
4. **Teste da veracidade**: toda afirmação na tela (prazo, estoque, popularidade, preço, "recomendado") é verdadeira e verificável? Falsidade factual é engano, não persuasão.
5. **Teste do baseline** (útil em pesquisa e auditoria): comparar a taxa de adesão com uma interface neutra equivalente. Uma proposta acadêmica usa o limiar de "mais que dobrar a adesão frente à alternativa neutra" como indício de que a maior parte da adesão é atribuível ao padrão; é um limiar normativo escolhido, não uma lei.

**Por que existem.** Métricas de curto prazo (conversão, retenção, receita por usuário, "tempo no app") são otimizadas por testes comparativos que não distinguem adesão informada de adesão induzida. O padrão enganoso "ganha" o teste. Também existem fornecedores de componentes prontos que entregam esses padrões como serviço (urgência falsa, atividade falsa), o que reduz o custo de adoção.

**Taxonomia consolidada.** Fontes diferentes agrupam de modos diferentes; este tópico usa os grupos abaixo e mapeia os demais.

| Grupo | Padrão | Reconhecimento |
|---|---|---|
| Obstrução | Cancelamento difícil (armadilha do hotel de baratas) | Entrar é um passo; sair exige ligar, escrever, achar página escondida, passar por várias telas |
| Obstrução | Becos sem saída, fluxo mais longo que o necessário, comparação impedida | Link quebrado, caminho circular, preços e planos apresentados de forma que não dá para comparar |
| Furtividade (sneaking) | Custos ocultos e preço gotejado (drip pricing) | Preço anunciado menor que o final; taxas obrigatórias aparecem só no último passo |
| Furtividade | Assinatura oculta ou continuidade forçada | Teste grátis vira cobrança recorrente sem aviso claro; item avulso vira plano |
| Furtividade | Moeda intermediária | Valor real escondido atrás de créditos, moedas ou pontos |
| Furtividade | Inclusão sorrateira (item adicionado ao carrinho, seguro pré-marcado) | Total sobe sem ação do usuário |
| Pressão social e temporal | Urgência falsa | Cronômetro que reinicia ou não corresponde a prazo real |
| Pressão social e temporal | Escassez falsa e atividade falsa | "Só resta 1" sem lastro; "12 pessoas vendo agora" gerado aleatoriamente; avaliações fabricadas |
| Padrões de escolha | Pré-seleção e opção padrão contra o interesse | Caixa marcada para compartilhar dados ou assinar extra |
| Padrões de escolha | Hierarquia visual falsa, desvio de atenção | Botão de aceitar colorido e grande, recusar em cinza e pequeno, ou escondido em texto |
| Linguagem | Confirmshaming (constrangimento na recusa) | Texto de recusa culpabiliza: "Não, prefiro pagar mais caro" |
| Linguagem | Texto enganoso, dupla negação, pergunta capciosa | "Desmarque para não deixar de não receber…" |
| Interrupção | Insistência (nagging) e pedidos contínuos | O mesmo pedido volta a cada sessão, sem opção "não perguntar de novo" |
| Coerção | Ação forçada, consentimento forçado, registro forçado | Exigir dados ou aceite não necessários ao serviço para prosseguir |
| Disfarce | Publicidade disfarçada de conteúdo, ranking pago apresentado como neutro | Resultado patrocinado sem rótulo perceptível |
| Isca | Isca e troca (bait and switch) | Clicar em fechar executa a ação oposta |
| Engajamento | Projeto aditivo | Rolagem infinita, reprodução automática e recompensas variáveis aplicadas para estender o uso além do que o usuário deseja |

**Taxonomia de privacidade (guia europeu de padrões enganosos).** Seis categorias por efeito: *Sobrecarga* (avalanche de pedidos, opções ou labirinto de configurações), *Salto* (o usuário esquece ou não pensa em aspectos de privacidade; ex.: opção padrão "aconchegante" que coleta mais), *Direcionamento* (apelo emocional ou destaque visual), *Obstrução* (bloquear ou dificultar informar-se ou gerir dados; beco sem saída, caminho mais longo que o necessário, ação enganosa), *Volúvel* (interface inconsistente, descontextualizada, em idioma diferente do restante) e *Deixado no escuro* (informação contraditória, ambígua ou escondida). Serve de lista de verificação para telas de consentimento e configurações.

**Evidência de efeito.** Resultados experimentais e de medição mostram que o efeito é grande e que o custo reputacional é mensurável.

- Experimento com amostra representativa de adultos (n ≈ 1.963) oferecendo uma proteção paga: adesão de 11,3% na interface neutra, 25,8% com padrões leves (pré-seleção, recomendação, recusa reenquadrada) e 41,9% com padrões agressivos (telas de leitura forçada com contagem, insistência, pergunta capciosa). Os padrões leves mais que dobraram a adesão; os agressivos quase quadruplicaram.
- Num segundo experimento (n ≈ 3.777), esconder informação relevante dobrou a adesão (14,8% para 30,1%); confirmshaming e prova social subiram menos; obstrução e opção padrão elevaram a adesão de forma moderada; a pergunta capciosa subiu de 19,2% para 33,4%. Preço mais alto não reduziu a adesão de forma significativa em nenhum dos dois experimentos (triplicado no primeiro, mais que quadruplicado no segundo): o usuário desconta custos que espera evitar cancelando.
- Padrões agressivos geraram raiva, abandono e menor disposição de interagir de novo; padrões leves quase não geraram reação negativa, por isso passam despercebidos. Pessoas com menos escolaridade foram mais suscetíveis aos leves.
- Medição em larga escala de páginas de compra (cerca de 53 mil páginas em cerca de 11 mil sites) encontrou 1.818 instâncias de 15 tipos em 7 categorias; mais de 40% dos cronômetros observados reiniciavam ou eram irrelevantes para a oferta; 22 empresas terceiras vendiam padrões como solução pronta.
- Estudo sobre preço gotejado em venda de ingressos: quem não via as taxas de início gastou cerca de 20% a mais e teve 14% mais chance de concluir a compra.

## Regras

1. **DEVE** tratar a simetria como requisito: a ação de sair, recusar, cancelar, limitar ou apagar DEVE ser possível pelo mesmo canal e com esforço não maior que o da ação de entrar, aceitar, assinar ou compartilhar. Porque: cancelamento mais difícil que a assinatura é o padrão mais perseguido por reguladores e a regra de revisão mais simples de aplicar.
2. **DEVE** mostrar o preço total obrigatório (taxas, impostos, encargos) desde a primeira exibição de preço, e a periodicidade, o valor recorrente e a data da primeira cobrança antes da confirmação. Porque: preço gotejado e assinatura oculta são tratados como prática enganosa e aumentam o gasto sem escolha informada.
3. **DEVE** garantir que toda afirmação de urgência, escassez, popularidade, avaliação ou preço de referência seja verdadeira, derivada de dado real e auditável. Porque: falsidade factual é engano, independentemente de design.
4. **DEVE** usar opções padrão que protejam o usuário: caixas desmarcadas para extras pagos, compartilhamento de dados e comunicações; o padrão mais protetor ou neutro. Porque: o efeito padrão é forte e a pré-seleção contra o interesse é padrão catalogado em todas as taxonomias.
5. **DEVE** apresentar aceitar e recusar com igual destaque visual, mesma forma de controle e texto neutro, em qualquer decisão com efeito sobre dinheiro, dados ou direitos. Porque: hierarquia visual assimétrica e confirmshaming deslocam a escolha sem acrescentar informação.
6. **DEVE** obter consentimento e aceite por ação afirmativa, específica e separada para cada finalidade, sem condicionar o serviço a dados não necessários. Porque: consentimento forçado ou agrupado não é livre e é infração em regimes de proteção de dados. Detalhes de gestão de consentimento e direitos do titular ficam nos tópicos de dados e identidade; veja [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) e [identidade e acesso](../identidade-e-acesso/).
7. **DEVE** usar linguagem simples e direta, sem dupla negação, sem rótulos de botão que invertam o sentido esperado, e com mesma convenção em todo o produto. Porque: texto enganoso e interface inconsistente fazem o usuário agir contra a própria intenção.
8. **DEVE** permitir, em pedidos recorrentes (notificações, avaliações, upgrades), a opção explícita de não ser perguntado novamente e respeitá-la. Porque: insistência explora o desgaste do usuário e não o convence.
9. **DEVE** registrar e tratar como defeito de produto qualquer relato de usuário "não sabia que ia ser cobrado" ou "não consigo cancelar" quando a reclamação refletir a interface. Porque: é o sinal direto de que o design induz erro.
10. **DEVE** incluir os testes de simetria, veracidade, transparência e interesse (ver Conceitos) em revisão de produto antes de lançar fluxos de cadastro, pagamento, cancelamento e consentimento. Porque: o padrão enganoso quase sempre é detectável na revisão, e é muito mais caro depois do lançamento.
11. **DEVERIA** definir métricas de saúde do produto junto das métricas de conversão e usá-las como restrição (guarda-corpo) em decisões de experimento: taxa de cancelamento seguida de reclamação, estornos e disputas, contatos de suporte por "cobrança não reconhecida", taxa de reversão de consentimento, tempo para cancelar, retenção após 90 dias de quem converteu, NPS de quem recusou. Porque: conversão sozinha premia a adesão induzida, que reaparece depois como estorno, churn e dano reputacional.
12. **DEVERIA** medir "arrependimento" (cancelamento no primeiro ciclo, estorno, reabertura de consentimento) e tratar um valor alto como sinal de adesão induzida, não de sucesso de aquisição. Porque: a adesão induzida é mais cara de reter e pode ser revertida.
13. **DEVERIA** submeter variantes de experimentos comparativos a um critério de exclusão ético antes de rodar: variante que esconda custo, falsifique urgência ou assimetrize a recusa não entra no experimento. Porque: o teste vai "provar" que o padrão enganoso converte mais e criar pressão para adotá-lo. A técnica de experimentação em si está fora deste tópico (ver [produto, UX e processo](../produto-ux-e-processo/)).
14. **DEVERIA** consultar o jurídico e o responsável por privacidade em fluxos de cobrança recorrente e consentimento, e guardar evidência (capturas de tela, versões do fluxo, data de vigência). Porque: a prova do que o usuário viu é o que sustenta a defesa em disputa ou fiscalização.
15. **DEVERIA** tratar usuários vulneráveis (crianças, idosos, pouca familiaridade digital, baixa renda) como o público de referência de teste quando o produto os atinge. Porque: a suscetibilidade é maior e o padrão leve já surte efeito.
16. **EVITAR** implementar contagem regressiva, mensagens de atividade e rótulos de "mais popular" desconectados de dados reais, mesmo "temporariamente". Porque: é o tipo de engano que vira prova em processo.
17. **EVITAR** esconder o caminho de cancelamento, exclusão de conta ou revogação atrás de contato humano obrigatório, formulário, ou ofertas de retenção obrigatórias, quando o cadastro foi feito sem isso. Porque: viola o princípio de simetria e é a infração de assinatura mais comum.
18. **EVITAR** projeto de engajamento que estenda o uso contra o objetivo declarado do usuário (reprodução automática sem pausa, rolagem sem fim sem limite configurável, notificações para reativar quem as desativou). Porque: é padrão aditivo catalogado e alvo de regulação, já vigente em algumas jurisdições para produto acessível a crianças e adolescentes (ver Posição regulatória).
19. **EVITAR** deixar a decisão de "pode ou não" só com quem implementa: a posição do engenheiro é registrar a objeção e escalar (ver Decisões). Porque: a responsabilidade é compartilhada, e silêncio equivale a aceitar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mesma tela tem aceitar e recusar com esforço, destaque ou texto assimétrico | Equalize destaque e esforço; texto neutro | Se a assimetria for inevitável (ex.: plataforma limita), documente e compense com confirmação clara |
| O cancelamento exige mais passos ou canais que a contratação | Ofereça cancelamento no mesmo canal da contratação, em no máximo o mesmo número de passos | Ofertas de retenção só se opcionais e puláveis em um clique |
| Um preço é exibido antes de taxas obrigatórias | Exiba o total obrigatório desde a primeira exibição | Mostre o detalhamento como informação adicional, nunca como surpresa final |
| Teste grátis converte em cobrança | Aviso claro antes do fim, consentimento explícito para a continuidade, lembrete antes da primeira cobrança, cancelamento simples | Sem teste gratuito, preço único e transparente |
| Cronômetro, escassez ou prova social | Só com dado real e verificável, com a fonte rastreável | Remova o elemento |
| Opção padrão que beneficia a empresa em dinheiro ou dados | Padrão desmarcado; escolha ativa | Opção padrão só quando é a mais protetora para o usuário |
| Pedido de consentimento ou permissão | Pedir no contexto de uso, uma finalidade por vez, com recusa tão fácil quanto aceite e sem retaliação | Se for necessário para o serviço, explique por quê e não peça mais do que o necessário |
| Metas de conversão pressionam por padrão enganoso | Registre objeção, proponha alternativa honesta, escale para produto e jurídico | Se mantida a ordem e o risco for relevante, escale ao nível de decisão formal e preserve o registro; avalie recusar |
| Experimento comparativo inclui variante enganosa | Barre a variante antes de rodar | Se já rodou, não adote o vencedor sem revisar o mecanismo |
| Há dúvida se é persuasão ou manipulação | Aplique os quatro testes (transparência, simetria, interesse, veracidade) e registre o resultado | Em dúvida persistente, escolha a variante mais simétrica e transparente |
| Alguém propõe "só para menores riscos" ou "só nesta campanha" | Trate como qualquer outra instância; mesma regra | Não há exceção por duração |

**Posição regulatória (visão geral, sem substituir assessoria jurídica).**

- **Vigência e escopo variam por jurisdição.** Em geral, regimes de defesa do consumidor tratam padrões enganosos como prática desleal ou enganosa; regimes de proteção de dados tratam-nos como violação de lealdade, transparência, proteção de dados desde a concepção e validade do consentimento; regimes de plataformas digitais proíbem interfaces que distorçam ou prejudiquem a capacidade de decisão livre e informada, com remissão a regimes específicos quando existem.
- **Assinatura e cancelamento.** Leis de venda recorrente online exigem divulgação clara dos termos, consentimento expresso e mecanismo de cancelamento simples, interpretado como pelo menos tão fácil quanto o de contratação, no mesmo meio, sem ofertas de retenção que atrasem. Grandes acordos de centenas de milhões a bilhões de dólares por inscrição enganosa e cancelamento difícil mostram que o risco é financeiro e real.
- **Regra setorial específica pode cair e a lei geral continua.** Uma regra federal norte-americana específica de "clique para cancelar" foi anulada por vício de procedimento (não de mérito) em 2025; a regra antiga de opção negativa e a vedação geral a práticas desleais ou enganosas continuam, e regras estaduais seguem. Conclusão para projeto: não projetar para o piso mínimo da regra mais nova; projetar para o princípio.
- **Consentimento.** A lealdade e a transparência são princípios que cobrem padrões enganosos em consentimento; a opção padrão que coleta mais, pedidos contínuos, labirintos de configuração e emoção dirigida são tratados como infração. Veja [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) para o tratamento de dados.
- **Crianças e adolescentes no Brasil.** A Lei 15.211/2025, em vigor desde 17 de março de 2026, vale para produto direcionado a esse público ou de acesso provável por ele. Entre outros deveres: não projetar interface que comprometa a autonomia ou a escolha do usuário (art. 18, § 2º); adotar por padrão configuração que evite uso compulsivo (art. 8º, IV); limitar, na configuração padrão da supervisão parental, recursos que estendem o uso artificialmente, como reprodução automática, recompensa por tempo de uso e notificações (art. 17, § 4º, II); não oferecer caixas de recompensa em jogos (art. 20).
- **Mesmo padrão em dois regimes.** O mesmo design pode violar a lei de consumo (engano) e a de dados (consentimento inválido); a mitigação de um não resolve o outro.

> Nota (posição minoritária): parte da literatura jurídica e de negócios sustenta que muitos desses padrões são marketing agressivo comum, equivalente ao comércio físico, e que regular por "design" arrisca limites vagos. A posição dominante em reguladores e pesquisa é que a escala, a personalização e a medição contínua digitais tornam o efeito maior e mais difícil de o usuário perceber, e que a falta de um conceito único pede critérios explícitos (como os quatro testes acima) em vez de proibição geral.

> Nota (posição minoritária 2): algumas fontes de catálogo tratam "engajamento aditivo" como padrão enganoso; outras o veem como questão distinta, de bem-estar, sem engano factual. Trate como risco de revisão ética mesmo onde não há proibição expressa e como requisito legal onde há, a começar por produto acessível a crianças e adolescentes.

## Checklist

**Ao planejar**

- [ ] A demanda declara a meta em termos de benefício ao usuário e não só de conversão ou retenção?
- [ ] Há métricas de guarda-corpo (cancelamento, estorno, reclamação, arrependimento, tempo para cancelar) definidas junto da métrica de conversão?
- [ ] O fluxo de saída (cancelar, excluir, revogar, recusar) está especificado no mesmo escopo que o fluxo de entrada?
- [ ] Preços, recorrência, taxas, data de cobrança e condições estão especificados como informação exibida antes da confirmação?
- [ ] Elementos de urgência, escassez, popularidade e avaliação têm fonte de dados real definida?
- [ ] Opções padrão foram escolhidas pelo benefício do usuário e não da empresa?
- [ ] O público inclui vulneráveis e o fluxo foi pensado para eles?
- [ ] Jurídico e privacidade foram consultados em fluxos recorrentes e de consentimento?

**Ao revisar**

- [ ] Aceitar e recusar têm mesmo destaque, mesma forma e texto neutro?
- [ ] Contar passos, canais e tempo: sair custa no máximo o que custou entrar?
- [ ] O total obrigatório aparece na primeira exibição do preço?
- [ ] Algum texto usa dupla negação, culpabilização, rótulo invertido ou botão cujo efeito difere do rótulo?
- [ ] Caixas marcadas por padrão: alguma beneficia a empresa contra o interesse do usuário?
- [ ] Cronômetros reiniciam? Contadores de atividade vêm de dado real?
- [ ] Pedidos repetidos têm opção de "não perguntar de novo" e ela é respeitada?
- [ ] O serviço está condicionado a dados ou aceites não necessários?
- [ ] Variantes de experimento foram checadas pelos quatro testes antes de rodar?
- [ ] Há evidência arquivada (capturas, versões, datas) do fluxo que foi ao ar?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cadastro em um clique, cancelamento só por telefone ou por formulário escondido | Cancelar no mesmo canal, em passos equivalentes |
| Teste grátis que vira cobrança sem lembrete | Aviso antes do fim, consentimento explícito, lembrete antes da primeira cobrança |
| Preço de vitrine menor que o final; taxas surgem no último passo | Total obrigatório desde a primeira exibição |
| Botão "Aceitar" grande e colorido; "Recusar" cinza, pequeno ou em link | Mesmo estilo, tamanho e posição equivalentes |
| Texto de recusa culpabiliza ("não quero economizar") | Rótulo neutro ("Não, obrigado") |
| Caixa de extra pago ou de compartilhamento já marcada | Desmarcada por padrão |
| Contagem regressiva que reinicia ao recarregar | Remover, ou ligar a prazo real e verificável |
| "Restam 2 unidades" gerado sem lastro de estoque | Mostrar só estoque real |
| Avaliações ou atividade "ao vivo" fabricadas | Remover; só dados verificados |
| Pedido de notificação ou permissão a cada sessão | Pedir uma vez, no contexto; respeitar "não" |
| Rolagem ou reprodução automática infinita sem controle do usuário | Limite configurável, pausa explícita, padrão conservador |
| Consentimento agrupado ou exigido para usar o serviço | Consentimento granular, por finalidade, serviço não condicionado a dados desnecessários |
| Configuração de privacidade espalhada em vários menus, em idiomas ou termos diferentes | Painel único, consistente, no idioma do usuário |
| Experimento escolhe como vencedora a variante que mais converte, sem olhar cancelamento e estorno | Decidir por conversão com guarda-corpo de arrependimento e reclamação |
| Meta de equipe é só "aumentar conversão de plano" | Acrescentar retenção saudável, estorno e satisfação de quem converteu |
| Engenheiro implementa em silêncio e comenta "foi o produto que pediu" | Registrar objeção, propor alternativa, escalar |
| "Só nesta campanha" ou "só por uma semana" | Mesma regra; engano temporário continua engano |

**Posição do engenheiro.** A responsabilidade por um padrão enganoso é compartilhada entre quem pede, quem aprova e quem implementa. "Eu só implementei" não afasta a responsabilidade ética nem, dependendo do caso, a jurídica da organização. A conduta esperada é graduada:

1. **Nomear** o padrão em termos objetivos (categoria da taxonomia, teste que falha, usuários afetados) em vez de opinião.
2. **Propor alternativa honesta** que atenda à meta legítima (ex.: reduzir cancelamento melhorando o valor percebido, lembrete útil, pausa de assinatura, oferta de retenção opcional).
3. **Registrar** por escrito a objeção e a decisão (ver [decisões e documentação](../decisoes-e-documentacao/)).
4. **Escalar** a quem tem autoridade (produto, jurídico, privacidade, liderança técnica; ver [papéis de liderança técnica](./10-papeis-de-lideranca-tecnica.md)) — usar o caminho de escalonamento definido pela organização.
5. **Recusar** a implementação quando o engano é factual, o dano é a vulneráveis ou há violação legal evidente, usando os canais formais; considerar a saída da tarefa como último recurso e preservar o registro. Segurança psicológica e incentivos que permitam objetar estão em [cultura de engenharia](./11-cultura-de-engenharia-e-seguranca-psicologica.md); princípios gerais de ética em [ética e responsabilidade profissional](./18-etica-e-responsabilidade-profissional.md) e [avaliação de impacto e danos](./19-avaliacao-de-impacto-e-danos.md).

Agentes de IA que recebam a demanda DEVEM sinalizar o padrão ao solicitante, oferecer a alternativa honesta e não implementar o elemento enganoso de forma silenciosa.

## Exemplo agnóstico

Revisão automatizada de fluxo (pseudocódigo) com os testes de simetria e veracidade, e métricas de guarda-corpo.

```
// Especificação declarativa de um fluxo de assinatura
fluxo "assinatura_plano" {
  entrada: { passos: 3, canal: "app", destaque_aceitar: "primario", destaque_recusar: "primario" }
  saida:   { passos: 3, canal: "app", exige_contato_humano: false, oferta_retencao: "opcional_pulavel" }
  preco:   { exibido_inicial: "total_obrigatorio", taxas_ocultas: false }
  recorrencia: { teste_gratis: true, aviso_antes_primeira_cobranca_dias: 3, consentimento_explicito: true }
  padroes: { caixas_extras_marcadas: false }
  afirmacoes: [
    { texto: "restam {n} vagas", fonte: "estoque.real", verificavel: true }
  ]
}

funcao auditar(fluxo):
  achados = []
  // dado ausente nao e conformidade: sem declaracao completa, nao ha aprovacao
  para campo em todos_os_campos_da_especificacao_acima:
    se campo nao declarado em fluxo:                       achados.add("nao declarado: " + campo)
  se achados nao vazio: retorne achados

  se fluxo.saida.passos > fluxo.entrada.passos:           achados.add("assimetria de passos")
  se fluxo.saida.canal != fluxo.entrada.canal:             achados.add("canal de saida diferente")
  se fluxo.saida.exige_contato_humano:                     achados.add("saida exige contato humano")
  se fluxo.saida.oferta_retencao nao em ["nenhuma", "opcional_pulavel"]: achados.add("retencao obrigatoria")
  se fluxo.entrada.destaque_aceitar != fluxo.entrada.destaque_recusar: achados.add("hierarquia visual assimetrica")
  se fluxo.preco.exibido_inicial != "total_obrigatorio":    achados.add("preco gotejado")
  se fluxo.preco.taxas_ocultas:                            achados.add("taxa oculta")
  se fluxo.recorrencia.teste_gratis e fluxo.recorrencia.aviso_antes_primeira_cobranca_dias < 1:
                                                           achados.add("sem lembrete antes da cobranca")
  se fluxo.recorrencia.consentimento_explicito == falso:    achados.add("assinatura sem consentimento explicito")
  para a em fluxo.afirmacoes:                              // lista vazia e valida
    se nao a.verificavel ou a.fonte == nulo:               achados.add("afirmacao sem lastro: " + a.texto)
  se fluxo.padroes.caixas_extras_marcadas:                  achados.add("pre-selecao contra o usuario")
  retorne achados   // bloquear lancamento se nao vazio

// Metricas de decisao de experimento: conversao + guarda-corpo
decidir_variante(v):
  retorne v.conversao > base.conversao
      e v.cancelamento_1o_ciclo <= base.cancelamento_1o_ciclo * 1.05
      e v.estorno_e_disputa     <= base.estorno_e_disputa
      e v.contatos_cobranca_nao_reconhecida <= base.contatos_cobranca_nao_reconhecida
      e v.tempo_para_cancelar   <= base.tempo_para_cancelar
```

## Referências

**Livros**

- Harry Brignull, *Deceptive Patterns: Exposing the Tricks Tech Companies Use to Control You*, índice (Partes 1 a 6, capítulos 1 a 34) — https://www.deceptive.design/book/contents — embasa: existência e estrutura do livro; definição e origem do termo (o relatório da FTC abaixo confirma a autoria do termo em 2010) (não aberto: citado por conhecimento consolidado; só o índice foi aberto, não o texto dos capítulos; Parte sobre exemplos reais e defesa do usuário).

**Artigos/papers**

- Jamie Luguri e Lior Strahilevitz, "Shining a Light on Dark Patterns", *Journal of Legal Analysis*, 2021 — https://academic.oup.com/jla/article/13/1/43/6180579 — embasa: experimentos, taxas de adesão (11,3%, 25,8%, 41,9%), reação negativa, pergunta capciosa, limiar de "dobrar a adesão", ausência de efeito significativo do preço (US$ 2,99 e 8,99 no primeiro experimento; 8,99 e 38,99 no segundo).
- Arunesh Mathur, Jonathan Mayer, Mihir Kshirsagar, "What Makes a Dark Pattern... Dark? Design Attributes, Normative Considerations, and Measurement Methods", CHI 2021 — https://arxiv.org/pdf/2101.04843 — embasa: ausência de definição única, lentes normativas, baseline e limiar para identificação, cronômetros que reiniciam.
- Arunesh Mathur et al., "Dark Patterns at Scale: Findings from a Crawl of 11K Shopping Websites", 2019 (apenas resumo aberto) — https://arxiv.org/abs/1907.07032 — embasa: 53 mil páginas, 11 mil sites, 1.818 instâncias, 15 tipos em 7 categorias, 22 fornecedores terceiros.
- FTC Staff Report, "Bringing Dark Patterns to Light", setembro de 2022 (PDF) — https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf — embasa: tabela de padrões (preço gotejado, assinatura oculta, moeda intermediária, falsa hierarquia, isca e troca), cancelamento tão fácil quanto a contratação, dados de preço gotejado (20% e 14%), casos de cobrança em compras de crianças e de cancelamento difícil.

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- Deceptive Design, "Deceptive pattern types" — https://www.deceptive.design/types — embasa: catálogo de 18 tipos (obstrução, furtividade, cancelamento difícil, pré-seleção, urgência e escassez falsas, confirmshaming, insistência, projeto aditivo etc.).
- EDPB, Guidelines 03/2022 on deceptive design patterns in social media platform interfaces, versão 2.0 (PDF) — https://www.edpb.europa.eu/system/files/2023-02/edpb_03-2022_guidelines_on_deceptive_design_patterns_in_social_media_platform_interfaces_v2_en_0.pdf — embasa: seis categorias por efeito (sobrecarga, salto, direcionamento, obstrução, volúvel, deixado no escuro), lealdade como princípio guarda-chuva, relação com regime de plataformas digitais.
- Brasil, Lei 15.211/2025 (proteção de crianças e adolescentes em ambientes digitais) — https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm — embasa: alcance (art. 1º), uso compulsivo (art. 8º, IV), supervisão parental por padrão (art. 17, § 4º), interface manipulativa (art. 18, § 2º), caixas de recompensa (art. 20) e vigência (art. 41-A).
- DLA Piper, "FTC's click-to-cancel rule voided", julho de 2025 — https://www.dlapiper.com/en-us/insights/publications/2025/07/ftcs-click-to-cancel-rule-voided — embasa: anulação por vício de procedimento, permanência da regra antiga de opção negativa e da vedação geral, regras estaduais.
