---
assunto: arquitetura-de-clientes
topico: sistemas-de-design-e-bibliotecas-de-componentes
resumo: "Como projetar e governar um sistema de design como infraestrutura compartilhada: tokens em camadas, temas e modos, isolamento de estilos, componentes que carregam só comportamento, versionamento, depreciação, contribuição e medição de adoção."
quando_ler: "ao criar ou evoluir uma biblioteca de componentes compartilhada entre produtos, ao definir tokens e temas, ao decidir versionamento ou governança do sistema de design"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/05-composicao-de-front-ends-independentes, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/20-internacionalizacao-de-texto, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes]
---
# Sistemas de design e bibliotecas de componentes

## Conceitos

**Sistema de design** é um produto interno vivo, com donos, usuários (as equipes de produto), roteiro e ciclo de lançamento. Não é um guia de estilo estático. Ele reúne quatro artefatos que precisam permanecer sincronizados:

1. **Tokens de design**: decisões visuais nomeadas (cor, espaço, tipografia, raio, sombra, duração) guardadas em formato neutro de plataforma.
2. **Biblioteca de componentes**: código reutilizável que consome os tokens.
3. **Documentação viva e catálogo**: página por componente com uso, variações, estados, orientações de acessibilidade e exemplos executáveis, gerada ou validada a partir do código.
4. **Governança**: regras de contribuição, versionamento, depreciação e suporte.

**Tokens em camadas.** O modelo dominante tem três camadas, com referência sempre apontando para baixo:

| Camada | Papel | Exemplo de nome | Referencia |
|---|---|---|---|
| Primitiva (ou de referência) | Valores brutos, a paleta e as escalas | `cor.azul.600`, `espaco.4` | valor literal |
| Semântica (ou de sistema) | Intenção de uso, independente de aparência | `cor.fundo.acao`, `cor.texto.erro` | primitivos |
| De componente | Decisão local de um componente | `botao.fundo.hover` | semânticos |

Temas e modos entram trocando o mapeamento da camada semântica (e só ela) para outros primitivos. Os componentes nunca conhecem a paleta. **Tema** (marca, densidade, produto) e **modo** (claro, escuro, alto contraste) são eixos independentes: um tema pode ter vários modos.

**Anatomia de um nome de token.** Níveis típicos: espaço de nomes (sistema, tema ou domínio), objeto (componente ou elemento), base (categoria, conceito, propriedade) e modificadores (variante, estado, escala, modo). A ordem exata varia entre sistemas; o que importa é a consistência e um vocabulário controlado, sem homônimos como "tipo" e "texto" usados para coisas diferentes.

**Formato de troca.** Os tokens ficam em arquivos estruturados e independentes de plataforma, com valor, tipo opcional herdável do grupo, descrição, marca de depreciação e referências por alias. Uma etapa de build transforma a fonte única em saídas por plataforma (variáveis de estilo para a web, constantes para clientes móveis, documentação). Existe um padrão aberto de formato com versão publicada e declarada estável por um grupo comunitário: adote essa versão, não o rascunho de edição, que continua mudando.

**Componentes sem estilo próprio (headless).** O componente entrega comportamento, estado, foco, teclado e semântica de acessibilidade, sem decisão visual. A camada visual é aplicada por cima (tokens e estilos do sistema, ou do produto). Isso separa duas responsabilidades que mudam em ritmos diferentes: comportamento muda raramente e precisa ser correto; aparência muda com marcas e temas. Um diálogo modal ilustra o que o comportamento carrega: mover o foco para dentro ao abrir, prender o foco, fechar com a tecla de escape, devolver o foco ao elemento de origem, expor papel, modalidade e nome acessível.

**Isolamento de estilos.** Estilos vazam por três vias: seletores globais, ordem de declaração/especificidade e propriedades herdadas. Mecanismos disponíveis, do mais fraco ao mais forte:

- Convenção de nomes (prefixo por componente): barato, depende de disciplina.
- Escopo por build (nomes de classe gerados por módulo): elimina colisão de nomes, não resolve ordem nem herança.
- **Camadas de cascata** nomeadas e ordenadas: a ordem das camadas vence a especificidade, então o sistema declara a ordem (reset, sistema, produto, utilitários) e a precedência deixa de depender de seletores mais específicos. Atenção: estilo normal fora de qualquer camada vence todo estilo normal em camada. Para declarações marcadas como importantes a ordem se inverte: vence a camada declarada primeiro, e importante em camada vence importante fora de camada.
- **Raiz de sombra** (encapsulamento nativo): CSS da página não entra e CSS interno não sai, mas propriedades herdadas e variáveis de estilo atravessam a fronteira; o que o autor não expõe por variável ou parte nomeada é difícil de sobrescrever. Custa duplicar resets e fontes, e não é fronteira de segurança.

**Organização conceitual de componentes.** O modelo de cinco níveis (átomos, moléculas, organismos, modelos de página, páginas) é um modelo mental, não uma sequência obrigatória nem uma estrutura de pastas. Os nomes podem ser adaptados à organização. Páginas com conteúdo real são o teste do sistema: variações de tamanho de texto e de estado expõem defeitos que voltam para os níveis inferiores.

## Regras

