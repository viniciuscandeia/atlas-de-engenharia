---
assunto: infraestrutura-e-runtime
topico: infraestrutura-como-codigo
resumo: "Como definir e mudar infraestrutura por código versionado: declarativo versus imperativo, estado, planejamento, deriva, estrutura de pilhas e módulos, testes, política como código, importação e proteção contra destruição."
quando_ler: "ao definir como a infraestrutura de um sistema será descrita, dividida em pilhas, parametrizada por ambiente, revisada, testada e alterada sem risco de destruir dados"
relacionados: [infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/17-organizacao-de-recursos-na-nuvem, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao, entrega-continua, seguranca-por-design, testes-e-qualidade]
---
# Infraestrutura como código

## Conceitos

**Infraestrutura como código (IaC)** é definir recursos de computação, rede e armazenamento em arquivos executáveis e versionados, e criar, alterar e remover esses recursos por comandos de software, nunca por ação manual sobre o ambiente vivo. O código passa a ser a fonte da verdade: serve de documentação precisa, de histórico auditável e de insumo para reconstruir o ambiente. Tudo o que vale para código de aplicação vale aqui: controle de versão, revisão, testes, mudanças pequenas e integração frequente.

**Declarativo versus imperativo.**

- *Declarativo*: o código descreve o **estado desejado** ("existe uma rede com estas sub-redes, um banco com este tamanho"). Uma ferramenta compara o desejado com o atual e calcula as operações necessárias. O autor não escreve a ordem das operações, só as dependências entre recursos.
- *Imperativo*: o código descreve **os passos** ("crie a rede, depois crie a sub-rede, depois..."). Dá controle de ordem, mas a segurança da repetição fica por conta do autor.
- *Híbrido*: linguagem de uso geral (com laços, funções, tipos) que monta o grafo de recursos, e um motor declarativo que converge. Dá abstração de programação sem perder o plano de mudança. O que importa classificar é o **motor**, não a sintaxe: o motor calcula diferença e converge, ou apenas executa a sequência?

**Idempotência e convergência.** Uma operação é idempotente se aplicá-la N vezes deixa o mesmo resultado que aplicá-la uma vez. Convergência é a propriedade de uma ferramenta levar o sistema ao estado desejado a partir de qualquer ponto de partida, corrigindo desvios. Três posturas de gestão de host (Traugott e Brown): *divergência* (configurações se afastam de qualquer referência por mudanças ad hoc), *convergência* (a ferramenta corrige desvios amostrados, mas diferenças não gerenciadas ainda influenciam mudanças futuras e o estado final nunca é garantido) e *congruência* (cada host reproduz uma descrição completa e ordenada do estado, reconstruível sem intervenção). A consequência prática: convergir só cobre o que a definição menciona. Para mudanças em hosts mutáveis, a ordem de aplicação importa; para recursos de nuvem e infraestrutura substituível, a abordagem preferida é descrever o estado completo e **substituir em vez de remendar** (ver [infraestrutura imutável](./16-infraestrutura-imutavel.md)).

**Modelo de estado.** Ferramentas declarativas mantêm um **estado**: o mapeamento entre cada recurso declarado e o objeto real correspondente (identificador, atributos conhecidos, dependências). O estado serve a três fins: saber qual objeto real corresponde a qual declaração (para atualizar ou apagar o certo), guardar metadados e acelerar o cálculo em ambientes grandes. Consequências:

- O estado é parte do sistema de produção: perdê-lo equivale a perder o vínculo com os recursos; corrompê-lo leva a planos errados (recriar o que existe, ignorar o que existe).
- O estado costuma conter valores sensíveis em texto claro (senhas geradas, chaves). Seu armazenamento exige controle de acesso e criptografia.
- Existem ferramentas sem estado próprio que consultam a plataforma a cada execução. Trocam o custo de manter estado pelo custo de depender de que a plataforma ofereça identificação confiável dos recursos.

**Plano, aplicação e deriva.**

- *Plano* (pré-visualização): calcula, sem alterar nada, o conjunto de criações, alterações e destruições que a execução faria. É o artefato de revisão.
- *Aplicação*: executa o plano.
- *Deriva*: o estado real diverge do declarado (alguém mudou algo manualmente, outro sistema modificou um recurso, o provedor alterou um padrão). Detecta-se comparando o real com o estado e o estado com o código.

