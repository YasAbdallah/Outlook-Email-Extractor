import { describe, expect, it } from 'vitest';
import { AiExtractor } from '@/extraction/ai/adapter';
import { RegexExtractor, validatePattern } from '@/extraction/regex/extractor';
import { VisualExtractor } from '@/extraction/visual/extractor';
import { runExtraction, stripLabelPrefix } from '@/extraction/orchestrator';
import { validateFieldValue } from '@/extraction/validators';
import { makeCandidate, makeProfile } from '../helpers';

const candidate = makeCandidate();
const input = {
  bodyText: candidate.bodyText ?? '',
  subject: candidate.subject,
  sender: candidate.sender,
  fieldKey: 'ticketNumber',
};

describe('extração visual', () => {
  const extractor = new VisualExtractor();

  it('extrai texto após rótulo', () => {
    expect(extractor.extract(input, { type: 'visual', mode: 'afterLabel', label: 'Número do chamado' }, 'ticket').value).toBe('INC-12345');
  });

  it('extrai entre marcadores e por linha', () => {
    expect(extractor.extract(input, { type: 'visual', mode: 'betweenMarkers', startMarker: 'chamado:', endMarker: '\n' }, 'ticket').value).toBe('INC-12345');
    expect(extractor.extract(input, { type: 'visual', mode: 'lineContaining', label: 'Status' }, 'status').value).toBe('Status: aberto');
  });

  it('retorna nulo quando rótulo não existe', () => {
    expect(extractor.extract(input, { type: 'visual', mode: 'afterLabel', label: 'Inexistente' }, 'ticket').value).toBeNull();
  });
});

describe('extração por Regex', () => {
  const extractor = new RegexExtractor();

  it('captura grupo configurado', () => {
    expect(extractor.extract(input, { type: 'regex', pattern: 'Número do chamado:\\s*(INC-\\d{5})', captureGroup: 1, flags: 'i' }, 'ticket').value).toBe('INC-12345');
  });

  it('rejeita padrões com risco de ReDoS e flags inválidas', () => {
    expect(validatePattern('(a+)+').valid).toBe(false);
    expect(validatePattern('abc', 'y').valid).toBe(false);
    expect(validatePattern('a'.repeat(600)).valid).toBe(false);
    expect(validatePattern('\\bINC-\\d{5}\\b', 'i').valid).toBe(true);
  });
});

describe('validação por campo', () => {
  const base = { key: 'x', label: 'X', required: false, type: 'string' as const, methods: [] };

  it('valida tipos, enum e ausência', () => {
    expect(validateFieldValue(base, null).status).toBe('missing');
    expect(validateFieldValue({ ...base, required: true }, null).status).toBe('invalid');
    expect(validateFieldValue({ ...base, type: 'integer' }, '12.5').status).toBe('invalid');
    expect(validateFieldValue({ ...base, type: 'enum', allowedValues: ['a', 'b'] }, 'c').status).toBe('invalid');
    expect(validateFieldValue({ ...base, type: 'date' }, '31/02/2026').status).toBe('invalid');
    expect(validateFieldValue({ ...base, type: 'string' }, 'ok').status).toBe('valid');
  });
});

describe('orquestração', () => {
  const context = (profile = makeProfile()) => ({
    email: { originalBodyText: candidate.bodyText, subject: candidate.subject, sender: candidate.sender },
    profile,
    externalAiEnabled: false,
    adapters: new Map(),
  });

  it('usa fallback quando o método primário falha', async () => {
    const profile = makeProfile();
    profile.fields[0]!.methods = [
      { type: 'regex', pattern: '(a+)+' },
      { type: 'visual', mode: 'afterLabel', label: 'Número do chamado' },
    ];
    const outcome = await runExtraction(context(profile));
    expect(outcome.results[0]?.value).toBe('INC-12345');
    expect(outcome.methodSummary[0]).toContain('visual');
    expect(outcome.validationSummary.valid).toBe(1);
    expect(outcome.profileVersion).toBe(1);
  });

  it('mantém IA desabilitada por padrão', async () => {
    const profile = makeProfile();
    profile.fields[0]!.methods = [{ type: 'ai', instruction: 'extraia o número' }];
    const outcome = await runExtraction(context(profile));
    expect(outcome.results[0]?.value).toBeNull();
    expect(outcome.errorSummary).toContain('IA externa desabilitada');
  });

  it('adaptador IA sem modelo aprovado nunca é disponível', async () => {
    const extractor = new AiExtractor();
    const result = await extractor.extract(input, { type: 'ai', instruction: 'extraia' }, 'ticket');
    expect(result.value).toBeNull();
    expect(result.error).toContain('nenhum modelo');
  });

  it('remove o rótulo do campo do início do valor (lineContaining)', async () => {
    const body = 'Descrição da falha: Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.';
    const profile = makeProfile({
      fields: [{
        key: 'descricaoFalha',
        label: 'Descrição da falha',
        required: false,
        type: 'string',
        methods: [{ type: 'visual', mode: 'lineContaining', label: 'Descrição da falha' }],
      }],
    });
    const outcome = await runExtraction({
      email: { originalBodyText: body, subject: null, sender: candidate.sender },
      profile,
      externalAiEnabled: false,
      adapters: new Map(),
    });
    expect(outcome.results[0]?.value).toBe('Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.');
  });

  it('remove o rótulo do campo do início do valor (regex sem capture group)', async () => {
    const profile = makeProfile({
      fields: [{
        key: 'status',
        label: 'Status',
        required: false,
        type: 'string',
        methods: [{ type: 'regex', pattern: 'Status:.*', flags: 'i' }],
      }],
    });
    const outcome = await runExtraction(context(profile));
    expect(outcome.results[0]?.value).toBe('aberto');
  });

  it('não remove rótulo quando o valor não começa com ele, nem esvazia o valor', () => {
    expect(stripLabelPrefix('Motivo', 'Falha de rede no concentrador')).toBe('Falha de rede no concentrador');
    expect(stripLabelPrefix('Motivo', 'Motivo - falha de rede')).toBe('falha de rede');
    expect(stripLabelPrefix('Motivo', 'Motivo')).toBe('Motivo');
    expect(stripLabelPrefix('Motivo', '  Motivo: queda de energia ')).toBe('queda de energia');
  });
});
