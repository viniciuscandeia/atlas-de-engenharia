---
assunto: ia-como-componente
topico: ia-responsavel
resumo: "Práticas de engenharia para que um sistema com IA seja justo, explicável, transparente e contestável: classificação de risco, avaliação de impacto, equidade, explicabilidade, documentação, revisão humana e gestão de risco."
quando_ler: "ao decidir se um uso de IA afeta pessoas (crédito, emprego, acesso a serviços), ao definir métricas de equidade, ao desenhar explicações ou revisão humana de decisões automatizadas, ou ao montar a governança de risco de um sistema com IA"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/24-experiencia-de-produto-com-ia, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia]
---
# IA responsável

## Conceitos

**IA responsável** é o conjunto de práticas de engenharia e de governança que tornam um sistema com IA adequado ao contexto em que decide ou influencia decisões sobre pessoas. Não é uma propriedade do modelo: é uma propriedade do sistema sociotécnico (modelo, dados, interface, processo humano, canal de contestação, organização). Os referenciais dominantes (NIST AI RMF, princípios da OCDE, regulamento europeu de IA) convergem nas mesmas dimensões: validade e confiabilidade, segurança, equidade, transparência, explicabilidade, privacidade, responsabilização e supervisão humana. Neste tópico ficam equidade, explicabilidade, transparência, documentação, revisão humana, contestação e gestão de risco. Privacidade, segurança adversarial e supervisão em tempo de execução são cobertas nos tópicos apontados na seção de escopo.

**Termos que o projeto precisa distinguir**

| Termo | Significado operacional |
|---|---|
| Uso de alto risco | Uso cuja falha ou viés pode afetar direitos, acesso a serviços essenciais, segurança ou liberdade de pessoas. Dispara obrigações reforçadas (documentação, supervisão, registro, avaliação de impacto). |
| Atributo sensível (ou protegido) | Característica sobre a qual a decisão não deve discriminar (raça, gênero, idade, deficiência, religião, origem etc.). A lista exata depende da jurisdição. |
| Viés | Desvio sistemático que prejudica um grupo. Nasce em muitos pontos: seleção e rotulagem de dados, representatividade, escolha do alvo (proxy), métrica, interface e uso. |
| Equidade (fairness) | Família de critérios estatísticos ou causais que operacionalizam "tratamento justo". Não existe critério único. |
| Interpretabilidade | Grau em que um humano consegue entender a causa de uma decisão do modelo. |
| Explicabilidade | Interpretabilidade mais contexto: o que se diz a um público específico sobre por que o sistema produziu um resultado. |
| Transparência | Informar que há IA, para que serve, com que dados e com que limites. Inclui o sistema inteiro, não só o modelo. |
| Responsabilização (accountability) | Existência de papéis nomeados, trilha de evidências e canal de contestação que permitam atribuir e corrigir danos. |
| Decisão automatizada | Decisão tomada sem intervenção humana significativa. Uma revisão apenas formal não descaracteriza a automação. |

**Por que existe.** Modelos otimizam uma função de perda média; o dano se concentra em subpopulações e casos de borda. Medir só a métrica agregada esconde a falha: em um estudo clássico de classificação facial comercial, a taxa de erro chegou a 34,7% para mulheres de pele escura contra 0,8% para homens de pele clara, enquanto as bases de avaliação usuais eram dominadas por rostos claros (79,6% e 86,2%). O erro agregado era baixo; o desempenho por subgrupo interseccional era inaceitável.

**Equidade: três critérios observacionais e o conflito entre eles.** Seja A o atributo sensível, Y o resultado real, R o score ou a decisão.

| Critério | Condição | Em classificação binária significa |
|---|---|---|
| Independência (paridade demográfica) | R independe de A | Mesma taxa de aprovação em todos os grupos |
| Separação (probabilidades equalizadas) | R independe de A dado Y | Mesmas taxas de verdadeiro positivo e de falso positivo entre grupos (igualdade de oportunidade é só a taxa de verdadeiro positivo, ou de falso negativo) |
| Suficiência (calibração) | Y independe de A dado R | Mesmo valor preditivo positivo e negativo entre grupos; calibração por grupo implica suficiência |

Quando as taxas-base de Y diferem entre grupos (caso normal), os critérios são mutuamente incompatíveis: independência e suficiência não valem juntas; independência e separação não valem juntas (alvo binário, com R e Y dependentes); separação e suficiência não valem juntas, salvo casos degenerados. O resultado de Kleinberg, Mullainathan e Raghavan mostra o mesmo para scores de risco: calibração e equilíbrio de erros entre grupos só coexistem em casos especiais (previsão perfeita ou taxas-base iguais). Consequência de projeto: **escolher o critério é uma decisão de valor e de contexto, não técnica**, e precisa ser registrada e justificada.

