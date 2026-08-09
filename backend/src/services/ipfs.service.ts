import crypto from 'crypto'
import { config } from '../config'

export interface IIpfsService {
  uploadEvidence(buffer: Buffer, metadata?: Record<string, any>): Promise<string>
  getEvidence?(cid: string): Promise<Buffer>
}

/**
 * MockIpfsService: Strictly used for unit testing and offline development.
 * Generates deterministic, valid IPFS v1 format CID representation and stores in-memory.
 */
export class MockIpfsService implements IIpfsService {
  private memoryStore: Map<string, Buffer> = new Map()

  public async uploadEvidence(buffer: Buffer, metadata?: Record<string, any>): Promise<string> {
    if (!buffer || buffer.length === 0) {
      throw new Error('IPFS upload failed: Empty file buffer')
    }
    // Generate deterministic sha256-based mock CID v1 string
    const hash = crypto.createHash('sha256').update(buffer).digest('hex')
    const cid = `bafybei${hash.substring(0, 40)}`
    this.memoryStore.set(cid, buffer)
    return cid
  }

  public async getEvidence(cid: string): Promise<Buffer> {
    const data = this.memoryStore.get(cid)
    if (!data) {
      throw new Error(`Mock IPFS CID not found: ${cid}`)
    }
    return data
  }
}

/**
 * PinataIpfsService: Production IPFS integration via Pinata REST API.
 */
export class PinataIpfsService implements IIpfsService {
  private jwt: string

  constructor(jwt = config.pinataJwt) {
    this.jwt = jwt
  }

  public async uploadEvidence(buffer: Buffer, metadata?: Record<string, any>): Promise<string> {
    if (!this.jwt) {
      throw new Error('Pinata IPFS configuration error: PINATA_JWT is missing in environment')
    }

    const formData = new FormData()
    const blob = new Blob([new Uint8Array(buffer)], { type: 'application/octet-stream' })
    formData.append('file', blob, metadata?.fileName || 'evidence.bin')

    if (metadata) {
      formData.append(
        'pinataMetadata',
        JSON.stringify({
          name: metadata.fileName || 'evidencechain-upload',
          keyvalues: { caseId: metadata.caseId || 'UNKNOWN' },
        }),
      )
    }

    const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.jwt}`,
      },
      body: formData,
    })

    if (!res.ok) {
      const errorText = await res.text()
      throw new Error(`Pinata IPFS upload HTTP ${res.status}: ${errorText}`)
    }

    const json = (await res.json()) as { IpfsHash: string }
    return json.IpfsHash
  }
}

/**
 * KuboIpfsService: Production/Local IPFS node integration via Kubo REST API (`/api/v0/add`).
 */
export class KuboIpfsService implements IIpfsService {
  private apiUrl: string

  constructor(apiUrl = config.kuboApiUrl) {
    this.apiUrl = apiUrl
  }

  public async uploadEvidence(buffer: Buffer, metadata?: Record<string, any>): Promise<string> {
    const formData = new FormData()
    const blob = new Blob([new Uint8Array(buffer)], { type: 'application/octet-stream' })
    formData.append('file', blob, metadata?.fileName || 'evidence.bin')

    const res = await fetch(`${this.apiUrl}/add`, {
      method: 'POST',
      body: formData,
    })

    if (!res.ok) {
      const errorText = await res.text()
      throw new Error(`Kubo IPFS upload HTTP ${res.status}: ${errorText}`)
    }

    const json = (await res.json()) as { Hash: string }
    return json.Hash
  }
}

const singletonMockIpfsService = new MockIpfsService()

/**
 * Factory method to acquire configured IPFS service instance.
 */
export function getIpfsService(provider = config.ipfsProvider): IIpfsService {
  switch (provider) {
    case 'pinata':
      return new PinataIpfsService()
    case 'kubo':
      return new KuboIpfsService()
    case 'mock':
    default:
      return singletonMockIpfsService
  }
}
