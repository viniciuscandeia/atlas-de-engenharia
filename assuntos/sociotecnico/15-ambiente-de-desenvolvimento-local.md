---
assunto: sociotecnico
topico: ambiente-de-desenvolvimento-local
resumo: "Como dar ao desenvolvedor um ambiente funcional, reproduzível e rápido: setup declarado no repositório, estratégias para dependências externas, local versus remoto/efêmero, fidelidade versus velocidade e combate à deriva."
quando_ler: "ao projetar ou revisar como um desenvolvedor clona o repositório, sobe o sistema e o altera; ao decidir como rodar localmente um sistema com muitas dependências; ao escolher entre ambiente local, remoto ou efêmero."
relacionados: [sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/14-ciclos-de-feedback-rapido, sociotecnico/16-onboarding-de-desenvolvedores, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, testes-e-qualidade, infraestrutura-e-runtime, entrega-continua, seguranca-por-design]
---
# Ambiente de desenvolvimento local

## Conceitos

**Ambiente de desenvolvimento** é o conjunto de ferramentas, runtimes, serviços de apoio, dados e configuração em que o desenvolvedor edita, executa, depura e testa o sistema antes de integrar. O alvo é o **laço interno** (editar, executar, observar), que deve responder em segundos; o laço externo (CI, homologação) confirma, mas não substitui o interno. Ver [ciclos de feedback rápido](./14-ciclos-de-feedback-rapido.md).

Grandezas que definem a qualidade do ambiente:

- **Tempo até a primeira execução (TTFR)**: do clone limpo até o sistema rodando e um teste passando. É a métrica central; o onboarding ([16](./16-onboarding-de-desenvolvedores.md)) herda esse número.
- **Reprodutibilidade**: duas pessoas, ou a mesma pessoa em duas máquinas, obtêm o mesmo ambiente a partir da mesma declaração.
- **Deriva (drift)**: afastamento gradual entre o ambiente real de uma pessoa e o declarado (versões instaladas à mão, estado residual, dados velhos, configuração local não versionada).
- **Fidelidade**: quão parecido o ambiente é com produção em versão de componentes, topologia, dados e comportamento sob falha.
- **Ambiente efêmero**: criado sob demanda, com ciclo de vida curto, descartado sem cerimônia. Pode ser local (recriado do zero) ou remoto.

**Ambiente como código**: a definição do ambiente (versões de ferramentas, serviços de apoio, comandos de preparação, portas, variáveis não sensíveis) vive no repositório, é revisada como código e é executada por um único comando. O desenvolvedor não segue um documento de passos; o documento descreve o comando.

**Três lacunas de paridade** (tempo, pessoal, ferramentas): quanto mais o ambiente de desenvolvimento usa componentes diferentes dos de produção, mais defeitos só aparecem tarde. Mas paridade total custa recursos e velocidade; o projeto do ambiente é a negociação consciente desse custo.

**Estratégias para dependências externas** (da menor para a maior fidelidade):

| Estratégia | O que é | Ganho | Custo |
|---|---|---|---|
| Dublê de teste (fake, stub) | substituto simplificado com comportamento programado | zero infraestrutura, determinístico, rápido | diverge do real; precisa de verificação de contrato |
| Emulador/simulador local | implementação local do protocolo/API do serviço de terceiro | offline, barato, sem credenciais | fidelidade parcial; mantido por terceiros ou pela equipe dona |
| Instância real local do serviço de apoio | mesmo tipo e versão de banco, fila ou cache, em contêiner ou processo | alta fidelidade para o que o código toca diretamente | consome memória e CPU; cresce com o número de serviços |
| Instância compartilhada (ambiente de desenvolvimento comum) | uma cópia viva mantida por todos | pouca carga local, topologia realista | contenção, dados sujos, quebra de um afeta todos |
| Dependências remotas com o serviço em edição local (proxy bidirecional) | a máquina local entra na malha de um ambiente remoto e atende tráfego só do serviço editado | fidelidade de topologia sem subir tudo | exige conectividade, isolamento de tráfego e coordenação de uso |
| Ambiente remoto efêmero por pessoa ou por mudança | cópia completa ou parcial provisionada sob demanda | isolamento total, recursos elásticos | custo, latência de provisionamento, depuração mais difícil |

## Regras

