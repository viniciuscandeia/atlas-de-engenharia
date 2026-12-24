---
assunto: decisoes-e-documentacao
topico: licencas-de-codigo-aberto
resumo: "Como usar e publicar código aberto sem risco jurídico: famílias de licenças, gatilhos de obrigação (distribuição, ligação, rede), compatibilidade, patentes, fonte disponível, política e automação de conformidade, escolha de licença e acordos de contribuição."
quando_ler: "ao adicionar uma dependência, ao combinar componentes com licenças diferentes, ao distribuir ou oferecer como serviço um produto com código de terceiros, ao publicar um projeto ou ao reagir à mudança de licença de uma dependência"
relacionados: [decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias, decisoes-e-documentacao/17-construir-comprar-ou-adotar, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida, seguranca-por-design, ciclo-de-vida-dos-dados]
---
# Licenças de código aberto

> Este tópico dá o modelo mental e as regras de engenharia. Não é aconselhamento jurídico: interpretação de uma licença em um caso concreto, em uma jurisdição, é decisão do jurídico. O tópico indica quando acioná-lo.

## Conceitos

**Direito autoral e licença.** Software é obra protegida por direito autoral (no Brasil, a Lei 9.609/1998 o protege como obra literária, sem exigir registro, por 50 anos contados de 1º de janeiro do ano seguinte à publicação). Sem permissão do titular, copiar, modificar e distribuir é infração. Uma **licença** é a permissão concedida pelo titular, quase sempre **condicionada**: você pode fazer X desde que cumpra Y. Descumprir a condição encerra a permissão e transforma o uso em infração. Código publicado **sem licença** não é livre: nenhuma permissão foi dada, e o uso além do que a lei autoriza exige contato com o titular.

**Titularidade.** Em regra, programa criado no vínculo de trabalho e ligado às atividades do cargo pertence ao empregador (Lei 9.609, art. 4º). Quem contribui para um projeto aberto precisa ter esse direito de contribuir; por isso existem os acordos de contribuição.

**Código aberto e software livre.** *Código aberto* é o que satisfaz a Definição de Código Aberto (dez critérios): redistribuição livre, código-fonte acessível, obras derivadas permitidas, integridade do autor (pode exigir outro nome para versões modificadas), sem discriminação de pessoas ou grupos, sem discriminação de campo de uso, licença que se aplica a todos os receptores sem assinatura adicional, independência do pacote de origem, sem restrição a outros programas distribuídos junto e neutralidade tecnológica. *Software livre* é conceito paralelo, definido por quatro liberdades (executar, estudar e modificar, redistribuir, redistribuir versões modificadas). Na prática, as licenças aprovadas por uma definição quase sempre são aprovadas pela outra. A distinção importa para o discurso, não para a conformidade do dia a dia.

**Famílias de licenças.**

| Família | Ideia | Obrigações típicas | Exemplos |
|---|---|---|---|
| Domínio público e equivalentes | Titular abdica ou concede tudo sem condição | Nenhuma (verifique a cláusula de patente: algumas excluem) | dedicação ao domínio público, licenças ultra-permissivas |
| Permissiva | Faça quase tudo, inclusive fechar o código derivado | Manter aviso de direitos autorais e texto da licença; algumas têm arquivo de avisos e concessão de patente | MIT, BSD de 2 e 3 cláusulas, ISC, Apache-2.0 |
| Copyleft fraco (por arquivo ou por biblioteca) | Modificações **do componente** continuam abertas; o resto da aplicação pode ter outra licença | Disponibilizar o fonte das modificações do componente; para biblioteca, permitir que o usuário a substitua ou religue | MPL-2.0 (por arquivo), LGPL (por biblioteca), EPL |
| Copyleft forte | A obra derivada **como um todo** deve ser distribuída sob a mesma licença | Entregar fonte completo da obra combinada sob a mesma licença, mensagens de aviso, instruções de instalação (GPLv3) | GPL-2.0, GPL-3.0 |
| Copyleft de rede | Como copyleft forte, e **oferecer a modificação como serviço em rede** também dispara a obrigação | Oferecer o fonte da versão modificada a quem interage com ela pela rede | AGPL-3.0 |
| Fonte disponível (não é código aberto) | Código legível, mas com restrição de campo de uso, de concorrência ou de uso comercial | Variam; costumam proibir oferecer o software como serviço concorrente | `BUSL-1.1`, `SSPL-1.0`, licenças com cláusula de "não comercial", licenças funcionais com prazo |

