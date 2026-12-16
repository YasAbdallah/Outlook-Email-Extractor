import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  filterAndSortControles,
  type ControleFustFilterState,
} from '@/dashboard/controle-fust/controle-filters';
import { camposDoEmail, escopoDaFalha, tituloDoEmail } from '@/dashboard/controle-fust/campos';
import {
  baselineDoEmail,
  extrairValorPorChave,
  useControleFustStore,
} from '@/dashboard/controle-fust/use-controle';
import { getDb } from '@/persistence/db';
import { CONTROLE_FUST_STATUS_DEFAULT, type ControleFustRecord } from '@/controle-fust/types';
import { services } from '@/services';
import type { EmailRecord, ExtractionRun } from '@/shared/types';
import { makeEmail } from '../helpers';

/**
 * Testes do CONTRATO de UI da aba Controle FUST (Spec §5, §6.1, §10, §12):
 * - duplo clique na linha chama `abrir` de forma idempotente (mesmo controle, nada duplicado);
 * - salvar status chama o use-case real (estado + banco mudam);
 * - rascunho sujo exige confirmação de fechamento (dirty flag);
 * - número de chamado duplicado vira estado "chamado já existe — associar?" (não quebra);
 * - ESCOPO/nº chamado pré-preenchidos dos dados extraídos do e-mail (heurística, nunca backend).
 * Estado/contrato com os serviços REAIS sobre fake-indexeddb — sem DOM (padrão da suíte).
 */

async function contar(store: 'controlesFust' | 'chamadosFust' | 'historicoStatusChamado'): Promise<number> {
  return (await (await getDb()).getAll(store)).length;
}

