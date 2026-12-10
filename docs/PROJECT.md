# PROJECT.md --- Visão Geral do Projeto

## 1. Nome provisório

Outlook Email Extractor

O nome é provisório e poderá ser alterado.

## 2. Visão

Construir uma extensão para Google Chrome e Microsoft Edge que monitore
o Outlook Web enquanto a página estiver aberta, identifique mensagens de
remetentes ou domínios configurados e extraia metadados, conteúdo
textual e campos personalizados.

A solução deve priorizar processamento local, privacidade,
rastreabilidade e configuração pelo usuário.

## 3. Objetivos

-   Monitorar uma conta Microsoft aberta no Outlook Web.
-   Permitir cadastrar regras por endereço de e-mail ou domínio.
-   Processar mensagens automaticamente ou após confirmação.
-   Permitir selecionar várias pastas, monitoradas conforme o usuário
    navega até elas.
-   Extrair metadados e o corpo textual integral.
-   Preservar o conteúdo original e gerar uma versão tratada.
-   Extrair campos personalizados por configuração visual, Regex e
    IA/ML.
-   Armazenar dados localmente no navegador.
-   Oferecer painel, popup, notificações, auditoria e exportações.
-   Permitir backup e restauração de configurações.

## 4. Público e ambiente

-   Usuário individual.
-   Uma conta Outlook por vez.
-   Outlook Web em Chrome e Edge baseados em Chromium.
-   Idioma padrão: português brasileiro (pt-BR).

## 5. Escopo do MVP

### Incluído

-   Extensão Manifest V3.
-   TypeScript, React, Vite, Tailwind CSS e shadcn/ui.
-   Monitoramento da interface do Outlook Web via content script e
    MutationObserver.
-   Cadastro de remetentes e domínios.
-   Seleção de pastas.
-   Regras de processamento automático ou com confirmação.
-   Extração de metadados e corpo textual.
-   Conteúdo original e conteúdo tratado.
-   Perfis reutilizáveis de extração.
-   Métodos visual, Regex e integração modular de IA/ML.
-   IndexedDB.
-   Deduplicação, reprocessamento e status.
-   Painel e popup.
-   Notificações e contador.
-   Pesquisa, filtros, edição manual e exclusão.
-   Exportação JSON, CSV e XLSX.
-   Auditoria.
-   Backup/restauração de configurações.
-   Retenção indefinida com exclusão manual.
-   Preparação para i18n.

### Fora do MVP

-   Leitura ou processamento de anexos.
-   OCR.
-   Suporte a múltiplas contas simultâneas.
-   Backend obrigatório.
-   Sincronização em nuvem.
-   Envio, resposta, movimentação ou exclusão de mensagens no Outlook.
-   Microsoft Graph como mecanismo principal.
-   Execução de monitoramento quando o navegador estiver fechado.
-   IA externa habilitada por padrão.

## 6. Princípios

1.  Local-first: dados de e-mail permanecem no navegador por padrão.
2.  Least privilege: solicitar o mínimo de permissões.
3.  Modularidade: Outlook DOM, extração, persistência e UI devem ser
    independentes.
4.  Transparência: mostrar regra aplicada, método utilizado e resultado.
5.  Não destrutivo: não alterar mensagens na caixa postal.
6.  Recuperabilidade: tratar reinicializações, navegação, falhas e
    limites de armazenamento.
7.  Evolução incremental: validar cada fase antes de iniciar a seguinte.

## 7. Premissas e riscos

O monitoramento por DOM é dependente da implementação interna do Outlook
Web. O DOM pode mudar, mensagens podem ser virtualizadas e conteúdo pode
não estar presente até que o usuário abra uma mensagem. Portanto, a
primeira fase técnica deve ser uma prova de conceito.

A extensão só deve processar conteúdo efetivamente acessível na página e
por permissões concedidas pelo usuário. Não deve tentar contornar
controles de autenticação, autorização ou segurança da Microsoft.

## 8. Definição de sucesso

O MVP será considerado funcional quando: - Detectar mensagens elegíveis
nas pastas selecionadas enquanto o usuário navega no Outlook Web. - Não
criar registros duplicados para a mesma mensagem. - Extrair metadados e
corpo textual com indicação de campos ausentes. - Permitir revisão e
correção. - Persistir localmente após fechar e reabrir o navegador. -
Exportar dados nos formatos definidos. - Exibir auditoria e tratar
falhas sem perda do conteúdo original.
