import { buildEmailTitle, mergedExtractedFields } from '@/export';
import type { EmailRecord, ExtractionProfile, ExtractionRun } from '@/shared/types';

/**
 * Campos derivados dos dados extraídos do e-mail (aba Controle FUST).
 *
 * Decisões do responsável (15/12/2026):
 * - Título exibido na lista = INC + INEP (fallback: assunto do e-mail);
 * - Nº CHAMADO VIVO pré-preenchido com o INC extraído;
 * - ESCOPO pré-preenchido com a descrição de falha extraída.
 *
 * IMPORTANTE: os campos extraídos NÃO ficam em `EmailRecord.attributes`
 * (que carrega só chaves de sistema, ex.: `messageId`, `oeeDedupeKey`) —
 * vivem nas execuções de extração (`ExtractionRun.results`). `camposDoEmail`
 * mescla attributes + results de todas as execuções (a mais recente vence).
 */

/** Mapa chave→valor com attributes de sistema + campos extraídos das execuções. */
export function camposDoEmail(email: EmailRecord, runs: readonly ExtractionRun[]): Record<string, string> {
  const campos: Record<string, string> = { ...email.attributes };
  for (const campo of mergedExtractedFields(email.id, runs)) {
    if (campo.value && campo.value.trim()) campos[campo.key] = campo.value.trim();
  }
  return campos;
}

/** Primeiro valor do mapa cuja CHAVE casa com o padrão (case-insensitive). */
function valorPorChave(campos: Record<string, string>, padrao: RegExp): string | null {
  for (const [chave, valor] of Object.entries(campos)) {
    if (padrao.test(chave) && typeof valor === 'string' && valor.trim()) return valor.trim();
  }
  return null;
}

/**
 * INC do e-mail (nº do chamado VIVO). Ordem de detecção:
 * 1. valor que já vem com o código completo — `INC10657587`, inclusive dentro
 *    de texto maior (`CHAMADO - INC10657587`); `INC-9` normaliza para `INC9`;
 * 2. chave com "inc" cujo valor é numérico (≥ 5 dígitos) — prefixa "INC".
 */
export function valorInc(campos: Record<string, string>): string | null {
  for (const valor of Object.values(campos)) {
    if (typeof valor !== 'string') continue;
    const completo = /\bINC\s*-?\s*(\d+)\b/i.exec(valor);
    if (completo) return `INC${completo[1]}`;
  }
  for (const [chave, valor] of Object.entries(campos)) {
    if (!/\binc\b/i.test(chave)) continue;
    const digits = typeof valor === 'string' ? valor.replace(/\D/g, '') : '';
    if (digits.length >= 5) return `INC${digits}`;
  }
  return null;
}

/**
 * INEP extraído: primeiro campo cuja CHAVE contém "inep" com valor útil.
 * O formulário só adota o valor quando é exatamente 8 dígitos (Spec §6.1);
 * fora disso, o INEP fica manual para não gravar dado inválido.
 */
export function valorInep(campos: Record<string, string>): string | null {
  const bruto = valorPorChave(campos, /inep/i);
  return bruto && /^\d{8}$/.test(bruto) ? bruto : null;
}

/**
 * Descrição de falha (ESCOPÔO da spec §6.1): chave contendo "falha" tem
 * prioridade; "descrição" entra só como fallback (o responsável definiu
 * ESCOPO = descrição de falha — 15/12/2026).
 */
export function valorFalha(campos: Record<string, string>): string | null {
  return valorPorChave(campos, /falha/i) ?? valorPorChave(campos, /descri/i);
}

/**
 * Seções padronizadas do template dos e-mails de falha (após a descrição da
 * falha) — o ESCOPO deve terminar ANTES delas (exemplo do responsável,
 * 16/12/2026: cortar antes de "Favor orientar o técnico…", "VISITAS FIM DE
 * ANO", assinatura e aviso de confidencialidade).
 */
const MARCADORES_ESCOPO = [
  /favor orientar o t[ée]cnico/i,
  /visitas?\b/i,
  /material necess[áa]rio/i,
  /valida[çc][õo]es\s*:/i,
  /aten[çc][ãa]o\s*!/i,
  /importante\s*:/i,
  /atenciosamente/i,
  /esta mensagem e seus anexos/i,
] as const;

/**
 * Corta o texto da falha no primeiro marcador padronizado do template.
 * Sem marcador, devolve o texto integral — o campo segue editável.
 */
export function escopoDaFalha(texto: string | null | undefined): string {
  if (!texto) return '';
  const bruto = texto.trim();
  let corte = bruto.length;
  for (const marcador of MARCADORES_ESCOPO) {
    const idx = bruto.search(marcador);
    if (idx >= 0 && idx < corte) corte = idx;
  }
  return bruto.slice(0, corte).replace(/[\s,.;-]+$/, '');
}

/**
 * Título exibido na lista e no modal: O MESMO título do modal da aba E-mail
 * (título padronizado do perfil / regra automática "CHAMADO - INC…" /
 * valores extraídos mesclados) — fonte única `buildEmailTitle`; sem extração
 * ou sem título derivado, fallback para o assunto do e-mail.
 */
export function tituloDoEmail(
  email: EmailRecord,
  runs: readonly ExtractionRun[],
  profiles: readonly ExtractionProfile[],
): string {
  return buildEmailTitle(email.id, runs, profiles) ?? email.subject ?? '';
}
