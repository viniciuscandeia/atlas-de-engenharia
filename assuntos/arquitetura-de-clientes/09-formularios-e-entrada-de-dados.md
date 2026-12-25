---
assunto: arquitetura-de-clientes
topico: formularios-e-entrada-de-dados
resumo: "Formulário como máquina de estados no cliente: momento e forma da validação como apoio à experiência, erros do servidor, envio sem duplicidade, rascunho, etapas, campos dinâmicos e tipos de entrada."
quando_ler: "ao projetar ou revisar qualquer formulário, fluxo em várias etapas ou tela de entrada de dados, antes de escolher o modelo de estado e a estratégia de validação e de envio"
relacionados: [arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/19-acessibilidade, erros-e-validacao, seguranca-por-design, apis-e-contratos, componentes-comuns-de-produto]
---
# Formulários e entrada de dados

## Conceitos

**Formulário é uma máquina de estados local, não um conjunto de campos soltos.** O estado mínimo, por campo e para o conjunto, é:

- `valor`: o que a pessoa digitou, na forma bruta (texto), separado do valor interpretado (número, data, objeto de domínio).
- `tocado`: a pessoa já interagiu e saiu do campo.
- `sujo`: o valor difere do valor inicial.
- `erro`: mensagem atual do campo, com origem (`cliente` ou `servidor`).
- `validando`: validação assíncrona em curso (ex.: nome já em uso).
- Do formulário: `ocioso → editando → enviando → (sucesso | falha | pendente)`, em que `pendente` é o envio sem resposta final (pode ter sido gravado), mais `tentouEnviar` (já houve uma tentativa de envio) e `erroGeral` (falha que não pertence a campo algum).

**Validação no cliente é apoio à experiência.** Ela encurta o ciclo de correção. O servidor é a autoridade: toda regra que importa é reaplicada lá, porque o cliente pode ser contornado ou estar desatualizado. As regras em si e a consistência entre as duas camadas pertencem a [erros-e-validacao](../erros-e-validacao/); validação como defesa contra ataque pertence a [seguranca-por-design](../seguranca-por-design/). Aqui o assunto é quando, onde e como o formulário reage.

**Valor bruto versus valor interpretado.** Máscara, normalização e conversão são camadas sobre o texto digitado. Quem guarda apenas o valor convertido perde o que a pessoa escreveu e não consegue mostrar de volta um valor inválido.

**Natureza do erro define a apresentação.** Erro de campo (formato, obrigatoriedade) fica junto ao campo e no resumo. Erro de regra entre campos fica no grupo. Erro de elegibilidade ou de permissão não é erro de validação: leva a uma página que explica a situação. Erro de rede ou de servidor é falha de envio, tratada como estado do formulário, não como mensagem de campo.

**Formulário longo é fluxo.** Fluxos em várias etapas são composições de formulários pequenos sobre um estado compartilhado, com navegação, rascunho e revisão final. Ver [08-roteamento-e-navegacao-no-cliente](./08-roteamento-e-navegacao-no-cliente.md) e [06-gerencia-de-estado-no-cliente](./06-gerencia-de-estado-no-cliente.md).

## Regras

### Estado e estrutura

1. **DEVE** modelar o formulário como máquina de estados explícita (`ocioso`, `editando`, `enviando`, `falha`, `sucesso`) com transições nomeadas, em vez de combinar flags booleanas soltas. Porque: combinações impossíveis (enviando e sucesso ao mesmo tempo) são a fonte mais comum de tela travada.
2. **DEVE** manter o valor bruto digitado como fonte da verdade do campo e derivar o valor interpretado dele. Porque: permite reexibir entradas inválidas e trocar máscara ou normalização sem perder dados.
3. **DEVERIA** manter o estado do formulário local ao formulário e enviar ao armazenamento global apenas o que outras telas precisam (ex.: resultado). Porque: estado de edição é efêmero e global o torna frágil e difícil de limpar. Ver [06-gerencia-de-estado-no-cliente](./06-gerencia-de-estado-no-cliente.md).
4. **DEVE** distinguir dados do servidor (entidade carregada) do rascunho de edição, e reconciliar explicitamente quando a entidade mudar durante a edição. Porque: sobrescrever o que a pessoa digitou ou enviar dados velhos são ambos perdas silenciosas. Ver [07-estado-de-servidor-e-busca-de-dados-no-cliente](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md).
5. **DEVE** usar os controles nativos da plataforma (campo, grupo de opções, rótulo, botão de envio) e melhorá-los progressivamente, não substituí-los por controles desenhados do zero. Porque: o nativo já entrega teclado, foco, leitor de tela, preenchimento automático e envio por Enter; reconstruir isso é custo e risco de acessibilidade.
6. **DEVE** associar cada campo a um rótulo visível e programaticamente ligado, e agrupar opções relacionadas sob uma legenda. Porque: sem isso o campo é anunciado sem nome e o alvo de toque encolhe. Ver [19-acessibilidade](./19-acessibilidade.md).
7. **EVITAR** marcar campos obrigatórios com asterisco como convenção principal; preferir marcar o que é opcional ou pedir só o necessário. Porque: cada pergunta a menos reduz atrito e abandono. Nota: quando o formulário mistura obrigatórios e opcionais, a obrigatoriedade precisa continuar indicada em texto, não só por cor ou símbolo.