1. **DEVE** organizar tokens em pelo menos duas camadas (primitiva e semântica); com mais de ~30 componentes, **DEVERIA** adicionar a camada de componente. Porque: sistemas pequenos funcionam com duas camadas, mas a camada de componente dá ponto de ajuste local sem tocar o significado global.
2. **DEVE** fazer componentes consumirem somente tokens semânticos ou de componente, nunca primitivos nem valores literais. Porque: referência a primitivo quebra a troca de tema e de modo.
3. **DEVE** implementar temas e modos remapeando a camada semântica, mantendo tema e modo como eixos independentes. Porque: combinar marca × modo por multiplicação de tokens duplicados explode a manutenção.
4. **DEVE** versionar os tokens como parte da API pública, com a mesma disciplina dos componentes. Porque: renomear ou remover um token quebra todo consumidor que o referencia, mesmo sem mudança de código.
5. **DEVERIA** criar um token primeiro dentro do componente e promovê-lo ao escopo global só quando três ou mais componentes o compartilharem. Porque: globalização prematura cria vocabulário sem uso e dívida de nomes.
6. **DEVE** adotar convenção de nomes única, com vocabulário controlado e sem homônimos, documentada junto com a lista de sinônimos aceitos. Porque: nomes são a interface entre design e código.
7. **DEVE** manter uma única fonte de tokens e gerar as saídas por plataforma por transformação automática. Porque: tokens copiados à mão divergem entre web, móvel e ferramenta de design.
8. **DEVE** definir "mudança que quebra" para o sistema inteiro: assinatura de propriedades, nomes de eventos e de slots, nomes de tokens e de variáveis de estilo, classes públicas, estrutura DOM em que consumidores se apoiam, comportamento de teclado e de foco. Porque: versionamento semântico só funciona se a superfície pública estiver enumerada.
9. **DEVE** seguir versionamento semântico: maior para quebra, menor para recurso compatível, correção para conserto. Porque: é o contrato que permite ao consumidor atualizar sem ler o código.
10. **DEVE** depreciar antes de remover: marcar como depreciado, emitir aviso em tempo de desenvolvimento, apontar a alternativa, publicar guia de migração e só então remover na próxima versão maior. Porque: remoção sem caminho de migração transfere o custo a cada consumidor.
11. **DEVERIA** acompanhar toda quebra com automação de migração (transformação de código) quando a mudança for mecânica (renomear propriedade, trocar caminho de importação). Porque: reduz o custo de atualizar e o tempo em que versões antigas coexistem.
12. **DEVERIA** suportar a versão maior atual e a anterior durante a janela de migração, com data de fim divulgada. Porque: aplicações em repositórios separados não atualizam no mesmo dia.
13. **DEVE** publicar changelog legível por humanos, com seção de quebras e instruções de migração, a cada versão. Porque: a comunicação é parte da mudança.
14. **DEVE** escolher uma estratégia de isolamento de estilos e aplicá-la em toda a biblioteca, declarando a ordem das camadas de cascata quando houver. Porque: mistura de estratégias gera vazamento imprevisível entre componentes e aplicações.
15. **DEVE** expor pontos de personalização por contrato explícito (variáveis de estilo, partes nomeadas, slots, propriedades de variante) e não por seletores internos. Porque: seletores internos viram API implícita e travam refatorações.
16. **DEVE** garantir que o componente carregue o comportamento de acessibilidade completo: elemento nativo quando existir, papel e propriedades semânticas só quando necessário, teclado completo, gestão de foco, nome acessível obrigatório na API. Porque: papel semântico é uma promessa; sem o teclado correspondente, é pior que nenhum papel. Critérios em [Acessibilidade](./19-acessibilidade.md).
17. **DEVE** tornar o uso acessível o caminho mais fácil: propriedades de nome acessível obrigatórias no tipo, falha em tempo de desenvolvimento quando faltarem, estados de foco visíveis nos tokens, contraste validado por par de tokens semânticos em cada tema e modo. Porque: acessibilidade opcional não é aplicada.
18. **DEVE** testar cada componente em estados e variações com testes automatizados de comportamento, regressão visual e verificação automática de acessibilidade, mais teste manual com tecnologia assistiva nos componentes interativos complexos. Porque: automação cobre só parte dos defeitos de acessibilidade.
19. **DEVE** ter catálogo de componentes executável: cada variação e estado é um exemplo renderizado do código real. Porque: documentação separada do código envelhece.
20. **DEVERIA** definir critérios de entrada para novo componente: necessidade recorrente em mais de uma aplicação, API revisada, acessibilidade verificada, documentação e testes. Porque: adicionar padrões só quando a necessidade se repete mantém o sistema pequeno.
21. **DEVE** definir o modelo de governança por escrito: quem decide, como se propõe, como se revisa, prazo de resposta. Porque: sem processo explícito, a contribuição vira gargalo ou fragmentação.
22. **DEVERIA** medir adoção e saúde por indicadores acionáveis (ver Decisões) e segmentar por produto. Porque: métrica sem destino não muda nada.
23. **EVITAR** estilos globais de elemento (por tag) na biblioteca. Porque: vazam para aplicações hospedeiras e para outras bibliotecas.
24. **EVITAR** forçar prioridade com marcadores de importância ou com seletores cada vez mais específicos. Porque: escalada de especificidade é sintoma de arquitetura de estilos sem ordem.
25. **EVITAR** componentes que aceitam estilo arbitrário em linha como mecanismo principal de personalização. Porque: contorna tokens, temas e modo escuro.
26. **EVITAR** copiar componentes para dentro das aplicações para alterá-los (bifurcação silenciosa). Porque: perde correções e acessibilidade futuras; prefira contribuir, ou compor e estender pelos pontos de personalização.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema com menos de ~30 componentes e uma marca | Tokens de duas camadas (primitiva e semântica) | Três camadas, com camada de componente |
| Várias marcas ou produtos com identidade própria | Tema = conjunto de mapeamentos da camada semântica; primitivos compartilhados ou por marca | Um único tema, só com modos |
| Precisa de modo escuro, claro e alto contraste | Modo como segundo eixo sobre o tema; contraste validado por par e por modo | Apenas modo claro, mas já com tokens semânticos para não refazer depois |
| Preferência do usuário deve ser respeitada sem script | Declarar os esquemas suportados e usar a preferência do sistema por padrão, com sobrescrita explícita do usuário | Definir o modo por atributo no elemento raiz, aplicado antes da primeira pintura para evitar flash |
| Tokens consumidos por web e por clientes móveis | Fonte única em formato neutro e geração por plataforma | Saída única de variáveis de estilo, se só há web |
| Poucos produtos coesos, equipe central | Versionar a biblioteca inteira como uma unidade | Pacotes por componente quando há dezenas de aplicações heterogêneas e adoção incremental |
| Tokens e ícones consumidos fora do ambiente web | Versionar tokens e ícones de forma independente da biblioteca de componentes | Versão única |
| Quebra mecânica (renomear, mover) | Depreciar, automatizar a migração, remover na próxima maior | Quebra que depende de intenção: guia manual, janela longa e acompanhamento com os consumidores |
| Equipe pequena, organização com poucos produtos | Time central dedicado, com revisão de contribuições | Federado ou híbrido |
| Muitos produtos, necessidades reais divergentes | Federado: contribuidores nas equipes de produto, com carta de governança | Híbrido |
| Sistema maduro em grande organização | Híbrido: núcleo mantém fonte única, documentação e governança; contribuidores embarcados alimentam o sistema; comitê dá direção | Central, se o volume de pedidos ainda cabe no núcleo |
| Biblioteca atende vários frameworks de interface | Núcleo de comportamento e estilos agnóstico mais adaptadores finos por framework | Componentes nativos do framework único, se só há um |
| Aparência varia muito entre produtos, comportamento é o mesmo | Componentes headless com camada visual por produto | Componentes estilizados com tokens e pontos de personalização |
| Componente isolado deve resistir a CSS da página | Raiz de sombra com variáveis de estilo e partes nomeadas expostas | Camadas de cascata e escopo por módulo se os estilos do sistema devem ser herdados |
| Biblioteca convive com estilos de terceiros ou legados | Camadas de cascata com ordem declarada, estilos de terceiros na camada de menor prioridade, depois de remover deles as marcas de importância (na camada mais baixa elas venceriam as do sistema) | Escopo por módulo e prefixo, se não há suporte a camadas |
| Preciso saber se o sistema está sendo usado | Contar uso de componentes e tokens por produto, taxa de desvio (substituir ou contornar o componente), estilos sobrescritos, versões em uso, engajamento com a documentação | Pesquisa periódica com consumidores quando não há telemetria |

