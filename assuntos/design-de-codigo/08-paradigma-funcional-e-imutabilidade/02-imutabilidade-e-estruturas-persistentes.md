---
assunto: design-de-codigo
topico: 08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes
resumo: Valor imutável, cópia com alteração, compartilhamento estrutural, estruturas persistentes, custo da imutabilidade, mutação local contida e adoção gradual em base imperativa.
quando_ler: ao definir se um tipo deve ser imutável, ao adotar imutabilidade em código existente, ao avaliar o custo de copiar coleções grandes, ou ao decidir onde mutação local é aceitável
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/08-paradigma-funcional-e-imutabilidade/01-funcoes-puras-e-efeitos, design-de-codigo/08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, concorrencia-e-estado, escalabilidade-e-performance, arquitetura-e-estilos]
---
# Imutabilidade e estruturas persistentes

## Conceitos

**Valor imutável.** Dado que não muda depois de criado. "Alterar" produz outro valor; o original continua válido. Quem guarda uma referência a um valor imutável pode confiar que ele é hoje o que era quando recebeu. Valores imutáveis têm igualdade por conteúdo, podem ser compartilhados sem proteção, usados como chave de índice e enviados a outro processo sem cópia defensiva.

**Valor × lugar.** Programação orientada a lugares trata memória, linhas e objetos como posições cujo conteúdo é substituído; a leitura de um lugar devolve o que estiver ali agora, e duas leituras podem divergir. Orientada a valores, trata o conteúdo como fato fixo; o que muda com o tempo é *qual valor* uma identidade aponta. Consequências: reproduzir um comportamento exige só reapresentar os mesmos valores (não restaurar estado); valores não precisam de política de bloqueio; lembrar o passado é guardar o valor, não clonar um objeto vivo.

**Cópia com alteração.** Operação de atualização que devolve novo valor com o campo ou elemento mudado e deixa o original intacto. Para um registro pequeno, copiar todos os campos é barato. Para coleção grande, copiar tudo a cada atualização custa O(n) e torna laços de atualização O(n²).

**Compartilhamento estrutural.** Técnica que dá viabilidade à imutabilidade: o novo valor reaproveita, por referência, todas as partes do antigo que não mudaram, e aloca apenas o caminho alterado. Só é seguro porque as partes compartilhadas são imutáveis.

**Estrutura de dados persistente.** Estrutura que preserva todas as versões anteriores após uma atualização (em oposição a *efêmera*, que admite uma única versão). Em linguagens funcionais toda estrutura é automaticamente persistente. Implementação típica: árvores com alta ramificação (vetores e mapas por árvore de prefixos ou de hash), listas encadeadas (inserção na frente em O(1) com compartilhamento da cauda), árvores balanceadas (inserção e remoção em O(log n)). Em árvores com ramificação de 32, o acesso por índice custa log₃₂ n saltos (praticamente constante) e a "atualização" copia apenas um caminho curto. Contagem de elementos é O(1).

**Custo.** Há três custos reais: (1) constante maior que a da estrutura efêmera (mais ponteiros, pior localidade de cache); (2) pressão sobre o coletor de memória por muitos objetos pequenos de vida curta; (3) o limite teórico de que há problemas em que a versão com atualização in-place é assintoticamente melhor. Na prática, estruturas persistentes bem projetadas alcançam desempenho assintótico próximo das efêmeras e o custo aceitável para a maioria dos sistemas de negócio. Amortização tradicional falha quando versões antigas continuam em uso (múltiplos "futuros" da mesma versão); técnicas com avaliação preguiçosa resolvem isso em estruturas como filas.

**Mutação local contida.** Mutação confinada a um escopo que nenhum outro código enxerga, descartada antes de a estrutura "escapar". Exemplos: acumulador local dentro de uma função, construtor mutável de coleção que é "congelado" ao final e depois proibido de uso, variante mutável e exclusiva de uma só linha de execução de uma estrutura persistente que volta a persistente em O(1). A fronteira da função segue pura, como em [01](./01-funcoes-puras-e-efeitos.md).

**Imutabilidade rasa × profunda.** Referência imutável a objeto mutável não é imutabilidade. Um tipo só é imutável se todo estado alcançável por ele também é.

**Imutabilidade como estratégia de projeto de classe.** Receita consolidada: sem operações que alterem estado; todos os campos privados e de atribuição única; classe não estendível por quem poderia reintroduzir mutação (ou construção por fábrica com construtor fechado); defesa contra componentes mutáveis (copiar na entrada e na saída). Classes imutáveis são simples, seguras entre linhas de execução e boas chaves; o preço é um objeto por valor distinto.

## Regras

