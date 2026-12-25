---
assunto: componentes-comuns-de-produto
topico: importacao-em-lote
resumo: "Desenho de importação de dados feita pelo usuário por arquivo ou colagem: sessão de importação, validação em duas fases com simulação, relatório de erros por linha, política parcial ou atômica, chave de correspondência, reexecução idempotente, blocos com progresso e desfazer."
quando_ler: "ao projetar ou revisar uma tela ou API em que o usuário envia planilha, CSV ou texto colado para criar ou atualizar muitos registros de uma vez"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/04-processamento-pos-upload, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/15-exportacao-em-lote, componentes-comuns-de-produto/25-arquitetura-de-backoffice, componentes-comuns-de-produto/27-correcao-manual-de-dados, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Importação em lote feita pelo usuário

## Conceitos

**Importação em lote** é a funcionalidade pela qual um usuário final ou operador envia, de uma vez, um conjunto de registros (arquivo tabular ou texto colado) para o sistema criar ou atualizar entidades de domínio. É um componente de produto, não um pipeline de dados: o usuário está presente, precisa entender o que vai acontecer, corrigir o que estiver errado e, às vezes, desfazer.

Modelo mental: **a importação é uma sessão persistida com máquina de estados, não uma requisição**. O arquivo nunca é gravado direto nas tabelas de domínio. Ele passa por uma área de preparação (staging), é validado sem efeito colateral, o usuário revisa um resultado simulado e só então o commit grava em blocos.

Fluxo canônico:

```
enviar -> detectar formato -> mapear colunas -> validar (simulação)
       -> revisar/corrigir -> confirmar -> aplicar em blocos -> relatório final
                                                   \-> (opcional) desfazer
```

Estados da sessão: `RECEBIDA`, `ANALISADA`, `MAPEADA`, `VALIDADA` (com contagem de linhas ok, com aviso, com erro), `APLICANDO`, `CONCLUIDA`, `CONCLUIDA_COM_ERROS`, `FALHOU`, `CANCELADA`, `DESFEITA`.

Termos:

- **Fase 1 (validação/simulação, dry run)**: calcula, para cada linha, o resultado que a fase 2 produziria (criar, atualizar, sem mudança, rejeitar) sem gravar nada no domínio e sem disparar efeitos.
- **Fase 2 (aplicação/commit)**: grava as linhas aceitas, em blocos, de modo reexecutável.
- **Chave de correspondência**: conjunto de colunas que identifica univocamente a entidade existente (chave natural ou identificador externo). Define se a linha cria ou atualiza.
- **Sucesso parcial**: linhas válidas são gravadas, inválidas são rejeitadas e reportadas. **Tudo ou nada (atômico)**: qualquer erro impede toda a gravação.
- **Efeitos colaterais suprimidos**: notificações, webhooks, gatilhos e recálculos que o fluxo normal de criação dispararia um a um e que, na importação, são adiados, agrupados ou desligados.

O que o formato tabular não resolve sozinho: o formato de texto delimitado não traz tipos, unicidade, codificação garantida nem delimitador garantido. Existe uma especificação informativa descrevendo o que a maioria das implementações faz, mas ela própria admite variações (quebra de linha, presença de cabeçalho, aspas). Portanto o importador **nunca confia na forma do arquivo**: detecta, pergunta e valida.

Este tópico não cobre: integração por arquivo com terceiros em [integracao-e-legado](../integracao-e-legado/); ETL e pipelines em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); validação de forma e semântica como técnica em [erros-e-validacao](../erros-e-validacao/); filas e execução durável em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); contrato de operação longa (202, polling) em [apis-e-contratos](../apis-e-contratos/); codificação de texto em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Upload do arquivo em si: [03-upload-direto-e-retomavel](./03-upload-direto-e-retomavel.md). Processamento posterior ao upload: [04-processamento-pos-upload](./04-processamento-pos-upload.md). Operação inversa: [15-exportacao-em-lote](./15-exportacao-em-lote.md).

### Detecção de formato

Ordem de detecção, do mais barato ao mais incerto:

1. **Tipo declarado e extensão**: dica, nunca prova. Confirme olhando o conteúdo (assinatura de formato binário de planilha versus texto).
2. **Codificação**: procurar marca de ordem de bytes (BOM); se ausente, tentar decodificação estrita em UTF-8; se falhar, ofertar a codificação legada mais provável da região do usuário e **mostrar a prévia** para o usuário confirmar. Decodificar erroneamente não costuma falhar: produz caracteres trocados.
3. **Delimitador**: testar vírgula, ponto e vírgula, tabulação e barra vertical nas primeiras N linhas; escolher o que dá número de colunas constante e maior que 1. O caso silencioso clássico é arquivo com ponto e vírgula lido como vírgula, que vira uma coluna gigante.
4. **Aspas, escape e quebras de linha embutidas**: campo com aspas pode conter delimitador e quebra de linha; um leitor ingênuo por linha quebra registros.
5. **Cabeçalho**: perguntar ou inferir; presença de cabeçalho é decisão do usuário, confirmada na prévia.
6. **Estrutura irregular**: linha de título acima do cabeçalho, cabeçalho em duas linhas, linhas em branco intercaladas, colunas extras, células mescladas (em planilhas). Ofereça "ignorar as primeiras N linhas" e rejeite o resto com mensagem clara.

### Mapeamento de colunas

O arquivo do usuário raramente tem os nomes do esquema do sistema. O mapeamento associa coluna de origem a campo de destino. Boas práticas: sugestão automática por similaridade de nome (e, opcionalmente, de conteúdo), edição manual, marcação de campos obrigatórios não mapeados, opção "ignorar coluna", **mapeamento salvo e reutilizável** para o próximo arquivo do mesmo usuário, e oferta de **modelo de arquivo** para baixar (elimina a maior parte dos problemas antes do envio).

### Dados dentro do arquivo

- **Valores ausentes**: definir quais literais significam nulo (vazio, traço, "N/A") antes da conversão de tipo.
- **Tipos**: converter texto em valor lógico (inteiro, decimal com separador regional, data com formato declarado, booleano com conjunto de literais aceitos) e só então aplicar restrições (obrigatório, tamanho, faixa, enumeração, padrão, unicidade).
- **Datas ambíguas** (dia/mês versus mês/dia) e **números longos** (identificadores com zeros à esquerda, cartões, documentos) exigem formato declarado e tratamento como texto; planilhas convertem silenciosamente para data ou notação científica. Dinheiro e identificadores: ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
- **Normalização** antes de comparar com a chave: aparar espaços, caixa, formato canônico de telefone, e-mail e documentos.

## Regras

