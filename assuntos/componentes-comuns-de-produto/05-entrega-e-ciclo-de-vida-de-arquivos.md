---
assunto: componentes-comuns-de-produto
topico: entrega-e-ciclo-de-vida-de-arquivos
resumo: "Como servir arquivos privados e públicos sem virar proxy de bytes (URL assinada, faixas, cabeçalhos, origem separada) e como gerir o ciclo de vida do objeto (classes por temperatura, expiração, exclusão em cascata, contabilização por conta)."
quando_ler: "ao projetar download, pré-visualização ou compartilhamento de arquivos de usuário, ao definir políticas de transição/expiração de objetos ou ao implementar exclusão de entidade com anexos e relatório de uso de armazenamento"
relacionados: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/04-processamento-pos-upload, escalabilidade-e-performance, ciclo-de-vida-dos-dados, custo-e-eficiencia, seguranca-por-design, multi-tenancy]
---
# Entrega, download e ciclo de vida de arquivos

## Conceitos

**Dois problemas, um objeto.** Entrega é o caminho de leitura: levar bytes do armazenamento de objetos ao cliente com a autorização correta e os cabeçalhos corretos. Ciclo de vida é o que acontece com o objeto ao longo do tempo: em que classe de armazenamento ele fica, quando expira, quando sai junto com a entidade dona e quanto ele pesa na conta do cliente. O modelo de objeto e metadados está em [02](./02-armazenamento-de-arquivos-e-metadados.md); o caminho de escrita, em [03](./03-upload-direto-e-retomavel.md); derivados (miniaturas, transcodificações), em [04](./04-processamento-pos-upload.md).

**Aplicação como plano de controle, armazenamento como plano de dados.** A aplicação decide *quem pode ler o quê* (autorização, auditoria, regras de negócio). O armazenamento de objetos (ou a camada de borda à frente dele) move os bytes. Se a aplicação lê o objeto e o reescreve na resposta HTTP, ela vira proxy de bytes: consome largura de banda, conexões e memória proporcionais ao tamanho dos arquivos, e escala pelo pior caso (arquivos grandes e clientes lentos).

**Duas formas de autorizar a leitura.**

- *Autorização por requisição (proxy ou borda autenticada):* cada GET passa por um componente que valida sessão/permissão antes de liberar os bytes. Revogação é imediata; custo é o componente no caminho dos bytes. A variante barata é uma borda (função na rede de distribuição) que valida credencial e assina a chamada ao armazenamento, sem bufferizar o corpo.
- *URL assinada (capacidade com prazo):* a aplicação autoriza uma vez, gera uma URL que embute método, recurso, expiração e assinatura criptográfica; o armazenamento valida a assinatura localmente. É um *bearer token*: quem possuir a URL lê o objeto até ela expirar. O armazenamento verifica a expiração no momento da requisição: um download já iniciado continua após o vencimento, mas a retomada depois do vencimento falha. A URL também morre quando a credencial que a assinou é revogada ou expira, mesmo com prazo declarado maior.

**Faixas (range requests).** O cliente pede só um intervalo de bytes (`Range: bytes=a-b`); o servidor responde `206 Partial Content` com `Content-Range` (e `Content-Length` do trecho), ou `416` quando nenhum intervalo é satisfazível (com `Content-Range: bytes */<tamanho>`). `Accept-Ranges: bytes` anuncia suporte. `If-Range` com validador forte (ETag ou data) faz a retomada condicional: se o objeto mudou, o servidor devolve `200` com o corpo inteiro em vez de um trecho que se colaria a bytes de outra versão. O servidor pode ignorar `Range` e responder `200`; o cliente precisa tolerar isso. Múltiplas faixas geram `multipart/byteranges`; faixas sobrepostas ou muito numerosas são vetor de negação de serviço e o servidor pode coalescê-las ou recusá-las.

**Cabeçalhos que governam o navegador.** `Content-Type` diz o que o conteúdo é; `X-Content-Type-Options: nosniff` impede o navegador de adivinhar outro tipo; `Content-Disposition` escolhe `inline` (exibir) ou `attachment` (baixar) e sugere nome de arquivo. O nome tem duas formas: `filename` (limitado a ASCII/ISO-8859-1) e `filename*` (codificação UTF-8 com percent-encoding). Se ambos existem, clientes modernos preferem `filename*`. O nome é conselho, nunca autoridade.

**Conteúdo de usuário é código não confiável.** Um HTML, SVG ou PDF enviado por um usuário e servido na mesma origem (esquema + host + porta) da aplicação executa com os privilégios dessa origem: lê cookies não protegidos, chama a API como a vítima. Duas defesas se somam: (1) *conteúdo inativo* (imagens raster, binários) servido com tipo conhecido, `nosniff` e `attachment`; (2) *conteúdo ativo* (HTML, SVG) servido de um domínio de sandbox separado (site distinto, sem cookies da aplicação), ou com política de segurança de conteúdo que o isola. Origem separada também separa cookies: a autorização no domínio de conteúdo passa a ser por capacidade (URL assinada), não por sessão.