1. **DEVE** tornar imutáveis, por padrão, objetos de valor, mensagens, eventos, comandos, DTOs e quaisquer dados que cruzem fronteira de módulo ou de linha de execução. Porque: valor que não muda pode ser compartilhado sem cópia defensiva e sem sincronização.
2. **DEVE** garantir imutabilidade profunda: campos imutáveis cujo conteúdo alcançável também é imutável, ou cópia defensiva de componentes mutáveis na entrada e na saída. Porque: referência imutável a coleção mutável é imutabilidade aparente.
3. **DEVE** expor atualização como operação que devolve novo valor (com-campo, com-elemento, sem-elemento), nunca como método que muda o próprio objeto. Porque: o ponto de chamada precisa mostrar que algo mudou.
4. **DEVE** usar estrutura persistente (ou cópia com compartilhamento) quando versões antigas ainda são lidas, quando o dado é compartilhado entre linhas de execução ou quando a coleção é grande e atualizada com frequência. Porque: cópia total a cada passo é O(n) por atualização.
5. **DEVE** conter a mutação local: o acumulador mutável não é devolvido, não é guardado em campo e não é capturado por função que sobrevive à chamada; ao terminar, vira valor imutável. Porque: o benefício da imutabilidade está na fronteira, não no corpo.
6. **DEVE** medir antes de substituir uma estrutura imutável por mutável por "desempenho". Porque: o custo costuma estar em outro lugar (I/O, consulta, serialização) e a mutação reabre aliasing e corridas.
7. **DEVERIA** adotar imutabilidade pelas bordas para dentro em base existente: primeiro mensagens e valores novos, depois parâmetros e retornos, depois campos internos. Porque: a mudança gradual é revisável e reversível; reescrita total não é.
8. **DEVERIA** preferir construção completa (todos os campos no ato) a construção parcial seguida de preenchimento. Porque: objeto sempre válido dispensa estado "ainda não inicializado".
9. **DEVERIA** usar acumulação por dobra (fold) ou construtor mutável local em laços que montam coleções grandes, em vez de reatribuir a coleção a cada passo. Porque: evita O(n²) sem abrir mão da fronteira pura.
10. **DEVERIA** usar igualdade e hash por conteúdo em tipos imutáveis de valor. Porque: valor mutável como chave de índice "some" quando muda.
11. **EVITAR** setters públicos e objetos que se tornam utilizáveis apenas depois de chamadas em ordem. Porque: o estado intermediário é uma situação a mais para raciocinar e testar.
12. **EVITAR** imutabilidade dogmática em dados de altíssima frequência de atualização e vida longa (buffers, caches quentes, contadores, grandes matrizes numéricas). Porque: aí o custo medido é real; mantenha mutação encapsulada atrás de uma interface estreita.
13. **EVITAR** compartilhar estrutura mutável "só leitura" por convenção. Porque: convenção não impede escrita nem corrida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tipo pequeno, representa valor de domínio | Imutável, com atualização por cópia | — |
| Coleção grande, muitas leituras de versões antigas ou compartilhada entre linhas de execução | Estrutura persistente | Cópia total só se pequena |
| Coleção local montada em laço | Construtor mutável local, congelar ao devolver | Dobra com acumulador imutável |
| Mutação local mostrou-se o gargalo (medido) | Mantenha mutação encapsulada e a interface imutável | Fique com a versão imutável |
| Objeto tem ciclo de vida e identidade (entidade) | Estado mutável encapsulado, com invariantes; passe valores imutáveis para dentro e para fora | Se o ciclo de vida é só uma sequência de versões, modele como valores sucessivos |
| Base legada mutável | Adotar pelas bordas e por novos tipos; congelar apenas o que cruza fronteira | Não reescrever o que não muda |
| Precisa guardar o "antes" para comparar, desfazer ou auditar | Guardar o valor anterior (barato com compartilhamento) | Clonar objeto vivo é frágil |
| Dado de alta taxa de escrita e tempo real estrito | Estrutura efêmera encapsulada | Persistente |

> Nota (posição minoritária): defensores de mutação controlada (posição imperativa pragmática) sustentam que, em código de desempenho crítico, o custo constante das estruturas persistentes (ponteiros, localidade) é decisivo e que aliasing é gerenciável por disciplina de posse. A base adota imutabilidade como padrão e mutação encapsulada como exceção medida.

## Checklist

**Ao planejar**

- [ ] Classifiquei os tipos: valor (imutável), entidade (mutável encapsulada) ou acumulador local.
- [ ] Defini onde ficam as fronteiras que só aceitam valores imutáveis (mensagens, eventos, parâmetros públicos).
- [ ] Considerei o tamanho das coleções e a frequência de atualização antes de escolher cópia total ou estrutura persistente.
- [ ] Previ o caminho de adoção gradual (bordas primeiro).

**Ao revisar**

