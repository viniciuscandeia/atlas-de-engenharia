---
assunto: tempo-dinheiro-e-identificadores
topico: identificadores-ordenaveis-por-tempo
resumo: "IDs com marca de tempo no prefixo, mais nó ou aleatoriedade e contador, que dão unicidade sem coordenação e ordem aproximada de criação: anatomia, monotonicidade, relógio que retrocede, nós, ponto quente, vazamento."
quando_ler: "ao escolher o formato de chave primária ou de ID público, ao projetar um gerador de IDs distribuído, ao usar o ID como cursor ou chave de partição por tempo, ou ao diagnosticar concentração de escrita no fim de um índice"
relacionados: [tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/09-indices, banco-de-dados/16-particionamento, banco-de-dados/18-sharding, sistemas-distribuidos-e-consistencia, apis-e-contratos]
---
# Identificadores ordenáveis por tempo

## Conceitos

**Definição.** Um identificador ordenável por tempo (também chamado k-ordenável, de "aproximadamente ordenado") é um valor de largura fixa cujos bits mais significativos carregam uma marca de tempo. Os bits restantes garantem unicidade sem consultar um coordenador central. Comparar dois IDs como inteiros sem sinal, ou como bytes em ordem big-endian, ou como texto em ordem lexicográfica, dá aproximadamente a ordem de criação.

**Problema que resolve.** Duas necessidades conflitam. Gerar IDs em qualquer nó, sem coordenação, exige espaço grande ou aleatoriedade (ver [12](./12-identificadores-aleatorios.md)). Inserir em índice ordenado de forma eficiente exige que chaves novas caiam perto das recentes (ver [banco-de-dados/09](../banco-de-dados/09-indices.md)). Sequências centralizadas dão localidade, mas viram gargalo e ponto único de falha (ver [11](./11-identificadores-sequenciais.md)). O ID ordenável por tempo troca uma parte do espaço por tempo para ter as duas propriedades ao mesmo tempo.

**Anatomia.** Três campos, sempre nesta ordem, do mais significativo para o menos significativo:

| Campo | Função | Compromisso |
|---|---|---|
| Tempo | Ordenação grosseira e localidade | Mais bits = vida útil maior; menos bits = mais espaço para unicidade. Resolução típica de 1 ms. |
| Nó ou aleatoriedade | Separar geradores concorrentes no mesmo instante | Nó explícito: sem colisão por construção, mas exige atribuição e coordenação mínima. Aleatoriedade: sem atribuição, mas colisão é probabilística. |
| Contador (sequência) | Separar IDs do mesmo gerador no mesmo instante e manter monotonicidade | Contador pequeno limita a taxa por unidade de tempo; contador grande reduz bits aleatórios. |

**Famílias de formato.**

| Família | Largura | Tempo | Restante | Tipo de ordenação |
|---|---|---|---|---|
| Estilo snowflake (64 bits, cabe em inteiro com sinal) | 64 | 41 bits em ms desde uma época própria (cerca de 69 anos) | 10 bits de nó (muitas vezes 5+5, centro de dados + trabalhador) e 12 bits de sequência (4096 por ms por nó) | Numérica; texto decimal só ordena se tiver largura fixa |
| Variante com fragmento lógico | 64 | 41 bits | 13 bits de fragmento lógico e 10 bits de sequência (1024 por ms por fragmento) | Numérica |
| UUID versão 7 (RFC 9562) | 128 | 48 bits em ms desde a época Unix | 4 bits de versão, 2 de variante, 12 bits (campo A) e 62 bits (campo B) para aleatoriedade e contador | Bytes big-endian; texto hexadecimal canônico ordena igual |
| ULID | 128 | 48 bits em ms desde a época Unix | 80 bits aleatórios | Texto de 26 caracteres em base 32 sem ambiguidade visual; ordena lexicograficamente |

Os 48 bits de tempo do UUID v7 e do ULID duram até o ano 10889. Os 41 bits do estilo snowflake duram cerca de 69 anos contados a partir da época escolhida, e a época é um parâmetro de projeto, não o ano 1970.

**Ordem aproximada, não causal.** Ordenar por ID é ordenar pelo relógio de parede de quem gerou o ID, truncado em milissegundos. Isso não é ordem causal. Dois nós com relógios diferentes geram IDs em ordem contrária à real. Dentro do mesmo milissegundo, nós diferentes não têm ordem entre si. Para ordenação causal use relógios lógicos ou híbridos (ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)).

