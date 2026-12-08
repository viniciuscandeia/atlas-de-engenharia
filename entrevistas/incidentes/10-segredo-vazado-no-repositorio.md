---
categoria: incidentes
slug: segredo-vazado-no-repositorio
titulo: "Uma chave de API foi commitada no repositório: qual é a resposta ao incidente?"
dificuldade: pleno
frequencia: alta
atlas: [seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes]
---

# Uma chave de API foi commitada no repositório: qual é a resposta ao incidente?

## Cenário

Numa revisão de PR (ou num alerta do scanner de segredos), alguém percebe que um commit de três dias atrás contém `AWS_SECRET_ACCESS_KEY=...` (ou uma chave de provedor de pagamento, um token de banco de dados, um token de CI). O repositório é privado, tem 60 pessoas com acesso, espelhos de CI e forks internos. A chave dá acesso a produção.

A pergunta de entrevista é sempre a mesma: **o que você faz, em que ordem, e por que não basta apagar o commit?** O erro típico do candidato júnior é começar por `git rebase` ou `git filter-repo`. O candidato sênior começa invalidando a credencial.

## Perguntas a fazer

- **Qual é a credencial e o que ela permite?** Escopo (somente leitura ou administrador), ambiente (produção ou teste), conta/tenant, se dá acesso a dados pessoais.
- **Há quanto tempo está exposta e onde?** Data do commit, branches, tags, forks, PRs, espelhos, caches de CI, imagens de contêiner, logs de build. O repositório já foi público em algum momento?
- **Quem a usa hoje?** Quais serviços, pipelines e pessoas dependem dela (determina se a rotação é trocar um valor ou coordenar dez deploys).
- **O provedor oferece rotação com sobreposição** (duas chaves válidas ao mesmo tempo) ou só uma chave ativa?
- **Existe trilha de auditoria do provedor** (ex.: logs de acesso a API, CloudTrail na AWS) cobrindo toda a janela de exposição?
- **Há obrigação legal ou contratual** (LGPD, cliente enterprise, PCI) caso se confirme uso indevido?

## Mitigação imediata

Regra: **o segredo vazado é um segredo público; invalide primeiro, investigue depois, limpe o histórico por último.**

1. **Declarar o incidente e nomear um responsável** (comandante) e um canal. Segredo vazado é incidente de segurança, não "ajuste de código".
2. **Revogar/rotacionar a credencial no provedor.** Se o provedor permite, crie a chave nova, implante-a nos consumidores e só então revogue a antiga (rotação com sobreposição) para limitar a indisponibilidade; se a credencial estiver em uso ativo por terceiros suspeitos, revogue já e aceite a indisponibilidade. A orientação do GitHub e da Truffle Security é a mesma: a rotação é a resposta principal, e apagar o código não resolve.
3. **Atualizar todos os consumidores** com o novo valor, a partir do cofre de segredos (não do chat nem de e-mail) e testar cada um.
4. **Reduzir o dano enquanto isso:** se houver tempo entre a descoberta e a rotação, restrinja a chave (política de IP, escopo mínimo, cota baixa) e ative alerta de uso anômalo.
5. **Só então** tratar o repositório: fechar o alerta como "revogado" e decidir sobre reescrita de histórico (ver Solução recomendada).

```mermaid
flowchart LR
    A[Descoberta] --> B[Declarar incidente]
    B --> C[Revogar/rotacionar no provedor]
    C --> D[Atualizar consumidores e testar]
    D --> E[Auditar uso na janela de exposição]
    E -->|uso indevido| F[Escalar: contenção, notificação, forense]
    E -->|sem uso| G[Limpar repositório se justificável]
    F --> G
    G --> H[Guardrails + postmortem sem culpados]
```

## Diagnóstico

Hipóteses ordenadas por probabilidade (o que "aconteceu de verdade" depois do vazamento), cada uma com o sinal que a confirma:

1. **Ninguém usou a chave (mais provável em repositório privado e janela curta).** Sinal: nos logs de auditoria do provedor, todas as chamadas feitas com aquela chave vêm de IPs, user agents e serviços conhecidos da empresa. Atenção: ausência de sinais só vale se os logs cobrem a janela inteira.
2. **Uso por colaborador ou sistema legítimo não previsto** (script antigo, laptop de ex-colaborador, ferramenta de terceiros com acesso ao repositório). Sinal: chamadas de origem interna, mas fora do padrão esperado; revisar quem clonou o repositório (auditoria do provedor Git) desde o commit.
3. **Uso por terceiro malicioso.** Sinais: chamadas de IPs/regiões desconhecidos; enumeração de recursos (`List*`, `Describe*`), criação de recursos caros (instâncias de mineração de criptomoeda), criação de novos usuários ou chaves (persistência), leitura em massa de armazenamento de objetos, picos de custo. Em incidentes públicos reais, o vazamento inicial de um token foi o primeiro elo de uma cadeia (por exemplo, o incidente de abril de 2022 da Heroku, em que tokens OAuth e um token de máquina guardado num repositório levaram a acesso a outros sistemas).
4. **A mesma credencial existe em outros lugares** (reutilizada em outro serviço, em imagem de contêiner, em log de CI, em `.env` de um laptop). Sinal: busca por prefixo/hash do valor em repositórios, artefatos de build, logs e wiki.
5. **O vazamento foi maior que o commit:** o repositório já foi público, ou existe um fork público. Sinal: histórico de visibilidade do repositório, lista de forks, resultados do scanner de segredos do provedor Git.

