---
assunto: ciclo-de-vida-dos-dados
topico: estrategia-de-backup
resumo: "Desenho da proteção contra perda e corrupção de dados: cenários de perda, tipos de cópia, consistência, múltiplas cópias isoladas e imutáveis, criptografia, retenção e cobertura de todos os armazenamentos de estado."
quando_ler: "ao definir como os dados de um sistema serão copiados, onde as cópias ficam, por quanto tempo e quem pode apagá-las"
relacionados: [ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, ciclo-de-vida-dos-dados/11-restore-testado, banco-de-dados/17-replicacao-e-replicas-de-leitura, resiliencia-e-tolerancia-a-falhas, seguranca-por-design]
---
# Estratégia de backup

## Conceitos

**Backup** é uma cópia dos dados, separada da origem, que permite voltar a um estado conhecido e íntegro após perda ou corrupção. O critério de qualidade não é "existe cópia", e sim "dá para recuperar o que importa, no estado que importa, dentro do tempo tolerado". A estratégia nasce dos cenários de recuperação desejados; frequência, retenção e local são consequência.

**Backup × réplica × arquivo.**

- *Réplica* mantém uma segunda cópia sincronizada com o estado atual. Serve a disponibilidade. Toda corrupção, exclusão errada ou criptografia maliciosa é propagada à réplica em segundos. Não oferece um ponto anterior ao dano. Detalhes de replicação: [../banco-de-dados/17-replicacao-e-replicas-de-leitura.md](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md).
- *Backup* serve a recuperabilidade: guarda pontos no tempo, separados da origem, em geral com retenção em camadas.
- *Arquivo* move dados frios para custo menor e não pretende recarregá-los na aplicação com rapidez; ver [08-arquivamento-de-dados.md](./08-arquivamento-de-dados.md). Arquivo não substitui backup.

**Cenários de perda a cobrir.** Três eixos combinam-se: causa (erro de usuário, erro de operador, defeito de software, falha de infraestrutura ou hardware, desastre de site, ataque destrutivo), escopo (amplo ou restrito) e velocidade (explosiva ou gradual). Observação recorrente em operações de grande escala: as perdas mais comuns visíveis ao usuário vêm de exclusões ou de quebra de integridade referencial causadas por defeito de software, e os casos mais difíceis são corrupções lentas descobertas semanas depois. Por isso a janela de retenção precisa ser maior que o tempo típico de detecção.

**Tipos de cópia.**

| Tipo | O que copia | Custo de escrita | Custo de restauração | Observação |
|---|---|---|---|---|
| Completa | Todo o conjunto | Alto | Baixo (uma cópia) | Base de qualquer cadeia |
| Incremental | O que mudou desde a última cópia de qualquer tipo | Baixo | Alto: exige a completa mais toda a cadeia | Uma cópia quebrada invalida as seguintes |
| Diferencial | O que mudou desde a última completa | Médio, cresce até a próxima completa | Médio: completa mais a última diferencial | Cadeia curta, mais espaço |
| Contínua (arquivamento do log de mudanças) | Cada mudança, em fluxo | Baixo e constante | Médio: base mais reprodução do log até o ponto escolhido | Permite recuperação a um ponto no tempo; perda potencial de segundos |
| Snapshot | Visão congelada do volume ou do banco | Muito baixo (copia ao escrever) | Muito baixo | Costuma viver no mesmo armazenamento da origem; sozinho não é backup |
| Completa sintética | Mescla completa com incrementais fora da origem | Zero carga na origem | Baixo | Reduz o tamanho da cadeia a restaurar |

**Recuperação a um ponto no tempo (PITR).** Combina uma cópia base com o registro contínuo e ordenado das mudanças. A restauração copia a base de volta e reproduz o registro até o instante escolhido, por exemplo imediatamente antes de uma exclusão errada. A cópia base não precisa ser um instantâneo perfeitamente consistente: o sistema repara inconsistências internas reproduzindo o registro, como na recuperação após falha, desde que todo o registro gerado entre o início e o fim da cópia esteja preservado. O instante-alvo deve ser posterior ao fim da cópia base. Cada recuperação gera uma nova linha do tempo do registro, e esse histórico de linhas deve ser arquivado junto.