**Monotonicidade.** Duas noções diferentes:

- *Por gerador*: cada ID produzido por uma instância é maior que o anterior da mesma instância, inclusive no mesmo milissegundo. Exige contador e estado.
- *Global*: todo ID novo é maior que todos os anteriores no sistema. Não é obtenível sem coordenação. Nenhum formato desta família promete isso.

**Estratégias de contador no mesmo instante** (RFC 9562, seção 6.2):

1. Contador dedicado de largura fixa, zerado a cada novo milissegundo e incrementado a cada ID.
2. Aleatório monotônico: o campo aleatório é inicializado com valor aleatório a cada novo milissegundo e depois incrementado. Incrementar por 1 torna o próximo ID adivinhável; incremento aleatório reduz isso.
3. Bits de precisão sub-milissegundo no lugar dos bits aleatórios mais significativos (até 12 bits de fração de milissegundo).

A RFC recomenda contador de 12 a 42 bits, tratamento de estouro (esperar o tempo avançar ou avançar o tempo lógico do gerador) e verificação de que cada ID novo é maior que o anterior.

**Por que a localidade importa.** Em índice ordenado em disco, inserir chave aleatória toca páginas espalhadas, expulsa páginas quentes do cache e gera mais escrita em log e em páginas. Inserir chave com prefixo de tempo toca quase sempre a mesma página final. A RFC 9562 cita diferenças de uma ordem de grandeza ou mais de desempenho entre chaves aleatórias e ordenadas por tempo. Um relato de produção de chave aleatória trocada por chave ordenada por tempo reportou queda de cerca de 50% na taxa de log de escrita antecipada e na E/S de escrita.

**O mesmo mecanismo que ajuda, prejudica.** Toda inserção na mesma região da chave concentra escrita. Em armazenamento particionado por faixa de chave, isso vira ponto quente (ver Regra 14).

## Regras

