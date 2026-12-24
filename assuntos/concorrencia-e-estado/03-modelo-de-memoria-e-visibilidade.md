---
assunto: concorrencia-e-estado
topico: modelo-de-memoria-e-visibilidade
resumo: "O que o runtime e o hardware garantem sobre leituras e escritas entre threads: happens-before, reordenação, publicação segura, inicialização tardia correta, leituras rasgadas e falso compartilhamento."
quando_ler: "ao compartilhar qualquer dado mutável entre threads sem lock em todo acesso, ao escrever flag de parada, cache local, singleton preguiçoso, ou ao ver bug que só aparece em outra máquina ou sob carga"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, escalabilidade-e-performance, sistemas-distribuidos-e-consistencia]
---
# Modelo de memória e visibilidade

## Conceitos

**Problema.** Em código de uma só thread, otimizações do compilador e do processador são invisíveis. Com várias threads sobre memória compartilhada, elas se tornam observáveis: uma thread pode ver valores antigos, ver escritas fora da ordem do código ou ver um objeto parcialmente construído. Tudo isso acontece sem que exista "bug" no código em sentido sequencial.

**Fontes de reordenação (três camadas independentes).**

- **Compilador**: pode manter variável em registrador (a thread nunca relê), eliminar leituras, mover escritas, fundir ou dividir acessos, desde que o resultado de uma só thread não mude.
- **Processador**: filas de escrita locais (a escrita fica presa antes de chegar à memória comum), execução fora de ordem, leituras antecipadas ou adiadas.
- **Hierarquia de caches e interconexão**: as escritas podem se propagar a outros núcleos em momentos ou ordens distintos, dependendo da arquitetura. Mesmo as arquiteturas fracas mantêm **coerência por variável**: todos concordam numa ordem total das escritas a uma mesma posição.

**Contrato: modelo de memória.** É a especificação do que um programa pode observar. Cada linguagem define o seu sobre uma máquina abstrata, e o compilador/runtime garante esse contrato sobre qualquer hardware. Você programa contra o modelo da linguagem, nunca contra o hardware.

**Consistência sequencial (SC).** Modelo ideal: o resultado equivale a alguma intercalação das operações de todas as threads, preservando a ordem do programa dentro de cada thread. Nenhum hardware relevante nem linguagem compilada oferece SC para acessos comuns, por custo de desempenho.

**Corrida de dados (data race).** Dois acessos à mesma posição por threads distintas, pelo menos um é escrita, ao menos um não é um acesso de sincronização, e não há ordem happens-before entre eles. Duas leituras nunca formam corrida de dados. Distinção importante: *corrida de dados* (ausência de ordenação entre acessos comuns) é diferente de *condição de corrida* (resultado depende do intercalamento, mesmo com acessos sincronizados). Ver [Condições de corrida](./02-condicoes-de-corrida.md).

**Happens-before (HB).** Relação de ordem parcial entre ações. Se A happens-before B, os efeitos de A são visíveis a B. É construída por:

1. **Ordem do programa**: dentro de uma thread, ações anteriores precedem as posteriores.
2. **Sincroniza-com (synchronizes-with)**: uma escrita de *release* sobre uma variável de sincronização precede a leitura de *acquire* que lê aquele valor. Exemplos: liberar/adquirir o mesmo lock; escrever/ler a mesma variável atômica ou de sincronização; iniciar thread precede a primeira ação da thread; término da thread precede quem a aguarda (join); inserir em fila segura precede retirar.
3. **Transitividade**: A HB B e B HB C implica A HB C, inclusive entre threads.

Ações sem relação HB são **concorrentes**: sua ordem observada é indefinida.

**Garantia central (DRF-SC).** Programa sem corridas de dados se comporta como se fosse sequencialmente consistente. É o acordo que libera compilador e hardware para otimizar e libera o programador para raciocinar como se a máquina fosse SC. Corolário: ausência de corrida de dados é o critério de correção de memória.

**O que acontece quando há corrida de dados.** Depende da linguagem: em umas o comportamento é indefinido (qualquer coisa, inclusive o compilador assumir que a corrida não existe); em outras o modelo restringe os valores possíveis (um valor realmente escrito por alguma thread, nunca lixo inventado, salvo exceções como leitura rasgada). Nos dois casos, não dependa disso.

**Semânticas acquire e release.**