**Consistência.** Uma cópia pode ser: *consistente com falha* (equivale ao estado após queda de energia: o motor de armazenamento consegue recuperá-la), *consistente com a aplicação* (a aplicação foi quiescida ou os dados foram colocados em estado coerente antes da cópia) ou *inconsistente* (arquivos copiados em momentos diferentes sem registro para reconciliar). Cópia de arquivos de um armazenamento em uso, sem mecanismo próprio, é o caso inconsistente típico. Quando o estado do sistema se espalha por vários armazenamentos (banco, fila, objetos, índice de busca, cache persistente), cada um pode ser consistente isoladamente e, ainda assim, incoerente entre si.

**Isolamento e imutabilidade.** Backup acessível com as mesmas credenciais e pelo mesmo caminho de rede que a produção é alvo do atacante, porque ataques destrutivos procuram e apagam ou criptografam as cópias. Uma cópia *isolada* fica fora do alcance lógico (credenciais, conta, rede, plataforma distintas) e, no limite, fora do alcance físico (*air gap*). Uma cópia *imutável* não pode ser alterada nem excluída antes do fim de um período de trava, nem pelo administrador.

**Regra de múltiplas cópias.** A regra 3-2-1: no mínimo 3 cópias dos dados (a original e duas de backup), em pelo menos 2 tipos de mídia ou plataformas distintas, com pelo menos 1 em outro local. Extensão corrente 3-2-1-1-0: mais 1 cópia offline ou imutável e 0 erros na verificação de restauração. O princípio é independência de modos de falha: mídia, local, conta, credencial e software de gestão.

## Regras

