import type { AuditService } from '@/audit/audit-service';
import type { DetectEmailsUseCase, DetectionSummary } from '@/core/use-cases/detect-email';
import { getValidAccessToken } from '@/graph/auth';
import {
  fetchGraphMessagesPage,
  htmlToText,
  listGraphFolders,
  matchGraphFolder,
  messagesUrl,
  type GraphFolder,
  type GraphMessage,
} from '@/graph/client';
import type { Repositories } from '@/persistence/repositories';
import { GRAPH_MAX_PAGES } from '@/shared/constants';
import type { DetectedEmailCandidate, MonitoringRule } from '@/shared/types';
import { slug } from '@/shared/utils/slug';

export interface GraphSweepOptions {
  /** Varre apenas esta pasta (slug). Ausente = todas as pastas cobertas por regras. */
  folderKey?: string;
}

export interface GraphSweepResult {
  folders: number;
  fetched: number;
  summary: DetectionSummary[];
  skipped?: string;
}

/**
 * Varredura em massa via Microsoft Graph: lista + corpos em lote, sem abrir
 * mensagens e sem alterar o estado de leitura. O escopo temporal vem das
 * regras que cobrem a pasta — `accessibleHistory` baixa o acervo completo;
 * `futureOnly` baixa apenas as NÃO LIDAS ($filter=isRead eq false). Os
 * candidatos entram no pipeline normal (regras, perfis, deduplicação).
 */
export class GraphSweepUseCase {
  private rules: MonitoringRule[] = [];

  constructor(
    private readonly repos: Repositories,
    private readonly audit: AuditService,
    private readonly detect: DetectEmailsUseCase,
  ) {}

  async execute(options: GraphSweepOptions = {}): Promise<GraphSweepResult> {
    const settings = await this.repos.settings.get();
    if (!settings.graphEnabled || !settings.graphClientId.trim()) {
      return { folders: 0, fetched: 0, summary: [], skipped: 'graph-disabled' };
    }
    this.rules = await this.repos.rules.list();

    const accessToken = await getValidAccessToken(this.repos);
    const folders = await listGraphFolders(accessToken);

    const targets = options.folderKey ? [options.folderKey] : this.coveredFolderKeys(folders);
    if (targets.length === 0) return { folders: 0, fetched: 0, summary: [], skipped: 'no-covered-folder' };

    const results: DetectionSummary[] = [];
    let fetched = 0;
    let foldersSwept = 0;

    for (const folderKey of targets) {
      const unreadOnly = this.isUnreadOnly(folderKey);
      const folder = matchGraphFolder(folders, folderKey);
      if (!folder) continue;
      const { summary, count } = await this.sweepFolder(accessToken, folder, unreadOnly);
      fetched += count;
      results.push(summary);
      foldersSwept += 1;
    }

    await this.audit.record({
      entityType: 'email',
      entityId: targets.join(',').slice(0, 100),
      eventType: 'graph-sweep-completed',
      details: { folders: foldersSwept, fetched },
      correlationId: new Date().toISOString(),
    });

    return { folders: foldersSwept, fetched, summary: results };
  }

  /** Pastas cobertas por regras ativas (chaves explícitas; regra sem pasta = todas). */
  private coveredFolderKeys(folders: readonly GraphFolder[]): string[] {
    const active = this.rules.filter((rule) => rule.enabled);
    const explicit = new Set<string>();
    let coversAll = false;
    for (const rule of active) {
      if (rule.folderKeys.length === 0) {
        coversAll = true;
        continue;
      }
      for (const key of rule.folderKeys) explicit.add(slug(key));
    }
    if (coversAll) {
      // Regra valendo para todas as pastas: todas as pastas da caixa entram.
      for (const folder of folders) explicit.add(slug(folder.displayName));
    }
    return [...explicit];
  }

  /** Escopo temporal da pasta: acessível-histórico em qualquer regra cobrindo = acervo completo. */
  private isUnreadOnly(folderKey: string): boolean {
    return !this.rules.some(
      (rule) =>
        rule.enabled &&
        rule.historyMode === 'accessibleHistory' &&
        (rule.folderKeys.length === 0 || rule.folderKeys.some((key) => slug(key) === slug(folderKey))),
    );
  }

  private async sweepFolder(
    accessToken: string,
    folder: GraphFolder,
    unreadOnly: boolean,
  ): Promise<{ summary: DetectionSummary; count: number }> {
    const candidates: DetectedEmailCandidate[] = [];
    let url: string | null = messagesUrl(folder.id, unreadOnly);
    let pages = 0;
    while (url && pages < GRAPH_MAX_PAGES) {
      const page = await fetchGraphMessagesPage(accessToken, url);
      for (const message of page.messages) {
        const candidate = this.toCandidate(message, folder);
        if (candidate) candidates.push(candidate);
      }
      url = page.nextUrl;
      pages += 1;
    }

    const correlationId = new Date().toISOString();
    const summary = await this.detect.execute({
      candidates,
      folderKey: slug(folder.displayName),
      folderName: folder.displayName,
      pageUrl: 'https://graph.microsoft.com/v1.0',
      correlationId,
    });
    return { summary, count: candidates.length };
  }

  private toCandidate(message: GraphMessage, folder: GraphFolder): DetectedEmailCandidate | null {
    const bodyText = htmlToText(message.body?.content ?? '');
    const address = message.from?.emailAddress?.address ?? null;
    const name = message.from?.emailAddress?.name ?? null;
    const received = message.receivedDateTime ?? null;
    return {
      sourceMessageId: message.id,
      identityKey: `graph:${message.id}`,
      identityConfidence: 'strong',
      folderKey: slug(folder.displayName),
      folderName: folder.displayName,
      sender: { name, address },
      recipients: [],
      subject: message.subject ?? null,
      sentAt: received,
      receivedAt: received,
      bodyText: bodyText || null,
      detectedAt: new Date().toISOString(),
      attributes: { isRead: message.isRead === true ? 'true' : 'false' },
    };
  }
}
