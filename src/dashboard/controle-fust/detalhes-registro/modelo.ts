/**
 * Modelo de exibição do modal "Detalhes do Registro" (Chamados + PAC):
 * - Campos do chamado (13) e do PAC (23) seguem o schema `projeto_fust`
 *   (docs/formulario_controle/02_schema_projeto_fust.sql);
 * - valores nulos/ausentes são preservados como `null` e a UI mostra "—";
 * - formatação de datas (DD/MM/AAAA) e máscaras (CPF, CNPJ, CEP) só de exibição.
 */
import type { ChamadoFustRecord } from '@/controle-fust/types';
import type { ChamadoBanco, PacBanco } from '@/services/bd-api';

/** Campos de um chamado exibidos na aba "Chamados" (Spec do modal §3). */
export interface ChamadoDetalhes {
  numeroChamado: string | null;
  inep: string | null;
  nomeEscola: string | null;
  dataVivo: string | null;
  /** SIM | NÃO | NOC (quando informado). */
  rat: string | null;
  status: string | null;
  observacao: string | null;
  pendencia: string | null;
  statusVivo: string | null;
  dataAcionamento: string | null;
  parceiroResponsavel: string | null;
  parceiroImplantacao: string | null;
  descricaoProblema: string | null;
}

/** Campos de um PAC exibidos na aba "PAC" (Spec do modal §4 — 23 campos). */
export interface PacDetalhes {
  equipamentoDefeito: string | null;
  modeloEquipamento: string | null;
  defeito: string | null;
  numeroSerie: string | null;
  statusCodigo: string | null;
  observacao: string | null;
  dataAberturaPac: string | null;
  dataEnvioCodigoAutorizacao: string | null;
  solicitante: string | null;
  codigoAdm: string | null;
  codigoPostagem: string | null;
  prazoPostagem: string | null;
  dataValidadePostagem: string | null;
  dataPostagemParceiro: string | null;
  remetenteNome: string | null;
  remetenteCpf: string | null;
  remetenteRg: string | null;
  remetenteCnpj: string | null;
  remetenteEndereco: string | null;
  remetenteCep: string | null;
  destinatarioNome: string | null;
  destinatarioEndereco: string | null;
  destinatarioCep: string | null;
}

/** Propriedades do modal de detalhes: dados dinâmicos recebidos do chamador. */
export interface DetalhesDoRegistro {
  chamado: ChamadoDetalhes | null;
  pac: PacDetalhes | null;
}

/** Data (yyyy-mm-dd ou ISO) → DD/MM/AAAA, sem deslocar o dia por fuso. */
export function formatarDataBr(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const texto = valor.trim();
  if (!texto) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const data = new Date(texto);
  if (Number.isNaN(data.getTime())) return texto;
  return data.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

/** Máscara de CPF (000.000.000-00) — só aplica com 11 dígitos; senão preserva o original. */
export function formatarCpf(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const digitos = valor.replace(/\D/g, '');
  if (digitos.length !== 11) return valor;
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

/** Máscara de CNPJ (00.000.000/0000-00) — só aplica com 14 dígitos; senão preserva o original. */
export function formatarCnpj(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const digitos = valor.replace(/\D/g, '');
  if (digitos.length !== 14) return valor;
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`;
}

/** Máscara de CEP (00000-000) — só aplica com 8 dígitos; senão preserva o original. */
export function formatarCep(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const digitos = valor.replace(/\D/g, '');
  if (digitos.length !== 8) return valor;
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
}

function textoOuNulo(valor: string | null | undefined): string | null {
  return valor === undefined || valor === null ? null : valor;
}

function pacDoBanco(pac: PacBanco): PacDetalhes {
  return {
    equipamentoDefeito: textoOuNulo(pac.equipamentoDefeito),
    modeloEquipamento: textoOuNulo(pac.modeloEquipamento),
    defeito: textoOuNulo(pac.defeito),
    numeroSerie: textoOuNulo(pac.numeroSerie),
    statusCodigo: textoOuNulo(pac.statusCodigo),
    observacao: textoOuNulo(pac.observacao),
    dataAberturaPac: textoOuNulo(pac.dataAberturaPac),
    dataEnvioCodigoAutorizacao: textoOuNulo(pac.dataEnvioCodigoAutorizacao),
    solicitante: textoOuNulo(pac.solicitante),
    codigoAdm: textoOuNulo(pac.codigoAdm),
    codigoPostagem: textoOuNulo(pac.codigoPostagem),
    prazoPostagem: textoOuNulo(pac.prazoPostagem),
    dataValidadePostagem: textoOuNulo(pac.dataValidadePostagem),
    dataPostagemParceiro: textoOuNulo(pac.dataPostagemParceiro),
    remetenteNome: textoOuNulo(pac.remetenteNome),
    remetenteCpf: textoOuNulo(pac.remetenteCpf),
    remetenteRg: textoOuNulo(pac.remetenteRg),
    remetenteCnpj: textoOuNulo(pac.remetenteCnpj),
    remetenteEndereco: textoOuNulo(pac.remetenteEndereco),
    remetenteCep: textoOuNulo(pac.remetenteCep),
    destinatarioNome: textoOuNulo(pac.destinatarioNome),
    destinatarioEndereco: textoOuNulo(pac.destinatarioEndereco),
    destinatarioCep: textoOuNulo(pac.destinatarioCep),
  };
}

/**
 * Chamado vindo do banco (GET /chamados) → props do modal.
 * O PAC exibido é o mais recente do chamado (a API devolve a lista do mais
 * novo para o mais antigo); sem PAC registrado, todos os campos ficam "—".
 */
export function detalhesDoChamadoBanco(chamado: ChamadoBanco): DetalhesDoRegistro {
  const pacs = chamado.pacs ?? [];
  return {
    chamado: {
      numeroChamado: chamado.numeroChamadoVivo,
      inep: textoOuNulo(chamado.inep),
      nomeEscola: textoOuNulo(chamado.nomeEscola),
      dataVivo: textoOuNulo(chamado.dataVivo),
      rat: textoOuNulo(chamado.rat),
      status: chamado.statusCodigo ?? null,
      observacao: textoOuNulo(chamado.observacao),
      pendencia: textoOuNulo(chamado.pendencia),
      statusVivo: textoOuNulo(chamado.statusVivo),
      dataAcionamento: textoOuNulo(chamado.dataAcionamento),
      parceiroResponsavel: textoOuNulo(chamado.parceiroResponsavel),
      parceiroImplantacao: textoOuNulo(chamado.parceiroImplantacao),
      descricaoProblema: textoOuNulo(chamado.descricaoProblema),
    },
    pac: pacs.length > 0 && pacs[0] ? pacDoBanco(pacs[0]) : null,
  };
}

/**
 * Chamado do store local do Controle FUST (IndexedDB) → props do modal.
 * O armazenamento local ainda não possui RAT/pendência/parceiros/PAC — esses
 * campos aparecem como "—" sem inventar dado.
 */
export function detalhesDoChamadoLocal(chamado: ChamadoFustRecord): DetalhesDoRegistro {
  return {
    chamado: {
      numeroChamado: chamado.numeroChamadoVivo,
      inep: chamado.inep,
      nomeEscola: chamado.escola,
      dataVivo: chamado.dataVivo,
      rat: null,
      status: chamado.statusCodigo,
      observacao: null,
      pendencia: null,
      statusVivo: null,
      dataAcionamento: null,
      parceiroResponsavel: null,
      parceiroImplantacao: null,
      descricaoProblema: chamado.escopo,
    },
    pac: null,
  };
}