**Limites dos critérios observacionais.** São calculáveis só com amostras de (A, R, Y), sem conhecer o mecanismo. Por isso não distinguem discriminação deliberada de desigualdade social anterior ao decisor, e resultados com condicionamento em outras variáveis dependem de raciocínio causal sobre o que condicionar. Também dependem da qualidade de Y: se o rótulo é produto de decisões passadas enviesadas (por exemplo, "foi preso" como proxy de "cometeu crime"), todos os critérios medem fidelidade ao viés.

**Explicabilidade: famílias de técnicas.**

- *Modelos intrinsecamente interpretáveis* (modelos lineares, árvores pequenas, listas de regras, modelos aditivos com restrições de monotonicidade): a explicação é o próprio modelo. Custam, em geral, algum desempenho preditivo.
- *Métodos pós-hoc locais* (aproximação local por modelo simples, atribuição de importância por valores de Shapley, contrafactuais): explicam uma predição de um modelo opaco.
- *Métodos pós-hoc globais* (importância por permutação, dependência parcial, substitutos globais): descrevem o comportamento geral.
- *Baseados em exemplos* (casos de treino similares, protótipos, casos em que o modelo erra).

As atribuições por valores de Shapley têm propriedades formais (eficiência: a soma das atribuições reproduz a diferença entre a predição e o valor base; simetria; feature nula recebe zero; aditividade). Isso garante coerência matemática da *atribuição*, não que ela seja uma *explicação causal* nem que seja fiel ao raciocínio do modelo. Limites documentados: custo computacional; distribuição marginal gera pontos improváveis quando há atributos correlacionados; interpretações equivocadas são comuns; é possível construir modelos que escondem viés e ainda assim produzem explicações pós-hoc inócuas. A explicação pós-hoc é uma *aproximação*, e quem a recebe não consegue verificar sua veracidade.

**Boas explicações para humanos** são contrastivas (por que A e não B), seletivas (uma a três causas principais), dependentes do público e do contexto, e centradas em causas anormais. Fidelidade ao modelo importa, mas a seletividade e o contraste pesam mais na compreensão. Isso gera uma tensão permanente: a explicação mais compreensível é uma simplificação.

**Públicos distintos pedem explicações distintas.**

| Público | Precisa | Forma típica |
|---|---|---|
| Pessoa afetada | Entender o resultado e o que pode mudar | Fatores principais, contrafactual acionável, como contestar |
| Operador/revisor humano | Calibrar confiança e achar erros | Confiança, evidências, casos similares, limites conhecidos |
| Auditor/regulador | Verificar conformidade e não discriminação | Documentação do modelo e dos dados, métricas por grupo, logs |
| Desenvolvedor | Depurar | Importância global e local, análise de erros por fatia |

**Documentação como mecanismo de responsabilização.**

- *Cartão de modelo (model card)*: documento curto liberado com o modelo, com uso pretendido, usos fora de escopo, dados de avaliação, procedimento de avaliação, resultados **desagregados por grupo e por interseções** relevantes, limitações e considerações éticas.
- *Ficha de dados (datasheet)*: documento do conjunto de dados com motivação, composição, processo de coleta, pré-processamento, usos recomendados e não recomendados, distribuição e manutenção.
- *Auditoria interna de algoritmos*: framework que acompanha todo o ciclo de desenvolvimento, em que cada estágio produz artefatos (escopo, mapeamento de partes interessadas, testes, mitigação, reflexão) que compõem um relatório de auditoria medido contra os princípios da própria organização, para achar danos antes do lançamento e rastreá-los até a origem.

**Transparência ao usuário.** Três camadas: (1) informar que há IA na interação ou na decisão; (2) informar o que o sistema faz, com que dados e com que limites (explicação geral do sistema); (3) explicar o resultado individual quando relevante. Conteúdo sintético (texto, imagem, áudio, vídeo) exige, no regime europeu, marcação detectável por máquina e divulgação clara (datas no quadro abaixo).

**Revisão humana e contestação.** Decisão automatizada com efeito relevante sobre a pessoa exige: informação sobre critérios e procedimentos, canal para pedir revisão, revisor com autoridade e meios de discordar do modelo, e prazo. Regimes de referência: a lei brasileira de proteção de dados (art. 20) dá ao titular o direito de pedir revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses (inclusive perfis pessoal, profissional, de consumo e de crédito), com informação sobre critérios e procedimentos, ressalvado o segredo comercial e industrial; se o controlador invoca o segredo, a autoridade nacional pode auditar para verificar aspectos discriminatórios. O regulamento europeu de IA, para sistemas de alto risco, exige supervisão humana efetiva (compreender capacidades e limites, atentar ao viés de automação, interpretar a saída, ignorar, sobrepor ou reverter, parar o sistema) e dá a pessoa afetada o direito a explicação clara e significativa do papel do sistema na decisão e dos principais elementos da decisão.