1. **DEVE** derivar frequência, tipos de cópia e retenção dos cenários de recuperação e dos objetivos de perda e de tempo de recuperação do sistema, por classe de dado. Porque: o backup é medido pela recuperação, não pela execução.
2. **DEVE** cobrir os três grupos de cenário: erro humano e de software (exclusão, atualização errada), corrupção silenciosa e ataque destrutivo. Porque: cada um derrota um mecanismo diferente (réplica, snapshot local, credencial comprometida).
3. **DEVE** tratar réplica como disponibilidade, nunca como backup. Porque: a réplica propaga o dano em tempo quase real e não guarda estados anteriores.
4. **DEVE** manter ao menos uma cópia fora do domínio de falha da produção: outra conta ou projeto administrativo, outra plataforma de armazenamento, outro local, credenciais distintas das de produção. Porque: o invasor com privilégio na produção apaga o que alcança.
5. **DEVE** manter ao menos uma cópia imutável com trava de retenção, ou offline, para os dados críticos. Porque: é a última defesa contra exclusão maliciosa ou por credencial comprometida.
6. **DEVE** inventariar todos os armazenamentos de estado (bancos, filas duráveis, objetos, índices, configuração, segredos, imagens-base, definições de infraestrutura) e classificar quais entram no backup, e quais podem ser reconstruídos de outra fonte. Porque: o que não está no inventário (ver [02-inventario-e-classificacao-de-dados.md](./02-inventario-e-classificacao-de-dados.md)) não é protegido.
7. **DEVE** garantir consistência da cópia: usar o mecanismo nativo de cópia consistente do armazenamento (cópia base com registro contínuo, snapshot coerente com a aplicação ou quiescência controlada). Porque: cópia de arquivos de um armazenamento em uso é inconsistente.
8. **DEVE** definir, para sistemas com vários armazenamentos, um ponto de coerência: ou capturar todos em janela coordenada e registrar o marcador de tempo de cada um, ou escolher uma fonte de verdade e reconstruir os derivados. Porque: restaurar o banco ao instante T e os objetos ao instante T+1h gera referências quebradas. Na janela coordenada, copie primeiro quem referencia (banco) e depois o referenciado (objetos), e adie a exclusão física de objetos por pelo menos a duração da janela: objeto a mais é órfão removível, objeto a menos é perda.
9. **DEVE** criptografar as cópias em repouso e em trânsito e restringir o acesso por função mínima, com acesso de leitura e de exclusão separados. Porque: o backup contém praticamente todo o conteúdo da origem e frequentemente fica com controles mais frouxos. A gestão das chaves é tratada em [../seguranca-por-design/](../seguranca-por-design/), e as chaves precisam ser recuperáveis de forma independente da produção, ou o backup vira lixo cifrado.
10. **DEVE** separar o papel que executa backups do papel que os apaga ou altera a retenção, com aprovação dupla para exclusão antecipada. Porque: uma única credencial comprometida não pode apagar todas as cópias.
11. **DEVE** alinhar a retenção dos backups à política de retenção dos dados e à obrigação de eliminar (ver [03-politica-de-retencao.md](./03-politica-de-retencao.md) e [07-propagacao-da-exclusao-e-eliminacao-definitiva.md](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)): o dado excluído deve sair dos backups no prazo máximo documentado, e, enquanto não sai, toda restauração reaplica o registro de eliminações como definido em [Restore testado](./11-restore-testado.md) (regra 30). Porque: backup é cópia de dado pessoal e não pode reter indefinidamente o que deveria ter sido eliminado.
12. **DEVE** respeitar suspensões de descarte (ver [04-retencao-legal-e-suspensao-de-descarte.md](./04-retencao-legal-e-suspensao-de-descarte.md)): a rotação não pode expirar cópias sob retenção legal. Porque: a trava de imutabilidade e a suspensão devem poder coexistir sem destruir prova.
13. **DEVE** manter, junto às cópias, o necessário para restaurar em outro ambiente: esquemas, definições de infraestrutura, imagens-base, binários ou instruções de versão e licenças. Porque: restaurar dados sem o ambiente que os lê não recupera o serviço.
14. **DEVE** monitorar cada execução: sucesso, tamanho, duração, volume anômalo e ausência do sinal de conclusão (alerta quando o sinal esperado não chega). Porque: o modo de falha mais comum é o backup que para sem ninguém perceber.
15. **DEVE** validar a integridade das cópias (somas de verificação na escrita e na leitura) e provar restauração; a rotina de teste está em [11-restore-testado.md](./11-restore-testado.md). Porque: backup não restaurado é hipótese.
16. **DEVERIA** usar camadas de recuperação: snapshots frequentes de curta retenção (restauração em minutos), cópias em armazenamento próximo por dias a semanas (restauração em horas) e cópias isoladas e imutáveis de retenção longa para falhas de site e ataque. Porque: custo e velocidade se opõem, e cada camada cobre cenários distintos.
17. **DEVERIA** usar registro contínuo mais cópia base para dados transacionais com objetivo de perda baixo. Porque: reduz a perda potencial a segundos e permite voltar a um instante anterior ao erro.
18. **DEVERIA** limitar o comprimento das cadeias incrementais, com completas periódicas ou sintéticas. Porque: restaurar após meses de incrementais diários exige centenas de cópias interdependentes, e uma falha quebra tudo.
19. **DEVERIA** agendar cópias completas fora do horário de pico e usar incrementais ou contínuas durante o pico. Porque: a cópia compete por entrada e saída com a produção.
20. **DEVERIA** manter também backup lógico ou exportação em formato aberto dos dados críticos, além do físico. Porque: o físico depende de versão e plataforma; o lógico sobrevive a migrações e permite restauração parcial.
21. **DEVERIA** complementar o backup com defesa em camadas: exclusão lógica com janela de recuperação para erro de usuário e de desenvolvedor (ver [05-soft-delete-e-hard-delete.md](./05-soft-delete-e-hard-delete.md)), validadores fora de banda para integridade referencial e invariantes, e alerta global quando a taxa de exclusões excede um limiar anômalo. Porque: detectar cedo reduz o tempo de recuperação e evita descobrir a corrupção só quando o último backup bom já expirou.
22. **EVITAR** guardar o backup na mesma conta, no mesmo armazenamento ou com as mesmas credenciais da origem. Porque: um incidente só derruba os dois.
23. **EVITAR** confiar em "backup" oferecido pelo mesmo fornecedor e plataforma do serviço de origem sem perguntar como se recupera se a conta inteira for comprometida. Porque: é a mesma falha comum.
24. **EVITAR** retenção infinita por padrão. Porque: custo cresce sem limite e conflita com a obrigação de eliminar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado transacional com tolerância de perda de segundos a minutos | Cópia base periódica mais arquivamento contínuo do registro de mudanças, com recuperação a um ponto no tempo | Se a tolerância é de horas, cópias incrementais agendadas bastam |
| Conjunto grande em que só pequena fração muda por ciclo | Completa periódica mais incrementais por blocos alterados, com completa sintética e registro das dependências | Conjunto pequeno ou muito alterado: completas simples, sem cadeia |
| Restauração precisa ser rápida (minutos) | Snapshot local frequente como primeira camada, mais cópia fora do domínio de falha | Se restauração em horas é aceitável, dispensar snapshots frequentes |
| Ameaça de ransomware ou administrador malicioso é relevante | Cópia imutável com trava de retenção, em conta e credenciais separadas, ou offline | Sem esse risco, ao menos cópia remota com acesso só de escrita para o agente de backup |
| Vários armazenamentos com referências cruzadas | Janela coordenada com marcadores de tempo por armazenamento, ou fonte de verdade única e reconstrução dos derivados | Armazenamento único: o mecanismo nativo basta |
| Dado derivado e reconstruível de fonte confiável em tempo aceitável | Não copiar; copiar a fonte e o processo de reconstrução | Se a reconstrução é lenta ou depende de insumo perecível, copiar |
| Dado sujeito a obrigação de eliminação | Retenção dos backups limitada ao prazo documentado, com reaplicação da exclusão após restaurar | Se a regulação exige retenção maior, registrar a base e isolar o acesso à cópia |
| Dado sob suspensão de descarte | Marcar cópias como retidas e impedir a rotação | Sem suspensão, rotação normal |
| Recurso de imutabilidade da plataforma ou regulação restringe a trava | Verificar conformidade da trava antes de adotar, e testar a configuração em escala pequena | Se não for possível travar, usar isolamento por conta e offline |
| Fornecedor terceiro cuida dos backups | Formalizar em contrato os mesmos requisitos (isolamento, imutabilidade, criptografia, testes) | Backup próprio paralelo para os dados críticos |

