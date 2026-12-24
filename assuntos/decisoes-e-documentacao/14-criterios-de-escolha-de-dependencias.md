---
assunto: decisoes-e-documentacao
topico: criterios-de-escolha-de-dependencias
resumo: "Critérios para admitir uma biblioteca, framework ou pacote de terceiros: custo permanente, sinais de saúde do projeto, estabilidade de interface, adequação, alternativas a depender, custo de saída e política de admissão."
quando_ler: "ao adicionar uma dependência nova, ao revisar um pedido de inclusão de pacote ou ao escrever a política de admissão de dependências do projeto"
relacionados: [decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias, decisoes-e-documentacao/16-licencas-de-codigo-aberto, decisoes-e-documentacao/17-construir-comprar-ou-adotar, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, seguranca-por-design, design-de-codigo]
---
# Critérios de escolha de dependências

## Conceitos

**Dependência** é qualquer código de terceiros que o sistema precisa para compilar, executar ou ser entregue: biblioteca, framework, pacote utilitário, ferramenta de build, imagem-base, runtime. Adotá-la é transferir parte do sistema para uma organização que não se controla, cujo calendário, prioridades e qualidade são externos.

**Dependência é custo permanente, não gratuito.** Importar é quase de graça no dia 1. O custo aparece depois: atualizações forçadas por falha de segurança, mudança de plataforma, quebra de compatibilidade, abandono, troca de licença. A decisão correta compara o custo total ao longo da vida do sistema com o custo de obter o mesmo resultado de outra forma.

**Modelo de custo.** O risco de uma dependência é a soma, sobre cada desfecho ruim possível, do custo do desfecho multiplicado pela probabilidade. Um protótipo descartável tolera quase tudo; um sistema de vida longa que trata dinheiro ou dados pessoais não. Os critérios abaixo pesam conforme o contexto, não são nota de corte universal.

**Superfície de ataque e peso.** Cada dependência acrescenta código que roda com os privilégios do sistema, tempo de build, tamanho de entrega e superfície de vulnerabilidades. O risco não é só do pacote direto.

**Dependência transitiva** é a que o pacote escolhido traz consigo. A falha de qualquer nó do grafo é tão danosa quanto a de uma dependência direta, e muitas vezes ninguém na equipe sabe que o nó existe. Estudos de ecossistemas grandes mostram que poucos mantenedores e poucos pacotes alcançam uma fração enorme do grafo, e que pacotes minúsculos retirados do ar já quebraram construções de projetos grandes.

**Sinais de saúde do projeto.** Indicadores observáveis de que o projeto continuará existindo e respondendo: cadência de versões e de commits, número e diversidade de mantenedores, governança e financiamento, tempo de resposta a defeitos e vulnerabilidades, testes, documentação, revisão de código. Nenhum sinal isolado decide; o conjunto indica a probabilidade de abandono ou de resposta tardia a uma falha crítica.

**Fator de ônibus (bus factor).** Número mínimo de pessoas cuja saída paralisaria o projeto. Valor 1 significa que o destino do pacote depende de uma pessoa. Grande parte da infraestrutura aberta é mantida por voluntários sem remuneração estável, o que torna a concentração e a exaustão riscos reais, não exceções.

**Estabilidade de interface e compatibilidade.** O contrato que o projeto promete manter entre versões: política de versionamento, prazo de depreciação, compatibilidade de código-fonte e de binário. O versionamento semântico (MAJOR.MINOR.PATCH, em que MAJOR sinaliza quebra, MINOR adiciona sem quebrar e PATCH corrige) é a convenção dominante, mas é uma estimativa humana com perda de informação: o que "quebra" depende de quem consome.

**Lei de Hyrum.** Com usuários suficientes, todo comportamento observável de uma interface passa a ser dependido por alguém, documentado ou não. Consequências para quem escolhe: (a) a promessa escrita de compatibilidade é só parte do risco; (b) quem consome comportamento não documentado está sujeito a quebra em qualquer versão; (c) quanto menor a parte da interface usada, menor a exposição.