### Quando e como validar

8. **DEVE** validar sempre no envio, mesmo que haja validação anterior. Porque: a pessoa pode tentar enviar com campos intocados ou inválidos, e o envio é o único ponto em que todo o conjunto é conhecido.
9. **DEVE** tratar a validação ao sair do campo como o gatilho padrão para campos de resposta aberta ou difícil de acertar, e **NÃO DEVE** mostrar erro enquanto a pessoa ainda digita pela primeira vez nem antes de ela ter tocado o campo. Porque: erro prematuro é a prática com maior irritação e pior taxa de erro nos estudos de usabilidade.
10. **DEVE**, uma vez exibido um erro, reavaliá-lo a cada alteração do campo e removê-lo no instante em que a entrada se tornar válida. Porque: o erro que persiste após a correção faz a pessoa crer que ainda errou ("recompensar cedo, punir tarde").
11. **DEVERIA** validar durante a digitação, com pequeno atraso, apenas quando a resposta não é óbvia e a pessoa não tem como saber se será aceita (disponibilidade de nome, força de senha) ou quando o comprimento é previsível (código postal, número de cartão). Porque: nesses casos o feedback imediato evita o descobrimento tardio.
12. **EVITAR** validação inline em perguntas simples e inequívocas (nome, cidade). Porque: o feedback quase não é visto e confirmações como "check verde" geram dúvida sobre o que significam.
13. **DEVE** reavaliar campos interdependentes juntos (confirmação de senha, intervalo de datas, e-mail e confirmação). Porque: corrigir um campo deve limpar o erro do par.
14. **DEVE** executar validação assíncrona com cancelamento da requisição anterior, descarte de respostas fora de ordem e estado `validando` visível. Porque: respostas atrasadas de valores antigos marcam como inválido um valor que já mudou.
15. **EVITAR** impedir digitação (rejeitar caracteres) como forma de validar; aceitar e normalizar o que for razoável (espaços, pontuação, separadores) e recusar só o que não puder ser interpretado. Porque: a pessoa não vê por que a tecla não funcionou e perde o formato que já tinha.
16. **EVITAR** usar a validação para decidir elegibilidade ou permissão. Porque: "você não pode seguir" não é um erro de campo; precisa de página própria com explicação e saída.

### Apresentação e associação de erros

17. **DEVE** mostrar o erro junto ao campo, em texto persistente (não que desapareça sozinho), com ligação programática entre campo e mensagem e com indicação de estado inválido para tecnologia assistiva. Porque: leitor de tela só anuncia a mensagem junto ao campo se a relação existir, e mensagem efêmera passa despercebida.
18. **DEVE** combinar texto com pista visual não dependente de cor (ícone, borda, prefixo textual). Porque: cor sozinha exclui parte do público.
19. **DEVE**, após tentativa de envio com erros, exibir um resumo de erros no topo da página, mover o foco para ele e listar um item por erro, com a mesma redação da mensagem do campo e um link que leve ao campo (ao primeiro campo, em grupos de data e de opções). Porque: é o ponto de recuperação para teclado e leitor de tela, e o foco evita que a pessoa nem perceba que o envio falhou.
20. **DEVERIA** indicar o estado de erro também no título da página ou do documento (prefixo "Erro:") quando o envio recarrega a página ou troca a tela. Porque: o título é anunciado primeiro por leitores de tela.
21. **DEVE** escrever mensagens que digam o que está errado e como corrigir, com o nome do campo ("Informe o CPF com 11 dígitos"), sem jargão, sem culpar a pessoa. Porque: mensagem genérica obriga a adivinhar.
22. **DEVE** preservar tudo o que a pessoa digitou ao exibir erros (exceto segredos, como senha, quando a política exigir). Porque: reentrada completa é a principal causa de abandono após um erro.
23. **DEVERIA** usar regiões de status educadas (não interruptivas) para feedback durante a digitação e anúncio mais assertivo somente para erro revelado ao sair do campo. Porque: anúncio a cada tecla torna o formulário inutilizável com leitor de tela.

