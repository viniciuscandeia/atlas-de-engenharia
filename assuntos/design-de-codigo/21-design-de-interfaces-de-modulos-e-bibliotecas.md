---
assunto: "design-de-codigo"
topico: "design-de-interfaces-de-modulos-e-bibliotecas"
resumo: "Como projetar a interface programática que um módulo ou biblioteca interna oferece a outros trechos de código: superfície mínima, difícil de usar errado, com contrato documentado, pontos de extensão deliberados e evolução compatível sob a Lei de Hyrum."
quando_ler: "ao criar um módulo ou biblioteca interna que outras equipes ou módulos vão consumir, ao decidir o que expor e o que esconder, ao alterar uma interface que já tem consumidores, ao oferecer ponto de extensão ou ao revisar uma interface com muitos parâmetros, booleanos ou comportamento não documentado."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto, apis-e-contratos, entrega-continua, decisoes-e-documentacao, erros-e-validacao, testes-e-qualidade]
---
# Design de interfaces de módulos e bibliotecas internas

Escopo: a interface que um módulo oferece a **outro código do mesmo sistema ou da mesma organização**. APIs remotas, versionamento e paginação, SDK e CLI para clientes externos e deprecação de APIs públicas ficam em [apis-e-contratos](../apis-e-contratos/). Versionamento e publicação de artefatos ficam em [entrega-continua](../entrega-continua/). Critérios para escolher dependências de terceiros ficam em [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Conceitos

**Quem projeta módulos projeta interfaces.** Todo módulo útil tende a ser reutilizado; depois que tem consumidores, a interface deixa de poder mudar à vontade. Por isso o design da interface recebe mais cuidado que o da implementação: a implementação é escrita uma vez e pode ser trocada; a interface é *provida uma vez e chamada muitas*, e qualquer falha de design reaparece em cada ponto de chamada.

**Interface = contrato formal + contrato informal.** O formal é o que o compilador ou o carregador verifica: assinaturas, tipos, visibilidade. O informal é o resto do que o consumidor precisa saber para usar o módulo: efeitos colaterais, ordem de chamadas, o que acontece em erro, custo, ordem de iteração, concorrência, quem é dono dos recursos. A parte informal é a que causa a maioria das quebras, porque ninguém a vê no diff. Ocultação de informação, módulos profundos e contratos em geral estão em [01](./01-fundamentos-de-design-de-codigo.md) e [07](./07-contratos-invariantes-e-modelagem-com-tipos.md); este tópico trata do que é específico de quem **publica** a interface para terceiros dentro da organização.

**Superfície pública.** Conjunto de tudo que um consumidor consegue referenciar: tipos, funções, campos, constantes, mensagens de erro, formatos de dados que atravessam a fronteira, ordem de eventos, nomes de configuração. O que está na superfície é promessa, quer o autor a tenha escrito, quer não.

**Dois públicos diferentes.** O **consumidor** chama a interface. O **implementador** fornece uma implementação de uma interface que o módulo define (plug-in, callback, estratégia, subclasse). Acrescentar uma operação à interface costuma ser inofensivo para o consumidor e quebrador para o implementador, que passa a ter de implementá-la. Por isso a interface de consumo e a interface de implementação devem ser pensadas e evoluídas separadamente.

**Lei de Hyrum.** Com consumidores suficientes, não importa o que o contrato promete: todo comportamento observável será usado por alguém. A interface *efetiva* (implícita) converge para a implementação inteira, com seus defeitos. Consequências práticas: (a) toda mudança observável é potencialmente quebradora; (b) o contrato documentado é só um mínimo; (c) a lei é mitigável, nunca eliminável. Exemplos clássicos de dependência não prometida: ordem de iteração de coleções sem ordem definida, tempo de resposta, texto de mensagem de erro, formato de uma representação textual, quantidade de chamadas a um *callback*.

**Tipos de compatibilidade.**

| Tipo | Pergunta | Quebra quando |
|---|---|---|
| **De código-fonte** | O código do consumidor, sem alteração, ainda compila contra a nova versão? | Remover ou renomear elementos (inclusive nomes de parâmetros quando há chamada por nome), mudar tipos, acrescentar sobrecarga que gera ambiguidade, remover valor padrão, acrescentar nome que colide com um nome do consumidor |
| **Binária** | Um consumidor já compilado roda contra a nova versão sem recompilar? | Qualquer mudança de assinatura, mudar o tipo de retorno, mover elemento entre artefatos sem redirecionamento, mudar a hierarquia. Só importa quando consumidor e provedor são construídos separadamente |
| **Comportamental** | O consumidor, recompilado ou não, produz o mesmo resultado? | Mudar valores retornados, faixa de valores, exceções, ordem ou quantidade de eventos, síncrono para assíncrono, e qualquer coisa de que alguém dependa (Lei de Hyrum) |
| **Retroativa** | Consumidor antigo funciona com provedor novo? | Soma dos anteriores. É o que se busca preservar |
| **Prospectiva** | Consumidor novo funciona com provedor antigo? | Quase qualquer adição. Em geral **não** é objetivo |

A compatibilidade comportamental é a mais frequente e a mais difícil de avaliar: até uma correção de defeito ou uma melhoria de desempenho quebra quem dependia do comportamento anterior.

**Assimetria fundamental.** Adicionar é barato e reversível só enquanto ninguém usou; **remover é a mudança mais drástica**. Daí a regra "na dúvida, deixe de fora": você sempre pode adicionar depois, nunca consegue remover sem custo. A mesma assimetria vale para pontos de extensão e para promessas de comportamento.

**Crescer ou quebrar.** Toda mudança de interface ou cresce (fornece mais, exige menos, corrige sem mudar o que se exige ou fornece) ou quebra (exige mais, fornece menos, muda o significado de um nome, remove). Exigir menos e fornecer mais são compatíveis; o inverso não. Esse critério é mais informativo que um número de versão e serve de teste mecânico para revisar qualquer mudança.

**Interface interna não é isenta.** Dentro de uma organização o provedor pode enxergar todos os consumidores, migrá-los e testá-los em conjunto, o que torna a evolução muito mais barata que num produto público. Mas as forças são as mesmas: quanto mais consumidores e mais equipes, mais cara e mais lenta é uma quebra, e a Lei de Hyrum se aplica ao código interno tanto quanto ao público. O custo da quebra cresce com o número de consumidores e com a distância organizacional entre eles e o provedor.

## Regras

**Processo de design**

1. **DEVE** partir de casos de uso reais dos consumidores, não de soluções propostas. Porque: o pedido costuma vir como solução; a interface certa serve ao problema.
2. **DEVE** escrever o código do consumidor (exemplos, testes) antes de implementar e antes de fechar a especificação. Porque: revela o desconforto da interface enquanto mudá-la ainda é barato, e o código vira exemplo e teste depois.
3. **DEVERIA** começar com uma especificação curta (uma página) e expandi-la conforme o código a confirma. Porque: especificação curta é fácil de mudar e de discutir com muitos revisores.
4. **DEVERIA** projetar a interface do ponto de vista de quem chama e escrever a assinatura e a documentação *antes* da implementação, preferencialmente por quem consome. Porque: quem implementa descreve o que fez e esquece o que o consumidor precisa; a interface moldada pela implementação empurra trabalho para todos os chamadores.
5. **DEVERIA** entregar a interface a alguém que não a conhece e observar quanto se entende sem ler a documentação. Porque: uma interface que se usa sem documentação é a melhor possível; as perguntas "e se o parâmetro for ausente?" e "como espero indefinidamente?" revelam lacunas.
6. **DEVE**, quando houver ponto de extensão para implementadores, escrever pelo menos duas, idealmente três, implementações reais antes de congelá-lo. Porque: com uma só, o ponto de extensão serve a ela; com duas, serve a outras com dificuldade; com três, tende a funcionar (regra dos três).

**Superfície: o que entra e o que fica escondido**

7. **DEVE** manter a interface tão pequena quanto possível, mas não menor: cada função, tipo, parâmetro e opção só entra se um caso de uso concreto exigir. Porque: peso conceitual importa mais que volume; o custo de aprender e manter é pago por todos para sempre.
8. **DEVE** tornar privado tudo que não precisa ser público e declarar a superfície pública de forma explícita (lista de exportações, visibilidade por módulo, convenção verificada por ferramenta). Porque: sem declaração explícita, tudo que é alcançável vira interface (Lei de Hyrum).
9. **DEVE** fazer o módulo fazer uma coisa e fazê-la bem, com funcionalidade fácil de explicar. Porque: se é difícil de nomear, é sinal de que mistura responsabilidades; nomes bons guiam o desenvolvimento.
10. **DEVE** manter os detalhes de implementação fora da interface: formato em disco ou em rede, tipos de exceção de camadas internas, tipos de bibliotecas de terceiros, parâmetros de ajuste do algoritmo, função de dispersão usada. Porque: confundem o consumidor e tiram a liberdade de trocar a implementação.
11. **DEVERIA** puxar complexidade para dentro do módulo: tratar casos difíceis, escolher valores sensatos, resolver erros em vez de empurrá-los. Porque: uma interface simples vale mais que uma implementação simples; poucos autores arcam com o custo para muitos consumidores.
12. **EVITAR** "passar a batata": tornar tudo configurável por medo de decidir, ou deixar ao chamador a gestão de memória, de ordem de chamadas ou de cópias por eficiência. Porque: o trabalho continua existindo, só muda de lugar, e multiplicado pelo número de chamadores; parâmetros de ajuste cujo valor certo o autor desconhece o consumidor também desconhece.
13. **DEVE** oferecer acesso programático a todo dado que a interface também expõe como texto (representação textual, mensagem de erro, relatório). Porque: sem isso o consumidor analisa o texto e o formato textual vira interface de fato.
14. **DEVERIA** projetar a interface em torno do caso frequente: o uso comum deve ser simples e o raro pode ser possível sem sobrecarregar o comum. Porque: recursos raros não devem custar nada a quem não os usa.
15. **DEVERIA** preferir poucos módulos profundos (muita função atrás de interface pequena) a muitos módulos rasos cuja interface custa tanto quanto a implementação. Porque: ver [01](./01-fundamentos-de-design-de-codigo.md); a razão função/complexidade da interface é o que se maximiza.
16. **DEVE** escolher o nível de generalidade pela necessidade atual: tão geral quanto os casos de hoje exigem, sem criar recursos especulativos. Porque: generalidade demais cria interface inchada; de menos, interface que cada novo caso força a quebrar.

**Fácil de usar certo, difícil de usar errado**

17. **DEVE** tratar o uso incorreto como falha do design da interface, não do consumidor. Porque: se o caminho errado é fácil, alguém o seguirá.
18. **DEVE** usar tipos distintos para valores do mesmo tipo primitivo que podem ser trocados (identificador de cliente × de pedido, dia × mês × ano, valor em unidades diferentes). Porque: troca de argumentos de mesmo tipo compila, roda e erra em silêncio; com tipos distintos vira erro de compilação. Ver [07](./07-contratos-invariantes-e-modelagem-com-tipos.md).
19. **DEVE** restringir valores a um conjunto válido sempre que o universo for conhecido (tipo enumerado, construtor que valida, valores nomeados). Porque: elimina estados ilegais na origem. Ressalva: restringir não garante correção (escolher o mês errado entre os válidos continua possível) e restrição demais piora o uso correto; é meio, não fim.
20. **DEVE** usar tipo enumerado em vez de booleano quando houver dois ou mais booleanos, ou quando houver chance de um terceiro valor. Porque: `enviar(msg, verdadeiro, falso)` não diz nada ao leitor; um booleano acrescentado depois não pode virar três estados sem quebra.
21. **DEVERIA** limitar a três ou menos os parâmetros e nunca ter listas longas de parâmetros do mesmo tipo. Porque: parâmetros adjacentes de mesmo tipo são transpostos por engano e o programa continua compilando. Reduza dividindo a função em duas ou criando um objeto de parâmetros.
22. **DEVE** manter ordem de parâmetros consistente em toda a interface e entre interfaces do mesmo sistema (o objeto manipulado sempre primeiro, o tempo sempre com unidade ao lado). Porque: consistência permite transferir o que se aprendeu de uma função para as outras.
23. **DEVE** fazer o próprio módulo tudo que ele puder fazer, em vez de exigir do consumidor (código repetitivo de abertura e fechamento, cópias defensivas, tradução entre tipos do próprio módulo). Porque: o código repetitivo é copiado, erra e muda de lugar em lugar.
24. **DEVE** fazer o módulo ser dono do ciclo de vida de seus recursos (aquisição e liberação num só ponto, preferindo escopo e fechamento automático). Porque: interface que depende de o consumidor "lembrar de" um passo é fácil de usar errado.
25. **EVITAR** que a interface exija ordem de chamadas ou estados intermediários que o consumidor tem de guardar de cabeça (chamar `iniciar` antes de `usar`, objeto meio construído). Porque: gera erro em tempo de execução; prefira construtores que entregam objetos prontos, ou tipos distintos por fase.
26. **EVITAR** modificar os argumentos recebidos e argumentos de saída. Porque: obrigam cópia defensiva do chamador e escondem o fluxo de dados; retorne o resultado, agrupando-o num tipo quando houver mais de um valor.
27. **DEVERIA** preferir objetos imutáveis nos tipos que a interface expõe e, se mutáveis, manter o espaço de estados pequeno e documentar quando cada operação é legal. Porque: imutáveis são simples, seguros entre linhas de execução e compartilháveis; ver [08](./08-paradigma-funcional-e-imutabilidade/INDICE.md).
28. **DEVERIA** aceitar na entrada o tipo mais genérico que atende à necessidade (interface, coleção abstrata) e devolver na saída o mais específico útil, sem expor tipos de implementação. Porque: flexibilidade para o chamador e liberdade para o implementador; para entradas, tipos específicos movem erros de execução para compilação.
29. **EVITAR** tipo textual onde existe tipo melhor (duração, identificador, caminho, valor monetário) e **EVITAR** ponto flutuante binário para dinheiro. Porque: texto é frágil e sem verificação; ponto flutuante binário erra em valores decimais exatos.

**Menor surpresa, nomes e consistência**

30. **DEVE** obedecer ao princípio da menor surpresa: o comportamento deve ser o que um consumidor razoável adivinharia pelo nome e pelo contexto. Porque: vale esforço extra de implementação e até algum desempenho; surpresa vira defeito no consumidor.
31. **DEVE** dar nomes autoexplicativos, com a mesma palavra para o mesmo conceito em toda a interface e em interfaces vizinhas, e simetria (abrir/fechar, adicionar/remover). Porque: a interface é uma pequena linguagem; o código do consumidor deve ler-se como prosa. Ver [03](./03-legibilidade-nomes-e-funcoes.md).
32. **DEVERIA** seguir as convenções do ambiente (nomes, estilo de erros, formas de construção) e usar os recursos da linguagem que melhoram interfaces. Porque: a interface deve conviver bem com o que o consumidor já conhece.
33. **DEVE** usar sobrecarga com cuidado: evite sobrecargas aplicáveis aos mesmos argumentos; se houver, o comportamento tem de ser o mesmo para os mesmos argumentos. Com nomes diferentes costuma ficar mais claro. Porque: a escolha da sobrecarga pelo compilador é regra que o leitor raramente domina, e adicionar uma sobrecarga depois pode mudar a que um chamador existente resolve.
34. **DEVERIA** fornecer versões curtas por sobrecarga ou valores padrão nomeados, mantendo nomes e posições de parâmetros iguais entre versões, e fazendo as versões curtas delegarem à mais longa. Porque: o padrão fica visível e a lógica fica num ponto.

**Valores padrão, configuração e construção**

35. **DEVE** definir valores padrão sensatos para tudo que tem uma resposta razoável, de modo que o uso comum não precise configurar nada. Porque: padrão ruim vira dependência comportamental; padrão bom reduz a superfície que o consumidor precisa entender.
36. **DEVE** tratar o valor padrão como parte do contrato: mudá-lo é mudança de comportamento, e removê-lo é mudança de código-fonte. Porque: consumidores dependem do que acontece quando não escolhem nada.
37. **DEVERIA** agrupar muitas opções em **objeto de configuração imutável**, com padrões completos, validado na construção, em vez de dezenas de parâmetros posicionais. Porque: permite acrescentar opções sem quebrar assinaturas e nomeia cada escolha no ponto de uso.
38. **DEVERIA** usar construção em etapas (*builder*) quando houver muitos parâmetros opcionais ou invariantes entre eles, validando no passo final. Porque: o objeto só existe válido; o consumidor nomeia o que escolhe.
39. **DEVERIA** usar construção **fluente** (encadeada) só quando o código resultante lê-se como uma frase do domínio e o custo de projetá-la compensa; nomes de métodos fluentes só fazem sentido em contexto, então avalie-os na sequência e não isolados. Porque: fluência exige mais cuidado de design e atrapalha a separação entre comandos e consultas.
40. **EVITAR** opções que interagem entre si de forma não documentada (explosão combinatória). Porque: cada combinação é um comportamento que alguém usará e que você terá de manter e testar.
41. **EVITAR** parâmetros reservados "para o futuro". Porque: acrescentar uma sobrecarga ou uma opção depois é mais barato e mais honesto.

**Erros**

42. **DEVE** reservar o mecanismo de falha para condições excepcionais; para resultado esperado e frequente (chave não encontrada, fim dos dados), devolva resultado que o chamador testa. **EVITAR** falha silenciosa. Porque: exceção para caso comum força o tratamento de exceções como fluxo normal, complica o código e custa mais; já a falha silenciosa esconde defeitos.
43. **DEVE** documentar o comportamento em erro como parte do contrato: que erros podem ocorrer, estado dos argumentos e do módulo depois do erro, efeitos colaterais que permanecem, se a operação é atômica. Porque: o comportamento quando algo dá errado é tão contratual quanto o de sucesso.
44. **DEVERIA** fazer o erro carregar dados estruturados para diagnóstico e recuperação (categoria, campo, valor), não só texto. Porque: sem isso o consumidor faz análise de texto de mensagem, que passa a ser interface de fato.
45. **DEVERIA** falhar cedo: na compilação sempre que possível; em tempo de execução, na primeira chamada inválida, deixando a operação atômica em falha. Porque: o erro apontado longe da causa é o mais caro de diagnosticar.
46. **DEVERIA** devolver coleção vazia (ou valor neutro) em vez de "ausente" quando o consumidor tem de iterar; usar tipo explícito de ausência quando a distinção importa. Porque: retorno que exige tratamento especial é fonte constante de defeito; ver [07](./07-contratos-invariantes-e-modelagem-com-tipos.md) e [erros-e-validacao](../erros-e-validacao/).
47. **DEVERIA** "definir erros para fora da existência" quando possível: projetar a operação de modo que o caso de borda tenha resultado natural (remover o que não existe não é erro). Porque: menos exceções para documentar e tratar.

**Documentar o contrato**

48. **DEVE** documentar cada tipo, função, parâmetro e erro: o que cada elemento representa, pré-condições, pós-condições, efeitos colaterais, unidades, forma e dono (quem libera) dos argumentos, estado permitido e transições de estado. Porque: reutilizar exige bom design e boa documentação; sem a segunda a primeira não é reutilizada.
49. **DEVE** declarar explicitamente o que **não** é prometido (ordem de iteração, desempenho, formato da representação textual, texto das mensagens). Porque: sem declaração, o consumidor assume que o comportamento observado é a promessa; a lacuna é onde nasce a dependência não intencional.
50. **DEVE** documentar segurança em acesso concorrente, reentrância e regras de uso de *callbacks* (em que linha de execução, em que ordem, com que locks). Porque: são o contrato informal mais frequentemente violado.
51. **DEVERIA** manter exemplos executáveis como testes da própria interface e testes de contrato (que qualquer implementação da interface precisa passar). Porque: documentação que roda não desatualiza e o teste de contrato trava a Lei de Hyrum no que se decidiu prometer.

**Evolução**

52. **DEVE** classificar cada mudança por tipo de compatibilidade antes de aplicá-la (tabela em Decisões) e tratar qualquer mudança que **exija mais, forneça menos, mude significado ou remova** como quebra, mesmo quando só altera o que a documentação não prometia mas o código usava. Porque: o consumidor depende do comportamento, não do documento.
53. **DEVE** preferir crescer a quebrar: adicionar funções e opções, aceitar mais entradas, fornecer mais saídas, tornar requisitos mais frouxos; para mudar o significado, **criar nome novo** e manter o antigo delegando ao novo. Porque: nome novo transforma quebra em acréscimo e permite migração gradual.
54. **DEVE** tornar privado o que não é interface, e restringir o consumo de módulos ainda instáveis por **lista de consumidores permitidos** (visibilidade por módulo verificada no build). Porque: é o mecanismo mais barato de limitar a Lei de Hyrum e de saber quem depende de quê.
55. **DEVERIA** tornar deliberadamente variável o que não é prometido quando o custo é baixo (ordem de iteração embaralhada em ambientes de teste, valores de erro opacos). Porque: impede que os consumidores se acostumem ao que acontece por acaso.
56. **DEVE** marcar elementos que serão removidos com anotação de obsolescência que diga **como migrar**, e acompanhar o uso dos elementos marcados por busca no código, análise estática e registro em execução. Porque: aviso útil é acionável e aparece quando o consumidor usa o elemento; aviso genérico gera fadiga.
57. **DEVE** tratar remoção de interface interna como projeto com dono, prazo, marcos mensuráveis e **migração conduzida pelo provedor** (ferramenta de mudança automática ou em larga escala, em fatias testáveis), com mecanismo que impeça novos usos do elemento obsoleto durante a migração. Porque: migração delegada a cada consumidor, sem dono, não termina; obsolescência apenas consultiva só funciona quando o substituto é muito melhor.
58. **DEVERIA** projetar o substituto com caminho de migração (apelidos de tipo, funções que encaminham, convivência das duas versões) antes de lançá-lo. Porque: a migração incremental depende de coexistência.
59. **DEVERIA**, quando o provedor controla todos os consumidores num mesmo repositório e build, preferir mudar a interface e migrar todos os consumidores de uma vez a manter camadas de compatibilidade. Porque: a camada de compatibilidade tem custo permanente; a migração atômica tem custo único.
60. **DEVE**, quando a interface for publicada em artefatos versionados, declarar a superfície pública e subir versão maior para quebras, menor para adições compatíveis e correção para ajustes sem mudança de interface; ver [entrega-continua](../entrega-continua/). Porque: o número de versão só tem valor se houver superfície pública declarada.

**Pontos de extensão**

61. **DEVE** escolher o mecanismo de extensão **menos custoso** que atende ao requisito, nesta ordem de custo crescente: tipos não selados sem membros extensíveis; funções recebidas por parâmetro (estratégia, *callback*); eventos; membros sobrescritíveis; interfaces de plug-in com várias implementações. Porque: extensão se adiciona depois, mas não se retira sem quebrar.
62. **DEVE** tratar cada ponto de extensão como interface adicional: projetar, testar, documentar e manter, incluindo ordem de chamadas internas e invariantes que o implementador pode violar. Porque: toda extensão é dependência do consumidor na implementação.
63. **DEVE**, se permitir herança, documentar o uso interno que métodos fazem uns dos outros; senão, proibi-la (composição). Porque: a herança expõe o implementador ao detalhe de implementação da classe base e não permite mudar esse detalhe sem quebrar subclasses.
64. **DEVERIA** acrescentar operação nova à interface de implementação só com implementação padrão ou em interface nova, e manter separada a interface de consumo da interface de implementação. Porque: acrescentar membro à interface que terceiros implementam quebra todos os implementadores.
65. **EVITAR** devolver ao implementador mais poder do que o necessário (acesso a estado interno do módulo). Porque: cada poder concedido vira dependência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há dúvida se um elemento deve ficar na interface | Deixe de fora; acrescente quando um caso de uso real pedir | Se o caso de uso já existe e é frequente, inclua e documente |
| A função tem dois ou mais booleanos, ou um booleano que pode virar três estados | Substitua por tipo enumerado ou objeto de opções | Um único booleano de estado verdadeiramente binário em construtor é aceitável |
| Há mais de três parâmetros, ou parâmetros adjacentes do mesmo tipo | Divida a função ou crie objeto de parâmetros imutável com padrões | Se os parâmetros são inseparáveis e de tipos distintos, mantenha |
| Há muitas opções e invariantes entre elas | Construção em etapas com validação no passo final | Objeto de configuração com padrões, se as opções são independentes |
| O código do consumidor ficaria mais legível como uma frase do domínio | Considere interface fluente, avaliando os nomes em sequência | Chamadas simples e nomeadas |
| Resultado esperado de operação comum pode ser "não achei" | Devolva resultado testável (ausência explícita ou coleção vazia) | Falha (exceção) se, no contexto, ausência é quase sempre defeito do chamador |
| O erro é condição realmente excepcional | Falha com dados estruturados e contrato documentado | Resultado explícito se o chamador costuma tratar o caso |
| Quer mudar o significado ou a assinatura de elemento existente | Crie nome novo; o antigo delega ao novo e é marcado como obsoleto com instrução de migração | Se o elemento nunca teve consumidor fora do módulo, mude direto |
| Provedor e consumidores estão no mesmo repositório e build | Mude e migre todos os consumidores de uma vez, com ferramenta se forem muitos | Se os consumidores têm ciclo de entrega próprio, use período de coexistência |
| Consumidores têm ciclo de entrega próprio ou são numerosos | Obsolescência com dono, prazo, migração feita pelo provedor e bloqueio de novos usos | Remoção imediata só se o inventário de uso, comprovado por busca, é zero |
| Quer acrescentar operação a interface que terceiros implementam | Interface nova, ou implementação padrão se a linguagem permitir | Se há um só implementador interno, altere e migre-o junto |
| Precisa de extensão | Comece pelo mais barato (função recebida, tipo não selado sem membros extensíveis) | Plug-in só com três implementações reais no horizonte |
| Mudança de comportamento não prometido, mas observável | Trate como quebra; avalie por busca de uso; se houver uso, introduza chave de adesão (padrão novo desligado) | Se comprovadamente ninguém usa e a documentação nunca prometeu, aplique e comunique |
| Mudança que só aceita mais entradas, devolve mais ou corrige sem alterar o que se exige | Compatível; aplique em versão menor | Se o membro é extensível (sobrescrito por implementadores), o alargamento de entrada também quebra |
| Módulo ainda instável | Visibilidade restrita a lista de consumidores permitidos, declare como experimental | Interface estável e documentada quando houver dois ou mais consumidores reais |

**Quais mudanças quebram qual compatibilidade** (guia de revisão):

| Mudança na interface | Fonte | Binária | Comportamental |
|---|---|---|---|
| Acrescentar função, tipo ou opção com padrão | Não (salvo colisão de nome) | Não | Não |
| Remover ou renomear elemento público | Sim | Sim | Sim |
| Renomear parâmetro | Sim, se há chamada por nome | Não | Não |
| Mudar tipo de parâmetro ou de retorno | Sim | Sim | Sim |
| Acrescentar, remover ou reordenar parâmetros | Sim | Sim | Sim |
| Acrescentar sobrecarga | Pode (ambiguidade) | Não | Pode (resolve outra sobrecarga) |
| Remover valor padrão | Sim | Não | Pode |
| Mudar valor padrão | Não | Não | Sim |
| Aceitar faixa maior de entrada | Não | Não | Só quebra se há sobrescritores |
| Aceitar faixa menor de entrada | Sim | Não | Sim |
| Devolver faixa maior ou diferente de valores | Pode | Não | Sim |
| Acrescentar operação à interface que terceiros implementam | Sim para implementadores | Sim | Sim |
| Acrescentar operação abstrata a tipo extensível | Sim para subclasses | Sim | Sim |
| Selar tipo antes extensível | Sim | Sim | Sim |
| Lançar erro novo em caminho antigo | Não | Não | Sim |
| Lançar erro mais específico (subtipo do antigo) | Não | Não | Em geral não |
| Mudar texto de mensagem de erro | Não | Não | Só se alguém depende do texto |
| Mudar de síncrono para assíncrono, ou o inverso | Sim | Sim | Sim |
| Mudar ordem ou número de eventos e *callbacks* | Não | Não | Sim |
| Melhorar desempenho | Não | Não | Só para quem dependia do tempo |

> Nota (posição minoritária): **nunca quebrar, apenas acrescentar** (nome novo para toda mudança de significado, números de versão maior vistos como "nome novo disfarçado"). A posição dominante em bibliotecas e ambientes internos é permitir quebra planejada: versão maior no artefato publicado e, internamente, remoção depois de migração conduzida pelo provedor. Adote a dominante; use a regra "crescer ou quebrar" da minoritária como teste de classificação, pois ela é boa para decidir o que é quebra.

> Nota (posição minoritária): **manter obsoletos indefinidamente** em bibliotecas de baixo nível com muitos consumidores independentes, porque a remoção é quebra binária e a manutenção costuma ser barata. A posição dominante em ambiente interno com consumidores enumeráveis é remover após migração, porque código obsoleto é passivo. Escolha por custo de manutenção do obsoleto × custo de migrar consumidores que você não controla.

> Nota (posição minoritária): **tipos não selados por padrão** (extensão de baixo custo quando não há membros extensíveis, baixo custo de teste) × **proibir herança por padrão** (tudo final a menos que se projete e documente a herança). Para interfaces internas com poucos consumidores, a primeira é aceitável desde que o tipo não declare membros sobrescritíveis; para tipos com estado e invariantes, adote a segunda.

> Nota (posição minoritária): **classe base abstrata × interface** como ponto de extensão para implementadores. A classe base abstrata permite acrescentar comportamento padrão sem quebrar implementadores, mas ocupa a única herança disponível; a interface é mais flexível para o implementador, mas só evolui com implementações padrão ou interfaces novas. Em linguagens sem implementação padrão em interface, prefira a classe base para extensões que vão evoluir.

> Nota (posição minoritária): restringir via tipo (enumerados, tipos fechados) nem sempre é melhor para o consumidor: restrições demais podem aumentar erros e dar falsa sensação de segurança. Use restrição para o que o conjunto válido é pequeno e fechado.

## Checklist

**Ao planejar**

- [ ] Os casos de uso dos consumidores estão escritos, com código de exemplo do lado do consumidor, antes de implementar.
- [ ] Há uma especificação de uma página e pelo menos uma pessoa que não a conhece a revisou.
- [ ] A superfície pública está declarada de forma explícita e verificada por ferramenta; tudo mais é privado.
- [ ] Cada elemento da interface tem caso de uso real; nada "por via das dúvidas".
- [ ] Nenhum detalhe de implementação (formato, tipo de exceção interna, tipo de terceiros, parâmetro de ajuste) aparece na interface.
- [ ] Valores do mesmo tipo primitivo que podem ser trocados têm tipos distintos; não há booleanos em sequência; no máximo três parâmetros.
- [ ] O caso comum funciona com poucas linhas e sem configuração; todos os padrões estão definidos e documentados.
- [ ] O comportamento em erro e a atomicidade estão definidos; erros carregam dados estruturados.
- [ ] Está decidido o que o contrato **não** promete e isso está escrito.
- [ ] Ponto de extensão: há requisito real, mecanismo mais barato escolhido, e (se for plug-in) duas ou três implementações reais planejadas.
- [ ] Consumidor e implementador têm interfaces separadas.
- [ ] Há plano de evolução: quem é dono, como se saberá quem usa, como se migrará.

**Ao revisar**

- [ ] A mudança foi classificada por compatibilidade de código-fonte, binária e comportamental; nenhuma quebra passou sem decisão consciente.
- [ ] Nada foi removido ou teve significado alterado; se foi, o nome novo coexiste e o antigo está marcado com instrução de migração.
- [ ] Nenhum parâmetro foi renomeado, reordenado ou teve o padrão alterado sem avaliação.
- [ ] A nova sobrecarga não muda a resolução de chamadas existentes.
- [ ] A operação nova numa interface implementada por terceiros tem implementação padrão ou foi para interface nova.
- [ ] Nomes são consistentes com o resto da interface (mesma palavra para o mesmo conceito, mesma ordem de parâmetros).
- [ ] Documentação cobre pré e pós-condições, efeitos, erros, concorrência e o que não é prometido.
- [ ] Exemplos e testes de contrato rodam no build.
- [ ] Obsolescências têm dono, prazo, medição do uso restante e bloqueio de novos usos.
- [ ] Nenhum consumidor depende de ordem, texto de mensagem, tempo de resposta ou formato textual não prometidos (busca de uso feita).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidores analisam texto de mensagem de erro ou de representação textual | Expor dados estruturados; declarar o texto como não prometido; trocar o texto em ambiente de teste para flagrar dependências |
| Função com muitos parâmetros, vários do mesmo tipo ou booleanos | Objeto de parâmetros, tipos distintos, enumerados, divisão em funções |
| Tudo "configurável" com dezenas de opções que ninguém sabe ajustar | Escolher a política; manter só opções com caso de uso comprovado; padrões sensatos |
| Interface "cozinha completa": várias funções que fazem quase a mesma coisa | Manter a fundamental e as combinações frequentes; remover o resto por obsolescência |
| Consumidores copiam o mesmo bloco de código de preparação em todo uso | Absorver o bloco no módulo; oferecer a operação de nível mais alto |
| Função que modifica os argumentos recebidos | Devolver resultado novo; documentar como não modificadora |
| Interface que exige chamar passos em ordem (`iniciar`, `usar`, `encerrar`) | Construir objeto pronto; escopo com liberação automática; tipos por fase |
| Retorno "ausente" que obriga o chamador a tratar caso especial em todo uso | Coleção vazia, valor neutro ou tipo explícito de ausência |
| Exceção para caso comum, ou falha silenciosa | Resultado testável para o esperado; falha explícita para o excepcional |
| Tipo interno aparece em assinatura pública (tipo de biblioteca de terceiros, de camada de persistência) | Tipo próprio da interface; tradução dentro do módulo |
| Subclasse apenas para reaproveitar código, sem relação "é um" | Composição; tipo final; documentar o uso interno se a herança for permitida |
| Ponto de extensão com um só implementador | Retirar a abstração até existir o segundo; ou aceitar função recebida por parâmetro |
| Operação nova acrescentada à interface de plug-in e todo plug-in quebra | Interface nova ou implementação padrão; separar consumo de implementação |
| Consumidores dependem de ordem de iteração ou de tempo de resposta | Declarar como não prometido; embaralhar ordem; medir uso |
| Correção de defeito quebra consumidores que dependiam do defeito | Chave de adesão com padrão antigo por período; inventário de uso antes da correção |
| Obsolescência anunciada sem dono; o antigo e o novo convivem há anos | Atribuir dono, prazo, migração conduzida pelo provedor, bloqueio de novos usos |
| Mudança de interface exige perguntar a cada equipe o que usa | Visibilidade por lista de consumidores permitidos; busca de uso em todo o código |
| Documentação escrita depois, pelo implementador, só descreve o que o código faz | Escrever a documentação antes, do ponto de vista do consumidor; revisar com quem não conhece |
| "Reserve um parâmetro para o futuro" | Remover; acrescentar sobrecarga ou opção quando houver necessidade |
| Consumidor escreve um invólucro em cima do módulo para torná-lo usável | Corrigir a interface; o invólucro será reescrito por todos os consumidores |

## Exemplo agnóstico

Pseudocódigo. Módulo de notificações, interno, com vários consumidores.

**Antes: fácil de usar errado.**

```
// parâmetros posicionais, booleanos, formato de erro em texto
enviar(destino: Texto, assunto: Texto, corpo: Texto,
       urgente: Booleano, confirmar: Booleano, tentativas: Inteiro) -> Vazio
  // lança Erro("falha ao enviar: " + detalhe)   <- consumidores analisam o texto
  // modifica "destino" para a forma normalizada <- efeito colateral não documentado
```

Problemas: três textos adjacentes (trocáveis em silêncio), dois booleanos sem nome no ponto de chamada, `tentativas` é parâmetro de ajuste, erro só em texto, argumento modificado, nada diz o que não é prometido.

**Depois: interface mínima, tipos distintos, opções com padrão, erro estruturado.**

```
tipo Endereco        // validado na construção: Endereco.de("...") devolve Resultado<Endereco, ErroEndereco>
tipo Mensagem        // imutável: assunto e corpo, ambos obrigatórios
tipo Prioridade = NORMAL | URGENTE
tipo Confirmacao = NENHUMA | AO_ENTREGAR

tipo OpcoesEnvio (imutável, todos os campos com padrão)
  prioridade:   Prioridade   = NORMAL
  confirmacao:  Confirmacao  = NENHUMA

enviar(destino: Endereco, mensagem: Mensagem, opcoes: OpcoesEnvio = OpcoesEnvio()) -> Resultado<Recibo, FalhaEnvio>

tipo FalhaEnvio
  categoria: DESTINO_INVALIDO | LIMITE_EXCEDIDO | INDISPONIVEL   // conjunto documentado e fechado
  reentravel: Booleano                                           // o consumidor decide sem ler texto
  diagnostico: Texto                                             // somente para registro; NÃO PROMETIDO
```

Contrato documentado (no elemento, antes da implementação):

```
enviar(destino, mensagem, opcoes)
  Pré:      destino e mensagem válidos por construção.
  Pós:      sucesso => a mensagem foi aceita para entrega; o Recibo identifica o envio.
  Efeitos:  nenhum argumento é modificado.
  Erros:    FalhaEnvio com categoria; a operação é atômica: em falha nada foi aceito.
  Concorrência: pode ser chamada de várias linhas de execução simultaneamente.
  NÃO PROMETIDO: ordem de entrega entre mensagens, tempo até a entrega,
                 conteúdo de "diagnostico", política de novas tentativas.
```

Uso comum, sem configuração:

```
resultado = enviar(Endereco.de("...").valor, Mensagem("Assunto", "Corpo"))
```

**Evolução sem quebra.** Surge o caso de enviar a um grupo.

```
// 1. Acrescentar (compatível): operação nova com nome novo.
enviarAGrupo(grupo: Grupo, mensagem: Mensagem, opcoes: OpcoesEnvio = OpcoesEnvio()) -> Resultado<Recibo, FalhaEnvio>

// 2. O significado de "prioridade" muda: URGENTE passa a furar a fila.
//    Isso é mudança de comportamento observável. Não alterar em silêncio:
//    introduzir valor novo e manter o antigo com o significado antigo.
tipo Prioridade = NORMAL | URGENTE | IMEDIATA

// 3. Um nome ruim precisa sair: enviarEmLote vira enviarAGrupo.
@obsoleto("use enviarAGrupo(grupo, mensagem); veja o guia de migração")
enviarEmLote(lista, mensagem) = enviarAGrupo(Grupo.de(lista), mensagem)   // delega ao novo

// 4. Medir e migrar: busca de uso mostra 14 chamadas em 3 módulos; o provedor
//    gera as alterações por ferramenta, abre uma revisão por módulo e,
//    ao final, remove o antigo. Enquanto isso, análise estática no processo
//    de revisão bloqueia novos usos de enviarEmLote.
```

Ponto de extensão para implementadores (canais de entrega), seguindo a regra dos três:

```
interface CanalDeEntrega            // para IMPLEMENTADORES; separada da API de consumo
  entregar(Destino, Mensagem) -> Resultado<Recibo, FalhaEnvio>

// Antes de congelar: implementar canais reais (ex.: A, B, C) e um teste de contrato
// que toda implementação precisa passar. Operação nova => nova interface
// (CanalComConfirmacao), nunca um método novo em CanalDeEntrega.
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 1 (What Is Software Engineering?) — https://abseil.io/resources/swe-book/html/ch01.html — embasa: Lei de Hyrum e sua mitigação sem eliminação, sustentabilidade, Churn Rule e responsabilidade do provedor por migrar consumidores, ordem de iteração como dependência não prometida.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 15 (Deprecation) — https://abseil.io/resources/swe-book/html/ch15.html — embasa: obsolescência consultiva × compulsória, dono e marcos, avisos acionáveis, bloqueio de novos usos por lista de visibilidade, projetar para o substituto.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 22 (Large-Scale Changes) — https://abseil.io/resources/swe-book/html/ch22.html — embasa: migração conduzida por quem é dono da interface, mudança automática em fatias testáveis, apelidos de tipo e funções que encaminham para convivência, análise estática contra regressão.
- Krzysztof Cwalina, Brad Abrams, *Framework Design Guidelines*, 2ª ed., trechos oficiais publicados online (parâmetros, sobrecarga, extensibilidade, classes não seladas) — https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/parameter-design , https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/member-overloading , https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/designing-for-extensibility , https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/unsealed-classes — embasa: tipo enumerado em vez de booleano, validação de argumentos, sobrecarga consistente e versões curtas delegando à mais longa, mecanismo de extensão menos custoso, "nunca se retira extensibilidade sem quebra", classes não seladas sem membros extensíveis.
- John Ousterhout, *A Philosophy of Software Design*, caps. 4 a 10 (módulos profundos, ocultação de informação, general-purpose, puxar complexidade para baixo, definir erros para fora da existência) — notas de aula do autor: https://web.stanford.edu/~ouster/cgi-bin/cs190-spring16/lecture.php?topic=modularDesign — embasa: interface formal e informal, maximizar funcionalidade sobre complexidade da interface, puxar complexidade para dentro, evitar constantes sem justificativa, caso comum simples, classitis (livro em si: não aberto, citado por conhecimento consolidado; caps. 4, 5, 6, 8 e 10, confirmado pelas notas de aula do autor e por Henning).
- Joshua Bloch, *Effective Java* (itens sobre visibilidade mínima, imutabilidade, composição, projetar e documentar a herança ou proibi-la, sobrecarga, retorno de coleções vazias, construção com muitos parâmetros) (não aberto: citado por conhecimento consolidado); regras confirmadas pelos slides do próprio autor em *How to Design a Good API and Why it Matters*, abaixo.
- Jaroslav Tulach, *Practical API Design: Confessions of a Java Framework Architect* (separação entre API de consumo e interface de provedor, evolução de interfaces) (não aberto: citado por conhecimento consolidado); a distinção consumidor × implementador é confirmada pelos slides de Bloch (SPI e regra dos três) e pela documentação sobre quebra ao acrescentar membro a interface implementada por terceiros, abaixo.

**Artigos/papers**

- Joshua Bloch, *How to Design a Good API and Why it Matters* (palestra, slides) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/32713.pdf — embasa: características de uma boa API, escrever contra a API cedo, regra dos três para plug-ins, "pequena como possível mas não menor", não deixar a implementação vazar, visibilidade mínima, nomes, documentar, menor surpresa, falhar cedo, acesso programático a dados em texto, sobrecarga, parâmetros, retornos vazios, projeto para herança.
- Michi Henning, *API Design Matters*, ACM Queue/Communications of the ACM, 2009 (reimpressão) — https://www.se.rit.edu/~swen-440/reading/Henning%20-%202009%20-%20API%20design%20matters.pdf — embasa: custo de APIs ruins ser multiplicado pelos chamadores, projetar do ponto de vista de quem chama, "não passar a batata", documentar antes de implementar e testar com quem não conhece, completar a documentação do comportamento em erro, consistência e transferência de aprendizado, compatibilidade que acumula resíduo.
- Scott Meyers, *The Most Important Design Guideline?*, IEEE Software, 2004 — https://www.aristeia.com/Papers/IEEE_Software_JulAug_2004_revised.htm — embasa: "fácil de usar certo e difícil de usar errado", responsabilidade do projetista pelo uso errado, tipos distintos para dia/mês/ano, restrição de valores, e as ressalvas (restringir não garante correção e pode atrapalhar o uso correto).

**Blogs**

- Rich Hickey, *Spec-ulation* (transcrição da palestra) — https://github.com/matthiasn/talk-transcripts/blob/master/Hickey_Rich/Spec_ulation.md — embasa: crescer × quebrar, exigir menos e fornecer mais como acréscimo, nome novo em vez de mudar o significado, remoção como quebra, crítica ao número de versão maior (posição minoritária).
- Martin Fowler, *FluentInterface* — https://martinfowler.com/bliki/FluentInterface.html — embasa: interface fluente como qualidade de linguagem de domínio, custo de projeto, nomes só fazem sentido em contexto, relação com separação comando-consulta.

**Sites/guias de referência**

- Hyrum's Law — https://www.hyrumslaw.com/ — embasa: enunciado da lei, interface implícita convergindo para a implementação, "compatibilidade bug a bug".
- Versionamento Semântico 2.0.0 — https://semver.org/ — embasa: declarar a superfície pública, versão maior/menor/correção, obsolescência em versão menor antes da remoção, 0.y.z como instável.
- Microsoft Learn, *.NET API changes that affect compatibility* — https://learn.microsoft.com/en-us/dotnet/core/compatibility/library-change-rules — embasa: quais mudanças são permitidas ou proibidas por tipo de compatibilidade (tabela de revisão), valor padrão como parte do contrato, nova sobrecarga que muda resolução, nova exceção em caminho antigo, mudar síncrono/assíncrono, ordem e número de eventos.
- Microsoft Learn, *.NET compatibility categories* — https://learn.microsoft.com/en-us/dotnet/core/compatibility/categories — embasa: definição de compatibilidade de código-fonte, binária, comportamental, retroativa e prospectiva.
- Microsoft Learn, *Breaking changes and .NET libraries* — https://learn.microsoft.com/en-us/dotnet/standard/library-guidance/breaking-changes — embasa: quebra de fonte × binária × comportamental, correção de defeito como quebra para quem dependia dela, chave de adesão para novos comportamentos, classe base abstrata × interface para evoluir, obsolescência com instrução de migração, manter obsoletos em bibliotecas de baixo nível.
