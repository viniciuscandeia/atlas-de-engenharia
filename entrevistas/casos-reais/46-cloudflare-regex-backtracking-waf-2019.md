---
categoria: casos-reais
slug: cloudflare-regex-backtracking-waf-2019
titulo: "Cloudflare: regex com backtracking derruba o edge inteiro e rollout em etapas"
empresa: "Cloudflare"
ano: 2019
dificuldade: pleno
frequencia: alta
atlas: [entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/14-governanca-de-mudancas, entrega-continua/12-rollback-e-roll-forward, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, seguranca-por-design/04-validacao-como-defesa-e-injecao, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes]
---

# Cloudflare: regex com backtracking derruba o edge inteiro e rollout em etapas

## Contexto e escala

A Cloudflare opera uma rede de borda (CDN, proxy reverso e firewall de aplicação web, o WAF) em mais de 180 cidades. Todo o tráfego HTTP/HTTPS dos clientes passa pelos servidores da borda, e o WAF inspeciona cada requisição com regras gerenciadas. No post-mortem de 2 de julho de 2019, a empresa conta que tratou 476 pedidos de mudança do WAF Managed Rules nos 60 dias anteriores, algo como um a cada três horas. O WAF seguia um caminho de publicação próprio, sem o rollout em etapas do software comum, porque a equipe precisava reagir rápido a ameaças novas. As regras viajam por um armazém chave-valor distribuído (o Quicksilver) que, segundo a fonte, leva em média 350 mudanças por segundo e entrega a todas as máquinas com p99 de 2,29 s.

## O problema

Em 2 de julho de 2019, às 13:42 UTC, uma regra nova do WAF foi implantada automaticamente no mundo todo, depois de o pull request ser aprovado e o CI ficar verde. A regra continha uma expressão regular que, em certas entradas, provocava backtracking explosivo. Os servidores que atendem HTTP/HTTPS chegaram a quase 100% de CPU (a fonte diz "nearly 100%", sem percentual exato) e a Cloudflare perdeu 80% do tráfego, com clientes vendo páginas 502. A fonte descreve a indisponibilidade como de 27 minutos. O primeiro alerta (PagerDuty) veio cerca de três minutos após o deploy; às 14:00 o WAF foi apontado como causa, às 14:07 foi executado o desligamento global do WAF e às 14:09 tráfego e CPU voltaram ao normal. O WAF só foi religado globalmente às 14:52, depois de testes numa única cidade.

O trecho central da expressão era do tipo `.*(?:.*=.*)`. No apêndice, o post simplifica a análise para `.*.*=.*` e mostra a contagem de passos do motor: `x=x` leva 23 passos, `x=` seguido de 20 `x` leva 555, e 20 `x` sem o `=` levam 4.067. Com um `;` no fim, os mesmos casos vão a 90 e 5.353 passos. O custo cresce de forma não linear com o tamanho da entrada.

Por que isso trava a CPU: cada `.*` é guloso, consome o máximo possível, e quando o `=` não aparece no fim da string o motor volta atrás e testa as combinações de divisão da entrada entre os dois `.*`. Quantificadores preguiçosos (`.*?`) não resolvem: a fonte mostra que `.*?.*?=.*?;` continua com 555 e 5.353 passos nos mesmos casos.

## Por que a solução óbvia falhou

A solução óbvia seria confiar nas defesas habituais: revisão de código, CI e testes. Nenhuma pegou o problema, pelos motivos que a própria fonte lista entre os 11 fatores contribuintes:

- A suíte de testes não media consumo de CPU. Os logs mostraram que o tempo de execução dos testes não aumentou com a regra problemática.
- O motor de regex em uso não tinha garantia de complexidade (backtracking).
- Uma proteção que limitava o CPU gasto por regex tinha sido removida por engano, semanas antes, num refatoramento do WAF cujo objetivo era justamente reduzir CPU.
- O WAF tem um "modo simulate", que roda a regra sobre tráfego real sem bloquear nada para medir falsos positivos; a regex continua executando e gastando CPU, então esse modo mede acerto, não custo.
- O procedimento operacional padrão permitia que uma mudança não emergencial fosse global de imediato, sem passar por etapas de exposição (a fonte cita a escada interna DOG, PIG, canários e global).
- O rollback exigia recompilar o build do WAF duas vezes, o que demorou. O primeiro alerta global também demorou, a página de status foi atualizada tarde e o acesso dos próprios engenheiros aos sistemas foi dificultado (credenciais expiradas por segurança, bypass pouco treinado, Dashboard e API atrás da própria borda).

