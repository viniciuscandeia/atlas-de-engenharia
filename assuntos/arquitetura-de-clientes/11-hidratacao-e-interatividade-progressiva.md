---
assunto: arquitetura-de-clientes
topico: hidratacao-e-interatividade-progressiva
resumo: "Como tornar interativa a marcação gerada no servidor, o custo disso (código baixado e executado duas vezes, intervalo de página inerte), divergências servidor/cliente e as alternativas: hidratação parcial, progressiva e seletiva, ilhas, retomada e melhoria progressiva."
quando_ler: "ao adotar renderização no servidor com código de interface no cliente, ao diagnosticar página visível mas sem resposta a toques, ao escolher entre hidratar tudo, ilhas ou retomada, ou ao definir o que deve funcionar antes do código do cliente chegar"
relacionados: [arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/13-interface-dirigida-pelo-servidor, arquitetura-de-clientes/05-composicao-de-front-ends-independentes, arquitetura-de-clientes/06-gerencia-de-estado-no-cliente]
---
# Hidratação e interatividade progressiva

A comparação geral entre renderização no servidor, no cliente, estática e híbrida está em [Estratégias de renderização](./10-estrategias-de-renderizacao.md). Divisão de código e empacotamento estão em [Build, empacotamento e compatibilidade](./16-build-empacotamento-e-compatibilidade-de-plataformas.md). Este tópico começa depois que o servidor já entregou a marcação.

## Conceitos

**Hidratação** é o passo em que o código do cliente assume a marcação produzida no servidor e a torna interativa: reconstrói a árvore de componentes na memória, associa essa árvore aos nós já existentes do documento, anexa ouvintes de eventos e restaura o estado da aplicação. O documento não é recriado; ele é reaproveitado e "adotado".

**O que o servidor descarta.** A marcação não diz quais ouvintes de eventos existem, onde estão, nem sobre que estado cada um fecha. Para recuperar isso o cliente precisa de dois dados por interação: o **comportamento** (a função tratadora e o estado que ela captura) e o **local** (o nó do documento ao qual ela se liga). Também precisa do estado interno do framework de interface (a árvore de componentes e suas assinaturas). Como nada disso foi serializado, a hidratação o reconstrói executando os componentes de novo. Esse trabalho de recuperação cresce com a complexidade da página, não com a quantidade de interações realmente usadas.

**Onde está o custo.**

1. **Duplicação de bytes.** O mesmo conteúdo trafega duas vezes: como marcação e como estado inicial serializado mais código dos componentes.
2. **Duplicação de execução.** Os componentes rodam no servidor e rodam de novo no cliente.
3. **Intervalo de vale inquietante** (conteúdo visível, porém inerte). Entre a primeira pintura e o fim da hidratação a página parece pronta e não responde. Toques e cliques se perdem ou atrasam. Esse intervalo aparece como tempo de bloqueio da thread principal e latência de interação ruins mesmo com a primeira pintura rápida; em aparelhos móveis modestos pode durar segundos.
4. **Memória.** Todos os ouvintes e a árvore ficam residentes, usados ou não.
5. **Cascata de dependências.** A hidratação clássica só começa quando todo o código dos componentes da página chegou, e acontece em uma única passada: um componente pesado e irrelevante bloqueia os demais.

**Hidratação é "empurrada" (push)**: registra tudo antecipadamente, por precaução. **Retomada é "puxada" (pull)**: não faz nada até o evento ocorrer.

**Variantes e alternativas** (da menos para a mais radical):

| Técnica | Ideia | O que muda no custo |
|---|---|---|
| Hidratação completa | Uma passada sobre a árvore inteira | Linha de base: todo o custo |
| Hidratação progressiva | Hidratar partes aos poucos, por prioridade (visibilidade, ociosidade, ordem) | Distribui o custo no tempo; o total de código pode permanecer |
| Hidratação seletiva | Cada fronteira independente hidrata por conta própria, e a interação do usuário reprioriza | Parte tocada fica pronta primeiro; sem bloqueio por irmãos lentos |
| Hidratação parcial | Componentes sem interatividade viram referências inertes e nunca enviam código | Elimina código de partes estáticas |
| Arquitetura de ilhas | Documento estático com regiões interativas independentes, cada uma com seu código | Código proporcional ao que é interativo; falha isolada |
| Retomada | Serializar comportamento, local e estado na marcação; ouvinte global único; carregar o tratador sob demanda | Custo inicial perto de zero; custo se paga por interação |
| Melhoria progressiva | A função essencial opera com marcação padrão (links, formulários); o código só acrescenta | A página útil não depende do código do cliente |

