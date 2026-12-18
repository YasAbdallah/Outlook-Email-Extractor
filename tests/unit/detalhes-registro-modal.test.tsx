import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BancoChamadosView } from '@/dashboard/pages/controle-fust/BancoChamadosView';
import { DetalhesRegistroModal } from '@/dashboard/controle-fust/detalhes-registro/DetalhesRegistroModal';
import {
  detalhesDoChamadoBanco,
  detalhesDoChamadoLocal,
  formatarCep,
  formatarCnpj,
  formatarCpf,
  formatarDataBr,
  type ChamadoDetalhes,
  type PacDetalhes,
} from '@/dashboard/controle-fust/detalhes-registro/modelo';
import type { ChamadoFustRecord } from '@/controle-fust/types';
import type { ChamadoBanco } from '@/services/bd-api';

const chamado: ChamadoDetalhes = {
  numeroChamado: 'INC10723129',
  inep: '24296317',
  nomeEscola: 'CMEI JOANITA ARRUDA CAMARA',
  dataVivo: '2026-12-15',
  rat: 'SIM',
  status: 'CONCLUIDO',
  observacao: 'Obs do chamado',
  pendencia: 'DATACOM',
  statusVivo: 'Normalizado',
  dataAcionamento: '2026-12-10T13:45:00.000Z',
  parceiroResponsavel: 'PARCEIRO A',
  parceiroImplantacao: 'PARCEIRO B',
  descricaoProblema: 'Descrição completa\ncom quebra',
};

const pac: PacDetalhes = {
  equipamentoDefeito: 'Switch',
  modeloEquipamento: 'Model X',
  defeito: 'Não liga',
  numeroSerie: 'SN123',
  statusCodigo: 'POSTADO',
  observacao: 'Obs PAC',
  dataAberturaPac: '2026-12-01',
  dataEnvioCodigoAutorizacao: '2026-12-02',
  solicitante: 'Fulano',
  codigoAdm: 'ADM-1',
  codigoPostagem: 'BR123',
  prazoPostagem: '2026-12-10',
  dataValidadePostagem: '2026-12-11',
  dataPostagemParceiro: '2026-12-05',
  remetenteNome: 'Remetente',
  remetenteCpf: '12345678901',
  remetenteRg: '12.345-X',
  remetenteCnpj: '12345678000199',
  remetenteEndereco: 'Rua A, 1',
  remetenteCep: '70000000',
  destinatarioNome: 'Destinatário',
  destinatarioEndereco: 'Rua B, 2',
  destinatarioCep: '71000000',
};

afterEach(cleanup);

