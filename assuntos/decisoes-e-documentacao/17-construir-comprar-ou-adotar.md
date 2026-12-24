---
assunto: decisoes-e-documentacao
topico: construir-comprar-ou-adotar
resumo: "Como decidir entre desenvolver, contratar produto pronto, adotar código aberto ou combinar, usando criticidade estratégica, evolução do componente e custo total ao longo da vida."
quando_ler: "ao precisar de uma capacidade nova (autenticação, pagamentos, busca, fluxo de trabalho, plataforma interna) e existir produto, serviço ou projeto aberto que a entregue, ou ao questionar uma decisão já tomada"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/16-licencas-de-codigo-aberto, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida, planejamento-e-requisitos, custo-e-eficiencia, integracao-e-legado]
---
# Construir × comprar × adotar

## Conceitos

**Três origens para uma capacidade.**

- **Construir**: a organização projeta, escreve, opera e evolui o software. Detém o código, a agenda e o custo contínuo.
- **Comprar**: contratar produto instalável ou serviço hospedado de um fornecedor. A organização paga licença ou uso e depende da agenda do fornecedor.
- **Adotar**: usar código aberto. Sem preço de licença, mas a organização assume instalação, operação, atualização e, na prática, parte da manutenção.

**Código aberto operado internamente é um híbrido, não um atalho.** Custo de aquisição próximo de zero, custo de operação e de conhecimento equivalente ao de construir a parte operacional. Trate como "adotar" no critério estratégico (não é diferencial, ninguém o escreve do zero) e como "construir a operação" no custo total. Quando o mesmo projeto é oferecido como serviço gerenciado por terceiro, passa a ser "comprar" com risco de fornecedor. Os requisitos de licença estão em [Licenças de código aberto](./16-licencas-de-codigo-aberto.md).

**A pergunta de fundo não é técnica.** A decisão responde: onde a organização quer gastar sua capacidade limitada de engenharia, atenção e risco? Construir é investir essa capacidade; comprar e adotar a poupam, ao custo de dependência e de adaptação. Brooks observa que o custo de software é custo de desenvolvimento, não de replicação, e que dividi-lo entre muitos usuários reduz radicalmente o custo por usuário. Por isso o produto de massa é, em geral, mais barato, de entrega imediata e melhor documentado que o software caseiro, desde que exista e seja aplicável.

**Dicotomia utilitário × estratégico.** Capacidade **estratégica** é aquela cuja execução diferencia a organização dos concorrentes: o risco dominante é ser superada, e o custo pesa menos que o custo de oportunidade de não evoluir rápido. Capacidade **utilitária** não diferencia: o risco dominante é falha catastrófica (a "tubulação" parar), e o objetivo é custo mínimo com qualidade suficiente. Poucas capacidades são estratégicas; a ordem de grandeza sugerida pela fonte principal é de 5% a 20%. Organizações erram nos dois sentidos: tratam tudo como estratégico ou não distinguem.

**Mesma ideia em linguagem de domínio.** Subdomínio **núcleo** (vantagem competitiva, alta complexidade e volatilidade) pede construção interna com os melhores profissionais. Subdomínio **genérico** (complexo, mas problema já resolvido) pede compra ou adoção. Subdomínio **de suporte** (simples, sem diferencial, sem solução pronta aplicável) admite construção interna barata ou terceirização. Vocabulário deste tópico: **núcleo** = central = diferencial = estratégica; utilitária = **suporte** + **genérico**. A dona da classificação e da técnica de destilação é [subdomínios e destilação](../planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio.md); aqui ela entra apenas como insumo.

**Evolução do componente.** Componentes percorrem um eixo de maturidade: novidade rara e instável, depois solução sob medida, depois produto com várias ofertas, depois commodity ou serviço de utilidade padronizado. O estágio indica a ação default: o que é novo e diferencial se constrói (ainda não existe oferta); o que virou commodity se consome, e construí-lo é desperdício. Os componentes **migram** para a direita com o tempo: o que era diferencial vira utilidade. A decisão tem prazo de validade (ver "Decisões" e "Gatilhos de revisão").

