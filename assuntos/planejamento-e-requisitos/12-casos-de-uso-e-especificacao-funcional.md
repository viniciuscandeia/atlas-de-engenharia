---
assunto: "planejamento-e-requisitos"
topico: "casos-de-uso-e-especificacao-funcional"
resumo: "Como especificar comportamento funcional com precisão suficiente para construir: casos de uso por objetivo, fatias, regras de negócio, tabelas de decisão, EARS, job stories e medida de detalhe."
quando_ler: "ao transformar uma necessidade em comportamento a construir, ao escrever fluxos com exceções, ao extrair regras de negócio de um fluxo, ao redigir requisitos textuais ou ao decidir quanto detalhar antes de implementar"
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/15-mvp-produto-minimo-viavel]
---
# Casos de uso e especificação funcional

## Conceitos

**Especificação funcional** é a descrição verificável do que o sistema faz: quem o aciona, com que objetivo, o que acontece em cada caminho (sucesso, desvio, falha), que regras de negócio restringem o resultado e o que fica garantido ao final. Não descreve tela, tecnologia, esquema de dados nem qualidade operacional. Qualidade (desempenho, disponibilidade etc.) é tratada em [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md); a taxonomia de requisitos está em [01-fundamentos-de-requisitos](./01-fundamentos-de-requisitos.md).

**Caso de uso.** Descrição textual de todos os cenários pelos quais um ator tenta alcançar **um** objetivo usando o sistema. É um contrato de comportamento entre stakeholders: o que o sistema promete a cada interessado, não só ao ator que o aciona. O valor está no texto; o diagrama de casos de uso é apenas índice visual e tem pouco valor isolado.

Elementos do caso de uso:

| Elemento | Significado |
|---|---|
| Escopo | A caixa-preta em discussão: empresa, sistema ou subsistema. Fixar um escopo evita passos que oscilam entre processo de negócio e interação com o sistema. |
| Nível de objetivo | Resumo (guarda-chuva de vários objetivos de usuário), objetivo de usuário (o ator conclui numa sessão, geralmente com valor próprio) ou subfunção (passo reutilizável que serve a um objetivo de usuário). Objetivo de usuário é o nível padrão. |
| Ator primário | Quem tem o objetivo. Ator pode ser pessoa, organização ou outro sistema. Interessado que nunca interage com o sistema não é ator, mas tem interesses. |
| Stakeholders e interesses | Cada parte afetada e o que ela precisa. O cenário principal deve satisfazer todos (auditoria, regulador, suporte, segurança também). |
| Pré-condições | O que já é verdade ao iniciar. Não são rechecadas dentro do caso de uso. |
| Gatilho | O evento que inicia o caso de uso. |
| Garantia mínima | O que vale em **qualquer** desfecho, inclusive falha (ex.: nada foi cobrado sem registro). |
| Garantia de sucesso | O que vale quando o objetivo foi alcançado. |
| Cenário principal de sucesso | Sequência numerada de passos, caminho feliz único, sem desvios. |
| Extensões | Todos os desvios, alternativas e falhas, numerados pelo passo de origem (3a, 3a1). |
| Variações de tecnologia e dados | Formas diferentes de executar um mesmo passo (canais, formatos). |

**Formalidade.** Três formatos: *breve* (um parágrafo, para o início ou itens de backlog), *casual* (alguns parágrafos com caminho principal e desvios-chave) e *completo* (todos os campos). A maioria dos casos de uso deve ficar breve ou casual; só os críticos ou complexos justificam o formato completo. Não se refina o que ainda vai mudar.

**Use-Case 2.0 e fatias.** O caso de uso continua sendo a unidade de entendimento (objetivo + fluxos), mas deixa de ser a unidade de entrega. A **história de caso de uso** é um caminho de ponta a ponta pelo caso de uso (o fluxo básico ou uma alternativa completa). A **fatia** reúne uma ou mais histórias, de forma que o resultado seja implementável numa iteração, entregue valor ao usuário e permita feedback. Toda fatia carrega seu(s) caso(s) de teste, o equivalente do critério de aceite. O fluxo básico é implementado primeiro, porque sem ele o objetivo nunca se completa; os fluxos alternativos são opcionais e entram conforme a necessidade. Fatia grande é refatiada. O recorte é vertical (do primeiro ao último passo, atravessando todas as camadas), nunca horizontal por camada técnica.

