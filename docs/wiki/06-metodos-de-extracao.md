# 6. Métodos de extração

Cada campo do perfil tem uma lista ordenada de métodos. A orquestração segue:
**método primário → validação → fallback → normalização → validação final**.
Os demais métodos só são executados se o anterior não produziu valor válido.

## Método visual

Configurado sem código:

```json
{ "type": "visual", "mode": "afterLabel", "label": "Número do chamado", "caseSensitive": false }
```

Modos disponíveis:

| Modo | Comportamento |
| --- | --- |
| `afterLabel` | Texto depois do rótulo, até o fim da linha. |
| `beforeLabel` | Texto antes do rótulo, na mesma linha. |
| `betweenMarkers` | Texto entre `startMarker` e `endMarker` (a quebra de linha `\n` é um marcador válido). |
| `lineContaining` | Primeira linha que contém o rótulo. |

`caseSensitive` é opcional (padrão: não diferencia maiúsculas).

## Método Regex

```json
{ "type": "regex", "pattern": "\\bINC-\\d{5}\\b", "flags": "i", "captureGroup": 0 }
```

Regras e limites:

- Flags permitidas: `g`, `i`, `m`, `s`, `u` (a flag `g` é adicionada se necessário).
- Padrão com até 500 caracteres; grupo de captura entre 0 e 20.
- Texto de entrada limitado a 100 mil caracteres e 200 correspondências.
- Padrões com quantificadores aninhados (por exemplo `(a+)+`) são rejeitados
  por risco de ReDoS.
- Sintaxe inválida é recusada antes da execução.

> O motor de Regex do JavaScript não oferece timeout preemptivo para execução
> síncrona. Por isso, teste padrões novos com amostras locais antes de ativá-los
> em produção: no editor de perfil há o botão **Testar padrões na amostra** —
> cole um trecho real do e-mail e veja, campo a campo, o que cada método
> (Regex/Visual) extrai, com as mesmas barreiras anti-ReDoS da extração real.
> IA não é executada no teste (nenhum modelo aprovado).

## Método IA/ML

```json
{ "type": "ai", "instruction": "Extraia o número do protocolo", "adapterId": null }
```

Estado atual:

- **Desabilitado por padrão.** Nenhum modelo foi escolhido ou aprovado.
- Sem um adaptador registrado, a extração retorna vazio e registra erro
  `IA indisponível` na auditoria/execução.
- Nenhum conteúdo de e-mail é enviado a serviço externo sem configuração e
  consentimento explícitos.
- Se um adaptador for aprovado no futuro, a saída é sempre validada contra um
  schema; o texto do e-mail é tratado como dado, nunca como instrução
  (proteção contra prompt injection).

## Validação por campo

Tipos aceitos: `string`, `number`, `integer`, `date`, `boolean` e `enum`.
A validação pode exigir valor, aplicar regex própria, lista de valores,
tamanho máximo e formato de data (`YYYY-MM-DD` ou `DD/MM/AAAA`).

O resultado aparece na revisão manual como `valid`, `invalid` ou `missing`.
Campos ausentes nunca recebem valor inventado.

## Normalização

A normalização é derivada e nunca sobrescreve o `rawValue` nem o corpo
original. Opções: `trim` (padrão), `collapseWhitespace`, `nfc`, `lower`,
`upper` e `none`.