**Pilha e módulo.**

- *Pilha* (ou projeto de implantação): a unidade que se aplica de uma vez, com ciclo de vida, estado e permissões próprios. É a fronteira do **raio de impacto**: o que pode quebrar numa única aplicação.
- *Módulo* (ou biblioteca/componente): unidade de reuso de código, sem ciclo de vida próprio; só existe dentro de uma pilha que o instancia.
- *Instância de pilha*: a mesma definição aplicada com parâmetros diferentes (ambiente, região).

## Regras

1. **DEVE** toda mudança de infraestrutura passar pelo código versionado e por revisão; mudança manual no ambiente vivo só em emergência, seguida de reconciliação imediata no código. Porque: mudança manual cria deriva e configurações irreproduzíveis.
2. **DEVE** o código ser a única definição: nenhum recurso gerenciado por código pode ser também editado à mão como rotina. Porque: duas fontes de verdade garantem conflito.
3. **DEVE** gerar e revisar o plano antes de aplicar, e aplicar **o plano revisado** (artefato salvo), não recalcular na hora de aplicar. Porque: o ambiente pode mudar entre revisão e aplicação, e o revisor aprovou um resultado específico.
4. **DEVE** o estado ficar em armazenamento remoto, compartilhado, com bloqueio de escrita, versionamento, criptografia e acesso mínimo. Porque: estado local ou em repositório de código causa perda, escrita concorrente e vazamento de segredos.
5. **DEVE** haver bloqueio de estado em toda operação que possa escrevê-lo; desbloqueio forçado só pelo dono do bloqueio e após confirmar que a operação morreu. Porque: dois escritores corrompem o estado.
6. **DEVE** isolar o estado por ambiente e por componente, com permissões distintas (idealmente em contas ou escopos separados). Porque: estado compartilhado amplia o raio de impacto e dá a quem altera o desenvolvimento acesso à produção.
7. **DEVE** cada pilha ter um único propósito e um ciclo de mudança homogêneo: camadas que mudam raramente (rede, identidade, dados) separadas das que mudam sempre (aplicações). Porque: uma aplicação de código de rotina não deve poder arriscar a topologia de rede.
8. **DEVE** os parâmetros de ambiente entrarem como entradas da mesma definição, nunca como cópia do código por ambiente. Porque: cópias divergem e destroem a paridade entre ambientes (ver [ambientes e paridade](./14-ambientes-e-paridade.md)).
9. **DEVE** recursos que guardam dados (bancos, volumes, armazenamento de objetos, chaves de criptografia) ter proteção contra destruição acidental em duas camadas: bloqueio na ferramenta (a ferramenta recusa planos que destroem) e bloqueio na plataforma (proteção de exclusão do próprio recurso), mais cópia de segurança fora do ciclo da pilha. Porque: o bloqueio da ferramenta não vale se o bloco for removido do código ou do estado.
10. **DEVE** um plano com destruição ou substituição de recurso com dados exigir aprovação explícita e distinta da aprovação de mudanças comuns. Porque: substituir um banco apaga os dados; é a mudança de maior dano possível.
11. **DEVE** detectar deriva de forma agendada (plano somente-leitura periódico) e tratar cada achado como incidente de processo: reverter, aceitar ou incorporar ao código. Porque: deriva não tratada acumula até que uma aplicação rotineira destrua mudança legítima.
12. **DEVE** importar recursos criados à mão para o estado **antes** de qualquer mudança neles, e confirmar com plano que a importação não gera diferença inesperada. Porque: importar com código divergente faz a primeira aplicação alterar o recurso real.
13. **DEVE** versões de ferramentas, de provedores e de módulos serem fixadas (com arquivo de trava e intervalos controlados). Porque: ordem e resultado de aplicação dependem de versões; a atualização "silenciosa" muda o plano sem mudança de código.
14. **DEVERIA** pilhas pequenas: poucos minutos de aplicação, dezenas a poucas centenas de recursos, uma equipe dona. Porque: pilha monolítica deixa o plano lento, o raio de impacto enorme e a revisão superficial.
15. **DEVERIA** módulos com interface mínima (poucas entradas, saídas explícitas), versionados e consumidos por versão fixa, sem lógica de ambiente dentro. Porque: módulo que conhece ambientes vira nova fonte de duplicação.
16. **DEVERIA** integrar pilhas por contratos explícitos: saídas publicadas, lidas por consumidores por meio de registro de parâmetros ou leitura de saídas, e nunca por consulta a recursos pelo nome. Porque: dependência implícita quebra sem aviso quando o produtor muda.
17. **DEVERIA** testes em camadas: análise estática e formatação, testes de unidade sobre o plano, testes de integração que criam recursos reais efêmeros, e verificação de política sobre o plano. Porque: a pirâmide de testes de software vale para infraestrutura, e o teste real é caro, então fica para o que o plano não prova.
18. **DEVERIA** política como código aplicada ao plano estruturado (formato legível por máquina), executada na etapa de revisão e novamente de forma periódica sobre o estado real. Porque: regras que dependem de memória humana falham; a verificação dupla pega o que burla o plano.
19. **DEVERIA** o código ser idempotente por construção: reaplicar sem mudança de código produz plano vazio. Porque: plano não vazio sem mudança é o sinal mais simples de deriva ou de código não determinístico.
20. **DEVERIA** nomes e etiquetas padronizados, inclusive etiqueta de dono e de pilha de origem, em todo recurso. Porque: permite achar recursos órfãos e atribuir custo e responsabilidade.
21. **EVITAR** estado compartilhado entre pilhas lido diretamente em escrita ("a pilha A altera o estado da B"). Porque: quebra a fronteira de bloqueio e de permissão.
22. **EVITAR** ignorar mudanças de atributos para silenciar deriva sem decisão registrada. Porque: o recurso passa a divergir em segredo; só é legítimo para atributos que outro sistema gerencia de propósito (por exemplo, contagem de instâncias controlada por autoescala).
23. **EVITAR** edição manual do arquivo de estado. Porque: use comandos de manipulação de estado e importação, que preservam a consistência.
24. **EVITAR** lógica condicional complexa e laços aninhados em definições declarativas. Porque: o plano deixa de ser legível e o revisor não prevê o efeito; mova a lógica para um módulo testado ou para a camada que gera entradas.
25. **EVITAR** que a automação tenha permissão de administração plena em todos os ambientes. Porque: cada pilha deve aplicar com a menor permissão necessária ao seu escopo (segredos da automação em [segurança por design](../seguranca-por-design/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Recursos de nuvem, rede, dados, identidade | Ferramenta declarativa com estado e plano | Se a plataforma só expõe operações imperativas, envolva-as em script idempotente com verificação de pré-condição |
| Configuração interna de hosts mutáveis e duradouros | Ferramenta de convergência com ordem controlada e versões fixas | Prefira substituir o host por imagem nova ([infraestrutura imutável](./16-infraestrutura-imutavel.md)) |
| Equipe prefere linguagem de uso geral para abstrair e testar | Linguagem de uso geral com motor declarativo | Linguagem de domínio declarativa; limite a lógica aos módulos |
| Precisa reaproveitar padrão entre muitas pilhas | Módulo versionado com interface mínima | Se só há um uso, não crie módulo ainda; extraia na segunda repetição real |
| Mudanças de frequências diferentes no mesmo conjunto de recursos | Separe em pilhas por ciclo de vida (fundação, plataforma, aplicação) | Pilha única só em sistema pequeno e de baixo risco |
| Equipes diferentes donas de partes distintas | Uma pilha por dono, integradas por saídas publicadas | Pilha compartilhada só com dono único e revisão obrigatória dos demais |
| Várias instâncias da mesma definição (dev, homologação, produção) | Mesma definição, parâmetros por instância em arquivo de valores versionado | Nunca copie o código; se o ambiente precisa de forma diferente, torne a diferença um parâmetro explícito |
| Ambiente de produção precisa de isolamento forte | Estado, credenciais e conta/escopo próprios por ambiente | Espaços de trabalho nomeados dentro do mesmo estado só para variações efêmeras (ambiente de teste por mudança), não para produção |
| Plano mostra destruição ou substituição de recurso com dados | Pare, avalie caminho sem substituição (mudança em lugar, novo recurso em paralelo e migração), exija aprovação específica | Se a substituição é inevitável, faça cópia verificada antes e janela de manutenção |
| Deriva detectada por mudança manual legítima | Incorpore ao código e importe/ajuste o estado | Se foi acidental, reverta aplicando o código |
| Deriva em atributo gerenciado por outro sistema | Declare a exceção de forma explícita e documentada | Se não há dono do outro lado, remova o outro gerenciador |
| Recurso existente criado à mão | Escreva o código, importe, rode plano até ficar vazio | Se o recurso é trivial e substituível, recrie via código em vez de importar |
| Regra de conformidade (criptografia, exposição pública, etiquetas) | Política como código sobre o plano, bloqueante | Se ainda não há maturidade, comece em modo de aviso e promova a bloqueante por regra |
| Mudança precisa de rollback | Reverta o código e aplique de novo (rollforward com versão anterior) | Se a mudança destruiu dados, rollback de código não resolve: restaure da cópia de segurança |
| Pilha lenta ou com raio de impacto grande | Divida por fronteira de ciclo de vida e de dono | Se a divisão exige muito acoplamento, reveja o desenho de dependências antes de dividir |

> Nota (posição minoritária): parte da literatura clássica de administração de sistemas (Traugott e Brown) defende **ordem determinística** de mudanças aplicada de forma idêntica em todos os hosts (congruência) como alternativa a ferramentas que só convergem partes do estado, argumentando que convergir nunca prova equivalência. A posição dominante em nuvem é declarar o estado completo, calcular diferença e preferir substituição a remendo. Ambas concordam em: testar fora da produção, reaplicar na mesma ordem testada, não editar à mão.

> Nota (posição minoritária): alguns defendem um único estado grande para "ver tudo junto" e simplificar dependências. A recomendação dominante é dividir por componente e ciclo de vida; o preço é mais comandos e integração explícita, mitigado por ferramental de orquestração de várias pilhas.

## Checklist

**Ao planejar**

- [ ] Definido o que é declarado por código (tudo que tem ciclo de vida em produção) e o que ficará fora, com dono.
- [ ] Escolhido o motor (declarativo com estado, convergência de hosts, ou híbrido) e a razão registrada.
- [ ] Estado remoto com bloqueio, versionamento, criptografia e acesso mínimo; processo para recuperar estado versionado.
- [ ] Mapa de pilhas por ciclo de vida e dono (fundação, rede, dados, plataforma, aplicações), com a lista de saídas que cada uma publica.
- [ ] Estado e permissões separados por ambiente; automação com permissão mínima por pilha.
- [ ] Parâmetros por ambiente em arquivos de valores; nenhuma cópia de código por ambiente.
- [ ] Recursos com dados mapeados, com bloqueio de destruição na ferramenta, proteção de exclusão na plataforma e cópia de segurança independente.
- [ ] Estratégia de testes definida (estático, unidade sobre plano, integração efêmera, política).
- [ ] Política como código com conjunto inicial de regras e processo de exceção.
- [ ] Rotina agendada de detecção de deriva e dono para tratá-la.
- [ ] Versões fixadas de ferramenta, provedores e módulos, com rotina de atualização.
- [ ] Plano de importação do que já existe à mão.

**Ao revisar**

- [ ] O plano foi gerado do código revisado e o que se aplica é o plano aprovado.
- [ ] Nenhum recurso com dados será destruído ou substituído; se será, há aprovação específica e cópia verificada.
- [ ] O plano tem só as mudanças esperadas: nenhuma alteração em recursos que o autor não tocou.
- [ ] Reaplicar após a mudança gera plano vazio (idempotência).
- [ ] A mudança não adiciona parâmetro de ambiente embutido no código nem cópia de bloco.
- [ ] Módulos novos têm interface mínima, versão e testes.
- [ ] Políticas passam; exceções têm justificativa e prazo.
- [ ] Saídas consumidas por outras pilhas não mudaram de nome ou forma sem período de convivência.
- [ ] Nenhum segredo em texto claro no código; o que vai parar no estado tem acesso restrito.
- [ ] Raio de impacto da pilha tocada é proporcional ao risco da mudança.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pilha única com toda a infraestrutura; plano de dezenas de minutos; todo mundo precisa de permissão total | Dividir por ciclo de vida e dono; migrar recursos entre estados por importação e remoção de estado |
| Pasta copiada por ambiente com diferenças acumuladas | Uma definição, um arquivo de valores por ambiente |
| Estado em disco local ou no repositório de código | Estado remoto com bloqueio, versionamento e criptografia |
| Plano "sempre tem diferença" e a equipe ignora | Investigar a causa (deriva ou código não determinístico), zerar o plano e tratar plano não vazio sem mudança como falha |
| Aplicação direta a partir da máquina do desenvolvedor, sem revisão | Aplicação só por automação a partir do código revisado; acesso manual só emergencial |
| Bloqueio forçado rotineiro | Descobrir por que operações morrem sem liberar; reduzir tempo de execução; limitar concorrência por pilha |
| Banco ou volume sem proteção contra destruição | Bloqueio na ferramenta e na plataforma, mais cópia de segurança fora da pilha |
| Atributos ignorados para "silenciar" planos | Remover o motivo da diferença; manter exceções só quando outro sistema é dono legítimo |
| Módulo com dezenas de entradas e condicionais que servem a todos os casos | Dividir em módulos pequenos por responsabilidade; empurrar variação para composição |
| Pilhas lendo recursos uns dos outros por nome ou etiqueta | Contratos de saída explícitos; leitura por registro de parâmetros ou saídas publicadas |
| Segredos de automação guardados no código ou no estado sem proteção | Ver [segurança por design](../seguranca-por-design/); injetar em tempo de execução e restringir acesso ao estado |
| Recurso "criado só dessa vez" pelo console e nunca incorporado | Importar ou recriar via código; varrer periodicamente recursos sem etiqueta de pilha |
| Versão de ferramenta ou provedor flutuante; plano muda sem commit | Fixar versões e arquivo de trava; atualizar em mudança dedicada |
| Testes de infraestrutura inexistentes, "testamos em produção" | Ambiente efêmero, testes sobre plano, política automatizada |
| Uma só aprovação para qualquer mudança, inclusive destruição | Classificar planos por impacto; destruição de recursos com dados exige aprovação separada |

## Exemplo agnóstico

Estrutura de repositório com camadas, uma definição e valores por ambiente (pseudocódigo):

```
infra/
  modulos/
    rede/            entradas: faixa_ip, subredes[]        saidas: id_rede, ids_subredes
    banco/           entradas: tamanho, versao, id_rede    saidas: endereco, id_segredo
    servico/         entradas: imagem, replicas, id_rede   saidas: endereco_publico
  pilhas/
    fundacao/        # muda raramente; estado e permissao proprios
      main: instancia modulo rede(parametros)
    dados/           # dono: plataforma de dados
      main: instancia modulo banco(id_rede = ler_saida(fundacao.id_rede))
    aplicacao/       # muda a cada entrega
      main: instancia modulo servico(id_rede = ler_saida(fundacao.id_rede),
                                     endereco_banco = ler_saida(dados.endereco))
  valores/
    dev.valores      tamanho_banco=pequeno  replicas=1
    prod.valores     tamanho_banco=grande   replicas=6
```

Recurso com dados protegido (pseudocódigo):

```
recurso banco "principal":
    tamanho      = entrada.tamanho
    protecao_exclusao_plataforma = verdadeiro
    ciclo_de_vida:
        impedir_destruicao = verdadeiro       # a ferramenta recusa plano que destroi
    copia_de_seguranca:
        retencao_dias = 35
        destino = conta_de_backup             # fora do ciclo de vida da pilha
```

Fluxo de mudança:

```
1. altera codigo -> abre revisao
2. automacao: formata, valida, roda testes de unidade sobre o plano
3. automacao: gera plano e o salva como artefato (formato estruturado)
4. verificador de politica avalia o plano:
      nega se: recurso publico sem justificativa, armazenamento sem criptografia,
               recurso com dados em acao "destruir" ou "substituir" sem aprovacao especifica
5. revisor humano le o plano (nao so o codigo) e aprova
6. aplica EXATAMENTE o plano salvo, com bloqueio de estado
7. reaplica em modo de plano: deve resultar vazio
8. agendado (diario): plano somente-leitura em cada pilha;
      se nao vazio sem mudanca de codigo -> abre alerta de deriva
```

Tratamento de deriva, em ordem de decisão:

```
se mudanca manual indevida   -> aplicar o codigo (reverte)
se mudanca manual legitima   -> editar o codigo para refletir; plano deve ficar vazio
se recurso nao declarado     -> importar para o estado + declarar; ou remover se orfao
se atributo de outro dono    -> excecao explicita e documentada
```

## Referências

**Livros**

- Kief Morris, *Infrastructure as Code* (2ª e 3ª edições), partes de projeto e entrega (pilhas, instâncias, integração, testes, mudança de infraestrutura existente) — https://infrastructure-as-code.com/book/ — embasa: estrutura de pilhas, componentes, configuração de instâncias, estratégia de testes e mudança de infraestrutura existente (a página abriu o sumário da 3ª edição; o conteúdo do livro não foi aberto: regras sobre pilha monolítica e raio de impacto citadas por conhecimento consolidado, cap. 7 da 2ª edição, confirmadas pelas fontes abertas de blog abaixo)
- Yevgeniy Brikman, *Terraform: Up and Running*, caps. sobre estado, isolamento, módulos e testes (não aberto: citado por conhecimento consolidado) — confirmado por https://gruntwork.io/blog/how-to-manage-terraform-state — embasa: isolamento de estado por ambiente e componente, estado remoto com bloqueio

**Artigos/papers**

- Steve Traugott, Lance Brown, "Why Order Matters: Turing Equivalence in Automated Systems Administration" (LISA 2002) — https://www.usenix.org/legacy/publications/library/proceedings/lisa02/tech/full_papers/traugott/traugott_html/index.html — embasa: divergência, convergência e congruência; ordem determinística; versões fixas; testar fora da produção e reaplicar na mesma ordem (lido até aproximadamente 100.000 caracteres; trecho final da análise de custos não lido)

**Blogs**

- Martin Fowler, "Infrastructure as Code" — https://martinfowler.com/bliki/InfrastructureAsCode.html — embasa: definição, versionar tudo, testar continuamente, mudanças pequenas, consistência e auditoria
- Yevgeniy Brikman, "How to manage Terraform state" (Gruntwork) — https://gruntwork.io/blog/how-to-manage-terraform-state — embasa: estado remoto com bloqueio, isolamento por ambiente (espaços de trabalho inadequados para produção), divisão por componente para limitar raio de impacto, layout de pastas, estado contém segredos

**Sites/guias de referência**

- Documentação do Terraform, "State" — https://developer.hashicorp.com/terraform/language/state — embasa: finalidade do estado (mapeamento um para um entre declaração e objeto real), estado remoto, não editar à mão, não guardar em repositório de código
- Documentação do Terraform, "State locking" — https://developer.hashicorp.com/terraform/language/state/locking — embasa: bloqueio automático, desbloqueio forçado só do próprio bloqueio, nem todo backend suporta
- Documentação do Terraform, "Lifecycle" — https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle — embasa: bloqueio de destruição e seus limites (não vale se o bloco é removido), criação antes da destruição, ignorar mudanças, pré e pós-condições
- Documentação do Terraform, "Import" — https://developer.hashicorp.com/terraform/language/import — embasa: bloco de importação, geração de configuração, importação em lote
- Tutorial do Terraform, "Manage resource drift" — https://developer.hashicorp.com/terraform/tutorials/state/resource-drift — embasa: detectar com plano somente-leitura, aceitar, reverter ou incorporar ao código
- Documentação do Terraform, "Tests" — https://developer.hashicorp.com/terraform/language/tests — embasa: testes de unidade sobre plano versus integração com aplicação real, simulação de dados, asserções
- Documentação do Open Policy Agent, visão geral — https://www.openpolicyagent.org/docs/latest/ — embasa: política como código, separação entre decisão e execução, saída estruturada de violações
- Documentação do Open Policy Agent, "Terraform" — https://www.openpolicyagent.org/docs/latest/terraform/ — embasa: fluxo plano, conversão para formato estruturado, avaliação de política; ressalva de valores desconhecidos no plano
- Documentação do Pulumi, conceitos — https://www.pulumi.com/docs/iac/concepts/ — embasa: projeto e pilha como instância isolada, modelo de estado desejado, linguagem de uso geral com motor declarativo