> Nota (posição minoritária): há debate sobre se a lei brasileira exige revisão *por humano*. A redação original previa revisão por pessoa natural; o dispositivo vigente foi alterado por veto e não impõe expressamente a pessoa natural, e a autoridade nacional ainda não regulamentou o tema (quadro abaixo). Para sistemas de alto impacto, adotar revisão humana por padrão: é a posição mais segura e a dominante nos referenciais internacionais. Aprovação de ações em tempo de execução está em [supervisão humana e controle de autonomia](./17-supervisao-humana-e-controle-de-autonomia.md); aqui trata-se do direito da pessoa afetada.

**Classificação de risco (exemplo de regime).** O regulamento europeu usa dois caminhos para "alto risco": (a) sistema que é componente de segurança de produto regulado, ou o próprio produto, sujeito a avaliação de conformidade por terceiro; (b) sistema que cai em área listada: biometria; infraestrutura crítica; educação e formação (admissão, avaliação, monitoramento de provas); emprego e gestão de trabalhadores (triagem, promoção, desligamento, alocação, monitoramento); serviços e benefícios essenciais (elegibilidade a assistência pública, crédito, precificação de seguro de vida e saúde, triagem de emergência); aplicação da lei; migração, asilo e fronteiras; justiça e processos democráticos. Há exceção quando o sistema só executa tarefa procedimental restrita, melhora atividade humana já concluída, detecta desvios de padrões sem substituir avaliação humana, ou faz tarefa preparatória, desde que não haja risco significativo; **perfilamento de pessoas naturais é sempre alto risco**, e quem invoca a exceção deve documentá-la antes de colocar o sistema no mercado. Existem também categorias de uso proibido e de risco limitado (obrigações de transparência). O mesmo raciocínio em formato genérico: classificar pelo **efeito sobre a pessoa**, não pela técnica.

**Estado em 25 de dezembro de 2026.** Datas mudam: confira a fonte oficial antes de decidir. Isto não é parecer jurídico.

| Regime e obrigação | A quem se aplica | Situação |
|---|---|---|
| União Europeia: práticas proibidas | Todos os sistemas | Desde 2 de fevereiro de 2025; desde 2 de dezembro de 2026, também sistemas que geram imagem íntima de pessoa identificável sem consentimento ou material de abuso sexual infantil |
| União Europeia: transparência (art. 50) | Quem fornece ou usa sistemas que interagem com pessoas ou geram conteúdo | Regra geral desde 2 de agosto de 2026 (data lida em espelho informativo). Marcação de conteúdo sintético (n.º 2) para sistemas geradores já no mercado antes dessa data: até 2 de dezembro de 2026 |
| União Europeia: alto risco, áreas listadas (anexo III) | Fornecedor e responsável pela implantação | Adiado para 2 de dezembro de 2027 |
| União Europeia: alto risco, produtos regulados (anexo I) | Fornecedor e responsável pela implantação | Adiado para 2 de agosto de 2028 |
| União Europeia: alto risco já no mercado antes da data | Os mesmos | Só com mudança significativa de projeto; se destinado a autoridade pública, adequação até 2 de agosto de 2030 |
| Brasil: lei geral de IA (PL 2338/2023) | Ninguém ainda | Não é lei: aprovado no Senado, na Câmara desde 17 de março de 2025, aguarda deliberação do Plenário |
| Brasil: revisão de decisão automatizada (LGPD, art. 20) | Controlador de dados pessoais | Em vigor. Parâmetros em estudo pela autoridade nacional, com contribuições consolidadas em nota técnica de 2025, sem resolução |

As obrigações de fornecedores de modelos de uso geral têm cronograma próprio, não conferido aqui. Regras setoriais (crédito, saúde, trabalho) valem além destas.

**Gestão de risco como ciclo.** O referencial do NIST organiza em quatro funções: **Govern** (cultura, políticas, papéis, inventário de sistemas, tolerância a risco, equipe diversa, descomissionamento), **Map** (contexto, uso pretendido, partes interessadas, escopo, supervisão humana, riscos de componentes de terceiros), **Measure** (avaliação de validade, segurança, transparência, explicabilidade, privacidade, equidade e viés, com métricas e limiares definidos com julgamento humano) e **Manage** (priorizar, tratar, responder a incidentes, comunicar). O referencial não prescreve tolerância a risco e afirma que as características de confiabilidade têm trocas entre si (por exemplo, acurácia versus interpretabilidade, privacidade versus acurácia); a análise mostra a existência e a extensão da troca, mas a resolução depende de valores do contexto e deve ser transparente e justificável. A norma de sistema de gestão de IA (ISO/IEC 42001) formaliza o mesmo ciclo como sistema de gestão certificável. Os princípios da OCDE (crescimento inclusivo, direitos humanos e valores democráticos incluindo equidade e privacidade, transparência e explicabilidade, robustez e segurança, responsabilização) servem de base comum.