**Obrigações recorrentes.**

- **Atribuição e preservação de avisos**: manter direitos autorais, texto da licença e arquivo de avisos nas cópias e nos binários distribuídos.
- **Disponibilização do fonte**: copyleft exige oferecer o código-fonte correspondente a quem recebeu o binário.
- **Mesma licença na obra derivada**: o núcleo do copyleft (reciprocidade).
- **Concessão de patente**: licenças modernas (Apache-2.0, GPL-3.0, MPL-2.0) concedem expressamente as patentes do contribuidor que a contribuição necessariamente infringe. Licenças clássicas curtas (MIT, BSD) são silenciosas, e se há concessão implícita é questão não resolvida em tribunal.
- **Retaliação de patente (terminação defensiva)**: quem processa alguém por patente envolvendo a obra perde as licenças de patente concedidas. Efeito: paz de patentes entre usuários.

**O que dispara a obrigação.** A pergunta central é **qual ato concreto o licenciado pratica**:

| Ato | Permissiva | Copyleft fraco | Copyleft forte | Copyleft de rede |
|---|---|---|---|---|
| Uso interno sem distribuir | sem obrigação | sem obrigação | sem obrigação, mesmo modificado | sem obrigação se ninguém externo interage |
| Distribuir binário a terceiros (cliente, parceiro, dispositivo, imagem de contêiner) | atribuição | atribuição, fonte do componente | fonte do todo sob a licença | idem forte |
| Modificar e só rodar em servidor próprio, usuários externos acessam pela rede | sem obrigação | sem obrigação | sem obrigação (o "buraco do SaaS") | **oferecer fonte da versão modificada** |
| Ligar biblioteca ao próprio serviço, sem alterá-la, e só rodar em servidor próprio | sem obrigação | sem obrigação | sem obrigação | tratar o serviço inteiro como versão modificada (ver nota abaixo) |
| Código servido ao navegador do usuário (por exemplo, script) | atribuição | conforme a licença | é distribuição: fonte a quem recebe | idem |
| Interagir com o componente por processo separado, soquete, linha de comando | sem relação | sem relação | em geral programas separados | em geral programas separados |

O texto da GPL-3.0 e o da AGPL-3.0 definem que a mera interação com o usuário por rede, sem transferir cópia, não é distribuição (seção 0), e permitem executar sem condições a obra que não se distribui (seção 2). A AGPL-3.0 acrescenta a obrigação de rede para quem **modifica** o programa (seção 13), e define modificar como copiar ou adaptar a obra, no todo ou em parte, de forma que exija permissão autoral. O texto não menciona a biblioteca apenas ligada. A linha da tabela é a leitura cautelosa, coerente com a posição dominante sobre ligação descrita a seguir; afastá-la exige parecer jurídico.

**Ligação e obra derivada.** O texto da GPL e a posição do seu autor tratam ligação estática e dinâmica da mesma forma: módulos no mesmo executável ou no mesmo espaço de endereçamento formam um programa, logo uma obra combinada. Comunicação por pipe, soquete ou argumentos de linha de comando sugere programas separados, salvo troca de estruturas de dados internas complexas. Plugins que compartilham estruturas na mesma memória tendem a formar uma só obra; plugins por processo separado e protocolo simples tendem a ser separados. É a posição dominante, mas **não é consenso nem jurisprudência uniforme**.

> Nota (posição minoritária): parte dos advogados (por exemplo, Lawrence Rosen) sustenta que a análise de obra derivada no direito autoral não depende do mecanismo de ligação, e sim de a obra ser baseada na outra; ligar dois programas independentes seria, no máximo, uma obra coletiva. Para o arquiteto a consequência prática é a mesma: **trate ligação com componente copyleft forte, em produto distribuído, como gatilho**, e só adote a leitura restritiva com parecer jurídico. A divergência existe porque o assunto ainda é pouco testado em tribunal.

**Agregação.** Programas independentes distribuídos juntos na mesma mídia (uma imagem com vários pacotes) são agregado, não obra única, desde que a combinação não impeça os direitos que cada licença dá. Empacotar um componente copyleft ao lado do seu produto, sem ligá-lo a ele, é em regra agregação. Mesmo assim, o fonte do componente copyleft e o texto da licença devem acompanhar a distribuição.