- *Release* (escrita): nenhuma leitura ou escrita anterior no código pode ser movida para depois dela. Publica tudo o que veio antes.
- *Acquire* (leitura): nenhuma leitura ou escrita posterior pode ser movida para antes dela. Enxerga tudo o que foi publicado antes do release correspondente.
- Lock = acquire ao adquirir, release ao liberar. Por isso tudo o que foi feito dentro da seção crítica chega à próxima thread que adquire o mesmo lock.
- *Sequencialmente consistente* (acesso de sincronização padrão): acquire+release mais uma ordem total única de todos esses acessos, vista igualmente por todas as threads. É a opção mais simples e a mais cara. *Relaxado*: só atomicidade e coerência da variável, sem ordenar nada ao redor.

**Litmus tests (por que o comportamento "impossível" acontece).** Todas as variáveis iniciam em 0.

```
Passagem de mensagem        Buffer de escrita
T1: x = 1                   T1: x = 1          T2: y = 1
    y = 1                       r1 = y             r2 = x
T2: r1 = y                  r1 = 0 e r2 = 0 é possível
    r2 = x                  mesmo em hardware de ordenação forte
r1 = 1 e r2 = 0 é possível
em hardware de ordenação fraca
(e com reordenação de compilador em qualquer um)
```

Resumo do que cada classe de máquina permite: hardware de ordenação forte (escritas saem de uma fila FIFO e todos concordam na ordem global) só permite o resultado do buffer de escrita; hardware de ordenação fraca permite ainda passagem de mensagem invertida, leituras adiadas após escritas e observadores que discordam da ordem de escritas independentes. Nenhum permite observadores discordarem da ordem de escritas a uma mesma variável. Barreiras (fences) eliminam esses resultados nos pontos onde são colocadas; acessos de sincronização da linguagem já as inserem onde o hardware precisa.

**Publicação.** Tornar um objeto alcançável por outra thread. **Publicação segura** = a publicação cria uma aresta HB entre o fim da construção/escritas do objeto e as leituras da outra thread, de modo que ela veja o estado completo. **Publicação insegura** = a referência chega por uma corrida de dados; a thread leitora pode ver a referência e ainda assim ver campos com valores padrão ou antigos, porque a escrita da referência pode ser vista antes das escritas dos campos.

**Escape de referência na construção.** Se o construtor entrega `this` a outro código visível a outras threads (registra listener, inicia thread, guarda em coleção global) antes de terminar, o objeto é publicado incompleto. Nem campos imutáveis ficam protegidos nesse caso.

**Campos imutáveis e inicialização segura.** Alguns modelos de memória dão garantia especial ao campo declarado como imutável e atribuído só no construtor: qualquer thread que obtenha a referência, mesmo por corrida de dados, vê o valor final do campo e o conteúdo alcançável a partir dele que foi escrito antes do fim do construtor, desde que `this` não tenha escapado. Campos mutáveis atribuídos no construtor não têm essa garantia. Ela depende da linguagem: há modelos sem exceção para dado nunca modificado, nos quais a referência obtida por corrida pode mostrar o campo ainda não inicializado. Confirme na especificação; sem garantia explícita, objeto imutável também exige publicação segura.

**Leitura rasgada (tearing).** Acesso não atômico: tipos maiores que a largura que o hardware lê/escreve de uma vez (inteiros e pontos flutuantes de 64 bits em plataforma de 32 bits, estruturas, strings, pares de campos) podem ser lidos metade novos, metade antigos. Também existe **rasgo de palavra**: escrever um campo pequeno não deve alterar campos vizinhos (linguagens seguras proíbem isso; em linguagens de baixo nível, campos de bits e pacotes de flags contíguos não são seguros sem sincronização).

**Valores do nada (out-of-thin-air).** Valores que surgem por especulação circular. Os modelos modernos os proíbem informalmente, nenhum os proíbe de forma completamente formal. Só importa para código com corrida de dados intencional.

**Inicialização tardia e verificação dupla.** Padrão: checa a referência sem lock; se nula, trava, checa de novo, cria e atribui. O objetivo é evitar o custo do lock nas chamadas seguintes. A versão ingênua é incorreta: a criação do objeto e a atribuição da referência são escritas distintas que podem ser reordenadas (compilador, processador ou cache), e a leitura sem lock é uma corrida de dados. Outra thread pode ver referência não nula e objeto com campos padrão. Escrever só do lado do escritor com barreira também não basta em hardware cuja leitura pode ver cópia velha.

