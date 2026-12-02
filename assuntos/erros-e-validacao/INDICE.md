---
assunto: "erros-e-validacao"
resumo: "Como classificar, sinalizar, propagar, tratar, registrar e comunicar erros, e como validar entradas em camadas: fail fast, tipos de erro, nulos, falha parcial, parsing na fronteira, regras de negócio, mensagens e verificação dos caminhos de erro."
quando_ler: "Ao projetar ou revisar tratamento de erros, contrato de erro de uma API ou módulo, validação de entrada em qualquer camada, mensagens de erro, registro de falhas, operações em lote ou código assíncrono que pode falhar; ao investigar falha engolida, validação duplicada ou inconsistente, ou vazamento de detalhe interno."
---

# Erros e validação: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo em pseudocódigo.

## Regras-núcleo

1. DEVE classificar toda condição anormal em defeito de programação, falha esperada do ambiente ou entrada inválida antes de decidir o tratamento, porque cada origem pede resposta oposta: defeito aborta, falha esperada recupera ou repete, entrada inválida é resultado normal sem alerta. Ver [01](01-fundamentos-de-erros-e-validacao.md), [02](02-taxonomia-de-erros.md).
2. DEVE tratar defeito (invariante ou contrato violado) como não recuperável no ponto de ocorrência: detectar cedo, abortar a menor unidade isolável e registrar diagnóstico completo; EVITAR capturar para seguir, porque continuar com estado corrompido espalha o dano e esconde a causa. Ver [03](03-fail-fast-assercoes-e-programacao-defensiva.md), [08](08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).
3. DEVE separar validação de entrada externa (erro esperado, devolvido ao chamador), pré-condição (contrato) e asserção (invariante interno impossível); EVITAR asserção para entrada externa, porque asserção sinaliza bug, não dado ruim. Ver [03](03-fail-fast-assercoes-e-programacao-defensiva.md), [12](12-fundamentos-de-validacao-e-camadas.md).
4. DEVE escolher o mecanismo de sinalização por tipo de erro e fronteira: erro de domínio esperado na assinatura (tipo resultado), falha técnica como exceção até o tratador de fronteira, defeito como aborto; um mecanismo primário por camada, porque mecanismos misturados geram erro ignorado e conversões frágeis. Ver [04](04-mecanismos-de-sinalizacao-de-erros.md).
5. DEVE representar ausência de valor no tipo, devolver coleção vazia (nunca nulo) e nunca mapear falha de infraestrutura para "ausente", porque nulo implícito é fonte recorrente de falha longe da causa e esconde erro real. Ver [05](05-ausencia-de-valor-e-nulos.md).
6. DEVE separar código estável legível por máquina da mensagem, criar identidade de erro só quando existe reação distinta do chamador e evoluir só por adição, porque decidir por texto ou reaproveitar código quebra consumidores. Ver [06](06-design-de-tipos-e-codigos-de-erro.md).
7. DEVE traduzir o erro para o vocabulário da camada na fronteira, sempre encadeando a causa original, e tratar cada erro uma única vez (registrar ou propagar, nunca os dois), porque erro vazado acopla camadas e registro duplicado polui o diagnóstico. Ver [07](07-propagacao-traducao-e-contexto-entre-camadas.md), [20](20-registro-e-agregacao-de-erros.md).
8. DEVE tratar só onde há decisão a tomar, escolhendo explicitamente uma opção (recuperar, valor padrão, compensar, traduzir, propagar, abortar); NUNCA engolir erro nem deixar captura vazia ou de tipo-raiz fora do limite da unidade de trabalho, porque 92% das falhas catastróficas estudadas vieram de tratamento incorreto de erros já sinalizados. Ver [08](08-pontos-de-tratamento-e-estrategias-de-recuperacao.md), [23](23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao.md).
9. DEVE ligar cada recurso a um escopo que o libere sozinho e declarar a garantia de falha de cada operação que muta estado (básica, forte, sem falha), preservando o erro original quando a limpeza também falha, porque vazamento e estado pela metade surgem só nos caminhos de erro. Ver [09](09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md).
10. DEVE dar a toda tarefa em segundo plano um dono que observe o erro, tratar cancelamento e prazo como categorias próprias e não descartar falhas simultâneas, porque erro não observado é erro perdido. Ver [10](10-erros-em-codigo-assincrono-e-concorrente.md).
11. DEVE decidir e documentar a semântica do lote (atômica, parcial, por grupo), devolver resultado por item correlacionado e só reexecutar o que falhou se a operação for idempotente, porque sucesso parcial sem relato por item perde dados em silêncio. Ver [11](11-falha-parcial-em-operacoes-em-lote.md).
12. DEVE validar do nível mais barato ao mais caro (origem, tamanho, léxico, sintaxe, semântica, estado), sempre no componente dono do dado, e parsear na fronteira para tipos que carregam a prova da validade, concluindo toda a análise antes de qualquer efeito, porque validar e seguir com o dado bruto obriga a revalidar e permite estado inválido. Ver [12](12-fundamentos-de-validacao-e-camadas.md), [13](13-validacao-de-forma-e-parsing-na-fronteira.md).
13. DEVERIA rejeitar com erro claro em vez de corrigir em silêncio, normalizar de forma determinística antes de validar e comparar, e tratar tolerância como compromisso temporário com plano de remoção, porque tolerância vira contrato implícito. Ver [14](14-rigor-tolerancia-e-normalizacao-de-entrada.md).
14. DEVE garantir regra que depende de estado compartilhado de forma atômica na efetivação (a checagem prévia serve só para mensagem), repetir invariantes estáveis no armazenamento e acumular erros independentes com caminho e código estáveis, porque a janela verificar-e-agir permite violação por concorrência. Ver [15](15-validacao-semantica-e-regras-de-negocio.md), [16](16-acumulacao-e-relato-de-erros-de-validacao.md), [17](17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md).
15. DEVE tratar configuração, respostas de dependências, mensagens de fila e dados armazenados como entrada não confiável, validando a configuração na partida com falha imediata, porque erros latentes só aparecem durante a falha. Ver [18](18-validacao-de-entradas-que-nao-sao-requisicoes.md).
16. DEVE escrever cada mensagem para uma audiência, devolver ao cliente resposta genérica com identificador de correlação opaco e guardar o detalhe só no registro interno, porque pilha, consulta, caminho e dados pessoais na resposta vazam estrutura e informação. Ver [19](19-mensagens-de-erro-por-audiencia.md).
17. DEVERIA eliminar casos de erro por design (redefinir a operação, tornar estados inválidos irrepresentáveis) antes de tratá-los, e DEVE exercitar cada tratador com falha injetada, porque o erro que não existe não precisa de tratamento e o tratador não testado falha na hora em que importa. Ver [21](21-reducao-de-casos-de-erro-por-design.md), [22](22-verificacao-dos-caminhos-de-erro.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de erros e validação](01-fundamentos-de-erros-e-validacao.md) | Falta, erro e falha; as três origens; custo do caminho de erro; propriedades do bom tratamento | Começar o assunto, definir política de erros do projeto |
| 02 | [Taxonomia de erros](02-taxonomia-de-erros.md) | Eixos de classificação, categorias práticas, retentabilidade, taxonomia interna x externa | Definir categorias de erro, decidir o que é retentável |
| 03 | [Fail fast, asserções e programação defensiva](03-fail-fast-assercoes-e-programacao-defensiva.md) | Asserção x validação x pré-condição, abandono, defensiva x ofensiva | Decidir entre abortar e tolerar, usar asserções |
| 04 | [Mecanismos de sinalização de erros](04-mecanismos-de-sinalizacao-de-erros.md) | Exceções, tipos resultado, códigos de retorno, composição, convivência | Escolher como uma API ou camada sinaliza falha |
| 05 | [Ausência de valor e nulos](05-ausencia-de-valor-e-nulos.md) | Nulo, tipo opcional, objeto nulo, estados de ausência, coleção vazia | Modelar "não encontrado", campos opcionais, retorno vazio |
| 06 | [Design de tipos, hierarquias e códigos de erro](06-design-de-tipos-e-codigos-de-erro.md) | Granularidade, categoria + código, dados estruturados, causa, evolução | Definir o contrato de erro de módulo ou API |
| 07 | [Propagação, tradução e contexto entre camadas](07-propagacao-traducao-e-contexto-entre-camadas.md) | Embrulhar x traduzir, causa encadeada, vazamento de abstração, mapa na borda | Erro que cruza camadas ou dependências |
| 08 | [Pontos de tratamento e estratégias de recuperação](08-pontos-de-tratamento-e-estrategias-de-recuperacao.md) | Onde tratar, seis opções, tratador global, supervisão, garantias, encerrar o processo | Decidir onde capturar e o que fazer com o erro |
| 09 | [Limpeza de recursos e garantias de segurança](09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md) | Liberação por escopo, erro suprimido, níveis de garantia, preparar-depois-efetivar | Operação que adquire recurso ou muta estado em etapas |
| 10 | [Erros em código assíncrono e concorrente](10-erros-em-codigo-assincrono-e-concorrente.md) | Erro não observado, escopo estruturado, cancelamento, erro composto, fan-out | Tarefas em segundo plano, paralelismo, cancelamento |
| 11 | [Falha parcial em operações em lote](11-falha-parcial-em-operacoes-em-lote.md) | Semântica do lote, resultado por item, limiar de aborto, reexecução seletiva | Importação, API em lote, processamento de N itens |
| 12 | [Fundamentos de validação e camadas](12-fundamentos-de-validacao-e-camadas.md) | Seis níveis, responsabilidade por camada, fronteiras de confiança, revalidação | Decidir onde e em que ordem validar |
| 13 | [Validação de forma e parsing na fronteira](13-validacao-de-forma-e-parsing-na-fronteira.md) | Parsear em vez de validar, tipos confiáveis, schema, limites de tamanho | Desenhar a borda que recebe dados externos |
| 14 | [Rigor, tolerância e normalização de entrada](14-rigor-tolerancia-e-normalizacao-de-entrada.md) | Princípio da robustez e crítica, campos desconhecidos, coerção, leitor tolerante | Decidir rejeitar ou aceitar, normalizar antes de comparar |
| 15 | [Validação semântica e regras de negócio](15-validacao-semantica-e-regras-de-negocio.md) | Regra por dependência, verificar-e-agir, serviço externo lento, tabela de transições | Regra que depende de estado, concorrência ou outro serviço |
| 16 | [Acumulação e relato de erros de validação](16-acumulacao-e-relato-de-erros-de-validacao.md) | Fail fast x acumular, notificação, estrutura do erro, avisos, limite | Formulário ou API que devolve vários erros de uma vez |
| 17 | [Consistência de regras entre cliente, servidor e armazenamento](17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md) | Papel de cada camada, fonte única, divergência de versões, endurecer regra sobre legado | Regra repetida em várias camadas, mudança de regra com dados existentes |
| 18 | [Validação de entradas que não são requisições](18-validacao-de-entradas-que-nao-sao-requisicoes.md) | Configuração, respostas de dependências, mensagens, arquivos, dados armazenados | Partida do serviço, consumidor de fila, integração externa |
| 19 | [Mensagens de erro por audiência](19-mensagens-de-erro-por-audiencia.md) | Três audiências, correlação, o que nunca expor, mensagens traduzíveis | Escrever ou revisar mensagens e respostas de erro |
| 20 | [Registro e agregação de erros](20-registro-e-agregacao-de-erros.md) | Registro único, severidade, contexto, dados sensíveis, assinatura de agrupamento, alerta | Definir política de log e alerta de erros |
| 21 | [Redução de casos de erro por design](21-reducao-de-casos-de-erro-por-design.md) | Redefinir, mascarar, agregar, tipos que impedem estados inválidos | Simplificar uma interface cheia de casos de erro |
| 22 | [Verificação dos caminhos de erro](22-verificacao-dos-caminhos-de-erro.md) | Injeção de falhas, matriz de falhas, classes e fronteiras, análise estática | Planejar testes e revisão dos caminhos de erro |
| 23 | [Antipadrões e critérios de escolha](23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao.md) | Roteiro de decisão, 17 antipadrões, convenções de equipe | Revisão de código, fechar desenho, convenções do time |