**Melhoria progressiva** é a camada de base de todas as anteriores: conteúdo em marcação semântica primeiro, apresentação em seguida, comportamento por último, cada camada opcional para a anterior. Difere da degradação elegante, que projeta para o ambiente mais capaz e depois remendam-se os piores.

**Ilha** é uma região interativa isolada num documento majoritariamente estático. O servidor renderiza a marcação da ilha dentro do documento; o cliente hidrata cada ilha separadamente, sem componente raiz. É um documento com várias minúsculas aplicações embutidas. Diferente de composição de front-ends independentes ([ver tópico](./05-composicao-de-front-ends-independentes.md)), aqui a composição acontece na própria marcação.

**Divergência (mismatch).** Na hidratação, a saída que o cliente produziria deve ser idêntica à já presente no documento. Se diverge, o cliente pode descartar e recriar o nó (custo e piscada), manter texto errado ou, no pior caso, anexar tratadores aos nós errados.

## Regras

1. **DEVE** tratar a primeira renderização do cliente como determinística em relação à do servidor: mesmos dados, mesmo resultado. Porque: qualquer diferença é bug de hidratação, não detalhe visual.
2. **DEVE** deixar fora da renderização inicial tudo que dependa de ambiente do navegador (tamanho de janela, preferências do aparelho, armazenamento local, relógio, número aleatório, fuso e localidade do cliente) e aplicá-lo depois da hidratação, em passagem posterior. Porque: o servidor não tem acesso a esses valores e produz outra saída.
3. **DEVE** serializar o estado inicial junto à marcação, a partir da mesma fonte de dados usada na renderização do servidor, e reutilizá-lo sem nova busca. Porque: buscar de novo duplica latência e causa divergência quando os dados mudam no intervalo.
4. **DEVE** escapar a serialização do estado embutido no documento (sequências que fecham o contexto do script, caracteres especiais de linha) ou usar formato de dados inerte, e nunca incluir segredos, tokens ou dados de outros usuários. Porque: o estado inicial é conteúdo público do documento e vetor de injeção.
5. **DEVE** garantir que links navegam e formulários enviam sem o código do cliente, nas rotas em que a ação é essencial. Porque: o intervalo inerte existe sempre, e falha de download de código é rotina em redes móveis.
6. **DEVE** medir o intervalo entre conteúdo visível e conteúdo interativo (bloqueio da thread principal e latência de interação) em aparelho de baixa capacidade com rede limitada, antes de escolher a estratégia. Porque: a primeira pintura rápida esconde o problema.
7. **DEVERIA** classificar cada região como estática, interativa-ao-ver, interativa-ao-ocioso ou interativa-imediata, e só hidratar a região interativa. Porque: código para texto estático é custo puro.
8. **DEVERIA** hidratar por fronteiras independentes (seletiva) quando houver componentes pesados ou dados lentos, deixando que a interação do usuário reprioritize a ordem. Porque: o que o usuário toca deve ficar pronto primeiro e um irmão lento não pode bloquear a página.
9. **DEVERIA** quebrar a tarefa de hidratação em fatias pequenas que devolvam o controle ao navegador entre si. Porque: uma tarefa longa única congela a entrada do usuário.
10. **DEVERIA** enfileirar eventos disparados em regiões ainda não hidratadas e reexecutá-los quando ficarem prontas, ou hidratar a região tocada de forma síncrona antes de tratar o evento. Porque: cliques perdidos parecem bug.
11. **DEVERIA** sinalizar visualmente controles ainda inertes (estado desabilitado ou indicador) quando a ação depende do código do cliente e não houver alternativa nativa. Porque: clique sem efeito sem aviso é pior que espera sinalizada.
12. **DEVERIA** escolher retomada somente se o estado da aplicação for serializável (dados simples, sem instâncias de classe nem fluxos abertos) e a equipe aceitar escrever pensando em serialização. Porque: a retomada troca custo de execução por restrição de modelo de dados.
13. **EVITAR** hidratar a aplicação inteira quando a maior parte da página é conteúdo. Porque: paga-se código e execução por nós que nunca reagem.
14. **EVITAR** mascarar divergências com supressão de aviso em larga escala. Porque: a supressão atua em um único elemento, não corrige o texto divergente e esconde defeitos reais.
15. **EVITAR** descartar a marcação do servidor e recriar tudo no cliente ("reidratação" que reconstrói o documento). Porque: perde-se o ganho da renderização no servidor e duplica-se o trabalho.
16. **EVITAR** estado global implícito (módulos com estado mutável, singletons) lido durante a renderização no servidor. Porque: vaza dados entre requisições e produz saídas diferentes das do cliente.
17. **DEVE** monitorar erros recuperáveis de hidratação em produção e tratá-los como defeitos com prazo. Porque: o cliente se recupera em silêncio e o custo só aparece em medições.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A página é majoritariamente conteúdo, com poucas regiões interativas | Ilhas: documento estático mais regiões hidratadas por visibilidade ou ociosidade | Considere hidratação seletiva sobre a árvore única |
| A aplicação tem estado compartilhado denso entre regiões (aplicativo, painel) | Hidratação seletiva e progressiva sobre uma árvore única; ilhas só se o estado trafegar por um canal explícito | Ilhas isoladas |
| Regiões estáticas aparecem dentro de componentes interativos | Hidratação parcial: não enviar código dos filhos inertes | Hidratar completo e medir |
| Há componente pesado ou dado lento em parte secundária | Fronteira independente com marcação de espera e envio em fluxo (streaming); hidratar quando chegar | Bloquear tudo até o mais lento |
| Interatividade é rara por visita e o custo inicial domina (conteúdo, comércio, mídia) | Retomada (ouvinte global, tratador carregado no primeiro evento) | Ilhas com carregamento sob demanda |
| Estado contém instâncias de classe, fluxos ou referências ao documento | Não usar retomada; manter hidratação seletiva/ilhas ou marcar o componente como só-cliente | Refatorar o estado para dados simples |
| Ação essencial (navegar, buscar, enviar, comprar) | Marcação nativa funcional sem código; código só melhora (validação, envio sem recarga) | Aceitar dependência de código só em funções acessórias |
| Região depende de dados do cliente (hora local, preferência, sessão) | Renderização inicial neutra igual ao servidor; atualizar após hidratação | Renderizar a região só no cliente, com espaço reservado do mesmo tamanho |
| Rota totalmente dinâmica, atrás de autenticação, sem necessidade de indexação | Renderização só no cliente; sem hidratação | Renderização no servidor mais hidratação seletiva |
| Aparelhos modestos e redes lentas dominam o público | Reduzir código por região, preferir ilhas ou retomada e medir em aparelho real | Hidratação seletiva basta |

