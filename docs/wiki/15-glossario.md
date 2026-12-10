# 15. Glossário

| Termo | Significado |
| --- | --- |
| **Adapter (Outlook adapter)** | Camada que lê o DOM do Outlook sem alterá-lo. Pode ser trocada ou configurada por seletores. |
| **Conta (`accountKey`)** | Identificador local não sensível da conta monitorada. Não armazena senha nem token. |
| **Candidato (`DetectedEmailCandidate`)** | Mensagem normalizada detectada pelo content script antes de virar registro. |
| **Chave de identidade (`identityKey`)** | Chave usada para deduplicação: ID exposto, atributo DOM ou fingerprint. |
| **Confiança da identidade** | `strong` (ID confiável), `fallback` (fingerprint, pode colidir) ou `uncertain`. |
| **Corpo original (`originalBodyText`)** | Texto capturado da mensagem. Imutável após a captura. |
| **Corpo tratado (`normalizedBodyText`)** | Versão normalizada e derivada do corpo original. |
| **Execução (`ExtractionRun`)** | Uma rodada de extração sobre um e-mail, com perfil, versão, métodos e resultados. |
| **Campo extraído (`ExtractedField`)** | Valor de um campo do perfil, com valor bruto, valor final, método e validação. |
| **Perfil (`ExtractionProfile`)** | Conjunto ordenado de campos e métodos de extração, versionado. |
| **Regra (`MonitoringRule`)** | Critério de remetente/domínio, modo de processamento, escopo e perfil associado. |
| **Pasta (`folderKey`)** | Nome normalizado da pasta observada (minúsculas, sem acentos, com `-`). |
| **MutationObserver** | API do navegador que avisa mudanças no DOM. Não é um evento de e-mail. |
| **Debounce** | Espera configurável antes de processar mutações, evitando trabalho repetido. |
| **Revarredura em segundo plano** | Solicitação periódica (alarme de 30 s) para que o content script leia novamente a pasta aberta, inclusive com a aba minimizada. |
| **SPA** | Aplicação de página única: a URL e a pasta mudam sem recarregar a página. |
| **Fingerprint** | Hash composto por remetente, data, assunto e corpo usado quando não há ID confiável. |
| **Status** | `pending`, `processing`, `completed`, `error` ou `ignored`. |
| **Auditoria (`AuditEvent`)** | Registro sanitizado de um evento relevante, com data/hora e correlação. |
| **Correlação (`correlationId`)** | ID que agrupa eventos da mesma operação assíncrona. |
| **ReDoS** | Regex com padrão patológico que pode consumir muito tempo/memória. |
| **Prompt injection** | Tentativa de usar o conteúdo do e-mail para alterar instruções de um modelo de IA. |
| **IndexedDB** | Banco local do navegador usado como persistência principal. |
| **Quota** | Limite de armazenamento do navegador para o banco local. |
| **MV3** | Manifest V3, o formato atual de extensões Chrome/Edge. |
| **Badge** | Contador exibido sobre o ícone da extensão. |
