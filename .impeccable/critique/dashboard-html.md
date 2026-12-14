---
target_identity: dashboard-html
surface: Operate (painel + popup)
mode: critique
score: 32
score_max: 40
rating: Good (80%)
date: 2026-12-14
build: eeebccc+ (redesign Card 1 wayfinding)
closed: false
---

# Critique — Dashboard + Popup (Card 1 wayfinding)

⚠️ DEGRADED: single-context (subagentes indisponíveis nesta sessão — 5
falhas seguidas por limite de passos; execução inline conforme fallback do
playbook). Método: Assessment A (revisão de código inline contra a rubrica)
+ Assessment B (`impeccable detect --json` sobre `src/ui`, `src/popup`,
`src/dashboard` → `[]`, zero achados). Evidência de navegador NÃO executada
nesta rodada (razão no Run Notes).

## Design Specificity (veredito)
O layout é **específico do produto**: bandas de decisão com contagens vivas
reais (pendências, erros, tamanhos de cadastro), linguagem dark+teal
comprometida, controles padrão da web. Um produto genérico não usaria esta
composição sem os mesmos dados. Veredito: **específico o suficiente**.

## O que funciona
1. **Bandas de navegação com contagens monumentais vivas** — um relance
   responde "o que precisa de atenção" (Pendentes aparece só quando > 0).
2. **Linguagem consistente** `WayBand`/`WayCount` entre popup e dashboard,
   com controles padrão da web e tabular-nums.
3. **Densidade arejada preservada** — uma mensagem por banda, hierarquia
   clara (contagem monumental > rótulo).

## Pontos menores
- Rótulos de status em inglês cru nos badges (`processing`, `pending`).
- Diagnósticos densos competem com a linguagem calma.

## All Findings

| ID | P | Heurística | Onde | O quê | Correção |
| --- | --- | --- | --- | --- | --- |
| F1 | P2 | 4 Consistência | popup `App.tsx` × dashboard | "Analisados" (popup) vs "Concluídos" (dashboard) para o mesmo estado | Unificar terminologia no i18n |
| F2 | P2 | 6 Reconhecimento | popup `App.tsx` | Banda "Extraídos nesta execução" não clicável com a mesma aparência das clicáveis | Muted diferenciado (sem hover, rótulo cinza) |
| F3 | P2 | 8 Minimalista | `DiagnosticsCard` | Estruturas mono densas competem com a linguagem de bandas | Envolver detalhes em `<details>` recolhidos |
| F4 | P3 | 9 Erros | `StatusBadge` | Status em inglês cru (`processing`) | Rótulos localizados |
| F5 | P3 | 7 Flexibilidade | global | Sem atalhos de teclado para navegação/ações | Atalhos básicos (1-7 para seções) |
| F6 | P3 | 1 Status | nav mobile | Bandas sem contagens no nav mobile (icon-only) | Aceitável no tamanho; counts no título da página |

## Heurísticas (0-4)
1 Status: 4 · 2 Mundo real: 3 · 3 Controle: 3 · 4 Consistência: 3
(F1→4) · 5 Prevenção: 4 · 6 Reconhecimento: 4 (F2→4) · 7 Flexibilidade: 2
(F5→3) · 8 Minimalista: 3 (F3→4) · 9 Erros: 3 (F4→4) · 10 Ajuda: 4
**Total: 32/40 (80% — Good)**

## Carga cognitiva
1 falha (7 itens de navegação > 5) → **baixa** (bom). Persona "Analista
NOC": ação primária (revisar pendentes) em 2 cliques via banda Pendentes —
sem red flags críticos.

## Run Notes
- Degradação: inline declarado (subagentes falharam 5×).
- Detector: limpo (`[]`) em 3 diretórios de UI.
- Evidência de navegador: NÃO executada nesta rodada (orçamento de passos
  do orquestrador exaurido em subagentes anteriores); recomendado
  `/impeccable audit` para checagens em página renderizada.
- Snapshot persistido: `.impeccable/critique/dashboard-html.md`.
