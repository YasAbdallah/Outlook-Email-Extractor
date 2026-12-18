# Prompt — Desenvolvimento do Modal de Detalhes de Chamados e PAC

## 1. Objetivo

Desenvolver um modal de visualização de registros com interface moderna, profissional e intuitiva, seguindo fielmente a referência visual fornecida.

O modal deverá apresentar duas abas independentes:

- **Chamados**
- **PAC**

Cada aba deverá exibir seus respectivos campos, organizados em grupos e distribuídos em grades responsivas.

O objetivo é permitir a consulta das informações de um chamado e dos respectivos dados de PAC sem sobrecarregar visualmente a interface.

## 2. Estrutura geral do modal

Criar um modal centralizado na tela, sobre um backdrop escuro semitransparente.

### Cabeçalho

- Título: "Detalhes do Registro".
- Ícone de documento ao lado do título.
- Botão de fechar (X) no canto superior direito.
- Fundo branco.
- Bordas arredondadas.
- Espaçamento interno confortável.

### Navegação por abas

Logo abaixo do cabeçalho, apresentar duas abas:

**Aba 1 — Chamados**

- Ícone de atendimento/headset.
- Texto: Chamados.
- Cor azul quando selecionada.
- Deve ser a aba selecionada por padrão.

**Aba 2 — PAC**

- Ícone de caixa/equipamento.
- Texto: PAC.
- Fundo cinza-claro quando não selecionada.
- Cor azul quando selecionada.

As abas devem alternar o conteúdo sem fechar ou recriar o modal.

Apenas o conteúdo da aba selecionada deverá ser exibido.

## 3. Aba Chamados

Organizar os campos em um painel com o título "Informações do Chamado".

Utilizar um ícone de atendimento ao lado do título da seção.

Distribuir os campos em uma grade de quatro colunas, respeitando o espaço disponível.

### Campos

1. Número do Chamado

   - Campo de texto.
   - Identificador do chamado.

2. INEP

   - Campo de texto.
   - Código INEP da instituição de ensino.

3. Nome da Escola

   - Campo de texto.
   - Nome completo da instituição.

4. Data Vivo

   - Campo de data.
   - Exibir ícone de calendário.

5. RAT

   - Exibir como badge de status.
   - Valores possíveis: SIM, NÃO e NOC.

6. Status

   - Exibir como badge colorida.
   - Valores possíveis:
     - AGENDADO
     - CONCLUIDO
     - IMPRODUTIVA CLIENTE
     - IMPRODUTIVA EQUIPAMENTO
     - NORMALIZADO
     - PENDENTE AGENDAMENTO

7. Observação

   - Campo de texto.
   - Permitir exibição de observações do chamado.

8. Pendência

   - Exibir como badge.
   - Exemplos de valores:
     - AP
     - DATACOM
     - FW
     - SW

9. Status Vivo

   - Exibir como badge.
   - Apresentar o status operacional informado.

10. Data Acionamento

    - Campo de data.
    - Exibir ícone de calendário.

11. Parceiro Responsável

    - Campo de texto.
    - Nome do parceiro responsável pelo atendimento.

12. Parceiro Implantação

    - Campo de texto.
    - Nome do parceiro responsável pela implantação.

13. Descrição do Problema

    - Campo de texto de largura ampliada.
    - Deve ocupar toda a largura disponível.
    - Permitir visualização de descrições mais extensas.

### Organização visual

Os campos devem ser distribuídos em quatro colunas, utilizando larguras proporcionais.

A descrição do problema deverá ocupar uma linha completa na parte inferior do painel.

## 4. Aba PAC

Organizar os campos em um painel com o título "Informações do PAC".

Utilizar um ícone de caixa/equipamento ao lado do título.

A aba possui uma quantidade maior de informações. Portanto, organizar os campos em cinco colunas, com espaçamento uniforme e alinhamento consistente.

### Grupo 1 — Equipamento e defeito

1. Equipamento com Defeito

   - Campo de texto.
   - Nome ou identificação do equipamento.

2. Modelo do Equipamento

   - Campo de texto.
   - Modelo do equipamento.

3. Descrição do Defeito

   - Campo de texto.
   - Descrição do problema apresentado.

4. Número de Série

   - Campo de texto.
   - Número de série do equipamento.

5. Status Código

   - Exibir como badge.
   - Representar a situação atual do código de postagem.

### Grupo 2 — Informações e controle do PAC

6. Observação

   - Campo de texto.
   - Observações relacionadas ao PAC.

7. Data de Abertura do PAC

   - Campo de data.
   - Exibir calendário.

8. Data de Envio do Código de Postagem

   - Campo de data.
   - Exibir calendário.

9. Nome do Solicitante

   - Campo de texto.
   - Nome da pessoa que solicitou a abertura do PAC.

10. Código de ADM

    - Campo de texto.
    - Identificador administrativo do PAC.

### Grupo 3 — Código e prazo de postagem

11. Código de Postagem

    - Campo de texto.
    - Código utilizado para realizar a postagem.

12. Prazo de Postagem

    - Campo de data.
    - Exibir calendário.

13. Data de Validade da Postagem

    - Campo de data.
    - Exibir calendário.

14. Data da Postagem do Parceiro

    - Campo de data.
    - Exibir calendário.

### Grupo 4 — Remetente