1. **DEVE** tratar o ID ordenável como ordenação aproximada e nunca como ordem causal ou de commit. Porque: relógios divergem entre nós e dois eventos no mesmo milissegundo não têm ordem definida. Ordem confiável vem de número de versão, sequência por agregado ou relógio lógico.
2. **DEVE** colocar o campo de tempo nos bits mais significativos e codificar em big-endian (ou em texto de largura fixa com alfabeto em ordem ASCII crescente). Porque: qualquer outra ordem de bytes ou alfabeto quebra a equivalência entre ordem de bytes e ordem temporal.
3. **DEVE** armazenar o ID em formato binário de largura fixa quando o armazenamento permitir, e em texto apenas na fronteira. Porque: o texto de 36 ou 26 caracteres ocupa mais que o dobro, e a comparação binária é mais rápida.
4. **DEVE** comparar IDs como bytes sem sinal ou como texto em ordem de código de caractere, nunca com collation por idioma. Porque: collation reordena maiúsculas, minúsculas e símbolos e destrói a ordem (ver [17](./17-ordenacao-de-texto.md)). Se o ID tiver parte maiúscula e minúscula, normalize para um só caso na entrada.
5. **DEVE** manter, por instância do gerador, o último instante emitido e um contador, e garantir que o ID emitido seja estritamente maior que o anterior da mesma instância. Porque: sem isso, IDs do mesmo milissegundo colidem ou saem fora de ordem.
6. **DEVE** definir comportamento explícito para estouro do contador no mesmo milissegundo: bloquear até o próximo milissegundo ou falhar com erro. Porque: voltar ao início do contador gera duplicata, e ignorar o estouro corrompe a unicidade. Nunca devolver ID duplicado conscientemente.
7. **DEVE** definir comportamento explícito para retrocesso do relógio de parede (ver Decisões). Porque: o gerador lê o relógio de parede, que pode retroceder por correção de sincronização, ajuste manual ou migração de máquina virtual (ver [05](./05-relogio-como-dependencia.md)). Sem política, o gerador reemite pares tempo+contador já usados.
8. **DEVE** obter o relógio por uma abstração injetável. Porque: o retrocesso e o estouro só são testáveis com relógio controlado (ver [05](./05-relogio-como-dependencia.md)).
9. **DEVE** garantir que dois geradores simultâneos nunca compartilhem o mesmo identificador de nó, quando o formato usa nó explícito. Porque: nó repetido com mesmo milissegundo e mesma sequência produz colisão certa, não probabilística.
10. **DEVE** escolher a época personalizada uma vez e registrá-la como parte do contrato do formato, quando o formato for de época própria. Porque: mudar a época depois reinterpreta todos os IDs antigos. Escolha uma época próxima do início do sistema, para consumir pouco do intervalo de vida útil.
11. **DEVE** documentar a data de esgotamento do campo de tempo e a taxa máxima por nó. Porque: o limite é invisível até estourar. Estilo snowflake: cerca de 4,1 milhões de IDs por segundo por nó com 12 bits de sequência; a época esgota em cerca de 69 anos.
12. **DEVERIA** preferir formato padronizado e de 128 bits com tempo na frente (como o UUID v7) quando o ecossistema de bancos, bibliotecas e validadores já suporta o tipo UUID. Porque: o tipo nativo evita código de conversão e o formato é reconhecido por ferramentas. Divergência: formatos de 64 bits cabem em coluna inteira e em JSON como número só se o consumidor suportar 64 bits (ver Regra 13).
13. **DEVE** transportar IDs de 64 bits como texto em JSON e em linguagens cuja representação numérica padrão seja ponto flutuante de 64 bits. Porque: acima de 2^53 inteiros perdem precisão e o ID chega alterado ao cliente.
14. **DEVERIA** avaliar, antes de adotar chave ordenada por tempo em armazenamento particionado por faixa, se a taxa de escrita sustentada passa a capacidade de uma única partição. Porque: todas as inserções caem na última faixa. Mitigações em Decisões.
15. **DEVE** tratar o ID como informação pública quando for exposto: ele revela o instante de criação, a ordem e a taxa de criação. Porque: o prefixo de tempo é legível por qualquer um. Se isso é inaceitável, não exponha o ID; exponha um identificador opaco (ver [14](./14-identificadores-expostos-e-legiveis.md)).
16. **EVITAR** usar o ID ordenável por tempo como segredo, token de sessão, token de recuperação ou capacidade de acesso. Porque: parte dos bits é previsível, e um contador incrementado por 1 torna o seguinte adivinhável. A própria RFC manda usar UUID aleatório quando o uso é de segurança.
17. **EVITAR** ordenar eventos de domínio pelo ID gerado em nós distintos para decidir "qual aconteceu depois" (último a escrever vence, deduplicação por "mais novo", reconciliação). Porque: relógios deslocados fazem a escrita causalmente posterior receber ID menor, e o dado novo é descartado em silêncio.
18. **EVITAR** extrair o instante do ID como substituto de uma coluna de data de criação em lógica de negócio. Porque: o tempo do ID é do gerador, em milissegundos, pode ter sido ajustado pelo contador ou pela política de retrocesso, e o formato pode mudar. Persista o instante de negócio em coluna própria (ver [03](./03-persistencia-e-transporte-de-tempo.md)).
19. **EVITAR** embutir endereço de hardware ou identificador de máquina estável e rastreável no campo de nó. Porque: vaza identidade de infraestrutura. Use valor atribuído por registro ou aleatório.
20. **DEVE** testar o gerador com: relógio estático, relógio que retrocede, estouro do contador, mudança de milissegundo no meio de uma rajada e concorrência entre threads. Porque: são exatamente os casos em que o gerador produz duplicata ou desordem.

## Decisões

**Escolha do formato**

| Se | Faça | Senão |
|---|---|---|
| Armazenamento tem tipo nativo de 128 bits, e o ID é de uso geral | Formato padronizado de 128 bits com tempo na frente | Formato de 64 bits se o espaço no índice ou a chave inteira forem exigência |
| Precisa de ID legível, copiável por humano e ordenável como texto | Formato textual de 26 caracteres em base 32 sem caracteres ambíguos | Binário, com texto só na borda |
| Precisa garantir unicidade sem depender de aleatoriedade e aceita atribuir nós | Formato de 64 bits com campo de nó e sequência | Formato com aleatoriedade e verificar colisão pela chave única do banco |
| Número de geradores é grande, elástico e efêmero (contêineres, funções) | Formato com aleatoriedade, sem nó fixo | Nó atribuído por arrendamento (ver abaixo) |
| Não pode revelar o instante de criação | Identificador aleatório (ver [12](./12-identificadores-aleatorios.md)) ou ID opaco separado | Aceitar o vazamento e documentar |
| Precisa de numeração contínua sem lacunas (documento fiscal, por exemplo) | Nenhum destes; ver [11](./11-identificadores-sequenciais.md) | — |