**Falso compartilhamento (false sharing).** Dados são movidos entre caches em unidades de **linha de cache** (tipicamente 64 bytes, de 32 a 256). Se duas threads em núcleos distintos escrevem em variáveis independentes que ocupam a mesma linha, cada escrita invalida a cópia do outro núcleo e a linha fica indo e voltando. Não é problema de correção: é perda de desempenho, invisível no código. O oposto, **verdadeiro compartilhamento**, é contenção sobre a mesma variável. Threads no mesmo núcleo físico (que compartilham o cache de primeiro nível) não sofrem o efeito.

**Por que o comportamento observado não vale como evidência.** Hardware de ordenação forte esconde muitos defeitos que o hardware fraco, outro compilador, nova versão do runtime, outro nível de otimização ou JIT expõem. Teste que passa não prova ausência de corrida de dados.

## Regras

1. **DEVE** eliminar toda corrida de dados: todo dado mutável acessado por mais de uma thread tem, entre quaisquer dois acessos conflitantes, uma aresta happens-before criada por lock, variável de sincronização/atômica, fila segura, início/término de thread ou inicialização única do runtime. Porque: sem isso o modelo não garante nada, nem ausência de valores antigos, nem ordem.
2. **DEVE** usar o mesmo mecanismo de sincronização em leitores e escritores do mesmo dado. Porque: lock só em quem escreve não cria aresta para quem lê; a visibilidade exige o par release/acquire na mesma variável ou no mesmo lock.
3. **DEVE** sinalizar flags de parada, de pronto e de configuração entre threads com variável de sincronização (atômica ou equivalente), nunca com campo comum. Porque: o compilador pode manter o campo em registrador e o laço nunca terminar, e o dado associado à flag pode ser lido antes da flag.
4. **DEVE** publicar objetos mutáveis só por idioma seguro: inicializador estático/de classe feito pelo runtime; atribuição a variável de sincronização/atômica; atribuição a campo imutável de objeto bem construído, onde a linguagem dá a garantia de inicialização segura; atribuição sob lock com leitura sob o mesmo lock; entrega por coleção ou fila segura entre threads. Porque: cada um cria a aresta HB entre as escritas do objeto e a leitura da referência.
5. **DEVE** garantir que `this` não escape no construtor: sem iniciar thread, sem registrar callbacks, sem guardar em estrutura compartilhada. Se precisar, termine a construção e exponha por método de fábrica que faça o registro depois. Porque: o objeto publicado cedo é visto incompleto e a garantia de campos imutáveis não vale.
6. **DEVE** tornar imutáveis (atribuídos só no construtor) todos os campos que não precisam mudar. Porque: elimina corridas após a publicação e documenta a intenção. Só dispensa o idioma seguro da regra 4 onde o modelo de memória da linguagem garante a publicação de campos imutáveis.
7. **DEVE** tratar objeto efetivamente imutável (não declarado imutável, mas nunca alterado após a construção) como mutável para fins de publicação: publique com idioma seguro. Porque: a garantia especial, onde existe, vale só para campos declarados imutáveis.
8. **DEVE** proteger acessos a dados que podem rasgar (64 bits em plataformas de 32 bits, estruturas, pares de campos relacionados) com sincronização ou trocar por referência atômica a objeto imutável. Porque: leitores veem metade nova e metade antiga e invariantes entre campos se quebram.
9. **DEVE** garantir que invariantes que envolvem mais de uma variável sejam protegidas por lock único ou por troca atômica de objeto imutável. Porque: variável de sincronização individual dá visibilidade e ordem, não atomicidade composta.
10. **DEVE** corrigir inicialização tardia por um destes caminhos: (a) inicialização única do runtime (inicializador estático preguiçoso do próprio runtime); (b) variável de sincronização na referência, com a verificação dupla; (c) objeto de resultado imutável; (d) simples lock em toda leitura. Porque: a verificação dupla ingênua é uma corrida de dados.
11. **DEVERIA** preferir o lock simples à verificação dupla. Porque: o custo de lock sem contenção é pequeno e otimização desse tipo só se justifica com medição.
12. **DEVERIA** usar o acesso de sincronização padrão (sequencialmente consistente) e só relaxar para acquire/release ou relaxado com medição que o justifique, teste em hardware fraco e revisão por especialista. Porque: os modos fracos reintroduzem a complexidade do hardware e geram bugs sutis; misturar modos pode dar resultados contraintuitivos.
13. **DEVERIA** raciocinar apenas com as regras do modelo da linguagem: se não consegue provar uma aresta HB entre dois acessos conflitantes, há corrida. Porque: "funciona na minha máquina" depende da arquitetura, do compilador e da carga.
14. **DEVERIA** separar, em memória, dados escritos com frequência por threads diferentes (alinhar ao tamanho da linha de cache ou preencher com espaço) quando a medição mostrar falso compartilhamento. Porque: elimina o vai-e-vem de linha entre núcleos.
15. **DEVERIA** manter dados somente leitura e dados de escrita frequente em linhas diferentes. Porque: uma escrita invalida a linha inteira para os leitores.
16. **EVITAR** campos marcados só como visíveis (sem atomicidade) como substituto de lock quando a operação é ler-modificar-escrever ou envolve mais de uma variável. Porque: dá visibilidade e ordem, mas não atomicidade.
17. **EVITAR** depender de que leitura de campo comum "eventualmente" veja a escrita. Porque: não há garantia de nunca ver; "eventual" só existe com sincronização.
18. **EVITAR** corrida de dados "benigna" (contador aproximado, cache de hash, flag lida sem lock) sem prova específica para a linguagem. Porque: em linguagens com comportamento indefinido o compilador pode quebrar o código; em outras só vale para tipos atômicos de largura nativa e escrita idempotente.
19. **EVITAR** padding e alinhamento especulativos. Porque: o layout real em memória depende do runtime e da versão; meça por combinação de runtime e plataforma.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado é imutável após a construção | Campos imutáveis, construtor sem escape e publicação por idioma seguro (regra 4); publicar sem sincronização só se a especificação da linguagem garantir a visibilidade de campos imutáveis | Siga as linhas abaixo |
| Só uma thread acessa o dado | Confine à thread, sem sincronização ([Confinamento](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)) | Siga as linhas abaixo |
| Uma flag/sinal simples com um escritor e a leitura não depende de outro estado | Variável de sincronização/atômica | Lock ou fila |
| A flag sinaliza que outros dados estão prontos | Escrita de flag com release e leitura com acquire (ou acesso de sincronização padrão): os dados escritos antes ficam visíveis | Entregue os dados por fila segura |
| Vários campos formam invariante | Lock único em toda leitura e escrita, ou troca atômica de objeto imutável | Nunca variáveis atômicas independentes |
| Objeto mutável precisa ser entregue a outra thread | Um dos idiomas seguros da regra 4 | Não entregue |
| Inicialização tardia de instância global única | Inicialização preguiçosa do próprio runtime (inicializador estático) | Lock simples |
| Inicialização tardia por instância, leitura muito frequente | Verificação dupla com referência de sincronização, objeto final bem construído | Lock simples em toda leitura |
| O hash/valor derivado é idempotente e cabe em palavra nativa | Recalcular sem lock pode ser aceitável, se a linguagem definir a corrida | Lock |
| Contador estatístico muito escrito por muitas threads | Contadores por thread ou por faixa, somados ao ler ([Operações atômicas](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)) | Atômico único |
| Lentidão com mais threads, sem lock contendido | Suspeite de falso compartilhamento: meça (contadores de perda de cache) e separe linhas | Investigue contenção real |
| Precisa relaxar a ordem por desempenho | Meça primeiro; use acquire/release só em padrões comprovados (publicação, lock) | Mantenha o acesso padrão |
| Ordem e relógios entre nós diferentes | Fora deste tópico, ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) | — |
| Questão de custo e eficiência geral | Ver [escalabilidade e performance](../escalabilidade-e-performance/) | — |

