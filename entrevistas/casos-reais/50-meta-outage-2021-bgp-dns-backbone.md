---
categoria: casos-reais
slug: meta-outage-2021-bgp-dns-backbone
titulo: "Meta: comando de manutenção derruba o backbone e o DNS some da internet"
empresa: "Meta (Facebook)"
ano: 2021
dificuldade: senior
frequencia: alta
atlas: [infraestrutura-e-runtime/19-dns, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, entrega-continua/14-governanca-de-mudancas]
---

# Meta: comando de manutenção derruba o backbone e o DNS some da internet

## Contexto e escala

Em 4 de outubro de 2021, Facebook, Instagram e WhatsApp (todos da Meta) ficaram fora do ar globalmente. O post de engenharia de Santosh Janardhan descreve a infraestrutura envolvida: um **backbone**, a rede própria que liga todas as instalações de computação, formado por "dezenas de milhares de milhas" de fibra óptica cruzando o globo. Há dois tipos de instalação: data centers enormes, com milhões de máquinas que guardam dados e rodam a carga pesada, e instalações menores que conectam o backbone à internet e às pessoas. Quando um app abre o feed, o pedido vai ao local mais próximo e daí, pelo backbone, a um data center grande.

As instalações menores também respondem consultas DNS: os servidores de nomes autoritativos da Meta ficam em endereços IP conhecidos, anunciados ao resto da internet por **BGP** (protocolo que informa a cada rede por onde alcançar cada bloco de endereços). Duração: o post da Meta não traz horas. Pela observação externa da Cloudflare (outra empresa), `facebook.com` deixou de resolver no resolvedor 1.1.1.1 por volta das 15:50 UTC e voltou por volta das 21:20 UTC, ou seja, cerca de 5h30.

## O problema

Durante uma manutenção de rotina, um comando destinado a **avaliar a disponibilidade da capacidade do backbone** global derrubou, sem querer, todas as conexões do backbone, desconectando os data centers do mundo inteiro. Os sistemas da Meta têm uma ferramenta de **auditoria** que deveria barrar comandos assim, mas um bug nela impediu que o comando fosse parado.

Isso gerou uma segunda falha, que piorou tudo: sem conseguir falar com os data centers, os servidores DNS das instalações menores retiraram seus próprios anúncios BGP. O resultado nas palavras do post: os servidores DNS ficaram inalcançáveis embora estivessem operacionais, e ninguém na internet mais achava os servidores da Meta. Depois vieram dois obstáculos de recuperação: não dava para entrar nos data centers pelos meios normais (a rede estava fora, incluindo o acesso fora de banda), e a perda do DNS quebrou muitas ferramentas internas usadas para investigar e resolver quedas.

## Por que a solução óbvia falhou

Quatro defesas razoáveis, todas insuficientes:

1. **Auditar o comando antes de executá-lo.** Existia, mas a ferramenta de auditoria tinha um bug e não impediu. Uma única barreira de proteção, sem segunda camada independente, é um ponto único de falha (**inferência**: o post não diz se havia outra checagem).
2. **Health check que retira o DNS do ar quando a instalação perde os data centers.** A regra é sensata para uma instalação isolada com problema de rede: sai de rotação e os clientes usam outra. Aplicada quando **todas** as instalações perdem os data centers ao mesmo tempo, ela retira todo o DNS junto. A defesa local não enxerga que o problema é global (**inferência** sobre o raciocínio; o fato de a regra existir e disparar vem do post).
3. **Acesso remoto e ferramentas internas.** Dependiam da mesma rede e do mesmo DNS que caíram. O acesso fora de banda também estava indisponível.
4. **Segurança física e lógica forte.** A Meta registra que o endurecimento contra acesso não autorizado atrasou a recuperação: as instalações são difíceis de entrar e o hardware é difícil de modificar mesmo com acesso físico. A empresa considera a troca válida: muito mais segurança no dia a dia contra uma recuperação mais lenta num evento raro.

## Solução recomendada

O post descreve o que aconteceu e como a Meta se recuperou. Não há um redesenho completo, só compromissos e um mecanismo de recuperação que funcionou.

**Recuperação.** Engenheiros foram enviados fisicamente aos data centers para depurar e reiniciar os sistemas, o que levou tempo por causa dos protocolos de acesso. Só então a conectividade do backbone foi restabelecida. Em seguida, em vez de religar tudo de uma vez, a Meta fez a **volta escalonada**: reverter de repente quedas de consumo de energia "na faixa de dezenas de megawatts" poderia pôr em risco desde sistemas elétricos até caches. Isso foi viável por causa dos **exercícios "storm"** que a empresa roda há tempos: simular uma falha grande tirando do ar um serviço, um data center ou uma região inteira, e estressar toda a infraestrutura e o software envolvidos.

**Compromissos declarados:** revisão extensa pós-incidente, reforço de testes e exercícios, e simular no futuro a perda do backbone global (nunca havia sido um storm).

```mermaid
flowchart TD
    A["Manutenção: comando avalia capacidade do backbone"] --> B{"Auditoria do comando"}
    B -->|"bug: não barra"| C["Todas as conexões do backbone caem"]
    C --> D["Data centers desconectados entre si e da internet"]
    C --> E["Servidores DNS das instalações menores não alcançam os data centers"]
    E --> F["Regra de saúde: retirar anúncios BGP"]
    F --> G["Servidores DNS inalcançáveis, mesmo rodando"]
    G --> H["Internet não encontra os serviços"]
    D --> I["Acesso remoto e ferramentas internas também caem"]
    G --> I
    I --> J["Engenheiros vão fisicamente aos data centers"]
    J --> K["Backbone restabelecido"]
    K --> L["Religação escalonada, treinada nos exercícios storm"]
```

