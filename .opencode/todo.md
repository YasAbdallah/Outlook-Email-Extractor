# Missão: loop infinito de volta + extração parcial

Objetivo: a varredura funciona mas NÃO PARA (loop infinito, impossibilitando
navegação/leitura manual) e alguns e-mails não são extraídos. Localizar o
mecanismo exato no estado atual do código, corrigir e verificar.

## Tarefas

- [x] Estado exato: ler `arrival-diff.ts` + os trechos de chegada/varredura
  do `outlook-content.ts` como estão AGORA no disco.
- [ ] Identificar o mecanismo do loop (candidatos: poda + virtualização;
  identidade oscilando; chegada em cadeia via observer).
- [ ] Correção na causa raiz.
- [ ] Testes automatizados atualizados.
- [ ] `npm run check` + Playwright verdes.
- [ ] Commit + push.
- [ ] (Handoff) Validação do usuário na caixa real.