/** Controle "de A" fabricado para resoluções atrasadas (não passa pelo banco). */
function controleFabricado(email: EmailRecord, id: string): ControleFustRecord {
  return {
    id,
    emailId: email.id,
    emailIdentityKey: email.identityKey,
    chamadoId: null,
    statusCodigo: CONTROLE_FUST_STATUS_DEFAULT,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

/** Run de extração sintética para os campos derivados (schema mínimo do ExtractionRun). */
function runDe(email: EmailRecord, id: string, results: Array<{ key: string; value: string | null }>, startedAt = '2026-01-01T00:00:00.000Z'): ExtractionRun {
  return {
    id,
    emailId: email.id,
    profileId: null,
    profileVersion: null,
    startedAt,
    finishedAt: startedAt,
    status: 'completed',
    methodSummary: [],
    results: results.map((field) => ({
      key: field.key,
      label: field.key,
      value: field.value,
      rawValue: field.value,
      originalValue: field.value,
      method: 'test',
      validationStatus: 'valid',
      manuallyEdited: false,
      editedAt: null,
    })),
    validationSummary: { valid: results.length, invalid: 0, missing: 0 },
    errorSummary: null,
  };
}

const filtrosBase = (): ControleFustFilterState => ({
  search: '',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sortKey: 'receivedAt',
  sortDir: 'desc',
});

/** Mapa de títulos vazio (e-mails sem extração → fallback assunto). */
const titulosVazios = new Map<string, string>();

describe('useControleFustStore — abrir (idempotência percebida pela UI)', () => {
  beforeEach(() => {
    // Estado isolado por teste: cada `abrir` reinicia o store inteiro.
    useControleFustStore.getState().fechar();
  });

  it('duplo clique na linha (duas chamadas de abrir) → o MESMO controle, sem duplicar, sem criar chamado', async () => {
    const email = makeEmail();

    await useControleFustStore.getState().abrir(email);
    const primeiro = useControleFustStore.getState().controle;
    await useControleFustStore.getState().abrir(email); // duplo clique / re-render
    const estado = useControleFustStore.getState();

    expect(primeiro).not.toBeNull();
    expect(estado.controle?.id).toBe(primeiro!.id);
    expect(estado.loading).toBe(false);
    expect(estado.chamado).toBeNull();
    expect(estado.dirty).toBe(false);
    expect(await contar('controlesFust')).toBe(1);
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);
  });

  it('email sem dados extraídos → rascunho vazio; campos das execuções pré-preenchem nº, INEP e ESCOPO', () => {
    const vazio = baselineDoEmail(makeEmail({ attributes: { cor: 'azul' } }), {});
    expect(vazio.numeroChamadoVivo).toBe('');
    expect(vazio.inep).toBe('');
    expect(vazio.escopo).toBe('');

    // Caminho real: os campos extraídos vivem nas EXECUÇÕES (ExtractionRun.results),
    // não em attributes — fonte única `camposDoEmail`.
    const email = makeEmail({ attributes: { cor: 'azul' } });
    const runs = [runDe(email, 'run-1', [
      { key: 'Descrição da Falha', value: 'Sem sincronização' },
      { key: 'Número do INC', value: '10657587' },
      { key: 'INEP', value: '00012345' },
    ])];
    const baseline = baselineDoEmail(email, camposDoEmail(email, runs));
    expect(baseline.escopo).toBe('Sem sincronização'); // chave "falha" — decisão 15/12/2026
    expect(baseline.numeroChamadoVivo).toBe('INC10657587'); // chave "inc" + dígitos → prefixa INC
    expect(baseline.inep).toBe('00012345'); // 8 dígitos → pré-preenchido

    // INEP extraído fora do formato (≠ 8 dígitos) fica manual — não grava dado inválido.
    const inepRuim = baselineDoEmail(email, camposDoEmail(email, [runDe(email, 'run-2', [{ key: 'INEP', value: '0001234' }])]));
    expect(inepRuim.inep).toBe('');

    // INC completo dentro do valor (independe da chave), com normalização de hífen.
    const porValor = baselineDoEmail(email, camposDoEmail(email, [runDe(email, 'run-3', [{ key: 'detalhe', value: 'CHAMADO - INC10657587' }])]));
    expect(porValor.numeroChamadoVivo).toBe('INC10657587');
    const porHifen = baselineDoEmail(email, { registro: 'INC-9' });
    expect(porHifen.numeroChamadoVivo).toBe('INC9');
    expect(extrairValorPorChave(email, /inexistente/i)).toBeNull();
  });

  it('reabrir um e-mail que já tem chamado carrega o resumo do chamado e o histórico', async () => {
    const email = makeEmail();
    const store = useControleFustStore.getState();
    await store.abrir(email);
    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-12345' });
    await useControleFustStore.getState().criarChamado();

    useControleFustStore.getState().fechar();
    await useControleFustStore.getState().abrir(email);

    const estado = useControleFustStore.getState();
    expect(estado.chamado?.numeroChamadoVivo).toBe('INC-12345');
    expect(estado.historico).toHaveLength(1);
    expect(estado.dirty).toBe(false);
  });
});

describe('useControleFustStore — corrida entre e-mails (token de geração)', () => {
  beforeEach(() => {
    useControleFustStore.getState().fechar();
  });

  it('abrir(A) pendente + abrir(B) → resolução atrasada de A NÃO sobrescreve o estado de B', async () => {
    const emailA = makeEmail();
    const emailB = makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' });
    const realExecute = services.controleFust.abrir.execute.bind(services.controleFust.abrir);
    let resolverA: ((valor: { controle: ControleFustRecord; created: boolean }) => void) | undefined;
    const espiar = vi.spyOn(services.controleFust.abrir, 'execute').mockImplementation((email) => {
      if (email.id === emailA.id) {
        // A fica PENDENTE até o teste resolver (clicou na linha A, depois na B).
        return new Promise((resolve) => { resolverA = resolve; });
      }
      return realExecute(email); // B resolve normalmente
    });
    try {
      const abrirA = useControleFustStore.getState().abrir(emailA);
      // A fase de execuções (`runs`) agora precede o `execute`: aguarda A chegar
      // ao `execute` pendente antes de clicar B (comportamento novo — A só abre
      // se ainda for a seleção mais recente).
      await vi.waitFor(() => expect(espiar).toHaveBeenCalledWith(emailA));
      await useControleFustStore.getState().abrir(emailB);

      const estadoB = useControleFustStore.getState();
      expect(estadoB.emailId).toBe(emailB.id);
      expect(estadoB.controle?.emailId).toBe(emailB.id);
      expect(estadoB.loading).toBe(false);

      // A resolve ATRASADO com um controle "de A" — sem a guarda, o estado viraria de A.
      resolverA!({ controle: controleFabricado(emailA, 'controle-A'), created: true });
      await abrirA;

      const depois = useControleFustStore.getState();
      expect(depois.emailId).toBe(emailB.id);
      expect(depois.controle?.emailId).toBe(emailB.id);
      expect(depois.controle?.id).toBe(estadoB.controle!.id);
      expect(depois.controle!.id).not.toBe('controle-A');
      expect(depois.loading).toBe(false);
    } finally {
      espiar.mockRestore();
    }
  });

  it('falha atrasada de abrir(A) NÃO sobrescreve o erro nem o estado da tentativa mais recente (B)', async () => {
    const emailA = makeEmail();
    const emailB = makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' });
    let rejeitarA: ((motivo: unknown) => void) | undefined;
    const espiar = vi.spyOn(services.controleFust.abrir, 'execute').mockImplementation((email) => {
      if (email.id === emailA.id) return new Promise((_resolve, reject) => { rejeitarA = reject; });
      // B falha rápido (erro da tentativa MAIS RECENTE).
      return Promise.reject(new Error('falha B'));
    });
    try {
      const abrirA = useControleFustStore.getState().abrir(emailA); // pendente
      await vi.waitFor(() => expect(espiar).toHaveBeenCalledWith(emailA));
      await useControleFustStore.getState().abrir(emailB); // falha → erro de B

      const estadoB = useControleFustStore.getState();
      expect(estadoB.emailId).toBe(emailB.id);
      expect(estadoB.error).toBe('falha B');

      // A falha atrasado — não pode apagar/substituir o erro de B nem mexer em loading.
      rejeitarA!(new Error('falha A atrasada'));
      await abrirA;

      const depois = useControleFustStore.getState();
      expect(depois.emailId).toBe(emailB.id);
      expect(depois.error).toBe('falha B');
      expect(depois.loading).toBe(false);
    } finally {
      espiar.mockRestore();
    }
  });

  it('concluir a abertura (mesma geração) não descarta edição do rascunho — dirty preservado (minor 7)', async () => {
    const emailB = makeEmail();
    let resolverB: ((valor: { controle: ControleFustRecord; created: boolean }) => void) | undefined;
    const espiar = vi.spyOn(services.controleFust.abrir, 'execute').mockImplementation(() => {
      return new Promise((resolve) => { resolverB = resolve; });
    });
    try {
      const abrirB = useControleFustStore.getState().abrir(emailB); // pendente
      // O `execute` só é chamado depois da fase de execuções — espera chegar lá.
      await vi.waitFor(() => expect(espiar).toHaveBeenCalledWith(emailB));
      useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'EDITADO' }); // mesma geração
      resolverB!({ controle: controleFabricado(emailB, 'controle-B'), created: true });
      await abrirB;

      const estado = useControleFustStore.getState();
      expect(estado.controle?.id).toBe('controle-B'); // abertura concluída
      expect(estado.dirty).toBe(true); // edição da mesma geração preservada
      expect(estado.draft.numeroChamadoVivo).toBe('EDITADO');
    } finally {
      espiar.mockRestore();
    }
  });
});