- [ ] Nenhum setter público em tipo de valor.
- [ ] Campos de coleção não são mutáveis alcançáveis de fora; cópia defensiva onde necessário.
- [ ] Laços não reatribuem coleção grande a cada passo.
- [ ] Mutação local não escapa (não é devolvida, guardada ou capturada).
- [ ] Troca por estrutura mutável por desempenho traz medição.
- [ ] Igualdade e hash dos tipos de valor são por conteúdo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Classe com campos de atribuição única, mas que devolve a lista interna | Devolver cópia imutável ou visão somente leitura realmente imutável |
| Cópia defensiva em todo método, em todo nível | Tornar o tipo imutável e dispensar as cópias |
| Laço que copia a coleção inteira a cada iteração | Construtor local ou dobra; ou estrutura persistente |
| Objeto usado como chave de índice e depois alterado | Chave imutável, igualdade por conteúdo |
| "Somente leitura" por convenção de documentação | Tipo imutável ou visão imutável imposta |
| Construtor mutável escapa e é alterado depois de "congelado" | Invalidar o construtor após a conversão |
| Imutabilidade imposta a buffer de alta frequência, com queda de desempenho medida | Encapsular a mutação atrás de interface estreita |
| Tipo "imutável" que contém referência a objeto mutável compartilhado | Imutabilidade profunda ou cópia defensiva |
| Estado intermediário "ainda não inicializado" | Construção completa e válida |

## Exemplo agnóstico

```
// valor imutável com atualização por cópia
registro Endereço(rua, cidade, cep)          // todos os campos fixados na criação
função comCidade(e, novaCidade) -> Endereço:
    devolve Endereço(e.rua, novaCidade, e.cep)

// compartilhamento estrutural (lista encadeada persistente)
a = [3, 2, 1]
b = 4 :: a            // novo nó apontando para a; a continua [3,2,1] e b = [4,3,2,1]
c = 9 :: a            // c e b compartilham a; nenhum copiou a

// mutação local contida: a função é pura na fronteira
função quadradosDosPares(entrada) -> lista imutável:
    construtor = novoConstrutorMutável()       // invisível fora desta função
    para cada x em entrada:
        se x % 2 == 0: construtor.adicionar(x * x)
    devolve construtor.congelar()              // construtor inutilizado após congelar

// versões anteriores por baixo custo
v1 = mapaPersistente.vazio().com("a", 1)
v2 = v1.com("b", 2)         // v1 continua {a:1}; v2 reaproveita quase toda a estrutura de v1
desfazer = v1               // desfazer é guardar a versão anterior
```

## Referências

**Livros**

- Chris Okasaki, *Purely Functional Data Structures* — tese de doutorado que originou o livro; lidos o resumo e a seção 1.1 — https://www.cs.cmu.edu/~rwh/students/okasaki.pdf — embasa: persistente × efêmera; toda estrutura funcional é persistente; estruturas funcionais podem alcançar eficiência assintótica comparável; amortização exige avaliação preguiçosa quando há persistência; limites inferiores teóricos em alguns problemas. Leitura por extração local de texto do PDF; a tese não é o livro publicado.
- Harold Abelson, Gerald Jay Sussman, *Structure and Interpretation of Computer Programs*, seção 3.1.3 — https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-20.html — embasa: custos da atribuição (identidade, aliasing, dependência de ordem).
- Joshua Bloch, *Effective Java*, capítulo 4 (classes e interfaces), item "Minimize mutability" — (não aberto: citado por conhecimento consolidado) — embasa: receita de classe imutável e benefícios (segurança entre linhas de execução, uso como chave, simplicidade); confirmada pela fonte aberta abaixo.

**Artigos/papers**

- Ben Moseley, Peter Marks, *Out of the Tar Pit* — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: estado como causa principal de complexidade e a conveniência de limitá-lo e gerenciá-lo. Leitura por extração local de texto do PDF.

**Blogs**

- Rich Hickey, *The Value of Values* (transcrição da palestra) — https://github.com/matthiasn/talk-transcripts/blob/master/Hickey_Rich/ValueOfValues.md — embasa: valor × lugar; reprodutibilidade; ausência de política de bloqueio para valores; valores como interface entre componentes.

**Sites/guias de referência**

- Tutorial oficial da plataforma Java, *A Strategy for Defining Immutable Objects* — https://docs.oracle.com/javase/tutorial/essential/concurrency/imstrat.html — embasa: quatro regras de classe imutável (sem setters, campos privados de atribuição única, classe não estendível, cópia de componentes mutáveis).
- Documentação de referência de Clojure, *Data Structures* — https://clojure.org/reference/data_structures — embasa: coleções persistentes com compartilhamento estrutural, garantias de desempenho para uso persistente, acesso por índice em log₃₂ n.
- Documentação de referência de Clojure, *Transients* — https://clojure.org/reference/transients — embasa: mutação local para acelerar construção de coleções grandes, retorno a persistente em O(1), restrição a uma única linha de execução e inutilização após o retorno.
