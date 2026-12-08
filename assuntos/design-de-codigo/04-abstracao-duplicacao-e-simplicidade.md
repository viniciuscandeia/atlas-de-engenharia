---
assunto: "design-de-codigo"
topico: "abstracao-duplicacao-e-simplicidade"
resumo: "Regras para decidir quanta abstração criar: DRY como unicidade de conhecimento, duplicação acidental × real, regra de três, YAGNI, design simples em ordem de prioridade e reversão de abstrações erradas."
quando_ler: "ao decidir entre duplicar e extrair código, ao adicionar flexibilidade \"para o futuro\", ao revisar uma abstração que acumula parâmetros e condicionais, ou ao escolher entre duas soluções de complexidade diferente."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/06-principios-solid, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto, planejamento-e-requisitos, escalabilidade-e-performance, decisoes-e-documentacao]
---
# Abstração, duplicação e simplicidade: DRY, KISS, YAGNI e design simples

## Conceitos

**Abstração** é a escolha de tratar como um só conceito coisas que diferem em detalhes. Toda abstração cobra três custos permanentes: um nome que o leitor precisa aprender, uma **indireção** (para entender o chamador é preciso ler o abstraído) e um **acoplamento** entre todos os chamadores (mudar o abstraído muda todos). Ela só compensa quando o custo de entendimento e de acoplamento é menor que o custo de manter as cópias sincronizadas.

**Indireção × abstração.** Indireção é só um nível a mais entre chamador e comportamento (um método que apenas delega, uma camada que apenas repassa). Abstração de verdade esconde uma decisão e oferece um conceito que o leitor consegue usar sem abrir a implementação. Indireção sem conceito é custo puro: aumenta o caminho de leitura sem reduzir nada que precise ser sabido.