> Nota (posição minoritária): parte dos autores sustenta que a hidratação completa de aplicação inteira raramente é a melhor opção e que bastam HTML e pouco código. Outra corrente, de aplicativos ricos, defende que ilhas fragmentam estado e complicam navegação interna, e prefere uma árvore única com hidratação seletiva. Adote ilhas para sites de conteúdo e seletiva para aplicativos; trate retomada como aposta de modelo de dados, não padrão universal.

> Nota (posição minoritária): a arquitetura "trisomórfica" (marcação em fluxo no servidor na primeira visita, depois um processo de segundo plano no cliente que assume a renderização das navegações) é descrita como alternativa, mas exige compartilhar modelos e rotas entre servidor, página e processo auxiliar; é pouco adotada.

## Checklist

**Ao planejar**

- [ ] Definir, por rota, o que deve funcionar sem código do cliente (navegar, enviar, ler).
- [ ] Classificar regiões: estática, interativa imediata, interativa ao ver, ao ocioso.
- [ ] Escolher a estratégia (completa, seletiva, ilhas, retomada) com justificativa medida.
- [ ] Verificar se o estado inicial é serializável e quem o produz (fonte única).
- [ ] Listar dependências de ambiente do navegador usadas na renderização e o plano de adiamento.
- [ ] Definir orçamento de código e de bloqueio da thread principal por rota.
- [ ] Planejar comportamento de eventos em regiões ainda não hidratadas.
- [ ] Definir como ilhas se comunicam (canal explícito, estado compartilhado, eventos).