1. **DEVE** modelar a importação como entidade persistida (sessão/trabalho) com identificador, dono, estado, contagens, hash do arquivo, mapeamento usado e política escolhida. Porque: sem sessão não há retomada após recarga, progresso, relatório nem desfazer.
2. **DEVE** gravar o arquivo bruto e as linhas parseadas em área de preparação separada do domínio, e só promover ao domínio no commit. Porque: o usuário precisa revisar antes de confiar e o sistema precisa reexecutar sem reler o upload.
3. **DEVE** separar validação (fase 1, sem efeitos) de aplicação (fase 2) e fazer a simulação responder "o que acontecerá linha a linha: criar, atualizar, ignorar ou rejeitar". Porque: erro descoberto depois da gravação custa limpeza; descoberto antes custa só uma correção.
4. **DEVE** validar **todas** as linhas e acumular todos os erros, em vez de parar no primeiro. Porque: o usuário corrige o arquivo uma vez, não N vezes.
5. **DEVE** reportar cada erro com: número da linha do arquivo original (contando o cabeçalho de forma explícita e documentada), nome da coluna de origem, valor recebido, código de erro estável e mensagem acionável ("data deve estar no formato AAAA-MM-DD; recebido 31/02/2026"). Porque: erro sem localização é inacionável.
6. **DEVE** permitir baixar um **arquivo de rejeitados** no mesmo formato do envio, com as linhas inválidas e uma coluna adicional de motivo, pronto para corrigir e reenviar. Porque: fecha o ciclo de correção sem o usuário caçar linhas.
7. **DEVE** exigir confirmação explícita antes do commit, mostrando as contagens da simulação (criar, atualizar, sem mudança, rejeitar) e a política escolhida. Porque: importação em lote altera muitos registros de uma vez e é difícil de reverter.
8. **DEVE** declarar a política de erro (parcial ou atômica) antes do commit, como escolha visível ou regra fixa explicada, e repetir no relatório final o que foi de fato gravado. Porque: ambiguidade sobre "foi ou não foi importado" gera suporte e dados duplicados por reenvio.
9. **DEVE** definir a chave de correspondência por entidade, explícita na tela e na API, com normalização aplicada nos dois lados da comparação e **restrição de unicidade no armazenamento** sobre essa chave. Porque: sem chave não há atualização nem reexecução segura; sem restrição, a corrida entre dois envios cria duplicatas.
10. **DEVE** tratar chaves duplicadas **dentro do próprio arquivo** como erro de linha (ou regra declarada "última vence"), detectado na fase 1. Porque: duas linhas para a mesma entidade no mesmo lote produzem resultado dependente de ordem.
11. **DEVE** escrever por upsert idempotente sobre a chave (inserir se ausente, atualizar se presente, nada se idêntico) e registrar, por linha, o resultado e o identificador da entidade afetada. Porque: reexecutar após falha no meio converge ao mesmo estado final sem duplicar.
12. **DEVE** processar o commit em blocos de tamanho limitado (centenas a poucos milhares de linhas), cada bloco em sua transação, com **ponto de retomada persistido** (último bloco concluído) e execução fora da requisição HTTP. Porque: transação única gigante bloqueia, estoura memória e tempo, e perde tudo numa falha.
13. **DEVE** expor progresso consultável (linhas processadas, total, erros até agora, estado) e permitir reconectar após recarga ou troca de dispositivo. Porque: operação longa sem visibilidade vira reenvio e duplicação. O contrato HTTP de operação longa está em [apis-e-contratos](../apis-e-contratos/); a execução durável em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
14. **DEVE** impor limites explícitos e verificados cedo: tamanho em bytes, número de linhas, número de colunas, tamanho de célula, profundidade de aspas e número de importações simultâneas por conta. Rejeitar com mensagem clara antes de processar. Porque: um arquivo hostil ou acidentalmente enorme esgota memória e fila.
15. **DEVE** autorizar a importação como a mesma operação que o usuário faria manualmente, linha a linha: papéis, escopo de dados e limites do tenant valem para cada linha, nunca só para a tela. Porque: importação é rota clássica de escalada de privilégio. Ver [multi-tenancy](../multi-tenancy/) e [identidade-e-acesso](../identidade-e-acesso/).
16. **DEVE** passar o arquivo como dado não confiável: parser com limites, sem execução de conteúdo, sem resolução de entidades externas em formatos estruturados, sem seguir referências, escape na exibição das células na tela de revisão. Porque: o conteúdo vem do usuário. Ver [seguranca-por-design](../seguranca-por-design/).
17. **DEVE** neutralizar **injeção de fórmula** quando o sistema reexporta dados importados (relatório de erros, exportação): células que começam com `=`, `+`, `-`, `@`, tabulação ou retorno de carro, inclusive variantes de largura total, recebem prefixo seguro dentro de campo entre aspas. Porque: o arquivo de rejeitados e as exportações voltam a ser abertos em planilhas. Atenção: o prefixo altera o dado; aplique só na saída para leitura humana e preserve o valor original no armazenamento.
18. **DEVE** suprimir ou agrupar efeitos colaterais por linha (e-mail, push, webhook, gatilho de recálculo, auditoria detalhada) e emitir, no máximo, um efeito resumido por importação, ou efeitos explícitos escolhidos pelo usuário. Porque: importar 50 mil contatos não pode enviar 50 mil e-mails de boas-vindas nem saturar integrações. Ver [10-arquitetura-de-notificacoes](./10-arquitetura-de-notificacoes.md).
19. **DEVE** manter regras de negócio e invariantes idênticas às do fluxo manual: a importação reutiliza a mesma camada de domínio, apenas com o modo "em lote" para efeitos e desempenho. Porque: caminho paralelo que contorna validação cria dados que o resto do sistema rejeitaria.
20. **DEVE** registrar auditoria da importação (quem, quando, arquivo, hash, política, contagens) e, por linha, o resultado e o identificador afetado. Porque: sustenta suporte, reversão e investigação.
21. **DEVERIA** oferecer correção inline na tela de revisão (editar a célula, revalidar a linha ou o lote) além do download do arquivo de rejeitados. Porque: reduz o ciclo corrigir-e-reenviar.
22. **DEVERIA** agrupar erros por tipo e coluna ("312 linhas: telefone inválido") com contagens por categoria (ok, aviso, erro) e filtro por grupo, mostrando exemplos, em vez de uma lista única de milhares de mensagens. Porque: triagem vira possível.
23. **DEVERIA** distinguir **erro** (linha rejeitada) de **aviso** (linha aceita com ressalva, por exemplo, campo opcional ignorado ou valor truncado). Porque: nem tudo deve bloquear.
24. **DEVERIA** detectar reenvio do mesmo arquivo (hash do conteúdo, mesmo escopo) e avisar antes de criar nova sessão. Porque: duplo clique e reenvio por impaciência são a principal fonte de duplicatas.
25. **DEVERIA** permitir **desfazer** pelo registro de mudanças por linha (ver Decisões). Porque: corrige erro humano em escala.
26. **DEVERIA** oferecer modelo de arquivo baixável gerado a partir do mesmo esquema que a validação usa. Porque: elimina divergência entre documentação e comportamento.
27. **EVITAR** gravar linhas direto nas tabelas de domínio durante o parse. Porque: não há simulação nem reversão.
28. **EVITAR** deduplicar por posição de linha, por nome livre ou por identificador gerado pelo importador. Porque: não é estável entre reenvios.
29. **EVITAR** carregar o arquivo inteiro em memória. Porque: leitura em fluxo mantém memória constante com arquivos grandes.
30. **EVITAR** carregar o código do parser de planilhas de origem remota em tempo de execução; fixe versão e verifique integridade. Porque: o importador é superfície de ataque de cadeia de suprimentos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Linhas são independentes entre si (contatos, produtos, clientes) | **Sucesso parcial**: grava válidas, rejeita inválidas, entrega arquivo de rejeitados | Se linhas dependem umas das outras, ver próxima linha |
| Linhas têm dependência entre si ou o arquivo representa uma unidade lógica (pedido com itens, lançamento contábil balanceado, hierarquia, saldo de abertura) | **Tudo ou nada**: qualquer erro bloqueia a gravação; relatório completo de erros | Considere dividir o arquivo em unidades independentes |
| Arquivo cabe em um volume que a transação suporta com folga (poucos milhares de linhas) e atomicidade é requisito | Uma transação única para a fase 2 | Atomicidade por blocos mais estado "em preparação" invisível, promovido no final (ver nota abaixo) |
| Volume grande (dezenas de milhares ou mais) | Blocos com transação por bloco, retomada persistida, trabalho assíncrono | Síncrono só se o tempo for previsivelmente baixo, com limite de linhas para forçar o caminho assíncrono acima dele |
| Tudo ou nada **e** volume grande | Gravar em tabela de preparação do domínio e **promover** em uma operação final atômica (troca de estado ou de ponteiro) | Se a promoção não for atômica, assuma e comunique sucesso parcial |
| Entidade tem chave natural estável | Chave de correspondência = chave natural normalizada; upsert | Exigir coluna de identificador externo do próprio usuário; sem nenhum dos dois, **só criação**, com detecção de duplicatas por similaridade como aviso |
| Usuário precisa só criar | Modo "somente criar": linha cuja chave existe vira erro ou "ignorada" conforme política | Se só atualizar: "somente atualizar", chave inexistente vira erro |
| Atualização parcial de campos (coluna ausente no arquivo) | Colunas não mapeadas **não alteram** o campo; célula vazia em coluna mapeada: pergunte se limpa o valor ou mantém | Nunca trate ausência como limpar sem escolha explícita |
| Desfazer for requisito | Registrar por linha o estado anterior (ou o fato "criado") e permitir reversão em lote enquanto nada posterior tiver alterado a entidade | Se a reversão exata for impossível ou perigosa, ofereça **compensação** (arquivar/desativar criadas) e avise o que não volta |
| Entidade já foi usada depois da importação (pedido emitido, pagamento, referência de outra) | Bloquear a reversão dessa linha e listar a razão | Reverter o resto, se a política permitir reversão parcial |
| Entrada por colagem de texto | Mesmo pipeline do arquivo, com limite de linhas menor, prévia obrigatória e detecção de delimitador | Para um ou poucos registros, use formulário normal |
| Efeito colateral muda estado de negócio (ativa assinatura, cobra) | Exigir confirmação específica na tela de resumo e executar na fase 2 por ordem controlada | Suprimir por padrão e oferecer "disparar depois" |
| Arquivo contém mais de uma entidade ou relações entre arquivos | Importar na ordem de dependência (pais antes de filhos), uma sessão por entidade, com referências por chave externa | Se for realmente integração recorrente, tratar em [integracao-e-legado](../integracao-e-legado/) |
| Detecção de codificação for incerta | Mostrar prévia com os candidatos e deixar o usuário escolher | Nunca assumir em silêncio |