**Compatibilidade.** Duas licenças são compatíveis quando é possível distribuir a combinação cumprindo as duas ao mesmo tempo. Regra geral: o resultado é distribuído sob a licença **mais restritiva** das envolvidas, desde que as demais a permitam. Permissivas combinam com quase tudo. Copyleft forte combina com permissivas (o todo vira copyleft forte), mas **dois copyleft fortes diferentes costumam ser incompatíveis entre si**. A compatibilidade tem sentido: o código da licença menos restritiva entra na obra da mais restritiva, e não o contrário. Casos conhecidos: código Apache-2.0 entra em obra GPLv3, mas código GPLv3 não entra em projeto que precisa sair sob Apache-2.0; Apache-2.0 não é compatível com GPLv2 (patente e indenização); LGPL permite ligar com código de outra licença; MPL-2.0 permite combinar com GPL e AGPL por cláusula própria, salvo marcação de incompatibilidade; AGPL-3.0 e GPL-3.0 podem ser ligadas em um mesmo projeto. A cláusula de propaganda da BSD original é incompatível com GPL. Excepções à licença (permissões adicionais) existem e só quem detém o direito autoral pode concedê-las.

**Fonte disponível não é código aberto.** Licenças com restrição de campo de uso (por exemplo, proibir oferta como serviço concorrente, proibir uso comercial) violam o critério de não discriminação de campo de uso. Quem as publica pode chamá-las de "fonte disponível", não de "código aberto". Consequência para dependências: elas **não dão as garantias que seu modelo de negócio presumia** (poder usar em qualquer campo, forkar, redistribuir). Organizações de referência as tratam como proibidas para inclusão em seus produtos. Algumas fixam uma data de mudança por versão e então se convertem em outra licença (na `BUSL-1.1`, no máximo quatro anos após a publicação da versão). As demais, como a `SSPL-1.0`, não têm conversão. Confira a cláusula de cada versão; até a conversão, trate como proprietária.

**Licenciamento duplo e mudança de licença.** O titular único do código pode oferecer a mesma obra sob duas licenças (por exemplo, copyleft forte para a comunidade e comercial para quem não quer reciprocidade). Também pode **relicenciar versões futuras**. O que já foi publicado sob licença aberta continua licenciado para quem o recebeu naquela versão; a mudança vale para versões novas. Isso permite fork da última versão aberta, mas o fork perde o mantenedor original. A mudança também ocorre no sentido inverso: um projeto de fonte disponível pode acrescentar uma opção aberta, por exemplo de copyleft de rede, só para as versões novas. Por isso a licença é atributo da versão, não do projeto.

**Acordos de contribuição.** Dois modelos dominantes: o **acordo de licença de contribuidor** (documento assinado que concede ao projeto direitos amplos, inclusive o de relicenciar) e o **certificado de origem do desenvolvedor** (declaração curta, aceita por assinatura em cada commit, de que o contribuidor tem o direito de enviar o código sob a licença do projeto, sem transferência de direitos). O primeiro dá ao projeto flexibilidade de relicenciar; o segundo é mais leve e preserva a titularidade distribuída. O efeito depende da licença de entrada. Em projeto **copyleft** sem acordo, relicenciar exige o consentimento de todos os autores. Em projeto **permissivo**, o mantenedor pode publicar versões futuras sob outros termos sem esse consentimento, desde que preserve os avisos do código antigo. Para quem depende do projeto, a ausência de acordo não protege contra mudança de licença: o sinal de risco é o controle por uma única empresa com modelo comercial.

**Conteúdo que não é código.** Documentação, dados, imagens e modelos têm licenças próprias. Licenças de conteúdo criativo (atribuição, compartilhamento pela mesma licença, sem derivações, sem uso comercial) **não devem ser usadas para software**: não tratam de código-fonte nem de patente. Para dados e modelos, a licença de código não basta: confira se cobre pesos, dados de treino e saídas, e se há restrições de uso.

## Regras