1. **DEVE** existir um único comando documentado que leva de um clone limpo a um sistema executável e a uma suíte mínima passando. Porque: setup em N passos manuais gera deriva e destrói o onboarding.
2. **DEVE** declarar no repositório as versões de linguagens, ferramentas e serviços de apoio, e o ambiente DEVE ser construído a partir dessa declaração. Porque: versão implícita ("o que estiver instalado") é a causa nº 1 de "na minha máquina funciona".
3. **DEVE** tornar o comando de preparação idempotente e reentrante (rodar de novo conserta ou confirma, nunca piora). Porque: setup interrompido a meio é situação normal, não exceção.
4. **DEVE** manter segredos fora da declaração versionada e fornecer valores de desenvolvimento não sensíveis por padrão (ver [gestão de segredos](../seguranca-por-design/)). Porque: ambiente reproduzível não pode depender de credenciais de produção nem vazá-las.
5. **DEVE** usar, para serviços de apoio com os quais o código interage de forma profunda (persistência, mensageria, cache), o mesmo tipo e a mesma versão maior de produção. Porque: um substituto "leve" com semântica diferente deixa passar defeitos que só aparecem em produção.
6. **DEVE** medir o TTFR e o tempo do laço interno e tratá-los como orçamento com dono (ver [medição de DX](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md)). Porque: o que não é medido degrada em silêncio.
7. **DEVE** dar um dono explícito ao ambiente de cada serviço: quem muda o serviço mantém seu dublê, emulador, dados de semente e arquivo de ambiente ([ownership](./06-ownership-de-codigo-e-servicos.md)). Porque: ambiente mantido "por todos" não é mantido por ninguém.
8. **DEVE** exercitar o setup em automação (job recorrente que parte de uma máquina ou contêiner limpo e roda o comando único mais a suíte mínima). Porque: é a única defesa confiável contra deriva da própria declaração.
9. **DEVERIA** permitir subir um subconjunto do sistema: o serviço em edição mais o fecho mínimo de dependências diretas, com o resto substituído por dublê, emulador ou remoto. Porque: subir tudo não escala além de poucos serviços.
10. **DEVERIA** oferecer ao menos dois níveis de execução explícitos (por exemplo: "mínimo com dublês" e "completo com instâncias reais"), escolhidos por flag, não por edição de código. Porque: a fidelidade ideal depende da tarefa.
11. **DEVERIA** manter dados de desenvolvimento gerados por script a partir de um esquema de semente versionado, pequeno, sintético e sem dados pessoais reais. Porque: cópias de produção em notebooks são risco de privacidade e envelhecem sem aviso (estratégia de dados de teste em [testes-e-qualidade](../testes-e-qualidade/)).
12. **DEVERIA** fixar versões com arquivo de travamento e atualizar de forma deliberada e frequente. Porque: travar evita surpresas; nunca atualizar vira dívida que explode de uma vez.
13. **DEVERIA** recarregar automaticamente (recompilação e reinício incrementais) ao salvar o código. Porque: reduz o laço interno de minutos a segundos.
14. **DEVERIA** dar aos desenvolvedores um comando de diagnóstico ("doctor") que verifica versões, portas, serviços e configuração e imprime a correção, e um comando de reset total. Porque: boa parte dos problemas de ambiente vem de estado local acumulado; reset barato evita horas de investigação.
15. **DEVERIA** padronizar portas e nomes de serviço locais e permitir sobrescrita por variável, para evitar colisão entre projetos e entre cópias do mesmo projeto. Porque: múltiplas tarefas em paralelo são rotina.
16. **DEVERIA** tratar o ambiente de desenvolvimento como produto interno quando houver mais de um time: com dono, canal de suporte, versão e notas de mudança ([plataforma interna](./08-plataforma-interna-como-produto.md)). Porque: sem isso cada time reinventa e deriva.
17. **EVITAR** depender de uma instância compartilhada viva como único meio de rodar o sistema. Porque: uma quebra bloqueia todos, e ninguém reproduz defeitos localmente.
18. **EVITAR** dublês sem verificação de contrato contra o serviço real. Porque: o dublê vira especificação paralela e mente em silêncio (ver [apis-e-contratos](../apis-e-contratos/)).
19. **EVITAR** código com ramos `se ambiente == desenvolvimento` espalhados. Porque: cria caminhos nunca exercitados em produção; troque por injeção de dependência e configuração na borda ([design-de-codigo](../design-de-codigo/)).
20. **EVITAR** documentos de setup longos como mecanismo principal. Porque: apodrecem; o código executável é a documentação verdadeira e o texto só explica o porquê e as exceções.
21. **EVITAR** exigir hardware que a maioria das máquinas da equipe não suporta sem oferecer alternativa remota. Porque: transforma o ambiente em barreira de acesso.