Comandos concretos úteis:

```bash
# onde mais aparece o valor (use o hash do prefixo, nunca cole o segredo em ferramentas externas)
git log --all -S'AKIA' --oneline            # commits que introduziram/removeram a string
git grep -n 'AKIA' $(git rev-list --all)     # varre todo o histórico (lento; só em repositório local)
trufflehog git file://. --only-verified       # varre histórico e verifica se o segredo ainda é válido
gitleaks detect --source . --log-opts="--all"

# quem usou a chave (exemplo AWS): atividade por chave de acesso na janela
aws cloudtrail lookup-events --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=<ID_DA_CHAVE> \
  --start-time 2026-12-04T00:00:00Z --max-results 200
```

Métricas e alertas a olhar no provedor: volume de chamadas por chave, taxa de erros 401/403 (tentativa com chave já revogada é sinal de que alguém a tem), custo diário, criação de recursos, novos usuários/papéis.

## Causas raiz comuns

- **Segredo em arquivo versionado:** `.env` sem `.gitignore`, arquivo de configuração de exemplo com valor real, teste que "só funciona" com a chave real.
- **Sem barreira antes do push:** ausência de hook de pré-commit e de *push protection* no servidor Git.
- **Chaves de longa duração** em vez de credenciais efêmeras (papéis de identidade de carga de trabalho, tokens de curta duração): um vazamento vale por meses.
- **Escopo excessivo:** a mesma chave administrativa para todos os ambientes e serviços.
- **Segredos compartilhados** por conveniência (um token único de CI para tudo), o que torna a rotação lenta e arriscada, e portanto adiada.
- **Cultura de "depois eu apago o commit"**, que dá falsa sensação de segurança: o commit continua acessível em clones, forks, caches e pelo hash.

## Solução recomendada

A resposta defendida tem cinco pilares, nesta ordem:

**1. Rotacionar e revogar é a correção; reescrever o histórico é opcional.** Escolha de projeto fundamentada nas orientações do GitHub e da Truffle Security: depois que o segredo está invalidado, ele deixa de ser explorável, e a documentação do GitHub diz que reescrever o histórico geralmente é desnecessário nesse caso, reservando-o para dados que não podem ser revogados (dados pessoais, propriedade intelectual). Apagar sem revogar é inútil: clones e forks mantêm o commit, ele continua alcançável pelo hash em visualizações em cache, e a documentação lista exatamente essas limitações.

**2. Auditar o uso na janela de exposição.** Assuma que a chave foi copiada. Consulte a trilha do provedor entre o commit e a revogação; se houver uso indevido, o incidente escala (contenção de recursos criados pelo atacante, revogação de credenciais derivadas, notificação, análise forense, comunicação legal).

**3. Limpar o repositório só se houver motivo** (ex.: o valor também revelava algo não revogável, ou exigência de conformidade). Quando fizer: `git filter-repo --sensitive-data-removal` (com `--replace-text` ou `--invert-paths`), conferir a remoção, force-push de todas as refs, abrir chamado ao suporte do provedor para refs de PR somente leitura, pedir a donos de forks que removam os dados e orientar a equipe a refazer o clone (não fazer merge, que reintroduz o histórico antigo). É destrutivo, coordena 60 pessoas e quebra PRs abertos; por isso é decisão consciente, não reflexo.

**4. Fechar o ciclo no processo:** os segredos passam a viver num gerenciador (cofre) e chegam à aplicação por injeção em tempo de execução; credenciais de curta duração e escopo mínimo sempre que o provedor permitir; uma chave por serviço e por ambiente, para que rotacionar uma delas seja barato.

**5. Postmortem sem culpados**, com linha do tempo (commit → detecção → revogação) e métrica de *tempo até revogação*.

## Prevenção

- **Barreiras antes do vazamento:** *push protection* do servidor Git (o GitHub e outros bloqueiam o push que contém padrões conhecidos), hook de pré-commit (gitleaks/trufflehog) e varredura de CI como segunda camada. Nenhuma é infalível; use as três.
- **Segredos fora do código:** cofre + injeção em tempo de execução; arquivos `.env` no `.gitignore`; arquivo de exemplo com valores falsos óbvios.
- **Credenciais efêmeras:** identidade de carga de trabalho/OIDC no CI em vez de chave estática; tokens de curta duração.
- **Rotação rotineira e testada:** se rotacionar é rotina, o dia do vazamento é só mais uma rotação. Se for um evento raro e assustador, será adiado.
- **Menor privilégio e uma credencial por consumidor,** com alertas de uso anômalo e de custo por credencial.
- **Detecção contínua:** varredura periódica do histórico completo (não só do diff) e dos artefatos (imagens, logs de CI).
- **Runbook** de "segredo vazado" ensaiado, com os contatos do provedor e quem decide sobre notificação.