**Comportamento com retrocesso do relógio**

Seja `ultimo` o maior instante já usado pela instância e `agora` a leitura do relógio de parede.

| Se | Faça | Senão |
|---|---|---|
| `agora > ultimo` | Zerar o contador, `ultimo = agora`, emitir | — |
| `agora == ultimo` | Incrementar o contador; se estourar, esperar até `agora > ultimo` | — |
| `agora < ultimo` e a diferença é pequena (alguns milissegundos) | Esperar até o relógio alcançar `ultimo`, ou continuar usando `ultimo` e incrementar o contador (relógio lógico do gerador) | Se o contador estourar, esperar |
| `agora < ultimo` e a diferença é grande (segundos ou mais) | Falhar com erro explícito e alarme, recusando emitir; ou migrar para outro nó e identificador de nó | Nunca reutilizar tempo e contador já emitidos |
| Reinício do processo sem estado persistido | Aguardar um intervalo maior que o erro máximo de relógio esperado antes de emitir, ou persistir periodicamente `ultimo + margem` e retomar a partir dele | Aceitar risco de colisão só se há aleatoriedade suficiente |

> Nota (posição minoritária): a RFC 9562 admite as duas saídas para estouro de contador (esperar, ou avançar o instante do gerador à frente do relógio). Gerar IDs com tempo no futuro, para nunca esperar, mantém monotonicidade, mas faz o ID mentir sobre o instante e pode quebrar consumidores que usam o prefixo como horário. A posição dominante em geradores de produção é esperar para retrocessos pequenos e falhar de forma visível para os grandes.

**Atribuição de identificador de nó em ambiente elástico**

| Se | Faça | Senão |
|---|---|---|
| Nós são poucos e estáveis | Configuração estática, um valor por nó, verificado na implantação | Registro |
| Nós sobem e descem (contêineres, autoescala) | Arrendamento: o nó pede um identificador a um registro com consistência forte, recebe com prazo de validade e renova; ao expirar, o identificador só volta ao pool depois de uma folga maior que o erro de relógio | Aleatoriedade em vez de nó |
| Registro indisponível no início | O nó não emite IDs até obter arrendamento | Não escolher valor "provisório" |
| Número de instâncias pode ultrapassar 2^(bits de nó) | Alargar o campo de nó (menos tempo ou sequência) ou migrar para formato com aleatoriedade | Limitar a escala horizontal dos geradores |
| Gerador embutido no banco, por fragmento lógico | Usar o número do fragmento lógico como nó; vários fragmentos lógicos por servidor físico facilitam rebalancear | Nó por instância |

Regras de ouro para o arrendamento: nunca duas instâncias vivas com o mesmo valor; reuso só após `expiração + folga`; instância que perde a renovação para de emitir antes de a expiração chegar.

> Nota (posição minoritária): a RFC 9562 desencoraja registro central de nós como gargalo e sugere nó pseudoaleatório. Isso vale quando 74 a 80 bits aleatórios cabem no formato. Em formato de 64 bits não há espaço para aleatoriedade suficiente, e o registro de nós continua necessário.

**Ponto quente de escrita**

| Se | Faça | Senão |
|---|---|---|
| Armazenamento é árvore ordenada em página única de escrita e a taxa é moderada | Usar o ID ordenado como chave primária: o índice cresce no fim, e isso é o desejado | — |
| Armazenamento particionado por faixa de chave e a taxa sustentada é alta | Colocar na frente da chave um campo bem distribuído (inquilino, usuário, agregado) e o ID ordenado depois | Prefixo de fragmento por hash módulo N, N estático e próximo do número de nós |
| A chave é só o ID | Usar identificador aleatório como chave de distribuição e manter o ordenado em coluna secundária | Inverter bits ou usar prefixo de hash |
| Índice secundário sobre coluna monotônica | Aplicar a mesma mitigação ao índice, porque ele é armazenado como outra tabela ordenada | — |
| Leitura recente é a consulta dominante | Ordem de índice conforme a consulta (decrescente se lê mais novos primeiro); a direção do índice não resolve o ponto quente | — |