Gestão de segredos: ver [seguranca-por-design](../seguranca-por-design/). Paridade entre ambientes implantados, infraestrutura como código e configuração em runtime: ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/). Hermeticidade e dados de teste: ver [testes-e-qualidade](../testes-e-qualidade/). Este tópico não os explica.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema tem poucos serviços e cabe na máquina típica da equipe | Ambiente local completo, declarado como código, com instâncias reais dos serviços de apoio | Suba subconjunto local e trate o restante abaixo |
| Muitos serviços; o time altera um ou dois | Execução local só do serviço em edição, vizinhos por dublê/emulador ou por proxy para ambiente remoto compartilhado | Ambiente remoto efêmero por pessoa |
| Dependência é serviço de terceiro ou de nuvem sem versão local | Emulador local se existir e a fidelidade bastar; senão dublê com teste de contrato; senão sandbox do terceiro | Instância remota dedicada por desenvolvedor |
| Defeito só reproduz com topologia, volume ou configuração reais | Ambiente remoto efêmero ou proxy para ambiente remoto, temporariamente | Reproduza localmente com dados sintéticos escalados |
| Máquina local não executa a pilha (arquitetura de CPU, sistema operacional, memória) | Ambiente remoto com editor local conectado | Aumente recursos locais ou reduza o escopo do ambiente |
| Equipe grande, onboarding frequente, hardware heterogêneo | Ambiente remoto padronizado, pré-construído, com imagem versionada | Imagem de ambiente local padronizada |
| Trabalho exige offline, latência mínima ou depuração passo a passo intensa | Prefira local | Remoto com túnel e depurador remoto |
| Revisão de mudança precisa de demonstração integrada | Ambiente efêmero por mudança, destruído ao fechar a mudança | Ambiente compartilhado de pré-integração com fila de uso |
| Instância compartilhada com serviços "emprestados" em edição local | Mecanismo de reserva (lease) por serviço, com dono e prazo visíveis | Ambiente remoto por pessoa |
| TTFR acima de ~30 min ou laço interno acima de ~10 s | Trate como defeito: meça por etapa, cacheie, pré-construa imagens, reduza o escopo | Mantenha, e registre o custo |
| Fidelidade com produção vs. velocidade | Escolha por risco: fidelidade alta onde o código interage com semântica do componente (transações, ordenação, expiração); baixa onde só passa dados | Dois níveis selecionáveis |

> Nota (posição minoritária): o método dos doze fatores recomenda paridade estrita, inclusive tipo e versão dos serviços de apoio em todos os ambientes, e rejeita substitutos leves mesmo com adaptadores. A prática dominante em sistemas com muitos serviços é paridade seletiva (alta onde importa, dublê onde não), porque rodar tudo com instâncias reais deixa de caber localmente. Adote a paridade estrita para os serviços de apoio que o serviço em edição toca diretamente e a seletiva para o resto.

> Nota (posição minoritária): há relatos de organizações que migraram do remoto para o local e outras no sentido inverso. Não há vencedor universal; o remoto ganha em elasticidade e isolamento, o local em latência e depuração. Decida por tamanho do sistema, hardware da equipe e custo, não por moda. Vale também que executar tudo em contêineres não é abstração de custo zero: há equipes que preferem execução nativa isolada por linguagem para o código em edição e contêineres só para serviços de apoio.

## Checklist

**Ao planejar**

- [ ] Definido o comando único de preparação e o comando único de execução, ambos no repositório.
- [ ] Versões de ferramentas e serviços de apoio declaradas e travadas.
- [ ] Meta de TTFR e de laço interno definida e medição prevista.
- [ ] Mapa de dependências externas com a estratégia escolhida para cada uma (dublê, emulador, real local, compartilhada, remota) e o motivo.
- [ ] Níveis de execução definidos (mínimo e completo) e seleção por flag.
- [ ] Origem dos dados de desenvolvimento: script de semente sintético, sem dados pessoais reais.
- [ ] Tratamento de segredos para desenvolvimento definido sem credenciais de produção.
- [ ] Alternativa remota para quem não tiver hardware compatível.
- [ ] Dono do ambiente de cada serviço e canal de suporte nomeados.
- [ ] Job recorrente que valida o setup a partir do zero.

