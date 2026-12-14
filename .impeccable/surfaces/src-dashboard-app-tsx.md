---
version: 1
slug: "src-dashboard-app-tsx"
primary_target: "src/dashboard/App.tsx"
related_targets: ["src/popup/App.tsx"]
---

# Surface brief — Dashboard (shell) + Popup — Outlook Email Extractor

## Scope
Redesign da estrutura (Card 1, decisão travada em 2026-12-10): dashboard
completo + popup. Identidade dark + teal é compromisso durável (PRODUCT.md);
mundo empresta apenas tipo, paleta, densidade e um movimento-assinatura.
Sem mudanças funcionais; i18n e E2E intactos.

## Mode
Operate — o usuário completa tarefas (revisar chamados extraídos);
scanability, consistência e estado real lideram.

## Audience
Usuário único (dono do projeto), analista de NOC/suporte, pt-BR, abas
frequentemente minimizadas — a ferramenta trabalha em segundo plano.

## Job
Saber num relance o que precisa de atenção (pendências, erros) e onde
clicar para agir; revisar e extrair dados de chamados sem atrito.

## Direction contract

**THESIS:** O painel é uma cadeia de pontos de decisão de wayfinding — cada
tela mostra só as próximas escolhas, com contagens vivas em escala
monumental; recusa o dashboard genérico de grid de cards hero-métrica.

**OWN-WORLD:** superfícies grafite escuro com UM acento teal dono dos
estados vivos; contagens em tabular-nums monumentais; bandas full-width com
marcador travado à borda; densidade arejada; nenhuma cor decorativa.

**STORY:** O usuário enxerga o que está acontecendo e o que exige ação antes
de ler qualquer detalhe; um relance basta para a próxima ação.

**FIRST VIEWPORT:** Sidebar com as bandas de navegação (rótulo à esquerda,
contagem monumental à direita, ativa tinted + marcador travado à borda);
área principal: banda de diagnóstico no topo e e-mails recentes; ação
primária = banda de Pendentes.

**FORM:** Card 1 (wayfinding — bandas de decisão com contagens monumentais),
posição 1 da mão sorteada, seed:6dadc24a16a35e8b.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with
the finish review, the verdict, DESIGN.md, and every shipping raster
carrying its provenance"

## Constraints
- Craft-floor: sem kicker sobre títulos, sem barra unilateral em caixa
  arredondada, sem grid hero-métrica, sem cards aninhados, sem números de
  seção; controles padrão da web.
- E2E âncoras: "Outlook Email Extractor", botão "E-mails", aviso
  "monitoramento depende das pastas abertas", botão "Configurações" →
  "Verificação em segundo plano"; popup: "Monitoramento ativo" e
  "Abrir wiki de uso".
