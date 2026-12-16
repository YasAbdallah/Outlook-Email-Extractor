import { describe, expect, it } from 'vitest';
import { makeEmail } from '../helpers';
import {
  tituloControle,
  valorFalha,
  valorFalhaDeCampos,
  valorInc,
  valorInep,
} from '@/dashboard/controle-fust/campos';
import { stripUiButtonText } from '@/shared/utils/text';

/**
 * Campos derivados da aba Controle FUST — decisões do responsável
 * (16/12/2026): título = "CHAMADO - INC…"; escopo = descrição da falha
 * (primeiro parágrafo do corpo), NÃO o corpo completo.
 */

const ASSUNTO_REAL =
  'MANUTENÇÃO - SPREAD - INEP 24296317 - CMEI JOANITA ARRUDA CAMARA - ID 2149062 - CHAMADO INC10723129Resumir este email';

describe('valorInc (nº do chamado VIVO)', () => {
  it('extrai do ASSUNTO quando o perfil não produz campo "inc"', () => {
    const email = makeEmail({ subject: ASSUNTO_REAL, attributes: {} });
    expect(valorInc(email)).toBe('INC10723129');
  });

  it('extrai do CORPO como fallback do assunto', () => {
    const email = makeEmail({
      subject: null,
      attributes: {},
      originalBodyText: 'Chamado INC9876543 aberto.',
      normalizedBodyText: 'Chamado INC9876543 aberto.',
    });
    expect(valorInc(email)).toBe('INC9876543');
  });

  it('prioriza o atributo com o código completo', () => {
    const email = makeEmail({
      subject: ASSUNTO_REAL,
      attributes: { 'dados chamado': 'CHAMADO - INC10657587' },
    });
    expect(valorInc(email)).toBe('INC10657587');
  });

  it('aceita chave "inc" com valor numérico (≥ 5 dígitos)', () => {
    const email = makeEmail({ subject: null, attributes: { INC: '10657587' } });
    expect(valorInc(email)).toBe('INC10657587');
  });

  it('sem INC em nenhuma fonte → null', () => {
    expect(
      valorInc(
        makeEmail({
          subject: 'Assunto qualquer',
          attributes: {},
          originalBodyText: null,
          normalizedBodyText: null,
        }),
      ),
    ).toBeNull();
  });
});

describe('valorInep', () => {
  it('extrai do assunto (8 dígitos)', () => {
    const email = makeEmail({ subject: ASSUNTO_REAL, attributes: {} });
    expect(valorInep(email)).toBe('24296317');
  });

  it('aceita separador ":" ou "-"', () => {
    expect(valorInep(makeEmail({ subject: 'Chamado INEP-12345678', attributes: {} }))).toBe('12345678');
  });

  it('fora de 8 dígitos → null (campo fica manual)', () => {
    expect(valorInep(makeEmail({ subject: 'INEP 12345', attributes: {} }))).toBeNull();
  });

  it('prioriza atributo com chave "inep" e valor de 8 dígitos', () => {
    expect(valorInep(makeEmail({ attributes: { 'INEP escola': '24296317' } }))).toBe('24296317');
  });
});

describe('valorFalha (ESCOPO = APENAS a descrição da falha)', () => {
  /** Estrutura real do e-mail do NOC: a falha fica ROTULADA no corpo. */
  const CORPO_NOC = [
    'MANUTENÇÃO - SPREAD',
    '',
    'INEP: 24296317',
    'Escola: CMEI JOANITA ARRUDA CAMARA',
    'Descrição da falha: FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
    '',
    'Status: em atendimento',
    '',
    'Atenciosamente,',
    'NOC Vivo',
  ].join('\n');

  it('extrai a seção ROTULADA — não o corpo completo nem o 1º parágrafo', () => {
    const email = makeEmail({ attributes: {}, normalizedBodyText: CORPO_NOC });
    expect(valorFalha(email)).toBe(
      'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
    );
  });

  it('descrição em várias linhas, até a próxima seção rotulada', () => {
    const email = makeEmail({
      attributes: {},
      normalizedBodyText:
        'Chamado aberto.\nDescrição da falha: FW Down.\nEquipamento sem conexão.\nEscola: CMEI Teste',
    });
    expect(valorFalha(email)).toBe('FW Down.\nEquipamento sem conexão.');
  });

  it('corpo em LINHA ÚNICA (painel): rótulo no meio do texto, corte na seção seguinte', () => {
    const email = makeEmail({
      attributes: {},
      normalizedBodyText:
        'MANUTENÇÃO - SPREAD INEP: 24296317 Escola: CMEI X Descrição da falha: FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado. Status: em atendimento',
    });
    expect(valorFalha(email)).toBe(
      'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
    );
  });

  it('sem rótulo de falha no corpo → null (campo fica MANUAL, não inventa dado)', () => {
    const email = makeEmail({
      attributes: {},
      normalizedBodyText: 'Prezados,\n\nSem informações estruturadas sobre a falha.',
    });
    expect(valorFalha(email)).toBeNull();
  });

  it('prioriza o atributo de falha do perfil', () => {
    const email = makeEmail({
      attributes: { 'descrição da falha': 'Falha de link' },
      normalizedBodyText: CORPO_NOC,
    });
    expect(valorFalha(email)).toBe('Falha de link');
  });

  it('sem corpo e sem atributos → null', () => {
    expect(
      valorFalha(
        makeEmail({ attributes: {}, originalBodyText: null, normalizedBodyText: null }),
      ),
    ).toBeNull();
  });
});

