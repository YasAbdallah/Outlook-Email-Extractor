# 5. Perfis

Um perfil define **quais campos extrair e como**. Ele pode ser associado a uma
ou mais regras.

## Estrutura

| Campo | Uso |
| --- | --- |
| **Nome** | Identificação do perfil. O nome também define a **norma de título** (veja abaixo). |
| **Descrição** | Texto livre. |
| **Versão** | Número inteiro. Cada reprocessamento registra a versão usada. |
| **Padrão do título (regex, opcional)** | O perfil só extrai quando o **assunto** do e-mail casa com a regex (case-insensitive). Use `^` para exigir o início — ex.: `^MANUTENÇÃO - SPREAD`. Vazio = qualquer assunto. |
| **Molde do título (opcional)** | Título padronizado na lista de e-mails: `{chaveDoCampo}` é substituído pelo valor extraído — ex.: `CHAMADO - {incidente}`. |
| **Campos (JSON)** | Array com as definições dos campos, validado com Zod ao salvar. |

A interface usa um editor JSON para os campos. Isso mantém o perfil
versionável e permite copiar/colar exemplos. Se o JSON estiver inválido ou
violar o esquema, a mensagem de erro aparece abaixo do campo e nada é salvo.

## Definição de campo

```json
{
  "key": "ticketNumber",
  "label": "Número do chamado",
  "description": "Identificador no formato INC-00000",
  "required": true,
  "type": "string",
  "methods": [
    { "type": "regex", "pattern": "\\bINC-\\d{5}\\b", "flags": "i" }
  ],
  "allowedValues": [],
  "validationPattern": "",
  "maxLength": 20,
  "normalizer": "upper",
  "fallbackValue": null
}
```

### Propriedades

| Propriedade | Significado |
| --- | --- |
| `key` | Identificador único do campo: letra inicial, depois letras, números ou `_`. |
| `label` | Nome exibido na revisão manual. |
| `required` | Se `true`, ausência gera validação `invalid`. |
| `type` | `string`, `number`, `integer`, `date`, `boolean` ou `enum`. |
| `methods` | Lista ordenada de métodos; o primeiro que produzir valor válido é usado. |
| `allowedValues` | Lista permitida para campos `enum`. |
| `validationPattern` | Regex de validação, separada da regex de extração. |
| `maxLength` | Tamanho máximo do valor. |
| `normalizer` | `trim` (padrão), `none`, `collapseWhitespace`, `nfc`, `lower` ou `upper`. |
| `fallbackValue` | Valor usado quando nenhum método extrai algo. |

## Exemplo com dois métodos (fallback)

```json
[
  {
    "key": "protocolo",
    "label": "Protocolo",
    "required": true,
    "type": "string",
    "methods": [
      { "type": "regex", "pattern": "Protocolo:\\s*([A-Z]{2}-\\d+)", "captureGroup": 1, "flags": "i" },
      { "type": "visual", "mode": "afterLabel", "label": "Protocolo:" }
    ]
  }
]
```

A Regex é tentada primeiro; se falhar, o método visual tenta o texto após o
rótulo. Detalhes dos métodos em [Métodos de extração](06-metodos-de-extracao.md).

## Rótulo nunca entra no valor

Se o valor extraído começar com o **rótulo do próprio campo** (ex.: o campo
"Descrição da falha" devolve `Descrição da falha: Simetbox sem gerencia…`), o
rótulo e o separador imediato (`:`, `-`, `=`, `;`) são removidos
automaticamente — o valor salvo fica só com o conteúdo. Vale para todos os
métodos; não é preciso configurar capture group só para isso.

## Título na lista (norma CHAMADO / ENCERRADO)

O **Título (extraído)** da lista de e-mails é definido nesta ordem:

1. **Molde do título** do perfil, se configurado (`CHAMADO - {incidente}`).
2. **Norma automática pelo nome do perfil** (sem molde): nome contém
   `chamado` → `CHAMADO - INC10657587`; nome contém `cancelado` ou
   `encerrado` → `ENCERRADO - INC10657587`. Se o campo extraído trouxer só o
   número, o prefixo `INC` é completado automaticamente.
3. Sem norma nem molde: os valores extraídos mesclados, como antes.

## Versionamento e reprocessamento

- Incrementar a **Versão** ao alterar um perfil ajuda a identificar qual
  definição foi usada em cada execução.
- Reprocessar um e-mail cria uma nova execução com os resultados atuais; a
  execução anterior permanece e pode ser **excluída individualmente** no
  modal (ícone de lixeira no cabeçalho do container).
- O **corpo original** da mensagem nunca é alterado pelo perfil.