1. **DEVE** tratar toda dependência como objeto com licença conhecida antes de entrar no repositório. Porque: sem licença não há permissão; o risco é jurídico, não técnico.
2. **DEVE** registrar a licença por identificador padronizado (identificadores SPDX) e usar expressões padronizadas quando houver mais de uma (`OU`, `E`, `COM exceção`). Porque: nomes livres ("BSD", "GPL") são ambíguos e impedem automação. A sigla informal também engana: `BSL-1.0` é a Boost Software License, permissiva; a Business Source License é `BUSL-1.1`.
3. **DEVE** manter uma política escrita de licenças em três faixas: **permitidas** (permissivas, domínio público), **condicionais** (copyleft fraco, com regras de uso) e **proibidas** (copyleft forte em produto distribuído; copyleft de rede em produto distribuído ou ligado a produto ofertado como serviço; fonte disponível; sem licença; não comercial). Licença fora das listas é recusada por padrão. Porque: decisão caso a caso não escala e vira inconsistente, e lista só de proibições deixa passar o que ninguém previu.
4. **DEVE** manter um inventário de componentes e licenças, incluindo dependências transitivas, imagens de contêiner, bibliotecas de front-end empacotadas e binários embutidos. Porque: a obrigação nasce do que é efetivamente distribuído, não do que o manifesto declara.
5. **DEVE** gerar, a cada release distribuído, o arquivo de avisos com textos de licença e direitos autorais de todo componente de terceiros incluído. Porque: atribuição é obrigação de quase todas as licenças, inclusive as permissivas.
6. **DEVE** bloquear no pipeline a entrada de dependência com licença proibida, não listada, desconhecida ou sem licença, com exceção justificada e registrada. Porque: verificar só em auditoria descobre tarde, quando remover custa caro.
7. **DEVE** decidir, por modelo de entrega, quais famílias são seguras: aplicação interna, SaaS, software distribuído ao cliente, dispositivo embarcado, biblioteca publicada. Porque: o gatilho muda com a forma de uso (ver tabela de gatilhos).
8. **DEVE** acionar o jurídico quando: licença não listada na política, intenção de ligar componente copyleft forte a código próprio distribuído, relicenciar código com contribuições externas, conteúdo com licença incerta, mudança de licença de dependência crítica. Porque: interpretação de obra derivada e de compatibilidade é decisão jurídica.
9. **DEVE** exigir licença explícita em todo repositório que você publica, com arquivo de licença na raiz e identificador em cada arquivo-fonte ou em metadados padronizados. Porque: sem licença ninguém pode usar legalmente, e ferramentas não identificam o projeto.
10. **DEVE** escolher a licença **antes** de aceitar a primeira contribuição externa. Porque: em projeto copyleft sem acordo de contribuidor, mudar depois exige consentimento de todos os autores; mesmo em projeto permissivo, os termos e avisos das contribuições antigas continuam valendo.
11. **DEVE** tratar licença de dependência como decisão arquitetural registrada (ADR) quando a escolha é condicional, com a licença, o modo de uso e a condição de reavaliação. Porque: a mesma biblioteca pode ser aceitável como processo separado e inaceitável embutida; o registro evita erosão da decisão. Ver [Registros de decisão de arquitetura](./03-registros-de-decisao-de-arquitetura.md).
12. **DEVERIA** preferir licença permissiva com concessão explícita de patente para código que você quer ver adotado amplamente por empresas. Porque: remove incerteza de patente e dispensa análise de ligação.
13. **DEVERIA** escolher copyleft forte (ou de rede) ao publicar quando o objetivo é impedir que terceiros fechem o código e a adoção por empresas é secundária. Porque: reciprocidade protege a comunidade; o custo é menos adoção corporativa.
14. **DEVERIA** isolar componentes copyleft forte que precisam existir em um produto distribuído como **processo separado** com interface simples (linha de comando, protocolo de rede), nunca ligados ao código próprio, e com parecer jurídico. Porque: reduz o risco de obra combinada, embora não o elimine.
15. **DEVERIA** usar assinatura de origem por commit (certificado de origem) como padrão em projetos que você publica, e acordo de contribuidor só quando precisa de poder de relicenciar. Porque: o primeiro tem fricção baixa; o segundo é necessário para licenciamento duplo.
16. **DEVERIA** monitorar mudanças de licença nas dependências diretas, comparando a expressão de licença de cada versão (alerta em atualização), fixar versões e reavaliar as exceções a cada versão maior. Porque: mudança de licença costuma valer só para versões novas, e a última versão aberta é o ponto de fork.
17. **EVITAR** usar código copiado de fórum, gist ou resposta de pergunta sem licença clara. Porque: pode estar sob licença incompatível e não deixa rastro no inventário.
18. **EVITAR** copiar "só uma função" ou um arquivo de projeto copyleft para código próprio. Porque: trecho copiado herda a licença do arquivo.
19. **EVITAR** chamar de "código aberto" um projeto sob licença de fonte disponível. Porque: induz usuários a erro e viola o uso do termo.
20. **EVITAR** licenças customizadas ("MIT com uma cláusula nossa") sem jurídico. Porque: perdem a compatibilidade conhecida e a automação; uma cláusula adicional muda a família.
21. **EVITAR** licença de conteúdo criativo em código-fonte, e licença de código em dados ou modelos sem verificar o que cobre. Porque: o escopo legal é outro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dependência com licença permissiva, uso em qualquer modelo de entrega | Aceitar; garantir atribuição no arquivo de avisos | Ver linhas abaixo |
| Dependência sem licença identificável | Bloquear; pedir ao mantenedor que adicione licença, ou trocar | Se for crítica, acionar jurídico |
| Dependência copyleft forte e produto é aplicação interna, nunca distribuída | Aceitar com registro; revisar se o modelo de entrega mudar | Ver próxima linha |
| Dependência copyleft forte em serviço que roda só em servidor próprio (SaaS) | Aceitar com registro, verificando que nada dela vai ao navegador, a aplicativo cliente ou a imagem entregue a terceiros | Tratar como distribuído (próxima linha) |
| Dependência copyleft forte e produto é distribuído ao cliente ou embarcado | Evitar; trocar por alternativa permissiva ou isolar em processo separado com parecer | Se obrigatória, aceitar licenciar o todo sob a mesma licença |
| Dependência copyleft de rede e produto é SaaS ou ferramenta acessada pela rede | Tratar como proibida se você a modifica ou a liga ao seu código; sem modificar e só usando como serviço separado, em geral é aceitável, com parecer | Aceitar só se publicar o fonte da versão modificada for aceitável |
| Dependência copyleft fraco | Aceitar se você pode cumprir: manter arquivos do componente separados e abertos, permitir substituição da biblioteca | Se modifica o componente, publicar as modificações |
| Dependência sob fonte disponível | Tratar como proprietária; avaliar como fornecedor (ver [18](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md)) | Preferir alternativa aberta |
| Combinação de dois copyleft fortes com licenças diferentes | Verificar compatibilidade explícita; se não houver, não combinar no mesmo binário | Separar em programas independentes |
| Dependência com licença dupla | Escolher a que melhor serve ao seu modelo de entrega e **registrar a escolha** | Se uma exige pagamento, tratar como compra |
| Dependência muda de licença para uma proibida | Fixar a última versão aberta; avaliar fork mantido por comunidade; planejar migração | Se a nova licença é aceitável pela política, atualizar e registrar |
| Mantenedor adiciona licença ao projeto tarde | Verificar a versão exata que você usa: a licença de cada versão é a da época | Registrar a data |
| Publicar projeto e quer máxima adoção | Licença permissiva com patente explícita | Se prefere reciprocidade, copyleft |
| Publicar projeto e quer impedir que provedores de nuvem ofereçam o produto sem devolver | Copyleft de rede (continua código aberto) | Fonte disponível, mas assumindo o custo de não ser código aberto |
| Publicar biblioteca que quer que aplicações proprietárias usem, mas que melhorias voltem | Copyleft fraco | Permissiva |
| Publicar projeto com contribuidores externos e pretende relicenciar no futuro | Acordo de contribuidor desde o início | Certificado de origem |
| Publicar documentação ou dados | Licença de conteúdo criativo (atribuição, ou domínio público) | Mesma licença do código quando for parte do repositório e houver razão |

