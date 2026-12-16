import { CHAMADO_FUST_STATUS_DEFAULT, type ChamadoFustRecord } from '@/controle-fust/types';
import type { EmailRecord, ExtractionProfile, ExtractionRun } from '@/shared/types';
import {
  tituloControle,
  valorEscola,
  valorFalha,
  valorInc,
  valorInep,
  valorMotivo,
  valorMunicipio,
  valorUf,
} from '@/dashboard/controle-fust/campos';
import { buildEmailTitle, profileNamesForEmail } from './index';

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
 * - inep via INSERT IGNORE: se o INEP já existe no cadastro oficial (tabela
 *   carregada do CSV de escolas), a linha é PULADA — sem conflito, sem
 *   duplicidade e sem alterar dados oficiais;
 * - chamados: UMA instrução por chamado — INEP fora do cadastro oficial
 *   derruba só a instrução daquele chamado no import, não o script todo;
 * - Escola/UF/município NÃO são exigidos do e-mail: valem do cadastro
 *   oficial; TODOS os e-mails concluídos com INC + INEP são exportados
 *   (decisão do responsável, 16/12/2026);
 * - E-mail sem INC ou sem INEP não é chamado do schema → ignorado e contado;
 * - ENCERRADO/CANCELAMENTO → UPDATE no chamado EXISTENTE: status NORMALIZADO
 *   e descricao_problema = Motivo do e-mail (decisão do responsável,
 *   16/12/2026); sem Motivo, só o status — a falha original é preservada.
 * - `inep.endereco` não é capturado pela extensão → `''` (NOT NULL satisfeito;
 *   o responsável complementa no banco).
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
  /** Ignorados: sem INC ou sem INEP (não são chamados do schema). */
  ignorados: number;
  /** ENCERRADO/CANCELAMENTO: UPDATEs no chamado existente (status NORMALIZADO). */
  encerrados: number;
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
    '-- inep via INSERT IGNORE (cadastro oficial existente NUNCA é alterado);',
    '-- chamados via ON DUPLICATE KEY UPDATE (chave única numero_chamado_vivo).',
    `-- Nota: inep.endereco não é capturado pela extensão → '' (complemente no banco).`,
    '',
    'SET NAMES utf8mb4;',
    '',
  ].join('\n');

  const validos = chamados.filter(
    (chamado) => chamado.inep?.trim() && chamado.numeroChamadoVivo.trim(),
  );
  const ignorados = chamados.length - validos.length;

  // Cadastro das escolas — DEDUPLICADO por código INEP (uk_inep_codigo).
  // SOMENTE escolas com cadastro completo entram no INSERT IGNORE: escola/
  // uf/município ausentes ficam por conta do CADASTRO OFICIAL da tabela
  // (carga do CSV de escolas) — a ausência NÃO exclui o chamado (decisão do
  // responsável: todos os e-mails concluídos com INC+INEP são exportados).
  const escolas = new Map<string, ChamadoFustRecord>();
  for (const chamado of validos) {
    if (inepCompleto(chamado) && !escolas.has(chamado.inep!.trim())) {
      escolas.set(chamado.inep!.trim(), chamado);
    }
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
          '-- 1) Cadastro das escolas (obrigatório antes dos chamados — FK id_inep).',
          '-- INSERT IGNORE: se o INEP JÁ EXISTE no cadastro oficial da tabela,',
          '-- a linha é PULADA — sem conflito, sem duplicidade e SEM alterar os',
          '-- dados oficiais (tabela carregada a partir do CSV de escolas).',
          'INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
          linhasInep.map((linha) => `  ${linha}`).join(',\n'),
          ';',
          '',
        ].join('\n');

  const instrucoesChamados = validos.map((chamado) => {
    const valores = [
      `(SELECT id FROM inep WHERE inep = ${sqlLiteral(chamado.inep!.trim())})`,
      sqlLiteral(chamado.numeroChamadoVivo.trim()),
      sqlDate(chamado.dataVivo),
      sqlLiteral(chamado.statusCodigo),
      sqlText(chamado.escopo),
    ].join(', ');
    // UMA instrução por chamado: se o INEP não estiver no cadastro oficial,
    // só a instrução daquele chamado falha no import — os demais seguem.
    return [
      'INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)',
      `  VALUES (${valores})`,
      '  ON DUPLICATE KEY UPDATE data_vivo = VALUES(data_vivo), status_codigo = VALUES(status_codigo), descricao_problema = VALUES(descricao_problema);',
    ].join('\n');
  });

  const blocoChamados =
    instrucoesChamados.length === 0
      ? '-- (nenhum chamado para importar)'
      : [
          '-- 2) Chamados — UMA instrução por chamado:',
          '--    • número repetido ATUALIZA (ON DUPLICATE KEY UPDATE);',
          '--    • INEP fora do cadastro oficial → só a instrução daquele chamado',
          '--      falha no import (os demais seguem; SHOW WARNINGS lista quais).',
          instrucoesChamados.join('\n\n'),
          '',
        ].join('\n');

  const rodape =
    ignorados > 0
      ? `-- [OEE] ${ignorados} e-mail(s) ignorado(s): sem nº de chamado (INC) ou sem INEP — não são chamados do schema.\n`
      : '';

  return {
    sql: `${cabecalho}${blocoInep}\n${blocoChamados}\n${rodape}`,
    exportados: validos.length,
    encerrados: 0,
    ignorados,
  };
}

