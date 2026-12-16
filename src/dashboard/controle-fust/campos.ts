import type { EmailRecord } from '@/shared/types';
import { stripUiButtonText } from '@/shared/utils/text';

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
 * Descrição de falha (ESCOPO da spec §6.1): chave contendo "falha" tem
 * prioridade; "descri" entra como fallback. Sem atributo correspondente,
 * usa o PRIMEIRO PARÁGRAFO do corpo — a decisão do responsável (16/12/2026)
 * é Escopo ≠ corpo completo.
 */
export function valorFalha(email: EmailRecord): string | null {
  const porAtributo = valorPorChave(email, /falha/i) ?? valorPorChave(email, /descri/i);
  if (porAtributo) return porAtributo;
  const corpo = corpoTexto(email);
  if (!corpo) return null;
  const primeiroParagrafo = corpo
    .split(/\n\s*\n/)
    .map((parte) => parte.replace(/\s+/g, ' ').trim())
    .find((parte) => parte.length > 0);
  return primeiroParagrafo ? stripUiButtonText(primeiroParagrafo) : null;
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
