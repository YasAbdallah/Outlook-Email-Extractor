import { create } from 'zustand';
import { z } from 'zod';
import { NumeroDuplicadoError } from '@/controle-fust/errors';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import {
  type ChamadoFustRecord,
  type ControleFustRecord,
  type ControleFustStatus,
  type HistoricoStatusChamadoRecord,
} from '@/controle-fust/types';
import { services } from '@/services';
import { salvarChamadoNoBanco } from '@/services/bd-api';
import { useUiStore } from '@/ui/store';
import { diagnosticoEscopo, valorFalhaDeCampos, valorInc, valorInep } from './campos';
import { mergedExtractedFields } from '@/export';
import type { EmailRecord, ExtractionRun } from '@/shared/types';

/**
 * Estado da aba/modal do Controle FUST (Spec §5, §6.1, §10, §12):
 * - `abrir` é idempotente — duplo clique/re-render/reabertura devolvem o MESMO controle;
 * - status do controle é manual e salvo direto no use-case (nunca inferido);
 * - campos do formulário (nº chamado, INEP, escola, uf, município, data, escopo) são
 *   rascunho editável; dirty exige confirmação antes de descartar;
 * - número de chamado duplicado vira estado `duplicateNumero` ("chamado já existe — associar?"),
 *   nunca uma quebra;
 * - ESCOPO, nº de chamado (INC) e INEP nascem dos dados extraídos do e-mail (`./campos`);
 *   nada é gravado no e-mail original.
 */

/** Rascunho dos campos manuais do formulário (Spec §6.1). */
export interface ChamadoDraft {
  numeroChamadoVivo: string;
  /** Texto de até 8 caracteres, preserva zeros à esquerda ("00012345") — nunca número. */
  inep: string;
  escola: string;
  uf: string;
  municipio: string;
  /** yyyy-mm-dd (input type=date). */
  dataVivo: string;
  escopo: string;
}

export interface ControleFustUiState {
  emailId: string | null;
  /** Token anti-corrida: cada `abrir` incrementa; respostas de gerações antigas são descartadas. */
  geracaoAbrir: number;
  loading: boolean;
  saving: boolean;
  controle: ControleFustRecord | null;
  chamado: ChamadoFustRecord | null;
  historico: HistoricoStatusChamadoRecord[];
  draft: ChamadoDraft;
  dirty: boolean;
  /** Número duplicado aguardando decisão "associar?" — UI mostra o diálogo de associação. */
  duplicateNumero: string | null;
  error: string | null;
  /** Falha de validação do INEP (Spec §6.1: exatamente 8 caracteres) — erro de campo, não de bloco. */
  inepError: boolean;
  abrir: (email: EmailRecord) => Promise<void>;
  fechar: () => void;
  setDraft: (patch: Partial<ChamadoDraft>) => void;
  salvarStatus: (status: ControleFustStatus) => Promise<void>;
  criarChamado: () => Promise<void>;
  associarDuplicado: () => Promise<void>;
  associarExistente: () => Promise<void>;
  /** Fecha o aviso "chamado já existe — associar?" mantendo o rascunho editável. */
  cancelarDuplicado: () => void;
}

/** Genérico: primeiro valor de `attributes` cuja CHAVE casa com o padrão (case-insensitive).
 *  As regras específicas da aba (INC, INEP, falha) vivem em `./campos`. */
export function extrairValorPorChave(email: EmailRecord, padrao: RegExp): string | null {
  for (const [chave, valor] of Object.entries(email.attributes)) {
    if (padrao.test(chave) && typeof valor === 'string' && valor.trim()) return valor.trim();
  }
  return null;
}

/** Pré-preenchimento do formulário a partir dos dados extraídos do e-mail (nunca do banco).
 *
 * Decisões do responsável (15/12/2026):
 * - Nº CHAMADO VIVO = INC extraído (valor com código completo ou chave "inc");
 * - INEP = extraído, SÓ quando tem exatamente 8 dígitos (fora disso fica manual,
 *   para não gerar erro de validação ao criar o chamado);
 * - ESCOPO = descrição de falha extraída (chave "falha"; "descrição" como fallback).
 */
