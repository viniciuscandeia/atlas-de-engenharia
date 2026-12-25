---
assunto: tempo-dinheiro-e-identificadores
topico: identificadores-aleatorios
resumo: "Como dimensionar, gerar, armazenar e usar IDs gerados por aleatoriedade sem coordenação: bits de entropia, probabilidade de colisão, fonte de aleatoriedade, custo em índices ordenados e limites como mecanismo de segurança."
quando_ler: "ao escolher IDs que serão gerados em vários nós sem coordenação, ao decidir entre ID aleatório e sequencial, ao diagnosticar duplicatas inesperadas ou lentidão de inserção por chave aleatória, ou ao expor IDs em URLs e APIs."
relacionados: [tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/09-indices, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados]
---
# Identificadores aleatórios: entropia, colisão e localidade

## Conceitos

**ID aleatório** é um identificador cujos bits vêm de uma fonte de aleatoriedade, sem consultar um registro central nem outro nó. Unicidade não é garantida: é *probabilística*. O que o projetista controla é o tamanho do espaço (bits de entropia) e a qualidade da fonte. O critério de escolha entre famílias de ID está em [10-propriedades-e-criterios-de-identificadores](./10-propriedades-e-criterios-de-identificadores.md); aqui só se trata da família "aleatório".

**Entropia útil.** Um ID de *b* bits aleatórios tem espaço N = 2^b. Bits fixos (versão, variante, prefixo de tipo, carimbo) não contam. O identificador universalmente único padronizado (128 bits) na versão puramente aleatória reserva 6 bits para versão e variante e entrega **122 bits aleatórios**. A versão ordenável por tempo do mesmo padrão tem 74 bits aleatórios, dos quais parte pode ser tomada por contador. Quem mede colisão deve contar apenas os bits realmente aleatórios.

**Paradoxo do aniversário.** A colisão aparece antes do que a intuição sugere, porque o número de pares cresce com n². Com n IDs gerados num espaço N (n ≪ N):

```
p(colisão) ≈ 1 − exp(−n² / (2N))  ≈  n² / (2N)      (p pequeno)
n(p)       ≈ sqrt(2N · ln(1/(1−p)))
n(50%)     ≈ 1,1774 · sqrt(N)
bits necessários  b ≥ 2·log2(n) + log2(1/p) − 1
```

Consequência: a segurança contra colisão vale o *quadrado* do volume. Dobrar o volume quadruplica o risco; dobrar o risco aceitável economiza 1 bit; multiplicar o volume por 1000 custa cerca de 20 bits.

Tabela de referência (n = quantidade de IDs gerados no sistema inteiro, durante toda a vida dos dados):

| Bits aleatórios | n para p = 10⁻¹² | n para p = 10⁻⁹ | n para p = 50% |
|---|---|---|---|
| 32 | ~2 | ~3 | 7,7×10⁴ |
| 64 | 6,1×10³ | ~1,9×10⁵ | 5,1×10⁹ |
| 96 | 4,0×10⁸ | ~1,3×10¹⁰ | 3,3×10¹⁴ |
| 122 | ~3,3×10¹² | 1,03×10¹⁴ | 2,7×10¹⁸ |
| 128 | 2,6×10¹³ | ~8,3×10¹⁴ | 2,2×10¹⁹ |

(Valores de 64, 96 e 128 bits: tabela da Wikipedia sobre o paradoxo; 32 bits para 10⁻⁹ e as colunas de 122 bits derivam da fórmula acima. 122 bits e 10⁻⁹ dão cerca de 103 trilhões de IDs.)

Bits necessários para risco total de 10⁻⁹ durante a vida do sistema:

| Volume total n | Bits mínimos | Escolha prática |
|---|---|---|
| 10⁶ | ~69 | 80 |
| 10⁹ | ~89 | 96 a 122 |
| 10¹² | ~109 | 122 |
| 10¹⁵ | ~129 | não cabe em 122: exigir outro mecanismo (ver Decisões) |

**Dois riscos de natureza diferente.** (1) Colisão *estatística*: sorte, calculável pela fórmula. (2) Colisão *sistêmica*: a fonte não é aleatória como se supõe (semente pequena, estado de gerador duplicado após clonar máquina ou bifurcar processo, relógio usado como semente). A fórmula só vale se a fonte entrega bits independentes e uniformes; sob falha sistêmica a colisão deixa de ser raridade astronômica e vira rotina. Na prática, falhas reais de colisão vêm quase sempre do segundo grupo, nunca do primeiro.

