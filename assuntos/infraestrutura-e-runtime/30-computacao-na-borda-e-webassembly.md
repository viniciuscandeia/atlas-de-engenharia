---
assunto: infraestrutura-e-runtime
topico: computacao-na-borda-e-webassembly
resumo: "Executar lógica perto do usuário em ambientes isolados e limitados, tratar estado e consistência longe do banco central, implantar globalmente e usar WebAssembly como unidade portátil e isolada de execução e de extensão."
quando_ler: "ao decidir se uma lógica deve rodar na borda em vez de numa região central, ao projetar estado ou escrita para funções de borda, ao implantar código em muitos pontos de presença ou ao permitir plug-ins de terceiros executados em sandbox."
relacionados: [infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/08-mecanica-de-execucao-sem-servidor, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura, escalabilidade-e-performance, arquitetura-e-estilos, sistemas-distribuidos-e-consistencia, observabilidade-e-operacao, seguranca-por-design]
---
# Computação na borda e WebAssembly

## Conceitos

**Computação na borda**: executar código em pontos de presença próximos do usuário ou do dispositivo, em vez de numa região central. O ganho é latência de ida e volta menor para o usuário e menos tráfego até a origem. O custo é que o código passa a ficar longe dos dados de verdade.

**Modelo mental**: a borda é uma camada de decisão e transformação sobre o caminho da requisição, não uma segunda região onde a aplicação inteira vive. Cada ponto de presença executa o mesmo artefato; o estado autoritativo continua em poucos lugares.

**Casos de uso que ganham**:
- Roteamento, redirecionamento e reescrita de requisições.
- Autenticação e autorização leves (validar assinatura de token, checar lista de bloqueio replicada) antes de chegar à origem.
- Personalização baseada em geografia, idioma, dispositivo ou cookie.
- Transformação de resposta (cabeçalhos, redimensionamento, montagem de fragmentos).
- Testes A/B e feature flags avaliados sem consultar a origem.
- Limitação de taxa grosseira e filtragem de tráfego abusivo.

**Casos de uso que pioram**: lógica que faz várias idas e voltas ao banco central. Cada consulta ganha a latência borda→região, e N consultas sequenciais ficam mais lentas do que rodar tudo perto do banco.

**Ambiente de execução típico**: milhares de unidades de código isoladas dentro de um mesmo processo de runtime (isolamento por memória do próprio runtime de linguagem ou do Wasm, não por processo nem por máquina virtual). Resultado: partida a frio na ordem de milissegundos e pouca memória por instância, ao custo de restrições:
- Tempo de CPU por requisição limitado (a espera de rede costuma não contar).
- Memória por instância limitada (da ordem de uma centena de MB, 128 MB no provedor consultado, incluindo memória do Wasm).
- Sem sistema de arquivos, sem processos filhos, sem binários arbitrários.
- Limite de subrequisições por invocação e de tamanho do artefato.
- Escopo global com tempo de inicialização limitado.
- Código só em linguagens do runtime ou compiláveis para Wasm; código legado não recompilável não roda.

**Estado na borda**: há três famílias.
1. **Chave-valor eventual com cache**: dados ficam em poucos locais centrais e são cacheados na borda após o primeiro acesso. Escrita não propaga imediatamente; a visibilidade em outras localidades pode levar de segundos a mais de um minuto. Serve para leitura intensa e escrita rara (configuração, preferências, listas de bloqueio).
2. **Objetos com afinidade**: uma instância nomeada, de execução única (single-threaded), com armazenamento privado transacional e fortemente consistente, ancorada num ponto de presença. Todas as requisições para aquela chave vão para a mesma instância. Serve para coordenação (sala, contador, limitador, fila por entidade).
3. **Réplicas de leitura do banco**: leitura local com defasagem de replicação; escrita roteada à primária.