describe('useControleFustStore — status manual e dirty state', () => {
  beforeEach(() => {
    useControleFustStore.getState().fechar();
  });

  it('salvar status chama o use-case: controle no banco e no store mudam, chamados intocados', async () => {
    const email = makeEmail();
    await useControleFustStore.getState().abrir(email);

    await useControleFustStore.getState().salvarStatus('EM ANDAMENTO');

    const estado = useControleFustStore.getState();
    expect(estado.controle?.statusCodigo).toBe('EM ANDAMENTO');
    const noBanco = await (await getDb()).get('controlesFust', estado.controle!.id);
    expect(noBanco?.statusCodigo).toBe('EM ANDAMENTO');
    expect(await contar('chamadosFust')).toBe(0);
  });

  it('editar o rascunho marca dirty; status não toca o dirty (salvo direto no use-case)', async () => {
    const email = makeEmail();
    await useControleFustStore.getState().abrir(email);
    expect(useControleFustStore.getState().dirty).toBe(false);

    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-1' });
    expect(useControleFustStore.getState().dirty).toBe(true);

    await useControleFustStore.getState().salvarStatus('CONCLUIDO');
    expect(useControleFustStore.getState().dirty).toBe(true); // rascunho continua pendente
  });
});

describe('useControleFustStore — chamado duplicado vira fluxo de associação', () => {
  beforeEach(() => {
    useControleFustStore.getState().fechar();
  });

  it('criarChamado com número já usado → estado "chamado já existe — associar?" e nada gravado', async () => {
    const primeiro = makeEmail();
    await useControleFustStore.getState().abrir(primeiro);
    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-12345' });
    await useControleFustStore.getState().criarChamado();
    expect(useControleFustStore.getState().chamado?.numeroChamadoVivo).toBe('INC-12345');

    const segundo = makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' });
    await useControleFustStore.getState().abrir(segundo);
    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-12345' });
    await useControleFustStore.getState().criarChamado();

    const estado = useControleFustStore.getState();
    expect(estado.duplicateNumero).toBe('INC-12345'); // UI mostra "chamado já existe — associar?"
    expect(estado.chamado).toBeNull();
    expect(estado.controle?.chamadoId).toBeNull();
    expect(await contar('chamadosFust')).toBe(1); // só o primeiro
  });

  it('associarDuplicado resolve o conflito: vincula o chamado existente e limpa dirty/duplicado', async () => {
    const primeiro = makeEmail();
    await useControleFustStore.getState().abrir(primeiro);
    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-12345' });
    await useControleFustStore.getState().criarChamado();

    const segundo = makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' });
    await useControleFustStore.getState().abrir(segundo);
    useControleFustStore.getState().setDraft({ numeroChamadoVivo: 'INC-12345', inep: '00012345' });
    await useControleFustStore.getState().criarChamado();
    expect(useControleFustStore.getState().duplicateNumero).toBe('INC-12345');

    await useControleFustStore.getState().associarDuplicado();

    const estado = useControleFustStore.getState();
    expect(estado.duplicateNumero).toBeNull();
    expect(estado.chamado?.numeroChamadoVivo).toBe('INC-12345');
    expect(estado.dirty).toBe(false);
    const noBanco = await (await getDb()).get('controlesFust', estado.controle!.id);
    expect(noBanco?.chamadoId).toBe(estado.chamado!.id);
    expect(await contar('chamadosFust')).toBe(1);
    // INEP do rascunho NÃO foi aplicado ao chamado existente (associação não reescreve).
    expect(estado.chamado?.inep).toBeNull();
  });
});