**Qualidade da fonte.** O que importa é a imprevisibilidade (min-entropia), não passar em testes estatísticos. Gerador linear congruente ou de registrador de deslocamento tem estado recuperável a partir de poucas saídas e semente de poucos bits gera um conjunto minúsculo de sequências. Misturar não cria entropia: a saída é limitada pela entropia da entrada. A prática correta é usar o gerador criptograficamente seguro do sistema operacional, semeado por hardware ou pelo próprio núcleo, e deixá-lo cuidar do reabastecimento.

**Localidade.** Estruturas ordenadas (árvores de índice) são rápidas quando inserções caem perto umas das outras: a página-folha "quente" fica em memória. Um ID uniformemente aleatório espalha as inserções por *todas* as folhas, com três efeitos medidos pelas fontes: (a) quando o índice excede a memória disponível, quase toda inserção exige uma leitura e uma escrita de página; (b) páginas dividem fora de ordem e ficam com baixa taxa de preenchimento (fragmentação, índice maior); (c) mais páginas modificadas por unidade de dado inserido, logo mais volume de log de escrita antecipada e de replicação (amplificação de escrita). Com índice que cabe em memória o custo é pequeno; ele aparece com a escala.

**Tamanho e representação.** 128 bits = 16 bytes em binário; a forma textual canônica (hexadecimal com hífens) usa 36 caracteres, 2,25 vezes mais. O tamanho da chave primária se multiplica: em estruturas onde cada índice secundário repete a chave primária, uma chave larga é copiada em cada índice. Chave de 16 bytes comparada com inteiro de 8 bytes é o dobro de espaço por cópia; chave textual de 36 bytes é 4,5 vezes. Comparação de texto também é mais lenta que a de inteiros.

**Imprevisibilidade ≠ autorização.** ID aleatório dificulta *enumeração* (adivinhar o próximo), mas o padrão de UUID veda explicitamente o uso como capacidade de segurança: posse do ID não pode conceder acesso. Segredos e tokens de sessão são outro assunto (ver [seguranca-por-design](../seguranca-por-design/) e [identidade-e-acesso](../identidade-e-acesso/)).

## Regras