**Custo total de propriedade (CTP).** Soma, ao longo do horizonte de vida, de todos os custos de cada alternativa, não só o de aquisição. Compare alternativas pelo CTP no mesmo horizonte, com as mesmas premissas de escala.

| Categoria | Construir | Comprar | Adotar (aberto operado) |
|---|---|---|---|
| Aquisição | Desenvolvimento inicial, descoberta, testes | Licença, assinatura, implantação | Nenhum ou baixo; prova de conceito |
| Integração | Interna, controlada | Adaptadores, migração de dados, mapeamento de modelo | Idem comprar |
| Personalização | Natural | Cara e frágil além da configuração | Possível no código, mas gera fork ou divergência |
| Manutenção | Correções, evolução, atualização de dependências | Inclusa na assinatura, com atualizações obrigatórias do fornecedor | Atualizações, correções de segurança e compatibilidade por conta da casa |
| Operação | Plantão, monitoramento, capacidade | Parcial ou nula (serviço), ou toda (instalável) | Toda |
| Pessoas | Equipe dedicada; custo de oportunidade | Gestão de fornecedor, especialista do produto | Equipe com conhecimento profundo do projeto |
| Uso e escala | Custo de infraestrutura | Preço por uso ou volume, que cresce com o sucesso | Infraestrutura |
| Treinamento | Interno | Usuários e administradores | Idem |
| Saída | Sem custo de saída, mas há custo de substituição | Migração, exportação, rescisão ([estratégia de saída](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md)) | Baixo, se o formato for padrão |
| Risco | Atraso, qualidade, perda de pessoas-chave | Fornecedor falir, mudar preço, descontinuar, sofrer violação | Projeto perder mantenedores, mudar licença |

**Custos sistematicamente subestimados.**

1. **Manutenção contínua de quem constrói.** Ferramenta interna que não recebe investimento contínuo piora em relação ao mercado, cujos fornecedores têm incentivo para melhorar sempre. A comparação justa é "fornecedor hoje × o que construiríamos hoje", não "fornecedor × ferramenta interna idealizada".
2. **Custo de operação e plantão** de qualquer coisa que a casa execute (inclusive aberto).
3. **Custo de oportunidade do time**: o que deixa de ser construído no diferencial.
4. **Atualizações obrigatórias do fornecedor** (mudança de API, exigência regulatória repassada): custo operacional não previsto no contrato.
5. **Custo de evolução**: quão bem a arquitetura do produto acompanha mudanças do seu negócio.
6. **Personalização**: cada ponto de extensão custom aumenta o custo de toda atualização futura.
7. **Preço por uso em escala**: o contrato barato no piloto pode ser caro em 10 vezes o volume.
8. **Integração, migração de dados e treinamento**, quase sempre fora do orçamento inicial.

**Aderência de requisitos e o custo de adaptar.** Dois caminhos para fechar a lacuna entre produto e processo: adaptar o processo ao produto (barato, politicamente difícil) ou personalizar o produto (caro, frágil). Para capacidade utilitária, a recomendação dominante é adaptar o processo. Brooks aponta que a mudança histórica na adoção de pacotes veio da razão entre custo de hardware e de software: o comprador deixou de poder pagar customização e passou a adaptar seus procedimentos.

**Riscos opostos.**

- **Síndrome do "não inventado aqui"**: construir por orgulho, desconfiança ou hábito o que o mercado entrega melhor e mais barato.
- **Síndrome oposta**: terceirizar o que é central, perdendo controle, aprendizado e diferenciação. Mesmo a defesa do "construir o que é central" afirma que a regra vale para competência diferencial e que o que é de apoio deve ser comprado ou terceirizado.
- **Subestimar manutenção** (item 1 acima).
- **Personalização excessiva** de produto comprado: transforma-o em sistema próprio sem as vantagens de ter construído.
- **Orçamentos separados** para pessoas e para fornecedores, que impedem escolher a alternativa economicamente melhor.
- **Análise de risco desproporcional**, que produz cultura de rejeição e desvia a atenção do negócio principal.

**Opções intermediárias** (a decisão não é binária):