## Regras

1. **DEVE** classificar o nível de risco do uso antes de projetar, com base no efeito sobre pessoas (direitos, acesso a serviço essencial, segurança, liberdade), e registrar a classificação e a justificativa. Porque: as obrigações (documentação, supervisão, avaliação de impacto, contestação) escalam com o risco e decidir tarde custa retrabalho.
2. **DEVE** tratar perfilamento de pessoas e decisão sobre crédito, emprego, educação, benefícios, seguros, justiça e fronteiras como alto risco por padrão, só rebaixando com análise documentada. Porque: são as áreas listadas nos regimes de referência e a exceção exige prova.
3. **DEVE** realizar avaliação de impacto antes do lançamento em usos de alto risco: finalidade, partes interessadas, danos plausíveis por grupo, base legal, alternativas sem IA, mitigação e risco residual aceito, com responsável nomeado. Porque: danos achados em produção afetam pessoas reais e a organização sem trilha de decisão.
4. **DEVE** perguntar primeiro se o uso de IA é legítimo e necessário para a decisão, e se uma regra simples e auditável resolve. Porque: a escolha de não usar IA é a mitigação de risco mais forte e o custo de explicar e auditar é evitado.
5. **DEVE** escolher explicitamente o critério de equidade (independência, separação, suficiência ou outro) por caso de uso, com justificativa de valor e do custo de erro de cada tipo, e registrar os critérios descartados. Porque: os critérios são incompatíveis quando as taxas-base diferem e um critério "implícito" vira decisão sem dono.
6. **DEVE** medir desempenho e erros **desagregados** por grupos relevantes e por interseções (não só por atributo isolado), com tamanho de amostra e intervalo de confiança por fatia. Porque: a média esconde falha concentrada, e fatias pequenas geram falsos tranquilizadores.
7. **DEVE** auditar dados de treino e de avaliação: representatividade por grupo, qualidade e origem do rótulo, proxies de atributos sensíveis, histórico de decisões enviesadas usado como alvo. Porque: o viés mais comum entra pelos dados e pelo alvo, não pelo algoritmo.
8. **DEVE** produzir cartão de modelo e ficha de dados versionados junto com o artefato (mesmo versionamento do modelo), atualizados a cada retreino ou mudança de uso. Porque: sem documento versionado não há responsabilização nem auditoria reproduzível.
9. **DEVE** informar a pessoa de que há IA na interação ou na decisão, de forma clara e no primeiro contato, e marcar conteúdo gerado de forma detectável quando aplicável. Porque: sem informação não há consentimento, contestação nem calibração de confiança.
10. **DEVE** oferecer, em decisão automatizada com efeito relevante, canal de contestação com informação sobre critérios principais, revisor humano com autoridade para reverter e prazo de resposta. Porque: é direito em regimes de referência e é o mecanismo de correção de erro que o modelo não faz sozinho.
11. **DEVE** registrar por decisão relevante: versão do modelo e do prompt/configuração, entradas, saída, explicação entregue, revisor e resultado da revisão (respeitando minimização de dados). Porque: contestação e auditoria dependem de poder reconstruir a decisão.
12. **DEVE** definir quem responde pelo sistema (dono do risco, dono do modelo, dono do canal de contestação) e a quem escalar incidentes. Porque: responsabilização difusa equivale a nenhuma.
13. **DEVERIA** usar modelo intrinsecamente interpretável quando a perda de desempenho for pequena e o uso for de alto impacto. Porque: elimina o risco de explicação pós-hoc infiel e simplifica auditoria.
14. **DEVERIA** gerar explicações contrastivas e seletivas (uma a três causas, com contrafactual acionável) para a pessoa afetada, e explicações com confiança e limites para o revisor. Porque: é o formato que as pessoas efetivamente usam.
15. **DEVERIA** validar a fidelidade de explicações pós-hoc (estabilidade a perturbações, teste com modelo conhecido, comparação entre métodos, sanidade com atributos correlacionados) antes de apresentá-las como razão da decisão. Porque: atribuição pós-hoc pode ser instável, enganosa ou manipulada.
16. **DEVERIA** testar a interface de revisão contra viés de automação: medir taxa de concordância do revisor com o modelo, injetar casos de controle e dar ao revisor evidências, não só a recomendação. Porque: revisão que concorda com tudo é automação disfarçada.
17. **DEVERIA** monitorar equidade e desempenho por grupo em produção, com limiares de alerta e gatilho de reavaliação. Porque: desvio de dados e de população degrada equidade sem degradar a métrica agregada (ver [drift e monitoramento](./28-drift-e-monitoramento-de-modelos.md)).
18. **DEVERIA** envolver partes interessadas e equipe multidisciplinar (domínio, jurídico, grupos afetados) na definição de métricas e limiares. Porque: limiar de equidade é julgamento de valor e a visão da equipe técnica é parcial.
19. **DEVERIA** incorporar a gestão de risco ao ciclo normal (portões já existentes de design, revisão, lançamento, retreino), com profundidade proporcional ao risco. Porque: processo paralelo vira burocracia e é contornado.
20. **EVITAR** tratar a ausência do atributo sensível nos dados como garantia de equidade ("fairness through unawareness"). Porque: proxies (CEP, escola, histórico) reconstroem o atributo, e sem ele não se mede disparidade.
21. **EVITAR** usar explicação pós-hoc como prova de ausência de discriminação. Porque: explica o modelo, não a justiça do resultado, e pode ser fabricada.
22. **EVITAR** apresentar score numérico ou "% de confiança" não calibrado a usuários não especialistas. Porque: induz excesso de confiança e falsa precisão.
23. **EVITAR** revisão humana apenas formal (clique de aprovação, volume incompatível com análise, sem acesso a evidências). Porque: não conta como intervenção significativa e cria responsabilidade sem controle.
24. **EVITAR** reusar modelo ou dados fora do uso pretendido documentado sem nova avaliação. Porque: desempenho e equidade medidos em um contexto não se transferem.
25. **EVITAR** um "selo" único de conformidade ou checklist de fim de projeto como substituto de avaliação contínua. Porque: o risco muda com dados, população e uso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Decisão afeta crédito, emprego, educação, benefício, seguro, justiça ou liberdade da pessoa | Alto risco: avaliação de impacto, documentação completa, revisão humana, canal de contestação, auditoria | Se o efeito é baixo e reversível, controles proporcionais (transparência, registro, monitoramento) |
| O sistema faz perfilamento de pessoas | Tratar como alto risco, mesmo que a tarefa pareça "preparatória" | Documentar a análise de exceção e revisar a cada mudança de uso |
| Uma regra simples e auditável alcança o objetivo | Usar a regra, sem modelo | Usar modelo e justificar o ganho sobre a regra |
| Uso de alto impacto e modelo interpretável perde pouco desempenho | Modelo intrinsecamente interpretável | Modelo opaco com explicação pós-hoc validada, revisão humana reforçada e limites declarados |
| Custo de falso positivo e de falso negativo é muito diferente entre grupos ou entre tipos de erro | Priorizar separação (igualar taxas de erro relevantes, p. ex. igualdade de oportunidade) | Se o score será interpretado como probabilidade, priorizar calibração por grupo |
| Objetivo é representação proporcional na seleção (acesso, divulgação) e o alvo Y é pouco confiável | Considerar independência (paridade) como restrição, com ciência do custo de acurácia | Se Y é confiável e a taxa-base difere por razões legítimas, não impor paridade como regra única |
| Critérios de equidade conflitam nos números | Registrar a escolha, a justificativa de valor e o impacto nos grupos; escalar ao dono do risco | Nunca "resolver" escondendo um critério |
| Dado para medir equidade (atributo sensível) não pode ser coletado em produção | Medir em amostra de avaliação com coleta autorizada, ou usar inferência com incerteza declarada e consentimento; seguir [privacidade em IA](./25-privacidade-e-governanca-de-dados-em-ia.md) | Declarar a lacuna de medição como risco residual |
| Pessoa afetada vai receber explicação | Contrafactual acionável e fatores principais, sem expor segredo, dados de terceiros ou brechas para manipulação | Explicação parcial (o que se pode dizer) mais canal de revisão |
| Explicação é para revisor ou auditor | Confiança, evidências, casos similares, versão, limites; acesso ao log | — |
| Mais de uma técnica de explicação disponível | Comparar; se discordam materialmente, não apresentar como razão da decisão | Usar a que passou nos testes de estabilidade e declarar o limite |
| Interação direta com pessoas por sistema generativo ou conversacional | Informar que é IA no primeiro contato; marcar conteúdo gerado | Dispensar só se for óbvio a uma pessoa razoavelmente informada |
| Decisão automatizada tem efeito relevante | Revisão humana sob pedido, com revisor independente da primeira decisão e autoridade para reverter | Para efeito baixo, revisão por amostragem e contestação simples |
| Volume impede revisão humana de tudo | Revisão obrigatória por gatilhos (baixa confiança, grupos de risco, contestação, desacordo entre modelos) mais amostragem de auditoria | Reduzir a automação do caso de uso |
| Retreino ou mudança de dados/uso | Reavaliar equidade e atualizar cartão e ficha antes de promover | Bloquear a promoção |
| Fornecedor externo entrega o modelo | Exigir cartão de modelo, resultados desagregados e limites de uso; reavaliar em dados próprios | Tratar como caixa-preta de alto risco e limitar o uso |

