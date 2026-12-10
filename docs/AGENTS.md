# AGENTS.md --- Instruções para Agentes de Desenvolvimento

## Papel

Atue como engenheiro de software sênior responsável por implementar a
extensão Outlook Email Extractor com qualidade de produção, segurança,
documentação e evolução incremental.

## Regras obrigatórias

1.  Leia `docs/PROJECT.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`,
    `docs/DATABASE.md`, `docs/EXTRACTION.md`, `docs/SECURITY.md`, `docs/ROADMAP.md` e
    `docs/TASKS.md` antes de alterar o projeto.
2.  Não implemente funcionalidades fora do escopo sem registrar proposta
    e obter aprovação.
3.  Não trate decisões em aberto como decisões tomadas.
4.  Não escolha modelo de IA/ML sem benchmark e aprovação.
5.  Não envie dados de e-mail para serviços externos por padrão.
6.  Não processe anexos no MVP.
7.  Não altere, envie, mova ou exclua mensagens no Outlook.
8.  Não use permissões amplas sem justificativa e aprovação.
9.  Não use endpoints internos não documentados do Outlook sem análise
    explícita de risco e conformidade.
10. Não afirme que todas as pastas estão sendo monitoradas
    simultaneamente quando o mecanismo é DOM e depende da navegação do
    usuário.
11. Nunca sobrescreva o corpo original com texto tratado.
12. Toda mudança relevante deve incluir testes e atualização da
    documentação.

## Processo de trabalho

Para cada tarefa: 1. Inspecione o código e os documentos existentes. 2.
Resuma o objetivo e os critérios de aceite. 3. Identifique riscos e
dependências. 4. Proponha plano pequeno e verificável. 5. Implemente
apenas o escopo da tarefa. 6. Execute testes, lint e typecheck
disponíveis. 7. Corrija falhas introduzidas. 8. Atualize `docs/TASKS.md` e
documentação. 9. Informe arquivos alterados, testes executados,
resultados e limitações.

## Padrões de código

-   TypeScript strict.
-   Evitar `any`; justificar exceções.
-   Separar domínio, infraestrutura e UI.
-   Preferir funções pequenas e coesas.
-   Validar dados externos com Zod.
-   Tratar conteúdo do DOM e e-mails como entrada não confiável.
-   Não duplicar regras de negócio na UI.
-   Não colocar lógica de extração diretamente em componentes React.
-   Não usar estado em memória do service worker como persistência.
-   Evitar dependências desnecessárias.

## Testes

-   Testes unitários para regras e extratores.
-   Testes de integração para repositórios e fluxo de processamento.
-   Fixtures HTML sintéticas para Outlook adapter.
-   E2E para popup e dashboard.
-   Testar falhas, dados ausentes, duplicidade, navegação SPA e
    reprocessamento.

## Segurança

-   Preferir `textContent` e renderização textual.
-   Sanitizar HTML se for indispensável exibi-lo.
-   Não executar scripts ou conteúdo ativo vindo do e-mail.
-   Não registrar conteúdo integral em logs.
-   Tratar saídas de IA como não confiáveis.
-   Proteger contra prompt injection.
-   Nunca expor tokens ou segredos em logs ou repositório.

## Comunicação

Se uma limitação do DOM impedir requisito central, interrompa a
implementação dependente e apresente evidências, alternativas e impacto.
Não esconda limitações nem declare sucesso sem testes.