> Nota (posição minoritária): versionamento por componente, em pacotes independentes, é defendido por quem prioriza adoção incremental em organizações com dezenas de aplicações; a posição dominante é versionar a biblioteca como um todo, por simplicidade de teste e coerência com a ferramenta de design. Outra minoria usa dois níveis de token mesmo em sistemas grandes, tratando o nível de componente como detalhe de implementação, não como parte da API.

> Nota (taxonomia): os modelos de equipe aparecem com nomes variados (solitário, centralizado, federado, híbrido; algumas fontes tratam o híbrido como evolução, outras como terceiro modelo). Trate-os como um espectro. Há consenso de que organizações costumam começar descentralizadas ou solitárias, centralizam e então migram para híbrido. Contribuidores em modelo federado costumam dedicar parcela pequena do tempo (ordem de um quarto) ao sistema; isso é referência, não norma.

## Checklist

**Ao planejar**

- [ ] Listar produtos e plataformas consumidoras e o grau de autonomia de cada um.
- [ ] Definir as camadas de token, a convenção de nomes e o vocabulário controlado antes de criar o primeiro componente.
- [ ] Definir eixos independentes de tema e modo e o mapeamento semântico de cada um.
- [ ] Definir a fonte única dos tokens e as plataformas de saída.
- [ ] Escolher a estratégia de isolamento de estilos e a ordem das camadas de cascata.
- [ ] Decidir o nível de componente: headless, estilizado ou ambos.
- [ ] Definir a superfície pública (propriedades, eventos, slots, tokens, variáveis de estilo, partes nomeadas) e o que conta como quebra.
- [ ] Escolher a granularidade de versão e a política de suporte a versões anteriores.
- [ ] Escolher o modelo de governança e registrar donos, fluxo de contribuição e critérios de entrada.
- [ ] Definir os indicadores de adoção e como serão coletados.
- [ ] Planejar o catálogo de componentes executável e os testes por estado.

**Ao revisar**

