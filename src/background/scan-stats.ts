import type { ScanDiagnostics } from '@/shared/types';

export interface LastScanStats extends ScanDiagnostics {
  folderKey: string;
  folderName: string | null;
  candidates: number;
}

export interface LastSweepStats {
  folderKey: string;
  opened: number;
  skipped: number;
  startedAt: string;
  finishedAt: string;
}

let lastScan: LastScanStats | undefined;
let lastSweep: LastSweepStats | undefined;
let sweepExtractedCount = 0;

/** Estado volátil do service worker: apenas diagnóstico, sem conteúdo de e-mail. */
export function setLastScan(stats: LastScanStats): void {
  lastScan = stats;
}

export function getLastScan(): LastScanStats | undefined {
  return lastScan;
}

export function setLastSweep(stats: LastSweepStats): void {
  lastSweep = stats;
}

export function getLastSweep(): LastSweepStats | undefined {
  return lastSweep;
}

/** Contador de e-mails extraídos durante a varredura em execução. */
export function resetSweepExtracted(): void {
  sweepExtractedCount = 0;
}

export function addSweepExtracted(count: number): void {
  sweepExtractedCount += count;
}

export function getSweepExtracted(): number {
  return sweepExtractedCount;
}
