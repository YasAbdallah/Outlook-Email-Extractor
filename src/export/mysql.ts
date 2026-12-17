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
 * (`projeto_fust` — schema real em
 * docs/formulario_controle/estrutura_bd_projeto_fust/).
 *
 * O script gerado é FIEL ao schema real: somente colunas existentes, ordem de
 * inserção respeitando TODAS as FK (status_chamado → inep → chamados →
 * historico_status_chamado) e import IDEMPOTENTE (chaves únicas
 * `status_chamado.codigo`, `uk_inep_codigo` e `uk_chamados_numero_vivo`).
 * Nenhum dado sai da máquina: o arquivo .sql é importado manualmente
 * (phpMyAdmin/Workbench/CLI) pelo responsável.
 *
 * Decisões (registradas — docs/AGENTS.md §2/§3):
 * - status_chamado via INSERT IGNORE com o domínio oficial do schema: as FK
 *   de chamados.status_codigo e historico_status_chamado.status_novo/
 *   status_anterior exigem o código cadastrado (a tabela vem vazia nos dumps);
 * - `id_inep` via subselect `(SELECT id FROM inep WHERE inep = '…')`: a FK
 *   fica correta sem conhecer IDs locais;
 * - inep via INSERT IGNORE: se o INEP já existe no cadastro oficial (tabela
 *   carregada do CSV de escolas), a linha é PULADA — sem conflito, sem
 *   duplicidade e sem alterar dados oficiais;
 * - INEP sem escola/UF/município no e-mail e fora do cadastro oficial
 *   carregado (o CSV cobre 17 UFs) recebe linha PENDENTE via INSERT IGNORE
 *   (nunca sobrescreve o oficial; UF derivada do prefixo IBGE do INEP) para
 *   o subselect da FK id_inep nunca retornar NULL; sem isso o import morre
 *   em `Column 'id_inep' cannot be null`;
 * - chamados: UMA instrução por chamado — INEP fora do cadastro oficial
 *   derruba só a instrução daquele chamado no import, não o script todo;
 *   ON DUPLICATE KEY UPDATE NÃO sobrescreve status_codigo (o status é manual;
 *   um chamado NORMALIZADO não regride) e preserva descricao_problema quando
 *   o novo valor é NULL;
 * - Escola/UF/município NÃO são exigidos do e-mail: valem do cadastro
 *   oficial; TODOS os e-mails concluídos com INC + INEP de 8 dígitos são
 *   exportados (decisão do responsável, 16/12/2026);
 * - E-mail sem INC ou com INEP fora de 8 dígitos (coluna char(8)) não é
 *   chamado do schema → ignorado e contado;
 * - historico_status_chamado: 1º evento (status_anterior = NULL,
 *   status_novo = status atual) apenas na CRIAÇÃO do chamado (NOT EXISTS por
 *   id_chamado) — reimportar não duplica (a tabela não tem chave única);
 * - ENCERRADO/CANCELAMENTO → registra a transição para NORMALIZADO no
 *   histórico (status_anterior = status atual) antes do UPDATE no chamado
 *   EXISTENTE: status NORMALIZADO e descricao_problema = Motivo do e-mail
 *   (decisão do responsável, 16/12/2026); sem Motivo, só o status — a falha
 *   original é preservada;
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

/** INEP válido para a coluna char(8) do schema: EXATAMENTE 8 dígitos. */
const INEP_VALIDO = /^\d{8}$/;
/** UF válida para char(2) + CHECK (char_length(uf) = 2). */
const UF_VALIDA = /^[A-Z]{2}$/;

/** INEP exportável (char(8))? Fora de 8 dígitos não entra no dump. */
export function inepValido(inep: string | null | undefined): boolean {
  return INEP_VALIDO.test(inep?.trim() ?? '');
}

/** UF normalizada para char(2) maiúsculo; inválida → null (não entra no inep). */
export function ufNormalizada(uf: string | null | undefined): string | null {
  const limpo = uf?.trim().toUpperCase() ?? '';
  return UF_VALIDA.test(limpo) ? limpo : null;
}

