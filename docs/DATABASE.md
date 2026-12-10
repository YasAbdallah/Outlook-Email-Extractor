# DATABASE.md --- Modelo de Dados e IndexedDB

## 1. Tecnologia

IndexedDB é a persistência principal do MVP. A implementação deve usar
uma camada de repositório e migrações versionadas. Uma biblioteca
wrapper pode ser escolhida na implementação, desde que seja mantida e
compatível com MV3.

## 2. Stores sugeridas

### `emails`

Registro principal de cada mensagem identificada.

Campos: - `id`: UUID interno. - `accountKey`: identificador local não
sensível da conta monitorada, sem armazenar senha/token. -
`sourceMessageId`: ID obtido do Outlook, quando disponível. -
`identityKey`: chave usada para deduplicação. - `identityConfidence`:
`strong | fallback | uncertain`. - `folderKey`: identificador/nome
normalizado da pasta. - `sender`: endereço e nome, quando disponíveis. -
`recipients`: lista de destinatários. - `subject`. - `sentAt`. -
`receivedAt`. - `originalBodyText`. - `normalizedBodyText`. - `status`:
`pending | processing | completed | error | ignored`. -
`matchedRuleId`. - `activeProfileId`. - `createdAt`, `updatedAt`. -
`lastProcessedAt`. - `lastError` (sem incluir conteúdo sensível
desnecessário).

Índices: - `identityKey` (único, se a estratégia garantir unicidade). -
`status`. - `receivedAt`. - `sender.address`. - `folderKey`. -
`matchedRuleId`.

Se `identityKey` for apenas fingerprint de fallback, a unicidade deve
ser aplicada com cautela e verificação adicional para evitar colisões.

### `rules`

-   `id`.
-   `name`.
-   `matchType`: `email | domain`.
-   `matchValue`.
-   `enabled`.
-   `processingMode`: `automatic | confirmation`.
-   `historyMode`: `futureOnly | accessibleHistory`.
-   `folderKeys`: lista.
-   `profileId`.
-   `priority` opcional.
-   `createdAt`, `updatedAt`.

### `profiles`

-   `id`.
-   `name`.
-   `description`.
-   `fields`: definições dos campos e métodos.
-   `createdAt`, `updatedAt`.
-   `version`.

### `extractionRuns`

-   `id`.
-   `emailId`.
-   `profileId`.
-   `profileVersion`.
-   `startedAt`, `finishedAt`.
-   `status`.
-   `methodSummary`.
-   `results`.
-   `validationSummary`.
-   `errorSummary`.

### `extractedFields`

Pode ser embutido em `extractionRuns.results` para manter cada execução
autocontida. Campos: - `key`. - `label`. - `value`. - `rawValue`. -
`method`. - `confidence` opcional. - `validationStatus`. -
`manuallyEdited`. - `editedAt`.

Não atribuir confiança numérica a Regex ou regra visual sem significado
mensurável.

### `auditEvents`

-   `id`.
-   `emailId` opcional.
-   `entityType`.
-   `entityId`.
-   `eventType`.
-   `timestamp`.
-   `details` sanitizados.
-   `correlationId`.

### `settings`

-   Chave/valor para preferências globais, notificação, tema, idioma,
    estado do monitoramento e versão do esquema de backup.

### `folderStates`

-   `folderKey`.
-   `displayName`.
-   `enabled`.
-   `lastVisitedAt`.
-   `lastObservedAt`.
-   `cursorHint` opcional, apenas se houver marcador confiável
    disponível.

## 3. Relacionamentos

-   Uma regra referencia um perfil.
-   Um perfil pode ser referenciado por várias regras.
-   Um e-mail pode ter várias execuções de extração.
-   Uma execução contém o resultado dos campos daquela execução.
-   Eventos de auditoria referenciam e-mail, regra, perfil ou
    configuração.

## 4. Preservação e reprocessamento

-   `originalBodyText` é imutável após a captura, exceto correção
    explícita de captura com auditoria.
-   `normalizedBodyText` é derivado e pode ser regenerado.
-   Cada reprocessamento cria um novo `extractionRun`.
-   O resultado anterior não deve ser apagado silenciosamente.
-   Correções manuais devem ser registradas como eventos e manter valor
    extraído original.

## 5. Deduplicação

Ordem de preferência: 1. ID de mensagem confiável exposto pela
interface. 2. Identificador estável extraído de atributos DOM
documentados/visíveis e validado. 3. Fingerprint composto com campos
disponíveis, como remetente, data, assunto e corpo normalizado.

Fingerprint é apenas fallback e pode produzir colisões ou duplicidades
legítimas. Guardar `identityConfidence` e permitir reconciliação manual
quando necessário. Conversas agrupadas devem ser tratadas com cuidado
para não confundir conversation ID com message ID.

## 6. Retenção e quota

-   Retenção indefinida por padrão.
-   Exclusão manual individual, em lote e total.
-   Informar falhas de quota.
-   Não apagar registros automaticamente para liberar espaço.
-   Considerar índices mínimos para não duplicar armazenamento
    desnecessariamente.

## 7. Migrações

-   Versionar o esquema do banco.
-   Testar migração de cada versão anterior.
-   Fazer migrações em transação quando possível.
-   Nunca descartar campos ou stores sem estratégia de migração e
    backup.
