---
assunto: arquitetura-de-clientes
topico: fundamentos-de-arquitetura-de-clientes
resumo: "O cliente é um ambiente de execução hostil e fora do controle do time: restrições físicas, de segurança e de entrega que moldam toda decisão de arquitetura, mais os tipos de cliente e os eixos de decisão."
quando_ler: "ao iniciar o projeto de qualquer cliente (web, móvel, desktop), ao escolher entre documento e aplicação, ou ao decidir o que roda no cliente e o que fica no servidor"
relacionados: [arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes]
---
# Fundamentos de arquitetura de clientes

## Conceitos

**Cliente** é o código do sistema que executa em hardware, rede e versão de plataforma que o time não controla. No servidor, o time escolhe máquina, sistema, região e momento de atualização. No cliente, nada disso é escolha do time: o usuário traz o aparelho, a rede, o navegador ou sistema operacional e a decisão de quando atualizar. Toda arquitetura de cliente parte dessa inversão de controle.

### Restrições que não existem (ou são mínimas) no servidor

| Restrição | Consequência arquitetural |
|---|---|
| **Não confiável.** O usuário (ou um atacante) controla o ambiente: pode inspecionar, alterar, repetir e forjar qualquer chamada. | Nenhuma regra de segurança, autorização, preço, limite ou integridade pode depender do cliente. O cliente é camada de conveniência e apresentação sobre regras que o servidor reimpõe. |
| **Hardware heterogêneo e limitado.** Processador, memória e armazenamento variam em ordens de grandeza; o aparelho mediano é bem mais fraco que o do time. | Custo de execução (processamento de scripts, memória, tamanho de pacote) é orçamento de projeto. Testar só em aparelho de topo mascara o problema. |
| **Bateria e térmica** (móvel). Rádio, tela, GPS e processador gastam bateria; o sistema suspende ou mata processos. | Trabalho em segundo plano é restrito. Estado em memória pode sumir a qualquer momento: o cliente deve ser reconstruível a partir de estado persistido. |
| **Rede variável, lenta e intermitente.** A latência tem piso físico e a última milha, a rede móvel e o enfileiramento a aumentam e variam. Largura de banda de borda é muito menor que a do núcleo. | Latência (número de idas e voltas) costuma pesar mais que largura de banda. Falha de rede é caso normal, não exceção. |
| **Versão fora do controle.** Versões antigas ficam em campo por semanas ou anos (aplicativos instalados, abas abertas, cache de pacotes). | O servidor serve várias gerações de cliente ao mesmo tempo. Contratos evoluem de modo compatível; ver [23](./23-convivencia-com-versoes-antigas-em-campo.md). |
| **Ciclo de vida imposto pela plataforma.** Rotação, redimensionamento, segundo plano, pouca memória e fechamento forçado destroem e recriam telas e processos. | Componentes de interface não são dono de estado. Estado pertence a camada que sobrevive ao ciclo de vida. |
| **Distribuição e atualização lentas.** Em lojas de aplicativos há revisão e adoção gradual; na web a atualização é imediata, mas o cache de versões antigas persiste. | Correção rápida exige mecanismos preparados antes: chaves de configuração remota, desligamento remoto de funcionalidade, exigência de versão mínima. |
| **Diversidade de entrada e acessibilidade.** Toque, mouse, teclado, voz, leitores de tela, tamanhos de tela e preferências do usuário. | Acessibilidade e adaptação de layout são atributos de arquitetura, não detalhe de acabamento. |

### Tipos de cliente