**Ao revisar**

- [ ] A marcação do servidor e a primeira saída do cliente são idênticas (teste automatizado de comparação).
- [ ] Não há uso de relógio, aleatório, janela ou armazenamento local na renderização inicial.
- [ ] O estado serializado não contém segredo nem dado de outro usuário e está escapado.
- [ ] Desativar o código do cliente: links e formulários essenciais continuam funcionando.
- [ ] Rede lenta e processador reduzido: nenhum clique é perdido; controles inertes sinalizados.
- [ ] Erros recuperáveis de hidratação são coletados e alertados.
- [ ] Nenhuma região estática envia código ao cliente.
- [ ] O trabalho de hidratação é dividido em fatias; sem tarefa longa dominante.
- [ ] Layout não salta quando regiões só-cliente aparecem (espaço reservado).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Página aparece rápido, mas cliques não respondem por segundos | Reduzir código na rota, hidratar por prioridade, ilhas ou retomada; sinalizar inertes |
| Aviso de divergência no console, texto trocando após carga | Remover leituras de ambiente e relógio da renderização inicial; duas passagens |
| Supressão de aviso espalhada pelo código | Corrigir a origem; manter supressão só em elementos como rótulo de hora, um por vez |
| Mesma consulta executada no servidor e logo depois no cliente | Serializar o resultado e semear o cache do cliente |
| Documento com estado serializado gigante, maior que o conteúdo | Serializar só o necessário; paginar; carregar o resto sob demanda |
| Todo componente estático embarca seu código | Hidratação parcial ou ilhas; marcar componentes sem interação como inertes |
| Formulário essencial só funciona depois de carregar o código | Formulário nativo com envio e validação no servidor; código só melhora |
| Link implementado como elemento com tratador de clique | Usar âncora real com endereço; interceptar só como melhoria |
| Dado do usuário A aparece para o usuário B | Eliminar estado mutável de módulo na renderização; isolar por requisição |
| Hidratação trava a entrada por uma tarefa única longa | Fatiar o trabalho e devolver controle ao navegador |
| Ilhas que precisam trocar estado via variáveis globais soltas | Canal explícito de estado compartilhado ou fundir as ilhas |
| Retomada adotada com estado de classes e fluxos | Reescrever o estado para dados simples ou rodar esse trecho só no cliente |
| Região só-cliente faz a página pular ao aparecer | Reservar espaço com mesma altura na marcação do servidor |
| Extensões do navegador mudam o documento e quebram a hidratação | Tolerar atributos extras sem recriar; capturar erros recuperáveis e verificar em perfil limpo |

## Exemplo agnóstico

Marcação do servidor para uma ilha com carregamento sob demanda, mais formulário que funciona sem código:

```
<!-- documento estático -->
<main>
  <article> ...conteúdo sem código... </article>

  <!-- ilha: interativa ao ficar visível -->
  <island id="comentarios" componente="Comentarios" quando="visivel">
    <!-- marcação já renderizada no servidor -->
    <form method="POST" action="/comentarios">      <!-- funciona sem código -->
      <input type="hidden" name="token_antifalsificacao" value="...">   <!-- por sessão, conferido no servidor -->
      <textarea name="texto"></textarea>
      <button>Enviar</button>
    </form>
    <!-- estado inicial: escapado, sem segredos; dentro do elemento só cabe JSON, nenhum comentário -->
    <script type="application/json" data-estado="comentarios">
      {"postId": 42, "total": 3}
    </script>
  </island>
</main>
```

O campo oculto protege o envio sem código contra requisição forjada por outro site; ver [segurança no navegador](../seguranca-por-design/05-seguranca-no-navegador.md).

Pseudocódigo do carregador de ilhas no cliente:

```
para cada ilha em documento.ilhas():
    gatilho = ilha.quando            // imediato | ocioso | visivel
    aguardar(gatilho, ilha) entao:
        modulo  = importar(ilha.componente)          // código só desta ilha
        estado  = lerJSON(ilha.estadoInicial)        // sem nova busca
        modulo.adotar(ilha.nodoRaiz, estado)         // reaproveita a marcação existente
        ilha.marcarComoInterativa()

// melhoria progressiva sobre o envio nativo
aoHidratar(Comentarios):
    interceptar(form.submit) -> enviarSemRecarregar(); senão, deixar o envio nativo
```

Evento em região ainda inerte (fila de reexecução):

```
ouvinteGlobal(evento):
    ilha = ilhaMaisProxima(evento.alvo)
    se ilha.estaHidratada: deixar o tratador local agir
    senao:
        hidratarAgora(ilha, prioridade=alta)    // síncrono ou em fatia curta
        reexecutar(evento)                      // após hidratar
```

Regra de duas passagens para valor dependente do cliente:

```
componente HoraLocal:
    estado pronto = falso
    aoHidratar: pronto = verdadeiro
    renderizar:
        se nao pronto: devolve "--:--"       // igual ao servidor
        senao: devolve formatar(agora(), fusoDoCliente)
```

## Referências

**Livros**

- Jeremy Keith, *Resilient Web Design*, cap. 5 "Layers" e cap. 6 "Steps" — https://resilientwebdesign.com/ — embasa: melhoria progressiva e camadas como base de resiliência (a página aberta trouxe apenas o sumário e a forma de leitura; o conteúdo dos capítulos foi tratado por conhecimento consolidado, confirmado pelo artigo de Gustafson abaixo) (não aberto: citado por conhecimento consolidado, capítulo 5)
- Lydia Hallie e Addy Osmani, *Learning Patterns*, seções sobre padrões de renderização e hidratação (não aberto: citado por conhecimento consolidado; a versão do site patterns.dev não pôde ser acessada nesta sessão por falha de DNS) — embasa: catálogo de padrões de ilhas e hidratação progressiva, confirmado pelos artigos de Miller/Osmani abaixo

**Artigos/papers**

- Jason Miller e Addy Osmani, "Rendering on the Web" — https://web.dev/articles/rendering-on-the-web — embasa: custo da hidratação, problema de duplicação ("um app pelo preço de dois"), hidratação progressiva e parcial, variante trisomórfica, métricas afetadas
- Jason Miller, "Islands Architecture" — https://jasonformat.com/islands-architecture/ — embasa: definição de ilhas, hidratação independente sem raiz, relação com hidratação progressiva e melhoria progressiva
- Aaron Gustafson, "Understanding Progressive Enhancement" — https://alistapart.com/article/understandingprogressiveenhancement/ — embasa: camadas de conteúdo, apresentação e comportamento; diferença para degradação elegante
- Equipe do grupo de trabalho do framework (discussão 37 sobre SSR com streaming e hidratação seletiva) — https://github.com/reactwg/react-18/discussions/37 — embasa: os três bloqueios do SSR clássico (dados, código, interação), hidratação seletiva por fronteira e priorização por interação do usuário

**Blogs**

- Miško Hevery, "Hydration is pure overhead" (blog da Builder.io) — https://www.builder.io/blog/hydration-is-pure-overhead — embasa: o que o servidor descarta (comportamento e local), fase de recuperação, hidratação "push" versus retomada "pull"

**Sites/guias de referência**

- Documentação de conceitos de ilhas (Astro) — https://docs.astro.build/en/concepts/islands/ — embasa: ilhas, estratégias de carregamento (imediato, ocioso, visível), ilhas de servidor, estado compartilhado, benefícios de cache
- Documentação de retomada (Qwik) — https://qwik.dev/docs/concepts/resumable/ — embasa: serialização de ouvintes e estado na marcação, ouvinte global único, carregamento sob demanda e limites de serialização
- Documentação de `hydrateRoot` (React) — https://react.dev/reference/react-dom/client/hydrateRoot — embasa: regra de saída idêntica, causas de divergência, supressão limitada a um nível, renderização em duas passagens, coleta de erros recuperáveis