> Nota (posição minoritária): parte da indústria prefere o copyleft de rede por proteger a comunidade contra provedores de serviço, e considera suficiente excluir a oferta modificada em rede por política. A posição dominante em organizações de infraestrutura é proibir o copyleft de rede por padrão em produtos distribuídos e ofertados como serviço, e liberar exceções por parecer, por causa do custo da dúvida.

## Checklist

**Ao planejar**

- [ ] Definir como o produto é entregue (interno, SaaS, distribuído, embarcado, biblioteca publicada) e quais famílias são seguras para cada modo.
- [ ] Existe política escrita com faixas permitida, condicional e proibida, aprovada pelo jurídico.
- [ ] Existe dono do processo de conformidade e caminho de exceção.
- [ ] Definir a licença do projeto a publicar e o mecanismo de contribuição antes da primeira contribuição externa.
- [ ] Considerar dados, modelos e documentação com licenças próprias.
- [ ] Prever a coleta de avisos e atribuição no processo de release.

**Ao revisar**

- [ ] Cada dependência nova tem licença identificada por identificador padronizado, inclusive as transitivas.
- [ ] A licença cabe na política para o modo de entrega do produto.
- [ ] Copyleft forte ou de rede: há parecer ou ADR com modo de uso (processo separado, interno) registrado.
- [ ] Verificar compatibilidade entre as licenças dos componentes que são ligados no mesmo binário.
- [ ] O arquivo de avisos e os textos de licença estão no artefato distribuído (pacote, imagem, instalador, página "sobre").
- [ ] Código copiado (de fórum, de outro repositório) tem origem e licença registradas.
- [ ] Cada arquivo do repositório publicado declara licença e direitos autorais; há arquivo de licença na raiz.
- [ ] Alerta de mudança de licença em dependência ativo.
- [ ] Versões fixadas para dependências críticas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dependência sem arquivo de licença, ou apenas "licença: ver site" | Bloquear no pipeline; pedir licença ao mantenedor ou trocar |
| Licença registrada como "BSD" ou "GPL" sem versão e variante | Usar identificador padronizado completo (versão, "somente" ou "ou posterior", número de cláusulas) |
| Sigla "BSL" usada para a Business Source License em política ou verificador | Usar `BUSL-1.1`; `BSL-1.0` é a Boost Software License, permissiva |
| Política que só lista licenças proibidas, ou lista só a variante "somente" | Recusar por padrão o que não está listado; listar `-only` e `-or-later` |
| Análise de licença feita só nas dependências diretas | Varrer o grafo completo e os artefatos finais (imagens, bundles) |
| Análise feita uma vez, no início | Automatizar a verificação a cada alteração de dependência e a cada release |
| Biblioteca copyleft forte ligada a produto distribuído "porque era mais rápido" | Substituir, ou isolar em processo separado com parecer; ou licenciar o produto sob a mesma licença |
| Equipe assume que SaaS dispensa qualquer obrigação | Distinguir: copyleft forte não dispara por rede, copyleft de rede dispara; permissivas ainda exigem atribuição se distribuírem algo ao navegador |
| Arquivo de licença copiado do modelo com nome e ano errados | Preencher titular e ano; revisar na criação do projeto |
| Projeto publicado sem licença "para ver como vai" | Escolher licença antes de publicar; sem ela ninguém pode usar |
| Relicenciamento de projeto copyleft com contribuições externas sem consentimento | Obter consentimento dos autores, reescrever as partes de quem não responde, ou manter a licença original |
| "Fork" de projeto de fonte disponível tratado como código aberto | Tratar como proprietário até haver conversão formal; o uso fica limitado pela licença |
| Mudança de licença de dependência descoberta só na atualização que quebrou o build | Alerta no recebimento de nova versão e política de exceção para atualizações |
| Licença customizada com cláusula "não usar para fins militares" ou "não competir" rotulada de código aberto | Reclassificar como fonte disponível ou proprietária |
| Mesmo repositório mistura código sob licenças diferentes sem declaração por arquivo | Declarar licença e direitos autorais por arquivo e manter cópias das licenças no repositório |
| Contribuidor envia código copiado de empregador sem permissão | Exigir certificado de origem e revisão de proveniência para contribuições grandes |

