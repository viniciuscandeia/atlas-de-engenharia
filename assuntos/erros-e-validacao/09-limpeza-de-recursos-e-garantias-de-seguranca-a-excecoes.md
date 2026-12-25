---
assunto: erros-e-validacao
topico: limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes
resumo: "Como manter recursos e estado íntegros quando uma operação falha no meio: liberação por escopo, erro suprimido na limpeza, níveis de garantia (básica, forte, sem falha) e a técnica preparar-depois-efetivar."
quando_ler: "ao escrever código que adquire recursos (arquivo, conexão, trava, memória) ou muta estado em vários passos, e ao revisar caminhos de erro em busca de vazamentos e estados pela metade"
relacionados: [erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/10-erros-em-codigo-assincrono-e-concorrente, erros-e-validacao/11-falha-parcial-em-operacoes-em-lote, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, erros-e-validacao/22-verificacao-dos-caminhos-de-erro, banco-de-dados, sistemas-distribuidos-e-consistencia, concorrencia-e-estado]
---
# Limpeza de recursos e garantias de segurança diante de erros

## Conceitos

**Problema.** Toda operação com mais de um passo pode falhar entre dois passos. Se falhar depois de adquirir um recurso (arquivo, conexão, trava, memória, handle) sem liberá-lo, há vazamento. Se falhar depois de mutar parte do estado, o estado fica inconsistente e violações de invariante aparecem longe da causa. Com exceções, qualquer linha ou subexpressão pode ser ponto de saída; com códigos de retorno, cada ponto de saída é visível mas multiplica o código de limpeza. Nos dois casos o código "quase certo" é quase idêntico ao certo, por isso o defeito só aparece em produção.

**Dois problemas distintos**, que não se resolvem com a mesma técnica:

1. **Recursos**: tudo que foi adquirido deve ser liberado em todos os caminhos de saída (retorno normal, retorno antecipado, exceção, erro propagado).
2. **Estado**: depois da falha, as invariantes do programa devem continuar valendo, e idealmente o estado deve ser o anterior à operação.

**Liberação determinística por escopo.** O recurso é ligado a um escopo (bloco, objeto, função) e liberado quando o escopo termina, por qualquer saída, na ordem inversa da aquisição. Formas:

- **Objeto proprietário com destruição/finalização automática** (idioma "aquisição é inicialização"): o construtor adquire, o destruidor libera; a linguagem garante a chamada ao sair do escopo, inclusive durante o desenrolar da pilha.
- **Bloco com recursos declarados** (o recurso é declarado no cabeçalho do bloco): a linguagem fecha os recursos declarados ao sair do bloco e trata o caso de falha no fechamento.
- **Adiamento explícito** (ação registrada para a saída do escopo): código de limpeza registrado junto à aquisição e executado na saída. Mais manual: o programador pode esquecer de registrar.
- **Bloco de finalização** (`try`/`finally`): executa na saída por qualquer caminho, mas a limpeza é escrita à mão, com os riscos descritos abaixo.
- **Coleta de lixo / finalizadores**: reclamam memória, mas não dão momento previsível para liberar recursos do sistema (descritores, conexões, travas). Não são mecanismo de limpeza de recursos.

**Erro durante a limpeza.** Fechar um recurso também pode falhar (escrita pendente que não foi para o disco, rede caída). Se o bloco principal já estava falhando e a limpeza falha também, existem dois erros. Há três políticas possíveis: o erro da limpeza substitui o original (ruim: perde a causa), o erro da limpeza é engolido (ruim: perde informação e esconde perda de dados), ou o erro original prevalece e o da limpeza é **anexado como suprimido** (adotada pelos mecanismos modernos). Se o bloco principal teve sucesso e só a limpeza falhou, o erro da limpeza é o erro da operação e deve ser propagado.

**Níveis de garantia de segurança a erros** (de Abrahams e da biblioteca padrão de C++; valem para qualquer linguagem):