| Tipo | Natureza | Onde roda a lógica | Distribuição | Quando é forte |
|---|---|---|---|---|
| **Documento web** | Páginas navegáveis, conteúdo como foco; interatividade pontual. | Quase toda no servidor; scripts apenas como melhoria. | Imediata; URL é a entrega. | Conteúdo, catálogos, formulários simples, SEO, alcance máximo, baixa exigência de dispositivo. |
| **Aplicação web de página única** | Aplicação carregada uma vez, com navegação e estado no cliente. | Boa parte no cliente. | Imediata, mas o pacote inicial pesa. | Interação densa, fluxos longos, estado local rico. |
| **Aplicação web híbrida** (renderização no servidor com interatividade no cliente) | Combina entrega de documento com trechos de aplicação. | Dividida por rota ou componente. | Imediata. | Interação rica com bom carregamento inicial; ver [10](./10-estrategias-de-renderizacao.md) e [11](./11-hidratacao-e-interatividade-progressiva.md). |
| **Aplicativo móvel nativo** | Código na linguagem e nos componentes da plataforma. | Cliente instalado, com acesso total ao aparelho. | Loja, com revisão e adoção gradual; ver [22](./22-distribuicao-de-clientes-moveis.md). | Desempenho, integração profunda com o aparelho, experiência nativa. |
| **Multiplataforma** | Base de código única compilada ou interpretada para várias plataformas. | Cliente instalado. | Loja. | Reduzir custo por plataforma aceitando limites de integração e de aparência. |
| **Híbrido (casca nativa com conteúdo web)** | Contêiner nativo que hospeda telas web. | Mistura: casca nativa, conteúdo vindo do servidor. | Casca na loja, conteúdo imediato. | Reaproveitar o produto web e atualizar telas sem nova versão da casca. |
| **Desktop** | Instalado em computador, com acesso amplo a arquivos e dispositivos. | Cliente instalado. | Instalador, atualizador próprio ou loja. | Fluxos pesados, trabalho offline prolongado, integração com o sistema. |

### Documento versus aplicação

- **Documento:** o recurso é o conteúdo identificado por endereço. A navegação, o histórico, o compartilhamento de link, a indexação e a leitura assistida funcionam sem código extra porque a plataforma já fornece.
- **Aplicação:** o recurso é um conjunto de tarefas com estado. O valor está na interação contínua, e o código cliente assume papéis que a plataforma daria de graça (navegação, histórico, foco, carregamento, erros).
- Escolher aplicação **transfere responsabilidade para o time**: roteamento, acessibilidade, indicação de carregamento, restauração de estado, desempenho de inicialização. Cada uma é custo recorrente de construção e manutenção.
- Meio-termo é a regra, não a exceção: a maior parte dos produtos tem regiões documentais (listagens, conteúdo, ajuda) e regiões aplicacionais (editores, painéis, fluxos). A fronteira pode passar por rota, não pelo produto inteiro.

### Eixos de decisão que atravessam o assunto

1. **Onde renderizar:** servidor, build, cliente ou combinação. Define carregamento inicial, indexação e custo de servidor ([10](./10-estrategias-de-renderizacao.md)).
2. **Onde guardar estado:** memória da tela, memória da aplicação, armazenamento local, servidor. Define resiliência, consistência e complexidade ([06](./06-gerencia-de-estado-no-cliente.md), [07](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md), [15](./15-persistencia-local-no-cliente.md)).
3. **Como distribuir:** endereço, loja, instalador; define velocidade de correção e de adoção ([22](./22-distribuicao-de-clientes-moveis.md), [23](./23-convivencia-com-versoes-antigas-em-campo.md)).
4. **Como medir:** dados de usuários reais do campo e testes de laboratório; sem medição, os demais eixos são palpite ([17](./17-performance-web.md), [18](./18-performance-mobile.md), [24](./24-observabilidade-no-cliente.md)).
5. **Quanto do comportamento vem do servidor:** lógica no cliente, interface descrita pelo servidor ([12](./12-fronteira-entre-cliente-e-back-end.md), [13](./13-interface-dirigida-pelo-servidor.md)).

### Atributos de qualidade próprios do cliente

- **Responsividade percebida:** o que o usuário sente, não o que o servidor mede. Em ordem de grandeza: abaixo de ~100 ms a resposta parece imediata; acima de ~100–200 ms é percebida como atraso; acima de ~300 ms parece lenta; em torno de 1 s o usuário perde o foco da tarefa. Resposta visual instantânea mais trabalho de rede em segundo plano preserva a percepção.
- **Robustez a rede ruim:** funcionar de forma degradada com rede lenta, intermitente ou ausente; falhar de modo informativo e recuperável ([14](./14-estados-de-interface-e-resiliencia-a-rede.md)).
- **Acessibilidade:** o produto utilizável por quem usa tecnologia assistiva, outros métodos de entrada e preferências de exibição ([19](./19-acessibilidade.md)).
- **Capacidade de atualização:** quão rápido uma correção chega ao usuário e quão bem versões antigas convivem com o servidor.
- **Consumo de recursos:** bateria, memória, dados móveis e tamanho de instalação.
- **Estabilidade visual:** o conteúdo não pular enquanto carrega.