- [ ] Nenhum componente referencia token primitivo nem valor literal de cor, espaço ou tipografia.
- [ ] Trocar tema e modo não exige alterar código de componente.
- [ ] Pares de tokens de texto e fundo atendem ao contraste em todos os temas e modos.
- [ ] Nenhum estilo por tag ou seletor global na biblioteca; nenhum marcador de importância usado para vencer precedência.
- [ ] Pontos de personalização são contratos documentados, não seletores internos.
- [ ] Teclado completo, foco visível, foco gerido (entrada e retorno em sobreposições), nome acessível obrigatório.
- [ ] Mudança incompatível tem aviso de depreciação, alternativa, guia de migração, entrada no changelog e, quando mecânica, automação de migração.
- [ ] Tokens e componentes novos têm exemplo no catálogo, teste de comportamento, regressão visual e verificação de acessibilidade.
- [ ] Contribuição externa seguiu o fluxo e os critérios de entrada.
- [ ] Indicadores de adoção coletados e revisados; versões antigas em uso monitoradas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Componentes usam `cor.azul.600` direto | Introduzir token semântico e migrar; bloquear primitivo em componente por regra de verificação |
| Tema escuro implementado com sobrescritas de estilo por componente | Remapear a camada semântica por modo |
| Token chamado por aparência (`cor.vermelho`) usado como erro | Renomear para a intenção (`cor.texto.erro`) e manter o primitivo só na camada primitiva |
| Dezenas de tokens usados por um único componente na camada global | Rebaixar para token de componente |
| Aumentam seletores aninhados ou marcadores de importância para vencer estilos | Declarar ordem de camadas de cascata, reduzir especificidade, mover estilos para a camada correta |
| Estilo de aplicação altera aparência interna dos componentes via seletores de classe internos | Expor variáveis de estilo, partes nomeadas ou variantes e tratar o resto como privado |
| Refatoração interna quebra consumidores | Enumerar a superfície pública, testar contrato, tratar estrutura interna como privada |
| Remoção de componente sem aviso | Depreciar com alternativa e janela; só remover na próxima maior |
| Equipes fixadas em versão antiga há muitos ciclos | Automatizar migração, publicar prazo de fim de suporte, medir versões em uso e acompanhar caso a caso |
| Equipes copiam o componente e o alteram | Descobrir a lacuna por taxa de desvio; aceitar contribuição ou ampliar o ponto de extensão |
| Fila de pedidos parada no time central | Aplicar critérios de entrada, abrir contribuição, treinar contribuidores, mover para híbrido |
| Sistema "federado" sem dono nem carta de governança | Nomear responsável, formalizar processo e prazos |
| Papel semântico adicionado a elemento genérico sem teclado | Usar elemento nativo ou implementar o padrão completo de interação |
| Documentação diverge do código | Gerar documentação a partir do código; exemplos do catálogo são testes |
| Métrica de adoção só conta "instalações" | Medir uso por componente e token, desvios e versões; segmentar por produto e agir sobre o resultado |
| Atomic design aplicado como estrutura rígida de pastas | Tratar os níveis como modelo mental; organizar pelo que ajuda a localizar e a manter |
| Sistema nunca publicado a produtos reais antes de "estar completo" | Começar com piloto que prove valor e crescer pela necessidade recorrente |

## Exemplo agnóstico

Tokens em três camadas, com tema e modo como eixos independentes (pseudo-formato, estrutura neutra):

```
# camada primitiva (valores brutos)
primitivo.cor.azul.600      = #1D4ED8
primitivo.cor.azul.300      = #93B4FF
primitivo.cor.cinza.900     = #111827
primitivo.cor.cinza.050     = #F9FAFB
primitivo.espaco.2          = 8px
primitivo.espaco.4          = 16px

# camada semântica: o que não depende de tema nem de modo
semantico.espaco.controle     -> primitivo.espaco.4

# camada semântica: um mapeamento por (tema, modo)
tema.padrao.modo.claro:
  semantico.cor.fundo.acao       -> primitivo.cor.azul.600
  semantico.cor.texto.base       -> primitivo.cor.cinza.900
  semantico.cor.fundo.superficie -> primitivo.cor.cinza.050
tema.padrao.modo.escuro:
  semantico.cor.fundo.acao       -> primitivo.cor.azul.300
  semantico.cor.texto.base       -> primitivo.cor.cinza.050
  semantico.cor.fundo.superficie -> primitivo.cor.cinza.900
tema.marcaB.modo.claro:
  semantico.cor.fundo.acao       -> primitivo.cor.verde.700   # só o mapeamento muda

# camada de componente (só referencia semântico)
botao.fundo         -> semantico.cor.fundo.acao
botao.espaco.lateral -> semantico.espaco.controle

# build
fonte unica de tokens
  -> transforma para (web: variáveis de estilo por tema/modo)
  -> transforma para (móvel: constantes tipadas)
  -> transforma para (documentação do catálogo)
```

Componente headless e camada visual:

```
Dialogo (comportamento):
  estado: aberto
  ao abrir:  lembrar elemento_de_origem; mover foco para dentro; prender foco
  ao fechar: soltar prisão de foco; devolver foco a elemento_de_origem
  teclado:   Escape fecha; Tab/Shift+Tab ciclam dentro
  semântica: papel=dialogo, modal=verdadeiro, nome=título (obrigatório)
  sem estilo próprio; expõe partes: raiz, fundo_de_sobreposicao, titulo, corpo, acoes

Visual do produto:
  parte(raiz).fundo = semantico.cor.fundo.superficie
  parte(titulo).texto = semantico.tipografia.titulo
```

