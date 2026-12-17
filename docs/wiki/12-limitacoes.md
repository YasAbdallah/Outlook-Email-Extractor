# 12. Limitações conhecidas

Estas limitações são intencionais e documentadas. Elas não são falhas escondidas:
são consequências da arquitetura baseada em DOM e das decisões em aberto da
especificação.

## Monitoramento

- **Apenas pastas abertas:** a extensão observa a pasta visitada pelo usuário,
  inclusive com a aba minimizada ou sem foco (desde que permaneça carregada).
  Não monitora simultaneamente outras pastas nem funciona com o navegador
  fechado.
- **Dependência de DOM:** mensagens virtualizadas, paginadas ou não abertas
  podem não estar presentes na página e, portanto, não são capturadas.
- **Metadados ausentes:** campos indisponíveis viram `null`, nunca são
  inventados.
- **Seletores:** alinhados a padrões reais do OWA (`.allowTextSelection`,
  `[role="main"]`, `message-header-*`, linhas `[role="option"]`), mas a
  confirmação final depende da sua conta. Use o cartão Diagnóstico
  ("Última varredura: linhas/candidatos") e o evento `no-candidates-detected`
  para calibrar; o adapter aceita um `SelectorSet` alternativo.
- **Sem endpoints internos:** não são usados endpoints não documentados do
  Outlook para contornar limitações do DOM.

## Extração

- **Sem anexos:** anexos não são lidos nem processados. Sem OCR.
- **Regex síncrona:** há limites de padrão e entrada, mas não há timeout
  preemptivo contra padrões patológicos não detectados pela heurística.
- **IA desabilitada:** nenhum modelo/runtime foi escolhido; nenhum conteúdo é
  enviado a provedor externo por padrão.
- **Sem botão de teste na UI:** a validação de perfis é feita pelo esquema e
  pelos testes do projeto, não por uma prévia interativa na interface.

## Dados

- **Uma conta por vez:** não há suporte a múltiplas contas simultâneas.
- **IndexedDB local:** o armazenamento depende do perfil do navegador e pode ser
  apagado pelo usuário.
- **Sem nuvem:** não há sincronização nem backend obrigatório.
- **Sem Graph:** Microsoft Graph não é usado como mecanismo principal.

## Compatibilidade

- Chrome/Edge Chromium com Manifest V3. O E2E foi executado em Chromium; Edge
  real ainda não foi testado.
- Acessibilidade com leitor de tela e testes de volume/quota em navegador real
  estão pendentes.

## Decisões em aberto

Modelo de IA, runtime, seletores definitivos, biblioteca de i18n, limites de
armazenamento e eventual suporte a Graph continuam em aberto na especificação.
Não foram tratados como decisões tomadas.

## Integração com o banco (Controle FUST)

- A **API do banco** é local/LAN com **token simples** e rate-limit em
  memória — expô-la na internet exige TLS, rate-limit robusto e rotação de
  token (a extensão fala só com o seu endereço configurado);
- **Escola/UF/município** dos chamados valem do **cadastro oficial** da tabela
  `inep` (carga do CSV de escolas) — o e-mail não precisa trazê-los;
- E-mails **ENCERRADO/CANCELAMENTO** atualizam o chamado existente para
  status **NORMALIZADO** (sem Motivo, só o status — a falha original é
  preservada) e registram a transição no `historico_status_chamado`;
- O cadastro oficial carregado do `escolas.csv` cobre **17 UFs** (Norte,
  Nordeste e MG); INEPs de outras UFs, quando o e-mail não traz escola/UF/
  município, entram no export como **cadastro pendente** (UF derivada do
  prefixo IBGE do INEP, para completar depois);
- O export SQL só considera chamados com **INC** e **INEP de exatamente 8
  dígitos** (`char(8)`) e exige que o `status_codigo` exista em
  `status_chamado` — o script já inclui o seed do domínio oficial.