| Nível | Promessa | Estado após falha |
|---|---|---|
| **Sem garantia** | nenhuma | pode haver vazamento e invariante violada; inaceitável |
| **Básica** | invariantes preservadas, nada vaza | qualquer estado válido; o chamador só pode descartar ou reinicializar o objeto |
| **Forte** | confirmar-ou-reverter: sucesso completo ou estado idêntico ao anterior | exatamente o anterior |
| **Sem falha** | a operação nunca falha | n/a |

Uma operação com garantia forte é a atômica no escopo do processo: ou completa ou não deixa efeito observável. A garantia forte costuma custar desempenho (cópia) e nem toda operação consegue oferecê-la.

**Preparar tudo, depois efetivar.** Técnica central da garantia forte: (1) fazer todo o trabalho que pode falhar sobre cópias, rascunhos ou objetos ainda não publicados; (2) efetivar com um passo único que não pode falhar (troca de referências, atribuição de ponteiro, renomeação de arquivo no mesmo volume; esta última é atômica com o sistema em operação, não em queda da máquina). Se qualquer passo da fase 1 falhar, o estado original nunca foi tocado e basta descartar o rascunho. Ordem importa: publicar um objeto (adicioná-lo a uma coleção, torná-lo visível) só depois de totalmente configurado.

**Operações que precisam ser sem falha.** A reversão e a limpeza dependem de operações que não podem falhar; senão não há onde parar. São candidatas: liberação de recurso (destruidor, fechar quando só descarta), troca de estado (swap), movimentação de ponteiros, e a reversão de passos já feitos.

**Escopo deste tópico.** Aqui trata-se de integridade dentro de um mesmo processo. Fronteira e atomicidade transacional de banco ficam em [banco-de-dados](../banco-de-dados/INDICE.md) e em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); compensação distribuída e sagas ficam em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); cancelamento e escopos de tarefas assíncronas ficam em [10-erros-em-codigo-assincrono-e-concorrente](./10-erros-em-codigo-assincrono-e-concorrente.md).

## Regras