> Nota (posição minoritária): guias de bancos distribuídos por faixa mandam não usar nenhuma coluna monotônica como primeira parte da chave em tabela de escrita intensa, e recomendam UUID aleatório. A posição dominante em bancos de nó único é a oposta: a localidade do fim do índice é benéfica. A decisão é determinada pela arquitetura de armazenamento, não pelo formato do ID.

**Uso como chave de particionamento por tempo e como cursor**

| Se | Faça | Senão |
|---|---|---|
| Quer particionar por mês ou dia para retenção e arquivamento | Derivar a partição de coluna de tempo de negócio persistida; usar o ID só para unicidade dentro da partição | Particionar por faixa do próprio ID (as faixas de ID correspondem a faixas de tempo do gerador) |
| Quer usar o ID como cursor de paginação | Aceitar: é totalmente ordenado e único, então serve de chave de continuação (contrato em [apis-e-contratos](../apis-e-contratos/)) | Chave composta (instante de negócio, ID) quando a ordem desejada é a de negócio |
| Consumidores podem inserir com atraso (replicação, filas) | Lembrar que um ID menor pode aparecer depois que o cursor passou: o cursor por ID não garante ver todos os itens | Cursor por posição no log, não por ID |

## Checklist

**Ao planejar**

- [ ] A ordem aproximada basta? Se decisões dependem de "qual veio antes", há relógio lógico, versão ou sequência por agregado separados do ID.
- [ ] Largura e distribuição de bits escolhidas: vida útil do tempo, taxa máxima por nó e por milissegundo, número máximo de geradores simultâneos.
- [ ] Data de esgotamento do campo de tempo documentada e com alarme previsto.
- [ ] Época própria (se houver) registrada como contrato.
- [ ] Política de retrocesso do relógio definida: esperar, falhar, limite de tolerância, alarme.
- [ ] Política de estouro do contador definida.
- [ ] Atribuição de nó definida: estática, arrendamento ou aleatória, e o que acontece sem registro.
- [ ] Armazenamento: árvore de nó único ou faixa distribuída; se faixa, mitigação de ponto quente escolhida.
- [ ] ID será exposto? Quem vê o instante de criação e a taxa de criação, e isso é aceitável?
- [ ] Representação: binária no banco, texto na borda, 64 bits como texto em JSON.
- [ ] Relógio injetável e testes de borda previstos.

**Ao revisar**

- [ ] Nenhum código ordena eventos distribuídos pelo ID para decidir precedência causal ou "último escreve".
- [ ] Nenhum lugar usa o prefixo de tempo do ID como data de negócio.
- [ ] O gerador mantém estado `ultimo` e contador protegidos contra concorrência.
- [ ] Ramo `agora < ultimo` existe, tem teste e emite métrica.
- [ ] Estouro do contador nunca devolve duplicata.
- [ ] Dois processos nunca recebem o mesmo identificador de nó (inclusive após reinício, cópia de imagem e restauração de backup).
- [ ] Comparação de IDs é binária ou por código de caractere, sem collation.
- [ ] ID de 64 bits não trafega como número em JSON.
- [ ] ID não é usado como segredo nem como token.
- [ ] Taxa de inserção sustentada não ultrapassa o que uma partição final aguenta, ou há mitigação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Deduplicação ou resolução de conflito escolhe "o de maior ID" entre nós | Usar versão, sequência por agregado ou relógio lógico (ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)) |
| Gerador devolve `agora` sem comparar com o último instante | Guardar `ultimo` e aplicar a política de retrocesso |
| Contador reinicia em zero a cada chamada em vez de a cada novo milissegundo | Manter estado por instância; zerar só quando o instante avança |
| Duas réplicas de um serviço usam o mesmo valor de nó vindo da imagem ou do modelo de implantação | Atribuir o nó em tempo de execução por arrendamento, ou migrar para aleatoriedade |
| Nó derivado dos últimos bits do endereço de rede ou do nome da máquina, sem verificar unicidade | Registro de nós ou aleatoriedade; verificar colisão na partida |
| Restauração de backup ou clone de máquina virtual sobe com o mesmo nó e relógio atrasado | Exigir novo arrendamento e espera maior que o erro de relógio após qualquer restauração |
| Tabela com chave só de ID ordenado, em banco particionado por faixa, com um nó saturado e outros ociosos | Prefixo bem distribuído, fragmentação por hash módulo N ou chave aleatória |
| Cliente recebe ID de 64 bits como número e o valor termina com zeros ou muda | Serializar como texto |
| ID exposto na URL permite estimar o volume diário de pedidos do negócio | Expor identificador opaco; manter o ordenado só interno (ver [14](./14-identificadores-expostos-e-legiveis.md)) |
| Token de recuperação de senha feito com ID ordenável | Usar valor aleatório criptograficamente seguro |
| Consulta "últimos N" por intervalo de ID perde itens inseridos com atraso | Cursor por posição de log, ou margem de segurança e releitura |
| Colunas de data de criação removidas "porque o ID já tem" | Persistir o instante de negócio em coluna própria |
| Comparação de IDs em texto com collation do idioma | Comparação binária ou por código de caractere |
| Gerador avança tempo para o futuro silenciosamente sempre que estoura | Registrar métrica; limitar o avanço máximo; alarmar |
| Época do formato mudada após a produção | Nunca mudar; criar novo formato versionado e conviver |

