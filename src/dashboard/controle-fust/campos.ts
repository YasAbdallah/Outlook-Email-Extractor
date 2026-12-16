import type { EmailRecord } from '@/shared/types';
import { stripSignature, stripUiButtonText } from '@/shared/utils/text';

/**
 * Campos derivados dos dados extraídos do e-mail (aba Controle FUST).
 *
 * Decisões do responsável (16/12/2026):
 * - Título = "CHAMADO - INC…" (ex.: `CHAMADO - INC10723129`);
 * - Nº CHAMADO VIVO = INC extraído; INEP = número de 8 dígitos do e-mail;
 * - ESCOPO = descrição da falha — PRIMEIRO parágrafo do corpo, NÃO o
 *   corpo completo (ex.: "FW Down, favor verificar infra, bem como se o
 *   equipamento está ligado/conectado.").
 *
 * Fontes, EM ORDEM: `EmailRecord.attributes` (dados extraídos pelo perfil;
 * os nomes de campo variam por instalação) → ASSUNTO → CORPO
 * (`normalizedBodyText ?? originalBodyText`). O e-mail original e o subject
 * nunca são modificados (Spec §12).
 */

/** Primeiro valor de `attributes` cuja CHAVE casa com o padrão (case-insensitive). */
function valorPorChave(email: EmailRecord, padrao: RegExp): string | null {
  for (const [chave, valor] of Object.entries(email.attributes)) {
    if (padrao.test(chave) && typeof valor === 'string' && valor.trim()) return valor.trim();
  }
  return null;
}

/** Corpo do e-mail como gravado no registro (normalizado, senão original). */
function corpoTexto(email: EmailRecord): string {
  return (email.normalizedBodyText ?? email.originalBodyText ?? '').trim();
}

/**
 * Primeiro CASAMENTO CAPTURADO (`padrao.exec()[1]`) nos valores dos
 * atributos, depois no assunto e depois no corpo. Para formatos reais do
 * chamado: `…INEP 24296317… CHAMADO INC10723129…` — o dado está no assunto
 * mesmo quando o perfil de extração não define campos com esses nomes.
 */