## Erros comuns

- **Começar por `git rebase`/`filter-repo`/`git revert`** e deixar a chave válida. O commit continua em clones e forks.
- **Achar que repositório privado dispensa rotação.** Privado ainda tem dezenas de pessoas, integrações, espelhos e laptops.
- **Rotacionar sem atualizar os consumidores** e derrubar produção, ou revogar a antiga antes de a nova estar implantada quando a rotação com sobreposição era possível.
- **Não olhar os logs de auditoria** (ou olhar só os do provedor Git, não os do provedor da chave).
- **Colar o segredo em chat, ticket ou issue** durante o tratamento do incidente, criando novas cópias.
- **Corrigir só esse segredo** e não procurar a mesma credencial reutilizada em outros lugares.
- **Tratar como erro de uma pessoa** em vez de falha de processo (sem barreira automática), o que desestimula a notificação rápida.

## Follow-ups do entrevistador

- **E se rotacionar a chave derrubar um sistema crítico que ninguém sabe quem mantém?** → Ainda assim revogue, após decisão do comandante com o dono do risco; a alternativa é manter uma credencial pública válida. Mitigue antes: restrinja por IP/escopo, avise os possíveis consumidores, prepare a nova chave. O custo de indisponibilidade planejada é menor que o de uma invasão.
- **Quando vale reescrever o histórico?** → Quando o conteúdo exposto não pode ser revogado (dados pessoais, código proprietário, chave privada de longa vida que não dá para trocar rapidamente). Para tokens e chaves de API revogáveis, normalmente não vale o custo.
- **Como saber se alguém usou a chave?** → Trilha de auditoria do provedor filtrada pelo identificador da chave na janela [commit, revogação]: origem dos IPs, ações de leitura em massa, criação de recursos e de novas credenciais. Sem log, assuma comprometimento.
- **O repositório era privado. Precisa tratar como incidente?** → Sim, pelo menos como incidente de severidade baixa com rotação obrigatória; o que muda é a probabilidade de abuso, não a necessidade de invalidar.
- **Como impedir que se repita?** → Push protection + hook local + varredura em CI, segredos em cofre, credenciais efêmeras e um runbook ensaiado; medir o tempo até revogação.
- **E segredos em imagens de contêiner ou logs?** → Mesmo tratamento: revogar, localizar todas as cópias (registro de imagens, logs retidos), expurgar onde possível e impedir a repetição com varredura de imagens e mascaramento de logs.

## Ligações com o Atlas

- [Gestão de segredos](../../assuntos/seguranca-por-design/10-gestao-de-segredos.md): cofre, injeção em tempo de execução, rotação e credenciais efêmeras.
- [Gestão de vulnerabilidades e resposta a incidentes](../../assuntos/seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md): triagem, contenção e fluxo de resposta a incidentes de segurança.
- [Trilha de auditoria e detecção](../../assuntos/seguranca-por-design/16-trilha-de-auditoria-e-deteccao.md): logs que permitem responder "quem usou a chave e quando".
- [Menor privilégio e isolamento](../../assuntos/seguranca-por-design/11-menor-privilegio-e-isolamento.md): escopo mínimo e uma credencial por consumidor para reduzir o raio de dano.
- [Segurança da cadeia de suprimentos](../../assuntos/seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md): tokens de CI e integrações como vetor de vazamento.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): papéis, comunicação e ordem de ação durante o incidente.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): como fechar o ciclo sem culpar pessoas.

## Referências

**Blogs**
- Truffle Security, "Remediate Leaked API Keys with Key Rotation" — https://trufflesecurity.com/blog/remediate-leaked-api-keys-with-key-rotation — embasa: rotação como resposta principal, ressalvas sobre forks/clones/espelhos e custo de reescrever histórico.
- Heroku, "April 2022 Incident Review" — https://www.heroku.com/blog/april-2022-incident-review — embasa: exemplo real de token em repositório arquivado como elo de uma cadeia de comprometimentos; contenção em horas, revogação em massa e rotação.

**Sites/guias de referência**
- GitHub Docs, "Remediating a leaked secret" — https://docs.github.com/en/enterprise-cloud@latest/code-security/tutorials/remediate-leaked-secrets/remediating-a-leaked-secret — embasa: revogar/rotacionar antes, rotação com sobreposição, revisão de logs de auditoria, push protection.
- GitHub Docs, "Removing sensitive data from a repository" — https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository — embasa: `git filter-repo --sensitive-data-removal`, force-push, limitações com forks, refs de PR e visualizações em cache.
- Webasha, "DevOps interview: production troubleshooting" — https://www.webasha.com/blog/devops-interview-production-troubleshooting — embasa: tratar segredo vazado pelo processo do incidente, não colar o valor em notas informais, separar mitigação de causa confirmada.