> Nota (posição minoritária): parte dos autores defende que programas com corrida de dados devem ter semântica totalmente definida (como em linguagens seguras de scripts) em vez de comportamento indefinido, para evitar vazamentos de memória e ataques; outros defendem comportamento indefinido para permitir ferramentas de detecção. Para o projetista, a conclusão é a mesma: evite corridas.

> Nota (posição minoritária): alguns textos recomendam a verificação dupla como idioma aceitável sempre que o campo for atômico. A posição dominante: é correta só com a referência com semântica de sincronização e objeto bem construído; sem isso é incorreta, e mesmo corrigida raramente compensa sobre o lock simples.

## Checklist

**Ao planejar**

- [ ] Listei todo dado mutável acessado por mais de uma thread e o mecanismo que cria a aresta happens-before para cada par escritor-leitor.
- [ ] Defini a política de compartilhamento de cada objeto: confinado, somente leitura compartilhado, seguro para threads, ou protegido por lock nomeado.
- [ ] Escolhi o idioma de publicação para cada objeto entregue entre threads.
- [ ] Evitei inicialização tardia onde a inicialização antecipada é barata.
- [ ] Anotei invariantes de vários campos e o lock ou a troca atômica que os protege.
- [ ] Identifiquei contadores e estruturas escritas com alta frequência por threads diferentes (candidatos a falso compartilhamento).
- [ ] Defini em quais hardware e runtimes o código roda e que há teste em ao menos um de ordenação fraca, se aplicável.