1. **DEVE** dimensionar os bits aleatórios a partir do volume total esperado durante a vida dos dados e de um risco de colisão aceito, usando n²/(2N). Porque: sem conta, o tamanho é escolhido por hábito e o risco é desconhecido.
2. **DEVE** contar apenas bits aleatórios no cálculo, descontando versão, variante, prefixo de tipo, carimbo e contador. Porque: 128 bits de formato podem valer 122 ou 74 bits de entropia.
3. **DEVE** usar o gerador de números aleatórios criptograficamente seguro da plataforma, nunca gerador de uso geral semeado por relógio, PID ou contador. Porque: a semente pequena colapsa o espaço efetivo e torna a sequência previsível e repetível.
4. **DEVE** garantir que estado de gerador copiado (imagem de máquina, snapshot, clone de contêiner, `fork` de processo, execução replicada de teste) seja reinicializado ou ressemeado em cada cópia. Porque: dois processos com o mesmo estado emitem exatamente a mesma sequência e colidem de forma determinística.
5. **DEVE** impor restrição de unicidade na coluna ou no repositório que armazena o ID, independentemente da probabilidade. Porque: a restrição transforma colisão residual ou falha sistêmica em erro detectável em vez de corrupção silenciosa (dois registros fundidos).
6. **DEVE** tratar violação de unicidade na inserção de ID aleatório como condição *anômala*: registrar com alerta, mas não repetir indefinidamente. Porque: uma colisão genuína é evento de ~10⁻⁹ ou menor; ocorrência repetida indica fonte quebrada, e repetir esconde o defeito. Uma única nova tentativa com novo ID é aceitável quando o custo de falha da operação é alto.
7. **DEVE** armazenar o ID de 128 bits como valor binário de 16 bytes quando o repositório oferecer tipo adequado. Porque: o padrão recomenda binário; texto usa 36 bytes por valor, replicados em todos os índices e chaves estrangeiras. A exceção é a coluna que guarda ID prefixado de vários tipos ou de outro sistema ([14](./14-identificadores-expostos-e-legiveis.md), regra 11).
8. **DEVE** converter para a forma textual somente nas bordas (API, log, interface) e tratar o valor como opaco no interior. Porque: parsear UUID interno acopla o código a um layout que muda entre versões.
9. **DEVE NÃO** usar ID aleatório (nem outro ID) como credencial: toda leitura e escrita por ID exige verificação de autorização do solicitante sobre o recurso. Porque: o padrão proíbe uso como capacidade de segurança, e IDs vazam por logs, referências e URLs.
10. **DEVERIA** preferir 122 bits de um gerador seguro a esquemas caseiros com menos bits quando o volume pode crescer além de 10⁹. Porque: custo de 16 bytes é baixo frente ao custo de migrar IDs.
11. **DEVERIA** evitar ID puramente aleatório como chave de agrupamento (a que define a ordem física) em tabelas grandes, de muita escrita e com muitos índices; usar chave interna sequencial ou ordenável por tempo e o ID aleatório como chave externa única. Porque: o custo de localidade cresce com o tamanho do índice. Ver [13-identificadores-ordenaveis-por-tempo](./13-identificadores-ordenaveis-por-tempo.md) e [banco-de-dados/09-indices](../banco-de-dados/09-indices.md).
12. **DEVERIA** usar ID aleatório de tamanho reduzido (64 bits ou menos) somente com unicidade imposta pelo repositório e com a conta de colisão documentada. Porque: 64 bits chegam a 50% de colisão com ~5×10⁹ IDs; 10⁻⁶ já com ~6×10⁶.
13. **DEVERIA** gerar o ID na camada de aplicação quando se precisa dele antes da persistência (idempotência, associação de entidades em lote). Porque: elimina viagem de ida e volta ao repositório para obter a chave.
14. **EVITAR** rotular versão determinística (derivada de nome, com hash) como aleatória, ou usá-la como chave primária quando o nome-fonte pode mudar. Porque: o padrão desaconselha chaves derivadas de entrada mutável.
15. **EVITAR** usar a presença de bits de carimbo ou de identificador de nó em IDs que não devem vazar quem os gerou ou quando. Porque: versões baseadas em MAC ou tempo expõem a máquina de origem e o instante de criação.
16. **EVITAR** reduzir IDs aleatórios a prefixos curtos (truncamento, hash curto para exibição) em contextos de unicidade. Porque: truncar a 32 bits já colide com dezenas de milhares de valores.
17. **EVITAR** ordenar, paginar ou inferir ordem cronológica por ID aleatório. Porque: a ordem não tem significado; paginar exige coluna própria (carimbo de criação) ou cursor sobre chave ordenável.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Vários nós geram IDs sem coordenação e o volume total é menor que ~10¹² | 122 bits aleatórios de gerador seguro, restrição de unicidade | Se há coordenação barata e confiável, considerar sequencial ou faixas alocadas ([11-identificadores-sequenciais](./11-identificadores-sequenciais.md)) |
| Volume total exigiria mais de ~122 bits para o risco alvo (≥ 10¹⁵ itens) | Ampliar o ID (128+ bits aleatórios sem formato) ou compor ID aleatório com identificador de partição/nó | Aceitar risco maior só com decisão registrada |
| Tabela grande, escrita pesada, índice maior que a memória disponível | Chave de agrupamento interna ordenável; ID aleatório só como chave externa com índice único | Se a tabela é pequena ou de pouca escrita, ID aleatório direto é aceitável |
| Precisa ordenar por criação ou paginar por chave | ID ordenável por tempo ou coluna de carimbo | ID aleatório, com paginação por outra coluna |
| ID aparece em URL ou API pública | ID aleatório ou ofuscado **mais** verificação de autorização por recurso ([14-identificadores-expostos-e-legiveis](./14-identificadores-expostos-e-legiveis.md)) | Sequencial interno nunca exposto diretamente |
| Alguém argumenta "o ID é imprevisível, logo é seguro" | Rejeitar: autorizar por recurso; para segredos, usar mecanismo de credencial dedicado | n/a |
| Armazenar o ID de 128 bits | Tipo binário de 16 bytes; textual só na borda | Texto de 36 caracteres apenas onde o repositório não tem tipo binário e o volume é pequeno |
| Requisito de menor tamanho textual (URL, leitura humana) | Codificar os 128 bits em base maior (22 caracteres em base 64) ou usar menos bits conforme a conta | Hexadecimal com hífens só por compatibilidade |
| Colisão teria impacto alto (financeiro, segurança física) | Máxima entropia + unicidade imposta + idempotência por chave de negócio | Para registros de baixo impacto (log, métrica), risco de 10⁻⁶ pode bastar |
| Gerador pode estar em imagem clonada ou processo bifurcado | Ressemear em cada instância, testar emissão de duplicatas entre clones | n/a |

> Nota (posição minoritária): parte dos praticantes argumenta que o custo de localidade do ID aleatório é superestimado para tabelas que cabem na memória e que a simplicidade vale mais que formatos ordenáveis; as fontes consultadas concordam que o custo só aparece com índices maiores que a memória. Outra posição minoritária defende que a colisão estatística de 122 bits é "física e não digna de código", dispensando restrição de unicidade; a posição dominante (e a regra 5) mantém a restrição porque ela também detecta falhas sistêmicas, que são a causa real de duplicatas.