**Adequação.** Relação entre o escopo necessário e o escopo oferecido. Trazer um framework inteiro para usar uma função multiplica superfície, transitivas e acoplamento sem retorno.

**Custo de saída.** Esforço para remover ou trocar a dependência. É definido na adoção, pela forma como o código a usa: espalhada pelo sistema, a saída é uma reescrita; atrás da fronteira do fornecedor, é a troca de um adaptador.

**Alternativas a depender.** (1) Usar o que a plataforma ou a biblioteca padrão já oferece. (2) Escrever o pouco necessário. (3) Copiar para o repositório o trecho necessário (vendoring parcial), preservando avisos de licença, e assumir sua manutenção. (4) Reimplementar após prototipar com a dependência. A fórmula conhecida: um pouco de cópia é melhor que uma pequena dependência.

**Preferir problemas de controle de versão a problemas de gestão de dependências.** O que está sob o mesmo controle de fonte e do mesmo ciclo de mudança é muito mais barato de manter do que o que muda sem coordenação. Esse é o motivo estrutural pelo qual dependências externas custam caro.

**Problema do diamante.** O sistema depende de A e B, ambas dependem de C, e exigem versões incompatíveis de C. Sem versão que satisfaça os dois, a atualização trava. Quanto mais dependências e mais transitivas, maior a chance.

**Escopo deste tópico.** Aqui está a decisão de admitir ou não. Ficam em outros tópicos: o processo de comparar tecnologias em geral ([13](./13-avaliacao-e-selecao-de-tecnologia.md)); atualização, monitoramento e fim de vida ([15](./15-ciclo-de-vida-e-atualizacao-de-dependencias.md)); análise detalhada de licenças ([16](./16-licencas-de-codigo-aberto.md)); construir ou comprar ([17](./17-construir-comprar-ou-adotar.md)); saída de fornecedor ([18](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md)). Integridade, assinatura, proveniência, inventário de componentes e gestão de vulnerabilidades pertencem a [seguranca-por-design](../seguranca-por-design/). Injeção de dependência e modularização pertencem a [design-de-codigo](../design-de-codigo/). Serviços externos em execução e APIs de terceiros pertencem a [integracao-e-legado](../integracao-e-legado/) e [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).

## Regras