**Regras de negócio.** Declarações sobre o negócio que restringem ou derivam resultados (ex.: "pedido acima do limite exige aprovação"). Diferem de fluxo: o fluxo diz **como o ator e o sistema interagem**; a regra diz **o que é permitido, obrigatório ou como se calcula**, independentemente de quem executa ou em que tela. A regra vale em todos os fluxos que a tocam. Separar regra de processo evita repetir a mesma condição em vários casos de uso e permite mudá-la num só lugar. Uma regra que só se consegue enunciar de forma procedural, e não em linguagem declarativa, provavelmente ainda não é uma regra bem entendida. Exceções a uma regra são outras regras.

**Tabela de decisão.** Grade com condições nas linhas e regras nas colunas (cada coluna é uma combinação de escolhas), mais as saídas. Responde "sob que condições ocorre esta saída?" ou "dadas estas condições, qual saída?". Serve quando **não há ordem** de avaliação entre as condições; se a ordem importa, use árvore de decisão. Vantagem: garante completude (todas as combinações aparecem), rastreia saída até condição e é rápida de construir. Propriedades verificáveis: **completude** (todo caso tem resultado) e **consistência** (todo caso casa com exatamente uma regra, ou todas as regras que o casam dão o mesmo resultado).

**EARS (Easy Approach to Requirements Syntax).** Notação leve para requisitos de uma frase, com ordem fixa de cláusulas que segue a lógica temporal: `[Enquanto <pré-condição>,] [Quando <gatilho>,] o <sistema> deverá <resposta>`. Seis padrões: o ubíquo não tem palavra-chave; estado, evento, opcional e indesejado têm a sua; o complexo combina as anteriores:

| Padrão | Sintaxe | Uso |
|---|---|---|
| Ubíquo | O `<sistema>` deverá `<resposta>`. | Sempre vale; sem gatilho nem estado. |
| Dirigido por estado | Enquanto `<pré-condição>`, o `<sistema>` deverá `<resposta>`. | Comportamento que dura enquanto uma condição é verdadeira. |
| Dirigido por evento | Quando `<gatilho>`, o `<sistema>` deverá `<resposta>`. | Resposta a um evento pontual. |
| Funcionalidade opcional | Onde `<funcionalidade presente>`, o `<sistema>` deverá `<resposta>`. | Variantes ou configurações do produto. |
| Comportamento indesejado | Se `<gatilho>`, então o `<sistema>` deverá `<resposta>`. | Falha, entrada inválida, situação anormal. |
| Complexo | Combinação: Enquanto…, quando…, o sistema deverá…; também com Se/Então. | Estado e evento juntos. |

Um requisito EARS tem zero ou mais pré-condições, zero ou um gatilho, um nome de sistema e uma ou mais respostas. O ganho é reduzir ambiguidade, mistura de condição com resposta e frases com vários requisitos escondidos.

**Job story.** Formato `Quando <situação>, quero <motivação>, para poder <resultado esperado>`. Diferente da história de usuário, o foco é a situação disparadora e a tarefa, não o papel de quem a executa. Útil quando os usuários não diferem em necessidade (o aviso na submissão de um pedido vale para qualquer submissor) ou quando o backlog vira uma lista de "Como usuário…". Detalhes de história de usuário e fatiamento estão em [13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md); critérios de aceite e BDD em [14-criterios-de-aceite-e-bdd](./14-criterios-de-aceite-e-bdd.md).

**Quanta especificação basta.** Sempre alguém decide os detalhes: ou o analista os documenta antes, ou desenvolvedores e representantes do cliente os resolvem durante a construção. "O requisito pode ser vago, mas o produto será específico." A pergunta de projeto é quem decide o quê e quando, equilibrando o custo de escrever contra o risco de retrabalho tardio. Detalhar sem limite também é falha: tempo especificando é tempo não construindo.

## Regras