### Camadas dentro do cliente

Mesmo um cliente pequeno ganha de separar (a) **apresentação** (renderiza e capta entrada), (b) **lógica de domínio** (validações e cálculos que não dependem da tela) e (c) **acesso a dados** (como e de onde obter e persistir). As dependências apontam de cima para baixo e as camadas são lógicas, não físicas: podem rodar na mesma máquina ou distribuídas. Cada dado tem **uma fonte única de verdade** que é a única a modificá-lo e o expõe de forma imutável; o fluxo é unidirecional (estado desce, eventos sobem). Detalhes de estilo e padrões de apresentação ficam em [arquitetura-e-estilos](../arquitetura-e-estilos/) e na modularização em [04](./04-modularizacao-da-aplicacao-cliente.md). Organizar times por camada é antipadrão: o time deve ser dono de uma fatia vertical do produto.

## Regras

1. **DEVE** tratar o cliente como não confiável e reimpor no servidor toda regra de segurança, autorização, preço, limite, integridade e validação. Porque: o usuário controla o ambiente e pode forjar qualquer requisição; validação no cliente só melhora a experiência.
2. **DEVE** manter no cliente apenas lógica de apresentação e de conveniência (formatação, validação antecipada, ordenação local, estado visual) e nunca segredos, chaves privilegiadas ou decisões de acesso. Porque: tudo que é entregue ao cliente pode ser extraído.
3. **DEVE** projetar para o aparelho mediano e para a rede ruim, definindo orçamentos (tamanho de pacote, tempo de interação, memória, consumo de dados) e medindo em condição real. Porque: o ambiente de desenvolvimento do time é sistematicamente mais rápido que o do usuário.
4. **DEVE** tratar falha de rede, lentidão e ausência de conexão como estados normais de interface, com carregamento, vazio, erro e nova tentativa explícitos. Porque: redes móveis variam o tempo todo e estimativas de banda ou latência perdem validade rapidamente.
5. **DEVE** reduzir o número de viagens de ida e volta antes de reduzir bytes. Porque: a latência tem piso físico e é o gargalo típico; cada ida e volta custa dezenas a centenas de milissegundos, mais em rede móvel com rádio ocioso.
6. **DEVE** dar resposta visual imediata à ação do usuário e fazer a chamada de rede em segundo plano, desacoplando interação e rede. Porque: a percepção de atraso começa em torno de 100 a 200 ms.
7. **DEVE** manter estado e dados fora dos componentes de interface, em camada com ciclo de vida próprio, e restaurar o estado da tela após recriação ou fechamento do processo. Porque: a plataforma destrói e recria telas e processos a qualquer momento.
8. **DEVE** definir, para cada dado, uma única fonte de verdade que o modifica e o expõe de forma imutável, com fluxo de dados unidirecional. Porque: concentra mudanças, torna bugs rastreáveis e mantém consistência.
9. **DEVE** tomar cedo, e documentar, as decisões caras de reverter: tipo de cliente (documento, aplicação, nativo, multiplataforma, híbrido), estratégia de renderização, modelo de estado e persistência local, fronteira de contrato com o servidor, mecanismo de atualização e de versão mínima, estratégia de acessibilidade e de internacionalização. Porque: mudar qualquer uma delas depois toca quase todo o código.
10. **DEVE** preparar antes do primeiro lançamento os mecanismos de correção: configuração remota, desligamento remoto de funcionalidade, exigência de versão mínima e telemetria de versão em campo. Porque: em cliente instalado não há como corrigir imediatamente; a versão errada fica em campo.
11. **DEVE** versionar e evoluir os contratos com o servidor de modo compatível, assumindo várias versões de cliente simultâneas. Porque: o time não controla quando o usuário atualiza.
12. **DEVE** medir desempenho e erros com dados de usuários reais (campo) e usar laboratório para evitar regressões; avaliar pelo percentil alto (p75 ou acima) e separar móvel de desktop. Porque: médias escondem a cauda de aparelhos e redes ruins.
13. **DEVE** tratar acessibilidade como requisito de arquitetura desde o início (semântica, foco, alternativas, adaptação a preferências). Porque: consertar depois exige reestruturar componentes e fluxos.
14. **DEVERIA** começar pelo conteúdo e pela funcionalidade essencial funcionando com o mínimo de capacidade (marcação semântica, endereços reais) e acrescentar melhorias por detecção de recurso, não por detecção de navegador ou aparelho. Porque: a funcionalidade central sobrevive a falha de script, a cliente antigo e a rede ruim; variar a aparência entre ambientes é esperado.
15. **DEVERIA** preferir documento (renderizado no servidor ou no build) para regiões de conteúdo e adotar comportamento de aplicação onde a interação exige, escolhendo por rota. Porque: aplicação transfere ao time funções que a plataforma já oferece e aumenta custo de carregamento e manutenção.
16. **DEVERIA** agrupar chamadas e trabalhos em segundo plano em rajadas, evitar consultas periódicas (preferir notificação do servidor) e adiar trabalho não crítico. Porque: em dispositivo móvel, não existe "pedido pequeno" do ponto de vista da bateria.
17. **DEVERIA** separar o cliente em apresentação, domínio e acesso a dados, com dependências de cima para baixo, quando a aplicação passar do trivial; a camada de domínio é opcional em apps pequenos. Porque: reduz o escopo de atenção, melhora testabilidade e permite trocar implementações.
18. **DEVERIA** organizar times por fatia vertical do produto e módulos por domínio, não por camada técnica. Porque: times por camada geram dependência entre times e atraso de entrega.
19. **DEVERIA** escolher por restrição e não por moda: registrar o que o produto exige (alcance, desempenho, integração com o aparelho, ciclo de atualização, orçamento) antes de escolher tecnologia de cliente. Porque: tipos de cliente trocam riqueza por custo de entrega e manutenção.
20. **EVITAR** duplicar regra de negócio crítica no cliente e no servidor como fonte de verdade; se houver cópia no cliente, é espelho de conveniência. Porque: as cópias divergem e a do servidor é a única que vale.
21. **EVITAR** depender de estimativas de largura de banda ou latência obtidas em um momento. Porque: mudam rapidamente; adapte o comportamento ao tipo e à qualidade observada de forma contínua e tolere erro.
22. **EVITAR** carregar tudo no início. Porque: o custo de processar scripts em aparelho fraco atrasa a interatividade; fatie e carregue sob demanda.
23. **EVITAR** guardar estado ou dados em entradas de ciclo de vida da plataforma (telas, serviços, receptores). Porque: são efêmeros e controlados pelo sistema.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O produto é majoritariamente conteúdo, leitura, catálogo ou formulário simples | Documento renderizado no servidor ou no build, com scripts como melhoria | Avalie aplicação por rota |
| Há interação densa, estado local rico, edição ou fluxos longos | Aplicação (de página única ou híbrida), com renderização inicial no servidor quando carregamento e indexação importam | Mantenha documento e isole as ilhas interativas |
| Precisa de integração profunda com o aparelho, desempenho máximo e experiência nativa | Aplicativo nativo | Se o custo por plataforma pesa mais que o ganho, multiplataforma |
| Equipe pequena, várias plataformas, requisitos de integração moderados | Multiplataforma com camada de plataforma isolada para os pontos de integração | Nativo por plataforma nos pontos críticos |
| Já existe produto web maduro e é preciso presença na loja ou atualização rápida de telas | Híbrido (casca nativa com telas servidas) | Nativo ou multiplataforma se o conteúdo web degrada a experiência |
| O cliente é instalado e a correção rápida importa | Configuração remota, desligamento remoto de funcionalidade, versão mínima | Aceite o prazo da loja e reduza risco com liberação gradual |
| O público tem rede ruim ou aparelhos fracos | Orçamento rígido de recursos, armazenamento local, funcionamento degradado offline | Otimize para o caso mediano e meça a cauda |
| A regra afeta segurança, dinheiro, acesso ou integridade | Executar no servidor; cliente só reflete o resultado | Cliente executa apenas validação de conveniência |
| A regra é pura apresentação (formatação, ordenação, foco) | Pode ficar no cliente | Mova para o servidor se precisar ser idêntica em todos os clientes |
| Mais de um cliente consome as mesmas regras | Centralize a regra no servidor (ou em camada de domínio compartilhada e versionada) | Duplicação como espelho, com o servidor como autoridade |
| A medição de campo não existe | Instrumentar antes de otimizar; usar laboratório só como rede de segurança | Use laboratório em condição de rede e aparelho limitados como aproximação |