> Nota (posição minoritária): parte da literatura de dados defende que o lote seja sempre atômico e sua saída substituída inteira (saída derivada de entrada imutável, reexecutável do zero). Em ETL isso é dominante; em importação de produto, com usuário revisando e corrigindo, a prática dominante é validar tudo antes e gravar parcialmente, quando as linhas são independentes. Adote o parcial como padrão para registros independentes e atômico para unidades lógicas.

> Nota (posição minoritária): alguns produtos aplicam a validação linha a linha dentro do commit (sem simulação prévia completa) para economizar uma passada. Só é aceitável com volume pequeno e relatório final claro; para o restante, a simulação separada é o padrão.

### Reexecução segura em detalhe

Três camadas, todas necessárias:

1. **Idempotência de negócio**: upsert por chave de correspondência com restrição de unicidade. Reexecutar um bloco já gravado atualiza para o mesmo valor (ou não muda nada).
2. **Estado da sessão**: cada bloco tem estado (`pendente`, `aplicado`) gravado **na mesma transação** que as linhas do bloco. Retomar = continuar a partir do primeiro bloco pendente.
3. **Proteção contra concorrência e duplo envio**: um único trabalhador por sessão (trava por sessão), hash do arquivo, e idempotência no endpoint de confirmação (chave de idempotência do commit).