function valorNoTexto(email: EmailRecord, padrao: RegExp): string | null {
  for (const valor of Object.values(email.attributes)) {
    if (typeof valor !== 'string') continue;
    const m = padrao.exec(valor);
    if (m?.[1]) return m[1];
  }
  for (const fonte of [email.subject ?? '', corpoTexto(email)]) {
    if (!fonte) continue;
    const m = padrao.exec(fonte);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * INC do e-mail (nº do chamado VIVO). Ordem de detecção:
 * 1. valor que já vem com o código completo — `INC10657587`, inclusive dentro
 *    de texto maior (`CHAMADO - INC10657587`); `INC-9` normaliza para `INC9`;
 * 2. chave com "inc" cujo valor é numérico (≥ 5 dígitos) — prefixa "INC";
 * 3. assunto/corpo (`CHAMADO INC10723129`, inclusive com o texto da UI da IA
 *    colado — a captura `(\d{5,})` não depende do que vem depois).
 */
export function valorInc(email: EmailRecord): string | null {
  for (const valor of Object.values(email.attributes)) {
    if (typeof valor !== 'string') continue;
    const completo = /\bINC\s*-?\s*(\d+)(?!\d)/i.exec(valor);
    if (completo) return `INC${completo[1]}`;
  }
  for (const [chave, valor] of Object.entries(email.attributes)) {
    if (!/\binc\b/i.test(chave)) continue;
    const digits = typeof valor === 'string' ? valor.replace(/\D/g, '') : '';
    if (digits.length >= 5) return `INC${digits}`;
  }
  const texto = valorNoTexto(email, /\bINC\s*-?\s*(\d{5,})(?!\d)/i);
  return texto ? `INC${texto}` : null;
}

/**
 * INEP extraído. O formulário só adota o valor quando tem EXATAMENTE 8
 * dígitos (Spec §6.1 — zeros à esquerda são significativos); fora disso o
 * campo fica manual para não gravar dado inválido. Procura em atributos
 * (chave contendo "inep") e depois em assunto/corpo (`INEP 24296317`).
 */
export function valorInep(email: EmailRecord): string | null {
  const bruto = valorPorChave(email, /inep/i);
  if (bruto && /^\d{8}$/.test(bruto)) return bruto;
  return valorNoTexto(email, /\bINEP\s*[-:]?\s*(\d{8})(?!\d)/i);
}

/**
 * Descrição de falha (ESCOPO da spec §6.1 — `chamados.descricao_problema`):
 * SOMENTE a descrição da falha — nunca o corpo completo nem o primeiro
 * parágrafo. Ordem:
 * 1. atributo do perfil (chave "falha"/"descri");
 * 2. seção ROTULADA no corpo ("Descrição da falha: …", "Falha: …",
 *    "Problema: …") — do rótulo até a próxima seção rotulada;
 * 3. sem descrição identificável → null: o campo fica MANUAL em vez de
 *    receber texto errado (decisão do responsável, 16/12/2026).
 */
export function valorFalha(email: EmailRecord): string | null {
  const porAtributo = valorPorChave(email, /falha/i) ?? valorPorChave(email, /descri/i);
  if (porAtributo) return porAtributo;
  return descricaoFalhaNoCorpo(corpoTexto(email));
}

/**
 * ESCOPO pela fonte DEFINITIVA (decisão do responsável, 16/12/2026): o campo
 * extraído pelo perfil — O MESMO "Descrição da falha" exibido no modal da aba
 * E-mail — vindo das EXECUÇÕES de extração (`ExtractionRun.results`), por
 * LABEL primeiro (o rótulo visível no modal) e depois pela chave. NÃO há
 * fallback para o corpo: sem o campo extraído, o ESCOPO fica manual.
 */
export function valorFalhaDeCampos(
  campos: ReadonlyArray<{ key: string; label: string; value: string | null }>,
): string | null {
  const util = (campo: { value: string | null }): boolean =>
    typeof campo.value === 'string' && campo.value.trim().length > 0;
  const rotuloDaFalha = /descri[çc][ãa]o\s+da\s+falha/i;
  // 1. rótulo exato "Descrição da falha" (o campo do modal da aba E-mail);
  for (const campo of campos) {
    if (rotuloDaFalha.test(campo.label) && util(campo)) return campo.value!.trim();
  }
  // 2. rótulo/chave contendo "falha";
  for (const campo of campos) {
    if ((rotuloDaFalha.test(campo.key) || /falha/i.test(campo.label) || /falha/i.test(campo.key)) && util(campo)) {
      return campo.value!.trim();
    }
  }
  // 3. rótulo/chave contendo "descri" (variação do perfil).
  for (const campo of campos) {
    if ((/descri/i.test(campo.label) || /descri/i.test(campo.key)) && util(campo)) {
      return campo.value!.trim();
    }
  }
  return null;
}

/**
 * Rótulos que abrem a seção da descrição da falha. Sem âncora de início de
 * linha: o corpo extraído do painel pode vir em LINHA ÚNICA (tudo colado).
 * A fronteira exige separador antes do rótulo para não casar no meio de
 * palavras ("manutenção" contém "nenhum" rótulo; "sem falha:" não abre).
 */
const ROTULO_FALHA =
  /(?:^|[\n\t ])(?:descri[çc][ãa]o(?:\s+da\s+falha)?|falha|problema|ocorr[êe]ncia)[ \t]*[:-][ \t]*/i;

/** Linha CURTA que abre outra seção rotulada do formulário do NOC
 * ("Escola: …", "Status: …"). Linhas longas com ":" são texto corrido da
 * própria descrição — não cortam. */
const ROTULO_OUTRA_SECAO = /^[ \t]*[^\n:]{1,38}:[^\n]{0,30}(?:\n|$)/m;

function descricaoFalhaNoCorpo(corpo: string): string | null {
  return secaoRotuladaDoCorpo(corpo, ROTULO_FALHA);
}

/** Extrai a seção ROTULADA do corpo: do rótulo até a próxima seção
 * ("Escola: …", "Status: …"); corpo em linha única corta em fronteira de
 * frase + rótulo. Assinatura removida antes do recorte. */
function secaoRotuladaDoCorpo(corpo: string, rotulo: RegExp): string | null {
  if (!corpo) return null;
  const semAssinatura = stripSignature(corpo) ?? corpo;
  const rotuloM = rotulo.exec(semAssinatura);
  if (!rotuloM) return null;
  const resto = semAssinatura.slice(rotuloM.index + rotuloM[0].length);
  let fim = resto.search(ROTULO_OUTRA_SECAO);
  if (fim < 0) {
    const corteFrase = resto.search(/[.;:!?]\s+[A-Za-zÀ-ÿ][^\n:]{1,38}:\s/i);
    if (corteFrase >= 0) fim = corteFrase + 1;
  }
  const bruto = (fim >= 0 ? resto.slice(0, fim) : resto).trim();
  return stripUiButtonText(bruto) || null;
}

/** Rótulo do MOTIVO do encerramento (e-mails ENCERRADO/CANCELAMENTO). */
const ROTULO_MOTIVO = /(?:^|[\n\t ])motivo[ \t]*[:-][ \t]*/i;

/**
 * Motivo do encerramento: atributo do perfil com chave "motivo"; senão a
 * seção rotulada "Motivo: …" no corpo. Vai para `descricao_problema` do
 * chamado no UPDATE dos e-mails ENCERRADO (decisão do responsável).
 */
export function valorMotivo(email: EmailRecord): string | null {
  const porAtributo = valorPorChave(email, /motivo/i);
  if (porAtributo) return porAtributo;
  return secaoRotuladaDoCorpo(corpoTexto(email), ROTULO_MOTIVO);
}

/** Diagnóstico do preenchimento do ESCOPO (log do dashboard — dado real do usuário). */
export function diagnosticoEscopo(email: EmailRecord): {
  temCorpo: boolean;
  temRotulo: boolean;
  extraido: string | null;
} {
  const corpo = corpoTexto(email);
  return {
    temCorpo: corpo.length > 0,
    temRotulo: corpo.length > 0 && ROTULO_FALHA.test(corpo),
    extraido: valorFalha(email),
  };
}

/**
 * Título do chamado (lista e modal): `CHAMADO - INC10723129` — formato do
 * responsável (16/12/2026). Sem INC: `INEP 24296317`. Sem ambos: assunto
 * saneado (sem textos de botões da UI colados ao conteúdo).
 */
export function tituloControle(email: EmailRecord): string {
  const inc = valorInc(email);
  if (inc) return `CHAMADO - ${inc}`;
  const inep = valorInep(email);
  if (inep) return `INEP ${inep}`;
  return stripUiButtonText(email.subject ?? '');
}

/**
 * Nome da escola: primeiro atributo com chave "escola"; fora disso, o trecho
 * do ASSUNTO entre o código INEP e o " - ID <n>" — formato real dos chamados
 * do NOC: "… INEP 24296317 - CMEI JOANITA ARRUDA CAMARA - ID 2149062 …".
 */
export function valorEscola(email: EmailRecord): string | null {
  const porChave = valorPorChave(email, /escola/i);
  if (porChave) return porChave;
  const assunto = stripUiButtonText(email.subject ?? '');
  const m = /\bINEP\s*\d{8}\s*[-–]\s*(.+?)\s*[-–]\s*ID\s*\d+/i.exec(assunto);
  return m?.[1]?.trim() || null;
}

/** UF: só atributo do perfil (não consta no assunto do chamado). */
export function valorUf(email: EmailRecord): string | null {
  return valorPorChave(email, /^(uf|estado)$/i);
}

/** Município: só atributo do perfil (não consta no assunto do chamado). */
export function valorMunicipio(email: EmailRecord): string | null {
  return valorPorChave(email, /munic[íi]pio/i);
}
