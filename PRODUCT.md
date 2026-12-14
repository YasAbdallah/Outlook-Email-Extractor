<!-- impeccable:product-schema 1 -->

# PRODUCT.md — Outlook Email Extractor

## Platform

Extensão de navegador **Manifest V3** (Chrome/Edge baseados em Chromium),
composta por: popup de barra de ferramentas, painel (dashboard em aba),
content script no Outlook Web e service worker. Distribuição local
("Carregar descompactada" de `dist/`), sem publicação em loja.

## Users

**Usuário único e primário: o próprio dono do repositório** (uso pessoal).
Perfil técnico (analista de NOC/suporte) que processa diariamente chamados
NOC/telefonica e o projeto FUST: lê e-mails de pastas específicas
(`Cancelados`, `projeto-vivo-fust`), extrai dados estruturados (INC, motivo,
descrição da falha) e os leva para acompanhamento externo. Não há
multiusuário, contas ou sincronização — cada instalação é independente.

## Product Purpose

Eliminar o trabalho manual de abrir e-mail por e-mail, copiar campos
importantes (número de incidente, motivo, descrição da falha, data) e
organizá-los. A extensão monitora pastas mapeadas em regras, extrai os dados
definidos em perfis, permite revisão manual e exporta o resultado —
**transformando e-mails não estruturados em registros organizados e
exportáveis**, com o mínimo de cliques.

## Positioning

Ferramenta pessoal de produtividade, **local-first**: todos os dados (e-mails
extraídos, perfis, regras, auditoria, tokens) ficam no IndexedDB do
navegador; nada é enviado a servidores da extensão. Integração externa única
e opcional: **Microsoft Graph** (ativada e conectada pelo usuário) para
varredura em massa silenciosa da própria caixa. A extensão nunca envia,
responde, move, exclui ou altera o estado de leitura das mensagens (o único
efeito de leitura vem do próprio Outlook ao abrir mensagens no modo DOM).

## Operating Context

- Contexto de uso: Outlook Web corporativo (`outlook.cloud.microsoft` e
  hosts afins), com abas frequentemente minimizadas ou sem foco durante o
  expediente.
- Condições reais: o DOM do novo Outlook muda sem aviso; a aba pode ser
  descarregada; a sessão da extensão pode ser recarregada a qualquer
  momento. O sistema precisa se recuperar desses eventos sem intervenção.
- Processamento em segundo plano é esperado (alarmes de 30 s, varreduras de
  minutos de duração), sem bloquear a navegação do usuário no e-mail.
- Idioma primário da interface: **pt-BR** (en disponível como secundário).

## Capabilities and Constraints

- **Regras**: remetente/domínio + múltiplas pastas + múltiplos perfis, com
  precedência determinística e escopo temporal (`Somente futuras` /
  `Histórico acessível`).
- **Perfis**: campos com métodos visual/regex, validação Zod, padrão de
  assunto (regex) e molde de título; norma automática de título
  (CHAMADO/ENCERRADO - INC) pelo nome do perfil.
- **Varredura**: por DOM (leitura assistida silenciosa, escopo por histórico
  vs não lidas, cancelável) ou em massa via Microsoft Graph (opcional).
- **Painel**: lista filtrável/paginada, revisão manual validada, deduplicação
  por valor extraído, exportação dinâmica (JSON/CSV/XLSX), backup/importação.
- **Restrições duráveis**: sem dados mockados em nenhum fluxo (tudo que a
  varredura processa vem do Outlook real ou da API do Graph); sem alteração
  de mensagens na conta; sem envio de conteúdo a serviços externos por
  padrão; IA externa permanece desativada até decisão e aprovação explícitas.

## Brand Commitments

**O tema escuro "premium" (estilo Linear) é um compromisso durável**: fundo
escuro, acento **teal/emerald**, densidade arejada (espaçamento generoso),
tipografia limpa com rótulos curtos em caixa alta para cabeçalhos de
tabela/refinamentos. Refinamentos de hierarquia, spacing e feedback são
bem-vindos; a identidade dark + teal não é negociável.

## Evidence on Hand

- Implementação completa e funcional (MV3 + React + Tailwind + Zod), 116
  testes (unit/integração) + 4 E2E Playwright passando.
- 18 páginas de wiki de uso publicadas no build (`dist/wiki/`) e navegáveis
  dentro da extensão.
- Uso real pelo dono do projeto contra uma conta Outlook Web autenticada
  (regras NOC/FUST em produção pessoal).
- Fixtures HTML sintéticas para os seletores do adapter (testes); a validação
  contínua com o DOM real do Outlook é responsabilidade do usuário via
  diagnóstico/auditoria.

## Product Principles

1. **Local-first, sempre.** Nenhum dado de e-mail sai da máquina sem
   consentimento explícito e granular do usuário (Graph é opt-in).
2. **Não destrutivo.** A caixa postal é sagrada: ler, nunca alterar.
3. **Transparente e auditável.** Toda ação relevante deixa evento sanizado na
   auditoria; o diagnóstico mostra por que algo não funcionou.
4. **Recovery silencioso.** Recarregamento de extensão, aba descartada ou
   crash do service worker se recuperam sem intervenção manual (re-injeção,
   locks, baseline persistido).
5. **Dados reais ou nada.** Nenhum fluxo depende de dados inventados; se não
   há dado do Outlook/Graph, o estado mostra vazio com explicação.
6. **Interface calma.** Feedback claro, densidade arejada, nada de
   alarde — a ferramenta trabalha em segundo plano e informa.
