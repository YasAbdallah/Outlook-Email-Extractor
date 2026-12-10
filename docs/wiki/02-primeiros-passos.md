# 2. Primeiros passos (exemplo completo)

Este exemplo cadastra um domínio, cria um perfil que extrai um número de
chamado e processa mensagens automaticamente.

## Visão geral do fluxo

```text
Perfil de extração → Regra de remetente → Abrir pasta no Outlook →
E-mail detectado → Extração → Revisão no painel → Exportação
```

> A extensão **não busca e-mails em segundo plano**. Ela observa o que aparece
> na pasta que você abre no Outlook Web.

## Passo 1 --- criar o perfil

1. No painel, abra **Perfis** e clique em **Criar**.
2. Preencha:
   - **Nome:** `Chamados de TI`
   - **Descrição:** `Extrai o número do chamado de e-mails de suporte`
   - **Versão:** `1`
3. No campo **Campos (JSON)**, substitua o conteúdo por:

```json
[
  {
    "key": "ticketNumber",
    "label": "Número do chamado",
    "required": true,
    "type": "string",
    "methods": [
      { "type": "regex", "pattern": "\\bINC-\\d{5}\\b", "flags": "i" }
    ],
    "normalizer": "upper"
  }
]
```

4. Clique em **Salvar**. Se houver erro de validação, a mensagem aparece abaixo
   do campo JSON. Detalhes em [Perfis](05-perfis.md).

## Passo 2 --- criar a regra

1. Abra **Regras** e clique em **Criar**.
2. Preencha:
   - **Nome:** `Suporte empresa`
   - **Tipo de correspondência:** `Domínio`
   - **Valor:** `empresa.com`
   - **Perfil:** `Chamados de TI`
   - **Modo de processamento:** `Automático` (ou `Com confirmação` se quiser
     revisar antes de extrair)
   - **Escopo temporal:** `Somente futuras`
   - **Pastas:** deixe vazio para todas as pastas visitadas, ou informe
     `caixa-de-entrada, arquivados` (separadas por vírgula)
   - **Ativo:** ligado
3. Clique em **Salvar**. Detalhes em [Regras](04-regras.md).

## Passo 3 --- monitorar

1. Confirme que o monitoramento está ativo no popup.
2. No Outlook Web, abra a pasta desejada (por exemplo, Caixa de entrada).
3. Abra uma mensagem do domínio configurado para que seu corpo fique visível na
   página.
4. Aguarde alguns instantes: o `MutationObserver` tem debounce padrão de 350 ms.
   Você pode minimizar a aba: a verificação em segundo plano continua em
   [16. Verificação em segundo plano](16-verificacao-em-segundo-plano.md).
5. Abra o painel → **E-mails**. O registro deve aparecer com status
   `completed` (modo automático) ou `pending` (modo confirmação).

Se nada aparecer, abra o cartão **Diagnóstico** no topo do Painel e depois
consulte [Solução de problemas](13-solucao-de-problemas.md).

## Passo 4 --- revisar

1. Clique em **Ver** na linha do e-mail.
2. Confira **Corpo original** e **Corpo tratado** (o texto original nunca é
   sobrescrito).
3. Em **Campos extraídos**, veja o valor, o método usado (`regex`) e a
   validação. Edite se necessário e clique em **Salvar**.
4. Para desfazer a edição, use **Restaurar valor original**.
5. Para executar a extração novamente, use **Reprocessar** (isso cria uma nova
   execução sem apagar a anterior). Detalhes em
   [E-mails e revisão manual](07-emails-e-revisao.md).

## Passo 5 --- verificar a auditoria

No detalhe do e-mail, a seção **Auditoria** mostra eventos como
`email-detected`, `extraction-started` e `extraction-finished`. A página
**Auditoria** do painel mostra todos os eventos. Veja [Auditoria](08-auditoria.md).

## Passo 6 --- exportar

Em **Exportação/Backup**, escolha JSON (estrutura completa), CSV ou XLSX.
Para guardar apenas regras, perfis e preferências, use **Backup de
configurações**. Veja [Exportação e backup](09-exportacao-e-backup.md).
