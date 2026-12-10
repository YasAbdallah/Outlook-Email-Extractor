# EXTRACTION.md --- Especificação do Motor de Extração

## 1. Objetivo

Extrair campos específicos do corpo textual de mensagens monitoradas,
preservando a mensagem original e permitindo métodos diferentes por
campo.

## 2. Estrutura de perfil

Cada perfil contém: - Nome e descrição. - Versão. - Lista ordenada de
campos. - Definição de método(s) por campo. - Regras de fallback. -
Validações. - Configuração de saída.

Exemplo conceitual:

``` json
{
  "name": "Chamados de TI",
  "version": 1,
  "fields": [
    {
      "key": "ticketNumber",
      "label": "Número do chamado",
      "required": true,
      "type": "string",
      "methods": [
        {
          "type": "regex",
          "pattern": "\\\\bINC-\\\\d{5}\\\\b",
          "flags": "i"
        }
      ]
    }
  ]
}
```

O exemplo é ilustrativo; validar o esquema real com Zod.

## 3. Método visual

Objetivo: configurar extração simples sem escrever código.

Possibilidades: - Texto após um rótulo. - Texto antes/depois de
delimitador. - Captura entre dois marcadores. - Linha que contém
determinado rótulo. - Seleção de trecho em uma amostra de e-mail, se a
UX permitir.

A interface deve explicar limites e permitir testar a regra em amostras
locais antes de ativar.

## 4. Regex

-   Suportar grupos de captura e flags controladas.
-   Validar sintaxe antes de salvar.
-   Impor limites de tamanho e tempo para evitar padrões catastróficos
    (ReDoS).
-   Não permitir avaliação de código arbitrário.
-   Mostrar amostras de correspondência e ausência.
-   Documentar o motor de Regex do JavaScript e suas limitações.

## 5. IA/ML

A decisão do modelo e runtime permanece em aberto.

Criar interface de adaptador, por exemplo:

``` ts
interface ExtractionModelAdapter {
  id: string;
  displayName: string;
  isAvailable(): Promise<boolean>;
  extract(input: ExtractionInput, schema: OutputSchema): Promise<ExtractionOutput>;
}
```

Requisitos: - Não escolher modelo arbitrariamente. - Avaliar execução no
navegador, WebGPU/WASM ou serviço local separado em prova de conceito. -
Considerar tamanho de modelo, memória, compatibilidade, latência,
qualidade em português e custo de manutenção. - Modelo externo somente
com configuração e consentimento explícitos. - Nunca enviar corpo do
e-mail para endpoint externo por padrão. - Informar ao usuário qual
mecanismo processou cada campo. - Tratar saída de IA como não confiável
e validar sempre contra schema. - Não permitir que conteúdo do e-mail
altere instruções do sistema ou configuração do extrator (defesa contra
prompt injection). - Limitar tamanho do texto, tempo de execução e
número de tentativas. - Exibir valor ausente/ambíguo em vez de inventar
resposta.

## 6. Orquestração

A execução deve seguir uma ordem explícita configurada no perfil: 1.
Método primário. 2. Validação do resultado. 3. Fallback opcional. 4.
Normalização. 5. Validação final. 6. Persistência da execução e
auditoria.

Não executar todos os métodos cegamente se o primeiro já produziu
resultado válido, a menos que o perfil peça comparação.

## 7. Validação por campo

Tipos possíveis: - string. - number. - integer. - date. - boolean. -
enum.

Regras: - Obrigatório/opcional. - Regex de validação separada da regex
de extração. - Lista de valores permitidos. - Limite de comprimento. -
Normalizador permitido. - Mensagem de erro localizada.

## 8. Revisão manual

-   Mostrar valor extraído, método, validação e valor editado.
-   Guardar `rawValue` e valor final.
-   Registrar usuário como `localUser` ou ator equivalente, sem inferir
    identidade pessoal.
-   Permitir restaurar o valor extraído original.
-   Toda edição deve criar evento de auditoria.

## 9. Testes

-   Testes unitários para cada método.
-   Casos de ausência, múltiplas correspondências, texto malformado e
    caracteres Unicode.
-   Casos de Regex potencialmente custosa.
-   Testes com saída de IA inválida, parcial, contraditória e maliciosa.
-   Testes de regressão com amostras sintéticas anonimizadas.
