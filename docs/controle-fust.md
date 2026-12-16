# Controle FUST — Fatia vertical do núcleo

> **Data:** 2026-12-15 · **Escopo:** núcleo da fatia vertical (aba lista + abertura idempotente + status manual + criar/associar chamado) · **Status:** implementada e testada.

## O que a fatia entrega

### Aba **Controle FUST** no dashboard (`src/dashboard/pages-controle-fust.tsx`)

- Lista de controles com colunas **Título**, **Recebido em** e **Status**.
- **Título e recebimento vêm do e-mail original** (`EmailRecord.subject`, `receivedAt`) — nunca sobrescritos pelo formulário (Spec §5).
- **Filtros combináveis**: por status, por texto e por período (`src/dashboard/controle-fust/controle-filters.ts`).
- **Modal em seções** (`controle-modal.tsx`): identificação do e-mail (somente leitura), status do controle (manual) e chamado (criar/associar).
- **Duplo-clique idempotente** com guard de geração (`use-controle.ts`) — abrir o mesmo e-mail repetidas vezes (duplo clique, auto-refresh, reconexão) recupera sempre o mesmo controle.
- **Dirty-state com confirmação** ao fechar o modal com alterações pendentes — nada é perdido sem consentimento.
- **`numeroChamadoVivo` duplicado** → o erro do índice único vira a mensagem **"chamado já existe — associar?"** em vez de quebrar a UI.

### Persistência — IndexedDB **migration v3** (`src/persistence/migrations/index.ts`)

| Store | Conteúdo | Garantia |
| --- | --- | --- |
| `controlesFust` | `ControleFustRecord` — leitura sobre o e-mail, status manual, `chamadoId` (null até vínculo explícito) | índice `by-identity` **UNIQUE** → idempotência estrutural |
| `chamadosFust` | `ChamadoFustRecord` — chamado vivo, INEP como **texto de 8 caracteres** ("00012345", zeros à esquerda preservados) | índice `by-numero` **UNIQUE** → `NumeroDuplicadoError` |
| `historicoStatusChamado` | `HistoricoStatusChamadoRecord` — trilha de mudanças de status do chamado | append-only |

A migration **só cria stores/índices; nunca descarta dados** (padrão `docs/DATABASE.md` §7). O store `emails` é **somente leitura** para o Controle FUST (Spec §12) — o e-mail original e seus dados extraídos são preservados integralmente.

### Use-cases (`src/controle-fust/use-cases.ts`, expostos em `src/services/index.ts` como `services.controleFust`)

| Use-case | Regra |
| --- | --- |
| `AbrirControleFustUseCase` (`abrir`) | 1º acesso cria **somente** o Controle FUST — **NUNCA cria chamado** (Spec §2.1/§10). Reabrir recupera o existente (idempotência por índice único, não por "consultar antes de inserir"). Reabertura **não audita** evento (duplo clique não gera ruído). |
| `AtualizarStatusControleUseCase` (`atualizarStatus`) | Status é **manual** — validado por zod contra `CONTROLE_FUST_STATUSES` (Spec §2.5). Valor fora do domínio ou controle inexistente → rejeitado **antes de qualquer escrita**. Repetir o status atual não toca `updatedAt` nem audita. |
| `CriarChamadoFustUseCase` (`criarChamado`) | Chamado nasce apenas de ação **explícita** e auditada. Roda em **uma transação multi-store** (chamado + histórico + vínculo do controle) — tudo ou nada. Violação de `by-numero` propaga `NumeroDuplicadoError` para a UI. |
| `AssociarChamadoFustUseCase` (`associar`) | Associa o controle a um chamado existente — evita duplicidade. Reassociar o mesmo chamado é no-op idempotente sem evento de auditoria. |

Constantes de domínio (`CONTROLE_FUST_STATUSES`, `CHAMADO_FUST_STATUSES`) ficam em módulo próprio (`src/controle-fust/types.ts`), prontas para ajuste **sem tocar componentes** (Spec §8). **Nunca strings de status hardcoded fora do módulo.**

## Como testar

```powershell
# Travessia ponta a ponta (aceite da fatia)
npm test -- controle-fust-aceitacao

# Suíte específica da fatia
npm test -- controle-fust

# Suíte completa + build + lint
npm test; npm run build; npm run lint
```

**Teste de aceite** (`tests/unit/controle-fust-aceitacao.test.ts`): e-mail fixture no store `emails` → abrir 2× → status manual `EM ANDAMENTO` → criar chamado com INEP `"00012345"` → reabrir. Afirma: **1 controle, 1 chamado, 1 histórico** no IndexedDB real (fake-indexeddb, sem mocks), `chamadosFust`/`historicoStatusChamado` **vazios** após abrir e após atualizar status, e o objeto do e-mail **intacto por comparação profunda** contra o snapshot do store.

**Testes da fatia:**

- `tests/unit/controle-fust-repositories.test.ts` — repositórios, índices únicos, transação multi-store com rollback.
- `tests/unit/controle-fust-use-cases.test.ts` — regras dos use-cases (idempotência, domínio de status, auditoria).
- `tests/unit/controle-fust-page.test.ts` — aba, filtros, modal, dirty-state, guard de geração.

## Critérios de aceite da spec v2 nesta fatia

Demais critérios ficam para os próximos planos — RAT/parceiros/visitas/AP/PAC.