**Transformação na entrega.** Redimensionar, recortar, converter formato ou aplicar marca d'água na hora do pedido (parâmetros na URL) em vez de gerar todos os derivados no upload. Exige: lista fechada de transformações permitidas, assinatura que cubra os parâmetros e cache do resultado. Tratar derivados gerados em lote no upload está em [04](./04-processamento-pos-upload.md). Cache e rede de distribuição são tema de [escalabilidade-e-performance](../escalabilidade-e-performance/).

**Classes de armazenamento por temperatura.** Provedores de armazenamento de objetos oferecem classes que trocam preço de armazenar por preço e latência de acessar:

| Temperatura | Característica típica | Acesso |
|---|---|---|
| Quente | Maior custo por GB, sem taxa de leitura | Milissegundos |
| Morna (acesso infrequente) | Menor custo por GB, taxa por GB lido, duração mínima de armazenamento (ordem de 30 dias), tamanho mínimo cobrável (ordem de 128 KB) | Milissegundos |
| Fria com leitura imediata | Ainda menor, duração mínima maior (ordem de 90 dias), taxa de leitura | Milissegundos |
| Arquivo (archive) | Menor custo por GB, duração mínima de 90 a 180 dias, sobrecarga fixa de metadados por objeto | Exige *restauração* assíncrona (minutos a horas) antes de ler |
| Automática | Move o objeto entre camadas conforme o acesso, cobra taxa de monitoramento por objeto, sem taxa de leitura | Milissegundos nas camadas online |

Os números são ordens de grandeza de um provedor representativo; confirme os do seu provedor.

**Ciclo de vida como regra declarativa.** Em vez de um job próprio, o armazenamento aceita regras: *transição* (após N dias da criação, ou da última modificação, mude para a classe X) e *expiração* (após N dias, apague). Regras filtram por prefixo, etiqueta e tamanho, e se aplicam também a objetos existentes quando criadas. Execução é assíncrona: entre o instante em que a regra é satisfeita e a ação real pode haver atraso de dias; a cobrança já muda quando a regra é satisfeita. Transições seguem uma cascata de uma via (quente → morna → fria → arquivo); voltar exige restaurar e copiar.

**Exclusão em cascata e derivados.** O arquivo pertence a uma entidade (mensagem, documento, conta). Quando a entidade some, os objetos (original, derivados, versões, partes de upload incompleto) e as linhas de metadados precisam sumir também, sem deixar órfãos pagando armazenamento nem expor dados. O banco de dados faz cascata de linhas; ele não apaga bytes em armazenamento externo. É uma operação distribuída: precisa de intenção durável e execução idempotente (ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) e [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)). Política de retenção, expurgo e eliminação definitiva pertencem a [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).

**Contabilização de uso por conta.** Número de bytes que cada conta consome, por classe de armazenamento. Fonte de verdade: o *registro de metadados* da aplicação (tamanho, dono, classe), atualizado em eventos de criação/exclusão/transição, reconciliado periodicamente com um inventário do armazenamento (listagem em lote, eventualmente consistente). Aplicação de quotas por tenant é de [multi-tenancy](../multi-tenancy/); custo como otimização, de [custo-e-eficiencia](../custo-e-eficiencia/).

## Regras

### Entrega