## Exemplo agnóstico

Política de licenças e verificação automática, em pseudocódigo.

```
// politica-licencas.yaml (esquema neutro; identificadores SPDX exatos, com as duas variantes)
familias:
  permissiva:       [MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BSL-1.0, 0BSD, CC0-1.0, Unlicense]
  copyleft-fraco:   [MPL-2.0, EPL-2.0, LGPL-2.1-only, LGPL-2.1-or-later, LGPL-3.0-only, LGPL-3.0-or-later]
  copyleft-forte:   [GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only, GPL-3.0-or-later]
  copyleft-de-rede: [AGPL-3.0-only, AGPL-3.0-or-later]
  fonte-disponivel: [BUSL-1.1, SSPL-1.0]
  nao-comercial:    [CC-BY-NC-4.0, PolyForm-Noncommercial-1.0.0]

// modo_entrega do produto: interno | saas | distribuido | embarcado | biblioteca-publicada
// modo_uso do componente:  ligado (padrão) | servico-separado-sem-modificar
faixas:
  permissiva:       permitida
  copyleft-fraco:   condicional    // ADR: componente separável, modificações publicadas
  copyleft-forte:   interno, saas: condicional   // ADR: nada dele vai a terceiros nem ao navegador
                    demais: proibida
  copyleft-de-rede: interno: condicional         // ADR: ninguém externo interage
                    saas com servico-separado-sem-modificar: condicional   // ADR com parecer
                    demais: proibida
  fonte-disponivel, nao-comercial: proibida
  qualquer outra:   nao_listada
excecoes: arquivo excecoes.yaml  // cada item: pacote, versao, licenca, modo_uso,
                                 // justificativa, aprovador, data, reavaliar_em

// verificacao no pipeline; severidade: permitida < condicional < proibida < nao_listada
funcao classificar(expr, politica, entrega, uso):
  se expr = "A OR B":    retornar menos_severa(classificar(A, ...), classificar(B, ...))
  se expr = "A AND B":   retornar mais_severa(classificar(A, ...), classificar(B, ...))
  // "A WITH exc" só casa se a combinação inteira estiver listada em uma família
  familia = politica.familia_que_contem(expr)
  se familia nao existe: retornar nao_listada
  retornar politica.faixa(familia, entrega, uso)

funcao verificar(grafo_de_dependencias, politica, modo_entrega):
  para cada componente em grafo_de_dependencias.todos_incluindo_transitivos:
    se existe_excecao_valida(componente): continuar          // mesmo pacote, versão, licença e uso
    expr = normalizar_para_expressao_padrao(componente.licencas)
    se expr ausente ou com termo desconhecido:
        falhar("licença não identificada: " + componente.nome)
    faixa = classificar(expr, politica, modo_entrega, componente.modo_uso)
    se faixa == proibida:
        falhar("bloqueado: " + componente.nome + " " + expr)
    se faixa == nao_listada:
        falhar("licença fora da política, acionar jurídico: " + componente.nome + " " + expr)
    se faixa == condicional e nao existe_adr(componente):
        falhar("falta ADR de uso condicional: " + componente.nome)
  gerar_arquivo_de_avisos(grafo_de_dependencias)                    // texto + direitos autorais
  gerar_inventario(grafo_de_dependencias, versao_release)

// ao publicar um projeto
cabecalho de cada arquivo:
  // titular, ano
  // identificador-de-licenca: Apache-2.0
raiz: arquivo de licenca + arquivo de avisos
contribuicao: exigir assinatura de origem em cada commit (ou acordo, se houver relicenciamento previsto)
```