- **Comprar e estender**: usar o produto como base e construir só o diferencial por pontos de extensão oficiais.
- **Envolver com a fronteira do fornecedor**: o domínio fala com uma porta estreita sua; o produto fica atrás de um adaptador que traduz tipos, erros e vocabulário. Localiza o custo de troca, mas não promete troca. Prometê-la é outra coisa, a **interface substituível**, validada com dois provedores.
- **Comprar agora, internalizar depois**: começar comprando para validar o negócio e aprender o domínio; construir quando escala, custo ou estratégia justificarem.
- **Construir agora, comprar depois**: quando a capacidade virou commodity e a casa mantém uma implementação cara.
- **Terceirizar a construção**: contratar o desenvolvimento, mantendo a propriedade do código e do conhecimento do domínio. Adequado para capacidade de suporte.
- **Parceria ou consórcio**: dividir o custo de algo comum a vários participantes.

## Regras

1. **DEVE** classificar a capacidade como núcleo (diferencial), suporte ou genérica antes de comparar alternativas. Porque: a classificação decide o default (construir × comprar) e evita discutir ferramenta antes de entender o papel.
2. **DEVE** partir do default "comprar ou adotar" para capacidade genérica, do default "construir" para o núcleo e, para suporte sem solução pronta aplicável, de "construir simples ou terceirizar". Porque: o custo de oportunidade de errar o diferencial é muito maior que o de pagar licença por utilidade.
3. **DEVE** comparar alternativas pelo custo total no mesmo horizonte e nas mesmas premissas de escala, incluindo manutenção, operação, integração, treinamento, saída e custo de oportunidade. Porque: custo de aquisição isolado favorece sistematicamente a opção errada.
4. **DEVE** estimar a alternativa "construir" pelo que se construiria hoje, com equipe real e com custo de manutenção contínuo, e não por uma ferramenta idealizada. Porque: a subestimação de manutenção é o erro mais frequente em construir.
5. **DEVE** tratar código aberto operado internamente como custo de operação e conhecimento da casa, não como gratuito. Porque: o preço de licença é zero, o de propriedade não.
6. **DEVE** verificar primeiro os fatores eliminatórios (risco de fornecedor inaceitável, requisito legal, residência de dados, licença incompatível, requisito não funcional impossível) e só depois comparar valor e custo. Porque: evita analisar alternativas que não podem ser escolhidas.
7. **DEVE** medir aderência dos requisitos como lacunas classificadas (obrigatória, desejável, contornável por processo), e não como binário. Porque: qualidade e aderência não são booleanas; exigir 100% elimina toda opção de mercado.
8. **DEVE** registrar a decisão com contexto, alternativas, critérios, premissas de custo, riscos aceitos e gatilhos de revisão em um [registro de decisão de arquitetura](./03-registros-de-decisao-de-arquitetura.md). Porque: sem premissas registradas, não se sabe quando a decisão deixou de valer.
9. **DEVE** definir gatilhos de revisão mensuráveis (volume, custo mensal, taxa de personalização, incidentes, mudança de estratégia, fim de suporte do fornecedor). Porque: a evolução do componente e da escala invalida decisões antigas.
10. **DEVERIA** adaptar o processo ao produto para capacidade utilitária e limitar a personalização às extensões oficiais. Porque: cada personalização encarece toda atualização e aproxima o produto de um sistema próprio sem controle do código.
11. **DEVE** manter a **fronteira do fornecedor** (porta estreita e adaptador) para todo serviço remoto contratado, e só criar **interface substituível** com segundo provedor concreto, ou em dependência crítica com probabilidade de troca estimada e registrada. Porque: a fronteira protege o modelo do domínio a baixo custo; neutralidade sem segundo uso é generalidade especulativa. Aqui ficam a decisão e o plano de saída; o desenho do adaptador e o roteamento ficam em [integração e legado, 17](../integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores.md), regras 5 e 8.
12. **DEVERIA** ser "flexível a fornecedor" (poder mover parte do trabalho para ferramenta melhor), e não "agnóstico a fornecedor" (abstrair tudo). Porque: abstração total custa mais do que protege e impede usar recursos específicos de valor.
13. **DEVERIA** gastar capacidade de inovação (atenção, risco, aprendizado do time) onde há diferencial e escolher tecnologia madura no resto. Porque: cada tecnologia nova consome a capacidade limitada da equipe, e o custo de mantê-la dura para sempre.
14. **DEVERIA** colocar os melhores profissionais no núcleo e usar equipe de qualidade suficiente, com foco em evitar falha catastrófica, na utilitária. Porque: mentalidade, gestão e orçamento dos dois tipos são diferentes.
15. **DEVERIA** gerir o fornecedor ativamente (revisões periódicas de desempenho, custo, roadmap, incidentes). Porque: sem gestão, o mau resultado do produto comprado continua sendo responsabilidade da organização.
16. **DEVERIA** usar o modelo de custo total também como instrumento de negociação. Porque: saber o que custaria operar internamente dá base para negociar preço.
17. **EVITAR** construir capacidade que já é commodity. Porque: replica trabalho que o mercado entrega a custo menor e remove tempo do diferencial.
18. **EVITAR** terceirizar o núcleo e o conhecimento de domínio dele. Porque: perde-se diferenciação, aprendizado e velocidade de reação.
19. **EVITAR** bifurcar (fork) projeto aberto para ajustes locais sem plano de contribuição ou de acompanhamento do upstream. Porque: transforma "adotar" em "construir" com custo de mesclagem crescente.
20. **EVITAR** decisão por demonstração comercial, preferência pessoal ou prestígio técnico. Porque: não representa uso real, custo total nem estratégia.
21. **EVITAR** escolher por antecipação de escala que não existe (construir por "se crescer"). Porque: a opção comprar-agora-internalizar-depois custa menos que construir cedo, desde que haja gatilhos e camada de isolamento.