1. **DEVE** tratar toda dependência nova como decisão com dono, justificativa e registro (ver [03](./03-registros-de-decisao-de-arquitetura.md)), não como efeito colateral de instalar um pacote. Porque: sem dono, ninguém atualiza, e a dependência vira passivo invisível.
2. **DEVE** responder por escrito, antes de adotar: que problema resolve, qual fração da funcionalidade será usada, qual a alternativa sem dependência, quem a mantém, qual a licença, quantas transitivas traz, como será removida. Porque: a maioria das adoções ruins nasce de resposta nunca formulada.
3. **DEVE** tratar a licença como critério eliminatório, verificada para a dependência e para as transitivas, antes de qualquer avaliação técnica (detalhes em [16](./16-licencas-de-codigo-aberto.md)). Porque: licença incompatível invalida o uso, por melhor que seja o código.
4. **DEVE** enumerar e inspecionar as dependências transitivas, não só a direta. Porque: o risco do grafo é a soma dos nós, e a falha de um nó desconhecido é igualmente destrutiva.
5. **DEVE** isolar tipos, erros e vocabulário da dependência atrás de uma **fronteira do fornecedor** (porta estreita própria e um adaptador): sempre, se for serviço remoto; quando o uso passar de um ponto, se for biblioteca de execução (framework que dita a estrutura do programa fica fora). Prometer **interface substituível** é outra decisão, reservada a segundo provedor concreto ou a dependência crítica com probabilidade de troca estimada e registrada (ver [integração e legado, 17](../integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores.md), regras 5 e 8). Porque: a fronteira reduz o custo de saída e impede que detalhes do pacote se espalhem; a neutralidade sem segundo uso é especulação.
6. **DEVE** escrever testes próprios sobre o comportamento da dependência de que o sistema realmente precisa (testes de caracterização) e mantê-los na suíte. Porque: detectam regressão em upgrade e revelam problemas de desempenho ou correção antes da adoção; um benchmark simples já evitou adoções ruins.
7. **DEVE** fixar a versão exata resolvida e registrar o hash do artefato (mecanismo de bloqueio do gerenciador), e atualizar de forma deliberada. Porque: resolução flutuante torna a construção não reprodutível. A política de atualização está em [15](./15-ciclo-de-vida-e-atualizacao-de-dependencias.md).
8. **DEVE** consultar a plataforma e a biblioteca padrão antes de procurar pacote externo. Porque: o que a plataforma já oferece tem o menor custo de manutenção e o maior horizonte de suporte.
9. **DEVERIA** avaliar sinais de saúde em conjunto, nunca isolados: atividade recente, mais de um mantenedor ativo, mantenedores de mais de uma organização, revisão de código obrigatória, política pública de segurança, tempo de resposta a defeitos, testes que passam, documentação do uso suportado. Porque: cada sinal isolado engana (projeto "pronto" sem commits recentes pode ser saudável; projeto com muitos commits pode ser instável).
10. **DEVERIA** ler a política de compatibilidade e o histórico de versões: frequência de quebras, uso de versão maior para quebra, prazo de depreciação, registro de mudanças. Porque: o custo de manter a dependência atualizada é proporcional à frequência de quebra.
11. **DEVERIA** preferir dependência com poucas transitivas, granularidade coerente e escopo próximo do necessário. Porque: cada nó acrescenta risco de segurança, de licença, de conflito de versão e de abandono.
12. **DEVERIA** copiar para o repositório (com licença e origem registradas) quando só uma fração pequena e estável for necessária, e reimplementar quando a dependência for crítica e o trecho útil for pequeno. Porque: pouco código próprio e conhecido custa menos que um pacote inteiro e suas transitivas.
13. **DEVERIA** aplicar critérios mais rígidos a dependências de execução do que às de desenvolvimento, e mais rígidos às que tratam entrada não confiável, autenticação, criptografia ou dados sensíveis. Porque: o dano de uma falha cresce com o privilégio e a exposição.
14. **DEVERIA** definir um limite de adoção por critério objetivo (por exemplo, número máximo de transitivas novas, lista de licenças permitidas, exigência de mais de um mantenedor) e uma via de exceção justificada. Porque: critério sem limite é opinião, e opinião não escala em revisão.
15. **DEVERIA** revisar periodicamente a lista de dependências para remover as não usadas e reavaliar as que ficaram sem atividade. Porque: a dependência esquecida acumula risco sem gerar valor.
16. **EVITAR** adicionar dependência para economizar poucas linhas de código simples e estável. Porque: o custo de manutenção e de superfície supera a economia.
17. **EVITAR** depender de comportamento não documentado, de módulos internos ou de detalhes de implementação do pacote. Porque: a promessa de compatibilidade não cobre esse uso, e a quebra chega sem aviso.
18. **EVITAR** adotar versões pré-lançamento, de desenvolvimento inicial (major zero) ou de ramos não liberados em código de produção. Porque: o contrato diz que a interface pode mudar a qualquer momento.
19. **EVITAR** escolher por popularidade isolada, por conter a palavra "padrão" no nome ou por já estar instalada na máquina de alguém. Porque: popularidade mede exposição, não manutenção nem adequação; ela ajuda (bugs aparecem cedo, mantenedores surgem), mas não substitui os demais sinais.
20. **EVITAR** dependência cuja manutenção seja de uma só pessoa, sem política de segurança e sem testes, em caminho crítico. Porque: um único ponto de falha humano; se for inevitável, exigir isolamento e plano de saída escrito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A licença é incompatível com a distribuição do produto | Eliminar a opção, sem avaliar o resto | Seguir a avaliação |
| A plataforma ou biblioteca padrão resolve o problema com esforço comparável | Usar a plataforma | Avaliar pacote externo |
| O necessário é pequeno, estável e bem definido (dezenas de linhas) | Escrever o código próprio, com testes | Avaliar dependência |
| Só um trecho pequeno e estável de um pacote grande é necessário, e a licença permite | Copiar o trecho com aviso de licença e origem registrada, e assumir a manutenção | Depender do pacote, com fronteira do fornecedor se usado em mais de um ponto |
| O domínio é complexo e de alto risco (criptografia, análise de formatos complexos, protocolos, datas e fusos) | Depender de implementação madura e amplamente revisada; não escrever o próprio | Considerar código próprio se o escopo for mínimo |
| O projeto candidato tem um único mantenedor, sem atividade recente e sem política de segurança | Rejeitar, ou adotar só com isolamento e plano de saída escritos | Seguir avaliação de saúde |
| O pacote traz muitas transitivas novas para uma função pequena | Preferir alternativa mais enxuta, copiar o trecho ou escrever o próprio | Aceitar, registrando a lista de transitivas |
| Biblioteca usada em um único ponto | Usar diretamente, com ponto de uso único e comentado | Fronteira do fornecedor |
| Serviço remoto, ou biblioteca usada em muitos pontos (persistência, mensageria, registro de logs) | Fronteira do fornecedor, expressa em termos do domínio, com um adaptador | Mesmo assim, evitar vazar tipos do pacote na interface pública |
| Há segundo provedor concreto, ou dependência crítica com probabilidade de troca registrada | Interface substituível, com suíte de contrato validada com dois provedores | Fronteira do fornecedor, sem promessa de troca |
| A dependência é só de desenvolvimento (teste, formatação, análise estática) e não entra no artefato entregue | Critério mais leve de saúde; manter a licença e a segurança da cadeia de build sob controle | Aplicar critério completo |
| A dependência é de plataforma (sistema operacional, runtime, banco, imagem-base, compilador) | Avaliar ciclo de suporte, calendário de fim de vida e política de correções; decidir como tecnologia (ver [13](./13-avaliacao-e-selecao-de-tecnologia.md)) | Tratar como dependência comum |
| Duas opções empatam em saúde e adequação | Escolher a de menor superfície (menos transitivas, menos escopo) e a de saída mais barata | Registrar a decisão e a revisão futura |
| O projeto é de vida curta e descartável | Critério mais leve, com licença e vulnerabilidades conhecidas ainda checadas | Aplicar critério completo |
| O candidato é crítico para o produto e de baixa substituibilidade | Exigir testes próprios, plano de saída escrito e revisão do ADR por período fixo | Seguir o caminho comum |
| A dependência é mantida pela própria organização ou parceiro interno | Tratar como contrato entre equipes (compatibilidade, versão, suporte) | Seguir o caminho de terceiros |