> Nota (posição minoritária): parte da literatura defende construir tudo com todos os recursos modernos e degradar de modo controlado quando algo faltar (degradação elegante), em vez de partir da base mínima e acrescentar (melhoria progressiva). A posição dominante nas fontes de web, adotada aqui, é partir do essencial funcionando e acrescentar por detecção de recurso; as duas podem ser combinadas, usando degradação elegante para recursos avançados sem alternativa simples.

> Nota (posição minoritária): guias de plataformas móveis tratam suas recomendações de arquitetura em camadas como orientação adaptável, não requisito; a camada de domínio, em particular, só se justifica quando há complexidade ou reuso de lógica entre telas.

## Checklist

**Ao planejar**

- [ ] Tipo de cliente escolhido por restrições do produto (alcance, interação, integração com aparelho, atualização, orçamento) e registrado com alternativas descartadas.
- [ ] Regiões documentais e aplicacionais do produto identificadas; fronteira definida por rota.
- [ ] Aparelho e rede de referência (mediano, não o do time) e orçamentos de tamanho, tempo de interação, memória e dados definidos.
- [ ] Decisões caras de reverter listadas e tomadas: renderização, estado, persistência local, contrato, atualização, acessibilidade, internacionalização.
- [ ] Lista do que pode ficar no cliente e do que só vale no servidor (segurança, dinheiro, acesso, integridade).
- [ ] Fonte de verdade definida para cada tipo de dado, com fluxo unidirecional.
- [ ] Mecanismos de correção previstos antes do primeiro lançamento (configuração remota, desligamento de funcionalidade, versão mínima, liberação gradual).
- [ ] Política de compatibilidade de contrato entre versões de cliente e servidor.
- [ ] Estados de rede ruim e offline definidos por tela (carregando, vazio, erro, desatualizado, nova tentativa).
- [ ] Plano de medição em campo e em laboratório com limiares e percentil.
- [ ] Requisitos de acessibilidade e de adaptação de layout incluídos nos critérios de aceite.