A avaliação de risco do fornecedor, o travamento (lock-in) e a estratégia de saída ficam em [Dependência de fornecedor e estratégia de saída](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md). O processo de avaliação comparativa de tecnologias está em [Avaliação e seleção de tecnologia](./13-avaliacao-e-selecao-de-tecnologia.md). A escolha de bibliotecas está em [Critérios de escolha de dependências](./14-criterios-de-escolha-de-dependencias.md).

## Decisões

**Matriz principal (criticidade × oferta no mercado)**

| Capacidade | Oferta de mercado madura | Ação default |
|---|---|---|
| Núcleo (diferencial) | Existe | Construir o diferencial; comprar ou adotar a base e estender por ponto de extensão oficial, se o diferencial couber nela |
| Núcleo (diferencial) | Não existe | Construir |
| Genérica, complexa | Existe | Comprar ou adotar; adaptar processo; se for serviço remoto, manter a fronteira do fornecedor |
| Genérica, complexa | Não existe ou imatura | Adotar aberto maduro ou construir o mínimo, planejar troca quando o mercado amadurecer |
| De suporte, simples | Não existe solução aplicável | Construir simples ou terceirizar o desenvolvimento, sem equipe de elite |
| De suporte, simples | Existe barata e aderente | Comprar |

**Questões de decisão**

| Se | Faça | Senão |
|---|---|---|
| A execução da capacidade é parte do motivo pelo qual clientes escolhem a organização, e concorrentes a usando igual removeria a vantagem | Tratar como núcleo: construir com os melhores profissionais | Classificar como genérica (comprar ou adotar) ou suporte (ver matriz) |
| Não é possível dizer qual é o diferencial da capacidade em uma frase | Parar; reclassificar com a área de negócio. Em dúvida real, tratar como utilitária e revisar | Seguir a classificação |
| O mercado oferece produto que cobre ao menos 80% dos requisitos obrigatórios sem personalização estrutural | Comprar ou adotar; fechar a lacuna por processo ou extensão oficial | Considerar construir ou comprar-e-estender |
| A lacuna exige alterar o núcleo do produto | Não comprar para esse requisito; construir ou escolher outro produto | Configurar |
| O custo de personalizar passa de ~30% a 50% do custo de comprar, ou cada atualização exige retrabalho nas personalizações | Rever: adaptar o processo, trocar de produto ou construir | Manter |
| O time não tem competência nem folga para operar o produto aberto com plantão e atualizações | Comprar a versão gerenciada, contabilizando o preço por uso | Adotar e operar |
| O custo por uso do serviço contratado cresce mais rápido que o negócio e passa do custo estimado de operar internamente com margem | Avaliar internalizar (ver gatilhos) | Manter o serviço |
| O componente já é commodity e a casa mantém implementação própria | Planejar a substituição por produto ou serviço padrão | Manter só se houver requisito que o mercado não cobre |
| A capacidade ainda é incerta e o negócio não validou a necessidade | Comprar ou adotar para validar; registrar gatilhos de internalização | Construir só se o diferencial já for comprovado |
| Há requisito legal de residência, auditoria ou soberania que o produto não cumpre | Eliminar a opção; construir ou escolher alternativa conforme | Prosseguir na comparação de custo |
| Time interno é claramente menos competente que o mercado e a capacidade é núcleo | Reforçar o time e o plano de contratação; enquanto isso, comprar com plano de internalização | Construir |