## Exemplo agnóstico

Gerador de 64 bits com 41 bits de tempo, 10 de nó e 12 de sequência, com política de retrocesso. Pseudocódigo, sem dependência de linguagem.

```
const EPOCA = <instante fixo em ms, registrado como contrato>
const BITS_NO = 10
const BITS_SEQ = 12
const MAX_SEQ = (1 << BITS_SEQ) - 1
const TOLERANCIA_RETROCESSO_MS = 5

estado:
  ultimo = -1          # maior instante já usado por esta instância (ms desde EPOCA)
  seq = 0
  trava = exclusao_mutua()
  relogio = relogio_de_parede_injetavel()
  arrendamento = registro.arrendar_no()   # NOVO a cada partida, nunca o da execução anterior;
                       # o registro só reatribui um nó após validade + folga maior que a
                       # diferença máxima entre relógios de dois nós
  no = arrendamento.no # 0 .. 2^BITS_NO - 1
  # arrendamento.validade_monotonica = ponto monotônico lido antes do pedido + prazo;
  # usar relógio monotônico que conte o tempo de suspensão da máquina

funcao novo_id():
  trava.adquirir()
  repita:
    agora = relogio.agora_ms() - EPOCA

    se agora > ultimo:
      ultimo = agora
      seq = 0
      sair do laço

    se agora == ultimo:
      se seq < MAX_SEQ:
        seq = seq + 1
        sair do laço
      # contador esgotado neste milissegundo
      esperar_ate(relogio, ultimo + 1)
      continuar

    # agora < ultimo: relógio retrocedeu
    atraso = ultimo - agora
    metrica.incrementar("relogio_retrocedeu")
    se atraso > TOLERANCIA_RETROCESSO_MS:
      trava.liberar()
      erro("relógio retrocedeu " + atraso + " ms; geração recusada")
    esperar_ate(relogio, ultimo)   # pequeno atraso: aguarda o relógio alcançar
    continuar
  fim repita

  # conferir DEPOIS de ler o relógio: uma pausa longa antes da leitura pode ter vencido o arrendamento
  se relogio_monotonico() >= arrendamento.validade_monotonica:
    trava.liberar()
    erro("arrendamento de nó vencido; geração recusada")
  se ultimo < 0 ou ultimo >= 2^41:
    trava.liberar()
    erro("instante fora do campo de tempo")

  id = (ultimo << (BITS_NO + BITS_SEQ)) | (no << BITS_SEQ) | seq
  trava.liberar()
  retornar id

# Invariantes testáveis com relogio falso:
#  1. ids emitidos pela mesma instância são estritamente crescentes
#  2. seq nunca ultrapassa MAX_SEQ no mesmo ultimo
#  3. retrocesso > TOLERANCIA gera erro e nenhum id
#  4. retrocesso <= TOLERANCIA nunca reemite (ultimo, seq) já usado
#  5. reinício ou pausa longa nunca reemite (ultimo, no, seq): nó novo na partida, recusa após a validade
# Com nó estático não há o invariante 5: na partida, espere mais que o erro máximo de relógio
# ou retome de um teto de `ultimo` gravado antes de emitir.
```

