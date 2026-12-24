---
assunto: decisoes-e-documentacao
topico: fundamentos-de-documentacao-de-arquitetura
resumo: "Para quem, quanto e o que documentar na arquitetura de um sistema: partes interessadas, visões e pontos de vista, modelos de sumário (arc42, 4+1, guia de software), conjunto mínimo em produção e critérios de qualidade."
quando_ler: "ao decidir o que escrever sobre a arquitetura de um sistema novo ou existente, ao escolher um modelo de sumário, ou ao revisar um documento de arquitetura que ninguém lê"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/05-modelo-c-quatro-de-diagramas, decisoes-e-documentacao/06-diagramas-complementares-e-diagramas-como-codigo, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, planejamento-e-requisitos, apis-e-contratos, observabilidade-e-operacao]
---
# Fundamentos de documentação de arquitetura

## Conceitos

**Documentação de arquitetura** é o registro durável do que o código não consegue dizer sozinho: a intenção, o racional das decisões, as restrições, a visão de conjunto e as propriedades que emergem da combinação das partes. O código diz *como* o sistema funciona hoje. A documentação responde *por que* é assim, *o que* não pode mudar sem custo, *onde* cada responsabilidade mora e *como* o sistema se comporta quando as partes interagem.

**Parte interessada (stakeholder)**: pessoa, papel ou grupo com interesse na arquitetura (quem constrói, opera, paga, audita, integra, decide). **Preocupação (concern)**: interesse de uma parte interessada em relação ao sistema (desempenho, segurança, custo de mudança, prazo de implantação, conformidade). A documentação existe para responder às preocupações das partes interessadas; sem esse vínculo, vira descrição sem leitor.

**Visão (view)**: representação de um aspecto do sistema que trata um conjunto de preocupações. **Ponto de vista (viewpoint)**: a convenção que define como construir e interpretar uma visão (que elementos, relações, notação, regras e quais preocupações cobre). Ponto de vista está para visão como forma/gabarito está para peça: o mesmo ponto de vista gera uma visão por sistema. A norma de descrição de arquitetura formaliza esse vocabulário e exige ainda: identificação das partes interessadas e preocupações, visões em conformidade com pontos de vista, **correspondências** entre visões e **racional** das decisões.

**Por que uma visão só não basta**: um único diagrama que tenta mostrar estrutura, execução concorrente, implantação e dados mistura preocupações, fica ilegível e acaba incompleto ou desatualizado. Cada grupo lê o que lhe interessa: quem implementa quer módulos e dependências; quem opera quer nós, rede e processos; quem integra quer interfaces. Separar por visão deixa cada preocupação ser tratada na sua própria linguagem, ao custo de manter as correspondências entre visões.

**Famílias de visões mais usadas** (conteúdo equivalente, recortes diferentes):

| Modelo | Visões / seções | Foco |
|---|---|---|
| Modelo de 4+1 visões | lógica, processos, desenvolvimento, física + cenários (o "+1" costura e valida as quatro) | Recorte por parte interessada; cenários arquiteturalmente significativos amarram tudo |
| Visões e Além (tipos de visão) | tipos: módulos, componentes e conectores, alocação; estilos dentro de cada tipo; documentação que vale para mais de uma visão | Rigor de notação; modelo de organização por visão e documentação "além das visões" (racional, mapeamento entre visões, guia de leitura) |
| Pontos de vista e perspectivas | contexto, funcional, informação, concorrência, desenvolvimento, implantação, operacional; perspectivas (qualidades) aplicadas transversalmente | Catálogo pronto; perspectivas tratam qualidades que cortam todas as visões |
| Modelo de sumário em 12 seções (arc42) | introdução e metas, restrições, contexto e escopo, estratégia da solução, visão de blocos de construção, visão de execução, visão de implantação, conceitos transversais, decisões, requisitos de qualidade, riscos e débito técnico, glossário | Sumário prático, escalável de enxuto a completo, pronto para preencher |
| Guia de software (software guidebook) | documento curto e navegável para desenvolvedores: contexto, visão funcional, atributos de qualidade, restrições, princípios, arquitetura de software, dados, infraestrutura, implantação, operação e suporte, registro de decisões | Documentação suficiente, perto do código, escrita por quem constrói |

Os modelos não competem: 4+1 e pontos de vista são *famílias de visões*; o modelo de 12 seções e o guia de software são *sumários* que já embutem visões. Dá para usar um sumário e escolher dentro dele os pontos de vista adequados.