1. **DEVE** ligar cada recurso a um escopo que o libere automaticamente (objeto proprietário, bloco com recurso declarado ou adiamento registrado na linha seguinte à aquisição). Porque: limpeza escrita à mão em cada caminho de saída falha em algum deles.
2. **DEVE** liberar os recursos na ordem inversa da aquisição. Porque: um recurso pode depender de outro (o buffer depende do arquivo); fechar fora de ordem causa falha ou perda de dados.
3. **DEVE** registrar a limpeza imediatamente depois da aquisição bem-sucedida, antes de qualquer outra operação que possa falhar. Porque: qualquer instrução entre adquirir e registrar é um vazamento em potencial.
4. **DEVE** impedir que a limpeza de um recurso interrompa a limpeza dos demais. Porque: se fechar o primeiro lançar erro e o segundo não for fechado, o segundo vaza.
5. **DEVE** preservar o erro original quando a limpeza também falhar, anexando o erro da limpeza como suprimido (ou registrando-o em log com correlação). Porque: o erro de limpeza durante uma falha é consequência; substituir o original destrói o diagnóstico.
6. **DEVE** propagar o erro da limpeza quando o bloco principal teve sucesso e só o fechamento falhou, em recursos em que o fechamento confirma persistência (escrita, flush, commit local). Fechar não garante que o dado chegou ao disco: onde a durabilidade importa, sincronizar antes de fechar. Porque: engolir esse erro transforma perda de dados em sucesso aparente.
7. **DEVE** tornar operações de liberação, troca de estado e reversão incapazes de falhar (ou ao menos de propagar erro para quem as chama durante o tratamento de outra falha). Porque: sem esse alicerce nenhuma garantia superior é construível; um erro propagado de dentro do desenrolar da pilha pode encerrar o processo.
8. **DEVE** declarar explicitamente o nível de garantia de cada operação pública que muta estado (documentação do contrato: básica, forte ou sem falha). Porque: o chamador não sabe se pode reutilizar o objeto após a falha.
9. **DEVE** oferecer no mínimo a garantia básica em todo código. Porque: sem ela, uma falha comum deixa vazamento ou invariante quebrada, e o programa não é confiável.
10. **DEVERIA** oferecer a garantia forte quando o custo for aceitável e o chamador puder querer repetir a operação ou continuar usando o objeto. Porque: simplifica a recuperação (ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)): a falha não deixa o que limpar.
11. **DEVERIA** estruturar operações de múltiplos passos em duas fases: preparar (falível, sobre rascunho) e efetivar (um passo que não falha). Porque: é o caminho mais simples e verificável para a garantia forte.
12. **DEVERIA** ordenar os passos de modo que os que publicam estado, tornam algo visível a terceiros ou são difíceis de desfazer fiquem por último. Porque: uma falha depois deles exige reversão; uma falha antes deles não exige nada.
13. **DEVERIA** usar reversão explícita (lista de desfazimentos registrados à medida que cada passo conclui, executados em ordem inversa) apenas quando não for possível preparar e efetivar. Porque: a reversão depende de operações sem falha e é fonte frequente de defeitos.
14. **DEVERIA** deixar propagar as falhas que a função não sabe tratar, e deixar a liberação por escopo cuidar da limpeza no caminho de desenrolar. Porque: capturar tudo em toda função duplica tratamento e esconde causas (ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)).
15. **DEVERIA** pensar em cada linha "e se esta linha falhar aqui?" durante o desenho e a revisão de código que muta estado. Porque: falhas implícitas (exceções) não têm marcação visual no código.
16. **EVITAR** um dono direto de recurso lançar erro enquanto ainda o possui sem objeto proprietário. Porque: o recurso vaza no momento do lançamento.
17. **EVITAR** `return`, `break`, `continue` ou lançamento de novo erro dentro de bloco de finalização. Porque: sobrescreve o resultado ou o erro em curso, silenciosamente.
18. **EVITAR** depender de finalizadores do coletor de lixo ou de destruição "eventual" para liberar recursos do sistema. Porque: o momento é imprevisível e o recurso pode esgotar antes da coleta.
19. **EVITAR** limpar com valores de erro ignorados (`close()` sem checar retorno) em recursos cujo fechamento confirma gravação. Porque: perde-se escrita sem aviso.
20. **EVITAR** estado compartilhado parcialmente atualizado visível a outros fluxos durante uma operação falível. Porque: outro fluxo lê o estado intermediário; use rascunho local e publique no final (ver [concorrencia-e-estado](../concorrencia-e-estado/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A linguagem tem destruição determinística por escopo | Objeto proprietário por recurso; o código de uso não contém limpeza | Use bloco com recurso declarado, se existir |
| A linguagem tem bloco com recurso declarado | Declare todos os recursos no cabeçalho do bloco; deixe a linguagem fechar em ordem inversa e suprimir erros de fechamento | Use adiamento registrado ou bloco de finalização com limpeza independente por recurso |
| Só existe `finally` manual | Um `finally` (ou `try` aninhado) por recurso; cada limpeza dentro de seu próprio try/captura; preserve o erro original e registre o de limpeza | Encapsule em função utilitária única e teste-a nos caminhos de erro |
| Bloco principal falhou e a limpeza também | Propague o erro principal, anexe o da limpeza como suprimido | Se não houver suporte a suprimido, registre em log com identificador de correlação |
| Bloco principal teve sucesso e o fechamento falhou | Propague o erro do fechamento (a operação não confirmou) | Se o fechamento for só liberação sem confirmação, registre e siga |
| O chamador pode repetir ou continuar usando o objeto após falha | Garantia forte: preparar sobre rascunho e efetivar com passo sem falha | Garantia básica, documentando que o objeto deve ser descartado ou reinicializado |
| O custo da cópia para garantia forte é inaceitável (estrutura grande, operação frequente) | Garantia básica + documentação; ou garantia forte só na operação que o chamador realmente repete | Rascunho parcial (copiar só a parte que muda) |
| Há passo irreversível ou visível (envio, publicação) | Deixe-o por último; se for de natureza distribuída veja [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) | Reversão explícita com operações sem falha |
| Preparar/efetivar não é possível (múltiplos objetos externos mutados in loco) | Lista de desfazimentos registrados à medida que cada passo conclui, executada em ordem inversa | Torne cada passo idempotente e reexecutável (ver [11](./11-falha-parcial-em-operacoes-em-lote.md)) |
| Uma operação de reversão ou limpeza pode falhar | Reduza-a a operações sem falha; se for impossível, registre e escale como falha grave, sem lançar de dentro da limpeza | Aceite falha-e-encerra (fail fast, ver [03](./03-fail-fast-assercoes-e-programacao-defensiva.md)) para evitar continuar com estado desconhecido |
| Há dependência de runtime que impede liberar (processo sem como seguir) | Encerre o processo de forma controlada | Reinicie o componente (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)) |

> Nota (posição minoritária): parte dos autores (por exemplo, autor de blog técnico de grande circulação) argumenta que código com exceções é intrinsecamente mais difícil de verificar do que com códigos de retorno, porque os pontos de falha são invisíveis; a posição dominante é que a combinação de liberação por escopo e preparar-depois-efetivar torna o código com exceções correto e mais curto, e que o problema é de disciplina, não do mecanismo. Em ambos os campos, a recomendação sobre limpeza é a mesma: nunca à mão por caminho.

> Nota (posição minoritária): alguns defendem que toda falha de limpeza deve ser apenas registrada, nunca propagada. A posição dominante diferencia: se o fechamento confirma persistência, o erro dele é erro da operação.

## Checklist

**Ao planejar**

- [ ] Listei todos os recursos adquiridos por cada operação e o escopo que cada um terá.
- [ ] Defini o nível de garantia (básica, forte, sem falha) de cada operação pública que muta estado.
- [ ] Identifiquei o passo de efetivação (o único que publica) e o coloquei por último.
- [ ] Listei as operações que precisam ser sem falha (liberar, trocar, reverter) e confirmei que não alocam nem fazem E/S falível.
- [ ] Defini a política para erro de limpeza: suprimir, propagar ou registrar.
- [ ] Decidi o que acontece se a própria reversão falhar (registrar e escalar, ou encerrar).
- [ ] Planejei testes com injeção de falha em cada ponto entre dois passos (ver [22](./22-verificacao-dos-caminhos-de-erro.md)).

**Ao revisar**

- [ ] Nenhum recurso é liberado "no final da função" sem estar ligado a escopo.
- [ ] A limpeza é registrada logo após a aquisição.
- [ ] Cada recurso tem limpeza independente; a falha de uma não pula as outras.
- [ ] O erro original sobrevive à falha de limpeza.
- [ ] Nenhum `return`, `break` ou novo lançamento dentro de `finally`.
- [ ] Nenhum erro de fechamento de recurso de escrita é ignorado.
- [ ] Nenhum objeto é publicado (adicionado a coleção, registrado, exposto) antes de estar completo.
- [ ] Toda mutação de estado compartilhado ocorre depois do último passo que pode falhar, ou há reversão correta.
- [ ] Operações de liberação, troca e reversão não propagam erro.
- [ ] Para cada linha: "se falhar aqui, o que ficou pela metade?" tem resposta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `abrir(); usar(); fechar();` em sequência sem escopo | Bloco com recurso declarado ou objeto proprietário |
| Dois `close()` consecutivos no mesmo `finally`; o primeiro lançar pula o segundo | Um try por recurso, ou bloco com recursos declarados |
| `finally` com `return` ou `throw` | Retire; use erro suprimido |
| `catch` vazio em volta do fechamento | Registre, anexe como suprimido ou propague conforme a política |
| Objeto adicionado à coleção pública antes de configurado | Configure o rascunho e publique por último |
| Criar banco/arquivo/tabela em passos e capturar a exceção apenas para registrar, sem saber qual passo falhou | Registre desfazimentos por passo, ou torne-os idempotentes; ou prepare em área temporária e renomeie |
| Atribuição que apaga o destino antes de copiar a origem | Copie para temporário, depois troque |
| Destruidor/fechamento que lança erro | Sem falha: registre e engula só se não houver confirmação a perder; senão ofereça operação explícita `fechar()` que reporta erro, e deixe o destruidor como último recurso silencioso |
| Reversão que aloca ou faz E/S e pode falhar | Pré-aloque o necessário antes de começar; reversão só com operações sem falha |
| `catch` genérico em toda função "por segurança" | Deixe propagar; trate no ponto de tratamento (ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)) |
| Contador, cache ou índice atualizado antes do passo falível | Atualize depois da efetivação |
| Função documentada sem nível de garantia que falha e deixa objeto "meio atualizado" | Documente o nível; reinicialize ou descarte o objeto no tratamento |
| Arquivo gravado direto no destino; falha deixa arquivo truncado | Grave em temporário no mesmo volume, sincronize o temporário em disco, renomeie e sincronize o diretório. Sem as sincronizações, a troca só protege contra falha do processo; contra queda da máquina, confira também a garantia do sistema de arquivos e valide o conteúdo na leitura |
| Esperar o coletor de lixo fechar conexões | Fechamento determinístico por escopo |
| Lock adquirido e não liberado num caminho de erro | Guarda de escopo para travas (ver [concorrencia-e-estado](../concorrencia-e-estado/)) |