describe('DetalhesRegistroModal — estrutura e aba Chamados', () => {
  it('abre na aba Chamados com título, abas acessíveis e os 13 campos', () => {
    render(<DetalhesRegistroModal open onOpenChange={() => undefined} chamado={chamado} pac={pac} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Detalhes do Registro')).toBeTruthy();
    const abaChamados = screen.getByRole('tab', { name: 'Chamados' });
    const abaPac = screen.getByRole('tab', { name: 'PAC' });
    expect(abaChamados.getAttribute('aria-selected')).toBe('true');
    expect(abaPac.getAttribute('aria-selected')).toBe('false');
    expect(abaChamados.getAttribute('aria-controls')).toBe(
      screen.getByRole('tabpanel').id,
    );

    for (const rotulo of [
      'Número do Chamado',
      'INEP',
      'Nome da Escola',
      'Data Vivo',
      'RAT',
      'Status',
      'Observação',
      'Pendência',
      'Status Vivo',
      'Data Acionamento',
      'Parceiro Responsável',
      'Parceiro Implantação',
      'Descrição do Problema',
    ]) {
      expect(screen.getByText(rotulo)).toBeTruthy();
    }

    expect(screen.getByText('INC10723129')).toBeTruthy();
    expect(screen.getByText('24296317')).toBeTruthy();
    expect(screen.getByText('CMEI JOANITA ARRUDA CAMARA')).toBeTruthy();
    expect(screen.getByText('15/12/2026')).toBeTruthy();
    expect(screen.getByText('SIM')).toBeTruthy();
    expect(screen.getByText('CONCLUIDO')).toBeTruthy();
    expect(screen.getByText('Obs do chamado')).toBeTruthy();
    expect(screen.getByText('DATACOM')).toBeTruthy();
    expect(screen.getByText('Normalizado')).toBeTruthy();
    expect(screen.getByText('10/12/2026')).toBeTruthy();
    expect(screen.getByText('PARCEIRO A')).toBeTruthy();
    expect(screen.getByText('PARCEIRO B')).toBeTruthy();
    expect(screen.getByText(/Descrição completa/)).toBeTruthy();

    // Só o painel da aba selecionada é exibido.
    expect(screen.queryByText('Equipamento com Defeito')).toBeNull();
  });

  it('exibe "—" em todos os campos sem informação (sem dado fictício)', () => {
    render(<DetalhesRegistroModal open onOpenChange={() => undefined} chamado={null} pac={null} />);
    expect(screen.getAllByText('—')).toHaveLength(13);
  });
});

describe('DetalhesRegistroModal — aba PAC', () => {
  it('alterna para PAC sem fechar o modal, mostra os 23 campos, datas e máscaras', () => {
    render(<DetalhesRegistroModal open onOpenChange={() => undefined} chamado={chamado} pac={pac} />);

    fireEvent.click(screen.getByRole('tab', { name: 'PAC' }));

    expect(screen.getByRole('tab', { name: 'PAC' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByText('Número do Chamado')).toBeNull();
    expect(screen.getByText('Informações do PAC')).toBeTruthy();

    for (const rotulo of [
      'Equipamento com Defeito',
      'Modelo do Equipamento',
      'Descrição do Defeito',
      'Número de Série',
      'Status Código',
      'Observação',
      'Data de Abertura do PAC',
      'Data de Envio do Código de Postagem',
      'Nome do Solicitante',
      'Código de ADM',
      'Código de Postagem',
      'Prazo de Postagem',
      'Data de Validade da Postagem',
      'Data da Postagem do Parceiro',
      'Nome do Remetente',
      'CPF do Remetente',
      'RG do Remetente',
      'CNPJ do Remetente',
      'Endereço do Remetente',
      'CEP do Remetente',
      'Nome do Destinatário',
      'Endereço do Destinatário',
      'CEP do Destinatário',
    ]) {
      expect(screen.getByText(rotulo)).toBeTruthy();
    }

    expect(screen.getByText('Switch')).toBeTruthy();
    expect(screen.getByText('POSTADO')).toBeTruthy();
    expect(screen.getByText('01/12/2026')).toBeTruthy();
    expect(screen.getByText('02/12/2026')).toBeTruthy();
    expect(screen.getByText('10/12/2026')).toBeTruthy();
    expect(screen.getByText('11/12/2026')).toBeTruthy();
    expect(screen.getByText('05/12/2026')).toBeTruthy();
    expect(screen.getByText('123.456.789-01')).toBeTruthy();
    expect(screen.getByText('12.345.678/0001-99')).toBeTruthy();
    expect(screen.getByText('70000-000')).toBeTruthy();
    expect(screen.getByText('71000-000')).toBeTruthy();
    // RG preserva a formatação original.
    expect(screen.getByText('12.345-X')).toBeTruthy();
  });

  it('sem PAC registrado exibe "—" nos 23 campos', () => {
    render(<DetalhesRegistroModal open onOpenChange={() => undefined} chamado={null} pac={null} />);
    fireEvent.click(screen.getByRole('tab', { name: 'PAC' }));
    expect(screen.getAllByText('—')).toHaveLength(23);
  });
});

describe('DetalhesRegistroModal — interação e acessibilidade', () => {
  it('Cancelar e Fechar encerram o modal', () => {
    const onOpenChange = vi.fn();
    render(<DetalhesRegistroModal open onOpenChange={onOpenChange} chamado={chamado} pac={pac} />);

    fireEvent.click(screen.getByText('Cancelar'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    fireEvent.click(screen.getByText('Fechar'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('navega entre abas pelo teclado (setas, Home e End)', () => {
    render(<DetalhesRegistroModal open onOpenChange={() => undefined} chamado={chamado} pac={pac} />);
    const tabChamados = screen.getByRole('tab', { name: 'Chamados' });

    fireEvent.keyDown(tabChamados, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'PAC' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').id).toBe('detalhes-registro-panel-pac');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'PAC' }), { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Chamados' }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Chamados' }), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'PAC' }).getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'PAC' }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Chamados' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('formatação e mapeamento (modelo)', () => {
  it('formata datas ISO/yyyy-mm-dd em DD/MM/AAAA sem deslocar o dia', () => {
    expect(formatarDataBr('2026-12-15')).toBe('15/12/2026');
    expect(formatarDataBr('2026-12-15T00:00:00.000Z')).toBe('15/12/2026');
    expect(formatarDataBr('2026-12-10T23:45:00.000Z')).toBe('10/12/2026');
    expect(formatarDataBr('')).toBeNull();
    expect(formatarDataBr(null)).toBeNull();
  });

  it('aplica máscaras só quando a quantidade de dígitos é válida e preserva o original fora disso', () => {
    expect(formatarCpf('12345678901')).toBe('123.456.789-01');
    expect(formatarCpf('123')).toBe('123');
    expect(formatarCnpj('12345678000199')).toBe('12.345.678/0001-99');
    expect(formatarCnpj('123')).toBe('123');
    expect(formatarCep('70000000')).toBe('70000-000');
    expect(formatarCep('700')).toBe('700');
  });

  it('mapeia o chamado do banco (com PAC mais recente) para as props do modal', () => {
    const doBanco: ChamadoBanco = {
      numeroChamadoVivo: 'INC00001',
      dataVivo: '2026-12-01',
      rat: 'NÓC',
      statusCodigo: 'AGENDADO',
      descricaoProblema: 'Sem sinal',
      observacao: 'Aguardando visita',
      pendencia: 'FW',
      statusVivo: 'Pendente',
      dataAcionamento: '2026-12-02T10:00:00.000Z',
      parceiroResponsavel: 'PARCEIRO R',
      parceiroImplantacao: 'PARCEIRO I',
      inep: '24296317',
      nomeEscola: 'ESCOLA X',
      uf: 'DF',
      municipio: 'Brasília',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
      pacs: [
        { equipamentoDefeito: 'Switch novo', numeroSerie: 'SN-2' },
        { equipamentoDefeito: 'Switch antigo' },
      ],
    };
    const detalhes = detalhesDoChamadoBanco(doBanco);
    expect(detalhes.chamado).toMatchObject({
      numeroChamado: 'INC00001',
      rat: 'NÓC',
      status: 'AGENDADO',
      pendencia: 'FW',
      statusVivo: 'Pendente',
      dataAcionamento: '2026-12-02T10:00:00.000Z',
      parceiroResponsavel: 'PARCEIRO R',
      parceiroImplantacao: 'PARCEIRO I',
      descricaoProblema: 'Sem sinal',
    });
    expect(detalhes.pac?.equipamentoDefeito).toBe('Switch novo');
    expect(detalhes.pac?.modeloEquipamento).toBeNull();
  });

  it('mapeia o chamado local sem inventar campos ausentes', () => {
    const local: ChamadoFustRecord = {
      id: 'c1',
      numeroChamadoVivo: 'INC12345',
      inep: '00012345',
      escola: 'ESCOLA LOCAL',
      uf: 'DF',
      municipio: 'Brasília',
      dataVivo: '2026-12-15',
      escopo: 'Falha extraída',
      statusCodigo: 'PENDENTE AGENDAMENTO',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    };
    const detalhes = detalhesDoChamadoLocal(local);
    expect(detalhes.chamado).toMatchObject({
      numeroChamado: 'INC12345',
      inep: '00012345',
      nomeEscola: 'ESCOLA LOCAL',
      status: 'PENDENTE AGENDAMENTO',
      descricaoProblema: 'Falha extraída',
      rat: null,
      pendencia: null,
      parceiroResponsavel: null,
    });
    expect(detalhes.pac).toBeNull();
  });
});

describe('BancoChamadosView → Detalhes do Registro', () => {
  it('clicar na linha do chamado abre o modal com os dados do banco e Cancelar fecha', () => {
    const doBanco: ChamadoBanco = {
      numeroChamadoVivo: 'INC00007',
      dataVivo: '2026-12-15',
      rat: 'NÃO',
      statusCodigo: 'CONCLUIDO',
      descricaoProblema: 'Falha no enlace',
      observacao: null,
      inep: '24296317',
      nomeEscola: 'ESCOLA TESTE',
      uf: 'DF',
      municipio: 'Brasília',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-16T08:00:00.000Z',
    };
    render(<BancoChamadosView chamados={[doBanco]} erro={null} />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByText('INC00007'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(within(dialog).getByText('Detalhes do Registro')).toBeTruthy();
    expect(within(dialog).getByText('15/12/2026')).toBeTruthy();
    expect(within(dialog).getByText('NÃO')).toBeTruthy();
    expect(within(dialog).getByText('Falha no enlace')).toBeTruthy();

    fireEvent.click(within(dialog).getByText('Cancelar'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
