# REQUIREMENTS.md --- Requisitos Funcionais e Não Funcionais

## 1. Requisitos funcionais

### RF-001 --- Monitoramento do Outlook Web

A extensão deve monitorar a interface do Outlook Web enquanto a página
estiver aberta. O monitoramento continua quando a aba está minimizada ou sem
foco, desde que a aba permaneça carregada: um alarme do service worker pede
novas varreduras da pasta atualmente aberta.

### RF-002 --- Navegação entre pastas

O usuário deve poder selecionar várias pastas para monitoramento. No
MVP, a extensão observa a pasta atualmente aberta e processa as
mensagens carregadas nela; não deve alegar monitoramento simultâneo em
segundo plano de pastas não visitadas.

### RF-003 --- Conta

O MVP deve operar com uma conta Outlook por vez.

### RF-004 --- Regras de remetente

O usuário deve cadastrar regras por endereço individual ou domínio.

Campos mínimos da regra: - Identificador. - Nome. - Tipo de
correspondência: endereço exato ou domínio. - Valor. - Ativa/inativa. -
Modo: automático ou confirmação. - Escopo temporal: somente mensagens
futuras ou incluir histórico acessível. - Pastas selecionadas. - Perfil
de extração associado. - Datas de criação e atualização.

### RF-005 --- Correspondência de regras

O sistema deve definir e documentar precedência quando mais de uma regra
corresponder à mesma mensagem. Recomendação inicial: endereço exato tem
precedência sobre domínio; em empate, exigir prioridade configurável ou
impedir regras ambíguas.

### RF-006 --- Histórico

Quando a opção de histórico for habilitada, o sistema deve processar
apenas mensagens antigas que estejam acessíveis/carregadas por navegação
normal do Outlook Web. Não deve prometer varredura completa de toda a
caixa postal via DOM.

### RF-007 --- Extração de metadados

Extrair, quando disponíveis: - ID estável da mensagem. - Remetente. -
Destinatário(s). - Assunto. - Data/hora de envio. - Data/hora de
recebimento.

Campos indisponíveis devem ser representados como ausentes/nulos, nunca
inventados.

### RF-008 --- Corpo do e-mail

Extrair o corpo textual integral acessível da mensagem, sem processar
anexos.

### RF-009 --- Conteúdo original e tratado

Preservar o texto original extraído e disponibilizar uma versão
normalizada/tratada separadamente. A normalização não pode sobrescrever
o original.

### RF-010 --- Perfis

Permitir criar, editar, duplicar e excluir perfis reutilizáveis. Um
perfil pode ser associado a uma ou mais regras, mas o comportamento de
associação múltipla deve ser validado para evitar conflitos de
configuração.

### RF-011 --- Métodos de extração

Disponibilizar: - Visual: definição de campos e padrões simples sem
código. - Regex: padrões com grupos de captura. - IA/ML: instruções em
linguagem natural e adaptador para mecanismo de inferência.

Os métodos devem ser modulares e combináveis por campo ou por etapa, com
ordem e fallback explícitos.

### RF-012 --- IA/ML

A tecnologia/modelo não está decidido. A arquitetura deve suportar
adaptadores substituíveis. Priorizar execução local quando viável.
Nenhum conteúdo pode ser enviado a serviço externo sem configuração e
consentimento explícitos.

### RF-013 --- Validação

Permitir definir campos obrigatórios/opcionais, tipo, formato, valores
permitidos e validações personalizadas suportadas.

### RF-014 --- Revisão manual

O usuário deve poder corrigir valores extraídos. O sistema deve
preservar o valor original produzido pelo mecanismo e registrar a
correção manual no histórico.

### RF-015 --- Status

Cada registro deve suportar: - Pendente. - Processando. - Concluído. -
Erro. - Ignorado.

### RF-016 --- Confirmação

No modo de confirmação, apresentar remetente, assunto, data, regra e
perfil. Ações: extrair agora, ignorar ou processar depois.

### RF-017 --- Deduplicação

Usar identificador estável da mensagem quando disponível. Se não houver
identificador confiável, usar uma chave composta/hash como fallback,
marcando a origem e o nível de confiança do identificador. Não assumir
que uma chave composta é universalmente única.