### Erros vindos do servidor

24. **DEVE** definir um contrato de erro do servidor que identifique o campo (caminho estável, não texto da mensagem), um código de erro e uma mensagem de apresentação, e um nível de formulário para erros sem campo. Porque: sem identificador de campo, o cliente só consegue mostrar uma faixa genérica. Contrato em [apis-e-contratos](../apis-e-contratos/).
25. **DEVE** converter cada erro do servidor em erro de campo com origem `servidor`, passar pelo mesmo caminho de exibição (campo, resumo, foco) que os erros de cliente e mover o foco para o resumo. Porque: a pessoa não distingue a origem e espera o mesmo tratamento.
26. **DEVE** limpar o erro de origem `servidor` do campo quando o valor dele mudar, e só reaplicá-lo se o servidor o devolver de novo. Porque: o erro descreve o valor enviado, não o novo valor.
27. **DEVE** mostrar como erro geral do formulário qualquer erro que não mapeie para um campo conhecido (campo renomeado, regra de negócio, conflito), sem engolir a mensagem. Porque: perder um erro deixa a pessoa num envio que "não faz nada".
28. **DEVE** tratar conflito de versão, sessão expirada, limite de taxa e indisponibilidade como falhas de envio com ação clara (tentar de novo, reautenticar mantendo o rascunho), e não como erro de campo. O que fica no dispositivo quando a sessão termina segue a regra 17 de [15-persistencia-local-no-cliente](./15-persistencia-local-no-cliente.md). Porque: não são corrigíveis editando um campo.
29. **EVITAR** duplicar no cliente regra complexa do servidor só para antecipar erro; preferir erro rápido do servidor mais boa reconciliação, ou gerar as regras de uma definição única. Porque: duas implementações divergem; ver [erros-e-validacao](../erros-e-validacao/).

### Envio e duplicidade

30. **DEVE** proteger o envio com guarda de estado: se o formulário está em `enviando`, qualquer novo envio é ignorado. Porque: cliques repetidos, Enter repetido e duplo toque são normais em redes lentas.
31. **DEVE** comunicar o envio em andamento com mensagem em região de status e mudança visual do botão, **mantendo o botão focável e habilitado**. Porque: botão inerte perde o foco, não é anunciado por leitor de tela e não informa o que acontece; o mesmo vale para botão desabilitado por formulário inválido, que esconde a causa. A guarda de estado dá a proteção sem esses custos.
32. **DEVE** limpar a marca de envio ao terminar e devolver o formulário ao estado editável, ou a `pendente` quando não houve resposta, inclusive em exceção (bloco de finalização). Porque: um erro não tratado que deixa a guarda ligada trava o formulário para sempre.
33. **DEVE** tratar a guarda do cliente como mitigação, e exigir proteção no servidor (chave de idempotência ou desduplicação) para operações que não podem se repetir. Porque: recarregar a página, abrir duas abas e repetir o pedido após timeout contornam qualquer guarda local. Detalhes em [apis-e-contratos](../apis-e-contratos/).
34. **DEVE**, após sucesso, mudar de tela ou limpar o formulário de modo que recarregar ou voltar não reenvie; em ações únicas (pagamento), o retorno mostra mensagem em vez de repetir a ação. Porque: reenvio por navegação é a segunda fonte de duplicidade.
35. **DEVERIA** ter um rótulo de botão que descreve a ação ("Pagar", "Criar conta"), não um genérico, e manter o mesmo rótulo durante o envio, com o estado dito em texto. Porque: troca de rótulo é anúncio inconsistente e atrapalha quem usa leitor de tela.

### Rascunho e perda de dados