1. **DEVE** manter o armazenamento privado por padrão e entregar bytes de arquivos privados por URL assinada de curta duração ou por borda autenticada, nunca pela aplicação lendo e reescrevendo o corpo. Porque: o proxy de bytes faz a aplicação escalar com tamanho de arquivo e lentidão de cliente.
2. **DEVE** autorizar na aplicação *antes* de assinar (checar dono, tenant, permissão e estado do arquivo) e só então emitir a URL. Porque: a URL assinada não consulta suas regras de negócio; ela só prova que alguém as consultou.
3. **DEVE** tratar a URL assinada como segredo: expiração curta (segundos a poucos minutos para download interativo), escopo de um objeto e um método (somente leitura), nunca em log de aplicação, em `Referer` ou em URL compartilhável. Porque: é bearer token; qualquer um que a obtenha lê o objeto até o vencimento.
4. **DEVE** assinar cada emissão com uma identidade/sessão de assinatura própria quando for preciso auditar, e registrar na aplicação (usuário, objeto, expiração, identidade de assinatura) a *emissão*. Porque: o log do armazenamento mostra quem assinou, não quem usou a URL, e a criação da URL é local e não gera evento.
5. **DEVE** conhecer o teto de validade imposto pela credencial de assinatura: URL assinada com credencial temporária expira com a credencial. Porque: URL "válida por 7 dias" que morre em 1 hora é bug de produto, e o inverso (credencial de longa duração assinando URLs) amplia o raio de dano de um vazamento.
6. **DEVE** gerar a URL no momento do clique (ou em chamada sob demanda), não gravá-la em banco, e-mail ou HTML cacheado. Porque: URLs persistidas vencem, vazam e contornam revogação. Persista o identificador do objeto, nunca a URL.
7. **DEVE** servir arquivos grandes com suporte a `Range`, `Accept-Ranges`, `ETag` ou `Last-Modified` estáveis e `If-Range`; DEVE responder `416` com `Content-Range: bytes */tamanho` a intervalo inválido. Porque: sem faixas não há retomada, busca em mídia nem download paralelo, e conexões caem em arquivos grandes.
8. **DEVE** limitar o número de faixas por requisição (ou recusar multifaixa) quando a aplicação mesma serve os bytes. Porque: faixas sobrepostas amplificam custo por requisição.
9. **DEVE** enviar `Content-Type` explícito e conhecido (usar o tipo detectado e validado no upload, ver [04](./04-processamento-pos-upload.md), e um tipo binário genérico quando em dúvida) e `X-Content-Type-Options: nosniff` em todo conteúdo de usuário. A URL assinada pode não conseguir impor esse cabeçalho: nesse caso, a borda ou a rede de distribuição do domínio de conteúdo o acrescenta, e o download direto do armazenamento fica restrito a `attachment` com tipo binário. Porque: o navegador que adivinha o tipo transforma "imagem" em HTML executável.
10. **DEVE** escolher `Content-Disposition` por política, não por padrão do navegador: `attachment` para tipos que não devem renderizar (qualquer coisa que não seja imagem raster, vídeo/áudio ou PDF de confiança) e `inline` só para tipos seguros em origem isolada. Porque: `inline` de HTML ou SVG de usuário na origem da aplicação é execução de script.
11. **DEVE** montar o nome de arquivo a partir do metadado saneado (apenas último segmento, sem barras, sem caracteres de controle, sem nomes reservados) e emitir `filename` ASCII de fallback e `filename*` UTF-8, `filename` primeiro. Porque: o nome vem do usuário e clientes divergem na decodificação; o nome nunca decide o caminho no disco.
12. **DEVE** servir conteúdo ativo de usuário (HTML, SVG, documentos com script) a partir de um domínio de conteúdo distinto do domínio da aplicação (site diferente, sem cookies da aplicação). Para conteúdo inativo, DEVE aplicar ao menos tipo explícito, `nosniff` e `attachment`. Porque: a origem é a fronteira de segurança do navegador. Cabeçalhos de segurança do navegador em geral: [seguranca-por-design](../seguranca-por-design/).
13. **DEVERIA** aplicar a esse domínio de conteúdo: política de segurança de conteúdo restritiva (sandbox, sem fontes), política de recursos entre origens restrita e cabeçalhos de isolamento. Porque: defesa em profundidade quando algum tipo escapa da classificação.
14. **DEVERIA** usar domínio de conteúdo registrado em lista de sufixos públicos (cada subdomínio vira site independente) quando houver múltiplos tenants servindo conteúdo ativo. Porque: sem isso, conteúdo de um usuário compartilha site com o de outro e pode atacá-lo.
15. **DEVERIA** deixar transformações de imagem na entrega atrás de lista fechada de variantes (tamanhos e formatos) ou de parâmetros assinados, com resultado em cache. Porque: parâmetros livres permitem amplificação de CPU e enumeração de combinações.
16. **EVITAR** URLs públicas permanentes e adivinháveis para conteúdo que não é intencionalmente público. Porque: rastreadores, links compartilhados e caches mantêm o acesso direto ao armazenamento mesmo após você "fechar" o produto, com custo de saída na sua conta.
17. **EVITAR** gerar URL assinada para conteúdo ainda não validado (varredura de malware, validação de tipo pendentes). Porque: o estado do arquivo (ver [02](./02-armazenamento-de-arquivos-e-metadados.md)) é parte da autorização.

### Ciclo de vida

