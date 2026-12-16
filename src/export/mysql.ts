import type { ChamadoFustRecord } from '@/controle-fust/types';

/**
 * Exportação dos chamados do Controle FUST para o MySQL do projeto
 * (`projeto_fust` — docs/formulario_controle/02_schema_projeto_fust.sql).
 *
 * O script gerado é FIEL ao schema: somente colunas existentes, ordem de
 * inserção respeitando as FK (inep → chamados) e import IDEMPOTENTE
 * (ON DUPLICATE KEY UPDATE nas chaves únicas `uk_inep_codigo` e
 * `uk_chamados_numero_vivo`). Nenhum dado sai da máquina: o arquivo .sql é
 * importado manualmente (phpMyAdmin/Workbench/CLI) pelo responsável.
 *
 * Decisões (registradas — docs/AGENTS.md §2/§3):
 * - `id_inep` via subselect `(SELECT id FROM inep WHERE inep = '…')`: a FK
 *   fica correta sem conhecer IDs locais;
 * - `inep.endereco` não é capturado pela extensão → `''` (NOT NULL satisfeito;
 *   o responsável complementa no banco);
 * - Chamado SEM cadastro INEP completo (inep/escola/uf/município — colunas
 *   NOT NULL + CHECK de uf) é IGNORADO e contado: nunca gera INSERT inválido.
 */

/** Escapa um literal SQL (backslash e aspas simples dobradas). */
export function sqlLiteral(valor: string): string {
  return `'${valor.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

/** Literal SQL para texto opcional: vazio/branco → NULL (nunca ''). */
export function sqlText(valor: string | null | undefined): string {
  const limpo = valor?.trim() ?? '';
  return limpo ? sqlLiteral(limpo) : 'NULL';
}

/** DATE a partir de ISO (yyyy-mm-dd); inválido/ausente → NULL. */
export function sqlDate(iso: string | null | undefined): string {
  const data = iso?.slice(0, 10) ?? '';
  return /^\d{4}-\d{2}-\d{2}$/.test(data) ? `'${data}'` : 'NULL';
}

/** Cadastro INEP completo? (inep/escola/uf/município são NOT NULL no schema.) */
export function inepCompleto(chamado: ChamadoFustRecord): boolean {
  return Boolean(
    chamado.inep?.trim() &&
      chamado.escola?.trim() &&
      chamado.uf?.trim() &&
      chamado.municipio?.trim(),
  );
}

export interface MysqlDump {
  /** Script SQL completo (SET NAMES + inep + chamados + notas). */
  sql: string;
  /** Chamados incluídos no dump. */
  exportados: number;
  /** Chamados ignorados: cadastro INEP incompleto ou sem nº de chamado. */
  ignorados: number;
}

/** Dump SQL dos chamados do Controle FUST — pronto para importar no MySQL. */
export function chamadosToMysqlDump(
  chamados: readonly ChamadoFustRecord[],
  geradoEm: string = new Date().toISOString(),
): MysqlDump {
  const cabecalho = [
    '-- Outlook Email Extractor — Controle FUST → MySQL (projeto_fust)',
    `-- Gerado em: ${geradoEm}`,
    '-- Importe em phpMyAdmin/Workbench/CLI. Script IDEMPOTENTE:',
    '-- reimportar NÃO duplica (ON DUPLICATE KEY UPDATE nas chaves únicas).',
    `-- Nota: inep.endereco não é capturado pela extensão → '' (complemente no banco).`,
    '',
    'SET NAMES utf8mb4;',
    '',
  ].join('\n');

  const validos = chamados.filter((chamado) => inepCompleto(chamado) && chamado.numeroChamadoVivo.trim());
  const ignorados = chamados.length - validos.length;

  // Cadastro das escolas — DEDUPLICADO por código INEP (uk_inep_codigo).
  const escolas = new Map<string, ChamadoFustRecord>();
  for (const chamado of validos) {
    if (!escolas.has(chamado.inep!.trim())) escolas.set(chamado.inep!.trim(), chamado);
  }
  const linhasInep = [...escolas.values()].map((chamado) => {
    return [
      `(${sqlLiteral(chamado.inep!.trim())}`,
      sqlLiteral(chamado.escola!.trim()),
      sqlLiteral(chamado.uf!.trim()),
      sqlLiteral(chamado.municipio!.trim()),
      `''`,
    ].join(', ') + ')';
  });

  const blocoInep =
    linhasInep.length === 0
      ? '-- (nenhum cadastro INEP completo entre os chamados exportados)'
      : [
          '-- 1) Cadastro das escolas (obrigatório antes dos chamados — FK id_inep)',
          'INSERT INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
          linhasInep.map((linha) => `  ${linha}`).join(',\n'),
          'ON DUPLICATE KEY UPDATE nome_escola = VALUES(nome_escola), uf = VALUES(uf), municipio = VALUES(municipio);',
          '',
        ].join('\n');

  const linhasChamados = validos.map((chamado) => {
    return [
      `(SELECT id FROM inep WHERE inep = ${sqlLiteral(chamado.inep!.trim())})`,
      sqlLiteral(chamado.numeroChamadoVivo.trim()),
      sqlDate(chamado.dataVivo),
      sqlLiteral(chamado.statusCodigo),
      sqlText(chamado.escopo),
    ].join(', ') + ')';
  });

  const blocoChamados =
    linhasChamados.length === 0
      ? '-- (nenhum chamado para importar)'
      : [
          '-- 2) Chamados (descrição da falha em descricao_problema — spec §6.1)',
          'INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema) VALUES',
          linhasChamados.map((linha) => `  ${linha}`).join(',\n'),
          'ON DUPLICATE KEY UPDATE data_vivo = VALUES(data_vivo), status_codigo = VALUES(status_codigo), descricao_problema = VALUES(descricao_problema);',
          '',
        ].join('\n');

  const rodape = ignorados > 0 ? `-- [OEE] ${ignorados} chamado(s) ignorado(s): cadastro INEP incompleto (escola/uf/município ausentes). Complete no modal e reexporte.\n` : '';

  return {
    sql: `${cabecalho}${blocoInep}\n${blocoChamados}\n${rodape}`,
    exportados: validos.length,
    ignorados,
  };
}