describe('filterAndSortControles — lista (pesquisa + filtros combináveis + ordenação)', () => {
  const semControle = makeEmail({
    subject: 'Sem controle ainda',
    receivedAt: '2026-02-01T10:00:00.000Z',
    sourceMessageId: 'msg-s0',
    identityKey: 'msg:msg-s0',
  });
  const pendente = makeEmail({
    subject: 'Chamado A',
    receivedAt: '2026-01-10T10:00:00.000Z',
    sourceMessageId: 'msg-0001',
    identityKey: 'msg:msg-0001',
  });
  const andamento = makeEmail({
    subject: 'Chamado B',
    receivedAt: '2026-01-20T10:00:00.000Z',
    sourceMessageId: 'msg-0002',
    identityKey: 'msg:msg-0002',
  });
  const emails = [semControle, andamento, pendente];
  const controlesPorEmail = new Map([
    [pendente.id, { emailId: pendente.id, statusCodigo: CONTROLE_FUST_STATUS_DEFAULT } as never],
    [andamento.id, { emailId: andamento.id, statusCodigo: 'EM ANDAMENTO' } as never],
  ]);

  it('sem filtros: lista TODOS os e-mails (mesmo sem controle), ordenados por recebimento desc', () => {
    const lista = filterAndSortControles(emails, controlesPorEmail, titulosVazios, filtrosBase());
    expect(lista.map((email) => email.id)).toEqual([semControle.id, andamento.id, pendente.id]);
  });

  it('pesquisa por título (case-insensitive) + filtro por status do controle, combináveis', () => {
    const lista = filterAndSortControles(emails, controlesPorEmail, titulosVazios, {
      ...filtrosBase(),
      search: 'chamado',
      status: 'EM ANDAMENTO',
    });
    expect(lista.map((email) => email.id)).toEqual([andamento.id]);
  });

  it('filtro por status exclui e-mails sem controle; período de recebimento filtra isolado', () => {
    expect(filterAndSortControles(emails, controlesPorEmail, titulosVazios, { ...filtrosBase(), status: 'PENDENTE PREENCHIMENTO' }).map((email) => email.id)).toEqual([pendente.id]);
    expect(
      filterAndSortControles(emails, controlesPorEmail, titulosVazios, { ...filtrosBase(), dateFrom: '2026-01-25' }).map((email) => email.id),
    ).toEqual([semControle.id]);
  });

  it('ordenação por status segue a ordem do domínio (e-mails sem controle ao final)', () => {
    const lista = filterAndSortControles(emails, controlesPorEmail, titulosVazios, { ...filtrosBase(), sortKey: 'status', sortDir: 'asc' });
    expect(lista.map((email) => email.id)).toEqual([pendente.id, andamento.id, semControle.id]);
  });

  it('e-mails com status `ignored` não aparecem na listagem (decisão 15/12/2026)', () => {
    const ignorado = makeEmail({
      subject: 'Ignorado pelo sistema',
      status: 'ignored',
      receivedAt: '2026-01-30T10:00:00.000Z',
      sourceMessageId: 'msg-ig1',
      identityKey: 'msg:msg-ig1',
    });
    const lista = filterAndSortControles([pendente, ignorado, andamento], controlesPorEmail, titulosVazios, filtrosBase());
    expect(lista.map((email) => email.id)).toEqual([andamento.id, pendente.id]); // ignorado fora, ordem de recebimento desc
  });

  it('título exibido = O MESMO do modal da aba E-mail (mapa `titulosPorEmail`); pesquisa usa esse título', () => {
    const comTitulo = makeEmail({
      subject: 'Assunto irrelevante para a lista',
      receivedAt: '2026-01-15T10:00:00.000Z',
      sourceMessageId: 'msg-inc1',
      identityKey: 'msg:msg-inc1',
    });
    // A página monta o mapa via `tituloDoEmail` (buildEmailTitle) — aqui o título
    // vem pronto no mapa, como na aba E-mail ("CHAMADO - INC…").
    const titulos = new Map([[comTitulo.id, 'CHAMADO - INC10657587']]);
    const controlesVazios = new Map<string, ControleFustRecord>();

    // Pesquisa acha pelo título derivado (como na aba E-mail), não pelo assunto.
    expect(filterAndSortControles([comTitulo], controlesVazios, titulos, { ...filtrosBase(), search: 'INC10657587' })).toHaveLength(1);
    // Sem título derivado: fallback para o assunto do e-mail.
    expect(filterAndSortControles([pendente], controlesVazios, titulosVazios, { ...filtrosBase(), search: 'Chamado A' })).toHaveLength(1);
    // Ordenação por título usa o título derivado (no locale pt-BR, o hífen
    // de "CHAMADO - …" ordena antes da letra de "Chamado A").
    const ordenada = filterAndSortControles([comTitulo, pendente], controlesVazios, titulos, { ...filtrosBase(), sortKey: 'subject', sortDir: 'asc' });
    expect(ordenada.map((email) => email.id)).toEqual([comTitulo.id, pendente.id]);
    // E-mail ignorado segue fora da lista.
    expect(filterAndSortControles([{ ...comTitulo, status: 'ignored' } as never], controlesVazios, titulos, filtrosBase())).toHaveLength(0);
  });

  it('tituloDoEmail: sem execuções/derivação → assunto do e-mail (fonte única `buildEmailTitle`)', () => {
    const email = makeEmail({ subject: 'Assunto puro' });
    expect(tituloDoEmail(email, [], [])).toBe('Assunto puro');
  });

  it('ESCOPO corta no primeiro marcador do template (exemplo real do responsável, 16/12/2026)', () => {
    const falha = 'Necessário resetar e reconfigurar o firewall com o ip abaixo:186.200.1.77255.255.255.254186.200.1.768.8.8.81.1.1.1';
    const boilerplate = 'Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026.Atenção!Material necessário:- Notebook.Validações:- Entrar em contato com o NOC FUST.IMPORTANTE:- O técnico deverá deixar o local somente após a validação.Atenciosamente,Gabriel Coelho Bononi Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário.';
    const comBoilerplate = baselineDoEmail(makeEmail(), { 'Descrição da Falha': falha + boilerplate });
    expect(comBoilerplate.escopo).toBe(falha); // só a descrição da falha
    // Sem marcador: texto integral — só a pontuação final é aparada.
    const semMarcador = baselineDoEmail(makeEmail(), { 'Descrição da Falha': 'Link operando normalmente.' });
    expect(semMarcador.escopo).toBe('Link operando normalmente');
    expect(escopoDaFalha(null)).toBe('');
  });
});