15. Nome do Remetente

    - Campo de texto.

16. CPF do Remetente

    - Campo de texto.
    - Aplicar máscara de CPF.

17. RG do Remetente

    - Campo de texto.
    - Preservar a formatação original.

18. CNPJ do Remetente

    - Campo de texto.
    - Aplicar máscara de CNPJ.

19. Endereço do Remetente

    - Campo de texto.

20. CEP do Remetente

    - Campo de texto.
    - Aplicar máscara de CEP.

### Grupo 5 — Destinatário

21. Nome do Destinatário

    - Campo de texto.

22. Endereço do Destinatário

    - Campo de texto.

23. CEP do Destinatário

    - Campo de texto.
    - Aplicar máscara de CEP.

### Organização visual

Distribuir os campos em cinco colunas.

Manter os campos alinhados horizontalmente e verticalmente.

Os campos de endereço devem possuir espaço suficiente para apresentar informações completas.

A disposição deve seguir a referência visual, respeitando a ordem dos campos apresentada neste documento.

Se necessário, permitir rolagem vertical dentro do conteúdo da aba PAC, sem alterar o cabeçalho e a navegação do modal.

## 5. Rodapé

Adicionar um rodapé fixado na parte inferior do modal, contendo dois botões alinhados à direita:

**Botão Cancelar**

- Fundo branco.
- Borda cinza-clara.
- Ícone de X.
- Texto: Cancelar.

**Botão Fechar**

- Fundo azul.
- Texto branco.
- Ícone de salvar/fechar conforme a referência visual.
- Texto: Fechar.

Ambos devem encerrar o modal.

Não implementar salvamento ou alteração de dados, pois esta interface é destinada à consulta das informações.

## 6. Identidade visual e estilos

Seguir fielmente a referência visual fornecida, mantendo uma interface moderna, profissional, limpa e organizada.

**Importante:**

- Não definir novas cores para a interface.
- Não utilizar códigos HEX ou RGB fixos.
- Não criar uma paleta de cores própria.
- Não sobrescrever as cores globais do projeto.
- Utilizar exclusivamente as cores, variáveis CSS, tokens de design e componentes de estilização já existentes no projeto.
- Respeitar o tema e a identidade visual já estabelecidos na aplicação.

### Tipografia

- Priorizar a fonte já utilizada no projeto.
- Títulos com destaque e peso semibold ou bold.
- Labels dos campos com peso semibold.
- Valores dos campos com peso regular.
- Manter hierarquia visual e legibilidade.

### Componentes visuais

- Campos com bordas, fundos e espaçamentos consistentes com os componentes existentes.
- Badges de status utilizando as variantes de cores já disponíveis no projeto.
- Abas seguindo o padrão visual dos componentes existentes.
- Botões utilizando os estilos e variantes já implementados.
- Bordas arredondadas e sombras seguindo o padrão atual da aplicação.
- Cabeçalhos das seções com destaque visual discreto.

### Consistência

Antes de implementar, analisar a estrutura visual existente no projeto, identificando:

- Variáveis CSS e design tokens.
- Tema global.
- Componentes de botões.
- Componentes de campos.
- Componentes de abas.
- Componentes de badges.
- Padrões de bordas, sombras e arredondamentos.

Reutilizar os recursos existentes sempre que possível, evitando duplicação de estilos ou criação de padrões visuais desnecessários.

## 7. Comportamento e responsividade

- Modal centralizado horizontal e verticalmente.
- Largura ampla, preferencialmente entre 90% e 96% da viewport em telas grandes.
- Altura limitada à altura disponível da tela.
- Cabeçalho e rodapé fixos.
- Conteúdo interno com rolagem vertical quando necessário.
- Abas funcionais.
- Transição discreta entre abas.
- Em telas menores, reduzir o número de colunas progressivamente.
- Em dispositivos móveis, utilizar uma coluna ou duas colunas conforme a largura disponível.
- Evitar que campos ou botões ultrapassem os limites do modal.

## 8. Requisitos técnicos

- Desenvolver componentes reutilizáveis.
- Separar a estrutura do modal da estrutura de cada aba.
- Criar componentes reutilizáveis para campos, badges e cabeçalhos de seção.
- Utilizar dados dinâmicos recebidos por propriedades (props).
- Não inserir informações fictícias na implementação final.
- Preservar os valores originais recebidos do banco de dados.
- Tratar campos sem informação exibindo um hífen ("—").
- Formatar datas no padrão brasileiro (DD/MM/AAAA).
- Garantir acessibilidade, incluindo navegação por teclado, foco e identificação das abas.

### Sugestão de componentes

- `DetalhesRegistroModal`
- `ChamadosTab`
- `PACTab`
- `SectionHeader`
- `DetailField`
- `StatusBadge`

## 9. Resultado esperado

Entregar um modal de consulta profissional, visualmente semelhante à referência fornecida, contendo todos os 13 campos de Chamados e os 23 campos de PAC.

A interface deve priorizar:

- Organização das informações.
- Facilidade de leitura.
- Consistência visual.
- Aproveitamento do espaço.
- Responsividade.
- Reutilização de componentes.
- Separação clara entre as informações do chamado e do PAC.

**Importante:** não simplificar, remover ou omitir nenhum dos campos especificados. A referência visual deve ser utilizada como guia principal para a construção da interface.