**Quanto documentar**: o suficiente para que as perguntas das partes interessadas reais tenham resposta, calibrado por risco e audiência. Documentar o que é padrão, simples ou óbvio no código é custo sem retorno; documentar o que é arriscado, surpreendente, caro de reverter ou volátil é o que justifica o documento. A arquitetura é "o que importa" e "as decisões difíceis de mudar" (posição dominante nas referências); a documentação deve concentrar-se aí.

**Sete regras de documentação sólida** (Visões e Além, base de critério de qualidade): escrever do ponto de vista do leitor; evitar repetição desnecessária (uma informação em um só lugar); evitar ambiguidade (notação definida, com legenda); usar organização padrão; registrar racional; manter atualizada, mas não além do necessário; revisar quanto à adequação ao propósito.

## Regras

1. **DEVE** começar listando as partes interessadas e suas perguntas (tabela: papel, o que precisa saber, em que profundidade) antes de escolher visões. Porque: sem leitor definido não há critério de relevância e o documento cresce sem foco.
2. **DEVE** vincular cada visão ou seção a pelo menos uma preocupação de uma parte interessada; seção sem preocupação associada é removida ou fundida. Porque: visão sem leitor vira documentação que ninguém lê.
3. **DEVE** documentar uma visão de estrutura estática, uma visão de execução dos fluxos críticos e uma visão de implantação em qualquer sistema que vá para produção. Porque: são as três perguntas básicas (do que é feito, como colabora, onde roda) e nenhuma pode ser inferida com segurança só pelo código.
4. **DEVE** registrar contexto e fronteira do sistema (quem e o que interage com ele, canais e protocolos), restrições (técnicas, organizacionais, legais, de prazo e de orçamento) e metas de qualidade priorizadas (três a cinco). Porque: determinam as decisões; sem eles o racional das decisões não é avaliável.
5. **DEVE** descrever requisitos de qualidade de forma mensurável, em cenários (estímulo, ambiente, resposta, medida de resposta). Porque: "rápido" e "seguro" não orientam decisão nem se testam.
6. **DEVE** registrar o racional das decisões relevantes e das alternativas descartadas, em registro próprio ou na seção de decisões, com ligação ao registro formal (ver [registros de decisão](./03-registros-de-decisao-de-arquitetura.md)). Porque: o racional é o que o código nunca expressa e é a primeira coisa perdida.
7. **DEVE** concentrar abordagens que valem para várias partes (tratamento de erros, autenticação entre serviços, registro de eventos, modelo de dados, estratégia de concorrência) em uma seção de conceitos transversais, em vez de repeti-las em cada bloco. Porque: preserva integridade conceitual e evita divergência entre cópias.
8. **DEVE** manter riscos conhecidos e débito técnico em seção própria, com dono e consequência. Porque: o leitor novo precisa saber onde o sistema é frágil antes de mexer.
9. **DEVE** incluir glossário técnico de termos usados com sentido específico no documento (para linguagem de domínio, ver [planejamento e requisitos](../planejamento-e-requisitos/)). Porque: ambiguidade de termo é a falha de comunicação mais barata de evitar.
10. **DEVE** usar uma organização padrão de sumário conhecida do time e marcar seções ainda sem conteúdo como "a definir (com data ou marco)" e as inaplicáveis como "não se aplica (com motivo)". Porque: seção em branco é indistinguível de seção esquecida; o sumário padrão também serve de lista de completude.
11. **DEVE** legendar todo diagrama (significado de formas, linhas, cores) e nomear a notação padrão usada, se houver. Porque: diagrama sem legenda é ambíguo, e ambiguidade não detectada é a mais perigosa.
12. **DEVERIA** descrever em detalhe apenas blocos importantes, surpreendentes, arriscados, complexos ou voláteis; blocos padronizados ficam em uma linha de tabela (nome, responsabilidade, local no código). Porque: relevância vence completude.
13. **DEVERIA** garantir que todo o código-fonte seja localizável na visão de estrutura (mapeamento bloco → diretório/módulo). Porque: documentação que não leva ao código não ajuda quem vai alterá-lo.
14. **DEVERIA** descrever a visão de implantação por ambiente relevante (desenvolvimento, teste, produção) quando diferirem de forma significativa, com o mapeamento bloco → nó de infraestrutura. Porque: diferenças de topologia explicam falhas que só ocorrem em um ambiente.
15. **DEVERIA** criar um guia de leitura (como o documento está organizado, quem lê o quê, em que ordem). Porque: o documento é consultado muitas vezes e lido do início ao fim quase nunca; a busca precisa ser rápida.
16. **DEVERIA** atualizar o documento em pontos planejados (fim de iteração, versão, mudança arquitetural) e registrar a data da última revisão. Porque: atualizar a cada mudança de design é inviável; nunca atualizar o torna enganoso.
17. **DEVERIA** fazer revisão do documento por representantes de cada audiência (a pergunta é "consigo responder minha pergunta?"). Porque: só o leitor pode confirmar que a informação certa está apresentada do jeito certo.
18. **EVITAR** repetir o que o código, os testes ou a especificação de interface já dizem de forma verificável; apontar com link. Porque: cópia diverge da fonte (para contratos, ver [APIs e contratos](../apis-e-contratos/); para operação, ver [observabilidade e operação](../observabilidade-e-operacao/)).
19. **EVITAR** documento único monolítico com todas as preocupações em um só diagrama. Porque: ilegível para todos e raramente completo.
20. **EVITAR** documentação "para a posteridade" sem leitor nomeado. Porque: custo contínuo de manutenção sem consumidor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema novo, time pequeno, entrega iterativa | Sumário enxuto (guia de software ou sumário de 12 seções no nível mínimo): contexto, metas de qualidade, estrutura, implantação, decisões, riscos | Se o sistema é crítico ou auditável, nível detalhado completo |
| Sistema crítico, regulado, com auditoria ou muitos times | Sumário completo com todas as seções, cenários de qualidade formais, correspondência entre visões e revisão formal | Se o contexto é leve, não pagar o custo do formalismo |
| Precisa de recorte explícito por parte interessada e por qualidade transversal | Família de pontos de vista e perspectivas (contexto, funcional, informação, concorrência, desenvolvimento, implantação, operacional) | Sumário pronto se o recorte não é crítico |
| Precisa de rigor de notação e de estilos (módulos, componentes e conectores, alocação) | Tipos de visão com modelo de organização por visão | Sumário pronto com notação livre e legendada |
| Sistema com forte concorrência, distribuição ou processamento paralelo | Adicionar visão de processos/concorrência e cenários de execução | Visão de execução simples por fluxo crítico |
| Sistema legado sem documentação | Reconstruir primeiro contexto, estrutura nível 1, implantação, riscos e decisões conhecidas; resto sob demanda | Se já há docs, auditar contra as regras e preencher lacunas |
| Equipe pergunta "onde fica X?" repetidamente | Falta mapeamento bloco → código ou guia de leitura | Se a pergunta é "por que é assim?", falta racional (registros de decisão) |
| Decisão afeta mais de um bloco | Conceito transversal e registro de decisão | Se afeta um só, descrever no bloco |
| Parte da informação é gerada do código (dependências, endpoints) | Gerar e linkar (ver [documentação viva](./07-documentacao-viva-e-docs-como-codigo.md)) | Se é intenção/racional, escrever à mão |
| Precisa de diagramas em níveis | Usar a notação do [modelo C4](./05-modelo-c-quatro-de-diagramas.md) e [diagramas complementares](./06-diagramas-complementares-e-diagramas-como-codigo.md) | Diagrama livre legendado |