Avaliação por expressão: para `A OR B`, o consumidor escolhe uma das licenças (a que a política permitir) e registra a escolha. Para `A AND B`, cumprem-se as duas; a verificação não decide se são compatíveis entre si, o que continua na revisão. Para `A WITH excecao`, vale a licença com a permissão adicional, e a política deve listar a exceção.

## Referências

**Livros**

- Lawrence Rosen, *Open Source Licensing: Software Freedom and Intellectual Property Law*, cap. 4 (Taxonomia de licenças: licença expressa, implícita, licença nua) — https://www.rosenlaw.com/pdf-files/Rosen_Ch04.pdf — embasa: licença como permissão, licenças implícitas (inclusive patente) como risco.
- Lawrence Rosen, *Open Source Licensing*, cap. 6 (Reciprocidade e GPL) — https://www.rosenlaw.com/pdf-files/Rosen_Ch06.pdf — embasa: copyleft como reciprocidade, obra derivada versus obra coletiva, ligação, agregação, alternativa LGPL, posição minoritária sobre ligação. Índice do livro (disponível gratuitamente online pelo autor): https://www.rosenlaw.com/oslbook.htm.
- Heather Meeker, *Open (Source) for Business* — (não aberto: citado por conhecimento consolidado), caps. sobre copyleft e distribuição — embasa: panorama de obrigações por forma de uso; regra confirmada pelas fontes abertas acima.
- Ibrahim Haddad, *Open Source Compliance in the Enterprise* — (não aberto: citado por conhecimento consolidado), caps. sobre processo e política de conformidade — embasa: política, inventário e processo de conformidade; confirmado pelo padrão ISO/IEC 5230 descrito abaixo.