> Nota (posição minoritária): parte da literatura de interpretabilidade defende que, em decisões de alto risco, **não se deve usar modelo opaco com explicação pós-hoc** quando um modelo interpretável de desempenho comparável existe. A posição dominante em guias e regimes (incluindo os referenciais citados) é permitir modelos opacos desde que haja validação, explicação adequada ao público, supervisão e documentação. A regra 13 adota o meio-termo: preferir o interpretável quando o custo for pequeno.

> Nota (posição minoritária): há críticas a métricas de equidade estatísticas por ignorarem causas e contexto; abordagens causais e contrafactuais pedem um grafo causal assumido, difícil de validar. Na prática, usar métricas observacionais como detector de problemas, não como certificado de justiça, e complementar com análise de erros qualitativa e participação dos afetados.

## Checklist

**Ao planejar**

- [ ] A decisão afeta pessoas? Classificação de risco registrada com justificativa e dono.
- [ ] Alternativa sem IA ou com regra simples avaliada e descartada com motivo.
- [ ] Avaliação de impacto feita (finalidade, partes interessadas, danos por grupo, base legal, risco residual).
- [ ] Critério de equidade escolhido, com justificativa de valor e custo de cada tipo de erro por grupo.
- [ ] Grupos e interseções relevantes definidos; plano de obter atributo sensível ou proxy para medir.
- [ ] Origem e qualidade do rótulo (alvo) analisadas quanto a viés histórico.
- [ ] Ficha de dados prevista para cada conjunto; cartão de modelo previsto.
- [ ] Público de cada explicação definido (afetado, revisor, auditor, desenvolvedor) e formato escolhido.
- [ ] Desenho de transparência: aviso de IA, descrição do sistema, marcação de conteúdo gerado.
- [ ] Fluxo de revisão humana e contestação desenhado: gatilhos, revisor, autoridade, prazo, canal, trilha.
- [ ] Papéis e responsabilidades nomeados (dono do risco, do modelo, da contestação); canal de incidentes.
- [ ] Gestão de risco ligada a portões existentes do ciclo de desenvolvimento, com profundidade proporcional.