> Nota (posição minoritária): parte da comunidade ágil defende que o código e os testes bem escritos bastam e que documentação de arquitetura é desperdício. A posição dominante nas referências é moderada: o código não carrega intenção, racional nem visão de conjunto; documente isso, de forma enxuta, e nada além.

> Nota (posição minoritária): o modelo de 4+1 trata cenários como a quinta visão; outras famílias os incorporam à visão de execução ou aos requisitos de qualidade. A diferença é de organização, não de conteúdo.

## Checklist

**Ao planejar**

- [ ] Partes interessadas e preocupações listadas, com a pergunta principal de cada uma.
- [ ] Modelo de sumário escolhido e nível (enxuto ou completo) justificado por risco e audiência.
- [ ] Visões mínimas escolhidas: contexto, estrutura, execução, implantação.
- [ ] Metas de qualidade priorizadas (três a cinco) e em forma de cenário.
- [ ] Restrições levantadas (técnicas, organizacionais, legais).
- [ ] Dono, local de armazenamento e gatilhos de atualização definidos.

**Ao revisar**

- [ ] Cada seção responde a pergunta de uma audiência identificada.
- [ ] Cada diagrama tem legenda e título que dizem o que mostra.
- [ ] Todo código é localizável na visão de estrutura.
- [ ] Decisões relevantes têm racional e alternativas descartadas.
- [ ] Riscos e débito técnico listados com dono.
- [ ] Glossário cobre termos com sentido específico.
- [ ] Nada repetido em dois lugares sem necessidade; cópias apontam para a fonte.
- [ ] Seções vazias marcadas como "a definir" ou "não se aplica" com motivo.
- [ ] Data da última revisão registrada; revisor é da audiência, não só o autor.
- [ ] Um recém-chegado responde "como funciona e onde fica X?" em minutos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento enorme que ninguém abre; perguntas sempre feitas no chat | Cortar para o que responde perguntas reais; criar guia de leitura; medir consultas |
| Um diagrama único com tudo (caixas, nós, fluxos, dados) | Separar por visão, cada uma com uma preocupação |
| Diagramas sem legenda; setas com significados mistos | Legendar; fixar um significado por tipo de seta |
| Documento descreve só o que o código já mostra | Substituir por racional, restrições e visão de conjunto; linkar ao código |
| Nenhuma menção a quem lê | Tabela de partes interessadas e perguntas |
| Seções em branco ou com texto de modelo | Marcar "a definir (data)" ou "não se aplica (motivo)"; remover o que ninguém usa |
| Documento atualizado só na fase de projeto; diverge do sistema | Pontos de atualização planejados; gerar o que dá; data de revisão visível |
| Atualização a cada commit, com custo que o time abandona | Atualizar em marcos; deixar o detalhe volátil no código |
| Qualidade descrita como "escalável, seguro, rápido" | Cenários com estímulo, resposta e medida |
| Requisitos de qualidade sem priorização (tudo é prioridade) | Três a cinco metas ordenadas; o resto como lista |
| Conceitos repetidos em cada componente com pequenas diferenças | Seção de conceitos transversais |
| Só estrutura estática; nada de implantação, execução ou risco | Adicionar visão de execução, visão de implantação e seção de riscos |
| Racional ausente: ninguém sabe por que a opção foi tomada | Registro de decisões com alternativas; ver [registros de decisão](./03-registros-de-decisao-de-arquitetura.md) |
| Documentação escrita por arquiteto afastado do código e não validada | Revisão por desenvolvedores e operadores; autoria compartilhada |