## Resultados

A fonte não traz ganhos numéricos, porque é um relato de incidente. O que ela afirma:

- Os serviços voltaram "relativamente rápido" depois de restabelecido o backbone e **sem novas falhas sistêmicas**, atribuído ao preparo dos exercícios storm.
- A Meta não tem número de duração nem de impacto no post. A janela de cerca de 5h30 acima é medição da Cloudflare sobre a disponibilidade do DNS, não da Meta.
- Medida de outra empresa (Cloudflare): durante a queda, os resolvedores públicos receberam cerca de 30 vezes mais consultas do que o normal, porque apps e usuários tentavam de novo sem parar. Isso mostra o efeito colateral de retry em escala sobre terceiros.

## Lição reaproveitável

Padrão: **comandos de infraestrutura perigosos precisam de barreira dupla, e os caminhos de recuperação não podem depender do que está quebrado.**

1. **Defesa em profundidade para operações destrutivas.** Auditoria é uma camada. Some limites de impacto (por exemplo, nunca remover mais que uma fração da capacidade, em lotes), simulação (dry-run) e aprovação para ações globais. A falha foi uma barreira só com bug.
2. **Health check local não pode concluir "eu estou doente" quando todos estão doentes.** Antes de retirar o próprio anúncio, considere se uma fração mínima dos pares seguirá de pé (**inferência**: é uma proposta, o post não diz como a Meta mudou a regra). O mecanismo de segurança vira o amplificador da falha.
3. **Acesso de emergência (fora de banda) e ferramentas de diagnóstico em domínio de falha separado** do produto: sem depender do mesmo DNS, da mesma rede, da mesma autenticação.
4. **Religação escalonada e ensaiada.** Voltar tudo de uma vez causa surto de carga (e, aqui, de energia). Exercícios que desligam um data center ou região treinam a equipe; o caso mostra o limite: o cenário "backbone global" nunca tinha sido ensaiado.
5. **Registre o trade-off de segurança.** Segurança física forte atrasa recuperação. Decida e documente quanto vale, e ensaie o acesso de emergência.

**Quando aplicar:** infraestrutura global, serviços com muitos pontos de entrada, qualquer plano de controle que muda a rede. **Quando não aplicar com todo o rigor:** sistemas pequenos, de região única e baixo risco; barreira dupla e exercícios de falha global custam caro e só se pagam quando o raio de impacto é grande.

## Como usar numa entrevista

Cite em: "o que você faria se o site inteiro saísse do ar e as ferramentas de operação também?", "como proteger uma mudança de configuração global", "projete um sistema de DNS/balanceamento global", "o que é blast radius" e em perguntas sobre postmortems de incidentes grandes.

Frase pronta: "No outage de 2021 da Meta, um comando de manutenção derrubou o backbone e a auditoria que deveria barrá-lo tinha um bug. Aí o DNS retirou os próprios anúncios BGP ao perder os data centers, e as ferramentas de recuperação dependiam desse mesmo DNS, então foi preciso ir fisicamente aos data centers. A lição é ter barreira dupla para comandos globais, health check que não se desligue quando todos falham ao mesmo tempo, e acesso de emergência independente do que pode quebrar."

Aprofundamentos que o entrevistador pode puxar: o que é BGP e por que retirar o anúncio some com o endereço; como projetar o acesso fora de banda; como religar um sistema gigante sem um surto de carga; quanto de segurança trocar por velocidade de recuperação.

## Ligações com o Atlas

- [DNS](../../assuntos/infraestrutura-e-runtime/19-dns.md): a resolução de nomes e o que acontece quando os servidores autoritativos somem.
- [Redundância e domínios de falha](../../assuntos/resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha.md): por que backbone, DNS e ferramentas de operação não podem compartilhar o mesmo domínio de falha.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): o health check que retira o nó e como ele pode se tornar amplificador.
- [Estabilidade estática e planos de controle e de dados](../../assuntos/resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md): operar sem depender de um plano de controle que está fora.
- [Chaos engineering](../../assuntos/resiliencia-e-tolerancia-a-falhas/20-chaos-engineering.md): os exercícios storm como treino de falha em escala.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): como o relato público estrutura causa, agravantes e ações.
- [Governança de mudanças](../../assuntos/entrega-continua/14-governanca-de-mudancas.md): barreiras para mudanças de alto impacto.
- Pergunta relacionada: [Mudança de configuração derrubou tudo](../incidentes/13-mudanca-de-configuracao-derrubou-tudo.md).

## Referências

**Artigos/papers**
- Santosh Janardhan (Meta), *More details about the October 4 outage* — https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/ — embasa: backbone, bug na auditoria, retirada dos anúncios BGP pelo DNS, obstáculos de acesso, religação escalonada e exercícios storm (fonte primária da empresa)

**Blogs**
- Santosh Janardhan (Meta), *Update about the October 4th outage* — https://engineering.fb.com/2021/10/04/networking-traffic/outage/ — embasa: primeiro comunicado (mudança de configuração nos roteadores do backbone, sem atividade maliciosa); fonte primária da empresa
- Cloudflare, *Facebook disappeared from the Internet* — https://blog.cloudflare.com/october-2021-facebook-outage/ — embasa: visão externa (anúncios BGP retirados, SERVFAIL, horários em UTC, 30 vezes mais consultas DNS)

**Sites/guias de referência**
- IETF, *RFC 4271, A Border Gateway Protocol 4 (BGP-4)*, seção 3 — https://www.rfc-editor.org/rfc/rfc4271.txt — embasa: o que é retirar uma rota (campo de rotas retiradas na mensagem UPDATE)