describe('tituloControle (formato CHAMADO - INC…)', () => {
  it('com INC: "CHAMADO - INC10723129"', () => {
    expect(tituloControle(makeEmail({ subject: ASSUNTO_REAL, attributes: {} }))).toBe('CHAMADO - INC10723129');
  });

  it('sem INC, com INEP: "INEP 24296317"', () => {
    expect(
      tituloControle(
        makeEmail({
          subject: 'INEP 24296317 aberto',
          attributes: {},
          originalBodyText: null,
          normalizedBodyText: null,
        }),
      ),
    ).toBe('INEP 24296317');
  });

  it('sem INC/INEP: assunto saneado (sem o botão da IA colado)', () => {
    expect(
      tituloControle(
        makeEmail({
          subject: 'Assunto  Resumir este email',
          attributes: {},
          originalBodyText: null,
          normalizedBodyText: null,
        }),
      ),
    ).toBe('Assunto');
  });
});

describe('stripUiButtonText (saneamento na origem do assunto)', () => {
  it('remove o rótulo COLADO ao conteúdo', () => {
    expect(stripUiButtonText('INC10723129Resumir este email')).toBe('INC10723129');
  });

  it('remove em qualquer posição e normaliza espaços', () => {
    expect(stripUiButtonText(' Assunto   Resumir este email  ')).toBe('Assunto');
  });

  it('aceita variante em inglês e "e-mail" com hífen', () => {
    expect(stripUiButtonText('xSummarize this email')).toBe('x');
    expect(stripUiButtonText('yResumir este e-mail')).toBe('y');
  });
});

describe('valorFalhaDeCampos (ESCOPO pela fonte definitiva — o campo do perfil)', () => {
  const CORPO_INTEGRAL =
    'Necessário resetar e reconfigurar o firewall com o ip abaixo:186.200.1.77255.255.255.254186.200.1.768.8.8.81.1.1.1' +
    'Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar.Atenciosamente,Equipe.';

  it('label "Descrição da falha" (O MESMO campo do modal da aba E-mail) vence', () => {
    const campos = [
      { key: 'resumo', label: 'Resumo', value: 'outro texto' },
      { key: 'descricaofalha', label: 'Descrição da falha', value: 'Sem sincronização' },
    ];
    expect(valorFalhaDeCampos(campos)).toBe('Sem sincronização');
  });

  it('chave/label contendo "falha" entra como segundo critério, e "descri" como último', () => {
    expect(valorFalhaDeCampos([{ key: 'falha', label: 'Falha', value: 'FW Down' }])).toBe('FW Down');
    expect(valorFalhaDeCampos([{ key: 'descricaoproblema', label: 'Descrição do problema', value: 'Link fora' }])).toBe('Link fora');
  });

  it('NUNCA usa o corpo integral: sem campo do perfil → null (campo fica manual)', () => {
    expect(valorFalhaDeCampos([{ key: 'corpo', label: 'Corpo', value: CORPO_INTEGRAL }])).toBeNull();
    expect(valorFalhaDeCampos([{ key: 'resumo', label: 'Resumo', value: 'outro texto' }])).toBeNull();
    expect(valorFalhaDeCampos([])).toBeNull();
  });

  it('valores vazios/só de espaços não são adotados', () => {
    expect(valorFalhaDeCampos([{ key: 'descricaofalha', label: 'Descrição da falha', value: '   ' }])).toBeNull();
    expect(valorFalhaDeCampos([{ key: 'descricaofalha', label: 'Descrição da falha', value: null }])).toBeNull();
  });
});