**Escolha do arranjo intermediário**

| Situação | Arranjo |
|---|---|
| Produto cobre a maior parte, falta um diferencial pequeno | Comprar e estender por pontos oficiais |
| Serviço remoto, sem segundo provedor concreto | Comprar e manter a fronteira do fornecedor |
| Segundo provedor concreto, ou dependência crítica com probabilidade de troca registrada | Comprar e criar interface substituível, com suíte de contrato |
| Negócio ainda em validação, escala desconhecida | Comprar agora, internalizar depois |
| Suporte sem solução pronta, sem diferencial | Terceirizar o desenvolvimento mantendo propriedade do código |
| Aberto cobre, mas operar é caro para a casa | Serviço gerenciado do projeto aberto, com saída planejada |

**Gatilhos de revisão da decisão** (registrar no ADR e monitorar)

| Direção | Gatilho observável |
|---|---|
| Comprar → construir | Custo anual por uso supera o custo estimado de construir e operar com margem; a capacidade passou a ser diferencial; backlog de personalizações maior que o de funcionalidades do produto; limites do produto bloqueiam o negócio; incidentes de fornecedor recorrentes; mudança de preço ou de licença; fim de suporte ou descontinuação; exigência regulatória não coberta |
| Construir → comprar | Capacidade virou commodity; custo de manutenção e plantão cresce sem ganho de valor; equipe responsável saiu ou é necessária no diferencial; mercado oferece produto igual ou melhor a menor custo; dívida técnica da implementação própria impede evoluir |
| Aberto operado → gerenciado ou construído | Custo de operação ou de atualização acima do esperado; mantenedores abandonaram ou licença mudou; fork divergiu demais |
| Qualquer | Mudança de estratégia, aquisição, nova região ou regulação; escala em ordem de grandeza diferente da premissa |

> Nota (posição minoritária): parte dos autores defende "construir tudo que é central e nada além", com rejeição de dependências em funções de produto, citando controle de qualidade e prazo (exemplo clássico de equipe que eliminava dependências externas). A posição dominante, adotada aqui, é mais condicional: a regra vale para a competência diferencial; para o resto, comprar ou adotar é o default, e a exceção é equipe interna muito inferior ao mercado, caso em que o problema é de capacidade do time, não de método de decisão.

> Nota (posição minoritária): a fonte principal sobre dicotomia estratégico × utilitário recomenda separar a organização em dois grupos de TI com gestão distinta. Outros enfoques, como o de maturidade por componente, tratam a classificação por capacidade e não por organização. Adote a classificação por capacidade e use a separação organizacional só se houver escala que a justifique.

> Nota (limite do critério): as fontes usam proporções ("poucos projetos são estratégicos", limiares de cobertura de requisitos e de custo de personalização). Os números de 80%, 30% a 50% e 5% a 20% neste texto são heurísticas de calibração, não resultados empíricos; ajuste-os à organização e registre o valor usado no ADR.

## Checklist

**Ao planejar**