1. **DEVE** escrever cada caso de uso no nível de objetivo de usuário, com título em forma verbal ativa que nomeia o objetivo do ator (ex.: "Registrar pedido"). Porque: nível baixo vira lista de cliques e nível alto vira processo de negócio sem comportamento verificável. Teste de nível: perguntar "por quê?" sobe o nível; "como?" desce.
2. **DEVE** montar primeiro a lista ator–objetivo–nível e só depois detalhar. Porque: a lista dá o escopo do sistema, permite priorizar e evita casos de uso por entidade (criar/editar/excluir X), que não são objetivos de ninguém.
3. **DEVE** fixar escopo e ator primário antes de escrever passos. Porque: sem isso os passos oscilam entre o que a organização faz e o que o sistema faz.
4. **DEVE** manter o cenário principal como um único caminho de sucesso, de 3 a 9 passos, em voz ativa, sem "se" dentro dele. Porque: todo desvio é complicação sobre o caminho principal e precisa estar nas extensões para o texto continuar legível. Mais de 9 passos indica que um trecho deve virar subfunção.
5. **DEVE** descrever passos como intenção do ator e resposta do sistema, não como interface (botão, campo, tela). Porque: detalhe de interface envelhece primeiro e engessa o projeto; vai para variações de tecnologia e dados, ou para o protótipo.
6. **DEVE** registrar todos os desvios nas extensões, numeradas pelo passo de origem (`3a`), cada uma abrindo com uma condição escrita como fato ("o cartão expirou") e terminando em retorno a um passo, outro sucesso ou falha que respeita a garantia mínima. Porque: extensão sem desfecho deixa o estado do sistema indefinido.
7. **DEVE** descobrir extensões percorrendo cada passo principal e perguntando: o que pode falhar aqui, o que pode ser diferente, quem mais pode agir, o que pode mudar entre este passo e o próximo? Porque: a lista de extensões é o contrato de tratamento de exceção e é onde se perde mais requisito.
8. **DEVE** declarar garantia mínima e garantia de sucesso quando o caso de uso altera estado, dinheiro ou dados de terceiros. Porque: transformam "tratamento de erro" em obrigação verificável (ex.: nenhum pagamento sem registro correspondente).
9. **DEVE** listar stakeholders e interesses nos casos de uso críticos e conferir que o cenário principal e as extensões atendem a cada interesse. Porque: interessados esquecidos (auditoria, conformidade, operação) geram requisitos descobertos tarde.
10. **DEVE** extrair regras de negócio para catálogo próprio, com identificador, enunciado declarativo, fonte e responsável, e referenciá-las nos passos e extensões por identificador. Porque: a mesma regra aparece em vários fluxos e deve mudar num só lugar, com dono e rastreabilidade.
11. **DEVE** escrever a regra em linguagem declarativa de negócio, usando termos da [06-linguagem-ubiqua](./06-linguagem-ubiqua.md), sem "chame", "grave", "valide na tela". Porque: regra procedural mistura política com implementação e não é verificável por quem é dono do negócio.
12. **DEVE** usar tabela de decisão quando um resultado depende de combinação de duas ou mais condições independentes, ou quando o texto da regra já tem "exceto", "a menos que" encadeados. Porque: prosa esconde combinações não cobertas; a grade as torna visíveis.
13. **DEVE** verificar cada tabela de decisão quanto a completude e consistência: número de colunas igual ao produto das escolhas (antes de simplificar), nenhuma combinação repetida, nenhum caso casando regras com saídas diferentes. Porque: lacuna deixa a decisão sem resposta; sobreposição faz o resultado depender da ordem de implementação.
14. **DEVE** garantir que as escolhas de cada condição sejam exaustivas e mutuamente exclusivas (faixas `<1` e `1–5`, não `0–1` e `1–5`). Porque: faixas que se tocam criam duplo casamento.
15. **DEVE** pôr cada condição em sua própria linha da tabela, sem combinar condições em uma. Porque: condições combinadas impedem checar completude.
16. **DEVERIA** usar o traço (irrelevante) apenas para fundir colunas que diferem só em condições irrelevantes ao resultado, nunca para apagar colunas por conveniência. Porque: simplificar sem preservar a cobertura perde combinações.
17. **DEVERIA** usar EARS para requisitos textuais de uma frase que ficam fora de um caso de uso (comportamentos de fundo, reações a eventos, requisitos de variantes), uma resposta de comportamento por requisito e um único padrão por frase. Porque: a ordem fixa de cláusulas expõe gatilho, estado e resposta e impede requisitos compostos.
18. **DEVERIA** escrever o comportamento indesejado em padrão próprio (Se… então…), com o requisito separado do comportamento normal. Porque: falhas especificadas só implicitamente não são implementadas nem testadas.
19. **DEVERIA** usar o tempo verbal normativo de forma consistente ("deverá" obrigatório; "deveria" desejável; "poderá" permitido) e definir isso uma vez no documento. Porque: variação de verbo gera disputa sobre obrigatoriedade.
20. **DEVERIA** fatiar o caso de uso em fatias verticais: o fluxo básico primeiro, depois alternativas ou extensões agrupadas por valor e risco, cada fatia com seus casos de teste. Porque: entrega valor cedo e transforma a especificação em backlog sem perder o contexto do objetivo completo.
21. **DEVERIA** calibrar o detalhe pelo contexto (ver tabela em Decisões) e registrar a calibração escolhida no próprio documento ("quem decide o quê e quando"). Porque: a decisão sobre detalhe é de risco e custo, não de preferência estética.
22. **DEVERIA** escrever critérios de verificabilidade enquanto especifica (ao menos um cenário de teste por fluxo e por regra); texto que não se consegue testar está ambíguo. Porque: tentar escrever o teste é o detector mais barato de ambiguidade.
23. **DEVERIA** usar job story em vez de história de usuário quando o papel do ator é irrelevante para o comportamento ou quando o gatilho situacional determina a solução. Porque: o contexto ("quando…") carrega a informação que o papel esconde.
24. **EVITAR** inclusão profunda entre casos de uso (hierarquias de incluir/estender). Porque: o leitor perde o fluxo; extrair subfunção só quando o trecho se repete em vários casos ou polui o principal.
25. **EVITAR** casos de uso para requisitos que não são interação: algoritmos, regras de cálculo puras, qualidade. Porque: o formato força narrativa onde cabem tabela, fórmula ou cenário de qualidade.
26. **EVITAR** especificação completa antecipada de tudo; formalizar por completo só o crítico e o complexo. Porque: produz documento que muda antes de ser usado e atrasa o feedback.
27. **EVITAR** palavras vagas ("rápido", "adequado", "quando necessário", "etc.", "e/ou", "conforme apropriado") em requisitos. Porque: cada leitor as interpreta de modo diferente; quantificar ou apontar a regra.
28. **EVITAR** misturar no mesmo passo ou requisito fluxo, regra, dado e qualidade. Porque: cada um muda por motivo diferente e tem dono diferente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O comportamento é uma interação com objetivo de ator e vários desvios possíveis | Caso de uso no nível de objetivo de usuário | Se é uma reação isolada a evento ou condição, requisito EARS |
| O objetivo só se completa em várias sessões ou envolve vários atores no tempo | Caso de uso de resumo listando os objetivos de usuário como passos | Um único caso de uso de objetivo de usuário |
| Um trecho se repete em vários casos de uso ou passa de 9 passos | Extrair subfunção e referenciar | Manter inline |
| O caso de uso é de baixo risco ou ainda incerto | Formato breve ou casual | Formato completo só para crítico (dinheiro, dados de terceiros, conformidade, integração externa) |
| Resultado depende de combinação de condições sem ordem | Tabela de decisão | Se há ordem de avaliação, árvore de decisão ou sequência de regras |
| Há 5 ou mais condições binárias | Simplificar com traço e consolidar condições multivaloradas; reavaliar se o modelo está em um nível só | Tabela completa sem simplificação |
| Uma só condição com um limite simples | Regra em frase declarativa | Tabela |
| Requisito é uma frase de comportamento fora de fluxo de interação | EARS no padrão que corresponde (evento, estado, indesejado, opcional) | Se tem vários gatilhos ou estados encadeados, padrão complexo ou quebrar em requisitos |
| O requisito tem variante opcional por produto ou configuração | Padrão "Onde…" | Ubíquo |
| O backlog está cheio de "Como usuário…" e o papel não altera a solução | Job story | História de usuário com papel real |
| A regra é compartilhada por vários fluxos | Entrada no catálogo de regras, referenciada por identificador | Texto inline se for única |
| Clientes e especialistas participam continuamente e a equipe conhece o domínio | Menos detalhe escrito; registrar decisões à medida que surgem; testes crescem de forma incremental | Detalhar por escrito |
| Desenvolvimento terceirizado, equipe dispersa, testes derivados do requisito, estimativa precisa ou rastreabilidade regulatória | Mais detalhe: exceções, erros, regras e testes escritos | Menos detalhe |
| Existe sistema legado ou precedente como referência | Usar o legado como referência, mas registrar o comportamento oculto (exceções, regras, relações de dados) que ele implementa | Especificar do zero |
| Parte da solução virá de um pacote de mercado | Casos de uso e regras que o pacote deve cumprir e permitir alterar; requisitos só para extensões e integrações | Especificação funcional completa |
| Extensão ou falha não recuperável | Terminar o caso de uso em falha, respeitando a garantia mínima | Extensão recuperável: voltar a um passo do cenário principal |

