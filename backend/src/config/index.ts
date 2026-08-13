import dotenv from 'dotenv'

dotenv.config()

export interface AppConfig {
  port: number
  algodServer: string
  algodPort: number
  algodToken: string
  indexerServer: string
  indexerPort: number
  indexerToken: string
  evidenceRegistryAppId: bigint
  ipfsProvider: 'mock' | 'pinata' | 'kubo'
  pinataJwt: string
  pinataGateway: string
  kuboApiUrl: string
  kuboGatewayUrl: string
  maxFileSizeBytes: number
  x402PriceMicroAlgos: bigint
  x402RecipientAddress: string
  x402Network: string
  x402PaymentTimeoutSeconds: number
  x402SigningSecret: string
}

const getEnvNumber = (key: string, defaultValue: number): number => {
  const val = process.env[key]
  if (!val) return defaultValue
  const parsed = parseInt(val, 10)
  return isNaN(parsed) ? defaultValue : parsed
}

export const config: AppConfig = {
  port: getEnvNumber('PORT', 3000),
  algodServer: process.env.ALGOD_SERVER || 'http://localhost',
  algodPort: getEnvNumber('ALGOD_PORT', 4001),
  algodToken: process.env.ALGOD_TOKEN || 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  indexerServer: process.env.INDEXER_SERVER || 'http://localhost',
  indexerPort: getEnvNumber('INDEXER_PORT', 8980),
  indexerToken: process.env.INDEXER_TOKEN || 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  evidenceRegistryAppId: BigInt(process.env.EVIDENCE_REGISTRY_APP_ID || '1006'),
  ipfsProvider: (process.env.IPFS_PROVIDER as 'mock' | 'pinata' | 'kubo') || 'mock',
  pinataJwt: process.env.PINATA_JWT || '',
  pinataGateway: process.env.PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs/',
  kuboApiUrl: process.env.KUBO_API_URL || 'http://127.0.0.1:5001/api/v0',
  kuboGatewayUrl: process.env.KUBO_GATEWAY_URL || 'http://127.0.0.1:8080/ipfs/',
  maxFileSizeBytes: getEnvNumber('MAX_FILE_SIZE_BYTES', 10485760), // 10MB default
  x402PriceMicroAlgos: BigInt(process.env.X402_PRICE_MICROALGOS || '100000'), // 0.1 ALGO
  x402RecipientAddress:
    process.env.X402_RECIPIENT_ADDRESS || 'PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI',
  x402Network: process.env.X402_NETWORK || 'algorand-localnet',
  x402PaymentTimeoutSeconds: getEnvNumber('X402_PAYMENT_TIMEOUT_SECONDS', 600), // 10 minutes
  x402SigningSecret: process.env.X402_SIGNING_SECRET || 'dev_secret_x402_signing_key_2026',
}