**WebAssembly (Wasm)**: formato binário portátil de instruções, executado numa máquina virtual com memória linear isolada, verificação de limites e fluxo de controle verificado. Um módulo só alcança o mundo exterior por funções importadas que o hospedeiro decide fornecer. Fora do navegador, o sistema de interfaces padronizado (WASI) define APIs baseadas em capacidades: o módulo começa sem autoridade ambiente (sem arquivos, rede ou relógio) e só recebe o que o hospedeiro concede.

**Modelo de componentes**: camada sobre módulos Wasm que define interfaces tipadas independentes de linguagem, "mundos" (conjunto de importações e exportações de um componente) e composição de componentes escritos em linguagens diferentes sem serviços de rede entre eles. A versão estável atual das interfaces de sistema usa o modelo de componentes e, na linha mais recente, tipos nativos para assincronia.

**Propriedades úteis do Wasm**: portabilidade entre arquiteturas, partida rápida, tamanho pequeno, isolamento por padrão, política de acesso por capacidade e neutralidade de linguagem. **Limitações**: sem garantia contra ataques de canal lateral e de tempo; condições de corrida do tipo verificação-e-uso continuam possíveis; reutilização de código por chamadas indiretas ainda é possível dentro do módulo; o ecossistema de interfaces ainda evolui (threads, assincronia, acesso a rede variam por hospedeiro); coleta de lixo e depuração dependem de maturidade da cadeia de ferramentas.

## Regras