**Ao revisar**

- [ ] Um clone limpo, em máquina nova ou contêiner descartável, chega ao sistema rodando sem ajuda humana?
- [ ] O comando de preparação é idempotente? Rodar duas vezes dá o mesmo resultado?
- [ ] Todo dublê tem teste de contrato contra o serviço real ou o emulador?
- [ ] Alguma versão de ferramenta ou serviço está implícita ("o que instalar")?
- [ ] Algum código ramifica por tipo de ambiente fora da borda de configuração?
- [ ] Os dados de semente carregam dados pessoais reais?
- [ ] Há comando de diagnóstico e de reset total?
- [ ] Portas e nomes colidem entre projetos ou entre cópias do mesmo projeto?
- [ ] O TTFR e o laço interno estão dentro da meta e a tendência é estável?
- [ ] A instância compartilhada tem lease, limpeza periódica e dono?
- [ ] A documentação de setup descreve só o porquê e as exceções, não os passos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| README com 40 passos manuais e comentário "se falhar, pergunte ao fulano" | Transformar em comando único idempotente; o README só aponta para ele e explica exceções |
| "Na minha máquina funciona" recorrente; versões diferentes entre pessoas | Declarar e travar versões; construir o ambiente a partir da declaração; validar em automação |
| Banco local simplificado, diferente do de produção, com defeitos que só aparecem depois | Mesma classe e versão do componente de produção para o que o código toca diretamente |
| Todos dependem de um ambiente compartilhado e ele vive quebrado ou sujo | Ambiente local ou efêmero por pessoa; compartilhado só para integração, com lease e limpeza |
| Subir o sistema exige dezenas de serviços e 32 GB de memória | Subconjunto mínimo mais dublês/emulador/proxy para remoto; níveis de execução |
| Dublê desatualizado: testes passam, produção falha | Teste de contrato nos dois lados; mesmo dono mantém serviço e dublê |
| Dump de produção em notebook para "ter dados reais" | Dados sintéticos de semente versionados; mascaramento obrigatório se for inevitável usar origem real |
| Ramos `se desenvolvimento` espalhados pelo código | Injeção de dependência e configuração na borda; mesmo código em todos os ambientes |
| Primeira execução leva horas; novos contratados ficam dias sem rodar o sistema | Medir TTFR por etapa, pré-construir imagens, cachear dependências, reduzir escopo |
| Reset do ambiente só funciona reinstalando a máquina | Comando de reset total e ambiente descartável |
| Ambiente "oficial" que ninguém usa; cada um monta o seu | Tratar como produto interno: ouvir os usuários, medir adoção, corrigir fricção |
| Ambiente remoto lento, sem depurador, com custo sem teto | Túnel de portas e depurador remoto; desligamento automático por inatividade; orçamento por pessoa |
| Ambiente de setup quebra a cada mudança de dependência e ninguém percebe | Job recorrente que parte do zero e alerta o dono |

## Exemplo agnóstico

Declaração do ambiente, versionada no repositório (pseudocódigo neutro):

```
ambiente "servico-pedidos":
  ferramentas:
    runtime_linguagem: "12.4"          # versão travada
    gerenciador_deps:  "travado por arquivo de lock"
  servicos_de_apoio:                    # mesmo tipo e versão maior de produção
    banco_relacional: { versao_maior: 16, volume: efemero_ou_persistente }
    cache_em_memoria: { versao_maior: 7 }
  dependencias_externas:
    catalogo:     { modo_padrao: dubla,       contrato: "contratos/catalogo.v3" }
    pagamentos:   { modo_padrao: emulador,    contrato: "contratos/pagamentos.v2" }
    clientes:     { modo_padrao: dubla,       alternativa: proxy_remoto }
  niveis:
    minimo:   [servico, banco_relacional, dubla(catalogo), emulador(pagamentos)]
    completo: [servico, banco_relacional, cache_em_memoria, instancias_reais(*)]
  dados:
    semente: "dev/semente/*.sintetico"   # gerada por script, sem dados pessoais
  portas:    { servico: ${PORTA_SERVICO:-18080} }
  preparacao: [instalar_ferramentas, subir_servicos_de_apoio, migrar_esquema, carregar_semente]
  verificacao: [teste_fumaca_local]
```