> Nota (posição minoritária): parte da literatura de operação de grande escala propõe 24 horas como ponto de partida para o limiar de indisponibilidade prolongada tolerado, e outra parte defende retenção de 30 a 90 dias como padrão; a recomendação de ransomware não fixa número de cópias, frequência nem retenção. Trate esses números como pontos de partida e ajuste ao tempo de detecção observado e aos objetivos do sistema.

> Nota (posição minoritária): a regra 3-2-1 é criticada como insuficiente por si só (não cobre imutabilidade nem verificação) e, em ambientes de nuvem, a "mídia distinta" é lida como plataforma ou conta distinta, não como tipo físico de mídia.

## Checklist

**Ao planejar**

- [ ] Os cenários de perda (erro humano, defeito, corrupção silenciosa, ataque, desastre de site) estão listados, cada um com a camada de cópia que o cobre.
- [ ] Os objetivos de perda e de tempo de recuperação por classe de dado estão definidos (a gestão do plano de continuidade fica em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/)).
- [ ] O inventário de armazenamentos de estado está completo e cada item está marcado como copiado, reconstruível ou descartável.
- [ ] Há plano de consistência entre armazenamentos com ponto de coerência definido.
- [ ] Há ao menos uma cópia fora do domínio de falha (conta, credencial, local) e uma imutável ou offline para dados críticos.
- [ ] Criptografia e controle de acesso das cópias definidos, com papéis separados para gravar, restaurar e excluir.
- [ ] Retenção por camada definida e coerente com a política de retenção e a obrigação de eliminar; tratamento de suspensão de descarte definido.
- [ ] Custo de armazenamento e de saída de dados estimado para a retenção escolhida.
- [ ] Itens necessários para recriar o ambiente (esquemas, infraestrutura, imagens, licenças) incluídos.

**Ao revisar**

