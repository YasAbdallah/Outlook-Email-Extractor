# ARCHITECTURE.md --- Arquitetura Técnica

## 1. Stack aprovada como base

-   Chrome Extensions Manifest V3.
-   TypeScript.
-   React.
-   Vite.
-   Tailwind CSS.
-   shadcn/ui.
-   IndexedDB.
-   Zustand.
-   Zod.
-   Vitest.
-   Playwright.

As versões devem ser escolhidas como versões estáveis e compatíveis no
início do desenvolvimento, registradas no lockfile. Não atualizar
dependências automaticamente sem testes.

## 2. Visão geral

A extensão deve ser organizada em contextos separados:

1.  **Content Script / Outlook Adapter:** observa a interface e extrai
    dados visíveis.
2.  **Background Service Worker:** coordena eventos, notificações,
    mensagens entre contextos e tarefas que não dependam do DOM.
3.  **Application Core:** regras de negócio, correspondência de
    remetentes, orquestração e status.
4.  **Extraction Engine:** métodos visual, Regex e adaptadores de IA/ML.
5.  **Persistence:** repositórios IndexedDB e migrações.
6.  **UI:** popup e painel.
7.  **Export/Import:** serialização, validação e arquivos.
8.  **Audit:** eventos de auditoria.

## 3. Estrutura sugerida

``` text
outlook-email-extractor/
├── public/
│   └── manifest.json
├── src/
│   ├── background/
│   │   ├── service-worker.ts
│   │   └── message-router.ts
│   ├── content/
│   │   ├── outlook-content.ts
│   │   ├── dom-observer.ts
│   │   ├── outlook-adapter.ts
│   │   └── selectors/
│   ├── popup/
│   │   ├── main.tsx
│   │   └── App.tsx
│   ├── dashboard/
│   │   ├── main.tsx
│   │   └── App.tsx
│   ├── core/
│   │   ├── domain/
│   │   ├── use-cases/
│   │   ├── rules/
│   │   └── status/
│   ├── extraction/
│   │   ├── contracts/
│   │   ├── visual/
│   │   ├── regex/
│   │   ├── ai/
│   │   ├── validators/
│   │   └── extraction-orchestrator.ts
│   ├── persistence/
│   │   ├── db.ts
│   │   ├── repositories/
│   │   └── migrations/
│   ├── audit/
│   ├── notifications/
│   ├── export/
│   ├── import/
│   ├── shared/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── utils/
│   └── i18n/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── AGENTS.md
├── README.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

A estrutura é uma referência inicial; o agente pode refiná-la mediante
justificativa registrada.

## 4. Fluxo de detecção

1.  Content script confirma que está em uma página suportada do Outlook
    Web.
2.  Adapter identifica a pasta/visualização atual.
3.  MutationObserver observa mudanças relevantes.
4.  Adapter identifica elementos de mensagem carregados.
5.  Quando necessário, a extensão lê detalhes de uma mensagem somente
    após ela estar aberta/visível na interface.
6.  Um objeto normalizado `DetectedEmailCandidate` é enviado ao core.
7.  O core aplica regra de remetente/domínio e escopo da pasta.
8.  Deduplicação verifica a identidade da mensagem.
9.  O sistema cria ou atualiza registro com status apropriado.
10. O modo automático inicia extração; o modo de confirmação cria
    pendência e notifica.

## 5. Limitação fundamental do DOM

MutationObserver detecta alterações no DOM; não é uma API de eventos de
e-mail. A interface pode virtualizar linhas, carregar dados sob demanda,
alterar atributos ou mudar seletores. A extensão não deve presumir que
toda mensagem da pasta esteja presente no DOM.

A prova de conceito deve verificar: - Como identificar a pasta atual. -
Como obter remetente, assunto, destinatários, datas e corpo. - Como
obter um identificador estável da mensagem sem acessar APIs privadas não
documentadas. - Se mensagens listadas contêm todos os metadados ou se é
necessário abrir a mensagem. - Como tratar conversas agrupadas,
mensagens encadeadas e itens não lidos. - Como detectar navegação SPA e
reconstrução da página. - Como impedir múltiplos observers. - Como
tratar paginação, scroll virtualizado e carregamento incremental.

Se o DOM não expuser um ID confiável, documentar limitações e usar
fingerprint composto como fallback. Não utilizar endpoints internos não
documentados sem revisão explícita de risco e conformidade.

## 6. Manifest V3 e contextos

-   Content script: acesso à página e DOM.
-   Service worker: coordenação, alarmes/eventos suportados,
    notificações e mensagens.
-   Popup: interface efêmera.
-   Dashboard: página de extensão persistente enquanto aberta.

Não depender de variáveis em memória do service worker para estado
durável: ele pode ser encerrado pelo navegador. Persistir estado
necessário no IndexedDB.

Permissões devem ser limitadas ao domínio do Outlook Web e às APIs
necessárias. Definir host permissions exatas após a prova de conceito.
Evitar `"<all_urls>"`.

## 7. Contratos internos

Criar contratos tipados para: - `DetectedEmailCandidate` -
`EmailRecord` - `MonitoringRule` - `ExtractionProfile` -
`ExtractionRun` - `ExtractedField` - `AuditEvent` - `FolderState` -
`ExtensionSettings`

Usar Zod para validar mensagens entre content script, service worker e
UI, além de arquivos importados.

## 8. Estado e comunicação

-   Zustand para estado de interface, não como fonte única de
    persistência.
-   Mensageria tipada entre content script e service worker.
-   Validar toda mensagem recebida.
-   Não confiar em dados do DOM como dados tipados/seguros antes de
    normalização.
-   Usar IDs de correlação para operações assíncronas.

## 9. UI

-   Popup enxuto para estado e ações rápidas.
-   Dashboard como página própria da extensão.
-   Sidebar com Dashboard, E-mails, Regras, Perfis, Auditoria,
    Exportação/Backup e Configurações.
-   Temas claro/escuro.
-   Layout responsivo.
-   pt-BR por padrão e camada i18n.

## 10. Testabilidade

O Outlook adapter deve depender de uma interface de leitura/seletores,
para que testes usem fixtures HTML sem depender do Outlook real. Criar
fixtures anonimizadas e sintéticas; nunca versionar e-mails reais ou
dados pessoais.