**Ao revisar**

- [ ] Resultados desagregados por grupo e interseção, com tamanho de amostra e incerteza.
- [ ] Trocas entre critérios de equidade documentadas; critério escolhido bate com o implementado.
- [ ] Explicações testadas quanto a estabilidade e fidelidade; limites escritos no cartão de modelo.
- [ ] Cartão de modelo e ficha de dados atualizados e versionados com o artefato implantado.
- [ ] Aviso de IA e conteúdo marcado aparecem no primeiro contato e são acessíveis.
- [ ] Revisor consegue discordar: tem evidências, autoridade e tempo; taxa de concordância monitorada.
- [ ] Contestação funciona de ponta a ponta (teste real), com prazo e resposta fundamentada.
- [ ] Log permite reconstruir uma decisão (modelo, entradas, saída, explicação, revisor).
- [ ] Monitoramento de equidade e desempenho por grupo em produção, com limiares e gatilho de reavaliação.
- [ ] Mudança de dados, população ou uso dispara reavaliação antes da promoção.
- [ ] Incidentes e erros comunicados aos afetados e às partes interessadas conforme política.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Relatório de qualidade com uma única acurácia agregada | Desagregar por grupo e interseção; reportar intervalo por fatia |
| "O modelo não usa raça/gênero, logo é justo" | Procurar proxies, medir disparidade com o atributo em avaliação, usar critério de equidade explícito |
| Meta "equidade" sem dizer qual métrica | Escolher critério, registrar o conflito entre critérios e a justificativa |
| Tentar satisfazer independência, separação e suficiência ao mesmo tempo | Escolher conforme valor e custo de erro; documentar o que foi sacrificado |
| Rótulo vem de decisões humanas passadas (aprovação, prisão, contratação) tratado como verdade | Auditar o rótulo, buscar alvo mais próximo do resultado real, ou declarar a limitação |
| Importância de atributos pós-hoc apresentada como "a razão" da decisão | Testar fidelidade e estabilidade; chamar de aproximação; oferecer contrafactual |
| Explicação diferente a cada execução ou com perturbação mínima | Fixar sementes, medir estabilidade, rejeitar método instável para usos de alto impacto |
| Mesma explicação para todos os públicos | Separar explicações por público |
| Score "87,3%" exibido a leigos | Categorias calibradas, faixas, linguagem com limites; testar com usuários |
| Revisão humana com 98% de concordância e segundos por caso | Medir tempo e concordância, injetar controles, reduzir volume, dar evidências |
| Contestação existe só em política, sem canal, prazo ou revisor independente | Implementar e testar o canal; registrar tempos e resultados |
| Modelo de terceiros usado sem cartão de modelo nem avaliação própria | Exigir documentação e reavaliar em dados do próprio contexto |
| Cartão de modelo escrito uma vez e esquecido | Versionar junto com o modelo e tornar a atualização um portão de promoção |
| Avaliação de impacto feita depois do lançamento, só para arquivo | Mover para o planejamento, com poder de vetar ou redesenhar |
| Responsabilidade atribuída a "o comitê de IA" | Nomear donos por risco, modelo e contestação |
| Checklist de conformidade único no fim do projeto | Ciclo contínuo: mapear, medir, gerir, governar, com reavaliação a cada mudança |
| Segredo comercial usado como justificativa para não explicar nada | Fornecer critérios principais e canal de revisão; deixar auditoria independente viável |
| Explicação detalhada que revela como burlar o sistema | Explicação parcial focada em fatores acionáveis legítimos |