## Exemplo agnóstico

Esqueleto mínimo de documento de arquitetura para um sistema em produção (nível enxuto), com a pergunta que cada seção responde:

```
# Arquitetura de <sistema>      (revisado em <data>; dono: <papel>)

0. Guia de leitura
   - Quem lê o quê: operação -> 6, 7 ; novo dev -> 1, 3, 4 ; auditoria -> 2, 8
1. Introdução, metas e partes interessadas
   1.1 Requisitos em uma página (link para a especificação)
   1.2 Metas de qualidade (top 3-5, ordenadas)
       M1 disponibilidade: se um nó cai, o serviço responde em <= X s para >= Y% dos pedidos
       M2 modificabilidade: adicionar um novo canal de entrada em <= N dias-pessoa
   1.3 Partes interessadas: [papel | pergunta que precisa responder | seção]
2. Restrições (técnicas, organizacionais, legais)
3. Contexto e escopo
   - Diagrama de contexto: sistema no centro, atores e sistemas externos, canais
4. Estratégia da solução (5-8 decisões que moldam tudo, com ligação ao registro de decisões)
5. Visão de estrutura (nível 1 sempre; nível 2 só para blocos arriscados)
   - Tabela: bloco | responsabilidade | interfaces | local no código
6. Visão de execução (2-4 cenários críticos: fluxo, falha, inicialização)
7. Visão de implantação (nós, rede, mapeamento bloco -> nó, por ambiente relevante)
8. Conceitos transversais (só os que importam: erros, segurança entre serviços,
   observabilidade, modelo de dados, concorrência)
9. Decisões (índice -> registros de decisão)
10. Requisitos de qualidade (árvore de qualidade + cenários completos das metas não-top)
11. Riscos e débito técnico: [risco | probabilidade/impacto | mitigação | dono]
12. Glossário técnico: [termo | definição | observação]
```

Cenário de qualidade (forma completa):

