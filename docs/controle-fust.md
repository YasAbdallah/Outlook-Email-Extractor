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

Aplicadas em `src/dashboard/controle-fust/campos.ts` (fonte única das heurísticas) com testes em `tests/unit/controle-fust-page.test.ts`:

1. **E-mails com status `ignored` não aparecem na listagem** da aba — sem dados úteis para controle, seriam ruído (o store `emails` segue intocado; a exclusão é só de exibição).
2. **Título exibido (lista e modal) = INC + INEP** derivados do extraído (ex.: `INC10657587 · INEP 00012345`); sem INC/INEP, fallback para o assunto do e-mail. Substitui o §5 da spec ("título extraído do e-mail") por decisão do responsável — o e-mail original continua intocado.
3. **Nº CHAMADO VIVO = INC** extraído (valor com código completo, ex.: dentro de `CHAMADO - INC10657587`, ou chave "inc" com ≥ 5 dígitos, sempre normalizado para `INC<dígitos>`). A heurística anterior procurava chaves "chamado/ticket/protocolo".
4. **ESCOPO = descrição de falha** extraída (chave "falha"; "descrição" só como fallback; "problema/ocorrência" saíram da heurística).
5. **INEP pré-preenchido** quando o extraído tem exatamente 8 dígitos; fora disso fica manual (não grava dado inválido).
6. A busca por título da lista pesquisa o **título derivado** — encontra por INC e por INEP além do assunto.
7. **Fonte dos campos extraídos (correção, 16/12/2026):** os campos vivem nas **execuções de extração** (`ExtractionRun.results`), não em `EmailRecord.attributes` (que só tem chaves de sistema). `camposDoEmail` mescla attributes + results (a execução mais recente vence); a aba carrega os runs em lote (`runs.listAll()` na lista, `listByEmail` no modal) e a abertura espera a fase de runs antes de chamar o use-case (token de geração gravado antes do primeiro `await`).
8. **Título = O MESMO do modal da aba E-mail (16/12/2026):** lista e modal usam `tituloDoEmail` → `buildEmailTitle(emailId, runs, profiles)` (título padronizado do perfil / regra "CHAMADO - INC…" / valores mesclados), com fallback para o assunto. Substitui a derivação anterior "INC · INEP".
9. **ESCOPO = descrição da falha, cortado no template (16/12/2026):** o valor da falha extraída é truncado no primeiro marcador padronizado do template dos e-mails (`escopoDaFalha` em `campos.ts`: "Favor orientar o técnico", "VISITAS…", "Material necessário", "Validações:", "Atenção!", "IMPORTANTE:", "Atenciosamente", aviso de confidencialidade). Sem marcador, texto integral; pontuação final aparada. Exemplo do responsável: fica só "Necessário resetar e reconfigurar o firewall com o ip abaixo:…8.8.8.1.1.1.1".