/**
 * Mapeia um e-mail da aba E-mails para a linha de chamado do schema
 * (mesmas REGRAS DE EXTRAÇÃO do Controle FUST — `campos.ts`): INC do
 * assunto/corpo → numero_chamado_vivo; INEP → cadastro; escola do assunto
 * ("… INEP <código> - <escola> - ID <n> …"); UF/município só de atributos
 * do perfil; descrição da falha → descricao_problema. E-mails sem INC não
 * são chamados e ficam fora do dump (contados como ignorados).
 */
export function emailParaLinhaChamado(email: EmailRecord): ChamadoFustRecord {
  return {
    id: email.id,
    numeroChamadoVivo: valorInc(email) ?? '',
    inep: valorInep(email),
    escola: valorEscola(email),
    uf: valorUf(email),
    municipio: valorMunicipio(email),
    dataVivo: email.receivedAt ?? email.sentAt,
    escopo: valorFalha(email),
    statusCodigo: CHAMADO_FUST_STATUS_DEFAULT,
    createdAt: email.createdAt,
    updatedAt: email.updatedAt,
  };
}

/** E-mail ENCERRADO/CANCELAMENTO? Pelo PERFIL (nome contém "cancelad"/
 * "encerrad" — p.ex. `canceladosFustVivo`); sem contexto de perfis, pelo
 * assunto real do NOC ("CANCELAMENTO DE VISITA TÉCNICA …"). */
const PADRAO_ENCERRADO = /cancelamen|cancelad|encerrad/i;

export interface ContextoTitulo {
  runs: readonly ExtractionRun[];
  profiles: readonly ExtractionProfile[];
}

function eEmailEncerrado(email: EmailRecord, contexto?: ContextoTitulo): boolean {
  if (contexto) {
    const nomes = profileNamesForEmail(email.id, contexto.runs, contexto.profiles);
    if (nomes.length > 0) return nomes.some((nome) => PADRAO_ENCERRADO.test(nome));
  }
  return PADRAO_ENCERRADO.test(email.subject ?? '');
}

/** Dump SQL a partir dos e-mails da aba E-mails (mesmas regras do chamados).
 * E-mails `ignored` NÃO são exportados; ENCERRADO/CANCELAMENTO ficam FORA do
 * SQL — um cancelamento não sobrescreve o chamado aberto (status/descrição
 * viriam do e-mail de cancelamento com valores errados). */