/** INC exportável: numero_chamado_vivo é varchar(50) NOT NULL + UNIQUE. */
function incValido(numeroChamadoVivo: string | null | undefined): boolean {
  const inc = numeroChamadoVivo?.trim() ?? '';
  return inc.length > 0 && inc.length <= 50;
}

/** Cadastro INEP completo? (inep 8 dígitos / escola / uf 2 letras / município
 * — colunas NOT NULL com limites de tamanho no schema real.) */
export function inepCompleto(chamado: ChamadoFustRecord): boolean {
  const escola = chamado.escola?.trim() ?? '';
  const municipio = chamado.municipio?.trim() ?? '';
  return Boolean(
    inepValido(chamado.inep) &&
      escola.length > 0 &&
      escola.length <= 255 &&
      ufNormalizada(chamado.uf) &&
      municipio.length > 0 &&
      municipio.length <= 150,
  );
}

/** UF derivada do prefixo IBGE do código INEP (2 primeiros dígitos).
 * Validado contra o cadastro oficial carregado: cada prefixo tem UF única. */
const UF_POR_PREFIXO_INEP: Readonly<Record<string, string>> = {
  '11': 'RO', '12': 'AC', '13': 'AM', '14': 'RR', '15': 'PA', '16': 'AP', '17': 'TO',
  '21': 'MA', '22': 'PI', '23': 'CE', '24': 'RN', '25': 'PB', '26': 'PE', '27': 'AL',
  '28': 'SE', '29': 'BA',
  '31': 'MG', '32': 'ES', '33': 'RJ', '35': 'SP',
  '41': 'PR', '42': 'SC', '43': 'RS',
  '50': 'MS', '51': 'MT', '52': 'GO', '53': 'DF',
};

/** UF pelo prefixo do INEP; prefixo desconhecido → null. */
export function ufDoInep(inep: string): string | null {
  return UF_POR_PREFIXO_INEP[inep.trim().slice(0, 2)] ?? null;
}

/** Textos explícitos de cadastro pendente (o e-mail não trouxe escola/
 * município e o INEP não está no cadastro oficial carregado). */
export const PLACEHOLDER_ESCOLA = 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)';
export const PLACEHOLDER_MUNICIPIO = 'MUNICÍPIO NÃO INFORMADO';