- [ ] A capacidade está descrita em uma frase de negócio, com seus usuários e o resultado esperado.
- [ ] Classificada como núcleo, suporte ou genérica, com justificativa e aprovação de quem responde pelo negócio.
- [ ] Estágio de evolução do componente avaliado (novidade, sob medida, produto, commodity).
- [ ] Requisitos classificados em obrigatórios, desejáveis e contornáveis por processo; requisitos não funcionais e legais explícitos.
- [ ] Fatores eliminatórios verificados primeiro (legal, segurança, residência de dados, licença, requisito impossível).
- [ ] Alternativas completas listadas: construir, comprar, adotar aberto operado, serviço gerenciado, híbridos (estender, envolver, comprar agora e internalizar depois).
- [ ] CTP calculado para cada alternativa no mesmo horizonte (3 a 5 anos) e com cenários de escala (esperada, 3 vezes, 10 vezes).
- [ ] Custos frequentemente esquecidos incluídos: manutenção, plantão, integração, migração de dados, treinamento, atualização obrigatória, preço por uso, saída, custo de oportunidade.
- [ ] Alternativa "construir" estimada com equipe real e manutenção contínua; incerteza de estimativa explicitada (estimativa em [planejamento-e-requisitos](../planejamento-e-requisitos/)).
- [ ] Alternativa "comprar" avaliada por prova de conceito ou piloto com dados e fluxos reais, e referências de clientes de porte similar.
- [ ] Plano de adaptação de processo e dono da mudança organizacional definidos.
- [ ] Fronteira do fornecedor desenhada para serviço remoto; interface substituível só com segundo provedor concreto ou probabilidade de troca registrada.
- [ ] Gatilhos de revisão e donos definidos; ADR escrito.

**Ao revisar**

- [ ] A decisão ainda condiz com a classificação atual da capacidade (virou commodity ou diferencial?).
- [ ] Os custos reais (assinatura, uso, equipe, plantão) estão dentro da premissa do ADR.
- [ ] Algum gatilho de revisão disparou? Se sim, há ação e prazo.
- [ ] Taxa e custo das personalizações: quantas, qual o retrabalho por atualização.
- [ ] Atualizações do fornecedor ou do projeto aberto estão em dia; versões obrigatórias não passaram despercebidas.
- [ ] Equipe que constrói ou opera continua com a competência e a folga previstas.
- [ ] O fornecedor é gerido (revisões periódicas registradas, plano de saída atualizado).
- [ ] Diferencial segue recebendo os melhores profissionais e não está esperando por manutenção de utilidade.
- [ ] Nenhuma implementação própria duplica o que a organização já contratou em outra área.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time propõe construir autenticação, cobrança, envio de e-mail ou busca genérica "porque é simples" | Classificar como genérica; comparar com CTP de comprar ou adotar; construir só com requisito que o mercado não cobre |
| Estimativa de construir sem linha de manutenção, plantão ou atualização de dependências | Recalcular o CTP em horizonte de 3 a 5 anos com equipe dedicada |
| Ferramenta interna antiga com poucos usuários e sem dono | Aposentar ou substituir; verificar se virou commodity |
| Decisão de comprar após demonstração comercial, sem piloto com dados reais | Exigir piloto com fluxos críticos e referências comparáveis |
| Lista enorme de personalizações no produto comprado; atualização do fornecedor parada por medo de quebrar | Congelar novas personalizações; reduzir para pontos oficiais; adaptar processo; reavaliar produto ou construir |
| Capacidade do núcleo entregue a fornecedor ou terceiro com conhecimento do domínio saindo da casa | Reinternalizar o conhecimento; manter propriedade do código e do modelo |
| Fork de projeto aberto com muitas diferenças locais | Contribuir as mudanças ao projeto ou reduzir o fork; reavaliar adotar × construir |
| Projeto aberto escolhido por ser gratuito, sem plano de operação, atualização e plantão | Incluir o custo operacional; considerar serviço gerenciado |
| Preço por uso cresceu quatro vezes sem revisão da decisão | Rodar a revisão de gatilhos; avaliar internalizar ou renegociar com o modelo de custo total |
| Cada área comprou um produto diferente para a mesma capacidade | Consolidar, fixar padrão corporativo e prazo de desativação dos duplicados |
| ADR diz "decidimos comprar X" sem alternativas, premissas ou gatilhos | Reescrever com o formato de [ADR](./03-registros-de-decisao-de-arquitetura.md) e adicionar gatilhos |
| Orçamento de pessoas e de fornecedores aprovados em alçadas separadas e a escolha segue o orçamento disponível | Decidir por CTP conjunto; levar a exceção a patrocinador com autoridade sobre os dois |
| Revisão jurídica ou de segurança com exigência absoluta que elimina todo fornecedor | Classificar os riscos por probabilidade e impacto; aceitar, mitigar por contrato ou controle, ou formalizar a exceção |
| Abstração total "para trocar de fornecedor um dia" sobre produto que nunca será trocado | Limitar a camada à fronteira do domínio e ao que tem probabilidade real de troca |
| Equipe adota tecnologia nova para o utilitário porque é interessante | Gastar a capacidade de inovação no diferencial; escolher a tecnologia madura no resto |