## Checklist

**Ao planejar**

- [ ] Volume total de IDs durante a vida dos dados estimado (com margem de 10×).
- [ ] Risco de colisão aceito escrito, e bits necessários calculados com n²/(2N).
- [ ] Bits aleatórios efetivos contados (descontando formato e prefixos).
- [ ] Fonte de aleatoriedade identificada: gerador seguro da plataforma em todos os ambientes (inclusive jobs, funções efêmeras e dispositivos).
- [ ] Plano para estado de gerador clonado: imagem, snapshot, bifurcação de processo, contêineres iniciados de um mesmo estado.
- [ ] Decidido se o ID é chave de agrupamento, chave externa ou ambos.
- [ ] Tamanho do índice versus memória projetado para a escala final.
- [ ] Representação decidida: binária no armazenamento, textual nas bordas.
- [ ] Decidido se o ID será exposto e qual verificação de autorização o acompanha.

**Ao revisar**

- [ ] Existe restrição de unicidade sobre o ID.
- [ ] Violação de unicidade em ID aleatório gera alerta e não laço de tentativa infinito.
- [ ] Nenhum gerador de uso geral, relógio ou contador alimenta a semente.
- [ ] Nenhum acesso a recurso é autorizado apenas por saber o ID.
- [ ] IDs não aparecem em texto de 36 bytes em tabelas grandes ou chaves estrangeiras sem justificativa.
- [ ] Nenhum código faz parsing de campos internos do ID, nem ordena por ele.
- [ ] Teste de duplicatas entre instâncias clonadas ou bifurcadas.
- [ ] Métricas de fragmentação, taxa de preenchimento e volume de log de escrita monitoradas em tabelas grandes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duplicatas de ID aparecem em rajadas, sempre em instâncias subidas da mesma imagem | Estado do gerador duplicado: ressemear na inicialização da instância e após bifurcação |
| IDs "aleatórios" de 32 bits (ou truncados) em tabela de milhões de linhas | Refazer a conta; estender para ≥ 64 bits e impor unicidade |
| Gerador semeado por relógio em milissegundos, PID ou contador | Trocar pelo gerador seguro da plataforma |
| Inserção desacelera de repente quando o índice passa da memória, com uso de E/S alto | Trocar chave de agrupamento por ordenável, manter ID aleatório como chave externa |
| Tabela com chave primária textual de 36 bytes e vários índices secundários | Armazenar em 16 bytes binários e/ou chave interna menor |
| Laço "gera novo ID até inserir sem erro" sem alerta | Limitar a uma nova tentativa e alertar; investigar fonte |
| "Link secreto" baseado só em ID aleatório concede acesso a dados | Exigir autorização por recurso, ou token de capacidade com expiração e revogação (ver [seguranca-por-design](../seguranca-por-design/)) |
| ID aleatório usado para ordenar listagem ou paginar por "id > último" | Paginar por carimbo + desempate, ou usar ID ordenável |
| Código que extrai versão ou bits de ID para decidir lógica de negócio | Tratar como opaco; guardar o dado em coluna própria |
| ID derivado de nome (hash) tratado como aleatório e usado como chave imutável | Usar ID aleatório gerado uma vez e armazenar a chave de negócio à parte |
| Teste unitário gera IDs com semente fixa e passa a depender de valores | Injetar o gerador como dependência substituível ([05-relogio-como-dependencia](./05-relogio-como-dependencia.md) mostra o padrão análogo) |

## Exemplo agnóstico

Dimensionamento e uso, em pseudocódigo neutro:

```
// 1. Dimensionar
volume_total  = 2e10            // IDs durante toda a vida (com margem)
risco_aceito  = 1e-9
bits_minimos  = 2*log2(volume_total) + log2(1/risco_aceito) - 1
              = 2*34.2 + 29.9 - 1 = ~97 bits
escolha       = 122 bits aleatórios        // folga de 25 bits

// 2. Geração: fonte segura da plataforma, 122 bits + versão/variante
function novo_id():
    bytes = fonte_aleatoria_segura(16)     // nunca semente de relógio/PID
    definir_versao(bytes, 4)
    definir_variante(bytes)
    return bytes                           // 16 bytes binários

// 3. Esquema: ID aleatório como chave externa; chave interna ordenável
tabela pedido:
    pk_interna   inteiro 64 bits, sequencial      // agrupamento físico
    id_externo   binário(16), UNICO, NAO NULO     // exposto/gerado na aplicação
    criado_em    instante UTC
    ...
indice unico em pedido(id_externo)

// 4. Inserção: colisão é anomalia, não fluxo normal
function criar_pedido(dados):
    tentativa = 0
    laço:
        id = novo_id()
        resultado = inserir(pedido, id_externo=id, ...)
        se resultado.ok: return id
        se resultado.violou_unicidade(id_externo):
            alertar("colisão de id_externo: investigar fonte")
            tentativa += 1
            se tentativa > 1: falhar()      // não repetir indefinidamente
        senão: propagar(resultado.erro)

// 5. Uso do ID em API: sempre com autorização por recurso
function obter_pedido(id_externo, solicitante):
    pedido = buscar_por_id_externo(id_externo)
    se pedido é nulo ou não autorizado(solicitante, pedido):
        return nao_encontrado()             // mesma resposta nos dois casos
    return pedido

// 6. Teste de clone: duas instâncias iniciadas do mesmo estado
instancia_a = iniciar_de_imagem(); instancia_b = iniciar_de_imagem()
ids = gerar(instancia_a, 1e5) U gerar(instancia_b, 1e5)
afirmar tamanho(ids) == 2e5                  // falha se o estado do gerador foi clonado
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 3 (estruturas de armazenamento e árvores de índice) e cap. 6 (particionamento, chaves) (não aberto: citado por conhecimento consolidado; as prévias do editor e de livros não estão acessíveis ao agente) — embasa: o custo de escrita aleatória em árvores ordenadas e a escolha de chave de partição; confirmado pelas fontes abertas Percona e pganalyze, abaixo.
- Alex Petrov, *Database Internals*, cap. 2 (B-Trees: divisão de página, taxa de preenchimento) — metadados confirmados em https://www.google.com/books/feeds/volumes?q=isbn:9781492040347 (sem páginas visíveis) (não aberto: citado por conhecimento consolidado) — embasa: divisão de página e fragmentação por inserção fora de ordem; confirmado por https://www.percona.com/blog/uuids-are-popular-but-bad-for-performance-lets-discuss/.

**Artigos/papers**

- IETF, *RFC 9562: Universally Unique IDentifiers (UUIDs)* — https://www.rfc-editor.org/rfc/rfc9562.html — embasa: 122 bits aleatórios na versão aleatória (seção 5.4), 74 na ordenável (5.7), colisão (6.7), geração distribuída (6.4), CSPRNG e ressemear após bifurcação (6.9), proibição de uso como capacidade de segurança (8), localidade (2.1, 6.11), armazenamento binário (6.13), opacidade (6.12).
- IETF, *RFC 4086: Randomness Requirements for Security* — https://www.rfc-editor.org/rfc/rfc4086.html — embasa: semente pequena, imprevisibilidade versus teste estatístico, misturar não cria entropia, evitar geradores lineares, fontes fracas (seções 2, 3.4, 5, 6).

**Blogs**

- Yves Trudeau, *MySQL UUIDs – Bad For Performance*, Percona — https://www.percona.com/blog/uuids-are-popular-but-bad-for-performance-lets-discuss/ — embasa: divisão de página e baixo preenchimento, cópia da chave em índices secundários, 36 versus 22 versus 16 bytes, comparação de texto 28 vezes mais lenta que inteiro, prefixo pseudo-ordenado.
- pganalyze, *UUIDs vs Serial for Primary Keys* — https://pganalyze.com/blog/5mins-postgres-uuid-vs-serial-primary-keys — embasa: amplificação de volume de log por divisão de página, inchaço de índice, recomendação de decidir primeiro aleatório versus sequencial.
- Brandur Leach, *Nanoglyphs 026: IDs* — https://brandur.org/nanoglyphs/026-ids — embasa: trocas entre sequência e UUID aleatório (localidade, cache, opacidade, geração distribuída), UUID híbrido com prefixo não aleatório. (O artigo "Identity Crisis" não foi localizado; usada a edição acima do mesmo autor.)

**Sites/guias de referência**

- Wikipedia, *Birthday problem* — https://en.wikipedia.org/wiki/Birthday_problem — embasa: fórmula p ≈ 1 − e^(−n²/2d), n(50%) ≈ 1,1774·√d, tabela de colisões de hash por bits.
- Wikipedia, *Universally unique identifier* — https://en.wikipedia.org/wiki/Universally_unique_identifier — embasa: 2,71×10¹⁸ UUIDs para 50% de colisão na versão aleatória, ~103 trilhões para 10⁻⁹, exposição de máquina e tempo nas versões baseadas em MAC e relógio.