/** Domínio oficial de status do schema (seed de 02_schema_projeto_fust.sql). */
const STATUS_CHAMADO_SEED: ReadonlyArray<readonly [string, string]> = [
  ['AGENDADO', 'Chamado com visita agendada'],
  ['CONCLUIDO', 'Chamado concluido'],
  ['IMPRODUTIVA CLIENTE', 'Atendimento improdutivo por motivo relacionado ao cliente'],
  ['IMPRODUTIVA EQUIPAMENTO', 'Atendimento improdutivo por motivo relacionado ao equipamento'],
  ['NORMALIZADO', 'Servico ou ambiente normalizado'],
  ['PENDENTE AGENDAMENTO', 'Aguardando agendamento'],
];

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
    '-- status_chamado via INSERT IGNORE (domínio oficial, exigido pelas FK);',
    '-- inep via INSERT IGNORE (cadastro oficial existente NUNCA é alterado);',
    '-- chamados via ON DUPLICATE KEY UPDATE (chave única numero_chamado_vivo);',
    '-- histórico de status só na criação do chamado (NOT EXISTS por chamado).',
    `-- Nota: inep.endereco não é capturado pela extensão → '' (complemente no banco).`,
    '',
    'SET NAMES utf8mb4;',
    '',
  ].join('\n');

  const validos = chamados.filter(
    (chamado) => inepValido(chamado.inep) && incValido(chamado.numeroChamadoVivo),
  );
  const ignorados = chamados.length - validos.length;

  // 0) Domínio de status — FK de chamados.status_codigo e de
  //    historico_status_chamado.status_novo/status_anterior. A tabela vem
  //    VAZIA nos dumps do schema real: sem o seed, todo INSERT de chamado
  //    falharia na FK. INSERT IGNORE preserva códigos já cadastrados.
  const blocoStatus = [
    '-- 0) Domínio de status (FK de chamados e historico_status_chamado):',
    '-- INSERT IGNORE: códigos já cadastrados são preservados; os ausentes entram.',
    'INSERT IGNORE INTO status_chamado (codigo, descricao) VALUES',
    STATUS_CHAMADO_SEED.map(
      ([codigo, descricao]) => `  (${sqlLiteral(codigo)}, ${sqlLiteral(descricao)})`,
    ).join(',\n'),
    ';',
    '',
  ].join('\n');

  // Cadastro das escolas — DEDUPLICADO por código INEP (uk_inep_codigo).
  // SOMENTE escolas com cadastro completo entram no INSERT IGNORE: escola/
  // uf/município ausentes ficam por conta do CADASTRO OFICIAL da tabela
  // (carga do CSV de escolas) — a ausência NÃO exclui o chamado (decisão do
  // responsável: todos os e-mails concluídos com INC+INEP são exportados).
  const escolas = new Map<string, ChamadoFustRecord>();
  for (const chamado of validos) {
    const inep = chamado.inep!.trim();
    if (inepCompleto(chamado) && !escolas.has(inep)) {
      escolas.set(inep, chamado);
    }
  }
  const linhasInep = [...escolas.values()].map((chamado) => {
    return [
      `(${sqlLiteral(chamado.inep!.trim())}`,
      sqlLiteral(chamado.escola!.trim()),
      sqlLiteral(ufNormalizada(chamado.uf)!),
      sqlLiteral(chamado.municipio!.trim()),
      `''`,
    ].join(', ') + ')';
  });

  // Escolas cujos e-mails NÃO trazem cadastro completo: o INEP pode não
  // existir no cadastro oficial carregado (o CSV cobre 17 UFs; há INEPs de
  // outras UFs). Sem a linha em `inep`, o subselect do chamado retorna NULL
  // e o import morre em "Column 'id_inep' cannot be null". Fallback: linha
  // PENDENTE com INSERT IGNORE (se o oficial já existir, é preservado —
  // nunca sobrescreve) e UF derivada do prefixo IBGE do INEP.
  const pendentes = new Map<string, string>();
  for (const chamado of validos) {
    const inep = chamado.inep!.trim();
    if (escolas.has(inep) || pendentes.has(inep)) continue;
    pendentes.set(inep, ufNormalizada(chamado.uf) ?? ufDoInep(inep) ?? 'ND');
  }
  const linhasInepPendente = [...pendentes].map(([inep, uf]) => {
    return [
      `(${sqlLiteral(inep)}`,
      sqlLiteral(PLACEHOLDER_ESCOLA),
      sqlLiteral(uf),
      sqlLiteral(PLACEHOLDER_MUNICIPIO),
      `''`,
    ].join(', ') + ')';
  });

  const blocoInep =
    validos.length === 0
      ? '-- (nenhum cadastro INEP completo entre os chamados exportados)'
      : [
          ...(linhasInep.length > 0
            ? [
                '-- 1) Cadastro das escolas (obrigatório antes dos chamados — FK id_inep).',
                '-- INSERT IGNORE: se o INEP JÁ EXISTE no cadastro oficial da tabela,',
                '-- a linha é PULADA — sem conflito, sem duplicidade e SEM alterar os',
                '-- dados oficiais (tabela carregada a partir do CSV de escolas).',
                'INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
                linhasInep.map((linha) => `  ${linha}`).join(',\n'),
                ';',
              ]
            : []),
          ...(linhasInepPendente.length > 0
            ? [
                '-- 1b) Cadastro PENDENTE das escolas sem nome/UF/município no e-mail',
                '-- (INEP fora do cadastro oficial carregado): INSERT IGNORE — se o INEP',
                '-- já existir no cadastro oficial, a linha oficial é preservada.',
                '-- UF derivada do prefixo IBGE do INEP; complemente no banco depois.',
                'INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
                linhasInepPendente.map((linha) => `  ${linha}`).join(',\n'),
                ';',
              ]
            : []),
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
    // status_codigo NÃO é sobrescrito: o status é MANUAL (Spec §2.5) e um
    // chamado já NORMALIZADO não pode regredir ao reimportar o dump.
    return [
      'INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)',
      `  VALUES (${valores})`,
      '  ON DUPLICATE KEY UPDATE',
      '    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),',
      '    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);',
    ].join('\n');
  });

  const blocoChamados =
    instrucoesChamados.length === 0
      ? '-- (nenhum chamado para importar)'
      : [
          '-- 2) Chamados — UMA instrução por chamado:',
          '--    • número repetido ATUALIZA data/descrição (NÃO sobrescreve o status);',
          '--    • INEP fora do cadastro oficial → só a instrução daquele chamado',
          '--      falha no import (os demais seguem; SHOW WARNINGS lista quais).',
          instrucoesChamados.join('\n\n'),
          '',
        ].join('\n');

  // 3) Histórico de status (estrutura real: historico_status_chamado — FK
  //    status_novo/status_anterior): o chamado importado nasce com o status
  //    ATUAL registrado (status_anterior = NULL). IDEMPOTENTE via NOT EXISTS
  //    por id_chamado: reimportar NÃO duplica o 1º evento (a tabela não tem
  //    chave única).
  const historicosChamados = validos.map((chamado) => {
    const inc = sqlLiteral(chamado.numeroChamadoVivo.trim());
    return [
      'INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)',
      `  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'`,
      `  FROM chamados c`,
      `  WHERE c.numero_chamado_vivo = ${inc}`,
      `    AND NOT EXISTS (`,
      `      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id`,
      `    );`,
    ].join('\n');
  });

  const blocoHistorico =
    historicosChamados.length === 0
      ? ''
      : [
          '-- 3) Histórico de status — 1º evento na CRIAÇÃO do chamado',
          '--    (idempotente: NOT EXISTS por chamado; a tabela não tem chave única)',
          historicosChamados.join('\n\n'),
          '',
        ].join('\n');

  const rodape =
    ignorados > 0
      ? `-- [OEE] ${ignorados} e-mail(s) ignorado(s): sem nº de chamado (INC) ou INEP fora de 8 dígitos — não são chamados do schema.\n`
      : '';

  return {
    sql: `${cabecalho}${blocoStatus}${blocoInep}\n${blocoChamados}\n${blocoHistorico}${rodape}`,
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

  // 4) ENCERRADO/CANCELAMENTO → transição para NORMALIZADO no histórico
  //    (status_anterior = status atual, status_novo = NORMALIZADO, idempotente)
  //    ANTES do UPDATE no chamado EXISTENTE: status NORMALIZADO e
  //    descricao_problema = o Motivo do e-mail. Sem Motivo: só o status (a
  //    falha original é preservada). Chamado inexistente: 0 linhas alteradas.
  const alvos = encerradoEmails
    .map((email) => ({ email, inc: valorInc(email) }))
    .filter((alvo): alvo is { email: EmailRecord; inc: string } => alvo.inc !== null);
  const instrucoes = alvos.map(({ email, inc }) => {
    const motivo = valorMotivo(email);
    const incSql = sqlLiteral(inc);
    const historico = [
      'INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)',
      `  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'`,
      '  FROM chamados c',
      `  WHERE c.numero_chamado_vivo = ${incSql}`,
      `    AND c.status_codigo <> 'NORMALIZADO'`,
      '    AND NOT EXISTS (',
      '      SELECT 1 FROM historico_status_chamado h',
      `      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'`,
      '    );',
    ].join('\n');
    const sets = motivo
      ? `status_codigo = 'NORMALIZADO', descricao_problema = ${sqlText(motivo)}`
      : `status_codigo = 'NORMALIZADO'`;
    const update = [
      'UPDATE chamados',
      `  SET ${sets}`,
      `  WHERE numero_chamado_vivo = ${incSql};`,
    ].join('\n');
    return `${historico}\n\n${update}`;
  });
  const blocoEncerrados =
    instrucoes.length === 0
      ? ''
      : [
          '-- 4) E-mails ENCERRADO/CANCELAMENTO — atualizam o chamado EXISTENTE:',
          '--    histórico ANTES do UPDATE (status_anterior = status atual,',
          '--    status_novo = NORMALIZADO, idempotente) e depois o UPDATE:',
          '--    status NORMALIZADO + descricao_problema = Motivo do e-mail (sem',
          '--    Motivo: só o status, a falha original é preservada).',
          '--    Chamado inexistente no banco: 0 linhas alteradas.',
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
    if (!encerrado && !inepValido(chamado.inep)) faltando.push('INEP (8 dígitos)');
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