Resultado por linha: `criada`, `atualizada`, `sem_mudanca`, `rejeitada`, `ignorada`. Persista o resultado; ele alimenta o relatório, a retomada e o desfazer.

Cuidados:

- Resultado de bloco já gravado não deve ser "recontado" como criado numa retomada: compare com o estado persistido da linha, não com o do domínio.
- Efeitos colaterais não podem ser reemitidos na retomada. Use o resultado por linha como marcador de "efeito já emitido".
- Se o domínio mudou entre a simulação e o commit (outra pessoa editou ou criou a entidade), **revalide no commit**: a simulação é uma previsão, não um contrato. Trate conflito como erro de linha com motivo "alterado depois da simulação" ou aplique regra declarada.
- Atualizações com concorrência otimista (versão): decida se a importação sobrescreve ou se conflita; documente.

### Desfazer em detalhe

Desfazer é viável apenas se projetado desde o início:

- Grave, por linha criada ou atualizada, a **imagem anterior** (campos alterados) ou a marca "criada nesta importação", com o identificador da sessão.
- Janela de reversão limitada (dias) com retenção do registro de mudanças.
- Reversão como **nova operação** com sua própria sessão, estados, relatório e auditoria, nunca como remoção silenciosa de histórico.
- Criadas: remover ou arquivar (conforme a política de ciclo de vida, ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)). Atualizadas: restaurar a imagem anterior **só se o campo ainda tem o valor escrito pela importação** (comparação de versão); senão, marcar conflito e deixar para o operador. Ver também [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md).
- Efeitos externos já emitidos (mensagens enviadas, integrações) **não são desfeitos**: informe isso antes de confirmar a importação e na tela de desfazer.
- Alternativa mais barata: **versão publicada**: importar para estado "rascunho/preparado" e promover; desfazer = não promover. Funciona quando o domínio tem estado de publicação.

## Checklist

**Ao planejar**