## Exemplo agnóstico

Ficha de risco e esquema de registro de decisão para um sistema de pré-análise de crédito.

```
# 1. Classificação de risco (no repositório, versionada)
uso:            pre_analise_credito_pessoa_fisica
efeito:         define_acesso_a_servico_essencial
risco:          ALTO
perfilamento:   sim
alternativa_sem_ia_avaliada: regra_de_renda_e_historico (descartada: cobertura 40% menor)
donos:          risco=<papel>, modelo=<papel>, contestacao=<papel>
equidade:
  criterio_escolhido: separacao (igualdade_de_oportunidade)
  motivo:       falso_negativo (bom pagador negado) é o dano principal
  descartados:  independencia (taxas-base diferem), suficiencia (conflita com separacao)
  grupos:       [faixa_etaria, genero, regiao, faixa_etaria x genero]
  limiar_alerta: diferenca_de_TPR_entre_grupos > 0.05 (revisar a cada release)
revisao_humana:
  gatilhos:     [score_na_faixa_cinzenta, negacao, contestacao, grupo_com_amostra_pequena]
  autoridade:   pode_reverter
  prazo:        5_dias_uteis

# 2. Portão de promoção do modelo (pseudocódigo)
funcao promover(modelo, dados_avaliacao):
    cartao = carregar_cartao(modelo)
    exigir cartao.versao == modelo.versao e cartao.uso_pretendido inclui contexto_atual
    exigir ficha_de_dados(dados_avaliacao) existe
    para cada fatia em grupos + interseccoes:
        m = metricas(modelo, dados_avaliacao[fatia])   # TPR, FPR, PPV, N
        # igualdade de oportunidade compara TPR: conta o número de positivos reais da fatia
        se m.N_positivos < N_MINIMO: agregar_no_nivel_acima(fatia) ; encaminhar_revisao_humana(fatia)
        senao: comparaveis += fatia
    para cada par (a, b) em comparaveis:                # intervalos ajustados para o número de pares
        ic = intervalo(TPR_a - TPR_b)
        se ic inteiro fora de [-limiar_alerta, +limiar_alerta]:
            bloquear(promocao, motivo="equidade") ; notificar(dono_do_risco) ; parar
        se ic parcialmente fora:                        # nem disparidade nem equivalência demonstrada
            exigir decisao_humana_registrada(par, ic)
    exigir explicacao_estavel(modelo)    # teste de estabilidade a perturbacoes
    registrar_aprovacao(modelo.versao, cartao, resultados, responsavel)

# 3. Registro de cada decisao relevante
decisao {
  id, instante, modelo_versao, config_versao,
  entradas_minimizadas, saida, confianca_calibrada,
  explicacao_entregue { fatores_principais[1..3], contrafactual },
  aviso_ia_exibido: verdadeiro,
  revisao { solicitada, revisor_id, resultado, tempo, justificativa }
}

# 4. Contestacao
funcao contestar(decisao_id, pessoa):
    d = ler(decisao_id)
    caso = abrir_revisao(d, prioridade=alta se efeito_relevante)
    revisor = designar(independente_da_decisao_original)
    revisor ve: entradas, evidencias, explicacao, casos_similares, limites_do_modelo
    resultado = revisor.decide(mantem | reverte | pede_mais_dados)
    responder(pessoa, resultado, fundamentacao, prazo)
    registrar(caso)  # alimenta monitoramento de erro e de equidade
```