> Nota (posição minoritária): parte da comunidade de métodos ágeis prefere conversa contínua, cartões curtos e critérios de aceite em vez de casos de uso textuais, e trata a especificação escrita como desperdício. A posição dominante na engenharia de requisitos é que a decisão de detalhe é de custo e risco: conversa substitui documentação apenas com cliente presente e equipe experiente. O Use-Case 2.0 concilia as posições mantendo o caso de uso como entendimento e a fatia como unidade de entrega.

> Nota (posição minoritária): alguns autores sustentam que o diagrama de casos de uso é suficiente como catálogo de escopo; a posição dominante é que o texto do caso de uso é o requisito e o diagrama apenas ilustra.

> Nota (divergência de nome): "história de caso de uso" e "fatia" são termos do Use-Case 2.0; fora dele, "cenário" costuma designar um caminho concreto de execução e "fluxo alternativo" o que aqui se chama extensão.

## Checklist

**Ao planejar**

- [ ] Atores e objetivos listados (ator, objetivo, nível) antes de detalhar qualquer caso de uso.
- [ ] Escopo do sistema definido (o que está dentro e fora da caixa-preta).
- [ ] Cada objetivo de usuário priorizado por valor e risco; só os críticos escolhidos para formato completo.
- [ ] Decidido quem resolve cada categoria de detalhe (documentado antes ou decidido na construção) e por quê.
- [ ] Fatores de calibração avaliados: envolvimento do cliente, experiência da equipe, terceirização, dispersão, testes baseados em requisito, rastreabilidade.
- [ ] Padrão do documento definido: formato dos casos de uso, convenção de verbos normativos, catálogo de regras, onde ficam as tabelas de decisão.
- [ ] Termos do domínio alinhados à linguagem ubíqua antes de escrever (ver [06-linguagem-ubiqua](./06-linguagem-ubiqua.md)).