- [ ] Entidades importáveis e, para cada uma, chave de correspondência, campos obrigatórios e campos atualizáveis definidos.
- [ ] Política parcial versus atômica decidida por entidade e justificada pela dependência entre linhas.
- [ ] Modo criar, atualizar ou ambos definido; comportamento de célula vazia definido.
- [ ] Limites de bytes, linhas, colunas, tamanho de célula e concorrência por conta definidos e mostrados ao usuário.
- [ ] Modelo de arquivo baixável gerado do esquema de validação.
- [ ] Máquina de estados da sessão, tabela de preparação e registro por linha (resultado, entidade afetada, imagem anterior) desenhados.
- [ ] Execução da fase 2 assíncrona, em blocos, com retomada, trava por sessão e idempotência no commit.
- [ ] Efeitos colaterais listados, com decisão por efeito: suprimir, agrupar ou executar.
- [ ] Autorização por linha e limites do tenant definidos.
- [ ] Detecção de codificação, delimitador e cabeçalho com prévia de confirmação.
- [ ] Estratégia de desfazer decidida (reversão, compensação ou rascunho/promoção) e janela de retenção definida.
- [ ] Formato dos erros (linha, coluna, valor, código, mensagem) e do arquivo de rejeitados definidos.
- [ ] Mitigação de injeção de fórmula na saída definida.
- [ ] Auditoria e retenção do arquivo original (e política de dados pessoais do arquivo, ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)) definidas.

**Ao revisar**

- [ ] Nenhuma linha chega às tabelas de domínio antes do commit confirmado.
- [ ] A fase 1 não tem efeitos: nem notificações, nem gatilhos, nem contadores.
- [ ] O importador usa a mesma camada de domínio e as mesmas regras do fluxo manual.
- [ ] Todas as linhas são validadas; erros acumulados; localização exata de cada erro.
- [ ] Duplicatas dentro do arquivo e contra o sistema são detectadas na simulação.
- [ ] Existe restrição de unicidade no armazenamento sobre a chave de correspondência.
- [ ] Matar o processo no meio de um bloco e retomar converge ao mesmo estado, sem duplicar nem reemitir efeitos (há teste para isso).
- [ ] Enviar o mesmo arquivo duas vezes resulta em "sem mudança" ou aviso, não em duplicatas.
- [ ] Dois commits concorrentes da mesma sessão não executam em paralelo.
- [ ] Datas, decimais, zeros à esquerda e números longos tratados com formato declarado; codificação conferida em prévia.
- [ ] Limites aplicados antes do trabalho pesado; leitura em fluxo, sem carregar tudo em memória.
- [ ] Células exibidas com escape; células reexportadas neutralizadas contra fórmulas.
- [ ] Relatório final bate com o que foi gravado (contagens por resultado) e é consultável depois.
- [ ] Desfazer testado, incluindo entidade alterada depois e efeitos externos já emitidos.
- [ ] Usuário sem permissão para uma entidade ou escopo não consegue importá-la por arquivo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Endpoint único "envia arquivo e grava" que devolve 200 ao terminar ou estoura timeout | Sessão com estados, fase 1 e fase 2 separadas, execução assíncrona com progresso |
| Para no primeiro erro e mostra uma única mensagem | Validar todas as linhas e acumular erros |
| Mensagem de erro sem linha, coluna ou valor ("arquivo inválido") | Estrutura linha, coluna, valor recebido, código e mensagem acionável |
| Relatório mostra "importado com sucesso" enquanto parte foi rejeitada | Relatório com contagens por resultado e arquivo de rejeitados |
| Usuário reenvia o arquivo após falha e surgem registros duplicados | Chave de correspondência, upsert idempotente, restrição de unicidade, detecção de arquivo repetido |
| Duplicatas por corrida entre dois envios simultâneos | Restrição de unicidade no armazenamento e trava por sessão |
| Importar 10 mil contatos dispara 10 mil e-mails de boas-vindas | Suprimir efeitos por linha; efeito agregado ou opcional explícito |
| Gatilhos e recálculos rodam linha a linha e a importação leva horas | Modo em lote: adiar recálculo e executá-lo uma vez ao final do bloco ou da importação |
| Transação única para 500 mil linhas que bloqueia tabelas e perde tudo ao falhar | Blocos com transação por bloco e retomada |
| Falha no meio e ninguém sabe o que foi gravado | Estado por bloco e por linha gravado transacionalmente |
| Coluna gigante única, caracteres trocados, datas invertidas sem aviso | Detecção de delimitador e codificação com prévia; formato de data declarado |
| Zero à esquerda sumiu, número longo virou notação científica | Tratar identificadores como texto; avisar sobre planilhas que convertem; validar formato |
| Célula vazia apaga valor existente sem o usuário saber | Colunas não mapeadas não alteram; vazio com escolha explícita |
| Importação contorna validações ou regras que a tela de cadastro tem | Reutilizar a camada de domínio |
| Usuário comum importa entidades que não poderia criar manualmente | Autorizar por linha com o mesmo escopo do fluxo manual |
| Arquivo de rejeitados ou exportação abre fórmula em planilha | Neutralizar caracteres iniciais perigosos na saída |
| Importação não tem janela de desfazer e erro humano exige script de suporte | Registro de mudanças por linha, reversão como operação auditada, ou rascunho/promoção |
| Arquivo inteiro carregado em memória e processo morre com arquivo grande | Leitura em fluxo e limites de tamanho |
| Simulação diz "ok" e o commit falha por conflito novo | Revalidar no commit; tratar divergência como erro de linha |
| Progresso só existe em memória da aba | Estado persistido no servidor, consultável por reconexão |

