# USER_GUIDE.md --- Instalação e Uso

> Para uma versão navegável, com páginas por tema e exemplos detalhados, use a
> [wiki de uso](wiki/index.md).

## 1. Instalação (modo desenvolvedor)

Requisitos: Node.js 20+ e um Chrome/Edge baseado em Chromium.

```powershell
npm install
npm run build
```

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative o **Modo desenvolvedor**.
3. Clique em **Carregar descompactada** e selecione a pasta `dist/` deste projeto.
4. Confirme que a extensão "Outlook Email Extractor" aparece sem erros.

O ícone da extensão abre o popup; o painel completo abre pelo botão **Abrir
painel** ou clicando com o botão direito no ícone → **Opções**. O botão
**Abrir wiki de uso** (popup ou rodapé da barra lateral do painel) abre a
documentação incluída na própria extensão, sem acessar a internet.

## 2. Antes de usar

Leia `docs/FEASIBILITY.md`. A compatibilidade com o Outlook Web real ainda
precisa ser validada com uma conta autenticada (os testes usam fixtures
sintéticas). Os seletores atuais são hipóteses; se nenhuma mensagem for
detectada, a causa mais provável é seletor desatualizado.

## 3. Fluxo básico

1. **Perfis**: crie um perfil de extração. Cada campo define chave, rótulo,
   tipo, obrigatoriedade e métodos (visual, Regex ou IA). Para Regex, use o
   botão de teste mental com amostras locais antes de salvar: padrões com
   quantificadores aninhados são rejeitados.
2. **Regras**: cadastre um endereço exato ou domínio. Escolha:
   - modo **automático** (extrai imediatamente) ou **com confirmação** (cria
     pendência);
   - escopo: **somente futuras** ou **histórico acessível** (apenas mensagens
     carregadas por navegação normal);
   - pastas: lista vazia significa todas as pastas visitadas;
   - perfil associado e prioridade (endereço exato vence domínio; maior
     prioridade desempata).
3. **Monitoramento**: mantenha o botão do popup ativado e navegue até a pasta
   desejada no Outlook Web. A extensão processa **apenas o que está visível na
   página**. Não há varredura de pastas não abertas. A aba pode ficar
   minimizada ou sem foco: um alarme do service worker solicita uma nova
   leitura da pasta aberta a cada 30 s (configurável em Configurações). A aba
   precisa permanecer aberta; com o navegador fechado não há monitoramento.
4. **E-mails**: no painel, pesquise/filtre, abra um registro, confira metadados,
   **corpo original** e **corpo tratado**, campos extraídos e a auditoria.
   Corrija valores manualmente, restaure o valor extraído, reprocesse, ignore
   ou exclua.
5. **Auditoria**: mostra detecção, regra aplicada, início/fim da extração,
   método, campos ausentes, erros, correções e exclusões --- sem corpo de
   e-mail integral.

## 4. Exportação e backup

- **JSON**: estrutura completa (e-mails, execuções e auditoria).
- **CSV / XLSX**: colunas tabulares; `recipients` e `attributes` são
  serializados como strings JSON. O XLSX é um OOXML mínimo, sem fórmulas.
- **Backup de configurações**: exporta regras, perfis, pastas e preferências
  (sem e-mails). Na importação, escolha **Ignorar existentes** ou
  **Sobrescrever**. Backups com versão de esquema mais nova são recusados.

## 5. Privacidade e permissões

- Processamento local por padrão; nenhum conteúdo é enviado a terceiros.
- Permissões: `notifications`, `alarms` (revarredura com aba minimizada) e
  hosts do Outlook Web. Sem `<all_urls>`, `cookies`, `history` ou `tabs`.
- A extensão **não altera, envia, move nem exclui** mensagens na conta Outlook.
- A exclusão total remove somente dados da extensão, no IndexedDB do navegador.
- IA externa permanece desabilitada: nenhum modelo foi aprovado e nenhuma chave
  de API é solicitada.

## 6. Limitações e solução de problemas

O cartão **Diagnóstico** no Painel mostra o estado de monitoramento, regras
ativas, regras com perfil, perfis, detecções registradas e o aviso de
`no-candidates-detected` (seletores desatualizados). Não há comando npm para
"ativar" a extensão em tempo de execução: rode `npm install` uma vez, `npm run
build` após mudanças e clique em **Recarregar** na página da extensão.

| Sintoma | Causa provável | Ação |
| --- | --- | --- |
| Nenhum e-mail detectado | Seletores não correspondem ao Outlook real | Verifique `FEASIBILITY.md` e ajuste `DEFAULT_SELECTORS` em `src/content/selectors/` |
| Mensagem sem corpo | Corpo ainda não foi aberto/visível | Abra a mensagem no Outlook e aguarde a mutação ser observada |
| Registro com status `error` | Perfil não associado ou extração inválida | Veja a auditoria e o `lastError` do registro |
| Muitos registros "pendentes" | Regras em modo confirmação | Revise e ignore/extraia manualmente |
| Aba minimizada não processa | Verificação em segundo plano desabilitada ou aba descarregada pelo navegador | Ative a opção em Configurações e mantenha a aba aberta |
| Aviso de armazenamento cheio | Quota do IndexedDB | Exporte dados e exclua manualmente; nada é apagado automaticamente |

## 7. Comandos de desenvolvimento

```powershell
npm run check       # typecheck + lint + testes unitários/integração + build
npm run test        # Vitest (unit/integration)
npm run test:e2e    # Playwright (popup + painel)
npm run icons       # regenera PNGs determinísticos em public/icons
```