## Referências

**Livros**

- Solon Barocas, Moritz Hardt, Arvind Narayanan, *Fairness and Machine Learning: Limitations and Opportunities*, cap. 3 (Classification) e sumário — https://fairmlbook.org/ e https://fairmlbook.org/classification.html — embasa: critérios de independência, separação e suficiência, incompatibilidades, limites dos critérios observacionais.
- Christoph Molnar, *Interpretable Machine Learning*, sumário e cap. 2 (Interpretability), cap. sobre SHAP — https://christophm.github.io/interpretable-ml-book/ , https://christophm.github.io/interpretable-ml-book/interpretability.html e https://christophm.github.io/interpretable-ml-book/shap.html — embasa: definição de interpretabilidade, características de boas explicações, propriedades e limites de SHAP.

**Artigos/papers**

- Mitchell et al., *Model Cards for Model Reporting* — https://arxiv.org/abs/1810.03993 — embasa: conteúdo do cartão de modelo e resultados desagregados.
- Gebru et al., *Datasheets for Datasets* — https://arxiv.org/abs/1803.09010 — embasa: ficha de dados e motivação.
- Kleinberg, Mullainathan, Raghavan, *Inherent Trade-Offs in the Fair Determination of Risk Scores* — https://arxiv.org/abs/1609.05807 — embasa: impossibilidade de satisfazer as condições de equidade ao mesmo tempo (a página aberta traz o resumo, não as definições).
- Ribeiro, Singh, Guestrin, *"Why Should I Trust You?": Explaining the Predictions of Any Classifier* — https://arxiv.org/abs/1602.04938 — embasa: explicação local por modelo simples e uso para confiança.
- Lundberg, Lee, *A Unified Approach to Interpreting Model Predictions* — https://arxiv.org/abs/1705.07874 — embasa: atribuição aditiva de importância (SHAP).
- Buolamwini, Gebru, *Gender Shades* — https://proceedings.mlr.press/v81/buolamwini18a.html — embasa: disparidade interseccional de erro e viés de composição das bases de avaliação.
- Raji et al., *Closing the AI Accountability Gap* — https://arxiv.org/abs/2001.00973 — embasa: auditoria interna ao longo do ciclo, com artefatos por estágio (a página aberta traz só o resumo, sem as etapas).

**Blogs**

- Google PAIR, *People + AI Guidebook*, capítulo Explainability + Trust — https://pair.withgoogle.com/chapter/explainability-trust/ — embasa: quando e como explicar, tipos de explicação, excesso e falta de confiança, visualização de confiança.

**Sites/guias de referência**

- NIST, *AI Risk Management Framework 1.0 (NIST AI 100-1)* — https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf (página: https://www.nist.gov/itl/ai-risk-management-framework) — embasa: funções Govern, Map, Measure, Manage, trocas entre características, tolerância a risco.
- OCDE, *AI Principles* — https://oecd.ai/en/ai-principles — embasa: princípios de transparência, equidade, robustez e responsabilização.
- Regulamento europeu de IA, art. 6, anexo III, art. 14, art. 50 e art. 86 — https://artificialintelligenceact.eu/article/6/ , https://artificialintelligenceact.eu/annex/3/ , https://artificialintelligenceact.eu/article/14/ , https://artificialintelligenceact.eu/article/50/ , https://artificialintelligenceact.eu/article/86/ — embasa: classificação de alto risco, supervisão humana, transparência e direito a explicação (espelho informativo do texto).
- Regulamento (UE) 2026/1744, de 8 de julho de 2026, que altera o Regulamento (UE) 2024/1689 — https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng — embasa: datas de aplicação do alto risco, das proibições novas e da marcação de conteúdo sintético (texto oficial, consulta em 25 de dezembro de 2026).
- Câmara dos Deputados, PL 2338/2023, ficha de tramitação — https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2487262 — embasa: projeto em tramitação, não vigente (consulta em 25 de dezembro de 2026).
- Autoridade Nacional de Proteção de Dados, agenda regulatória — https://www.gov.br/anpd/pt-br/assuntos/regulacao/agenda-regulatoria-1 — embasa: regulamentação do art. 20 em andamento, sem resolução (consulta em 25 de dezembro de 2026).
- Lei nº 13.709/2018 (LGPD), art. 20 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: revisão de decisões automatizadas e auditoria pela autoridade nacional.
- Não abertos (citados por conhecimento consolidado, não usados como única base de nenhuma regra): ISO/IEC 42001 (norma paga) — sistema de gestão de IA; Cathy O'Neil, *Weapons of Math Destruction* — casos de modelos opacos com dano em escala; Chip Huyen, *Designing Machine Learning Systems* — monitoramento e dados em produção.