**Ao revisar**

- [ ] Título é um objetivo do ator em verbo ativo; nível e escopo estão claros.
- [ ] Ator primário nomeado; o objetivo é alcançável numa sessão (nível de usuário).
- [ ] Stakeholders e interesses cobertos pelo cenário principal e pelas extensões.
- [ ] Cenário principal com 3 a 9 passos, voz ativa, sem "se", sem detalhe de interface.
- [ ] Todo desvio está em extensão numerada; cada extensão abre com fato e termina com desfecho explícito.
- [ ] Para cada passo principal, perguntado "o que pode falhar ou diferir aqui?".
- [ ] Pré-condições, garantia mínima e garantia de sucesso presentes onde há alteração de estado.
- [ ] Regras referenciadas por identificador, sem duplicação no texto do fluxo.
- [ ] Cada tabela de decisão: condições em linhas separadas, escolhas exaustivas e exclusivas, nenhuma combinação repetida, nenhuma lacuna, simplificações preservam cobertura.
- [ ] Cada requisito EARS: um padrão, um sistema, resposta clara, sem palavras vagas, sem "e/ou".
- [ ] Cada fluxo e cada regra tem ao menos um cenário de teste associado.
- [ ] Sem hierarquia profunda de incluir/estender; subfunções só onde repetem.
- [ ] Nenhuma decisão de detalhe sem dono: o que ficou vago está registrado como vago de propósito.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Casos de uso do tipo "Criar/Editar/Excluir/Listar <entidade>" | Substituir por objetivos reais do ator ("Cadastrar fornecedor para poder comprar dele"); CRUD aparece como passo, não como caso de uso |
| Título descreve ação de tela ou campo ("Clicar em Salvar") | Subir de nível perguntando "por quê?" até chegar ao objetivo de usuário |
| Passos citam botão, campo, tela ou tecnologia | Reescrever como intenção do ator e responsabilidade do sistema; mover detalhe de interface para variações ou protótipo |
| Voz passiva ("o pedido é validado") | Dizer quem age ("o sistema valida o pedido") |
| "Se" dentro do cenário principal | Tirar o ramo para uma extensão numerada |
| Cenário principal com mais de 9 passos | Extrair subfunção ou subir o nível de abstração dos passos |
| Extensão sem desfecho ou sem estado final | Terminar em retorno a passo, outro sucesso ou falha com garantia mínima |
| Só se especifica o caminho feliz; "tratar erros" sem lista | Percorrer cada passo listando falhas e variações; cada uma vira extensão |
| A mesma regra copiada em vários casos de uso, com redações levemente diferentes | Mover para catálogo de regras com identificador e referenciar |
| Regra escrita como instrução procedural ("ao gravar, chamar a validação X") | Reescrever como enunciado declarativo de negócio ("um pedido acima do limite exige aprovação") |
| Parágrafo de prosa com vários "exceto" e "a menos que" encadeados | Tabela de decisão |
| Tabela de decisão com colunas apagadas "por serem óbvias" | Reintroduzir as combinações e simplificar com traço onde a condição é irrelevante |
| Dois casos da tabela casando com saídas diferentes | Dividir uma das regras ou ajustar faixas até cada caso casar com exatamente uma regra |
| Faixas de condição que se tocam (0–1 e 1–5) | Reescrever como `<1`, `1–5` ou `<=1`, `>1–5` |
| Requisito com "e", "ou" e várias respostas juntas | Quebrar em requisitos EARS de uma resposta cada |
| "O sistema deve ser rápido / amigável / robusto" | Mover para atributo de qualidade quantificado em [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md) |
| Documento inteiro formal e completo antes de qualquer código | Formalizar só o crítico; fatiar e entregar o fluxo básico para obter feedback |
| Especificação mínima em projeto terceirizado ou regulado | Aumentar detalhe: exceções, regras, testes, rastreabilidade |
| Caso de uso de semanas de escrita sem protótipo ou fatia entregue | Limitar o formato (breve/casual), validar com fatia vertical |
| Lista de "Como usuário…" idênticas | Trocar por job stories centradas na situação ou por requisitos EARS |
| Fatia = camada técnica ("só o banco de dados do pedido") | Refatiar verticalmente: um caminho completo, com valor e feedback |
| Diagrama de casos de uso sem texto por trás | Escrever o texto; o diagrama é só índice |