O ponto de projeto é que o caminho de entrega mais rápido da empresa era também o de maior raio de impacto, e não tinha nenhum dos freios do caminho lento.

## Solução recomendada

O que a Cloudflare fez de fato, na ordem do post: primeiro, o "kill switch" global do WAF, proposto às 14:02 e executado às 14:07, que devolveu o serviço às 14:09; depois, as correções estruturais. A lista de remediação tem sete itens:

1. Reintroduzir a proteção contra consumo excessivo de CPU por regex (concluído na data do post).
2. Inspecionar manualmente as 3.868 regras do WAF Managed Rules em busca de outros casos de backtracking (inspeção concluída).
3. Incluir profiling de desempenho de todas as regras na suíte de testes (prazo informado: 19 de julho).
4. Migrar para o motor re2 ou para o motor de regex do Rust, ambos com garantia de tempo de execução (prazo informado: 31 de julho). A fonte cita como referência o algoritmo de Ken Thompson (1968), que compila a regex para um autômato e casa em tempo linear no tamanho da entrada.
5. Mudar o procedimento padrão para exigir rollout em etapas, preservando a possibilidade de deploy global emergencial contra ataques ativos.
6. Criar uma forma de emergência de tirar o Dashboard e a API de dentro da borda da Cloudflare.
7. Automatizar a atualização da página de status.

No longo prazo, o post fala em migrar o WAF de Lua para um novo motor de firewall.

```mermaid
flowchart TD
    A["Regra nova de WAF"] --> B["CI: testes funcionais verdes"]
    B --> C["Quicksilver propaga a toda a borda em segundos"]
    C --> D["Regex com backtracking executa em cada requisição"]
    D --> E["CPU perto de 100% em todos os PoPs"]
    E --> F["502 e perda de 80% do tráfego"]
    F --> G["Kill switch global do WAF"]
    G --> H["Recuperação em minutos"]
    A -. "depois do incidente" .-> I["Profiling de CPU por regra no CI"]
    I --> J["Rollout em etapas: poucos PoPs, depois todos"]
    J --> K["Motor com tempo garantido: re2 ou Rust"]
    K --> L["Limite de CPU por regex reativado"]
```

O motor em si é só metade da correção. A outra metade é fazer com que um erro de uma regra afete uma fração da frota (rollout em etapas) e que a execução de cada regra tenha teto de custo (motor sem backtracking e limite de CPU). O README do RE2 resume a mesma ideia: foi projetado para processar expressões de usuários não confiáveis, com tempo de casamento linear no tamanho da entrada, ao custo de não suportar backreferences nem lookaround.

## Resultados

A fonte traz os números do incidente, não ganhos mensurados posteriores: 27 minutos de indisponibilidade, 80% do tráfego perdido, CPU perto de 100%, 3.868 regras revisadas e recuperação ao desligar o WAF globalmente. O post lista as correções com prazos, mas não traz medições de depois delas; o que se pode afirmar é o que foi comprometido (proteção de CPU reativada e inspeção das regras como concluídas, o restante com prazo).

Números de outras fontes, para dar a ordem de grandeza do risco: no exemplo clássico a?^n a^n de Russ Cox, com n = 29, o Perl (backtracking) leva mais de 60 segundos, enquanto a simulação de Thompson leva cerca de 20 microssegundos; o autor atribui a diferença a O(2ⁿ) contra tempo linear por caractere (O(mn) para regex de tamanho m e texto de tamanho n). Esses números são de Cox, não da Cloudflare.

## Lição reaproveitável

Dois padrões, independentes um do outro:

1. **Todo caminho de mudança global precisa de exposição gradual, inclusive configuração e regras.** Regra de WAF, feature flag, configuração distribuída e lista de bloqueio são código em produção. Se a propagação é de segundos, o raio de impacto é o mundo inteiro. Aplicar: qualquer mecanismo de push global (configuração, regras, modelos). Manter um atalho de emergência é legítimo, desde que seja a exceção explícita e tenha dono, como a própria Cloudflare mantém para ataques ativos.
2. **Entrada que o seu sistema avalia com custo variável precisa de teto.** Regex, consultas ad hoc, expressões de usuário e parsers com recursão devem rodar em motor de tempo previsível (autômato, como re2), com timeout ou orçamento de CPU, e ter o custo medido nos testes (CI que mede CPU, não só correção).

**Quando não aplicar:** não vale migrar todo regex do sistema para re2 se a entrada é pequena, limitada e escrita por você (um `split` simples não é risco). E rollout em etapas não serve para correção de segurança urgente em que a demora expõe todos os clientes: nesse caso a decisão é consciente, com atalho e procedimento treinado, o que a Cloudflare preservou. Inferência minha: o custo de motor linear é perder backreferences e lookaround, então migrar pode obrigar a reescrever regras.

## Como usar numa entrevista

Cite em: "um deploy derrubou tudo, o que você faz?", "como lançar mudanças de configuração com segurança", "projete um WAF/API gateway", "como evitar falha em cascata no edge", "o que é ReDoS", "como você limita o raio de impacto de uma mudança".

Frase pronta: "Eu trataria regra e configuração como código: rollout em etapas com métrica de CPU e latência como gate, e kill switch testado. A Cloudflare perdeu 80% do tráfego por 27 minutos porque uma regex com backtracking foi publicada globalmente em segundos, sem canário e sem teste que medisse CPU. Eu também trocaria o motor por um com tempo linear, como re2, e colocaria teto de CPU por regra."

Aprofundamentos que o entrevistador pode puxar: o que mede o canário (CPU, taxa de 5xx, latência p99) e quanto tempo esperar; como o kill switch pode ser acionado se o plano de controle também depende da borda; como testar custo de regex (fuzz com entradas adversariais, limite de passos).

## Ligações com o Atlas

- [Entrega progressiva e verificação pós-implantação](../../assuntos/entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md): canário e rollout em etapas, o que faltou no caminho do WAF.
- [Governança de mudanças](../../assuntos/entrega-continua/14-governanca-de-mudancas.md): a SOP que permitia mudança não emergencial global.
- [Rollback e roll-forward](../../assuntos/entrega-continua/12-rollback-e-roll-forward.md): o rollback lento (recompilação em duas etapas) e o kill switch como saída.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): teto de CPU por regra como forma de isolar custo.
- [Arquitetura celular e redução do raio de impacto](../../assuntos/resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto.md): por que expor poucos PoPs primeiro limita o dano.
- [Validação como defesa e injeção](../../assuntos/seguranca-por-design/04-validacao-como-defesa-e-injecao.md): regex avaliada sobre entrada hostil e o risco de negação de serviço.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): como o texto da Cloudflare separa linha do tempo, fatores e remediação.
- Perguntas relacionadas: [Mudança de configuração derrubou tudo](../incidentes/13-mudanca-de-configuracao-derrubou-tudo.md), [Deploy quebrou parte dos usuários](../incidentes/07-deploy-quebrou-parte-dos-usuarios.md), [API gateway](../system-design/23-api-gateway.md).

## Referências

**Artigos/papers**
- Russ Cox, *Regular Expression Matching Can Be Simple And Fast* — https://swtch.com/~rsc/regexp/regexp1.html — embasa: backtracking exponencial contra simulação de Thompson em tempo linear, exemplo a?^n a^n com n = 29 (Perl mais de 60 s, Thompson cerca de 20 µs)

**Blogs**
- Cloudflare, *Details of the Cloudflare outage on July 2, 2019* — https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/ — embasa: linha do tempo, 27 minutos, 80% de perda de tráfego, contagens de passos da regex, fatores contribuintes, os sete itens de remediação, Quicksilver, 476 mudanças em 60 dias (fonte primária da empresa)

**Sites/guias de referência**
- Google, README do RE2 — https://github.com/google/re2 — embasa: motor feito para regex não confiável, tempo linear no tamanho da entrada, sem backreferences nem lookaround
