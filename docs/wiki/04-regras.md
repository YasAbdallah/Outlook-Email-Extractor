# 4. Regras

Uma regra responde à pergunta: **quais mensagens devem ser capturadas e o que
fazer com elas?**

## Campos da regra

| Campo | Uso |
| --- | --- |
| **Nome** | Identificação legível. |
| **Tipo de correspondência** | `Endereço exato` ou `Domínio`. |
| **Valor** | Endereço completo (`joao@empresa.com`) ou domínio (`empresa.com`). |
| **Pastas** | Editor de chips: digite o nome da pasta e clique **Adicionar** (ou Enter); cada pasta vira um chip removível com **×**. **Nenhuma pasta = todas as pastas visitadas.** |
| **Perfis** | Lista de marcação: marque **um ou vários perfis**. Com vários, a regra executa **uma extração por perfil** no mesmo registro. Nenhum marcado = a extração falha com erro registrado. |
| **Modo de processamento** | `Automático` extrai imediatamente; `Com confirmação` cria pendência para revisão. |
| **Escopo temporal** | `Somente futuras` ignora mensagens enviadas antes da criação da regra; `Histórico acessível` inclui mensagens antigas. Também define o **escopo da varredura** (ver [Verificação em segundo plano](16-verificacao-em-segundo-plano.md)): `Histórico acessível` varre o acervo completo da pasta; `Somente futuras` varre apenas as mensagens não lidas. |
| **Prioridade** | Número inteiro opcional; maior prioridade desempata regras de mesma especificidade. |
| **Ativo** | Regras desativadas nunca correspondem. |

## Correspondência

- **Endereço exato:** comparação sem diferenciar maiúsculas/minúsculas,
  aceitando `Nome <endereço>`.
- **Domínio:** corresponde ao domínio exato e a subdomínios. `empresa.com`
  também captura `pessoa@sub.empresa.com`.

## Precedência (RF-005)

Quando mais de uma regra corresponde à mesma mensagem, a ordem é:

1. Endereço exato antes de domínio.
2. Maior prioridade.
3. Data de criação mais antiga.
4. ID da regra (desempate determinístico).

Se houver empate real, o sistema continua determinístico e registra
`ambiguous-rule-match` na auditoria. Se você usar prioridades, evite empates.

## Histórico

`Histórico acessível` permite que mensagens antigas sejam processadas. Pelo
DOM, ele varre o acervo da pasta aberta rolando a lista até carregar todo o
histórico (uma mensagem por vez). Com o **Microsoft Graph** ativado
(ver [Configurações](10-configuracoes.md)), o acervo completo é baixado em
lote, silenciosamente.

## Perfis múltiplos

Quando a regra tem **mais de um perfil marcado**, cada mensagem casada é
processada **uma vez por perfil** (uma execução de extração por perfil, todas
no mesmo registro). Combinado com o **Padrão do título** do perfil
(ver [Perfis](05-perfis.md)), cada perfil só extrai nos assuntos que lhe
interessam — ex.: um perfil para assuntos `CANCELAMENTO…` e outro para
`MANUTENÇÃO - SPREAD…`.

## Chaves de pasta

O nome exibido no Outlook é normalizado para uma chave: minúsculas, sem
acentos, espaços substituídos por `-`. Por exemplo, `Caixa de entrada` se torna
`caixa-de-entrada`. A coluna **Pasta** da lista de e-mails mostra o nome
amigável quando disponível.

A comparação é normalizada nos dois lados: na regra você pode escrever
`Projeto Vivo FUST` **ou** `projeto-vivo-fust` — ambos correspondem à pasta
detectada. Chaves vazias significam todas as pastas visitadas.

## Dicas

- Comece com uma regra de domínio em modo `Com confirmação` para validar os
  seletores antes de processar automaticamente.
- Se uma regra não corresponder, verifique o domínio do remetente e se a pasta
  está na lista (ou deixe a lista vazia).
- Regras podem ser duplicadas pelo botão **Duplicar**; a cópia recebe novo ID e
  o nome com `(cópia)`.