## Exemplo agnóstico

Esquema neutro da sessão e de suas linhas:

```
importacao(
  id, tenant_id, usuario_id, entidade, estado,
  arquivo_ref, arquivo_hash, codificacao, delimitador, tem_cabecalho,
  mapeamento_json, politica,            -- PARCIAL | ATOMICA
  modo,                                 -- CRIAR | ATUALIZAR | AMBOS
  total_linhas, linhas_ok, linhas_aviso, linhas_erro,
  bloco_atual, criada_em, concluida_em,
  trava_dono, trava_ate                 -- posse com validade, renovada a cada bloco
)
importacao_linha(
  importacao_id, numero_linha,          -- linha no arquivo original
  chave_normalizada,                    -- chave de correspondência
  dados_json, resultado_previsto,       -- CRIAR|ATUALIZAR|SEM_MUDANCA|REJEITAR
  versao_vista,                         -- versão do registro lido na simulação; nula se não existia
  resultado_final, entidade_id,
  imagem_anterior_json, versao_aplicada,
  erros_json                            -- [{coluna, valor, codigo, mensagem}]
)
unique(entidade, tenant_id, chave_normalizada)   -- no domínio
unique(importacao_id, numero_linha)              -- no arquivo
index(importacao_id, chave_normalizada)          -- não único: a linha repetida é gravada com o erro
```

Fase 1 (simulação, sem efeitos):

```
funcao validar(importacao):
  ler arquivo em fluxo, decodificar, separar por delimitador confirmado
  para cada linha L:
    v = converter_tipos(L, mapeamento, formatos_declarados)
    erros = aplicar_restricoes(v) + autorizar(usuario, v)
    k = normalizar_chave(v)
    se k ja_vista_no_arquivo: erros += "chave duplicada no arquivo"
    existente = buscar_por_chave(tenant, k)
    previsto = se erros: REJEITAR
               senao se existente == nulo: CRIAR (se modo permite) senao REJEITAR
               senao se igual(existente, v): SEM_MUDANCA
               senao: ATUALIZAR (se modo permite) senao REJEITAR
    gravar importacao_linha(L, k, v, previsto, erros, versao_vista = existente.versao)
  atualizar contagens; estado = VALIDADA
  se politica == ATOMICA e linhas_erro > 0: marcar "bloqueada"
```

Fase 2 (commit idempotente, retomável, em blocos):

```
funcao aplicar(importacao):                       -- chamada com chave de idempotência
  se politica == ATOMICA e linhas_erro > 0: recusar
  adquirir ou assumir trava vencida (trava_dono = eu, trava_ate = agora + prazo) ou sair
  estado = APLICANDO
  se politica == ATOMICA: aplicar_tudo_ou_nada(importacao); retornar
  enquanto existir bloco pendente B (ordenado por numero_linha, tamanho N):
    transacao:
      exigir trava_dono == eu; renovar trava_ate            -- quem perdeu a posse não grava
      para cada linha em B com previsto != REJEITAR e resultado_final == nulo:
        atual = buscar_por_chave(tenant, linha.chave)       -- revalida
        se atual.versao != linha.versao_vista: resultado_final = REJEITAR("alterado depois da simulação"); continuar
        imagem_anterior = estado_relevante(atual)
        entidade = upsert(chave, linha.dados, em_modo_lote = verdadeiro)  -- sem notificações nem gatilhos por linha
        gravar linha.resultado_final, entidade_id, imagem_anterior, versao_aplicada
      marcar bloco B como aplicado
    publicar progresso
  concluir(importacao)

funcao aplicar_tudo_ou_nada(importacao):          -- importacao_linha é a área de preparação
  transacao única:
    exigir trava_dono == eu
    para cada linha: revalidar e gravar como acima
      se qualquer linha for rejeitada: desfazer tudo; estado = VALIDADA, com o erro; retornar
    concluir(importacao)
  -- volume que não cabe em uma transação: preparar uma versão inteira ao lado e promovê-la em uma só troca

funcao concluir(importacao):
  transacao:
    exigir trava_dono == eu
    estado = CONCLUIDA ou CONCLUIDA_COM_ERROS; liberar trava
    gravar na caixa de saída o evento "importacao_concluida"   -- dele saem o resumo e os efeitos agregados
```

