# Missão: aplicar o plano verificacao-completa-sistema.md

Objetivo: executar as pendências do plano (B1 loop de chegadas, B2 nome de
pasta, B3 escopo/cobertura, UX U1-U5) — o estado-alvo verificado é o commit
`f09ac29` (todas as correções aplicadas e testadas naquela época). O
IndexedDB não é tocado (navegador).

## Tarefas

- [ ] Restaurar `src`, `tests`, `docs`, `eslint.config.js`, `.gitignore`
  do commit `f09ac29` (estado final de todas as correções).
- [ ] Verificar: `npm run check` (esperado ~130 testes) + Playwright (4/4).
- [ ] Commit + push do estado restaurado.
- [ ] (Handoff) Recarregar a extensão e validar os cenários: chegada de
  e-mail novo dispara; sem loop; pastas não mapeadas intocadas; UX
  refinada.