### RF-018 --- Reprocessamento

Permitir reprocessamento manual sem duplicar o registro. Preservar
conteúdo original, registrar versão do perfil e resultado de cada
execução.

### RF-019 --- Painel

Disponibilizar: - Dashboard. - Listagem de mensagens. - Pesquisa por
remetente, assunto e conteúdo. - Filtros por período, remetente, pasta e
status. - Visualização de metadados, conteúdo original/tratado e campos
extraídos. - Edição manual. - Reprocessamento. - Exclusão individual e
em lote.

### RF-020 --- Popup

Exibir estado do monitoramento, contador de pendências, controle de
ativação/desativação e atalho para o painel.

### RF-021 --- Notificações

Suportar notificações do navegador, indicador/contador no ícone da
extensão e atualização do painel. Cada mecanismo deve poder ser
ativado/desativado.

### RF-022 --- Exportação

Exportar registros para: - JSON com estrutura completa. - CSV para
análise tabular. - XLSX para planilha.

A exportação deve permitir selecionar registros/filtros e documentar
como campos complexos são serializados em CSV/XLSX.

### RF-023 --- Backup e restauração

Exportar/importar regras, perfis e configurações gerais. Validar versão
do esquema, integridade e conflitos. Solicitar confirmação antes de
sobrescrever. Backup de configurações é independente dos dados de
e-mail.

### RF-024 --- Auditoria

Registrar identificação, regra aplicada, início/fim da extração, método
utilizado, campos encontrados/ausentes, erros, correções,
reprocessamentos e exclusões. Cada evento deve conter data/hora e
referência ao registro quando aplicável.

### RF-025 --- Retenção

Manter dados indefinidamente por padrão. Exclusão somente por ação
manual no MVP. Preparar a arquitetura para política futura de retenção.

### RF-026 --- Exclusão total

Oferecer mecanismo para excluir os dados e configurações da extensão,
com confirmação clara. Não excluir nem alterar mensagens na conta
Outlook.

### RF-027 --- Idioma

Interface padrão pt-BR, preparada para i18n.

## 2. Requisitos não funcionais

### RNF-001 --- Privacidade

Processamento local por padrão. Sem telemetria de conteúdo de e-mails.

### RNF-002 --- Segurança

Permissões mínimas, validação de dados, proteção contra XSS e tratamento
seguro de conteúdo HTML recebido.

### RNF-003 --- Desempenho

Evitar polling agressivo e observadores duplicados. Debounce/throttle
para mutações do DOM. Processar lotes com limites e permitir
cancelamento seguro quando a página mudar. A revarredura de abas ocultas
usa um alarme de 30 s do service worker, configurável pelo usuário, sem
requisições de rede e sem leitura de pastas não carregadas.

### RNF-004 --- Resiliência

Recuperar-se de navegação SPA, atualização do DOM, reinício do service
worker e falhas de extração sem duplicar registros.

### RNF-005 --- Compatibilidade

Chrome e Edge Chromium com Manifest V3. Versões mínimas devem ser
definidas e testadas durante a implementação.

### RNF-006 --- Manutenibilidade

TypeScript estrito, módulos com responsabilidades claras, testes
automatizados e documentação atualizada.

### RNF-007 --- Acessibilidade

Navegação por teclado, foco visível, rótulos acessíveis, contraste
adequado e mensagens de estado compreensíveis.

### RNF-008 --- Integridade

Nunca substituir o conteúdo original por texto tratado. Importações e
migrações devem ser transacionais ou recuperáveis.

### RNF-009 --- Limites locais

Monitorar quota e falhas do IndexedDB. Informar o usuário quando o
armazenamento estiver próximo de limites ou indisponível.

## 3. Critérios globais de aceite

-   Nenhuma permissão ampla sem justificativa documentada.
-   Nenhum envio externo de e-mail sem consentimento.
-   Mensagens duplicadas não geram registros duplicados quando a
    identidade pode ser determinada.
-   Falhas são visíveis e auditáveis.
-   Exportações são reimportáveis quando o formato for destinado a
    backup.
-   Testes cobrem regras, parsing, validação, deduplicação e
    persistência.