**Ao revisar**

- [ ] Nenhuma regra de segurança, preço ou acesso depende só do cliente; nenhum segredo no pacote do cliente.
- [ ] Funcionalidade essencial funciona sem os recursos opcionais (falha de script, cliente antigo, rede ruim).
- [ ] Teste feito em aparelho fraco e rede lenta; resultados de campo no percentil alto dentro do orçamento.
- [ ] Estado sobrevive a rotação, segundo plano, recriação de tela e fechamento do processo.
- [ ] Cada dado tem um único dono que o modifica; componentes de interface não guardam dados duráveis.
- [ ] Interação dá retorno visual imediato; rede e trabalho pesado fora do caminho da resposta.
- [ ] Número de viagens de ida e volta por tela conhecido e justificado; sem consulta periódica evitável.
- [ ] Contratos compatíveis com versões antigas ainda em campo; telemetria mostra a distribuição de versões.
- [ ] Teste de acessibilidade (teclado, leitor de tela, preferências do usuário) por fluxo principal.
- [ ] Pacote inicial fatiado; carregamento sob demanda do que não é necessário na primeira tela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Validação de permissão, preço ou limite só no cliente | Reimpor no servidor; o cliente apenas espelha o resultado |
| Chaves privilegiadas ou segredos no pacote do cliente | Remover; usar credenciais de curta duração emitidas pelo servidor |
| Página de conteúdo exige script para exibir o texto | Entregar o conteúdo no documento e acrescentar interação como melhoria |
| Aplicação de página única para site essencialmente editorial | Documento renderizado no servidor ou no build, com ilhas interativas |
| Reimplementar navegação, histórico, endereço e carregamento sem necessidade | Usar o que a plataforma fornece ou adotar documento por rota |
| Desenvolvimento e testes apenas em máquina potente e rede rápida | Definir aparelho e rede de referência; medir em campo |
| Média como métrica de desempenho | Usar percentil alto, separando móvel de desktop |
| Pacote único gigante carregado antes da primeira interação | Fatiar e carregar sob demanda; reduzir script de primeira parte |
| Estado guardado em telas ou componentes da plataforma que são recriados | Mover para camada com ciclo de vida próprio e restaurar após recriação |
| Cada tela busca dados direto da rede com sua própria lógica | Camada de acesso a dados com fonte única de verdade |
| Consulta periódica ao servidor por atualização | Notificação do servidor ou atualização agrupada em rajada |
| Tela em branco ou travada sob rede ruim; erro sem nova tentativa | Estados explícitos de carregamento, vazio e erro, com nova tentativa e dados locais |
| Correção só possível por nova versão publicada na loja | Configuração remota, desligamento de funcionalidade, versão mínima |
| Servidor muda contrato e quebra versões antigas | Evolução compatível, versionamento e período de convivência |
| Acessibilidade e internacionalização deixadas para o fim | Incluir nos critérios de aceite desde o primeiro componente |
| Times divididos por camada técnica (um de interface, um de dados) | Times por fatia vertical do produto, donos de ponta a ponta |
| Escolha de tecnologia de cliente por preferência da equipe sem restrições registradas | Registrar restrições e alternativas e decidir por elas |