export function baselineDoEmail(email: EmailRecord, runs: readonly ExtractionRun[]): ChamadoDraft {
  const campos = mergedExtractedFields(email.id, runs);
  const escopo = valorFalhaDeCampos(campos);
  const draft: ChamadoDraft = {
    numeroChamadoVivo: valorInc(email) ?? '',
    inep: valorInep(email) ?? '',
    escola: '',
    uf: '',
    municipio: '',
    dataVivo: '',
    // ESCOPO vem EXCLUSIVAMENTE do campo extraído do perfil (o mesmo
    // "Descrição da falha" do modal da aba E-mail) — sem fallback para o
    // corpo (decisão do responsável, 16/12/2026).
    escopo: escopo ?? '',
  };
  // Diagnóstico com dado REAL: se o ESCOPO vier vazio, o console do dashboard
  // mostra quantas execuções/campos existiam e qual o corpo do registro.
  const diag = diagnosticoEscopo(email);
  console.info(
    `[OEE] controle-fust · rascunho · escopo: ${escopo ? `extraído do campo do perfil (${escopo.length} car.)` : 'manual (vazio)'} · execuções: ${runs.length} · campos extraídos: ${campos.length} · corpo do registro: ${diag.temCorpo ? 'gravado' : 'NÃO GRAVADO'}`,
  );
  return draft;
}

const RASCUNHO_VAZIO: ChamadoDraft = baselineDoEmail({ attributes: {} } as EmailRecord, []);

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 500) : 'Erro desconhecido';
}

const repositorioChamados = new ChamadosFustRepository();