Relatório de erros (linha por rejeição), pronto para corrigir e reenviar:

```
linha | coluna    | valor recebido | codigo            | mensagem
  14  | data_nasc | 31/02/2026     | DATA_INVALIDA     | Data inexistente. Use AAAA-MM-DD.
  27  | email     | joao@@x.com    | EMAIL_INVALIDO    | Formato de e-mail inválido.
  41  | codigo    | A-100          | CHAVE_DUPLICADA   | Mesmo código da linha 12.
```

Desfazer:

```
funcao desfazer(importacao):
  exigir permissão e janela_valida(importacao)
  nova sessão tipo REVERSAO ligada à original
  para cada linha com resultado_final em (CRIADA, ATUALIZADA), em blocos:
    se CRIADA: se entidade_usada_depois(entidade): conflito(linha) senao arquivar(entidade)
    se ATUALIZADA: se campo == versao_aplicada: restaurar(imagem_anterior) senao conflito(linha)
  relatório: revertidas, conflitos, e aviso "efeitos externos já emitidos não foram desfeitos"
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 10 (processamento em lote: entrada imutável, saída derivada, tolerância a falhas por reexecução, idempotência) — https://dataintensive.net/ — embasa: princípio de reexecução idempotente e de saída derivada de entrada que não muda. (não aberto: citado por conhecimento consolidado; a página aberta descreve o livro, mas não traz o texto do capítulo 10; a regra de reexecução idempotente está confirmada também pelo artigo de importação idempotente abaixo)

**Artigos/papers**

- IETF, RFC 4180, *Common Format and MIME Type for CSV Files* — https://www.rfc-editor.org/rfc/rfc4180 — embasa: regras de aspas, quebra de linha, cabeçalho, número fixo de campos por linha, tipo MIME e o caráter informativo e não normativo do formato (base da regra de nunca confiar na forma do arquivo).
- Autor do perfil hammadxcm, *Designing idempotent bulk import pipelines* (dev.to) — https://dev.to/hammadxcm/designing-idempotent-bulk-import-pipelines-e164-vin-and-the-rest-1man — embasa: chave natural normalizada, upsert, reexecução convergente, blocos com transação por bloco, política parcial para linhas independentes e atômica para dependentes, arquivo de rejeitados.

**Blogs**

- mfyz.com, *Designing scalable CSV importers: what a good importer should do* — https://mfyz.com/designing-scalable-csv-importers-what-a-good-importer-should-do/ — embasa: fluxo staging, preview, validação, correção, revalidação e commit; sessão persistida e retomável; agrupamento de erros por tipo; mapeamento reutilizável.
- Dromo, *Ultimate guide to CSV imports* — https://dromo.io/blog/ultimate-guide-to-csv-imports — embasa: erros comuns (codificação e delimitador errados sem falha visível, datas ambíguas, números longos convertidos, estrutura irregular, validação só após gravar), mapeamento de colunas, modelo de arquivo e crescimento de custo com o tamanho.

**Sites/guias de referência**

- OWASP Community, *CSV Injection* — https://community.owasp.org/attacks/CSV_Injection — embasa: caracteres iniciais perigosos, mitigação por prefixo e aspas, e a ressalva de que a neutralização altera o dado e não é universal.
- Frictionless Data, *Table Schema* — https://specs.frictionlessdata.io/table-schema/ — embasa: esquema declarativo de campos, tipos, restrições (obrigatório, único, faixa, enumeração, padrão), valores ausentes aplicados antes da conversão e chave primária.
- W3C, *CSV on the Web: A Primer* — https://www.w3.org/TR/tabular-data-primer/ — embasa: limitações do formato (sem tipos nem unicidade, cabeçalho como anotação) e metadados que descrevem colunas, tipos, obrigatoriedade e chaves.