## Exemplo agnóstico

Sistema fictício de pedidos. Escopo: sistema de vendas. Nível: objetivo de usuário.

```text
CASO DE USO: Fechar pedido
Escopo: sistema de vendas       Nível: objetivo de usuário
Ator primário: Cliente
Stakeholders e interesses:
  Cliente   — pagar o valor correto e saber o prazo de entrega
  Financeiro — nenhum pedido concluído sem registro de cobrança
  Estoque   — reserva coerente com a disponibilidade
Pré-condição: cliente identificado; carrinho com ao menos 1 item
Gatilho: cliente pede para fechar o pedido
Garantia mínima: ao terminar, nenhuma cobrança sem pedido registrado; nenhuma reserva sem pedido
Garantia de sucesso: pedido registrado, estoque reservado, cobrança autorizada

Cenário principal
  1. Cliente confirma itens e endereço de entrega.
  2. Sistema calcula o valor total (regras R-PRECO-1..3).
  3. Sistema determina a modalidade de aprovação (tabela T-APROV).
  4. Sistema reserva o estoque dos itens.
  5. Cliente informa a forma de pagamento.
  6. Sistema autoriza a cobrança.
  7. Sistema registra o pedido e informa o prazo de entrega.

Extensões
  1a. Endereço fora da área atendida:
      1a1. Sistema informa a restrição e oferece retirada.
      1a2. Cliente escolhe retirada: volta ao passo 2. Cliente desiste: falha (garantia mínima).
  3a. T-APROV resulta em "aprovação manual":
      3a1. Sistema reserva o estoque como no passo 4 (vale a extensão 4a), registra o pedido
           como pendente e notifica o aprovador.
      3a2. Caso de uso termina em sucesso parcial (pedido pendente; estoque reservado; nada
           cobrado). A cobrança ocorre no caso de uso "Aprovar pedido pendente".
  4a. Item sem estoque suficiente:
      4a1. Sistema oferece reduzir quantidade ou remover item.
      4a2. Cliente aceita: volta ao passo 2. Recusa: falha (nenhuma reserva persiste).
  5a. Cliente desiste ou não informa a forma de pagamento no prazo da reserva:
      5a1. Sistema libera a reserva. Falha (garantia mínima).
  6a. Autorização recusada:
      6a1. Sistema mantém a reserva e oferece outra forma de pagamento.
      6a2. Cliente informa outra: volta ao passo 6. Desiste ou o prazo da reserva vence:
           sistema libera a reserva; falha.
  6b. Tempo esgotado na autorização, resultado desconhecido:
      6b1. Sistema consulta o resultado. Autorizada: segue para o passo 7. Recusada: 6a.
      6b2. Ainda desconhecido: sistema registra o pedido como pendente de conciliação, mantém
           a reserva e informa o cliente. Termina em falha segura.
  7a. Registro do pedido falha depois da autorização:
      7a1. Sistema cancela a autorização e libera a reserva; informa o cliente. Falha.
```