Ordem de camadas de cascata (pseudo-declaração):

```
ordem de camadas: reset < terceiros < sistema < produto < utilitarios
# regra no produto vence regra do sistema, independentemente de especificidade;
# estilo normal fora de camada vence todas, então nada fica fora de camada;
# marca de importância inverte a ordem (terceiros venceria sistema): removê-la do CSS de terceiros.
```

Ciclo de depreciação:

```
versão 3.4: componente.antigo marcado "depreciado"; aviso em desenvolvimento; guia aponta componente.novo;
            transformação automática de código publicada
versão 3.x: medir uso de componente.antigo por produto; contatar consumidores restantes
versão 4.0: remoção; changelog em "quebras" com instruções; versão 3 mantida pela janela anunciada
```

## Referências

**Livros**

- Brad Frost, *Atomic Design*, cap. 2 (Atomic Design Methodology) — https://atomicdesign.bradfrost.com/chapter-2/ — embasa: níveis atômicos como modelo mental, páginas como teste do sistema, taxonomia adaptável.
- Brad Frost, *Atomic Design*, cap. 5 (Maintaining Design Systems) — https://atomicdesign.bradfrost.com/chapter-5/ — embasa: sistema como produto vivo, governança, depreciação gradual, comunicação, adoção a partir de piloto.
- Alla Kholmatova, *Design Systems*; Yesenia Perez-Cruz, *Expressive Design Systems* — não abertos nesta pesquisa (Google Books bloqueou o acesso automatizado); não usados como fonte de regra.

**Artigos/papers**

- W3C Design Tokens Community Group, *Design Tokens Format Module 2025.10* (relatório final do grupo comunitário, 28/10/2025, declarado estável; não é norma do W3C) — https://www.designtokens.org/tr/2025.10/format/ — embasa: formato de arquivo de tokens, tipo herdável, aliases por referência, marca de depreciação, tipos compostos. O rascunho de edição em https://www.designtokens.org/tr/drafts/format/ é trabalho em curso.
- MDN, *@layer* — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer — embasa: ordem de camadas vence especificidade; estilo fora de camada vence o em camada; inversão da prioridade para declarações importantes.
- MDN, *Using shadow DOM* — https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM — embasa: encapsulamento de estilos, custo de duplicar estilos globais, limites do isolamento.
- MDN, *color-scheme* — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme — embasa: declaração de esquemas suportados, preferência do sistema, prevenção de flash no carregamento.
- W3C WAI, *ARIA Authoring Practices Guide: Read Me First* — https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/ — embasa: papel é promessa, teclado obrigatório, teste com tecnologias assistivas.
- W3C WAI, *APG: Dialog (Modal) Pattern* — https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ — embasa: comportamento de foco, teclado e semântica que componentes sem estilo próprio devem carregar.

**Blogs**

- Nathan Curtis, *Naming Tokens in Design Systems* — https://nathanacurtis.substack.com/p/naming-tokens-in-design-systems-9e86c7444676 — embasa: níveis do nome, vocabulário controlado, começar local e promover, tema separado de modo, alias para nomes sobrepostos.
- Brad Frost, *Design system versioning: single library or individual components?* — https://bradfrost.com/blog/post/design-system-versioning-single-library-or-individual-components/ — embasa: versão única da biblioteca como posição dominante, versão por componente como alternativa, tokens e ícones versionados à parte.
- UXPin, *Managing Teams for Large-Scale Design Systems* — https://www.uxpin.com/studio/blog/managing-teams-large-scale-design-systems/ — embasa: modelos central, federado e híbrido, prós, contras e quando usar (resume o trabalho de Nathan Curtis; fonte secundária).
- Figma, *Design Systems 104: Making metrics matter* — https://www.figma.com/blog/design-systems-104-making-metrics-matter/ — embasa: indicadores de adoção, taxa de desvio, engajamento com documentação, armadilhas de medição.

**Sites/guias de referência**

- GOV.UK Design System, *Community* — https://design-system.service.gov.uk/community/ — embasa: contribuição por comunidade, proposta e promoção ("upstream") de componentes, revisão pela equipe do sistema, backlog público.
- Style Dictionary, *Architecture* — https://styledictionary.com/info/architecture/ — embasa: fonte única de tokens mesclada, referências resolvidas, saídas por plataforma por transformação.
