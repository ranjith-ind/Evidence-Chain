/**
 * Temporary Phase-4 in-memory development store for prepared evidence items.
 *
 * NOTE: This store is strictly non-persistent for Phase 4 development and testing.
 * It will be replaced by a persistent database (PostgreSQL/MongoDB) in Phase 5.
 */

export interface PreparedEvidenceRecord {
  evidenceId: string
  caseId: string
  sha256Hash: string
  ipfsCid: string
  fileName: string
  fileSize: number
  mimeType: string
  status: 'PREPARED' | 'REGISTERED'
  createdAt: number
}

export class PreparedEvidenceStore {
  private static store: Map<string, PreparedEvidenceRecord> = new Map()

  /**
   * Save a newly prepared evidence item.
   */
  public static savePrepared(record: PreparedEvidenceRecord): void {
    this.store.set(record.evidenceId, { ...record })
  }

  /**
   * Retrieve a prepared evidence record by ID.
   */
  public static getPrepared(evidenceId: string): PreparedEvidenceRecord | undefined {
    const record = this.store.get(evidenceId)
    return record ? { ...record } : undefined
  }

  /**
   * Update evidence status to REGISTERED after successful on-chain registration.
   */
  public static markRegistered(evidenceId: string): boolean {
    const record = this.store.get(evidenceId)
    if (!record) return false
    record.status = 'REGISTERED'
    this.store.set(evidenceId, record)
    return true
  }

  /**
   * Clear all records (utility for testing).
   */
  public static clear(): void {
    this.store.clear()
  }
}
