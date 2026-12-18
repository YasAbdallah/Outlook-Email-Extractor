import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BancoChamadosView } from '@/dashboard/pages/controle-fust/BancoChamadosView';
import type { ChamadoBanco } from '@/services/bd-api';

function makeChamado(indice: number, overrides: Partial<ChamadoBanco> = {}): ChamadoBanco {
  const numero = `INC${String(indice).padStart(5, '0')}`;
  return {
    numeroChamadoVivo: numero,
    dataVivo: '2026-12-15',
    statusCodigo: 'CONCLUIDO',
    descricaoProblema: `Falha ${indice}`,
    observacao: null,
    inep: '24296317',
    nomeEscola: 'ESCOLA TESTE',
    uf: 'DF',
    municipio: 'Brasília',
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
    ...overrides,
  };
}

afterEach(cleanup);

describe('BancoChamadosView — paginação', () => {
  it('mostra 25 registros por padrão e navega entre as páginas', () => {
    const chamados = Array.from({ length: 60 }, (_, i) => makeChamado(i + 1));
    render(<BancoChamadosView chamados={chamados} erro={null} />);

    expect(screen.getByText(/Página 1 de 3/)).toBeTruthy();
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00025')).toBeTruthy();
    expect(screen.queryByText('INC00026')).toBeNull();

    fireEvent.click(screen.getByText('Próxima'));

    expect(screen.getByText(/Página 2 de 3/)).toBeTruthy();
    expect(screen.queryByText('INC00001')).toBeNull();
    expect(screen.getByText('INC00026')).toBeTruthy();
    expect(screen.getByText('INC00050')).toBeTruthy();

    fireEvent.click(screen.getByText('Próxima'));

    expect(screen.getByText(/Página 3 de 3/)).toBeTruthy();
    expect(screen.getByText('INC00051')).toBeTruthy();
    expect(screen.getByText('INC00060')).toBeTruthy();
    expect((screen.getByText('Próxima') as HTMLButtonElement).disabled).toBe(true);
  });

  it('altera o tamanho da página e volta para a primeira página', () => {
    const chamados = Array.from({ length: 60 }, (_, i) => makeChamado(i + 1));
    render(<BancoChamadosView chamados={chamados} erro={null} />);

    fireEvent.click(screen.getByText('Próxima'));
    expect(screen.getByText(/Página 2 de 3/)).toBeTruthy();

    fireEvent.change(screen.getByRole('combobox', { name: 'Itens por página' }), {
      target: { value: '50' },
    });

    expect(screen.getByText(/Página 1 de 2/)).toBeTruthy();
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00050')).toBeTruthy();
    expect(screen.queryByText('INC00051')).toBeNull();
  });

  it('exibe o estado vazio sem controles de filtro e paginação', () => {
    render(<BancoChamadosView chamados={[]} erro={null} />);

    expect(screen.getByText('Nenhum chamado no banco.')).toBeTruthy();
    expect(screen.queryByPlaceholderText('Pesquisar')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});

describe('BancoChamadosView — filtros', () => {
  const chamados = [
    makeChamado(1, {
      numeroChamadoVivo: 'INC00001',
      inep: '11111111',
      nomeEscola: 'ESCOLA ALFA',
      uf: 'DF',
      municipio: 'Brasília',
      statusCodigo: 'CONCLUIDO',
      dataVivo: '2026-12-01T10:00:00.000Z',
      descricaoProblema: 'Fibra rompida',
    }),
    makeChamado(2, {
      numeroChamadoVivo: 'INC00002',
      inep: '22222222',
      nomeEscola: 'ESCOLA BETA',
      uf: 'PE',
      municipio: 'Recife',
      statusCodigo: 'NORMALIZADO',
      dataVivo: '2026-12-15',
      descricaoProblema: 'Sem energia',
    }),
    makeChamado(3, {
      numeroChamadoVivo: 'INC00003',
      inep: '33333333',
      nomeEscola: 'ESCOLA GAMA',
      uf: 'DF',
      municipio: 'Ceilândia',
      statusCodigo: 'CONCLUIDO',
      dataVivo: '2026-12-20',
      descricaoProblema: 'Cabo danificado',
    }),
  ];

  it('pesquisa por nº do chamado, INEP, escola, UF, município e descrição (case-insensitive)', () => {
    render(<BancoChamadosView chamados={chamados} erro={null} />);
    const busca = screen.getByPlaceholderText('Pesquisar');

    fireEvent.change(busca, { target: { value: 'inc00002' } });
    expect(screen.getByText('INC00002')).toBeTruthy();
    expect(screen.queryByText('INC00001')).toBeNull();

    for (const termo of ['22222222', 'beta', 'recife', 'energia', 'pe']) {
      fireEvent.change(busca, { target: { value: termo } });
      expect(screen.getByText('INC00002')).toBeTruthy();
      expect(screen.queryByText('INC00001')).toBeNull();
      expect(screen.queryByText('INC00003')).toBeNull();
    }
  });

  it('filtra por status e período de data do chamado, combináveis, e limpa os filtros', () => {
    const { container } = render(<BancoChamadosView chamados={chamados} erro={null} />);
    const status = screen.getByRole('combobox', { name: 'Status' }) as HTMLSelectElement;
    const [de, ate] = [...container.querySelectorAll<HTMLInputElement>('input[type="date"]')];

    fireEvent.change(status, { target: { value: 'CONCLUIDO' } });
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00003')).toBeTruthy();
    expect(screen.queryByText('INC00002')).toBeNull();

    fireEvent.change(de, { target: { value: '2026-12-10' } });
    expect(screen.queryByText('INC00001')).toBeNull();
    expect(screen.getByText('INC00003')).toBeTruthy();

    fireEvent.change(ate, { target: { value: '2026-12-25' } });
    expect(screen.getByText('INC00003')).toBeTruthy();

    // Fora do período: lista vazia filtrada, sem paginação, com aviso.
    fireEvent.change(ate, { target: { value: '2026-12-18' } });
    expect(screen.queryByText('INC00003')).toBeNull();
    expect(screen.getByText('Nenhum registro encontrado.')).toBeTruthy();
    expect(screen.queryByText(/Página \d+ de \d+/)).toBeNull();

    fireEvent.click(screen.getByText('Limpar filtros'));
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00002')).toBeTruthy();
    expect(screen.getByText('INC00003')).toBeTruthy();
    expect(status.value).toBe('all');
    expect(de.value).toBe('');
    expect(ate.value).toBe('');
    expect(screen.queryByText('Limpar filtros')).toBeNull();
  });

  it('volta para a primeira página ao aplicar filtro', () => {
    const muitos = Array.from({ length: 60 }, (_, i) => makeChamado(i + 1));
    render(<BancoChamadosView chamados={muitos} erro={null} />);

    fireEvent.click(screen.getByText('Próxima'));
    expect(screen.getByText(/Página 2 de 3/)).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('Pesquisar'), { target: { value: 'INC' } });
    expect(screen.getByText(/Página 1 de 3/)).toBeTruthy();
    expect(screen.getByText('INC00001')).toBeTruthy();
  });
});

describe('BancoChamadosView — filtros por coluna no cabeçalho (thead)', () => {
  const chamados = [
    makeChamado(1, {
      numeroChamadoVivo: 'INC00001',
      inep: '11111111',
      nomeEscola: 'ESCOLA ALFA',
      statusCodigo: 'CONCLUIDO',
      dataVivo: '2026-12-01T10:00:00.000Z',
      descricaoProblema: 'Fibra rompida',
    }),
    makeChamado(2, {
      numeroChamadoVivo: 'INC00002',
      inep: '22222222',
      nomeEscola: 'ESCOLA BETA',
      statusCodigo: 'NORMALIZADO',
      dataVivo: '2026-12-15',
      descricaoProblema: 'Sem energia',
    }),
    makeChamado(3, {
      numeroChamadoVivo: 'INC00003',
      inep: '33333333',
      nomeEscola: 'ESCOLA GAMA',
      statusCodigo: 'CONCLUIDO',
      dataVivo: '2026-12-20',
      descricaoProblema: 'Cabo danificado',
    }),
  ];

  it('filtra por nº do chamado, INEP, escola e descrição dentro do thead', () => {
    render(<BancoChamadosView chamados={chamados} erro={null} />);
    const filtroNumero = screen.getByLabelText('Filtrar por Nº chamado VIVO');
    const filtroInep = screen.getByLabelText('Filtrar por INEP');
    const filtroEscola = screen.getByLabelText('Filtrar por Escola');
    const filtroDescricao = screen.getByLabelText('Filtrar por Descrição da falha');

    fireEvent.change(filtroNumero, { target: { value: '00002' } });
    expect(screen.getByText('INC00002')).toBeTruthy();
    expect(screen.queryByText('INC00001')).toBeNull();

    fireEvent.change(filtroNumero, { target: { value: '' } });
    fireEvent.change(filtroInep, { target: { value: '3333' } });
    expect(screen.getByText('INC00003')).toBeTruthy();
    expect(screen.queryByText('INC00002')).toBeNull();

    fireEvent.change(filtroInep, { target: { value: '' } });
    fireEvent.change(filtroEscola, { target: { value: 'beta' } });
    expect(screen.getByText('INC00002')).toBeTruthy();

    fireEvent.change(filtroEscola, { target: { value: '' } });
    fireEvent.change(filtroDescricao, { target: { value: 'cabO' } });
    expect(screen.getByText('INC00003')).toBeTruthy();
    expect(screen.queryByText('INC00002')).toBeNull();
  });

  it('combina filtros de coluna com a pesquisa global e limpa todos', () => {
    render(<BancoChamadosView chamados={chamados} erro={null} />);
    const filtroEscola = screen.getByLabelText('Filtrar por Escola') as HTMLInputElement;

    fireEvent.change(filtroEscola, { target: { value: 'beta' } });
    fireEvent.change(screen.getByPlaceholderText('Pesquisar'), { target: { value: 'energia' } });
    expect(screen.getByText('INC00002')).toBeTruthy();

    // Pesquisa global em conflito com o filtro de coluna: nenhum registro.
    fireEvent.change(screen.getByPlaceholderText('Pesquisar'), { target: { value: 'alfa' } });
    expect(screen.getByText('Nenhum registro encontrado.')).toBeTruthy();

    fireEvent.click(screen.getByText('Limpar filtros'));
    expect(filtroEscola.value).toBe('');
    expect((screen.getByPlaceholderText('Pesquisar') as HTMLInputElement).value).toBe('');
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00002')).toBeTruthy();
    expect(screen.getByText('INC00003')).toBeTruthy();
  });

  it('status e período do cabeçalho filtram e ficam sincronizados com a barra superior', () => {
    render(<BancoChamadosView chamados={chamados} erro={null} />);
    const statusCabecalho = screen.getByLabelText('Filtrar por Status') as HTMLSelectElement;
    const statusBarra = screen.getByRole('combobox', { name: 'Status' }) as HTMLSelectElement;
    const deCabecalho = screen.getByLabelText('Filtrar por Recebido de') as HTMLInputElement;
    const ateCabecalho = screen.getByLabelText('Filtrar por Recebido até') as HTMLInputElement;

    fireEvent.change(statusCabecalho, { target: { value: 'CONCLUIDO' } });
    expect(statusBarra.value).toBe('CONCLUIDO');
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00003')).toBeTruthy();
    expect(screen.queryByText('INC00002')).toBeNull();

    fireEvent.change(deCabecalho, { target: { value: '2026-12-10' } });
    expect(screen.queryByText('INC00001')).toBeNull();
    expect(screen.getByText('INC00003')).toBeTruthy();

    fireEvent.change(ateCabecalho, { target: { value: '2026-12-18' } });
    expect(screen.getByText('Nenhum registro encontrado.')).toBeTruthy();

    fireEvent.click(screen.getByText('Limpar filtros'));
    expect(statusCabecalho.value).toBe('all');
    expect(statusBarra.value).toBe('all');
    expect(deCabecalho.value).toBe('');
    expect(ateCabecalho.value).toBe('');
    expect(screen.getByText('INC00001')).toBeTruthy();
    expect(screen.getByText('INC00002')).toBeTruthy();
    expect(screen.getByText('INC00003')).toBeTruthy();
  });
});

describe('BancoChamadosView — linha clicável e modal de detalhes', () => {
  const chamado = makeChamado(1, {
    numeroChamadoVivo: 'INC00001',
    inep: '11111111',
    nomeEscola: 'ESCOLA ALFA',
    uf: 'DF',
    municipio: 'Brasília',
    statusCodigo: 'NORMALIZADO',
    dataVivo: '2026-12-15',
    descricaoProblema: 'Fibra rompida',
    observacao: 'Registro de teste',
  });

  it('abre o modal ao clicar na linha e fecha ao clique no botão de fechar', () => {
    render(<BancoChamadosView chamados={[chamado]} erro={null} />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByText('INC00001'));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Detalhes do chamado')).toBeTruthy();
    expect(within(dialog).getByText('INC00001')).toBeTruthy();
    expect(within(dialog).getByText('11111111')).toBeTruthy();
    expect(within(dialog).getByText('ESCOLA ALFA')).toBeTruthy();
    expect(within(dialog).getByText('Fibra rompida')).toBeTruthy();
    expect(within(dialog).getByText('Registro de teste')).toBeTruthy();
    expect(within(dialog).getByText('NORMALIZADO')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('BancoChamadosView — badge de status', () => {
  it('exibe um badge colorido com cor distinta para cada status do chamado', () => {
    const statuses = [
      'AGENDADO',
      'CONCLUIDO',
      'IMPRODUTIVA CLIENTE',
      'IMPRODUTIVA EQUIPAMENTO',
      'NORMALIZADO',
      'PENDENTE AGENDAMENTO',
    ];
    const chamados = statuses.map((statusCodigo, indice) => makeChamado(indice + 1, { statusCodigo }));
    render(<BancoChamadosView chamados={chamados} erro={null} />);

    const classes = statuses.map((codigo) => {
      const badge = document.querySelector<HTMLElement>(`[data-status-chamado="${codigo}"]`);
      expect(badge).toBeTruthy();
      expect(badge?.textContent).toBe(codigo);
      return badge?.className ?? '';
    });

    expect(new Set(classes).size).toBe(statuses.length);
    for (const className of classes) {
      expect(className).toMatch(/border-(sky|emerald|rose|orange|teal|amber)-/);
    }
  });
});