## Exemplo agnóstico

Decisão por rota de um produto com regiões documentais e aplicacionais, mais fonte única de verdade e fluxo unidirecional, em pseudocódigo.

```text
# 1. Mapa de rotas e tipo de entrega (decisão tomada cedo e registrada)
rotas:
  /ajuda, /catalogo, /catalogo/{id}   -> documento renderizado no servidor, scripts só como melhoria
  /conta/pedidos                      -> documento + ilhas interativas (filtro, paginação)
  /editor/{id}                        -> aplicação (estado local rico, carregamento sob demanda)

# 2. Orçamento do cliente de referência
referencia: aparelho_mediano, rede_lenta
orcamento:
  conteudo_principal_visivel: <= 2.5 s   (percentil 75, móvel)
  resposta_a_interacao:       <= 200 ms  (percentil 75)
  deslocamento_de_layout:     <= 0.1
  script_inicial:             <= LIMITE_KB

# 3. Camadas e dono do dado
apresentacao:  renderiza EstadoDaTela, emite Eventos      # não guarda dado durável
estado_da_tela: recebe Eventos, expõe EstadoDaTela (imutável)
repositorio_pedidos:                                      # fonte única de verdade de Pedido
  ler(id)   -> local primeiro, servidor em seguida, reconcilia
  alterar(cmd) -> envia ao servidor; o servidor valida e decide

# 4. Fronteira de confiança
função confirmar_pedido(cmd):
  # cliente
  se envio_em_curso: retornar                               # duplo toque
  se campos_invalidos(cmd): mostrar_erro(); retornar        # conveniência
  # uma chave por intenção, gravada com o comando antes do primeiro envio; já existe? usa a que está lá
  intencao = armazenamento_local.criar_ou_ler(cmd.id_pedido, { cmd, chave: nova_chave_de_idempotencia() })
  mostrar_estado("enviando")                                # resposta visual imediata
  resposta = servidor.confirmar(intencao.cmd, intencao.chave, versao_cliente)
  # servidor (autoridade)
  #   valida identidade, permissão, preço, estoque, limites; reconhece a chave repetida
  #   rejeita versao_cliente < versao_minima com orientação de atualização
  se resposta.sucesso:
    apagar(intencao); atualizar repositorio_pedidos com resposta.pedido   # estado desce, evento subiu
  senão se resposta não chegou, é 429 ou 5xx, ou code == "OPERACAO_EM_ANDAMENTO":
    mostrar_estado("sem confirmação", acao="tentar de novo")  # resultado desconhecido: mesmo comando, mesma chave
  senão se resposta.code == "CLIENTE_VERSAO_NAO_SUPORTADA":
    mostrar_tela_de_atualizacao()                           # a intenção fica guardada
  senão:
    apagar(intencao); mostrar_erro(resposta)                # recusa definitiva: corrigir e enviar com chave nova
  # aplicativo fechado no meio: ao reabrir, a intenção guardada aparece como "sem confirmação"

# 5. Mecanismos de correção prontos antes do lançamento
configuracao_remota: { funcionalidade_X: ligada|desligada, versao_minima: N }
telemetria: { versao_cliente, tipo_rede, tempo_de_interacao, erros }  # campo, percentil alto
```