**Artigos/papers**

- Lei 9.609/1998 (Lei do Software) — https://www.planalto.gov.br/ccivil_03/leis/l9609.htm — embasa: proteção autoral de programa sem registro obrigatório, prazo, contrato de licença, titularidade em vínculo empregatício.
- Open Source Initiative, "The SSPL is Not an Open Source License" — https://opensource.org/?p=19727 — embasa: fonte disponível com restrição de campo de uso não é código aberto.
- Open Source Initiative, "Patents and Open Source: Understanding the Risks and Available Solutions" — https://opensource.org/blog/patents-and-open-source-understanding-the-risks-and-available-solutions — embasa: concessão explícita versus implícita de patente, terminação defensiva, limites da concessão.
- Developer Certificate of Origin 1.1 — https://developercertificate.org — embasa: certificado de origem por commit.

**Blogs**

- Kyle E. Mitchell, "BSD Patents" — https://writing.kemitchell.com/2019/11/07/BSD-Patents — embasa: silêncio de MIT/BSD sobre patente e variantes com patente explícita.
- Redis, "Redis Adopts Dual Source-Available Licensing" — https://redis.io/blog/redis-adopts-dual-source-available-licensing/ — embasa: projeto permissivo que passou versões novas a fonte disponível, com acordo de contribuidor exigido dali em diante.

**Sites/guias de referência**

- Open Source Definition — https://opensource.org/osd — embasa: os dez critérios de código aberto.
- GNU, Perguntas frequentes sobre a GPL — https://www.gnu.org/licenses/gpl-faq.html — embasa: ligação estática e dinâmica, agregação, plugins, uso como serviço, AGPL.
- GNU, Lista de licenças — https://www.gnu.org/licenses/license-list.html — embasa: compatibilidade de AGPL, LGPL, MPL-2.0 e Apache-2.0 com GPL.
- SPDX License List — https://spdx.org/licenses/ — embasa: identificadores padronizados, exceções (`WITH`), `BSL-1.0` (Boost) distinta de `BUSL-1.1` (Business Source), variantes `-only` e `-or-later`.
- Texto da GPL-3.0 — https://spdx.org/licenses/GPL-3.0-only.html — embasa: interação por rede sem transferir cópia não é distribuição (seção 0); execução sem condições do que não se distribui (seção 2).
- Texto da AGPL-3.0 — https://spdx.org/licenses/AGPL-3.0-only.html — embasa: definição de modificar (seção 0) e oferta do fonte a quem interage pela rede com a versão modificada (seção 13). O texto não trata expressamente de biblioteca ligada sem alteração.
- Texto da Business Source License 1.1 — https://spdx.org/licenses/BUSL-1.1.html — embasa: conversão por versão na data de mudança ou no quarto aniversário da publicação, o que vier primeiro.
- Texto da BSD de 3 cláusulas — https://spdx.org/licenses/BSD-3-Clause.html — embasa: redistribuição com ou sem modificação, condicionada a manter os avisos.
- Apache Software Foundation, "GPL compatibility" — https://www.apache.org/licenses/GPL-compatibility.html — embasa: Apache-2.0 e GPLv3 são compatíveis em um só sentido.
- Redis, licenças por versão — https://redis.io/legal/licenses/ — embasa: licença como atributo da versão; opção de copyleft de rede acrescentada depois a projeto de fonte disponível.
- Choose a License — https://choosealicense.com — embasa: permissiva versus copyleft na escolha de licença.
- Apache Software Foundation, política de licenças de terceiros — https://www.apache.org/legal/resolved.html — embasa: faixas de política permitida, condicional e proibida; fonte disponível e copyleft forte como proibidos.
- Apache License 2.0 — https://www.apache.org/licenses/LICENSE-2.0 — embasa: concessão de patente, terminação em litígio, arquivo de avisos.
- OpenChain / ISO/IEC 5230 — https://www.openchainproject.org — embasa: padrão de programa de conformidade de licenças.
- REUSE — https://reuse.software — embasa: licença e direitos autorais declarados por arquivo.
- TODO Group, guias — https://todogroup.org/guides/ — embasa: existência de guias de uso, saída e ferramentas de gestão (apenas títulos abertos).
- Creative Commons, licenças — https://creativecommons.org/licenses/ — embasa: existência das seis licenças de conteúdo (resumo de elementos não vem da página; vem de conhecimento consolidado).
