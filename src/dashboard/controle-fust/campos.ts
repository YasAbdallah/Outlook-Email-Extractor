import type { EmailRecord } from '@/shared/types';

/**
 * Campos derivados dos dados extraídos do e-mail (aba Controle FUST).
 *
 * Decisões do responsável (15/12/2026):
 * - Título exibido na lista = INC + INEP (fallback: assunto do e-mail);
 * - Nº CHAMADO VIVO pré-preenchido com o INC extraído;
 * - ESCOPO pré-preenchido com a descrição de falha extraída.
 *
 * A fonte é sempre `EmailRecord.attributes` (dados extraídos) — o e-mail
 * original e o subject nunca são modificados (Spec §12). A heurística é
 * sobre CHAVES e VALORES dos atributos porque os perfis são configuráveis:
 * os nomes de campo variam por instalação.
 */

/** Primeiro valor de `attributes` cuja CHAVE casa com o padrão (case-insensitive). */
function valorPorChave(email: EmailRecord, padrao: RegExp): string | null {
  for (const [chave, valor] of Object.entries(email.attributes)) {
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
export function valorInc(email: EmailRecord): string | null {
  for (const valor of Object.values(email.attributes)) {
    if (typeof valor !== 'string') continue;
    const completo = /\bINC\s*-?\s*(\d+)\b/i.exec(valor);
    if (completo) return `INC${completo[1]}`;
  }
  for (const [chave, valor] of Object.entries(email.attributes)) {
    if (!/\binc\b/i.test(chave)) continue;
    const digits = typeof valor === 'string' ? valor.replace(/\D/g, '') : '';
    if (digits.length >= 5) return `INC${digits}`;
  }
  return null;
}

/**
 * INEP extraído: primeiro atributo cuja CHAVE contém "inep" com valor útil.
 * O formulário só adota o valor quando é exatamente 8 dígitos (Spec §6.1);
 * fora disso, o INEP fica manual para não gravar dado inválido.
 */
export function valorInep(email: EmailRecord): string | null {
  const bruto = valorPorChave(email, /inep/i);
  return bruto && /^\d{8}$/.test(bruto) ? bruto : null;
}

/**
 * Descrição de falha (ESCOPÔO da spec §6.1): chave contendo "falha" tem
 * prioridade; "descrição" entra só como fallback (o responsável definiu
 * ESCOPO = descrição de falha — 15/12/2026).
 */
export function valorFalha(email: EmailRecord): string | null {
  return valorPorChave(email, /falha/i) ?? valorPorChave(email, /descri/i);
}

/** Título exibido na lista e no modal: "INC… · INEP …"; sem INC/INEP → assunto. */
export function tituloControle(email: EmailRecord): string {
  const inc = valorInc(email);
  const inep = valorInep(email);
  const partes: string[] = [];
  if (inc) partes.push(inc);
  if (inep) partes.push(`INEP ${inep}`);
  if (partes.length > 0) return partes.join(' · ');
  return email.subject ?? '';
}