1. **DEVE** avaliar a carga pelo número de viagens ao dado autoritativo: lógica com zero ou uma ida ao banco central pode ir à borda; lógica com várias idas sequenciais **DEVE** ficar perto do banco. Porque: a latência borda→origem multiplica por cada consulta e anula o ganho.
2. **DEVE** projetar dentro dos limites de CPU, memória, subrequisições, tamanho de artefato e tempo de inicialização do ambiente, e testar sob esses limites antes de implantar. Porque: estourar um limite derruba a requisição com erro, não degrada.
3. **DEVE** manter o código de borda sem estado local entre requisições; estado vive em armazenamento explícito. Porque: instâncias são efêmeras, replicadas e reiniciadas a qualquer momento.
4. **DEVE** classificar cada dado levado à borda por tolerância à defasagem (segundos, minutos, nunca) e escolher o mecanismo de estado de acordo. Porque: armazenamento eventual com cache entrega valores velhos por tempo não limitado ao instante da escrita.
5. **DEVE** rotear toda escrita que exija consistência para um único ponto autoritativo (banco central ou objeto com afinidade), nunca gravar em réplicas de borda concorrentes. Porque: escritas concorrentes em múltiplas localidades divergem sem resolução de conflito.
6. **DEVE** definir comportamento de falha para quando a origem, o armazenamento ou a própria borda estiver indisponível (falhar aberto, falhar fechado ou degradar), por caso de uso. Porque: autenticação que falha aberta é falha de segurança; roteamento que falha fechado é indisponibilidade total.
7. **DEVE** versionar o artefato de borda de forma imutável, com implantação gradual (percentual de tráfego ou região piloto), reversão a uma versão anterior em uma operação e mesma versão em todos os pontos de presença como alvo final. Porque: propagação global leva tempo e um defeito se espalha por todo o mundo.
8. **DEVE** emitir logs, métricas e rastros com identificador de versão, ponto de presença e correlação com a requisição, e exportá-los para fora da borda com amostragem. Porque: não há máquina para entrar e o volume por ponto de presença é enorme.
9. **DEVE** conceder a módulos Wasm apenas as capacidades mínimas necessárias (sem rede, sem arquivos, sem relógio de alta resolução quando não for preciso) e impor limites de combustível/CPU, memória e tempo. Porque: o sandbox protege o hospedeiro, mas não impede consumo de recursos nem abuso das capacidades concedidas.
10. **DEVE** tratar plug-ins de terceiros em Wasm como código não confiável: interface mínima e estável, validação de toda entrada e saída que cruza a fronteira, limite de recursos por chamada e isolamento por instância. Porque: o isolamento de memória não cobre canais laterais nem esgotamento de recursos.
11. **DEVERIA** definir a fronteira de extensão como uma interface tipada e versionada (contrato de mundo), não como funções ad hoc. Porque: permite compor e trocar plug-ins escritos em linguagens diferentes sem recompilar o hospedeiro.
12. **DEVERIA** manter na borda apenas a decisão e delegar o trabalho pesado à região central. Porque: preserva a latência baixa e reduz o risco de estourar limites.
13. **DEVERIA** usar chave de cache e invalidação explícitas para dados lidos na borda, com tempo de vida curto para dados sensíveis a defasagem. Porque: sem invalidação, a defasagem é desconhecida.
14. **DEVERIA** assinar e verificar artefatos Wasm e fixar versões de interfaces. Porque: o módulo é código executável vindo de fora do hospedeiro.
15. **EVITAR** portar a aplicação inteira para a borda. Porque: a borda é um subconjunto restrito; a aplicação acaba espalhada, difícil de depurar e longe dos dados.
16. **EVITAR** depender de ordem ou de visibilidade imediata entre duas localidades de borda. Porque: não há relógio nem ordenação global entre pontos de presença.
17. **EVITAR** dependência de recursos do ambiente que não são portáveis (bibliotecas nativas, acesso direto a disco, threads). Porque: prende a lógica ao fornecedor e quebra no Wasm.
18. **EVITAR** tratar Wasm como substituto de contêiner para qualquer carga. Porque: cargas com muitas chamadas de sistema, bibliotecas nativas ou threads maduras ainda dependem de contêiner ou máquina virtual (ver [isolamento e virtualização](./04-isolamento-e-virtualizacao.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A lógica decide, roteia ou transforma usando dados pequenos e quase estáticos | Execute na borda | Execute na região central |
| A lógica faz 2 ou mais consultas sequenciais ao banco central | Mantenha perto do banco | Borda com 1 consulta ou cache |
| Dados são lidos muito e escritos raramente, tolerando defasagem de segundos a minutos | Armazenamento chave-valor eventual com cache | Objeto com afinidade ou banco central |
| Precisa de ordem, atomicidade ou contador exato por entidade | Objeto com afinidade (um escritor por chave) | Banco central com transação |
| Leitura precisa ser local e a defasagem de replicação é tolerável | Réplica de leitura próxima | Leitura na primária |
| Escrita com consistência forte e usuário distante | Roteie a escrita à primária e aceite a latência | Reduza escritas síncronas com fila assíncrona |
| Latência de partida a frio é crítica e a carga é curta | Isolate de runtime ou Wasm | Contêiner com instâncias aquecidas |
| Precisa de binário nativo, muitas chamadas de sistema ou threads maduras | Contêiner ou máquina virtual regional | Compilar para Wasm se possível |
| Precisa de plug-ins de terceiros em linguagens variadas | Wasm com interface tipada e capacidades mínimas | Processo isolado ou serviço separado |
| Plug-in é código de confiança total do mesmo time | Biblioteca ou módulo comum | Wasm se quiser isolamento de falhas |
| Defeito na borda causa impacto global | Implante gradual com reversão imediata | Implante por região piloto primeiro |
| O artefato precisa rodar em borda, servidor e dispositivo | Wasm com interfaces de sistema padronizadas | Binário por plataforma |

> Nota (posição minoritária): há quem defenda levar também o banco de dados à borda (bancos distribuídos globalmente ou réplicas multi-região graváveis), de modo que a lógica não fique longe dos dados. É viável com resolução de conflito ou consenso global, mas troca a latência de leitura por latência ou complexidade de escrita; a posição dominante é manter a borda leve e o estado autoritativo concentrado ou particionado por entidade.

> Nota (posição minoritária): Wasm no servidor é apresentado por parte da comunidade como substituto geral de contêineres. A posição dominante é de complemento: bom para unidades pequenas, de partida rápida e isolamento forte; limitado para cargas com dependência de sistema operacional.

## Checklist

**Ao planejar**
- [ ] A carga faz no máximo uma ida ao dado autoritativo por requisição, ou usa cache com defasagem aceita.
- [ ] Limites do ambiente (CPU, memória, subrequisições, tamanho, inicialização) levantados e comparados com o orçamento da lógica.
- [ ] Cada dado levado à borda tem tolerância de defasagem declarada e mecanismo de estado escolhido.
- [ ] Caminho de escrita definido (qual ponto é autoritativo, qual latência o usuário distante aceita).
- [ ] Comportamento de falha definido por caso de uso (aberto, fechado ou degradado).
- [ ] Estratégia de implantação gradual, versão imutável e reversão definidas.
- [ ] Observabilidade planejada (identificador de versão e de ponto de presença, amostragem, exportação).
- [ ] Para Wasm: capacidades mínimas, limites por chamada, interface tipada e versionada, fonte confiável do módulo.
- [ ] Alternativa sem borda comparada (cache de CDN, região central mais próxima) antes de decidir.

**Ao revisar**
- [ ] Nenhum estado em memória local reutilizado entre requisições.
- [ ] Nenhuma sequência de consultas ao banco central dentro do caminho da borda.
- [ ] Nenhuma escrita concorrente em armazenamento eventual para dados que exigem consistência.
- [ ] Segredos e credenciais da borda restritos e rotacionáveis; nenhum dado pessoal em logs exportados.
- [ ] Tempo de vida de cache e invalidação explícitos.
- [ ] Teste sob os limites reais do ambiente (CPU, memória, tamanho).
- [ ] Reversão testada e mais rápida que a propagação do defeito.
- [ ] Módulos Wasm de terceiros executam com capacidades mínimas e limite de recursos; entradas e saídas da fronteira validadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função de borda faz várias consultas seguidas ao banco central e a página fica mais lenta que antes | Mova a lógica para perto do banco ou agregue as consultas em uma só chamada |
| Usuário não vê a própria alteração por até minutos | Leia o valor autoritativo após escrita ou use objeto com afinidade para essa chave |
| Contador ou limitador impreciso entre localidades | Centralize por chave em objeto com afinidade ou aceite aproximação declarada |
| Erro de limite excedido (CPU ou memória) em picos | Reduza o trabalho na borda, mova o pesado para a região central, meça CPU real |
| Defeito se espalha para todas as localidades de uma vez | Implantação gradual por percentual ou região e reversão em uma operação |
| Impossível reproduzir problema que só ocorre em uma localidade | Registre versão e ponto de presença em cada log e rastro e habilite replay local com o mesmo runtime |
| Autenticação na borda falha aberta quando o armazenamento cai | Falhar fechado para decisões de segurança, com cache local de última chave válida |
| Aplicação inteira portada à borda e espalhada em dezenas de funções | Devolva à região o que depende de dados; deixe na borda só decisão e transformação |
| Plug-in de terceiro consome CPU ou memória do hospedeiro | Limite de combustível/CPU, memória e tempo por chamada; instância por invocação |
| Plug-in recebe rede e arquivos "por conveniência" | Revogue; conceda por capacidade só o necessário |
| Dependência de biblioteca nativa quebra ao compilar para Wasm | Troque por equivalente compatível ou mantenha o componente em contêiner |
| Cada fornecedor de borda exige código diferente, sem portabilidade | Isole a lógica de negócio em módulo Wasm ou biblioteca pura e crie um adaptador fino por fornecedor |

## Exemplo agnóstico

Autenticação e personalização na borda, com estado eventual para configuração e objeto com afinidade para contador por usuário:

```
handler(requisição):
  # 1. decisão local, sem ir à origem
  token = requisição.cabeçalho("autorização")
  se não verificar_assinatura(token, chave_pública_em_cache):
      retornar resposta(401)               # falha fechada para segurança

  # 2. configuração lida de armazenamento eventual com cache (defasagem tolerada)
  config = armazenamento_eventual.ler("config:v" + versao_artefato, ttl=60s)
  se config ausente:
      config = padrão_embutido_no_artefato  # degrada, não derruba

  # 3. teste A/B determinístico, sem consulta
  variante = hash(token.sujeito + config.experimento) mod 2

  # 4. contador exato por usuário: um escritor por chave
  objeto = objetos_com_afinidade.obter(nome="limite:" + token.sujeito)
  permitido = objeto.chamar("consumir", limite=config.limite)
  se não permitido:
      retornar resposta(429)

  # 5. no máximo UMA ida à origem
  resposta = origem.buscar(requisição, cabeçalho_extra={variante, versao_artefato})
  registrar(versão=versao_artefato, ponto_de_presença=local(), id_requisição)
  retornar transformar(resposta, variante)
```

Extensão por plug-in em Wasm com capacidades mínimas:

```
interface plugin_de_transformação:       # contrato tipado e versionado
  função transformar(entrada: bytes, contexto: registro) -> resultado<bytes, erro>

hospedeiro.carregar(módulo, versão_da_interface="1.x",
    capacidades=[],                        # nenhuma: sem rede, sem arquivos, sem relógio
    limites={combustível: N, memória_max: M, tempo_max: T})
saída = hospedeiro.chamar(instância_nova, "transformar", validar(entrada))
se saída é erro ou excedeu limite: usar_saída_padrão_e_registrar()
validar_saída(saída)
```

## Referências

**Livros**
- Brian Sletten, *WebAssembly: The Definitive Guide*, caps. sobre WebAssembly no servidor, WASI e segurança — https://www.google.com/books/feeds/volumes?q=isbn:9781492089834 (aberto apenas o registro bibliográfico; o texto não foi aberto: citado por conhecimento consolidado) — embasa: Wasm como unidade portátil e isolada no servidor e em plug-ins; as regras de capacidade e de limites de recursos estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**
- Varghese et al., *Challenges and Opportunities in Edge Computing* (IEEE SmartCloud 2016) — https://arxiv.org/abs/1609.01967 — embasa: definição de computação na borda como deslocamento de carga do data center central para nós próximos do dispositivo e a motivação por qualidade de serviço e de experiência. (Substitui o artigo de Shi et al. sugerido, cujo conteúdo não foi aberto.)

**Blogs**
- Cloudflare, *Cloud Computing without Containers* — https://blog.cloudflare.com/cloud-computing-without-containers/ — embasa: isolates versus contêineres, partida a frio em milissegundos, memória por instância, limitações (sem binários arbitrários, dependência do runtime); números são afirmações do autor.

**Sites/guias de referência**
- Cloudflare Workers, *Limits* — https://developers.cloudflare.com/workers/platform/limits/ — embasa: tipos de limites de CPU, memória, subrequisições, tamanho de artefato e tempo de inicialização na borda.
- Cloudflare Workers KV, *How KV works* — https://developers.cloudflare.com/kv/concepts/how-kv-works/ — embasa: chave-valor eventual com cache, defasagem de 60 segundos ou mais, quando usar e quando não usar.
- Cloudflare Durable Objects, *What are Durable Objects* — https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/ — embasa: objetos com afinidade, armazenamento fortemente consistente, execução única, localização perto do primeiro acesso.
- WebAssembly.org, *Security* — https://webassembly.org/docs/security/ — embasa: sandbox, memória linear, imports declarados, verificação de fluxo de controle e limitações (canais laterais, corridas, reutilização de código).
- WASI.dev — https://wasi.dev/ — embasa: modelo baseado em capacidades, marcos de versão e interfaces padronizadas.
- Bytecode Alliance, *Component Model — Introduction* — https://component-model.bytecodealliance.org/introduction.html — embasa: modelo de componentes, plataformas hospedeiras e suporte a assincronia na linha mais recente.