Regra e tabela de decisão, separadas do fluxo:

```text
R-PRECO-1: O valor total é a soma de (preço unitário × quantidade) dos itens, menos descontos.
R-PRECO-2: Um desconto de campanha não pode, isoladamente, tornar o total negativo.

T-APROV (condições sem ordem de avaliação; "-" = irrelevante; saída = modalidade de aprovação)
               | R1 | R2 | R3 | R4 | R5
cliente novo   |  S |  S |  S |  N |  N
total > limite |  S |  N |  N |  S |  N
item restrito  |  - |  S |  N |  - |  -
-------------------------------------------
aprovação      |  M |  M |  A |  M |  A       (M = manual, A = automática)
```

Verificação de completude: as 3 condições binárias dão 2 x 2 x 2 = 8 combinações. R1 cobre 2 (S,S,S e S,S,N), R2 cobre 1 (S,N,S), R3 cobre 1 (S,N,N), R4 cobre 2 (N,S,S e N,S,N), R5 cobre 2 (N,N,S e N,N,N): 2 + 1 + 1 + 2 + 2 = 8, cada combinação em exatamente uma regra, portanto a tabela é completa e consistente. Defeito típico que a grade expõe: se R4 tivesse sido escrita só para (N,S,N), a combinação (N,S,S) ficaria sem regra (incompleta); se R5 fosse escrita como (N,-,-), ela se sobreporia a R4 e a combinação (N,S,S) casaria duas regras com saídas diferentes (inconsistente).

Requisitos EARS fora do fluxo:

```text
Ubíquo:        O sistema de vendas deverá registrar data e hora de cada alteração de status do pedido.
Evento:        Quando um pedido pendente é aprovado, o sistema de vendas deverá notificar o cliente.
Estado:        Enquanto o pedido estiver pendente de conciliação, o sistema de vendas deverá impedir novo fechamento com o mesmo carrinho.
Opcional:      Onde o cliente tiver endereço de retirada habilitado, o sistema de vendas deverá oferecer a retirada como modalidade.
Indesejado:    Se a autorização de pagamento retornar resultado desconhecido, então o sistema de vendas deverá manter o pedido pendente de conciliação.
Complexo:      Enquanto o pedido estiver pendente de aprovação manual, quando o aprovador rejeitar o pedido, o sistema de vendas deverá liberar a reserva de estoque.
```

Job story equivalente para o passo 7: `Quando concluo a compra, quero ver o prazo de entrega junto com o resumo, para poder decidir se aceito o pedido.`

Fatiamento (Use-Case 2.0), do caso "Fechar pedido":

```text
Fatia 1: fluxo básico (passos 1..7) com pagamento por uma forma, entrega no endereço
         teste: pedido fechado de ponta a ponta → registrado, reservado, cobrado
Fatia 2: extensão 4a (estoque insuficiente com redução de quantidade)
Fatia 3: extensões 5a, 6a, 6b e 7a (desistência, recusa, resultado desconhecido, falha no registro)
Fatia 4: extensão 3a (aprovação manual)
Fatia 5: extensão 1a (retirada)
Cada fatia atravessa todas as camadas e traz seus testes.
```

## Referências

**Livros**