```
id: Q-07
fonte:        cliente (carga normal)
estímulo:     pico de pedidos (3x a média)
ambiente:     operação normal, um nó em manutenção
artefato:     camada de pedidos
resposta:     processa sem perda
medida:       p95 <= 500 ms; zero pedidos perdidos
```

## Referências

**Livros**

- Paul Clements et al., *Documenting Software Architectures: Views and Beyond* (2ª ed.), prólogo (sete regras de documentação sólida, organização padrão, partes interessadas) — https://www.informit.com/articles/article.aspx?p=1641654&seqNum=5 — embasa: as sete regras, uso de template padrão, marcação de "a definir" e "não se aplica", identificação de leitores e validação com a audiência.
- Paul Clements et al., *Documenting Software Architectures: Views and Beyond*, visão de tipos de visão e estilos (módulos, componentes e conectores, alocação) — https://www.informit.com/articles/article.aspx?p=1641654&seqNum=5 e resultado de busca sobre o sumário — embasa: organização por tipo de visão e documentação "além das visões" (parte lida por resumo e conhecimento consolidado; texto integral não aberto).
- Nick Rozanski e Eoin Woods, *Software Systems Architecture*, site oficial do livro, viewpoints — https://www.viewpoints-and-perspectives.info/home/viewpoints/ — embasa: sete pontos de vista (o catálogo da página lista contexto, embora a introdução dela ainda conte seis; funcional, informação, concorrência, desenvolvimento, implantação, operacional), princípio de não usar um modelo único e escolher visões por preocupação das partes interessadas, ponto de vista funcional como ponto de partida.
- Simon Brown, *Software Architecture for Developers* (não aberto: citado por conhecimento consolidado), capítulo sobre documentação e guia de software — embasa: conceito de guia de software e documentação enxuta; página oficial do livro aberta apenas para o sumário: https://leanpub.com/software-architecture-for-developers. Confirmado em parte pela abordagem enxuta do modelo arc42 abaixo.
- George Fairbanks, *Just Enough Software Architecture* (não aberto: citado por conhecimento consolidado), capítulos sobre modelo orientado a risco — embasa: calibrar esforço de arquitetura e documentação pelo risco; confirmado em parte pelo critério de relevância e risco do arc42 abaixo.

**Artigos/papers**

- Philippe Kruchten, "The 4+1 View Model of Architecture", IEEE Software, 1995 — https://www.cs.ubc.ca/~gregor/teaching/papers/4+1view-architecture.pdf — embasa: visões lógica, de processos, de desenvolvimento e física mais cenários, e motivação de várias visões para audiências distintas (conteúdo do PDF não extraído pela ferramenta; descrição baseada em conhecimento consolidado, coerente com o que os demais sites registram sobre separar preocupações em visões).
- ISO/IEC/IEEE 42010, descrição de arquitetura (página oficial http://www.iso-architecture.org/42010/ não acessível na tentativa; não aberto: citado por conhecimento consolidado) — embasa: vocabulário de parte interessada, preocupação, visão, ponto de vista, correspondência e racional; confirmado pelo uso dos mesmos conceitos no site de pontos de vista acima.

**Blogs**

- Martin Fowler, "Software Architecture" — https://martinfowler.com/architecture/ — embasa: arquitetura como entendimento compartilhado e "o que importa", fundamentando documentar o que é importante e difícil de mudar (a página não trata de documentação em si).

**Sites/guias de referência**

- arc42, visão geral das 12 seções e níveis enxuto/completo — https://docs.arc42.org/home/ — embasa: sumário de 12 seções, escalar o nível ao contexto, sempre documentar metas de qualidade.
- arc42, seção 1 (introdução, metas de qualidade, partes interessadas) — https://docs.arc42.org/section-1/ — embasa: três a cinco metas de qualidade priorizadas, tabela de partes interessadas.
- arc42, seção 5 (visão de blocos de construção) — https://docs.arc42.org/section-5/ — embasa: visão de estrutura em níveis, caixa preta e branca, relevância sobre completude, mapeamento ao código.
- arc42, seção 7 (visão de implantação) — https://docs.arc42.org/section-7/ — embasa: infraestrutura por ambiente e mapeamento bloco → nó.
- arc42, seção 8 (conceitos transversais) — https://docs.arc42.org/section-8/ — embasa: conceitos transversais em um só lugar, escolha só dos mais necessários.
- arc42, seção 10 (requisitos de qualidade) — https://docs.arc42.org/section-10/ — embasa: árvore de qualidade, cenários de uso e de mudança, forma curta e longa.