## Referências

**Livros**

- Jeremy Keith, *Resilient Web Design*, cap. 1 (Foundations) e cap. 5 (Layers) — https://resilientwebdesign.com/chapter5/ (índice do livro aberto em https://resilientwebdesign.com/) — embasa: melhoria progressiva, camadas de conteúdo/estrutura/apresentação/comportamento, detecção de recurso em vez de navegador, funcionalidade essencial sobrevivendo à falha das melhorias, suporte versus otimização.
- Ilya Grigorik, *High Performance Browser Networking*, cap. 1 (Primer on Latency and Bandwidth) e cap. 8 (Optimizing for Mobile Networks) — https://hpbn.co/primer-on-latency-and-bandwidth/ e https://hpbn.co/optimizing-for-mobile-networks/ — embasa: latência como gargalo dominante, piso físico, última milha, limiares de percepção humana, custo do rádio móvel e da bateria, rajadas, evitar consultas periódicas, tratar falha de conectividade como normal, não confiar em estimativas de banda.
- Gergely Orosz, *Building Mobile Apps at Scale* (cap. sobre lançamentos, desligamento remoto e versões) — (não aberto: citado por conhecimento consolidado) — embasa a regra 10 (mecanismos de correção antes do lançamento em cliente instalado); confirmada pelas restrições de ciclo de vida e distribuição do guia de arquitetura móvel listado abaixo.

**Artigos/papers**

- Martin Fowler, "Presentation Domain Data Layering" — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: três camadas lógicas (apresentação, domínio, dados), dependências de cima para baixo, camadas lógicas e não físicas, times por camada como antipadrão, módulos por domínio.

**Sites/guias de referência**

- Android Developers, "Guide to app architecture" — https://developer.android.com/topic/architecture — embasa: restrições de recursos e lançamento fora de ordem, não guardar estado em componentes, separação de responsabilidades, interface guiada por modelos de dados, fonte única de verdade, fluxo unidirecional, camadas de interface/dados/domínio (domínio opcional), persistir dados para uso intermitente.
- Android Developers, "Recommendations for Android architecture" — https://developer.android.com/topic/architecture/recommendations — embasa: recomendações marcadas como orientação adaptável (nota minoritária), camada de domínio recomendada só em apps grandes, medição de desempenho de inicialização.
- web.dev, "Web Vitals" — https://web.dev/articles/vitals — embasa: limiares de qualidade (2,5 s para maior conteúdo visível, 200 ms para latência de interação, 0,1 de deslocamento de layout), avaliação no percentil 75 separando móvel e desktop, dados de campo versus laboratório.
- web.dev, "Rendering on the Web" — https://web.dev/articles/rendering-on-the-web — embasa: trade-offs entre renderização no servidor, no build e no cliente, custo de script em aparelho fraco, escolha híbrida por página, medir antes de decidir.
- MDN Web Docs, "Progressive Enhancement" (glossário) — https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement — embasa: melhoria progressiva versus degradação elegante, detecção de recurso, funcionalidade essencial sem script.