| # | Critério | Situação |
| --- | --- | --- |
| 1 | Primeira abertura cria Controle FUST automaticamente | ✔ (Task 4) |
| 2 | A abertura não cria chamado | ✔ (Task 4 — store `chamadosFust` afirmado vazio) |
| 3 | Reabrir recupera o controle sem duplicar | ✔ (Tasks 3–5) |
| 4 | Controle existe sem chamado | ✔ (Tasks 3–5) |
| 5 | Status do controle é manual | ✔ (Tasks 4–5) |
| 6–8 | Parceiros (responsável/implantação/executor) | **próximo plano** (não há cadastro local de parceiro) |
| 9/10 | RAT enviado + identificador separados | **próximo plano** |
| 11 | INEP preenche dados escolares **por relacionamento** | nesta fatia: dados manuais com INEP preservado; relacionamento com cadastro `inep` fica para a integração com `projeto_fust` (pendência registrada abaixo) |
| 12 | Visitas independentes | **próximo plano** |
| 13 | AP pela view | **próximo plano** (não há view local) |
| 14 | Chamados só por ação explícita | ✔ (Task 4) |
| 15 | Associação a chamado existente evita duplicidade | ✔ (Task 3) |
| 16 | Operações críticas preservam integridade e histórico | ✔ (Tasks 3–4 — transação multi-store) |
| 17 | Aba E-mail continua funcionando | ✔ (Task 6 — suíte inteira verde) |

## Pendências explícitas

1. **Lista definitiva de status** — `PENDENTE PREENCHIMENTO`, `EM ANDAMENTO`, `CONCLUÍDO`, `CANCELADO` é **proposta não definitiva**; validar com o responsável/produto antes de considerar fechado (ajuste acontece só em `src/controle-fust/types.ts`).
2. **Cadastro `inep`/parceiros inexistente localmente** — os registros de escola (INEP → dados) e parceiros chegam com a integração `projeto_fust`; nesta fatia os dados escolares são manuais com o INEP preservado como texto.
3. **Sincronização/exportação para o MySQL `projeto_fust`** — nada de SQL/backend nesta fatia; a referência de domínio e regras é `docs/formulario_controle/02_schema_projeto_fust.sql`.
4. **RAT / visitas / AP / PAC** — fora do escopo da fatia do núcleo; planos seguintes.
5. **Merge do worktree de volta à main** — após a estabilização da varredura; conflitos esperados apenas nos arquivos de contato (`src/dashboard/App.tsx`, `src/dashboard/Pages.tsx`, `src/persistence/migrations/index.ts`, `src/services/index.ts` e o store de páginas).
6. **Revisão da Task 5 (padrão teórico de corrida)** — `salvarStatus`/`criarChamado`/`associarExistente` não carregam token de geração como o `abrir` tem. Duas abas sobre o mesmo controle em paralelo podem intercalar escritas (a transação multi-store e os índices únicos preservam a integridade do banco, mas a última escrita vence na UI). Baixo risco para uso monousuário na extensão; registrar para plano futuro se houver necessidade real.
7. **Decisões registradas:**
   - **ESCOPO pré-preenchido por heurística na UI** (pass-through): a heurística vive na camada de UI; o use-case recebe o texto já resolvido.
   - **Paginação client-side** da lista de controles: suficiente para o volume local do IndexedDB.
   - **Wiring do `abrir` sem `reposChamadosFust`** (deliberado): `AbrirControleFustUseCase` recebe apenas o repositório de controles — garantia **estrutural** de que abrir nunca toca chamados; o compilador impõe a regra da Spec §2.1.

## Decisões do responsável — ajustes de uso (15/12/2026, branch `feature/controle-fust-ajustes`)

1. **E-mails com status `ignored` não aparecem na listagem** da aba — sem dados úteis para controle, seriam ruído (o store `emails` segue intocado; a exclusão é só de exibição).
2. **Nº CHAMADO VIVO = INC** extraído, normalizado para `INC<dígitos>`.
3. **INEP pré-preenchido** quando tem exatamente 8 dígitos; fora disso fica manual (não grava dado inválido).
4. **Título exibido = `CHAMADO - INC…`** (`CHAMADO - INC10723129`); sem INC, `INEP 24296317`; sem ambos, assunto saneado — formato definido pelo responsável (16/12/2026) e **idêntico ao título do modal da aba E-mail** para os perfis de chamado.

## Implementação final (16/12/2026, merge das sessões paralelas)

A correção do preenchimento/ESCOPO foi implementada em duas sessões paralelas; no merge prevaleceu a abordagem do master (commits `3d66342`–`718be5d`), que cobre os mesmos requisitos com mais robustez — testes dedicados em `tests/unit/controle-campos.test.ts`:

- **Fonte dos campos, EM ORDEM:** `EmailRecord.attributes` (extração do perfil) → **assunto** → **corpo** (`normalizedBodyText ?? originalBodyText`), pois o dado real ("CHAMADO INC10723129", "INEP 24296317") está no assunto mesmo quando o perfil não define campos com esses nomes.
- **ESCOPO = SOMENTE a descrição da falha** — seção **rotulada** no corpo ("Descrição da falha: …", "Falha: …", "Problema: …"), do rótulo até a próxima seção rotulada; tolera corpo em **linha única** (corte em fronteira de frase + rótulo); assinatura e textos de botão da UI removidos (`stripSignature`/`stripUiButtonText`). **Sem descrição identificável → null**: o campo fica MANUAL em vez de receber texto errado.
- **Pesquisa da lista** cobre título derivado + assunto saneado + INC + INEP.
- **Diagnóstico no console do dashboard** (`diagnosticoEscopo`): se o ESCOPO vier vazio/errado, o log mostra se o corpo foi gravado e se o rótulo foi encontrado.
- Abordagens descartadas do merge (implementações desta branch, supersedidas): pré-preenchimento via `ExtractionRun.results` (runs) e corte do ESCOPO por lista de marcadores do template — a extração rotulada no corpo é mais precisa e testada.