> Nota (posição minoritária): a visão de "viver na versão mais recente" (live at head) defende sempre usar a versão mais nova, com testes dos consumidores executados a cada mudança do provedor, em vez de fixar versões. Funciona bem onde há grande infraestrutura de testes e controle sobre os dois lados; a posição dominante para a maioria das equipes é fixar versão, atualizar de forma deliberada e frequente, e confiar nos testes próprios.

> Nota (posição minoritária): parte da comunidade considera a política "copie em vez de depender" excessiva, porque a cópia congela correções de segurança e desvia a manutenção para a equipe. A posição dominante a aceita só para trechos pequenos e estáveis, com origem e licença registradas, justamente para manter a responsabilidade visível.

## Checklist

**Ao planejar**

- [ ] O problema está descrito, e o escopo necessário, delimitado (que funções serão usadas).
- [ ] Verificado se a plataforma, a biblioteca padrão ou uma dependência já aceita resolve.
- [ ] Estimado o esforço de escrever o próprio código ou de copiar o trecho necessário.
- [ ] Licença verificada (direta e transitivas) contra a lista permitida do projeto.
- [ ] Lista de dependências transitivas obtida e inspecionada (quantidade, licenças, mantenedores).
- [ ] Sinais de saúde coletados: última versão, cadência, commits recentes, mantenedores ativos e organizações, issues abertas e idade, tempo de resposta a falhas, política de segurança, revisão de código.
- [ ] Política de compatibilidade lida: versionamento, depreciação, histórico de quebras.
- [ ] Testes do projeto existem, rodam e passam; testes próprios de caracterização escritos.
- [ ] Definido se a dependência é de execução, de desenvolvimento ou de plataforma, e o critério correspondente aplicado.
- [ ] Definida a fronteira: fronteira do fornecedor, interface substituível, ponto de uso único ou uso direto, com justificativa.
- [ ] Definido o dono da dependência e o plano de saída (o que trocar, quanto custa, alternativa conhecida).
- [ ] Decisão registrada, com alternativas rejeitadas e gatilho de reavaliação.