## Exemplo agnóstico

```
// 1. Recursos por escopo; erro de limpeza suprimido
funcao copiarPrimeiraLinha(origem, destino):
    com leitor = abrirLeitura(origem),          // fechado por último-a-abrir-primeiro-a-fechar
        escritor = abrirEscrita(destino):
        escritor.escrever(leitor.lerLinha())
    // Ao sair do bloco, por qualquer caminho:
    //   - escritor e leitor são fechados nesta ordem inversa
    //   - se o corpo falhou, o erro dele é propagado e erros de fechamento ficam anexados como suprimidos
    //   - se o corpo teve sucesso e fechar(escritor) falhou, esse erro é propagado
    //     (o fechamento pode revelar escrita que não foi concluída)

// 2. Garantia forte: preparar sobre rascunho, efetivar com passo sem falha
funcao substituirItens(carrinho, novosItens):
    rascunho = copiar(carrinho.itens)         // pode falhar: carrinho intacto
    para cada item em novosItens:
        validar(item)                         // pode falhar: carrinho intacto
        rascunho.adicionar(item)              // pode falhar: carrinho intacto
    recalcularTotal(rascunho)                 // pode falhar: carrinho intacto
    carrinho.itens, rascunho = rascunho, carrinho.itens   // efetivar: troca sem falha
    // rascunho agora guarda os itens antigos e é descartado no fim do escopo

// 3. Ordem de publicação: configurar antes de publicar
funcao adicionarJogador(liga):
    j = novoJogador()
    j.time = escolherTimeAleatorio()          // se falhar, j é descartado; a liga não mudou
    liga.jogadores.adicionar(j)               // publica por último
    j.time.membros.adicionar(j)               // se isto puder falhar, reordene ou registre desfazimento

// 4. Sem preparar/efetivar possível: desfazimentos registrados
funcao provisionar(spec):
    desfazer = pilha()
    tente:
        a = criarArmazenamento(spec);   desfazer.empilhar(() => removerArmazenamento(a))
        t = criarTabelas(a, spec);      desfazer.empilhar(() => removerTabelas(t))
        criarIndices(t, spec)
        retornar a
    capture erro:
        enquanto desfazer.nao_vazia():
            tente desfazer.desempilhar()()
            capture erroDesfazer: erro.anexarSuprimido(erroDesfazer)   // nunca pula o próximo desfazimento
        relancar erro
```

