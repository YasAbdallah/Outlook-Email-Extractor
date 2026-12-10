import { GRAPH_API_BASE, GRAPH_PAGE_SIZE } from '@/shared/constants';
import { slug } from '@/shared/utils/slug';

/** Respostas mínimas usadas da API Graph (só campos declarados aqui são lidos). */
export interface GraphFolder {
  id: string;
  displayName: string;
  parentFolderId?: string | null;
}

export interface GraphMessage {
  id: string;
  conversationId?: string;
  subject?: string | null;
  body?: { content?: string; contentType?: string };
  from?: { emailAddress?: { name?: string | null; address?: string | null } };
  receivedDateTime?: string;
  isRead?: boolean;
}

interface CollectionResponse<T> {
  value?: T[];
  '@odata.nextLink'?: string;
}

async function graphGet<T>(accessToken: string, url: string): Promise<CollectionResponse<T>> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (response.status === 401) throw new Error('graph-unauthorized');
  if (!response.ok) throw new Error(`Graph API ${response.status}`);
  return (await response.json()) as CollectionResponse<T>;
}

/** Lista todas as pastas (nível superior + um nível de subpastas), seguindo a paginação. */
export async function listGraphFolders(accessToken: string): Promise<GraphFolder[]> {
  const folders: GraphFolder[] = [];
  let url: string | null = `${GRAPH_API_BASE}/me/mailFolders?$top=100`;
  while (url) {
    const page: CollectionResponse<GraphFolder> = await graphGet<GraphFolder>(accessToken, url);
    folders.push(...(page.value ?? []));
    url = page['@odata.nextLink'] ?? null;
  }
  for (const folder of [...folders]) {
    let childUrl: string | null = `${GRAPH_API_BASE}/me/mailFolders/${folder.id}/childFolders?$top=100`;
    while (childUrl) {
      const childPage: CollectionResponse<GraphFolder> = await graphGet<GraphFolder>(accessToken, childUrl);
      folders.push(...(childPage.value ?? []));
      childUrl = childPage['@odata.nextLink'] ?? null;
    }
  }
  return folders;
}

/** Resolve a pasta Graph cujo nome normalizado corresponde à chave da regra. */
export function matchGraphFolder(folders: readonly GraphFolder[], folderKey: string): GraphFolder | undefined {
  const target = slug(folderKey);
  return folders.find((folder) => slug(folder.displayName) === target);
}

export interface GraphMessagesPage {
  messages: GraphMessage[];
  nextUrl: string | null;
}

/** Uma página de mensagens da pasta, com corpo incluído ($select=body). */
export function messagesUrl(folderId: string, unreadOnly: boolean): string {
  const params = new URLSearchParams({
    $select: 'id,conversationId,subject,body,from,receivedDateTime,isRead',
    $orderby: 'receivedDateTime desc',
    $top: String(GRAPH_PAGE_SIZE),
  });
  if (unreadOnly) params.set('$filter', 'isRead eq false');
  return `${GRAPH_API_BASE}/me/mailFolders/${folderId}/messages?${params.toString()}`;
}

export async function fetchGraphMessagesPage(accessToken: string, url: string): Promise<GraphMessagesPage> {
  const page = await graphGet<GraphMessage>(accessToken, url);
  return { messages: page.value ?? [], nextUrl: page['@odata.nextLink'] ?? null };
}

/**
 * Converte o corpo HTML do Graph em texto simples (o pipeline de extração
 * espera texto). Service workers não têm DOMParser: conversão por regex,
 * preservando quebras de blocos (<p>, <br>, <tr>, <div>) e decodificando
 * entidades comuns.
 */
export function htmlToText(html: string): string {
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  // Quebras de bloco preservam a estrutura que os métodos de extração leem.
  text = text
    .replace(/<(br|\/p|\/div|\/tr|\/h[1-6]|\/li)\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const entities: Record<string, string> = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
  };
  text = text
    .replace(/&(nbsp|amp|lt|gt|quot|#39|apos);/g, (match) => entities[match] ?? match)
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)));
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