**Ao revisar**

- [ ] Toda dependência nova no diff tem justificativa, dono e registro de decisão.
- [ ] O arquivo de bloqueio mudou só com as dependências esperadas; nenhuma transitiva inesperada entrou.
- [ ] Nenhuma dependência é usada apenas para uma função trivial.
- [ ] Os tipos e erros do pacote não vazam por interfaces públicas do sistema.
- [ ] Não há uso de API interna, não documentada ou marcada como experimental.
- [ ] Dependências de desenvolvimento não entram no artefato de produção.
- [ ] Dependências sem uso foram removidas.
- [ ] Mantenedor único ou projeto sem atividade tem exceção justificada e plano de saída.
- [ ] Versões fixadas e artefatos verificáveis por hash; nenhuma versão flutuante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pacote instalado "só para testar" e nunca mais revisado | Exigir registro de decisão na primeira aparição no arquivo de dependências; revisão trimestral da lista |
| Dependência inteira para uma função de poucas linhas | Escrever ou copiar o trecho, com teste |
| Escolha por número de estrelas ou downloads | Avaliar o conjunto de sinais de saúde e a adequação |
| Tipos e exceções do pacote em toda a base de código | Introduzir a fronteira do fornecedor (porta e adaptador); migrar usos gradualmente |
| Várias bibliotecas diferentes para o mesmo fim | Escolher uma, registrar a decisão e migrar as demais |
| Versões flutuantes ("a mais recente") em produção | Fixar a versão e o hash; atualizar de forma deliberada |
| Pacote de um mantenedor, sem commits há anos, em caminho crítico | Plano de saída, fork mantido pela organização ou substituição |
| Número de transitivas desconhecido | Gerar o grafo a cada mudança e impor limite ou exceção justificada |
| Dependência de comportamento não documentado | Substituir por API suportada ou cobrir com teste de caracterização e isolar |
| Mesma exigência para dependência de teste e de execução, ou nenhuma exigência para nenhuma | Critérios por categoria, com rigor proporcional ao privilégio e à exposição |
| Copiar código sem registrar origem, versão e licença | Registrar origem, versão, licença e quem mantém; incluir aviso exigido |
| Adotar framework inteiro para uso de uma pequena parte | Usar componente menor ou escrever o necessário |
| Dependência herdada de um desenvolvedor que saiu, sem dono | Atribuir dono; reavaliar; remover se não houver valor |
| Reescrever do zero algo complexo e crítico (criptografia, formatos) por aversão a depender | Usar implementação madura e revisada, encapsulada |
| Política de admissão existe mas só no papel; ninguém a executa | Automatizar verificações (licença, quantidade de transitivas, sinais) na revisão e no pipeline |

## Exemplo agnóstico

Formulário de admissão de dependência (modelo de registro de decisão, resumido), seguido de verificação automática no pipeline.