Comandos expostos (um verbo por intenção):

```
dev preparar            # idempotente: constrói o ambiente do zero ou o conserta
dev subir [--nivel minimo|completo]
dev diagnosticar        # versões, portas, serviços, configuração, com a correção sugerida
dev reiniciar-do-zero   # destrói estado local e recria
dev remoto criar|apagar # ambiente efêmero remoto equivalente, com desligamento por inatividade
```

Validação recorrente (automação):

```
a cada noite e a cada mudança na declaração:
  inicia máquina limpa
  dev preparar
  dev subir --nivel minimo
  executa teste_fumaca_local
  mede TTFR por etapa e publica
  se falhar ou TTFR > meta: alerta o dono do ambiente
```

Regra de escolha em tempo de projeto, para cada dependência: (1) o código depende de semântica específica do componente? usar instância real local; (2) é serviço de terceiro? emulador se bastar, senão dublê com contrato; (3) é serviço interno de outro time? dublê gerado do contrato ou proxy para ambiente remoto; (4) nada cabe local? ambiente remoto efêmero com editor local conectado.

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 3 (Knowledge Sharing) — https://abseil.io/resources/swe-book/html/ch03.html — embasa: onboarding e fricção do desenvolvedor, documentação junto ao código, atribuição de ferramentas automáticas e custo de depender de uma só pessoa (uso indireto; o capítulo não trata de ambientes). O cap. 25 (Compute as a Service), aberto em https://abseil.io/resources/swe-book/html/ch25.html, só tangencia o tema (contêineres como abstração do ambiente) e não foi usado como base de regra.
- Jez Humble, David Farley, *Continuous Delivery* (não aberto: citado por conhecimento consolidado), cap. 11 (gerenciando infraestrutura e ambientes) e cap. 2 (gerenciamento de configuração) — embasa: configuração e ambientes versionados, ambientes parecidos, mesmo processo de implantação em todos os lugares. Confirmado pelos padrões abertos em https://continuousdelivery.com/implementing/patterns/ (site do livro: versionamento de configuração, ambientes semelhantes, "deploy the same way to every environment", smoke tests).

**Artigos/papers**

- InfoQ, "Lyft: cloud-based local development" (notícia sobre a experiência do Lyft com ambientes locais e na nuvem) — https://www.infoq.com/news/2022/03/lyft-cloud-local-dev — embasa: ida e volta entre ambiente local e remoto conforme cresce o número de serviços, foco no laço interno em segundos, execução nativa isolada por linguagem, orquestração local por serviço, datastores locais com dados de semente mantidos pelos donos dos serviços.

**Blogs**

- Chris Richardson, "Local vs. cloud-based development" — https://microservices.io/post/development/2023/04/16/local-vs-cloud-ide.html — embasa: local como padrão; nuvem quando a pilha não roda localmente (arquitetura de CPU, outro sistema operacional); custos de latência e download no remoto.
- Facets, "Overcoming local development hurdles in microservices with environment leasing" — https://www.facets.cloud/blog/overcoming-local-development-hurdles-in-microservices-with-environment-leasing — embasa: limites do ambiente local com muitos serviços, deriva em relação à nuvem, dublês para serviços sem pacote local, reserva (lease) de serviços em ambiente compartilhado com proxy bidirecional.
- Martin Fowler, "Test Double" — https://martinfowler.com/bliki/TestDouble.html — embasa: taxonomia de dublês (dummy, fake, stub, spy, mock) usada na tabela de estratégias.

**Sites/guias de referência**

- The Twelve-Factor App, "Dev/prod parity" — https://12factor.net/dev-prod-parity — embasa: três lacunas (tempo, pessoal, ferramentas), mesmo tipo e versão de serviços de apoio, crítica a substitutos leves (posição estrita registrada na nota minoritária).
- Development Containers Specification — https://containers.dev/ — embasa: ambiente de desenvolvimento declarado como contêiner, execução local ou remota, reutilização por features e templates.
- Development Containers, referência de `devcontainer.json` — https://containers.dev/implementors/json_reference/ — embasa: ciclo de vida de comandos de preparação (criação, atualização, início, conexão), encaminhamento de portas, variáveis, requisitos mínimos de hardware e composição de múltiplos serviços.