**Ao revisar**

- [ ] Todo campo compartilhado e mutável tem leitura e escrita sob o mesmo lock ou via variável de sincronização.
- [ ] Nenhuma flag de parada ou de pronto é campo comum.
- [ ] Nenhum construtor passa `this`, inicia thread ou registra callback.
- [ ] Campos que não mudam são imutáveis.
- [ ] Nenhuma verificação dupla sem referência de sincronização.
- [ ] Nenhum dado de 64 bits ou estrutura é lido sem sincronização em plataforma onde pode rasgar.
- [ ] Nenhum modo relaxado sem comentário de prova e medição.
- [ ] Nenhum alinhamento ou padding sem medição que o justifique.
- [ ] Teste passou em hardware e runtime variados, e uma ferramenta de detecção de corridas rodou sob carga.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Laço `while (!pronto) {}` com `pronto` comum que nunca termina em build otimizado | Variável de sincronização/atômica, ou espera em primitiva bloqueante |
| Objeto lido por outra thread tem campos nulos ou zerados, só às vezes | Publicação insegura: use idioma seguro (regra 4) |
| Verificação dupla com campo comum, sem semântica de sincronização na referência | Variável de sincronização, holder de inicialização do runtime ou lock simples |
| Construtor que inicia thread ou registra listener com `this` | Método de fábrica que constrói primeiro e registra depois |
| Lock só no setter, getter sem lock | Mesmo lock no getter ou variável de sincronização |
| Duas variáveis de sincronização independentes para um invariante (min e max) | Lock único ou objeto imutável trocado atomicamente |
| Valores estranhos em inteiro de 64 bits em plataforma de 32 bits | Sincronizar ou usar tipo atômico |
| Bug que some com log, depurador ou pausa | Sintoma de corrida de dados (altera tempo e barreiras): ache a aresta HB faltante |
| Funciona em desenvolvimento, falha em produção ou em outro processador | O modelo nunca garantiu: prove HB, não teste empírico |
| Escalabilidade negativa em contadores por thread contíguos em array | Separar em linhas de cache distintas ou agregar em local e somar ao final |
| Copiar a "barreira que funcionou" para outro código | Barreiras sem lógica HB não compõem: use as primitivas de alto nível |
| Mistura de acessos atômicos e comuns à mesma posição | Todos os acessos concorrentes pela mesma via sincronizada |
| Modo relaxado usado para "ficar mais rápido" sem medição | Voltar ao padrão e só relaxar com prova e medição |

## Exemplo agnóstico

