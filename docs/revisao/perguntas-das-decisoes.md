# Perguntas das decisões: proposta de reescrita

Rascunho para revisão. **Nada aqui foi aplicado nos casos.** Regra usada (do plano de redesenho):

- A pergunta diz **a situação** e **o que você escolhe**, nessa ordem.
- Opções **concretas** (o que você faria, não um rótulo técnico) e com **a mesma estrutura de frase**: todas começam com verbo no infinitivo.
- Sem sigla ou número que o leitor ainda não aprendeu naquele ponto (ex.: "rps" antes de "pedidos por segundo").
- Os ids e a recomendada não mudam; só o texto de `prompt` e `label`.

Marque cada linha com ok, ajuste ou manter o atual.

---

## Mural de avisos do condomínio

### 2. O que precisa ser bom?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Você conversa com o síndico antes de começar. O que fica combinado? | Antes de começar, você conversa com o síndico. O que vocês combinam? |
| tudo | Tudo no máximo: abre na hora e nunca sai do ar (99,99%) | Pedir tudo no máximo: abrir na hora e nunca sair do ar (99,99%) |
| medidos ★ | Três metas com número: abre em até 2 s, fica 99% no ar, custa até R$ 50 por mês | Fechar três metas com número: abrir em até 2 s, ficar 99% no ar, custar até R$ 50 por mês |
| depois | Só as funções agora (publicar e ler); rapidez e custo se veem depois | Combinar só as funções (publicar e ler) e deixar rapidez e custo para depois |

### 4. Onde o mural vai rodar?

| | Atual | Proposta |
|---|---|---|
| Pergunta | O mural precisa ficar ligado em algum computador. Qual? | O mural precisa ficar ligado dia e noite em algum computador. Onde você o coloca? |
| pc | No computador do síndico, ligado na sala dele | Rodar no computador do síndico, ligado na sala dele |
| gerenciada ★ | Numa hospedagem gerenciada: você entrega o código, a empresa cuida da máquina | Contratar uma hospedagem gerenciada: você entrega o código e a empresa cuida da máquina |
| vm | Numa máquina alugada na nuvem, que você instala e mantém | Alugar uma máquina na nuvem e instalar e manter tudo você mesmo |

### 5. Onde os avisos ficam guardados?

| | Atual | Proposta |
|---|---|---|
| Pergunta | O síndico publica um aviso. Onde ele fica, para os moradores lerem depois? | O síndico publica um aviso e os moradores leem depois. Onde você guarda o aviso? |
| arquivo | Num arquivo de texto no próprio servidor do mural | Gravar num arquivo de texto no próprio servidor do mural |
| planilha | Numa planilha on-line que o mural lê e escreve | Gravar numa planilha on-line que o mural lê e escreve |
| banco ★ | Num banco relacional que a própria hospedagem oferece | Gravar num banco relacional que a própria hospedagem oferece |

### 8. Precisa de cache?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Alguém do grupo, que trabalha com tecnologia, sugere "pôr um cache por garantia". O que você faz? | Um morador que trabalha com tecnologia sugere "pôr um cache por garantia". Veja no painel quanto o mural leva para abrir hoje. O que você faz? |
| por-cache | Pôr o cache agora, por garantia | Pôr o cache agora, por garantia |
| nao ★ | Não pôr; anotar o gatilho: "se abrir demorar mais de 1 s no pico, voltar aqui" | Não pôr agora e anotar o gatilho: "se abrir passar de 1 s no pico, voltar aqui" |
| maquina-maior | Contratar o plano maior da hospedagem, para sobrar ainda mais | Contratar o plano maior da hospedagem, para sobrar ainda mais |

*(Mudança principal: a pergunta aponta para o tempo de abertura no painel, 150 ms no caminho recomendado, que é o que torna o cache desnecessário. Não cito o número porque ele depende das escolhas anteriores.)*

---

## Encurtador de URL

### 2. O que precisa ser bom?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Você tem uma hora com a líder. O que sai dessa conversa? | Você tem uma hora com a líder para definir o que o encurtador precisa cumprir. O que sai dessa conversa? |
| tudo | Tudo no máximo: bilhões de links, 99,999% de disponibilidade | Pedir tudo no máximo: bilhões de links e 99,999% no ar |
| medidos ★ | 3 ou 4 atributos com número, e o resto explicitamente "não importa agora" | Fechar 3 ou 4 metas com número e dizer por escrito o que não importa agora |
| depois | Só funcionalidades agora; desempenho e segurança "depois" | Combinar só as funções e deixar rapidez e segurança para depois |