export function emailsToMysqlDump(
  emails: readonly EmailRecord[],
  contexto?: ContextoTitulo,
  geradoEm: string = new Date().toISOString(),
): MysqlDump {
  const visiveis = emails.filter((email) => email.status !== 'ignored');
  const encerradoEmails = visiveis.filter((email) => eEmailEncerrado(email, contexto));
  const dump = chamadosToMysqlDump(
    visiveis
      .filter((email) => !eEmailEncerrado(email, contexto))
      .map((email) => emailParaLinhaChamado(email)),
    geradoEm,
  );

  // 3) ENCERRADO/CANCELAMENTO → UPDATE no chamado EXISTENTE: status
  //    NORMALIZADO (decisão do responsável) e descricao_problema = o Motivo
  //    do e-mail. Sem Motivo: só o status (a falha original é preservada).
  //    Chamado inexistente no banco: 0 linhas alteradas (inofensivo).
  const alvos = encerradoEmails
    .map((email) => ({ email, inc: valorInc(email) }))
    .filter((alvo): alvo is { email: EmailRecord; inc: string } => alvo.inc !== null);
  const instrucoes = alvos.map(({ email, inc }) => {
    const motivo = valorMotivo(email);
    const sets = motivo
      ? `status_codigo = 'NORMALIZADO', descricao_problema = ${sqlText(motivo)}`
      : `status_codigo = 'NORMALIZADO'`;
    return [
      'UPDATE chamados',
      `  SET ${sets}`,
      `  WHERE numero_chamado_vivo = ${sqlLiteral(inc)};`,
    ].join('\n');
  });
  const blocoEncerrados =
    instrucoes.length === 0
      ? ''
      : [
          '-- 3) E-mails ENCERRADO/CANCELAMENTO — atualizam o chamado EXISTENTE:',
          '--    status NORMALIZADO (decisão do responsável) e descricao_problema',
          '--    = o Motivo do e-mail (sem Motivo: só o status, a falha original',
          '--    é preservada). Chamado inexistente no banco: 0 linhas alteradas.',
          instrucoes.join('\n\n'),
          '',
        ].join('\n');

  return {
    ...dump,
    sql: `${dump.sql}${blocoEncerrados}`,
    ignorados: dump.ignorados + (encerradoEmails.length - alvos.length),
    encerrados: alvos.length,
  };
}

/** Linha da visão estruturada ("prontos para a exportação"). */
export interface LinhaEstruturada {
  emailId: string;
  titulo: string;
  numeroChamadoVivo: string;
  inep: string | null;
  escola: string | null;
  uf: string | null;
  municipio: string | null;
  recebidoEm: string | null;
  escopo: string | null;
  /** Exportável agora (nada faltando para o schema NOT NULL). */
  pronto: boolean;
  /** Campos ausentes que impedem o INSERT (rótulos em pt-BR). */
  faltando: string[];
}

export interface EstruturaExportacao {
  linhas: LinhaEstruturada[];
  prontos: number;
  incompletos: number;
}

/** Visão estruturada dos e-mails → linhas do banco (o que o .sql conterá).
 * E-mails `ignored` NEM aparecem NEM são exportados. Título segue a MESMA
 * norma da aba E-mails (`buildEmailTitle`): perfil "cancelados/encerrados"
 * → `ENCERRADO - INC…`; perfil "chamados" → `CHAMADO - INC…`. */
export function estruturaExportacaoMysql(
  emails: readonly EmailRecord[],
  contexto?: ContextoTitulo,
): EstruturaExportacao {
  const linhas = emails
    .filter((email) => email.status !== 'ignored')
    .map((email) => {
    const chamado = emailParaLinhaChamado(email);
    const encerrado = eEmailEncerrado(email, contexto);
    const faltando: string[] = [];
    if (!chamado.numeroChamadoVivo.trim()) faltando.push('Nº chamado (INC)');
    // E-mails ENCERRADO geram UPDATE no chamado EXISTENTE (status NORMALIZADO
    // + descricao_problema = Motivo): INEP NÃO é exigido.
    if (!encerrado && !chamado.inep?.trim()) faltando.push('INEP');
    // Escola/UF/município NÃO bloqueiam: valem do cadastro oficial da tabela
    // inep (carga do CSV) — mostrados como '—' quando ausentes.
    return {
      emailId: email.id,
      titulo: contexto
        ? (buildEmailTitle(email.id, contexto.runs, contexto.profiles) ?? tituloControle(email))
        : tituloControle(email),
      numeroChamadoVivo: chamado.numeroChamadoVivo,
      inep: chamado.inep,
      escola: chamado.escola,
      uf: chamado.uf,
      municipio: chamado.municipio,
      recebidoEm: email.receivedAt ?? email.sentAt,
      escopo: encerrado ? valorMotivo(email) : chamado.escopo,
      pronto: faltando.length === 0,
      faltando,
    };
  });
  return {
    linhas,
    prontos: linhas.filter((linha) => linha.pronto).length,
    incompletos: linhas.length - linhas.filter((linha) => linha.pronto).length,
  };
}