- Alistair Cockburn, *Writing Effective Use Cases*, caps. 1–3 e 5–10 (contrato de comportamento, escopo, níveis de objetivo, stakeholders e interesses, cenário principal, extensões) (não aberto: citado por conhecimento consolidado). A regra é confirmada por fontes abertas: resumo detalhado das regras do livro em https://cdn.jsdelivr.net/npm/usecases-skill@0.1.0/skills/usecases/use-case-guide.md, resumo do verbete em https://en.wikipedia.org/wiki/Use_case e a recomendação de Fowler em https://martinfowler.com/bliki/UseCase.html — embasa: níveis de objetivo, formatos breve/casual/completo, 3 a 9 passos, extensões numeradas, garantias, erros comuns.
- Joy Beatty e Anthony Chen, *Visual Models for Software Requirements*, cap. 16 "Decision Table" (trecho oficial da editora) — https://learn.microsoft.com/en-us/archive/blogs/microsoft_press/new-book-visual-models-for-software-requirements — embasa: estrutura de tabela de decisão, escolhas exaustivas e mutuamente exclusivas, simplificação com traço, tabela versus árvore.
- Karl Wiegers e Joy Beatty, *Software Requirements*, 3ª ed., caps. 8 (Understanding user requirements), 9 (Playing by the rules), 10–11 (documentar e escrever bons requisitos) — sumário aberto em https://www.informit.com/store/software-requirements-9780735679665 (apenas sumário e descrição; texto dos capítulos não aberto: citado por conhecimento consolidado) — embasa: onde casos de uso, regras de negócio e redação de requisitos se situam no processo.
- Karl Wiegers, *More About Software Requirements*, cap. 13 "How Much Detail Do You Need?", conforme reproduzido na série "How Detailed Should Requirements Be?" (ver Blogs) — embasa: calibração do nível de detalhe.
- Ivar Jacobson, Ian Spence e Kurt Bittner, *Use-Case 2.0* (e-book) (não aberto: página da editora recusou acesso; conteúdo confirmado por fontes abertas abaixo) — embasa: história de caso de uso, fatia, fluxo básico primeiro.

**Artigos/papers**

- Alistair Mavin et al., "Easy Approach to Requirements Syntax (EARS)", síntese oficial em https://alistairmavin.com/ears/ — embasa: seis padrões EARS, ordem fixa de cláusulas, contagem de pré-condições, gatilho, sistema e respostas.
- Alan Klement, "Replacing the User Story with the Job Story" (texto original não aberto); formato e uso descritos em https://www.mountaingoatsoftware.com/blog/job-stories-offer-a-viable-alternative-to-user-stories — embasa: formato quando/quero/para poder e critério de escolha entre história de usuário e job story.
- Business Rules Group, *Business Rules Manifesto* v2.0 — https://www.businessrulesgroup.org/brmanifesto.htm — embasa: regras separadas de processos, declarativas, bem formadas, de propriedade do negócio.

**Blogs**

- Karl Wiegers, "How Detailed Should Requirements Be?", partes 1, 2 e 3 — https://www.modernanalyst.com/Resources/Articles/tabid/115/ID/2068/How-Detailed-Should-Requirements-Be--Part-1.aspx ; https://www.modernanalyst.com/Resources/Articles/tabid/115/ID/2069/How-Detailed-Should-Requirements-Be-Part-2--When-Less-Requirements-Detail-Is-Appropriate.aspx ; https://www.modernanalyst.com/Resources/Articles/tabid/115/ID/2070/How-Detailed-Should-Requirements-Be-Part-3--When-More-Requirements-Detail-Is-Advisable.aspx — embasa: fatores a favor de mais e menos detalhe, riscos de cada extremo, quem decide.
- Martin Fowler, "Use Case" — https://martinfowler.com/bliki/UseCase.html — embasa: valor do texto, casos de uso curtos e legíveis, pouco valor do diagrama.
- Use-Case 2.0, "How Use Case 2.0 Works" (microtool) — https://www.microtool.de/en/knowledge-base/how-use-case-2-0-works/ — embasa: fatia, fluxo básico primeiro, caso de teste por fatia, refatiar fatia grande, três critérios de fatia.

**Sites/guias de referência**

- Wikipedia, "Use case" — https://en.wikipedia.org/wiki/Use_case — embasa: estrutura do caso de uso, limites da técnica (requisitos não interativos), equívocos comuns.
- Guia de regras de decisão, "Task 1: Making decisions with single rules" — https://www.ibm.com/docs/en/SSZGQX/com.ibm.di.get.started/topics/con_logictut_task1.html — embasa: completude e consistência (sobreposição) de tabelas de regras, verificação por grade.