## Ordem de leitura sugerida

- Sistema novo: 01, 02, 04, 12, 13, 19, 20, 23.
- Definir contrato de erro de uma API ou módulo: 02, 06, 07, 19, 16.
- Revisão de código com erros engolidos ou capturas genéricas: 08, 23, 07, 20, 22.
- Validação de entrada (formulário, API, importação): 12, 13, 14, 15, 16, 17.
- Operação em lote ou importação: 11, 16, 10, 06.
- Código assíncrono ou concorrente que falha em silêncio: 10, 08, 09.
- Serviço que consome fila, configuração ou integração externa: 18, 14, 08, 20.
- Falha em produção sem diagnóstico ou alertas ruidosos: 20, 07, 19, 22.
- Tipo de erro ou valor nulo causando bugs: 05, 21, 04, 03.
- Planejar testes de falha: 22, 08, 09, 11.

## Bibliografia essencial

Fontes mais citadas entre os tópicos. Várias foram lidas em resumo ou parcialmente; os tópicos registram a ressalva em Referências.

- Joe Duffy, "The Error Model": https://joeduffyblog.com/2016/02/07/the-error-model/ (bug x erro recuperável, abandono, contratos).
- Yuan et al., "Simple Testing Can Prevent Most Critical Failures" (OSDI 2014): https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan; resumo em https://blog.acolyer.org/2016/10/06/simple-testing-can-prevent-most-critical-failures/ (92% das falhas catastróficas por tratamento incorreto de erros).
- John Ousterhout, "A Philosophy of Software Design", cap. 10 (resumo): https://lamb.github.io/a-philosophy-of-software-design/define-errors-out-of-existence.html
- Joshua Bloch, "Effective Java", cap. 10 (resumo por item): https://madplay.github.io/en/effectivejava-chapter10-exceptions
- Alexis King, "Parse, don't validate": https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
- Eric Lippert, "Vexing exceptions": https://ericlippert.com/2008/09/10/vexing-exceptions/
- Jim Shore, "Fail Fast": https://martinfowler.com/ieeeSoftware/failFast.pdf
- Armstrong, tese sobre sistemas tolerantes a falhas: https://erlang.org/download/armstrong_thesis_2003.pdf
- Bergh Johnsson, Deogun e Sawano, "Secure by Design" (prévia): https://www.manning.com/preview/secure-by-design/chapter-4
- OWASP, Error Handling Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html
- OWASP, Input Validation Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- Google AIP-193, modelo de erros: https://google.aip.dev/193
- Microsoft Learn, boas práticas para exceções: https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions
- RFC 9413, manutenção da robustez: https://www.rfc-editor.org/rfc/rfc9413.html
- RFC 9457, detalhes de problema em APIs HTTP: https://www.rfc-editor.org/rfc/rfc9457.html
- Candea e Fox, "Crash-Only Software": https://www.usenix.org/legacy/events/hotos03/tech/full_papers/candea/candea.pdf
- Avizienis et al., taxonomia de dependabilidade (só resumo): https://drum.lib.umd.edu/handle/1903/6459
- Dave Cheney, "Don't just check errors, handle them gracefully": https://dave.cheney.net/2016/04/27/dont-just-check-errors-handle-them-gracefully
- Beyer et al., "Site Reliability Engineering", capítulos de monitoramento e integridade de dados: https://sre.google/sre-book/monitoring-distributed-systems/