```text
PEDIDO DE ADMISSÃO
  nome: <pacote>            versão: <x.y.z>           categoria: execução | desenvolvimento | plataforma
  problema resolvido: <1 frase>
  escopo usado: <funções> de <total>
  alternativas consideradas: plataforma | código próprio | cópia de trecho | outro pacote
  custo de escrever o próprio: <estimativa em dias>
  licença: <id>  compatível com a lista permitida: sim/não   (se não: encerrar aqui)
  transitivas novas: <N> (lista anexa)   licenças das transitivas: ok/não
  saúde:
    última versão: <data>        commits nos últimos 90 dias: <N>
    mantenedores ativos: <N>     organizações distintas: <N>
    tempo médio de resposta a falhas: <dias>    política de segurança pública: sim/não
    revisão de código obrigatória: sim/não      testes passam: sim/não
  compatibilidade:
    versionamento: semântico | outro    quebras nos últimos 24 meses: <N>
    prazo de depreciação: <meses>
  fronteira: do fornecedor | interface substituível | ponto único | uso direto     (justificar)
  dono: <equipe>   custo de saída: baixo | médio | alto   plano: <1 frase>
  gatilho de reavaliação: <condição, por exemplo, sem versão em 12 meses>
  decisão: aprovar | aprovar com exceção | rejeitar     data: <AAAA-MM-DD>

VERIFICAÇÃO NO PIPELINE (a cada mudança no arquivo de dependências)
  para cada dependência nova (direta ou transitiva):
      se licença não está em LISTA_PERMITIDA        -> falhar
      se não consta em REGISTRO_DE_DECISOES (direta) -> falhar
  se transitivas_novas > LIMITE                      -> exigir exceção justificada
  se versão não está fixada ou sem hash              -> falhar
  para cada dependência sem uso no código            -> avisar para remover

FRONTEIRA (adaptador próprio)
  interface Armazenamento { gravar(chave, valor); ler(chave) -> valor | ausente }
  classe AdaptadorPacoteX implements Armazenamento
      // único arquivo que importa o pacote; tipos e erros do pacote são convertidos aqui
  o domínio só conhece Armazenamento
  teste de contrato: roda a mesma suíte contra AdaptadorPacoteX e contra uma versão em memória
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 21 "Dependency Management" — https://abseil.io/resources/swe-book/html/ch21.html — embasa: dependência como custo permanente, critérios para importar, promessas de compatibilidade, problema do diamante, limites do versionamento semântico, preferir problemas de controle de fonte.
- Nadia Eghbal, *Working in Public: The Making and Maintenance of Open Source Software*; Karl Fogel, *Producing Open Source Software* (não abertos: citados por conhecimento consolidado, nos capítulos sobre manutenção e governança de projetos abertos) — embasa apenas o contexto de mantenedores e governança, já confirmado pelas fontes abertas abaixo; nenhuma regra depende só deles.

**Artigos/papers**

- Russ Cox, "Surviving Software Dependencies" (ACM Queue / CACM, 2019; versão no blog) — https://research.swtch.com/deps — embasa: inspeção antes de depender, testes próprios, abstração, isolamento, copiar ou reimplementar, atualização e monitoramento, custo de transitivas.
- Nadia Eghbal, "Roads and Bridges: The Unseen Labor Behind Our Digital Infrastructure" (Ford Foundation, 2016) — https://www.fordfoundation.org/learning/library/research-reports/roads-and-bridges-the-unseen-labor-behind-our-digital-infrastructure/ — embasa: manutenção por voluntários, financiamento insuficiente, risco de concentração de mantenedores.
- Markus Zimmermann, Cristian-Alexandru Staicu, Cam Tenny, Michael Pradel, "Small World with High Risks: A Study of Security Threats in the npm Ecosystem" (USENIX Security 2019) — https://www.usenix.org/system/files/sec19-zimmermann.pdf — embasa: poucos mantenedores e pacotes com alcance enorme no grafo, alto número de transitivas, micropacotes (lido por extração local de trechos do PDF, não integralmente).

**Blogs**

- Russ Cox, "Our Software Dependency Problem" e o provérbio "a little copying is better than a little dependency" são tratados no artigo acima (mesma URL aberta: https://research.swtch.com/deps) — embasa: copiar trecho pequeno em vez de depender.

**Sites/guias de referência**

- Versionamento Semântico 2.0.0 — https://semver.org — embasa: significado de MAJOR/MINOR/PATCH, major zero, pré-lançamento, depreciação, imutabilidade de versão publicada.
- OpenSSF Scorecard, documentação das checagens — https://raw.githubusercontent.com/ossf/scorecard/main/docs/checks.md — embasa: sinais objetivos de saúde (manutenção, diversidade de contribuidores, revisão de código, política de segurança, vulnerabilidades abertas, licença, fixação de dependências).
- Lei de Hyrum — https://www.hyrumslaw.com — embasa: interface implícita e risco de depender de comportamento não documentado.