18. **DEVE** definir classes de armazenamento por *padrão de acesso medido ou declarado do tipo de arquivo*, não pela idade genérica: originais recém-enviados e derivados servidos ao usuário ficam quentes; originais antigos de baixa leitura esfriam; temporários nunca esfriam, expiram. Porque: esfriar dado que o produto lê toda semana troca economia pequena por taxas de leitura e latência.
19. **DEVE** conferir, antes de ativar transição, tamanho mínimo cobrável, duração mínima de armazenamento, taxa por objeto de transição e se a classe exige restauração. Porque: objetos pequenos e de vida curta custam mais depois de transicionados.
20. **DEVE** excluir objetos pequenos e de vida curta das regras de transição (filtro de tamanho mínimo) ou agregá-los. Porque: o custo por objeto e a sobrecarga fixa de metadados superam a economia por GB.
21. **DEVE** tratar classes de arquivo (restauração assíncrona) como estado de produto: o metadado do arquivo tem estado "arquivado", a interface oferece "solicitar restauração" e notifica quando pronto, e o endpoint de download responde de forma explícita (não um erro genérico). Porque: sem isso, o download de arquivo frio falha para o usuário sem explicação.
22. **DEVE** manter a chave/identificador do objeto estável ao transicionar classe. Transição declarativa não muda a chave; cópia para "mover" muda versão, data e quebra referências. Porque: o acesso não pode quebrar com o esfriamento.
23. **DEVE** expirar temporários por regra declarativa: partes de upload incompleto abandonadas (poucos dias), objetos de exportação/relatório gerado (dias), derivados descartáveis, rascunhos. Porque: dado temporário esquecido vira custo permanente e exposição.
24. **DEVE**, quando o armazenamento tem versionamento, tratar expiração de versão corrente, versões não correntes e marcadores de exclusão com regras próprias. Porque: expirar só a versão corrente apenas cria marcador de exclusão e as versões antigas continuam ocupando espaço.
25. **DEVE** tratar a expiração declarativa como *eventual*, não como prazo firme. Para exclusões com prazo (direito de eliminação, contrato), DEVE haver verificação ativa (inventário com data de expiração) e exclusão explícita do que passou do prazo. Porque: a ação pode atrasar dias ou semanas.
26. **DEVE** desenhar a exclusão em cascata em duas fases: (a) na transação da entidade, marcar a entidade e seus arquivos como "em exclusão" e gravar a intenção (outbox, ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)); (b) um executor idempotente apaga bytes (original, derivados, versões, partes) e só depois remove as linhas de metadados. Porque: apagar bytes dentro da transação do banco é impossível de forma atômica, e remover a linha primeiro perde a referência aos bytes.
27. **DEVE** garantir que, a partir da fase (a), nenhuma URL assinada nova seja emitida para esses arquivos e que as já emitidas expirem em minutos. Porque: URLs válidas continuam funcionando após a exclusão lógica.
28. **DEVE** rodar uma varredura de reconciliação periódica que compare o inventário do armazenamento com os metadados e trate órfãos (objeto sem linha) e fantasmas (linha sem objeto). Porque: cascata falha em casos de borda (falha no meio, bug, restauração de backup) e só a reconciliação fecha o ciclo.
29. **DEVERIA** agrupar objetos por prefixo que contenha o identificador da entidade dona ou da conta (ex.: `conta/<id>/entidade/<id>/...`) para permitir listar e apagar por prefixo e para facilitar regras e relatórios. Porque: exclusão em massa e inventário por conta ficam baratos e verificáveis. Ressalva: a chave não deve conter dado sensível nem nome original do arquivo (ver [02](./02-armazenamento-de-arquivos-e-metadados.md)).
30. **DEVERIA** considerar exclusão "suave" com janela de arrependimento (lixeira) antes da fase de remoção de bytes quando o produto oferece restauração ao usuário. Porque: apagar bytes é irreversível; a política de janela é de [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).
31. **EVITAR** que regras de ciclo de vida do armazenamento sejam a *única* forma de apagar dado de usuário. Porque: elas operam por idade e filtro de objeto, não por existência da entidade dona.
32. **EVITAR** apagar o objeto antes de confirmar que nenhum outro registro o referencia (deduplicação por conteúdo, compartilhamento entre entidades, cópias). Porque: contagem de referências errada apaga arquivo de outro dono.

### Contabilização

