# Decisões: Ponto de Decisão (site de planejamento de arquitetura)

Data: 2026-12-03

## Decidido
- **Público**: produto público desde o início. Por quê: o site é para outras pessoas aprenderem, não só para estudo pessoal.
- **Nome**: ~~Ponto de Decisão~~ → **Atlas de Engenharia** (revisto em 2026-12-03). Por quê: o site cresceu além do formato de decisões; o nome do atlas cobre casos e textos de referência.
- **Formato**: estudos de caso guiados com simulador embutido em cada ponto de decisão. Por quê: ensinar a planejar exige decidir, não só ler.
- **Decisão interativa**: o aluno escolhe antes da explicação; HUD e diagrama mostram o efeito; depois a explicação; o caso segue pelo caminho recomendado. Por quê: ativo para o aluno, linear de escrever.
- **Consequências**: qualitativas + números ilustrativos roteirizados. Por quê: modelo numérico real é caro e difícil de validar.
- **Diagrama**: vivo, evolui a cada passo; nós HTML + ligações SVG. Por quê: SVG puro reduz rótulos a ~5 px no celular.
- **Crescimento do diagrama**: nós se reposicionam com FLIP (400 ms, interrompível). Por quê: diagrama sempre compacto.
- **Layout**: duas colunas, palco (HUD + diagrama + timeline) e trilho do passo; trilha do curso em gaveta. Por quê: na referência a sidebar gasta espaço demais.
- **Texto do passo**: sans ≥ 17 px, trilho `clamp(27rem, 36vw, 34rem)`. Por quê: na referência o texto do passo é pequeno demais.
- **Telas baixas**: só o trilho rola; palco e Voltar/Próximo fixos.
- **"O que você vai aprender"**: recolhível, fechado por padrão, marcação automática.
- **Visual**: "prancheta técnica" própria; IBM Plex Sans + Plex Mono só em rótulos e números; Decisão em violeta; azul só para o que é clicável. Por quê: não copiar a identidade da referência.
- **Animação**: planejada em dois níveis (pacotes no diagrama; transições da interface), com controles e movimento reduzido. Detalhe em `docs/planejamento/visual.md`.
- **Tecnologia nos casos**: texto agnóstico + caixa "Na prática" com produtos reais. Por quê: ensina o raciocínio sem envelhecer rápido.
- **Conteúdo dos passos**: autoral, curto e didático; duplicar ideias do atlas é ok. Por quê: o atlas é denso demais para o passo; o foco é aprendizado.
- **Papel do atlas**: fonte de verdade para escrever os casos e link opcional "aprofundar"; só os tópicos citados são publicados.
- **Autoria**: IA escreve, usuário revisa cada caso.
- **MVP**: 1 caso completo (encurtador de URL) + referência dos tópicos citados.
- **Idioma**: pt-BR, com strings preparadas para i18n.
- **Repositório**: `site/` dentro do repo atlas-de-engenharia.
- **Hospedagem**: GitHub Pages em `viniciuscandeia.com.br/atlas-de-engenharia` (herda o domínio do site de usuário `viniciuscandeia.github.io`).
- **Repo público**: atlas-de-engenharia passa a ser público. Por quê: Pages grátis e coerente com licença aberta.
- **Progresso**: localStorage, sem conta.
- **Analytics**: nenhum.
- **Licença**: MIT no código, CC BY-SA no conteúdo.
- **DNS**: usuário faz login no registro.br; Claude configura os registros.

- **Trilha** (revisto em 2026-12-03): módulos numerados, cada um com lições curtas de um conceito e um caso completo no fim. Roteiro em `docs/planejamento/trilha.md`. Por quê: aprendizado gradual; o caso aplica o que as lições ensinaram.
- **Atlas no site**: publicado inteiro e navegável, com selo de revisão humana por tópico (`site/src/lib/revisados.ts`). Por quê: referência completa e buscável; o selo não promete revisão que não houve.
- **Navegação**: gaveta única do curso (módulos, progresso, Atlas, Conceitos, idioma); cabeçalho só com cards de ícone.
- **Conceitos**: página global com todo termo ensinado, onde foi ensinado e links para o atlas.
- **Nível**: por módulo (iniciante, intermediário, avançado).
- **Inglês**: interface em `/en/`; itens traduzidos aos poucos; atlas fica em pt-BR.
- **Visual**: pode seguir de perto a referência (designed-to-scale), mirando qualidade igual ou melhor; nome, ícone e textos são nossos.
- **Diagrama**: grade isométrica, ligações diagonais retas, sólidos tingidos por tipo, nome em pílula abaixo e avisos acima, grade de fundo que esmaece longe das peças.

## Assumido
- **Stack**: Astro 7 + ilhas React + Pagefind. Por quê: site de conteúdo, zero JS por padrão, estático para GitHub Pages.
- **Tema claro e escuro** e respeito a `prefers-reduced-motion` desde o MVP.
- **Gramática de passo**: Problema / Solução / Trade-off / Decisão / Resumo.
- **Caso como dados**: módulo TypeScript declarativo por caso.
- **Registro de decisões do aluno e exportar ADR**: fase 2.

## Em aberto
- Revisão humana dos tópicos do atlas (registrar em `site/src/lib/revisados.ts`).
- Lacunas do atlas: 301 × 302 para redirecionamento revogável; validação de URL de destino (redirecionador aberto).