## Exemplo agnóstico

Registro de decisão resumido para uma capacidade de "emissão de comprovantes em formato de documento".

```text
DECISÃO: capacidade "geração de documentos formatados a partir de dados"
Data: D0   Dono: <responsável pelo negócio>   Revisão obrigatória: D0 + 12 meses

1. Classificação
   Diferencial? Não. Clientes não escolhem a organização por esse recurso.
   Subdomínio: genérico. Estágio: produto maduro, com várias ofertas.
   => default: comprar ou adotar.

2. Requisitos
   Obrigatórios: gerar em lote (até 50 mil/dia), assinatura digital, trilha de auditoria,
                 dados dentro da região R.
   Desejáveis:   editor visual de modelos.
   Contornáveis: modelos por formulário padrão (adapta o processo).
   Eliminatórios: residência de dados em R; licença sem cláusula que obrigue abrir nosso código.

3. Alternativas (horizonte 4 anos; volume esperado 1x, cenários 3x e 10x)
   Unidade: pessoa-ano (pa). Preços convertidos para pa. v = múltiplo do volume.
   A construir:       desenvolvimento 0,5 pa (6 pessoas-mês) + 1,5 pa/ano (manutenção, plantão)
                      + infraestrutura 0,05v pa/ano; custo de oportunidade: atrasa funcionalidade F
   B adotar aberto:   0,7 pa/ano (operação, atualização) + infraestrutura 0,05v pa/ano;
                      sem editor visual
   C comprar serviço: 0,5v pa/ano (assinatura por documento); cumpre R; saída por exportação de modelos
   D comprar + fronteira do fornecedor: C + 0,2 pa (porta "GeradorDeDocumento" e adaptador)

        total em 4 anos      1x     3x     10x    saída
   A    0,5 + 6,0 + 0,2v     6,7    7,1    8,5    nenhuma (custo de substituição interno)
   B    2,8 + 0,2v           3,0    3,4    4,8    baixa
   C    2,0v                 2,0    6,0   20,0    média (modelos e chamadas espalhadas)
   D    2,0v + 0,2           2,2    6,2   20,2    média-baixa (migrar modelos; código em um só ponto)

   Ponto de virada entre D e B: 2,0v + 0,2 = 2,8 + 0,2v  =>  v = 1,44.

4. Escolha: D, porque no volume esperado custa 2,2 contra 3,0 de B, e os 0,2 a mais que C
   mantêm o modelo do fornecedor fora do domínio. Acima de cerca de 1,4x, B passa a ser melhor.
   Piloto de 4 semanas com 5 mil documentos reais.
   Personalização permitida: somente modelos e extensões oficiais. Qualquer outra exige exceção.

5. Riscos aceitos: preço por documento pode crescer; mitigação por contrato (teto de reajuste).

6. Gatilhos de revisão (monitorar mensalmente)
   - custo anual do serviço > custo estimado de B + 20% por 2 trimestres seguidos
   - volume > 1,4x o previsto por 2 trimestres seguidos (ponto de virada D x B)
   - 2 incidentes de indisponibilidade do fornecedor com impacto em obrigação legal em 6 meses
   - fornecedor anuncia descontinuação ou mudança de residência de dados
   - capacidade passa a fazer parte do diferencial (ex.: documento vira produto vendável)
   Se qualquer um disparar: rodar nova comparação CTP em até 30 dias.
```

Pseudocódigo da fronteira do fornecedor:

```text
interface GeradorDeDocumento:
    gerar(modelo_id, dados) -> DocumentoGerado | ErroDeGeracao

class GeradorViaFornecedor implements GeradorDeDocumento:
    gerar(modelo_id, dados):
        requisicao = traduzir(modelo_id, dados)      # modelo do fornecedor fica só aqui
        resposta = cliente_fornecedor.enviar(requisicao)
        return para_dominio(resposta)                # erros do fornecedor viram erros do domínio

# Uma implementação real basta. A porta localiza o custo de troca neste adaptador,
# mas não promete troca: outro fornecedor pode exigir rever a porta e migrar os modelos.
# Com segundo provedor concreto, valide a porta com os dois e crie a suíte de contrato.
```

## Referências

**Livros**

- Vlad Khononov, *Learning Domain-Driven Design*, cap. 1 (análise de domínios de negócio) e apêndice de resumo de subdomínios — https://www.oreilly.com/library/view/learning-domain-driven-design/9781098100124/afterword01.html — embasa: mapeamento núcleo (construir), genérico (comprar ou adotar) e suporte (interno ou terceirizado) (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 ao acesso; regra confirmada pelas fontes abertas de Fowler e Spolsky, que sustentam construir o diferencial e comprar o utilitário).
- Frederick P. Brooks Jr., *The Mythical Man-Month* (edição de aniversário), cap. 16 "No Silver Bullet" e cap. 17 "'No Silver Bullet' Refired" — a seção "Buy versus build" foi lida no texto do ensaio de 1986 (ver Artigos) — embasa: produto de massa dilui o custo de desenvolvimento; adaptação do processo ao pacote.
- Simon Wardley, *Wardley Maps* (livre, publicado em capítulos pelo autor) — https://learnwardleymapping.com/introduction/ — embasa: cadeia de valor e quatro estágios de evolução (apenas a introdução foi aberta; os eixos e a decisão de construir, comprar ou terceirizar foram lidos no blog do autor, listado abaixo).
- Gregor Hohpe, *The Software Architect Elevator*; Will Larson, *An Elegant Puzzle* — (não abertos: citados por conhecimento consolidado; o conteúdo equivalente de Larson sobre construir × comprar foi lido no blog dele, listado abaixo; Hohpe não foi consultado e nenhuma regra deste texto depende dele).

**Artigos/papers**

- Frederick P. Brooks Jr., "No Silver Bullet: Essence and Accidents of Software Engineering" (1986) — https://worrydream.com/refs/Brooks-NoSilverBullet.pdf — embasa: seção "Buy versus build": mercado de massa de software como tendência de longo prazo, custo de desenvolvimento dividido entre usuários, adaptação de procedimentos aos pacotes.

**Blogs**

- Martin Fowler, "UtilityVsStrategicDichotomy" — https://martinfowler.com/bliki/UtilityVsStrategicDichotomy.html — embasa: dicotomia utilitário × estratégico, comprar o utilitário e adaptar o processo, construir o estratégico, raridade do estratégico, atividades mudam de tipo com o tempo.
- Joel Spolsky, "In Defense of Not-Invented-Here Syndrome" — https://www.joelonsoftware.com/2001/10/14/in-defense-of-not-invented-here-syndrome/ — embasa: construir o que é competência central, terceirizar o de apoio, exceção de equipe interna muito inferior ao mercado, posição minoritária de eliminar dependências.
- Will Larson, "Build vs. buy" — https://lethain.com/build-vs-buy/ — embasa: risco, valor e custo como fatores; custos operacionais e de evolução subestimados; qualidade não é booleana; ferramentas internas pioram sem investimento; modelo de custo como instrumento de negociação; gestão de fornecedores; orçamentos separados.
- Dan McKinley, "Choose Boring Technology" — https://boringtechnology.club/ — embasa: capacidade limitada de inovação, custo de manter tecnologia para sempre, preferir tecnologia madura fora do diferencial.
- Simon Wardley, "An introduction to Wardley (Value Chain) Mapping" — https://blog.gardeviance.org/2015/02/an-introduction-to-wardley-value-chain.html — embasa: evolução de incerto a commodity, não construir commodity, duplicação e personalização excessiva como erros típicos.

**Sites/guias de referência**

- Learn Wardley Mapping, introdução — https://learnwardleymapping.com/introduction/ — embasa: cadeia de valor e estágios de evolução (Genesis, Custom, Product, Commodity).