33. **DEVE** manter o uso por conta como agregado na própria aplicação (bytes por conta e por classe), atualizado de forma transacional com a criação, exclusão e transição do registro de metadados, e não obtido listando o armazenamento a cada consulta. Porque: listagem é lenta, paga por requisição e é eventualmente consistente.
34. **DEVE** definir o que conta: bytes do original; derivados (contam ou são "grátis"?); versões não correntes; partes incompletas; objetos em lixeira. Decidir e documentar por tipo. Porque: a diferença entre o que o cliente vê e o que a fatura do armazenamento mostra vem dessas escolhas.
35. **DEVE** reconciliar o agregado com um inventário periódico do armazenamento (por prefixo da conta) e alertar divergência acima de um limiar. Porque: agregados incrementais derivam com falhas e reprocessamentos.
36. **DEVERIA** registrar o uso como lançamentos imutáveis (evento "arquivo criado/removido/mudou de classe, ±bytes, conta") e derivar o saldo, em vez de somente atualizar um contador. Porque: permite auditoria, recomputação e disputa de cobrança; no limite, alimenta [cobrança por uso e medição](./23-cobranca-por-uso-e-medicao.md).
37. **DEVERIA** contabilizar por classe de armazenamento quando o preço ao cliente ou o custo interno diferem por classe. Porque: o relatório por conta só reflete custo real se separar quente de frio.
38. **EVITAR** contar uso a partir de logs de acesso do armazenamento ou de cabeçalhos de resposta. Porque: logs de acesso medem leitura, chegam com atraso e podem faltar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Arquivo privado, leitura direta pelo navegador, autorização decidida no clique | URL assinada de leitura, vida de segundos a minutos, emitida sob demanda após autorização | Se precisa revogação imediata ou política por requisição (marca d'água por usuário, contagem por leitura), borda autenticada que assina a chamada ao armazenamento |
| Arquivo público por natureza (logotipo, mídia de marketing) | Entrega pública via rede de distribuição, com tipo e `nosniff`, chave imutável (hash/versão) | Se mistura público e privado no mesmo bucket, separar em buckets/domínios distintos |
| Download interativo curto (documento, imagem) | URL assinada de 1 a 5 minutos | Se o link será enviado por e-mail ou compartilhado, link de compartilhamento *da aplicação* (token próprio, revogável, com expiração e contagem) que redireciona à URL assinada no clique |
| Arquivo grande (centenas de MB a GB), mídia com busca | `Range` com validador forte e `If-Range`; cliente retoma | Se o cliente é navegador simples e o arquivo é pequeno, resposta inteira |
| Link vai ser clicado depois de um tempo desconhecido | Emitir a URL no clique (endpoint que autoriza e redireciona) | Evitar embutir URL assinada em e-mail ou página cacheada |
| Conteúdo de usuário pode ser HTML/SVG/documento ativo e precisa ser exibido | Domínio de conteúdo separado (sem cookies da aplicação) + política de segurança de conteúdo restritiva | Se não precisa exibir, `attachment` + tipo binário + `nosniff` |
| Só imagens raster, vídeo e áudio de usuário | Pode servir inline, tipo validado, `nosniff`, ideal em domínio de conteúdo | Reencodar no pipeline para remover payload (ver [04](./04-processamento-pos-upload.md)) |
| Mesma imagem em muitos tamanhos | Variantes pré-geradas no upload (conjunto pequeno e conhecido) | Se o conjunto é grande ou imprevisível, transformação na entrega com lista fechada, parâmetros assinados e cache |
| Padrão de acesso conhecido (arquivos > 90 dias quase nunca lidos) | Regra de transição por idade + filtro de tamanho para classe morna ou fria | Se desconhecido ou mutável, classe de camadas automáticas (paga monitoramento, evita taxa de leitura) |
| Dado precisa de recuperação em milissegundos | Classes quente, morna ou fria com leitura imediata | Classe de arquivo apenas para o que tolera restauração em minutos a horas, com fluxo de produto para isso |
| Temporário (exportação, relatório, rascunho, parte de upload incompleto) | Regra de expiração por idade em prefixo dedicado | Se o prazo depende de evento do negócio, expiração aplicada pela aplicação |
| Exclusão deve cumprir prazo legal | Exclusão ativa pela aplicação + verificação por inventário | Regra declarativa sozinha apenas se o prazo tolera atraso de dias/semanas |
| Entidade dona excluída | Cascata em duas fases (marcar + executor idempotente), reconciliação periódica | Se há deduplicação/compartilhamento, contagem de referências antes de apagar bytes |
| Preciso de uso por conta para cobrança ou quota | Agregado transacional por conta/classe + reconciliação com inventário | Se só relatório gerencial, inventário periódico por prefixo basta |

> Nota (posição minoritária): parte dos autores e provedores preferem URLs assinadas com vida longa (horas a dias) por simplicidade e cache em rede de distribuição. A posição dominante, adotada aqui, é vida curta com emissão sob demanda, porque a URL é bearer token e o vazamento é o risco principal; a exceção é o link público compartilhado, onde a longevidade é o objetivo e o controle fica no token da aplicação.

> Nota (posição minoritária): a orientação mais recente do fornecedor de navegador para conteúdo *inativo* diz que o domínio de sandbox deixou de ser estritamente necessário se tipo, `nosniff`, `attachment` e política de conteúdo estiverem corretos. Este tópico adota ambos: cabeçalhos corretos sempre; domínio separado para conteúdo ativo ou quando a falha de um cabeçalho for inaceitável.

## Checklist

**Ao planejar**

- [ ] Mapeado quais arquivos são privados, quais são públicos e quais podem ser conteúdo ativo (HTML, SVG, documento com script).
- [ ] Decidido o mecanismo de autorização de leitura por classe de arquivo (URL assinada, borda autenticada, link de compartilhamento da aplicação) e a vida máxima das URLs.
- [ ] Definido o domínio de conteúdo separado e quais cabeçalhos ele impõe.
- [ ] Definidos tipos permitidos para `inline` e a política padrão de `attachment`.
- [ ] Definido o que significa "arquivo em exclusão" e "arquivo arquivado" no modelo de metadados e na interface.
- [ ] Levantados os padrões de acesso por tipo de arquivo e as classes de armazenamento resultantes, com duração mínima, tamanho mínimo e taxas de leitura conhecidos.
- [ ] Definidos os temporários e seus prazos de expiração.
- [ ] Definida a regra de contagem de uso (o que conta, o que não conta) e a fonte de verdade.
- [ ] Decidido o que ocorre na exclusão da entidade dona: ordem, idempotência, reconciliação, dedupe.
- [ ] Verificado se exclusões com prazo legal exigem verificação ativa além das regras declarativas.

**Ao revisar**

- [ ] Nenhum endpoint lê o objeto inteiro em memória para responder o download.
- [ ] URL assinada é emitida após autorização, sob demanda, com método/objeto/expiração mínimos; não é gravada em banco, log ou e-mail.
- [ ] Emissão de URL é registrada com usuário, objeto, expiração e identidade de assinatura.
- [ ] Resposta de conteúdo de usuário tem `Content-Type` explícito, `nosniff` e `Content-Disposition` conforme política; nome com `filename` e `filename*` saneado.
- [ ] Conteúdo ativo não é servido na origem da aplicação.
- [ ] Downloads grandes funcionam com `Range`, `If-Range`, `416` e validador estável.
- [ ] Regras de transição filtram por tamanho mínimo e respeitam durações mínimas.
- [ ] Regras de expiração cobrem partes de upload incompleto e versões não correntes (se houver versionamento).
- [ ] Teste: excluir entidade com arquivo, derivados e partes; verificar que bytes e metadados somem e que URL emitida antes deixa de funcionar em minutos.
- [ ] Teste: matar o executor no meio da cascata e verificar que a retomada é idempotente.
- [ ] Reconciliação (inventário × metadados) roda e alerta divergência de contagem e de bytes.
- [ ] Agregado de uso por conta bate com o inventário dentro de tolerância definida.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Endpoint `GET /arquivos/:id` com leitura do objeto e `res.send(buffer)`; picos de memória e de conexões em downloads grandes | Autorizar e redirecionar a URL assinada, ou borda que faz streaming sem bufferizar |
| URL assinada de 7 dias enviada em e-mail ou salva no banco | Link da aplicação que autoriza no clique e emite URL de poucos minutos |
| URL assinada aparece em log de acesso, ferramenta de erro ou `Referer` | Tratar como segredo: redigir query em logs, política de `Referer`, vida curta |
| Arquivos de usuário em subcaminho do domínio da aplicação, `inline`, tipo vindo do cliente | Domínio de conteúdo separado, tipo validado no servidor, `nosniff`, `attachment` por padrão |
| `Content-Disposition` com nome cru do upload (`filename="${nome}"`) | Sanear (último segmento, controle, reservados), `filename` ASCII + `filename*` UTF-8 |
| Download de arquivo de 2 GB reinicia do zero a cada queda | Suporte a `Range` + `If-Range` + validador forte |
| Resposta `200` ao `Range` em objeto em cache sem validador | Emitir `ETag`/`Last-Modified`, responder `206`/`416` corretamente |
| Regra de transição por idade em bucket com milhões de arquivos de poucos KB; fatura sobe | Filtro de tamanho mínimo, agregação ou manter quente |
| Arquivos arquivados dão erro 500 no download | Estado "arquivado" no metadado, fluxo de restauração, mensagem explícita |
| Mover para classe fria por cópia e apagar o original; links quebram | Transição declarativa na mesma chave |
| Fatura do armazenamento maior que o uso reportado aos clientes | Contabilizar derivados, versões não correntes e partes incompletas; reconciliar com inventário; expirar o que não conta |
| Excluir conta apaga linhas (cascata do banco) mas objetos continuam | Fluxo de duas fases com executor idempotente; reconciliação de órfãos |
| Expiração de versão corrente "apaga" arquivo, mas versões antigas permanecem | Regras para não correntes e marcadores de exclusão |
| "Lixo" de uploads incompletos cresce sem fim | Expiração declarativa de partes incompletas após poucos dias |
| Consulta de "quanto esta conta usa" lista o bucket inteiro | Agregado transacional + inventário periódico |
| Exclusão por prazo legal confiada somente a regra declarativa | Verificação ativa por inventário e exclusão explícita do atrasado |
| Dedupe por hash sem contagem de referências; apagar do usuário A remove o arquivo do usuário B | Contagem de referências ou objeto por dono; só apagar quando a contagem chega a zero |

## Exemplo agnóstico

Esquema neutro e pseudocódigo. Nomes de função são ilustrativos.

```text
-- Esquema (metadados do arquivo; ver 02)
arquivo(
  id, conta_id, entidade_tipo, entidade_id,
  chave_objeto,            -- "conta/<conta_id>/<entidade_id>/<id>"
  tamanho_bytes, tipo_validado, nome_exibicao,
  estado,                  -- pendente | disponivel | arquivado | em_exclusao; 'arquivado' vem do evento de transição
  classe,                  -- quente | morna | fria | arquivo
  criado_em
)
uso_conta_classe(conta_id, classe, bytes, atualizado_em)       -- agregado
lancamento_uso(id, conta_id, arquivo_id, delta_bytes, classe, tipo_evento, em)  -- imutável
intencao_exclusao(id, escopo, referencia_id, criado_em, concluido_em)           -- outbox

-- Download: aplicação só autoriza e assina
funcao baixar(usuario, arquivo_id):
  a = ler arquivo(arquivo_id)
  se a nao existe ou a.estado == em_exclusao: retornar 404
  se nao pode_ler(usuario, a): retornar 404          -- não revelar existência
  se a.estado == arquivado: retornar 409 { codigo: "ARQUIVADO", acao: "solicitar_restauracao" }
  se a.estado != disponivel: retornar 409
  se a.criado_em passou da idade da próxima transição e a classe real do objeto (metadados) != a.classe:
      aplicar ao_transicionar(a, classe real) e reavaliar        -- o evento pode ter atrasado ou se perdido
  disposicao = politica_disposicao(a.tipo_validado)  -- "inline" só para tipos seguros
  url = assinar_leitura(
          objeto  = a.chave_objeto,
          expira  = agora + 120 segundos,
          sobrescrever_resposta = {
            tipo: a.tipo_validado,
            disposicao: disposicao + nome_seguro(a.nome_exibicao),   -- filename + filename*
          })                                         -- a URL só troca cabeçalhos básicos: nosniff vem da borda
  registrar_emissao(usuario.id, a.id, expira, identidade_de_assinatura)
  retornar 302 Location: url                         -- domínio de conteúdo; a borda acrescenta nosniff e isolamento

-- Ciclo de vida: regras declarativas no armazenamento
regra "esfriar-originais":
  filtro: prefixo "conta/", tamanho_minimo 128 KB, etiqueta tipo=original
  transicao: após 60 dias -> morna ; após 365 dias -> arquivo
regra "expirar-temporarios":
  filtro: prefixo "tmp/"          -> expirar após 7 dias
regra "limpar-uploads-incompletos":
  filtro: todo o espaço           -> abortar partes incompletas após 3 dias
regra "limpar-versoes-antigas":   -- se houver versionamento
  versoes não correntes -> excluir após 30 dias; remover marcadores órfãos

-- As transições rodam no armazenamento; a aplicação só sabe delas por evento ou inventário
funcao ao_transicionar(a, classe_nova):       -- evento de transição, inventário diário ou baixar
  transacao:
    atualizar arquivo: classe = classe_nova, estado = arquivado se a classe exige restauração
      onde id = a.id e classe = a.classe      -- repetição afeta 0 linhas: retornar
    lancar uso (-bytes na classe antiga, +bytes na nova); atualizar uso_conta_classe

-- Exclusão em cascata em duas fases
funcao excluir_entidade(tipo, id):
  transacao:
    para cada arquivo a onde a.entidade = (tipo, id): a.estado = em_exclusao
    inserir intencao_exclusao(escopo = (tipo, id))
    remover/ocultar a entidade
  commit

executor_exclusao():            -- idempotente, reentrante, com tentativas
  para cada intencao pendente:
    arquivos = listar arquivos em_exclusao da intencao
    para cada a em arquivos:
      apagar_objeto(a.chave_objeto)           -- "não existe" conta como sucesso
      apagar_derivados(a.id)                  -- chaves derivadas pelo mesmo prefixo
      transacao:
        lancar uso (-a.tamanho_bytes, a.classe, tipo_evento = "removido")
        atualizar uso_conta_classe (conta, classe, -tamanho_bytes)
        remover linha de arquivo(a.id)
    marcar intencao concluida

-- Reconciliação (diária)
inventario = listar_objetos_por_prefixo("conta/")     -- snapshot, eventualmente consistente
esperados  = chaves de arquivo + chaves de derivados
orfaos     = objetos do inventario com mais de IDADE_MINIMA (ver 02) - esperados
                                         -> após confirmar no banco e com leitura direta, apagar
classes    = classe no inventario != arquivo.classe -> ao_transicionar
fantasmas  = metadados - inventario      -> marcar para análise
divergencia_uso = soma(inventario por conta, classe) vs uso_conta_classe -> alertar acima do limiar
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking* (O'Reilly), capítulo "Optimizing Application Delivery" (cache com `Cache-Control`, validadores `ETag`/`Last-Modified`, compressão, redução de bytes) — https://hpbn.co/ e https://hpbn.co/optimizing-application-delivery/ — embasa: validadores e semântica de cache/revalidação nas respostas de arquivo, minimizar bytes transferidos, conceito de entrega eficiente (livro publicado abertamente pelo autor, páginas abertas). Observação: o livro não trata de URL assinada, faixas nem ciclo de vida; essas regras vêm das demais fontes.

**Artigos/papers**

- IETF, *RFC 9110 — HTTP Semantics*, seções 14 (faixas), 15.3.7 (206 Partial Content), 15.5.17 (416) e 8.8 (validadores) — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: `Range`/`Content-Range`/`If-Range`, multipart/byteranges, 206 e 416, regras de validador forte para combinar partes, risco de faixas excessivas. (Abertas as seções 15.3.7 e 15.5.17; o texto das seções 14 e 17.15 não foi alcançado na leitura, e esses pontos foram confirmados pela página da MDN abaixo.)
- IETF, *RFC 6266 — Use of the Content-Disposition Header Field in HTTP* — https://www.rfc-editor.org/rfc/rfc6266.html — embasa: `inline`/`attachment`, `filename` versus `filename*`, preferência por `filename*`, ordem de fallback, considerações de segurança (descartar caminho, caracteres de controle, nomes reservados, extensão perigosa).
- Google Security Blog / web.dev, "Securely hosting user data in modern web applications" — https://web.dev/articles/securely-hosting-user-data — embasa: domínio de sandbox separado, cookies e capacidade por URL, conteúdo inativo com `nosniff`/`attachment`/política de segurança de conteúdo, conteúdo ativo com domínio em lista de sufixos públicos, limites da abordagem só por cabeçalho.

**Blogs**

- Backblaze Blog, "How to Serve Data From a Private Bucket with a Cloudflare Worker" — https://www.backblaze.com/blog/how-to-serve-data-from-a-private-bucket-with-a-cloudflare-worker/ — embasa: bucket privado servido por função de borda que assina a requisição ao armazenamento e faz streaming sem bufferizar; links públicos permitem contornar a borda e geram custo de saída; borda como único caminho.

**Sites/guias de referência**

- Amazon S3, API GetObject — https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html — embasa: a URL de leitura só sobrescreve seis cabeçalhos de resposta (`Cache-Control`, `Content-Disposition`, `Content-Encoding`, `Content-Language`, `Content-Type`, `Expires`); `nosniff` não está entre eles.
- Documentação do armazenamento de objetos Amazon S3, "Download and upload objects with presigned URLs" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html — embasa: URL assinada como bearer token, validade limitada pela credencial de assinatura, expiração checada no momento da requisição (download em curso continua, retomada falha), auditoria por sessão de assinatura, emissão que não gera evento, restrições de rede e de idade da assinatura, `If-Range` entre cabeçalhos assinados.
- Documentação S3, "Sharing objects with presigned URLs" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/ShareObjectPreSignedURL.html — embasa: URL assinada reutilizável até expirar, tetos de validade por forma de criação.
- Documentação S3, "Managing the lifecycle of objects" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html — embasa: regras de transição e expiração, aplicação a objetos existentes, cobrança que muda na elegibilidade.
- Documentação S3, "Transitioning objects using Amazon S3 Lifecycle" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html — embasa: cascata de transições de uma via, tamanho mínimo de 128 KB para transição por padrão, cobrança por duração mínima, restauração necessária em arquivo, sobrecarga de metadados por objeto, atraso entre regra e ação.
- Documentação S3, "Expiring objects" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-expire-general-considerations.html — embasa: expiração com e sem versionamento, marcadores de exclusão, versões não correntes, precedência de exclusão sobre transição, ação máxima por dia.
- Documentação S3, "Setting an S3 Lifecycle configuration on a bucket" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/how-to-set-lifecycle-configuration-intro.html — embasa: atraso de execução (dias ou semanas), recomendação de não depender só de regra declarativa para exclusão com prazo fixo, propagação de mudanças de regra, limpeza de uploads incompletos.
- Documentação S3, "Understanding and managing Amazon S3 storage classes" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html — embasa: classes por temperatura, durações e tamanhos mínimos, taxas de leitura, camadas automáticas com monitoramento por objeto, classes que exigem restauração.
- Documentação S3, "Cataloging and analyzing your data with S3 Inventory" — https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-inventory.html — embasa: inventário periódico por prefixo (tamanho, classe, data de expiração), eventualmente consistente, uso para reconciliação e auditoria de uso.
- MDN Web Docs, "Content-Disposition" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Disposition — embasa: `inline` versus `attachment`, `filename*`, inconsistência de percent-escape entre navegadores, remoção de caminho no nome.
- MDN Web Docs, "HTTP range requests" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Range_requests — embasa: `Accept-Ranges`, `Range`, `206`/`416`, `Content-Range`, multifaixa, `If-Range` com ETag ou data.