36. **DEVE** preservar o que a pessoa digitou em falha de envio (rede, servidor, timeout): o formulário continua preenchido, com opção de tentar de novo e de voltar a editar; se não houve resposta, a edição avisa antes que o envio pode ter sido registrado (regra 63). Porque: perder dados digitados por uma falha transitória é a pior experiência de formulário.
37. **DEVERIA** salvar rascunho localmente (com debounce, sem segredos nem dados sensíveis, com chave por usuário e por entidade, com expiração e versão do esquema) em formulários longos ou caros de refazer, e oferecer restaurar ou descartar ao reabrir. Porque: fechamento acidental, queda de bateria e expiração de sessão são comuns. Ver [15-persistencia-local-no-cliente](./15-persistencia-local-no-cliente.md).
38. **DEVE**, se há alterações não enviadas (`sujo`), avisar antes de sair por navegação interna ou fechamento da aba, e **NÃO DEVE** avisar se o formulário está limpo ou acabou de ser enviado. Porque: aviso em tudo vira ruído e é ignorado. Integração com o roteador em [08-roteamento-e-navegacao-no-cliente](./08-roteamento-e-navegacao-no-cliente.md).
39. **DEVERIA** enfileirar o envio para reenvio automático quando a operação for idempotente e o produto permitir uso offline, mostrando estado "pendente de sincronização". Porque: converte falha de rede em atraso. Ver [14-estados-de-interface-e-resiliencia-a-rede](./14-estados-de-interface-e-resiliencia-a-rede.md).
40. **EVITAR** gravar rascunho em armazenamento compartilhado entre usuários do mesmo dispositivo sem chave de identidade e sem o tratamento de fim de sessão da regra 17 de [15-persistencia-local-no-cliente](./15-persistencia-local-no-cliente.md). Porque: vaza dados entre pessoas.

### Fluxos em várias etapas

41. **DEVERIA** começar com uma pergunta (ou um assunto coeso) por tela e juntar telas só se a pesquisa com usuários indicar. Porque: reduz carga cognitiva e torna cada erro e cada pergunta localizável.
42. **DEVE** manter um único estado do fluxo (por exemplo, um documento de respostas por etapa) fora dos componentes de cada tela, com versão do esquema, de modo que voltar, avançar e recarregar restaurem as respostas. Porque: estado dentro das telas se perde ao desmontar.
43. **DEVE** validar cada etapa ao avançar e validar o conjunto antes do envio final, porque regras entre etapas e regras do servidor só se confirmam no fim. Porque: a etapa 1 pode ser invalidada por escolhas da etapa 4.
44. **DEVE** ter navegação de volta que restaura a etapa anterior como a pessoa a deixou, e endereço próprio por etapa para que o botão voltar do navegador funcione. Porque: voltar é gesto universal e quebrá-lo destrói o fluxo.
45. **DEVERIA** oferecer tela de revisão ("confira suas respostas") com link de alteração por resposta antes do envio, quando o fluxo for longo ou irreversível. Porque: reduz erro e dá ponto único de confirmação.
46. **DEVERIA** mostrar progresso simples ("Etapa 3 de 9") apenas se o total puder ser calculado com segurança; quando as etapas dependem de respostas, omitir o total. Porque: progresso que muda confunde mais do que ajuda.
47. **DEVE** não pedir de novo, no mesmo processo, informação que a pessoa já deu (pré-preencher ou oferecer seleção), salvo segurança (confirmação de senha) ou dado invalidado. Porque: é critério de acessibilidade (entrada redundante) e redução de esforço.
48. **EVITAR** ocultar etapas que mudam o total sem aviso e **EVITAR** liberar etapa seguinte sem validar a anterior. Porque: rompem a previsibilidade e geram estado inconsistente.

### Campos dinâmicos e dependentes

49. **DEVE** modelar campos condicionais como função do estado: `visivel(campo) = f(valores)`; o estado de campo oculto é preservado ou descartado por regra explícita (preservar enquanto a condição pode voltar a ser verdadeira, descartar ao enviar). Porque: valor residual de campo oculto enviado ao servidor é fonte de dados errados.
50. **DEVE** excluir campos ocultos da validação e do payload de envio. Porque: erro em campo que a pessoa não vê é intransponível.
51. **DEVE** anunciar a aparição de campos condicionais de forma acessível (região de status ou posicionamento imediato após o controle que os revela) e não deslocar o foco sem necessidade. Porque: conteúdo que surge fora da ordem de leitura é invisível para leitor de tela.
52. **DEVERIA** dar a cada item de lista dinâmica ("adicionar outro") identidade estável, não índice, e permitir remoção com confirmação ou desfazer. Porque: chaves por índice trocam valores entre itens quando se remove um do meio.
53. **DEVERIA** carregar opções dependentes (estado → cidade) de forma assíncrona com estado de carregamento, limpar a escolha dependente quando o pai muda e tratar falha de carga com nova tentativa. Porque: escolha antiga fora da nova lista é um valor inválido silencioso.

### Tipos de entrada, máscaras e teclados