Esquema neutro de armazenamento e de cursor:

```
tabela pedido
  id           binario(16) chave primaria   -- ID ordenável (tempo na frente)
  criado_em    instante    nao nulo         -- tempo de negócio, coluna própria
  ...

consulta de página (cursor = último id visto):
  selecionar * de pedido
  onde id > :cursor
  ordenar por id asc
  limite :n
-- Itens inseridos com atraso podem ter id menor que o cursor e não aparecer.

em armazenamento particionado por faixa, com escrita intensa:
  chave primaria (fragmento, id)
  fragmento = hash(id) mod N          -- N estático, perto do número de nós
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 ("The Trouble with Distributed Systems": relógios de parede, monotônicos, ordenação por timestamp e último-escreve-vence) e cap. 5 (conflitos de escrita) — https://stevesuave.github.io/ddia-wiki-quartz/unreliable-clocks — embasa: relógio de parede pode retroceder e divergir entre nós, timestamp não é ordem causal, escrita posterior pode receber timestamp anterior e ser descartada, leitura de relógio é intervalo de confiança. (Resumo por capítulo de terceiros aberto, não o texto do livro; o livro em si não foi aberto.)

**Artigos/papers**

- IETF, *RFC 9562: Universally Unique IDentifiers (UUIDs)*, seções 5.6, 5.7, 6.1 a 6.4, 8 — https://www.rfc-editor.org/rfc/rfc9562.html — embasa: layout do UUID v7 (48 bits de tempo em ms, 12 + 62 bits para aleatoriedade e contador), ordenação por bytes big-endian, estratégias de contador monotônico (12 a 42 bits), tratamento de estouro e de retrocesso do relógio, estado do gerador, nó pseudoaleatório e desencorajamento de registro central, vazamento de MAC e uso de v4 em segurança, ganho de localidade em índices. Obs.: o trecho final (a partir de 100000 caracteres) cobriu apenas referências e apêndices.

**Blogs**

- Buildkite Engineering, *Goodbye integers. Hello UUIDv7!* — https://buildkite.engineering/goodbye-integers-hello-uuids/ — embasa: motivação da chave ordenada por tempo em banco com fragmentação, relato de queda de cerca de 50% na taxa de log de escrita antecipada com chave ordenada por tempo, quebra de validadores ao mudar bits de versão, custo de 128 bits. Obs.: o texto não trata do vazamento do instante de criação.
- Kyle Kingsbury (Aphyr), *The trouble with timestamps* — https://aphyr.com/posts/299-the-trouble-with-timestamps — embasa: relógios retrocedem (falha de hardware, sincronização, segundo intercalar), escrita posterior perdida por timestamp menor, lápides com timestamp futuro, geradores no estilo snowflake dão unicidade mas não ordem consistente entre nós, exigir timestamps monotônicos por sessão atrasando a geração.

**Sites/guias de referência**

- Especificação ULID — https://github.com/ulid/spec — embasa: 48 bits de tempo e 80 de aleatoriedade, 26 caracteres em base 32 sem ambiguidade visual, ordenação lexicográfica, incremento do campo aleatório no mesmo milissegundo, erro no estouro, valor máximo válido.
- Documentação de banco distribuído, *Schema design best practices* — https://docs.cloud.google.com/spanner/docs/schema-design — embasa: chaves monotônicas e timestamp como primeira parte da chave concentram escrita no mesmo intervalo, mitigações (trocar a ordem das colunas, UUID aleatório, sequência com bits invertidos, prefixo de fragmento por hash módulo N estático), índice sobre coluna monotônica com o mesmo problema, direção de ordenação definida pela consulta e não pelo ponto quente.
- Verbete *Snowflake ID* — https://en.wikipedia.org/wiki/Snowflake_ID — embasa: layout de 64 bits (1 bit zero, 41 de tempo, 10 de nó, 12 de sequência), época própria como parâmetro, divisão do nó em 5 + 5 bits, layout de variante com 13 bits de fragmento e 10 de sequência, adoção por vários serviços. Obs.: a página não trata de retrocesso de relógio.
