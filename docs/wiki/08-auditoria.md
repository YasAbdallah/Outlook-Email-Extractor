# 8. Auditoria

A auditoria responde: **o que aconteceu, quando e por quê?**

Cada evento contém: identificador, e-mail relacionado (quando aplicável), tipo
de entidade, identificador da entidade, tipo de evento, data/hora, detalhes
sanitizados e ID de correlação (mesmo ID compartilhado por eventos de uma
detecção).

## Onde ver

- **Auditoria** no painel: todos os eventos recentes, com campo de busca pelo
  tipo de evento.
- No detalhe de um e-mail: apenas os eventos daquele registro.

## Eventos comuns

| Evento | O que indica |
| --- | --- |
| `email-detected` | Mensagem elegível capturada; detalhes trazem regra, perfil, modo e confiança da identidade. |
| `duplicate-detected` | A mesma identidade foi observada novamente; nenhum registro foi duplicado. Para não inflar o banco com revarreduras periódicas, esse evento é registrado no máximo uma vez a cada 5 minutos por registro. |
| `no-rule-matched` | Mensagem vista, mas nenhuma regra ativa correspondeu. |
| `no-candidates-detected` | A varredura não encontrou nenhuma mensagem elegível na pasta. Se acontecer sempre com e-mails visíveis, os seletores do adapter estão desatualizados (limite de 1 evento a cada 5 min por pasta). |
| `ambiguous-rule-match` | Mais de uma regra correspondeu; aplicada a precedência documentada. |
| `identity-collision-suspected` | Fingerprint conflitou com corpo diferente; registro separado criado. |
| `extraction-started` / `extraction-finished` | Início e fim da extração, com perfil e versão. |
| `extraction-error` | Extração falhou; o motivo aparece em `lastError` e no detalhe da execução. |
| `field-manually-edited` / `field-restored` | Correção manual ou restauração do valor extraído. |
| `emails-deleted` / `all-emails-deleted` | Exclusões manuais. |
| `all-extension-data-deleted` | Exclusão total de dados da extensão. |

## Sanitização

Os detalhes aceitam apenas valores primitivos e curtos (texto, número,
booleano, nulo). Chaves como `token`, `password`, `secret`, `authorization`,
`cookie` e `apiKey` são descartadas. Corpo integral, assunto e remetente **não**
são gravados na auditoria.

## Correlação

Ao investigar um problema, use o ID de correlação para agrupar eventos da mesma
detecção. Ele aparece nos detalhes técnicos e permite ligar detecção, regra e
extração mesmo após reinício do service worker.

## Limites

- Auditoria é local e pode ser apagada pelo usuário junto com os dados.
- A lista mostra no máximo 500 eventos mais recentes; o histórico por e-mail é
  completo para aquele registro.
