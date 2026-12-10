/**
 * Log de metadados apenas. Nunca registrar corpo, assunto ou remetente de e-mail.
 * Em produção o log é silencioso por padrão (RNF-001 / SECURITY.md §5).
 */
export interface LogMetadata {
  correlationId?: string;
  event: string;
  [key: string]: string | number | boolean | undefined;
}

export function logMetadata(metadata: LogMetadata): void {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') {
    // Mantém a saída de testes limpa; a auditoria persistente é a fonte de verdade.
    void metadata;
  }
}
