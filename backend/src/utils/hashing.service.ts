import crypto from 'crypto'

export class HasherService {
  /**
   * Calculate a deterministic SHA-256 hash from exact byte buffer.
   *
   * @param buffer Byte buffer of the uploaded file
   * @returns Hex-encoded SHA-256 hash string (lowercase)
   */
  public static hashBuffer(buffer: Buffer): string {
    if (!buffer || buffer.length === 0) {
      throw new Error('Cannot hash empty or null buffer')
    }
    return crypto.createHash('sha256').update(buffer).digest('hex').toLowerCase()
  }

  /**
   * Verify whether a candidate buffer produces the expected target hash.
   *
   * @param buffer Byte buffer to evaluate
   * @param expectedHash Target hex SHA-256 hash
   * @returns True if hashes match exactly
   */
  public static verifyHash(buffer: Buffer, expectedHash: string): boolean {
    const calculated = this.hashBuffer(buffer)
    return calculated === expectedHash.toLowerCase()
  }
}