export const useControleFustStore = create<ControleFustUiState>((set, get) => ({
  emailId: null,
  geracaoAbrir: 0,
  loading: false,
  saving: false,
  controle: null,
  chamado: null,
  historico: [],
  draft: RASCUNHO_VAZIO,
  dirty: false,
  duplicateNumero: null,
  error: null,
  inepError: false,

  abrir: async (email) => {
    // Guarda de idempotência percebida pela UI: duplo clique/auto-refresh não re-executa.
    // A idempotência real (reconexão, outra aba) continua garantida pelo índice único.
    if (get().emailId === email.id) return;
    // Token de geração: cada `abrir` vale apenas se o e-mail ainda for o selecionado.
    // Clicar na linha A e depois na B enquanto abrir(A) aguarda NÃO pode vincular o
    // resultado de A (controle/draft/chamado) ao e-mail B, nem apagar o estado de B.
    const geracao = get().geracaoAbrir + 1;
    // Marca a tentativa como atual ANTES do primeiro await — a guarda pós-await
    // compara o token contra o valor do store, que já precisa ser o desta tentativa.
    set({ geracaoAbrir: geracao });
    // Campos extraídos vivem nas EXECUÇÕES (ExtractionRun.results) — fonte do ESCOPO.
    let runs: ExtractionRun[] = [];
    try {
      runs = await services.repos.runs.listByEmail(email.id);
    } catch {
      // Sem runs o formulário nasce manual — abrir não pode falhar por causa deles.
    }
    // Clique em outro e-mail durante a busca das execuções: esta tentativa morre aqui.
    if (get().geracaoAbrir !== geracao) return;
    set({
      geracaoAbrir: geracao,
      emailId: email.id,
      loading: true,
      saving: false,
      controle: null,
      chamado: null,
      historico: [],
      draft: baselineDoEmail(email, runs),
      dirty: false,
      duplicateNumero: null,
      error: null,
      inepError: false,
    });
    try {
      const { controle } = await services.controleFust.abrir.execute(email);
      // Resposta desatualizada (linha A depois de B): sai sem tocar o estado de B.
      if (get().geracaoAbrir !== geracao || get().emailId !== email.id) return;
      const chamado = controle.chamadoId ? await repositorioChamados.get(controle.chamadoId) : null;
      const historico = controle.chamadoId ? await repositorioChamados.listarHistorico(controle.chamadoId) : [];
      if (get().geracaoAbrir !== geracao || get().emailId !== email.id) return;
      // `dirty` NÃO é redefinido aqui: o `set` inicial já partiu de false e uma edição
      // válida (mesma geração) não pode ser descartada ao concluir a abertura (minor 7).
      set({ controle, chamado, historico, loading: false, error: null });
    } catch (error) {
      // Falha de uma tentativa desatualizada não apaga o estado/erro de uma mais recente.
      if (get().geracaoAbrir !== geracao || get().emailId !== email.id) return;
      set({ loading: false, error: mensagemErro(error) });
    }
  },

  fechar: () =>
    set({
      emailId: null,
      loading: false,
      saving: false,
      controle: null,
      chamado: null,
      historico: [],
      draft: RASCUNHO_VAZIO,
      dirty: false,
      duplicateNumero: null,
      error: null,
      inepError: false,
    }),

  setDraft: (patch) => {
    if (get().controle?.chamadoId) return; // com chamado vinculado o formulário é somente leitura
    const draft = { ...get().draft, ...patch };
    // Editar o INEP limpa o erro de campo — o usuário está corrigindo o valor rejeitado.
    const inepError = patch.inep === undefined ? get().inepError : false;
    set({ draft, dirty: true, inepError });
  },

  salvarStatus: async (status) => {
    const controle = get().controle;
    if (!controle || get().saving) return;
    set({ saving: true, error: null });
    try {
      const atualizado = await services.controleFust.atualizarStatus.execute(controle.id, status);
      set({ controle: atualizado, saving: false });
    } catch (error) {
      set({ saving: false, error: mensagemErro(error) });
    }
  },

  criarChamado: async () => {
    const { controle, draft } = get();
    if (!controle || get().saving) return;
    const numero = draft.numeroChamadoVivo.trim();
    if (!numero) {
      set({ error: 'Informe o número do chamado VIVO.' });
      return;
    }
    set({ saving: true, error: null });
    try {
      const chamado = await services.controleFust.criarChamado.execute(controle.id, {
        numeroChamadoVivo: numero,
        inep: draft.inep.trim() || null,
        escola: draft.escola.trim() || null,
        uf: draft.uf.trim() || null,
        municipio: draft.municipio.trim() || null,
        dataVivo: draft.dataVivo ? new Date(`${draft.dataVivo}T00:00:00`).toISOString() : null,
        escopo: draft.escopo.trim() || null,
      });
      // Com a API do banco configurada, o salvar GRAVA NO BANCO (POST,
      // upsert por INC). Falha de rede/FK NÃO desfaz o local: o erro fica
      // registrado e a aba exibirá o estado real do banco na próxima carga.
      const { bdApiBaseUrl, bdApiToken } = useUiStore.getState().settings;
      if (bdApiBaseUrl.trim()) {
        salvarChamadoNoBanco(bdApiBaseUrl, bdApiToken, {
          numeroChamadoVivo: chamado.numeroChamadoVivo,
          inep: chamado.inep,
          escola: chamado.escola,
          uf: chamado.uf,
          municipio: chamado.municipio,
          dataVivo: chamado.dataVivo ? chamado.dataVivo.slice(0, 10) : null,
          statusCodigo: chamado.statusCodigo,
          descricaoProblema: chamado.escopo,
        }).catch((error: unknown) => {
          console.warn(
            '[OEE] controle-fust · falha ao gravar no banco:',
            error instanceof Error ? error.message : error,
          );
        });
      }
      const historico = await repositorioChamados.listarHistorico(chamado.id);
      set({
        chamado,
        historico,
        controle: { ...controle, chamadoId: chamado.id },
        duplicateNumero: null,
        dirty: false,
        saving: false,
        inepError: false,
      });
    } catch (error) {
      if (error instanceof NumeroDuplicadoError) {
        // Review Focus 3: duplicado vira decisão de associação, não uma quebra.
        set({ duplicateNumero: draft.numeroChamadoVivo.trim(), saving: false });
        return;
      }
      // Falha do zod no INEP (Spec §6.1: 8 caracteres) é erro de CAMPO — a mensagem
      // i18n aparece sob o campo em vez de falhar silenciosamente no bloco genérico.
      if (error instanceof z.ZodError && error.issues.some((issue) => issue.path.includes('inep'))) {
        set({ saving: false, inepError: true });
        return;
      }
      set({ saving: false, error: mensagemErro(error) });
    }
  },

  associarDuplicado: async () => {
    const { controle, duplicateNumero } = get();
    if (!controle || !duplicateNumero || get().saving) return;
    await associar(controle.id, duplicateNumero, set, get);
  },

  associarExistente: async () => {
    const { controle, draft } = get();
    if (!controle || get().saving) return;
    const numero = draft.numeroChamadoVivo.trim();
    if (!numero) {
      set({ error: 'Informe o número do chamado VIVO.' });
      return;
    }
    await associar(controle.id, numero, set, get);
  },

  cancelarDuplicado: () => set({ duplicateNumero: null }),
}));

async function associar(
  controleId: string,
  numero: string,
  set: (partial: Partial<ControleFustUiState>) => void,
  get: () => ControleFustUiState,
): Promise<void> {
  set({ saving: true, error: null });
  try {
    const chamado = await services.controleFust.associar.execute(controleId, numero);
    const historico = await repositorioChamados.listarHistorico(chamado.id);
    const controle = get().controle;
    set({
      chamado,
      historico,
      controle: controle ? { ...controle, chamadoId: chamado.id } : controle,
      duplicateNumero: null,
      dirty: false,
      saving: false,
    });
  } catch (error) {
    set({ saving: false, error: mensagemErro(error) });
  }
}