### 5. Por onde começar a estrutura?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Time de 3 pessoas, 2,3 rps no pico. Como organizar o código que roda? | O time tem 3 pessoas e o pico é de 2,3 pedidos por segundo. Como você organiza o código? |
| modular ★ | Monolito modular: um deploy, quatro módulos com fronteiras claras | Fazer um programa só, dividido em quatro módulos com fronteiras claras (monolito modular) |
| micro | Microsserviços: um serviço por responsabilidade | Fazer um programa separado para cada responsabilidade (microsserviços) |
| serverless | Funções serverless | Fazer funções avulsas que a nuvem liga a cada pedido (serverless) |

*(O nome técnico vai entre parênteses no fim: o leitor entende antes de ler o jargão.)*

### 6. Onde guardar os links?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Cada link é uma linha: código, destino, dono, data, status. Onde ela mora? | Cada link vira um registro com código, destino, dono, data e status. Onde você guarda esses registros? |
| relacional ★ | Banco relacional com índice único no código | Guardar num banco relacional, com índice único no código |
| chave-valor | Banco chave-valor distribuído | Guardar num banco chave-valor espalhado por várias máquinas |
| memoria | Guardar tudo num cache em memória | Guardar tudo só num cache em memória |

### 7. Como gerar o código curto?

| | Atual | Proposta |
|---|---|---|
| Pergunta | O código vai parar em cartazes e mensagens. Uma vez publicado, não muda. Como gerá-lo? | O código curto vai parar em cartazes e mensagens e nunca mais muda. Como você gera cada código? |
| sequencial | Contador sequencial em base62 (1, 2, …, a, b, …) | Contar em sequência, em base62 (1, 2, …, a, b, …) |
| aleatorio ★ | 7 caracteres aleatórios + índice único + novo sorteio se colidir | Sortear 7 caracteres e sortear de novo se o código já existir (o índice único avisa) |
| hash | Hash da URL de destino, truncado | Calcular um resumo (hash) do endereço de destino e cortar em 7 caracteres |

### 8. Redirecionamento permanente ou temporário?

| | Atual | Proposta |
|---|---|---|
| Pergunta | Quando alguém abre o link curto, que resposta o App devolve? | Alguém abre o link curto e o App manda o navegador para o destino. Que tipo de resposta o App usa? |
| 301 | 301 permanente | Responder 301 (permanente): o navegador guarda e não volta a perguntar |
| 302 ★ | 302 temporário, sem guardar (no-store) | Responder 302 (temporário) e pedir para não guardar: o navegador pergunta toda vez |

*(As duas opções passam a dizer a consequência visível, que é o que decide.)*

### 11. Como conter o abuso?

| | Atual | Proposta |
|---|---|---|
| Pergunta | O que muda na criação de links? | Golpistas estão criando links que levam a páginas falsas. O que muda na criação de links? |
| manual | Mais gente revisando denúncias | Pôr mais gente revisando as denúncias |
| captcha | CAPTCHA e login obrigatórios para todo mundo | Exigir CAPTCHA e login de todo mundo |
| camadas ★ | Defesa em camadas: limite por origem, checagem do destino, só http(s), remoção imediata | Combinar várias barreiras: limite por origem, checagem do destino, só http(s) e remoção imediata |

*(A pergunta atual não tem situação; o passo anterior conta o golpe, mas quem cai direto no passo não sabe.)*

### 12. O produto quer contar cliques

| | Atual | Proposta |
|---|---|---|
| Pergunta | Cada redirecionamento precisa somar 1 ao contador do link. Como? | O produto quer mostrar quantos cliques cada link recebeu. Como você soma cada clique? |
| update | Alterar o contador no banco a cada clique (um UPDATE) | Somar 1 no banco a cada clique (um UPDATE por clique) |
| lote ★ | Somar em memória e gravar tudo de uma vez (em lote) a cada 10 s | Somar na memória e gravar tudo de uma vez a cada 10 s (em lote) |
| fila | Publicar cada clique numa fila e consumir em outro serviço | Mandar cada clique para uma fila e somar em outro serviço |

### 14. O que fazer agora?

| | Atual | Proposta |
|---|---|---|
| Pergunta | 926 rps no pico, App saturado, banco a 51%. Qual a mudança? | No pico chegam 926 pedidos por segundo. O App não dá conta, e o banco está usando metade da capacidade. O que você muda? |
| big-tech | "Como as big techs": cache espalhado em várias máquinas, 4 shards e microsserviços | Copiar as big techs: cache em várias máquinas, banco dividido em 4 partes e microsserviços |
| maior | Trocar a máquina por uma 2× maior | Trocar a máquina do App por uma 2× maior |
| horizontal ★ | 3 instâncias sem estado atrás de um balanceador (N+1) | Rodar 3 cópias do App atrás de um balanceador, com uma de folga (N+1) |
