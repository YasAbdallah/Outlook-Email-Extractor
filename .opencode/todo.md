# Missão: finalizar rollback b7f8b9a + diagnosticar "Nenhuma aba recebeu a varredura"

Objetivo: concluir o rollback interrompido (staged sem commit, lint quebrado,
dist dessincronizado) e diagnosticar a mensagem do botão de varredura.

## Tarefas

- [x] Diagnóstico: (1) o rollback anterior ficou staged sem commit — o
  `dist/` carregado é de OUTRO estado (8f277bc) → mistura incoerente;
  (2) no estado b7f8b9a o botão exige `monitoringEnabled` (gate antes do
  envio) — Monitoramento pausado = mensagem exata do usuário; (3) o lint
  do estado revertido falha por faltar os ignores de tooling.
- [ ] Corrigir `eslint.config.js` (ignores de tooling) + `.gitignore`.
- [ ] `npm run check` + Playwright verdes no estado b7f8b9a.
- [ ] Commit + push do rollback completo.
- [ ] `npm run build` explícito para dist coerente com o código.
- [ ] (Handoff) Recarregar extensão + Monitoramento ativo + retestar o
  botão; se persistir, logs `[OEE]` do service worker.