A pilha em memória do exemplo 4 só cobre falha com o processo vivo e passo com resultado conhecido. O armazenamento e as tabelas sobrevivem ao processo: uma queda no meio, ou um tempo esgotado em `criarArmazenamento`, deixa recurso sem dono. Para recurso externo, registre a intenção antes de criar, marque o recurso com o identificador da operação e tenha rotina que retome ou remova o que ficou sem dono; ou torne cada passo idempotente e reexecute (ver [falha parcial em lote](./11-falha-parcial-em-operacoes-em-lote.md)).

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, Item 9 (preferir try-with-resources a try-finally) — (não aberto: citado por conhecimento consolidado; regra confirmada pela página oficial do tutorial da linguagem listada em Sites/guias) — embasa: regras 4, 5 e 17 (limpeza independente por recurso, erro original preservado, não perder exceção em `finally`).
- Bjarne Stroustrup, *The C++ Programming Language*, Apêndice E "Standard-Library Exception Safety" — (não aberto: o PDF do apêndice em https://www.stroustrup.com/3rd_safe.pdf foi acessado, mas o conteúdo comprimido não pôde ser lido; citado por conhecimento consolidado; confirmado por Abrahams, em Artigos) — embasa: níveis de garantia, aquisição-é-inicialização, atribuição segura.
- Herb Sutter, *Exceptional C++* (itens sobre segurança a exceções) — (não aberto: citado por conhecimento consolidado; confirmado por Abrahams) — embasa: garantia forte por preparar-e-trocar, destruidores que não lançam.

**Artigos/papers**

- David Abrahams, *Exception-Safety in Generic Components* — https://boost.org/doc/libs/1_34_0/more/generic_exception_safety.html — embasa: definições de garantia básica, forte e sem falha; confirmar-ou-reverter; troca como efetivação; destruidores e operações de reversão que não podem falhar.
- Weimer e Necula, *Exceptional Situations and Program Reliability* — (não aberto: o PDF consultado retornou 404; citado por conhecimento consolidado) — embasa: erros em caminhos de erro e vazamentos como defeito frequente; reversão por pilha de compensações.

**Blogs**

- Dan Luu, *Files are hard* — https://danluu.com/file-consistency/ — embasa: renomeação atômica só em operação normal, não em queda; sincronização do arquivo e do diretório pai.
- Raymond Chen, *Cleaner, more elegant, and wrong* — https://devblogs.microsoft.com/oldnewthing/20040422-00/?p=39683 — embasa: estado pela metade após falha entre passos, ordem de passos, "adiar o commit até o dado estar pronto".
- Raymond Chen, *Cleaner, more elegant, and harder to recognize* — https://devblogs.microsoft.com/oldnewthing/20050114-00/?p=36693 — embasa: dificuldade de verificar código com exceções, limpeza em caminhos de erro, ordem de configuração antes de publicar, a posição minoritária da nota.

**Sites/guias de referência**

- C++ Core Guidelines, seção E (Error handling) — https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines — embasa: RAII contra vazamentos (E.6), dono direto não deve lançar (E.13), liberação, troca e destruição não devem falhar (E.16), não capturar tudo em toda função (E.17), ação final só como último recurso (E.19).
- Oracle, *The try-with-resources Statement* (Java Tutorials) — https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html — embasa: fechamento em ordem inversa, vazamento no `finally` manual quando o primeiro `close` falha, exceção do `finally` que oculta a original, exceções suprimidas anexadas ao erro principal.