54. **DEVE** escolher o tipo de entrada e a dica de modo de teclado conforme o dado (e-mail, telefone, URL, número inteiro, decimal), e **EVITAR** o tipo numérico nativo para identificadores (CPF, cartão, código postal) e para valores sujeitos a rolagem acidental; usar texto com dica de teclado numérico. Porque: o tipo numérico altera valores com roda do mouse, remove zeros à esquerda e não dá feedback claro de erro.
55. **DEVE** informar o propósito de cada campo pessoal com o token de preenchimento automático adequado (nome, e-mail, endereço, código postal, senha nova/atual, código de uso único, cartão). Porque: habilita preenchimento por navegador e gerenciador de senhas e é exigência de acessibilidade para campos de dados pessoais.
56. **DEVE** deixar o preenchimento automático funcionar: não bloquear colagem, não desativar o preenchimento em campos comuns, aceitar o valor preenchido em qualquer formato razoável e não depender só de eventos de digitação para detectar mudança. Porque: bloquear colagem e preenchimento prejudica quem usa gerenciador de senhas e deficiência motora; desligar só faz sentido para valores de uso único ou campos armadilha.
57. **DEVERIA** preferir aceitar entrada livre e normalizar a impor máscara rígida; quando houver máscara (telefone, documento), formatar sem mover o cursor para o fim, aceitar colagem com e sem formatação e guardar o valor sem máscara. Porque: máscaras agressivas quebram edição no meio do texto, correção e leitores de tela.
58. **DEVERIA** desligar correção ortográfica e capitalização automática em campos de identificadores, nomes, e-mails e códigos. Porque: o corretor altera dado que não deve ser corrigido.
59. **DEVERIA** usar controles de data nativos ou campos separados de dia, mês e ano, conforme o grau de interoperação exigido, e definir formato explícito. Porque: calendários customizados são caros de tornar acessíveis; para datas conhecidas (nascimento) campos separados são mais rápidos.
60. **EVITAR** que o teclado virtual cubra o campo ativo e o botão de envio: rolar o campo para visível, manter o rótulo visível e manter ação de envio alcançável. Porque: em telas pequenas o teclado ocupa metade da altura.
61. **DEVE** usar controles de seleção apropriados ao número de opções (grupo de opções para poucas, lista de seleção para muitas, busca com sugestões para centenas) e agrupar opções relacionadas. Porque: a escolha do controle determina esforço e acessibilidade.
62. **DEVE** deixar upload de arquivo, quando existir, fora do escopo de validação do formulário comum e tratá-lo como assunto próprio. Ver [componentes-comuns-de-produto](../componentes-comuns-de-produto/) e [seguranca-por-design](../seguranca-por-design/).
63. **DEVE** criar a chave de idempotência uma vez por envio pretendido, gravá-la com o conteúdo antes da primeira transmissão e repeti-la em toda nova tentativa, também após recarregar. Só troca de chave depois de sucesso, de recusa definitiva ou de a pessoa desistir do envio sem resposta. Porque: sem resposta não significa não gravado, e uma chave nova nesse ponto duplica o efeito. Ver [chaves de idempotência](../apis-e-contratos/12-idempotency-keys.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Campo de resposta aberta ou difícil de acertar (e-mail, documento, telefone) | Validar ao sair do campo; limpar o erro a cada tecla após exibido | Validar só no envio |
| Resposta que a pessoa não consegue prever (disponibilidade de nome, força de senha) | Validar durante a digitação com atraso e região de status educada | Validar ao sair |
| Campo de comprimento previsível (código postal, cartão, código de segurança) | Validar ao atingir o comprimento esperado e ao sair | Validar só ao sair |
| Pergunta simples e inequívoca (nome, cidade) | Sem validação inline, só no envio | Aplicar a regra de campo aberto |
| Produto adota política de só validar no envio (guia de serviço público) | Aceitar: validar no envio com resumo de erros e mensagens por campo | Combinar com validação ao sair em campos difíceis |
| Há erros após o envio | Resumo no topo com foco, mensagens junto aos campos, dados preservados | Nunca exibir só faixa genérica |
| Erro do servidor com identificador de campo | Mapear para o campo e para o resumo | Erro geral do formulário com mensagem do servidor |
| Erro de rede ou indisponibilidade no envio | Manter dados, estado `falha`, ação "tentar de novo" | Se persistente e idempotente, enfileirar |
| Envio pode ser repetido por clique, Enter ou toque duplo | Guarda de estado, botão focável, mensagem de status | Se a operação não pode repetir, acrescentar idempotência no servidor |
| Pessoa pode sair com dados não enviados | Aviso só se `sujo` e não enviado | Se formulário caro de refazer, também rascunho local |
| Formulário curto (até poucos campos) | Uma página, validação no envio e ao sair em campos difíceis | Longo: dividir em etapas |
| Formulário longo ou condicional | Etapas com estado único, revisão e endereço por etapa | Se o fluxo é linear e curto, página única |
| Campo condicional deixa de ser aplicável | Excluir de validação e envio | Se pode voltar, preservar o valor |
| Dado numérico sem operação aritmética (documento, cartão) | Texto com dica de teclado numérico | Quantidade e preço: dica decimal ou inteira |
| Dado pessoal comum | Token de preenchimento automático e deixar o navegador agir | Código de uso único: token específico, não persistir |
| Valor formatado (telefone, documento) | Aceitar livre, normalizar e guardar sem formatação | Máscara só quando o formato é estável e testado |

> Nota (posição minoritária): o guia de serviços públicos recomenda não validar ao sair do campo nem ao digitar, e validar apenas quando a pessoa tenta avançar, argumentando que quem digita devagar é prejudicado; ele só admite validação no cliente com evidência de pesquisa. A posição dominante em pesquisa de usabilidade comercial é validar ao sair do campo (e, em casos restritos, durante a digitação) além do envio. Adote a dominante por padrão e a minoritária quando o público tiver muita diversidade de habilidade ou o formulário for de serviço essencial.

> Nota (posição minoritária): alguns guias aceitam desabilitar o botão durante o envio como primeira camada. A posição dominante em acessibilidade é manter o botão habilitado, ignorar reenvios por guarda de estado e comunicar o estado em texto.

## Checklist

**Ao planejar**

- [ ] O estado do formulário foi modelado como máquina explícita (valores brutos, tocado, sujo, erro com origem, validando, envio, falha).
- [ ] Definido, por campo, o gatilho de validação (envio, saída, digitação com atraso) e a justificativa.
- [ ] Contrato de erro do servidor tem caminho de campo, código e nível de formulário.
- [ ] Definida a estratégia contra duplicidade no cliente e no servidor.
- [ ] Definido o que é rascunho, onde é guardado, por quanto tempo e quem não pode ver.
- [ ] Fluxos longos têm estado único versionado, endereço por etapa, revisão e regra de campo oculto.
- [ ] Tipo de entrada, dica de teclado e token de preenchimento automático escolhidos por campo.
- [ ] Rótulos, legendas e ordem de foco previstos; mensagens de erro redigidas com o que fazer.

**Ao revisar**

- [ ] Nenhum erro aparece antes de a pessoa tocar o campo.
- [ ] O erro some na hora em que o valor fica válido, inclusive em campos interdependentes.
- [ ] Após envio com erro: resumo no topo com foco, links para os campos, mensagem junto a cada campo, dados preservados.
- [ ] Erros do servidor passam pelo mesmo caminho dos de cliente e os sem campo aparecem como erro geral.
- [ ] Toda nova tentativa do mesmo envio usa a mesma chave de idempotência, inclusive após recarregar a página.
- [ ] Segundo envio durante `enviando` é ignorado; guarda é desligada em qualquer saída (sucesso, falha, exceção).
- [ ] O botão de envio nunca fica inerte por formulário inválido; o envio em andamento é anunciado em região de status.
- [ ] Falha de rede não perde o que foi digitado; recarregar e voltar não reenviam.
- [ ] Aviso de saída aparece só com alterações não enviadas.
- [ ] Campos ocultos ficam fora da validação e do payload.
- [ ] Colagem e preenchimento automático funcionam; máscara não quebra edição no meio do texto.
- [ ] Teclado virtual não cobre campo ativo nem a ação de envio.
- [ ] O fluxo funciona só com teclado e com leitor de tela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Erro vermelho aparece assim que o campo recebe foco ou na primeira tecla | Validar ao sair do campo ou ao atingir o comprimento esperado |
| Erro continua após a pessoa corrigir o campo | Reavaliar a cada alteração e remover imediatamente |
| Botão de envio inerte até o formulário ficar válido | Manter habilitado; no envio, mostrar resumo e mensagens |
| Botão desabilitado durante o envio faz o foco sumir | Guarda de estado, botão focável, mensagem de status |
| Mensagem que some sozinha após poucos segundos | Mensagem persistente junto ao campo |
| Erro mostrado só por borda vermelha | Texto e ícone além da cor, ligados ao campo |
| Página recarrega com campos vazios após erro | Preservar o que foi digitado |
| Erro do servidor como alerta genérico ("algo deu errado") | Mapear por caminho de campo; geral só para o que não mapeia |
| Erro do servidor continua depois da pessoa editar o campo | Limpar o erro de origem servidor ao mudar o valor |
| Duas contas ou dois pedidos criados por duplo clique ou Enter repetido | Guarda de estado e idempotência no servidor |
| Falha de rede apaga o formulário | Manter estado e oferecer nova tentativa; rascunho local em formulários caros |
| Aviso "deseja sair?" em todo formulário, mesmo limpo | Avisar só se `sujo` e não enviado |
| Etapas guardam respostas nos componentes e voltar zera tudo | Estado único do fluxo, versionado, com endereço por etapa |
| Valor de campo oculto é enviado | Excluir campos ocultos de validação e payload |
| Lista dinâmica troca valores ao remover item | Identidade estável por item |
| Campo de documento ou cartão com tipo numérico nativo | Texto com dica de teclado numérico |
| Colagem bloqueada no campo de senha ou de confirmação | Permitir colagem e preenchimento automático |
| Máscara que pula o cursor para o fim ao editar | Normalizar livremente ou usar máscara que preserve o cursor |
| Validação por máscara que rejeita teclas sem aviso | Aceitar e normalizar; explicar o formato aceito |
| Mesma regra reimplementada no cliente e divergente do servidor | Fonte única de regras ou erro rápido do servidor |
| Validação de elegibilidade como erro de campo | Página própria com explicação |

## Exemplo agnóstico

Estado e transições (pseudocódigo):

```
estadoCampo = { bruto, tocado, sujo, erro: { origem: cliente|servidor, msg } | nenhum, validando }
estadoForm  = { campos, fase: ocioso|editando|enviando|pendente|falha|sucesso,
                tentouEnviar, erroGeral,
                intencao: { chave, payload } | nenhuma }   // o que foi enviado e ainda não tem resposta final
// em enviando e pendente os campos ficam somente leitura

aoAlterar(campo, texto):
    campo.bruto = texto
    campo.sujo  = (texto != campo.inicial)
    se campo.erro existe:
        campo.erro = (origem == servidor) ? nenhum : validar(campo)
    senão se regraPorDigitacao(campo) e comprimentoAtingido(campo):
        campo.erro = validar(campo)
    reavaliarCamposDependentes(campo)

aoSairDoCampo(campo):
    campo.tocado = verdadeiro
    se campo.erro.origem != servidor:      // o erro do servidor só some quando o valor muda
        campo.erro = validar(campo)        // só em campo de resposta aberta ou difícil

aoEnviar():
    se form.fase == enviando ou form.fase == pendente: retornar     // guarda
    form.tentouEnviar = verdadeiro
    erros = validarTudo(camposVisiveis)
    se erros não vazio:
        mostrarResumo(erros); focarResumo(); retornar
    p = payload(camposVisiveis)
    // gravada no rascunho antes do envio (segredos só em memória); se outra aba já gravou uma, devolve a dela
    form.intencao = rascunho.criarOuLerIntencao({ chave: novaChave(), payload: p })
    se form.intencao.payload != p:
        ficarPendente("Há um envio anterior sem confirmação."); retornar
    transmitir()

transmitir():                              // primeiro envio e "Tentar de novo": mesmo payload, mesma chave
    se form.fase == enviando: retornar
    form.fase = enviando; anunciarStatus("Enviando…")
    tentar:
        r = enviar(form.intencao.payload, form.intencao.chave, tempoMax = 15s)
        se r.ok e form.intencao.payload != payload(camposVisiveis):   // era o envio de outra aba
            descartarIntencao(); form.fase = editando; anunciarStatus("O envio anterior foi registrado. Este ainda não.")
        senão se r.ok:
            limparRascunho(); form.intencao = nenhuma      // apaga também a intenção gravada
            form.fase = sucesso; navegarParaConfirmacao()
        senão se r.status == 401:
            ficarPendente("Entre de novo para concluir o envio."); reautenticar(aoVoltar = transmitir)
        senão se r.status == 429 ou r.status >= 500 ou r.code == "OPERACAO_EM_ANDAMENTO":
            ficarPendente("Ainda não temos a confirmação do envio.")
        senão:                                             // recusa definitiva: não gravou
            descartarIntencao()                            // conteúdo corrigido é outra intenção, chave nova
            para cada e em r.errors: campo(e.pointer).erro = { origem: servidor, msg: e.detail }
            form.erroGeral = r.detail se algum erro não mapeou para campo
            form.fase = falha; mostrarResumo(todosOsErros); focarResumo()
    capturar falhaDeRede ou tempoEsgotado:
        ficarPendente("Sem confirmação do envio. Seus dados foram mantidos.")
    finalmente:
        se form.fase == enviando: ficarPendente("Sem confirmação do envio.")   // nunca deixar a guarda ligada

ficarPendente(msg): form.fase = pendente; form.erroGeral = msg; anunciarStatus(msg)
    // saídas: "Tentar de novo" -> transmitir()
    //         "Voltar a editar" -> avisa que o envio anterior pode ter sido registrado;
    //                              descartarIntencao(); form.fase = editando
```

Rascunho e saída:

```
aoAlterarForm():  agendar(salvarRascunho(chave(usuario, entidade), versaoEsquema, valoresSemSegredos), atraso)
aoAbrir():        se há intenção gravada: restaurar com ela em pendente (a página fechou durante o envio)
                  senão se rascunho válido (mesma versão, não expirado): oferecer "Restaurar" ou "Descartar"
aoSair():         se form.sujo e fase != sucesso: pedir confirmação; senão sair sem aviso
```

Fluxo em etapas:

```
fluxo = { versao, etapaAtual, respostas: { etapa1: {...}, etapa2: {...} } }   // estado único, fora das telas
avancar(): validarEtapa(etapaAtual); gravar(respostas); navegarPara(proximaEtapa)   // endereço por etapa
revisar(): listar respostas com link "Alterar" por etapa; validarTudo(); enviar()
campoOculto(c): excluir de validarTudo e de payload; preservar valor até enviar
```

## Referências

**Livros**

- Adam Silver, *Form Design Patterns* (Smashing Magazine, 2018), sumário e descrição: cap. 1 (cadastro e padrões de validação), cap. 2 (uma coisa por página, tipos de entrada), cap. 9 (padrão "adicionar outro") e cap. 10 (formulários longos e complexos) — https://www.smashingmagazine.com/printed-books/form-design-patterns — embasa: estrutura de formulários longos, uma coisa por página, validação como padrão essencial, listas dinâmicas. (Texto completo do livro não aberto: citado a partir da página oficial da editora, com a regra de botão habilitado e de validação confirmada também pelas fontes abertas abaixo.)

**Artigos/papers**

- Luke Wroblewski, "Inline Validation in Web Forms", A List Apart — https://alistapart.com/article/inline-validation-in-web-forms/ — embasa: validar após a resposta, validar durante a digitação apenas em respostas difíceis, mensagens persistentes, validação inline em campos não óbvios, limites do estudo e continuidade da validação no servidor.

**Blogs**

- Baymard Institute, "Inline Form Validation" — https://baymard.com/blog/inline-form-validation — embasa: evitar validação prematura, atualizar o erro a cada tecla, campos interdependentes, validar ao atingir comprimento previsível, inline não substitui validação no envio.
- Adam Silver, "The problem with disabled buttons and what to do instead" — https://adamsilver.io/blog/the-problem-with-disabled-buttons-and-what-to-do-instead/ — embasa: manter o botão de envio habilitado e por que o botão inerte prejudica.
- Chris Ferdinandi, "How to accessibly disable a form button when submitting with ajax" — https://gomakethings.com/how-to-accessibly-disable-a-form-button-when-submitting-with-ajax-using-vanilla-js/ — embasa: guarda de estado de envio, região de status, evitar botão inerte.

**Sites/guias de referência**

- GOV.UK Design System, padrão "Validation" — https://design-system.service.gov.uk/patterns/validation/ — embasa: validar no envio, servidor sempre autoritativo, reexibir dados, resumo de erros com foco, título com prefixo de erro, posição minoritária de não validar ao sair do campo.
- GOV.UK Design System, componente "Error summary" — https://design-system.service.gov.uk/components/error-summary/ — embasa: resumo com links para o primeiro campo, mesma redação das mensagens, foco no resumo.
- GOV.UK Design System, "Question pages" — https://design-system.service.gov.uk/patterns/question-pages/ — embasa: uma coisa por página, voltar para a página no estado em que estava, indicador de progresso simples, não pedir a mesma informação duas vezes.
- GOV.UK Design System, componente "Text input" — https://design-system.service.gov.uk/components/text-input/ — embasa: evitar o tipo numérico nativo, dica de teclado numérico e decimal, token de preenchimento automático, desligar correção ortográfica em identificadores.
- W3C WAI, "Forms Tutorial: User Notifications" — https://www.w3.org/WAI/tutorials/forms/notifications/ — embasa: resumo de erros, associação programática de mensagem e campo, foco no primeiro erro, regiões de status, critérios 3.3.1 e 3.3.3.
- W3C, "Understanding Success Criterion 3.3.7: Redundant Entry" — https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html — embasa: não pedir de novo a informação já fornecida no mesmo processo, exceções.
- MDN Web Docs, "Client-side form validation" — https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation — embasa: validação nativa e API de restrições como base, desligar balões padrão e exibir erros próprios, acessibilidade das mensagens, cliente não substitui servidor.
- web.dev, "Learn Forms: Autofill" — https://web.dev/learn/forms/autofill — embasa: tokens de preenchimento automático por propósito, senha nova e atual, código de uso único, desligar só quando comprovadamente útil.