- [ ] A conta que executa o backup não consegue apagar as cópias imutáveis.
- [ ] Existe alerta para execução ausente, atrasada, vazia ou com tamanho anômalo.
- [ ] A cadeia incremental mais longa tem comprimento limitado e dependências registradas.
- [ ] O arquivamento contínuo é monitorado: falha de arquivamento pode encher o disco da origem e derrubá-la.
- [ ] Arquivos de configuração e segredos que o registro de mudanças não cobre estão no backup.
- [ ] A chave de descriptografia pode ser recuperada mesmo com a produção perdida.
- [ ] A última restauração testada está datada e dentro do objetivo de tempo (ver [11-restore-testado.md](./11-restore-testado.md)).
- [ ] Dados eliminados a pedido do titular não ressurgem após restauração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Temos réplica, então temos backup" | Adicionar cópias com pontos no tempo, separadas da origem |
| Snapshots no mesmo volume e na mesma conta da produção, sem cópia externa | Replicar os snapshots para outro domínio de falha e imutável |
| Credencial da produção tem permissão de apagar os backups | Separar papéis, trava de retenção e aprovação dupla para exclusão |
| Cópia de arquivos de banco em execução com ferramenta genérica | Usar o mecanismo nativo de cópia consistente com registro contínuo |
| Backup do banco ao meio-dia e dos objetos à noite, restaurados juntos | Definir ponto de coerência ou reconstruir derivados da fonte de verdade |
| Cadeia de centenas de incrementais sem completa | Completas periódicas ou sintéticas; limitar o comprimento |
| Retenção de 7 dias e corrupção só detectada após semanas | Estender a retenção ao tempo de detecção e investir em validadores |
| Job falha há semanas sem alerta | Alerta por ausência de sinal de sucesso |
| Backup guardado sem criptografia ou com chave só na produção | Criptografar e guardar chave com recuperação independente |
| Retenção indefinida "por segurança" | Retenção por camada, ligada à política de retenção |
| Dado eliminado reaparece após restauração | Registro de eliminações, guardado fora do domínio restaurado, reaplicado antes de a aplicação subir; prazo máximo de permanência nos backups |
| Nenhuma restauração jamais executada | Rotina de restauração testada |
| Só o banco está no backup; filas, objetos e configuração ficaram de fora | Inventário dos armazenamentos de estado e escopo explícito |

## Exemplo agnóstico

Política declarativa por classe de dado, em pseudocódigo neutro:

```
classe CRITICO_TRANSACIONAL:
  armazenamentos: [banco_principal, fila_duravel, objetos_documentos]
  objetivo_perda: 60 s
  objetivo_tempo_recuperacao: 4 h
  camadas:
    - nome: snapshot_local
      tipo: snapshot
      frequencia: 1 h
      retencao: 48 h
      dominio: mesmo_ambiente
    - nome: continuo_remoto
      tipo: base_mais_registro_continuo
      base: semanal_completa + diaria_incremental
      registro: arquivamento_continuo (limite de idade: 60 s)
      retencao: 35 dias
      dominio: conta_separada, credencial_separada
    - nome: cofre_imutavel
      tipo: completa_sintetica_mensal
      retencao: 13 meses   # <= politica_de_retencao; ver tópico 03
      travada_ate: data_cópia + retencao
      dominio: conta_isolada, sem_acesso_de_escrita_pela_producao
  criptografia: em_repouso + em_transito, chave_recuperavel_fora_da_producao
  consistencia:
    ponto_de_coerencia: marcador T registrado no inicio da janela
    ordem: [banco, fila, objetos]  # quem referencia primeiro; fonte de verdade = banco
    exclusao_fisica_de_objetos: adiada por >= duracao da janela
    ao_restaurar: descartar mensagens e objetos posteriores a T que o banco nao conhece
  papeis:
    gravar: agente_de_backup
    restaurar: operador_de_recuperacao
    apagar_antes_do_prazo: aprovacao_dupla
  alertas: [execucao_ausente, volume_anomalo, falha_de_arquivamento, cadeia > 14]
  eliminacao: ao restaurar ao ponto P, reaplicar o registro de eliminacoes (topico 11): tudo que foi
              concluido depois de P ou ainda nao tem conclusao, antes de subir a aplicacao

funcao restaurar_a_ponto_no_tempo(alvo):
  base = ultima_base_com_fim < alvo
  copiar(base) -> destino
  reproduzir(registro_continuo, de=base.fim, ate=alvo)
  verificar_integridade(destino)
  exigir registro_de_eliminacoes e central de suspensoes acessiveis   # vivem fora deste dominio
  reaplicar_eliminacoes(destino, P = alvo)                             # definida no topico 11
  verificar_reaplicacao(destino)
  so_entao subir a aplicacao e, por ultimo, religar os jobs de descarte
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (eds.), *Site Reliability Engineering*, cap. 26 "Data Integrity: What You Read Is What You Wrote" — https://sre.google/sre-book/data-integrity/ — embasa: cenários de perda (causa, escopo, velocidade), defesa em três camadas (exclusão lógica, backups em níveis, detecção precoce), replicação não é recuperabilidade, camadas de backup, cadeias incrementais longas, janela de 30 a 90 dias, teste ponta a ponta.
- Preston, *Modern Data Protection* (O'Reilly) — https://www.oreilly.com/library/view/modern-data-protection/9781492094043/ch03.html — (não aberto: citado por conhecimento consolidado; a página devolveu acesso negado, capítulos sobre tipos de backup, cópia consistente e proteção moderna) — embasa: tipos de cópia (completa, incremental, diferencial, contínua) e separação entre backup e replicação; confirmado por outras fontes abertas desta lista.
- Preston, *Backup & Recovery* (O'Reilly) — (não aberto: citado por conhecimento consolidado; capítulos sobre backup completo, incremental e diferencial) — embasa: custo de escrita e de restauração por tipo de cópia; confirmado pelo cap. 26 do livro de SRE acima e pela documentação de arquivamento contínuo abaixo.

**Artigos/papers**

- W. Curtis Preston, "For secure data backup, here's how to do the 3-2-1 rule right", Network World — https://www.networkworld.com/article/3527303/for-secure-data-backup-here-s-how-to-do-the-3-2-1-rule-right.html — embasa: regra 3-2-1 (três cópias, duas mídias, uma fora do local), cópias em mesma conta não cumprem a regra, isolamento por armazenamento, ambiente, sistema e credenciais distintas, trava de retenção imutável.
- NIST SP 800-209, *Security Guidelines for Storage Infrastructure* — https://csrc.nist.gov/pubs/sp/800/209/final — (aberta apenas a página de resumo) embasa: isolamento, garantia de restauração e criptografia como eixos de proteção de dados na infraestrutura de armazenamento.
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems* — https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final — (aberta apenas a página de resumo) embasa: o plano de continuidade e as prioridades de recuperação vêm do planejamento de contingência, fora do escopo deste tópico.

**Blogs**

- Backblaze, "Disaster Recovery 101: Backup vs. Replication" — https://www.backblaze.com/blog/disaster-recovery-101-backup-vs-replication/ — embasa: réplica trata disponibilidade e propaga corrupção; backup trata recuperabilidade e guarda pontos anteriores; imutabilidade preserva pontos de recuperação.

**Sites/guias de referência**

- CISA, *#StopRansomware Guide* — https://www.cisa.gov/stopransomware/ransomware-guide — embasa: cópias offline e criptografadas, trava de exclusão e versionamento de objetos, cuidado de conformidade com imutabilidade, inventário e priorização de restauração, guardar imagens-base e infraestrutura como código, testar backups, contrato com prestador gerenciado. Não fixa número de cópias nem retenção.
- PostgreSQL Documentation, "Continuous Archiving and Point-in-Time Recovery (PITR)" — https://www.postgresql.org/docs/current/continuous-archiving.html — embasa: cópia base mais arquivamento contínuo do registro de transações, consistência da cópia base reparada pela reprodução do registro, alvo posterior ao fim da base, linhas do tempo, cópias incrementais com dependências e completa sintética, risco de falha de arquivamento encher o disco, arquivos de configuração fora do registro, proteção do diretório de arquivamento.