**DRY (Don't Repeat Yourself)** enuncia: todo pedaço de conhecimento do sistema deve ter uma representação única, não ambígua e autoritativa. O alvo é **conhecimento** (uma regra de negócio, um formato, uma constante de domínio, um esquema), não texto. Dois trechos idênticos que codificam decisões independentes não violam DRY. Um mesmo conhecimento expresso em formas diferentes (regra de validação no cliente e no servidor, esquema de dados e classe que o espelha, documentação que repete o código) viola DRY mesmo sem nenhuma linha parecida. O benefício esperado: quando um conhecimento do domínio muda, um só lugar do sistema muda.

**Duplicação real × acidental.**

- *Real*: as duas ocorrências representam o mesmo conhecimento e **devem mudar juntas**. Divergir é um defeito. Exemplo: a regra que calcula o valor final de um pedido aparece em dois fluxos.
- *Acidental (coincidente)*: as ocorrências são parecidas hoje porque as necessidades hoje coincidem, mas **têm motivos independentes para mudar**. Exemplo: duas telas formatam um nome de forma idêntica, mas por exigências de produtos diferentes.
- Teste prático: "se a regra mudar para um dos lados, o outro deve mudar também?" Sim = real. Não, ou não sei = acidental ou ainda indeterminada.

**Regra de três.** Tolera-se a primeira duplicação, extrai-se na terceira ocorrência. Ela existe porque, com uma ocorrência, não há padrão; com duas, o padrão é hipótese; com três, as variações reais ficam visíveis e dá para decidir o que é comum e o que varia. É heurística, não lei: serve para impedir extração feita antes de o conceito existir.

**A abstração errada.** Sequência típica: alguém extrai duplicação aparente; chega um requisito que "quase" cabe; outro desenvolvedor mantém a abstração e acrescenta um parâmetro e um condicional; repetido várias vezes, o código compartilhado vira um emaranhado de ramificações em que cada chamador usa um subconjunto, e a coisa fica difícil de entender e de mudar. A pressão para manter vem do custo já investido e da aparência de "código reaproveitado". A afirmação central: **duplicação custa menos que a abstração errada**, porque duplicação é local e barata de corrigir, e a abstração errada é compartilhada e cara de desfazer.

**YAGNI (You Aren't Gonna Need It)** diz para não construir capacidade que não é exigida agora. O custo de uma funcionalidade presumida tem quatro parcelas:

- *construção*: esforço de analisar, codificar e testar algo que pode nunca ser usado;
- *atraso*: o que deixou de ser entregue enquanto isso era feito;
- *carregamento*: a complexidade extra que desacelera toda mudança posterior, até a funcionalidade ser usada ou removida;
- *reparo*: se a intenção estava certa e o desenho errado, vira dívida a corrigir.

Dados de experimentação de produto indicam que apenas cerca de um terço das ideias analisadas com cuidado melhora a métrica-alvo; logo a chance de uma funcionalidade presumida não ser usada é de pelo menos dois em três. YAGNI **não** proíbe esforço que torna o código mais fácil de mudar (refatoração, testes, nomes bons), nem escolhas gratuitas que preservam opções sem acrescentar complexidade, e **depende** de código maleável: sem testes automatizados, refatoração e entrega frequente, adiar a flexibilidade deixa de ser barato.

**KISS (Keep It Simple)** é o princípio geral de preferir a solução mais simples que resolve o problema. Sozinho é vago; fica operacional com os critérios abaixo.

**Simples × fácil.** *Simples* (de "uma dobra") é propriedade do artefato: poucas coisas entrelaçadas, cada parte com uma função. O oposto é *complexo* (entrelaçado): preocupações que não deveriam depender umas das outras estão acopladas. *Fácil* (de "próximo") é relação com quem constrói: familiar, à mão, já conhecido. Fácil é relativo à pessoa; simples é verificável no artefato. Escolher o fácil acelera o começo e acumula entrelaçamento até o projeto travar; escolher o simples custa mais reflexão no início e mantém o ritmo. A pergunta de design é "isto entrelaça preocupações?", não "isto é conveniente de escrever?". Ferramentas de segurança (testes, tipos, refatoração) reduzem o risco, mas não tornam o artefato simples.

**As quatro regras do design simples** (em ordem de prioridade; o design é simples se, e somente se):

1. passa em todos os testes;
2. revela a intenção (quem lê entende o propósito);
3. não tem duplicação (cada decisão em um só lugar: "uma vez e somente uma");
4. tem o menor número de elementos (classes, métodos, camadas) que satisfaça as três anteriores.

A ordem importa: duplicação eliminada à custa de intenção obscura viola a regra 2 antes de cumprir a regra 3. Na prática as regras 2 e 3 se refinam mutuamente: remover duplicação costuma revelar o conceito que merece um nome, e dar nome ao conceito costuma expor a duplicação escondida. A regra 4 é a que corta abstrações especulativas.

**Otimização prematura.** É gastar esforço e clareza em eficiência de partes não medidas. A formulação original: ignorar pequenas eficiências na grande maioria dos casos, **mas não perder as oportunidades no pequeno trecho realmente crítico**, que se identifica por **medição**, porque a intuição sobre onde está o gargalo costuma falhar. É o mesmo raciocínio de YAGNI aplicado a desempenho: pagar complexidade agora por um benefício que não foi demonstrado. A mecânica de medir e otimizar está em [escalabilidade-e-performance](../escalabilidade-e-performance/).

**Complexidade se conserva.** Lei de Tesler (lei da conservação da complexidade): todo sistema tem uma quantidade de complexidade inerente que não se elimina, só se desloca entre o sistema e quem o usa. Larry Tesler defendia que o engenheiro gaste uma semana a mais para reduzir a complexidade em vez de fazer milhões de usuários gastarem um minuto cada. Aplicada ao código: abstração, biblioteca e módulo que "simplificam" o uso costumam só empurrar a complexidade para quem implementa ou para outro consumidor.

**Escopo deste tópico.** A mecânica passo a passo de extrair e de reverter (inline, narrow, delete) está em [23-refatoracao](./23-refatoracao/INDICE.md). MVP e arquitetura mínima como decisão de produto estão em [planejamento-e-requisitos](../planejamento-e-requisitos/). Gestão de débito técnico está em [decisoes-e-documentacao](../decisoes-e-documentacao/). Aqui está o **critério** de quando abstrair, duplicar ou desfazer.

## Regras

1. **DEVE** tratar DRY como unicidade de conhecimento, não de texto: antes de unificar trechos parecidos, responder "se um mudar, o outro deve mudar?". Porque: unir código que tem motivos distintos para mudar cria acoplamento artificial.
2. **DEVE** garantir uma única fonte autoritativa para cada regra de negócio, constante de domínio e esquema, e gerar ou derivar as demais representações dela (validações, documentação, tipos espelhados, dados de teste). Porque: representações duplicadas divergem silenciosamente, e a divergência vira defeito.
3. **DEVE** distinguir duplicação real de acidental antes de extrair. Porque: só a real compensa o custo de abstração; a acidental se desfaz quando as necessidades divergem.
4. **DEVERIA** esperar a terceira ocorrência (regra de três) antes de extrair uma abstração nova, salvo quando as ocorrências já são reconhecidamente o mesmo conhecimento. Porque: com poucos exemplos, a abstração se ajusta ao acaso das ocorrências em vez do conceito.
5. **DEVE** extrair imediatamente quando a duplicação é de **conhecimento de domínio** cuja divergência causa dano (cálculo financeiro, regra de autorização, formato de contrato entre módulos), mesmo com duas ocorrências. Porque: o custo esperado de divergência supera o risco da abstração prematura; nesse caso, a regra de três é adiamento imprudente.
6. **DEVE** dar à abstração extraída um nome que descreva o **conceito do domínio**, não o comportamento atual das ocorrências. Porque: nome atrelado ao comportamento atual torna cada mudança uma renomeação e esconde o conceito.
7. **DEVE** tratar como sinal de abstração errada o crescimento de parâmetros booleanos ou de modo, de condicionais internos que escolhem o comportamento por chamador e de chamadores que usam subconjuntos disjuntos do código. Porque: são os sintomas da sequência "quase cabe, acrescenta-se um parâmetro".
8. **DEVE**, ao detectar abstração errada, preferir reintroduzir a duplicação (inline em cada chamador, manter só o que cada um usa, apagar o resto) a acrescentar mais uma opção. Porque: o custo afundado não é argumento; cada chamador volta a ter só o código de que precisa e novas abstrações corretas podem emergir depois. Detalhes mecânicos: [23-refatoracao](./23-refatoracao/INDICE.md).
9. **EVITAR** adicionar parâmetro, condicional ou ponto de extensão a código compartilhado para atender um chamador novo sem antes perguntar se esse chamador pertence à mesma abstração. Porque: é o passo que transforma abstração razoável em abstração errada.
10. **EVITAR** construir funcionalidade, ponto de extensão, configuração ou camada que nenhum requisito atual exige (YAGNI). Porque: carrega custo de complexidade em toda mudança futura, e a probabilidade de acertar a necessidade futura é baixa.
11. **DEVE** preservar escolhas que mantêm opções abertas sem custo de complexidade (um dado em tabela em vez de condicional espalhado, uma interface já pedida por dois consumidores). Porque: YAGNI não é contra decisões baratas e reversíveis; é contra pagar agora por algo incerto.
12. **DEVERIA** aplicar as quatro regras do design simples nesta ordem: testes passando, intenção revelada, sem duplicação de conhecimento, menor número de elementos. Porque: a ordem resolve os conflitos entre "remover duplicação" e "ficar legível".
13. **DEVE** preferir o **simples** ao **fácil**: avaliar uma escolha pelo entrelaçamento de preocupações que ela introduz, não pela conveniência de escrevê-la ou pela familiaridade. Porque: a conveniência cobra juros em cada mudança posterior.
14. **DEVERIA** preferir dados simples e funções que os transformam a hierarquias e estado compartilhado quando ambos resolvem o problema. Porque: menos preocupações ficam entrelaçadas (valor e tempo, dado e comportamento).
15. **DEVE** medir antes de otimizar e limitar a otimização ao trecho comprovadamente crítico. Porque: a intuição sobre o gargalo falha; complexidade sem ganho medido é custo líquido.
16. **EVITAR** indireção sem conceito (delegação pura, camada que só repassa, "wrapper" de uma chamada). Porque: aumenta o caminho de leitura sem esconder nenhuma decisão.
17. **DEVERIA** remover abstração, configuração ou código especulativo que não foi usado ao fim do ciclo em que se esperava usá-lo. Porque: o custo de carregamento continua sendo pago enquanto o item existe.
18. **DEVE** apoiar a política "simples agora, evoluir depois" em testes automatizados e refatoração contínua. Porque: sem essas práticas a mudança tardia é cara, e adiar a flexibilidade deixa de ser racional (ver nota abaixo).
19. **EVITAR** reescrever em nome de "limpeza" código alheio que funciona sem alinhar com o time, e **EVITAR** tratar "zero duplicação" como métrica de qualidade. Porque: reduzir duplicação dá sensação de progresso mensurável, mas pode trocar flexibilidade por brevidade e danificar a colaboração.
20. **DEVERIA** deixar duplicação temporária e consciente (marcada, com motivo) durante a exploração de um conceito novo, e extrair quando o padrão estiver claro. Porque: é mais barato gerenciar duplicação provisória que se recuperar de uma abstração incorreta.
21. **DEVE** decidir de forma explícita quem absorve a complexidade inerente de uma capacidade (autor da abstração, consumidor, outro módulo ou o usuário) e registrar a decisão. Porque: a complexidade inerente não desaparece, só muda de lugar; ela deve ficar com quem a entende e a paga uma vez, não com cada consumidor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dois trechos parecidos e "se um mudar, o outro muda" é verdadeiro | Tratar como duplicação real: extrair com nome de conceito | Se não muda junto, tratar como acidental: manter separados |
| Duas ocorrências de conhecimento de domínio de alto dano ao divergir | Extrair já (única fonte autoritativa) | Aguardar a terceira ocorrência |
| Duas ocorrências de lógica de baixo risco, conceito ainda incerto | Tolerar a duplicação e anotar | Se já há consenso de que é o mesmo conceito, extrair |
| Três ocorrências com as mesmas variações | Extrair; o que varia vira parâmetro ou ponto de extensão | Se as variações diferem muito em estrutura, manter separadas |
| Mesmo conhecimento em formas diferentes (esquema, validação, doc) | Definir uma fonte e gerar/derivar as outras | Se não for viável gerar, ter verificação automática de consistência |
| Código compartilhado ganhou parâmetro ou condicional para um novo chamador | Perguntar se o chamador pertence ao conceito; se não, criar código próprio | Se pertence, alterar o conceito, não só adicionar opção |
| Abstração com parâmetros de modo e chamadores usando subconjuntos | Reintroduzir duplicação (inline), podar por chamador, re-extrair só o que for comum | Se o conceito for estável e a variação pequena, manter e nomear melhor |
| Requisito futuro provável mas não pedido | Não construir; manter o código fácil de mudar | Se é decisão gratuita e sem complexidade, tomá-la |
| Mudar depois for caro (migração de dados, contrato público, API externa) | Decidir cedo o aspecto irreversível; aplicar YAGNI ao resto | Se reversível, adiar |
| Duas soluções com mesmo comportamento | Escolher a que passa os testes, é mais legível, tem menos duplicação de conhecimento e menos elementos, nessa ordem | Se empatam, a de menor entrelaçamento |
| Duas soluções: uma familiar mas entrelaçada, outra menos familiar mas simples | Escolher a simples e registrar a curva de aprendizado | Se a equipe não consegue manter a simples, rever o custo real de mantê-la |
| Tentação de otimizar sem medição | Medir primeiro, otimizar só o trecho crítico | Se já há requisito de latência medido, ver [escalabilidade-e-performance](../escalabilidade-e-performance/) |
| Abstração existente sem uso por mais de um chamador | Inline; reintroduzir quando houver segundo uso real | Se for ponto de extensão exigido por contrato, manter |
| Camada ou classe que só delega | Remover | Se isola dependência externa instável, manter com nome de conceito |
| Time sem testes nem refatoração segura | Investir nisso antes de depender de YAGNI; permitir uma folga de flexibilidade | Com testes e entrega frequentes, aplicar YAGNI integralmente |

> Nota (posição minoritária): a regra de três é criticada como arbitrária. Há quem defenda extrair já na segunda ocorrência e inline se a escolha falhar, porque desfazer abstração é barato quando o time domina a refatoração segura, e remover duplicação cedo revela abstrações escondidas. A posição dominante (adotada aqui) é esperar evidência suficiente, porque na prática o custo de desfazer é subestimado: abstrações extraídas ganham chamadores, e cada chamador ancora a forma errada.

> Nota (posição minoritária): quando o custo de mudança é alto por razões fora do código (sem testes, contrato público, hardware, regulação), a evidência a favor de YAGNI enfraquece. Nesses casos, flexibilidade prevista pode ser hedge razoável. A posição dominante diz que mesmo assim se deve errar para o lado do simples, porque estruturas especulativas costumam acertar pouco e custar sempre.

> Nota (posição minoritária): alguns autores relativizam "limpeza" como objetivo: tratam o código limpo como defesa contra a incerteza, não como meta, e aconselham seguir as regras por um tempo para aprender e depois soltá-las. Não contradiz as regras acima; reforça que cada abstração deve se justificar por resultado de engenharia (facilidade de mudar), não por estética.

> Nota (posição minoritária): Bruce Tognazzini contesta a lei como absoluta: as pessoas resistem a ter a complexidade removida; ao simplificar a ferramenta, usuários tentam tarefas mais complexas e a complexidade reaparece em outra forma. A lei vale para complexidade inerente; a acidental pode e deve ser eliminada.

## Checklist

**Ao planejar**

- [ ] Cada funcionalidade e ponto de extensão planejado tem requisito atual que o exija; os demais foram retirados do escopo.
- [ ] As decisões de difícil reversão (contrato público, formato de dado persistido, protocolo) foram identificadas e tratadas separadamente das reversíveis.
- [ ] Para cada conhecimento de domínio relevante, existe uma única fonte autoritativa definida (esquema, regra, tabela).
- [ ] Existe plano de testes e de refatoração segura que torna viável adiar a flexibilidade.
- [ ] Metas de desempenho que justificam complexidade estão expressas e mensuráveis; o resto é implementado da forma mais simples.

**Ao revisar**

- [ ] Cada abstração nova tem pelo menos duas ou três ocorrências reais, ou protege conhecimento de domínio de alto dano.
- [ ] A duplicação removida era real (mudaria junto), e não coincidência de forma.
- [ ] O nome da abstração descreve o conceito do domínio, não o comportamento atual.
- [ ] Nenhum parâmetro booleano ou de modo, nem condicional por chamador, foi acrescentado a código compartilhado sem discutir se o chamador pertence ao conceito.
- [ ] Não há código, parâmetro, configuração ou camada sem uso atual.
- [ ] Nenhuma indireção sem conceito foi introduzida.
- [ ] Os testes passam e revelam a intenção; só depois se avaliou duplicação e quantidade de elementos.
- [ ] Nenhuma otimização foi incluída sem medição que a justifique.
- [ ] A mesma regra de negócio não aparece em formas diferentes (validação, doc, esquema) sem mecanismo que garanta consistência.
- [ ] O diff não reescreve código funcional alheio apenas para reduzir duplicação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função compartilhada com muitos parâmetros booleanos e `if` internos por chamador | Inline em cada chamador, podar o não usado, extrair só o que for comum |
| Abstração extraída de duas ocorrências que logo divergem | Reintroduzir a duplicação; reabstrair após ver o padrão |
| Unir trechos só porque o texto é igual (duplicação acidental) | Separar; documentar por que são independentes |
| Mesma regra de negócio expressa em duas formas, sem fonte autoritativa | Escolher a fonte, derivar a outra ou verificar consistência por teste |
| "Framework interno" ou ponto de extensão com um único uso | Remover; reintroduzir quando houver o segundo uso real |
| Hierarquia ou camadas "para o futuro" que ninguém estendeu | Remover; ver [06-principios-solid](./06-principios-solid/INDICE.md) para extensão quando justificada |
| Nome genérico (`Handler`, `Manager`, `process`, `doStuff`) numa abstração compartilhada | Nomear pelo conceito do domínio; se não houver conceito, não há abstração |
| Cada mudança de requisito exige mexer em múltiplos chamadores do abstraído e em parâmetros | Abstração acopla o que não devia: desfazer ou dividir |
| Indireção: classe/método que apenas delega | Remover o intermediário ou dar a ele responsabilidade de conceito |
| Otimização sem medição, com código mais obscuro | Reverter para o simples; medir e otimizar só o gargalo |
| "Zero duplicação" como meta de revisão, com rejeição de PR por texto repetido | Substituir pelo teste "mudam juntos?" |
| Reescrita "mais limpa" de código alheio que funcionava, sem alinhamento | Reverter ou propor como mudança discutida; preservar flexibilidade |
| Abstração mantida porque "já investimos nela" | Decidir pelo custo futuro, não pelo custo afundado |
| Solução escolhida pela familiaridade, com preocupações entrelaçadas (estado compartilhado, herança profunda) | Avaliar por entrelaçamento; preferir dados e funções simples |
| Configuração/flag nunca alterada em produção | Remover e fixar o valor |

## Exemplo agnóstico

Pseudocódigo. Dois fluxos calculam desconto.

```
# Situação inicial: duas ocorrências parecidas, conhecimentos diferentes?
funcao total_pedido_loja(itens):
    soma = soma(preco(i) * qtd(i) para i em itens)
    se soma > 100: soma = soma * 0.95        # promoção da loja
    retorna soma

funcao total_pedido_atacado(itens):
    soma = soma(preco(i) * qtd(i) para i em itens)
    se soma > 100: soma = soma * 0.90        # contrato do atacado
    retorna soma
```

Pergunta de DRY: "se a regra de desconto da loja mudar, o atacado muda?" Não: regras com origens distintas (promoção × contrato). O cálculo da soma, porém, é conhecimento único ("subtotal = preço × quantidade"). Extrair só ele:

```
funcao subtotal(itens):                      # conhecimento único, extraído
    retorna soma(preco(i) * qtd(i) para i em itens)

funcao total_pedido_loja(itens):
    s = subtotal(itens)
    retorna s > 100 ? s * 0.95 : s

funcao total_pedido_atacado(itens):
    s = subtotal(itens)
    retorna s > 100 ? s * 0.90 : s
```

Abstração errada a evitar (unifica o que tem motivos distintos de mudança):

```
funcao total(itens, limite, taxa, modo, arredonda, ignora_frete):   # cresce a cada chamador
    ...
```

Se esta versão já existir e cada chamador usar subconjuntos, reverter: inline em cada chamador, manter só o ramo usado, apagar o resto, e re-extrair apenas o que continuar comum (por exemplo, `subtotal`).

Exemplo de conhecimento duplicado em forma diferente:

```
# Esquema (autoritativo)
campo: status  valores: {rascunho, publicado, arquivado}

# Violação: o mesmo conjunto de valores digitado à mão na validação, na doc e na UI
# Correção: validação, doc e opções da UI geradas a partir do esquema
# (ou um teste que falha se divergirem)
```

Exemplo de YAGNI: um requisito pede exportar relatório em um formato. Não criar "motor de exportação plugável com registro de formatos". Implementar a exportação direta; quando o segundo formato for exigido, a duplicação concreta mostra o ponto de extensão correto.

## Referências

**Livros**

- Andrew Hunt, David Thomas, *The Pragmatic Programmer* (2ª ed.), seções "DRY — The Evils of Duplication", "Orthogonality", "Reversibility" — https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/ — embasa: existência e posição da seção DRY (a página da editora lista o sumário e o extrato gratuito; o texto do enunciado vem da entrevista abaixo e de verbete de enciclopédia).
- Sandi Metz, Katrina Owen, TJ Stankus, *99 Bottles of OOP* (2ª ed.), cap. 1 e 2 (amostra oficial) — https://sandimetz.com/99bottles-sample-js — embasa: "Shameless Green", custo de abstrações precoces, "mais barato gerenciar duplicação temporária que se recuperar de abstração errada", DRY como troca entre custo de entendimento e custo de mudança, e que as Flocking Rules existem para refatoração passo a passo (as regras em si não foram lidas nesta amostra).
- Sandi Metz et al., *99 Bottles of OOP*, página do livro — https://sandimetz.com/99bottles — embasa: confirmação do tema "Flocking Rules" e refatoração segura.
- Kent Beck, *Extreme Programming Explained* — (não aberto: citado por conhecimento consolidado), caps. sobre design incremental — embasa: as quatro regras do design simples; confirmadas na fonte aberta de Fowler abaixo.

**Artigos/papers**

- Donald E. Knuth, "Structured Programming with go to Statements", *Computing Surveys* 6(4), 1974 — https://blogs.mathworks.com/steve/2009/08/27/knuth-on-go-to-1974/ (comentário com citação do trecho; o PDF original não pôde ser lido) — embasa: pequenas eficiências ignoradas na maior parte dos casos, a exceção do trecho crítico (cerca de 3%), e identificação por medição porque a intuição falha.

**Blogs**

- Laws of UX, "Tesler's Law" — https://lawsofux.com/teslers-law/ — embasa: enunciado da lei, origem em Larry Tesler (Xerox PARC, meados dos anos 1980, entrevista em *Designing for Interaction*), crítica de Tognazzini.
- Sandi Metz, "The Wrong Abstraction" — https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction — embasa: sequência de formação da abstração errada, "duplicação custa muito menos que a abstração errada", falácia do custo afundado e remédio (inline, podar, apagar, reabstrair).
- Martin Fowler, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: os quatro custos (construção, atraso, carregamento, reparo), o que YAGNI não significa, dependência de código maleável.
- Martin Fowler, "Beck Design Rules" — https://martinfowler.com/bliki/BeckDesignRules.html — embasa: as quatro regras do design simples em ordem, e a relação entre eliminar duplicação e revelar intenção.
- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: design evolutivo apoiado em testes, integração contínua e refatoração; YAGNI e especulação de flexibilidade; critérios de sistema simples.
- Dan Abramov, "Goodbye, Clean Code" — https://overreacted.io/goodbye-clean-code/ — embasa: troca de flexibilidade por menos duplicação, abstração que não suporta casos especiais futuros, limpeza como meio e não como meta, e o dano de reescrever código alheio sem alinhar.
- J. B. Rainsberger, "Clarifying the Rule of Three in Refactoring" — https://blog.jbrains.ca/permalink/clarifying-the-rule-of-three-in-refactoring — embasa: a regra de três como proteção contra remover duplicação sem distinguir acidental de essencial, e a posição minoritária de remover cedo e dar inline se errar.
- Rich Hickey, "Simple Made Easy" (palestra, registro em vídeo) — https://www.infoq.com/presentations/Simple-Made-Easy/ — embasa: simples (uma dobra, não entrelaçado) × fácil (próximo, familiar), "complectar", custo de longo prazo de escolhas fáceis.
- Bill Venners, entrevista com Dave Thomas e Andy Hunt, "Orthogonality and the DRY Principle" — https://www.artima.com/articles/orthogonality-and-the-dry-principle — embasa: DRY como conhecimento do sistema com representação autoritativa única, além do código (esquema, testes, build, documentação), e relação com ortogonalidade.

**Sites/guias de referência**

- Verbete "Law of conservation of complexity" — https://en.wikipedia.org/wiki/Law_of_conservation_of_complexity — embasa: enunciado ("complexidade que não pode ser removida nem escondida"), pergunta de quem deve arcar com ela, objeção de Tognazzini (única crítica apresentada).
- Verbete "Don't repeat yourself" — https://en.wikipedia.org/wiki/Don%27t_repeat_yourself — embasa: enunciado de DRY, origem, WET e a posição "AHA" (evitar abstrações apressadas).
- Verbete "Rule of three (computer programming)" — https://en.wikipedia.org/wiki/Rule_of_three_(computer_programming) — embasa: formulação e atribuição da regra de três, racional (custo de manutenção de três cópias) e ressalva de extração precoce travar abstração errada.
