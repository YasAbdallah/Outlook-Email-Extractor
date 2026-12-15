import { beforeEach, describe, expect, it } from 'vitest';
import {
  filterAndSortControles,
  type ControleFustFilterState,
} from '@/dashboard/controle-fust/controle-filters';
import {
  baselineDoEmail,
  extrairValorPorChave,
  useControleFustStore,
} from '@/dashboard/controle-fust/use-controle';
import { getDb } from '@/persistence/db';
import { CONTROLE_FUST_STATUS_DEFAULT } from '@/controle-fust/types';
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

const filtrosBase = (): ControleFustFilterState => ({
  search: '',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sortKey: 'receivedAt',
  sortDir: 'desc',
});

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

  it('email sem dados extraídos → rascunho vazio; com atributos de falha/chamado → ESCOPO e nº pré-preenchidos', () => {
    const vazio = baselineDoEmail(makeEmail({ attributes: { cor: 'azul' } }));
    expect(vazio.numeroChamadoVivo).toBe('');
    expect(vazio.escopo).toBe('');

    const email = makeEmail({
      attributes: { 'Descrição da Falha': 'Sem sincronização', 'Número do Chamado': 'INC-9', cor: 'azul' },
    });
    const baseline = baselineDoEmail(email);
    expect(baseline.escopo).toBe('Sem sincronização'); // case-insensitive, acentos inclusos
    expect(baseline.numeroChamadoVivo).toBe('INC-9');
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
    const lista = filterAndSortControles(emails, controlesPorEmail, filtrosBase());
    expect(lista.map((email) => email.id)).toEqual([semControle.id, andamento.id, pendente.id]);
  });

  it('pesquisa por título (case-insensitive) + filtro por status do controle, combináveis', () => {
    const lista = filterAndSortControles(emails, controlesPorEmail, {
      ...filtrosBase(),
      search: 'chamado',
      status: 'EM ANDAMENTO',
    });
    expect(lista.map((email) => email.id)).toEqual([andamento.id]);
  });

  it('filtro por status exclui e-mails sem controle; período de recebimento filtra isolado', () => {
    expect(filterAndSortControles(emails, controlesPorEmail, { ...filtrosBase(), status: 'PENDENTE PREENCHIMENTO' }).map((email) => email.id)).toEqual([pendente.id]);
    expect(
      filterAndSortControles(emails, controlesPorEmail, { ...filtrosBase(), dateFrom: '2026-01-25' }).map((email) => email.id),
    ).toEqual([semControle.id]);
  });

  it('ordenação por status segue a ordem do domínio (e-mails sem controle ao final)', () => {
    const lista = filterAndSortControles(emails, controlesPorEmail, { ...filtrosBase(), sortKey: 'status', sortDir: 'asc' });
    expect(lista.map((email) => email.id)).toEqual([pendente.id, andamento.id, semControle.id]);
  });
});