```
# 1) Flag de parada + dado: INCORRETO
dado = 0
pronto = falso                      # campo comum
T1: dado = 42                       T2: enquanto (nao pronto) { }
    pronto = verdadeiro                 usar(dado)
# T2 pode nunca sair do laço, ou sair e ler dado = 0.

# 1) CORRETO: pronto é variável de sincronização
pronto = atomico(falso)
T1: dado = 42                       T2: enquanto (nao pronto.ler()) { }
    pronto.escrever(verdadeiro)         usar(dado)    # sempre 42
# escrita de pronto = release; leitura = acquire; dado = 42 HB usar(dado).

# 2) Publicação insegura: INCORRETO
global = nulo
T1: global = novo Config(porta=80, host="a")      # campos mutáveis
T2: c = global
    se (c != nulo) usar(c.porta, c.host)           # pode ver 0 / nulo

# 2) CORRETO (campos imutáveis + referência de sincronização)
classe Config { imutavel porta; imutavel host; construtor(...) {sem escape de this} }
global = atomico(nulo)
T1: global.escrever(novo Config(80, "a"))
T2: c = global.ler(); se (c != nulo) usar(c.porta, c.host)

# 3) Inicialização tardia com verificação dupla
instancia = atomico(nulo)                          # referência de sincronização
obter():
    r = instancia.ler()
    se (r == nulo):
        travar(L):
            r = instancia.ler()
            se (r == nulo):
                r = novo Recurso()                 # bem construído, sem escape
                instancia.escrever(r)
    retornar r
# Sem 'instancia' como referência de sincronização, a leitura fora do lock é corrida
# de dados e o objeto pode ser visto incompleto. Alternativa mais simples:
# inicializador único do runtime, ou travar(L) em toda chamada.

# 4) Escape de this: INCORRETO
classe Servico {
    construtor(barramento) { barramento.registrar(this); self.estado = carregar() }
}
# Outra thread chama o callback antes de 'estado' ser atribuído.
# CORRETO:
classe Servico {
    construtor() { self.estado = carregar() }
    estatico criar(barramento) { s = novo Servico(); barramento.registrar(s); retornar s }
}

# 5) Falso compartilhamento
contadores = array[N_THREADS] de inteiro            # contíguos: mesma linha
# T_i incrementa contadores[i] em laço quente: cada incremento invalida a linha dos vizinhos.
# CORRETO: cada contador ocupa a sua linha (preenchimento até o tamanho da linha) ou
# cada thread acumula em variável local e grava no fim; leitura soma todos.
```

## Referências

**Livros**

- Brian Goetz et al., *Java Concurrency in Practice*, cap. 3 (Sharing Objects) — https://dan-chow.github.io/notes/Java_Concurrency_in_Practice/Ch03_Sharing_Objects.html (resumo por capítulo; o texto do livro não foi aberto: o oreilly.com retornou 403) — embasa: visibilidade e dados obsoletos, leitura rasgada de 64 bits, variável de visibilidade sem atomicidade, escape de `this`, idiomas de publicação segura, imutabilidade e campos imutáveis, políticas de compartilhamento.

**Artigos/papers**

- William Pugh et al., "The 'Double-Checked Locking is Broken' Declaration" — https://www.cs.umd.edu/~pugh/java/memoryModel/DoubleCheckedLocking.html — embasa: por que a verificação dupla ingênua falha (reordenação de compilador, processador e cache), correções (variável de sincronização, imutabilidade, inicializador estático) e a recomendação do lock simples.

**Blogs**

- Russ Cox, "Hardware Memory Models" — https://research.swtch.com/hwmm — embasa: consistência sequencial, litmus tests, TSO e modelos fracos, barreiras, coerência por variável, DRF-SC.
- Russ Cox, "Programming Language Memory Models" — https://research.swtch.com/plmm — embasa: DRF-SC nas linguagens, happens-before, otimizações do compilador, comportamento de corridas, valores do nada, modos acquire/release/relaxado.
- Jeff Preshing, "Acquire and Release Semantics" — https://preshing.com/20120913/acquire-and-release-semantics/ — embasa: semântica de acquire/release, sincroniza-com, passagem de mensagem, locks.
- Aleksey Shipilëv, "Java Memory Model Pragmatics" — https://shipilev.net/blog/2014/jmm-pragmatics/ — embasa: atomicidade e tearing, rasgo de palavra, campos imutáveis, escape de `this`, regras conservadoras.
- Martin Thompson, "Mechanical Sympathy: False Sharing" — https://mechanical-sympathy.blogspot.com/2011/07/false-sharing.html — embasa: falso compartilhamento, tamanho de linha de cache, padding e a necessidade de medir.

**Sites/guias de referência**

- Especificação do modelo de memória de uma linguagem compilada, *The Go Memory Model*, seção "Incorrect synchronization" — https://go.dev/ref/mem — embasa: modelo sem exceção para dado nunca modificado; referência publicada por corrida pode mostrar campo não inicializado, e a correção é sincronização explícita.
- cppreference, "std::memory_order" — https://en.cppreference.com/w/cpp/atomic/memory_order — embasa: definições de happens-before, synchronizes-with, corrida de dados, tabela de ordens, publicação por release/acquire, `seq_cst` como padrão, ressalvas sobre `volatile` e mistura de modos.
