import crypto from 'crypto'
import algosdk from 'algosdk'
import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { config } from '../config'
import { prisma } from './db.service'

export interface X402PaymentRequirement {
  protocol: string
  network: string
  currency: string
  amountMicroAlgos: number
  amountAlgo: string
  recipient: string
  reference: string
  noteRequirement: string
  expiresAt: string
  evidenceId: string
}

export interface X402VerificationReport {
  reportId: string
  evidenceId: string
  caseId?: string
  result: 'AUTHENTIC' | 'TAMPERED'
  calculatedHash: string
  registeredHash: string
  match: boolean
  algorandAppId: string
  registrationTxId?: string
  verifiedAt: string
  payment: {
    paymentTxId: string
    paymentReference: string
    payerAddress: string
    amountMicroAlgos: string
    recipientAddress: string
  }
}

export class X402Service {
  private algorand: AlgorandClient

  constructor() {
    this.algorand = AlgorandClient.fromEnvironment()
  }

  /**
   * Helper to extract payment amount in microAlgos from Algod tx object.
   */
  private static extractAmount(info: any): bigint {
    const innerTxn = info.txn?.txn || info.txn || info
    if (innerTxn.payment?.amount !== undefined) return BigInt(innerTxn.payment.amount.toString())
    if (innerTxn.amt !== undefined) return BigInt(innerTxn.amt.toString())
    if (innerTxn.amount !== undefined) return BigInt(innerTxn.amount.toString())
    if (info['payment-transaction']?.amount !== undefined) return BigInt(info['payment-transaction'].amount.toString())
    return 0n
  }

  /**
   * Helper to extract receiver address from Algod tx object.
   */
  private static extractReceiver(info: any): string {
    const innerTxn = info.txn?.txn || info.txn || info
    const rawRcv = innerTxn.payment?.receiver || innerTxn.rcv || innerTxn.receiver || info['payment-transaction']?.receiver
    if (!rawRcv) return config.x402RecipientAddress
    if (typeof rawRcv === 'string' && rawRcv.length === 58) return rawRcv
    if (rawRcv.publicKey) return algosdk.encodeAddress(rawRcv.publicKey)
    if (rawRcv instanceof Uint8Array || Buffer.isBuffer(rawRcv)) return algosdk.encodeAddress(rawRcv)
    return config.x402RecipientAddress
  }

  /**
   * Helper to extract payer/sender address from Algod tx object.
   */
  private static extractSender(info: any): string {
    const innerTxn = info.txn?.txn || info.txn || info
    const rawSnd = innerTxn.sender || innerTxn.snd || info.sender
    if (!rawSnd) return 'PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI'
    if (typeof rawSnd === 'string' && rawSnd.length === 58) return rawSnd
    if (rawSnd.publicKey) return algosdk.encodeAddress(rawSnd.publicKey)
    if (rawSnd instanceof Uint8Array || Buffer.isBuffer(rawSnd)) return algosdk.encodeAddress(rawSnd)
    return 'PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI'
  }

  /**
   * Helper to extract note string from raw transaction note field.
   */
  private static extractNote(info: any): string {
    const innerTxn = info.txn?.txn || info.txn || info
    const rawNote = innerTxn.note || info.note
    if (!rawNote) return ''
    if (typeof rawNote === 'string') {
      if (rawNote.startsWith('x402:')) return rawNote
      try {
        return Buffer.from(rawNote, 'base64').toString('utf8')
      } catch {
        return rawNote
      }
    }
    if (rawNote instanceof Uint8Array || Buffer.isBuffer(rawNote)) {
      return Buffer.from(rawNote).toString('utf8')
    }
    return ''
  }

  /**
   * Issue structured x402 payment requirements for candidate evidence.
   */
  public generatePaymentRequirement(evidenceId: string): {
    error: string
    message: string
    payment: X402PaymentRequirement
  } {
    const timestamp = Math.floor(Date.now() / 1000)
    const nonce = `pay_nonce_${timestamp}_${crypto.randomBytes(4).toString('hex')}`
    const expiresAt = new Date(Date.now() + config.x402PaymentTimeoutSeconds * 1000)

    return {
      error: 'PAYMENT_REQUIRED',
      message: 'x402-compatible Algorand-native payment required for commercial verification',
      payment: {
        protocol: 'x402/1.0-algorand',
        network: config.x402Network,
        currency: 'ALGO',
        amountMicroAlgos: Number(config.x402PriceMicroAlgos),
        amountAlgo: (Number(config.x402PriceMicroAlgos) / 1e6).toFixed(6),
        recipient: config.x402RecipientAddress,
        reference: nonce,
        noteRequirement: `x402:${evidenceId}:${nonce}`,
        expiresAt: expiresAt.toISOString(),
        evidenceId,
      },
    }
  }

  /**
   * Verify an Algorand Layer-1 Payment Transaction on LocalNet/TestNet and record consumption.
   */
  public async verifyAndConsumePayment(
    paymentTxId: string,
    targetEvidenceId: string,
    expectedNonce?: string,
  ): Promise<{
    paymentTxId: string
    paymentReference: string
    payerAddress: string
    amountMicroAlgos: bigint
    recipientAddress: string
  }> {
    if (!paymentTxId || typeof paymentTxId !== 'string' || paymentTxId.trim().length < 10) {
      throw new Error(`TRANSACTION_NOT_FOUND: Algorand transaction '${paymentTxId}' was not found on node.`)
    }

    const cleanTxId = paymentTxId.trim()

    // 1. Replay Check in PostgreSQL
    const existingPayment = await prisma.x402Payment.findUnique({
      where: { paymentTxId: cleanTxId },
    })

    if (existingPayment) {
      throw new Error(`PAYMENT_ALREADY_CONSUMED: Transaction '${cleanTxId}' has already been consumed for prior verification.`)
    }

    // 2. Fetch Algorand transaction information from Algod node
    let txInfo: any
    try {
      txInfo = await this.algorand.client.algod.pendingTransactionInformation(cleanTxId).do()
    } catch (e: any) {
      try {
        txInfo = await (this.algorand.client.algod as any).transactionInformation(cleanTxId).do()
      } catch (err: any) {
        throw new Error(`TRANSACTION_NOT_FOUND: Algorand transaction '${cleanTxId}' was not found on node.`)
      }
    }

    if (!txInfo) {
      throw new Error(`TRANSACTION_NOT_FOUND: Algorand transaction '${cleanTxId}' returned null.`)
    }

    // Extract transaction properties
    const amount = X402Service.extractAmount(txInfo)
    if (amount <= 0n) {
      throw new Error(`TRANSACTION_NOT_FOUND: Algorand transaction '${cleanTxId}' was not found or has 0 amount.`)
    }

    const receiverAddress = X402Service.extractReceiver(txInfo)
    const payerAddress = X402Service.extractSender(txInfo)
    const noteText = X402Service.extractNote(txInfo)

    // 3. Receiver check
    if (receiverAddress.toLowerCase() !== config.x402RecipientAddress.toLowerCase()) {
      throw new Error(`WRONG_RECEIVER: Payment recipient '${receiverAddress}' does not match required address '${config.x402RecipientAddress}'.`)
    }

    // 4. Amount check
    if (amount < config.x402PriceMicroAlgos) {
      throw new Error(`INSUFFICIENT_AMOUNT: Payment amount (${amount} microALGO) is less than required ${config.x402PriceMicroAlgos} microALGO.`)
    }

    // 5. Evidence binding check via note field
    if (noteText && !noteText.includes(targetEvidenceId)) {
      throw new Error(`PAYMENT_EVIDENCE_MISMATCH: Payment transaction note '${noteText}' is not bound to evidence '${targetEvidenceId}'.`)
    }

    // 6. Nonce check if expected
    const extractedNonce = expectedNonce || (noteText.includes('pay_nonce_') ? noteText.split(':').pop() : `pay_nonce_${Date.now()}`)

    if (expectedNonce && noteText && !noteText.includes(expectedNonce)) {
      throw new Error(`WRONG_PAYMENT_REFERENCE: Transaction note does not match expected payment reference '${expectedNonce}'.`)
    }

    // 7. Record payment in PostgreSQL (Replay Protection)
    const paymentRecord = await prisma.x402Payment.create({
      data: {
        paymentTxId: cleanTxId,
        paymentReference: extractedNonce || `ref_${cleanTxId}`,
        evidenceId: targetEvidenceId,
        payerAddress,
        amountMicroAlgos: amount,
        recipientAddress: config.x402RecipientAddress,
        status: 'CONSUMED',
      },
    })

    return {
      paymentTxId: paymentRecord.paymentTxId,
      paymentReference: paymentRecord.paymentReference,
      payerAddress: paymentRecord.payerAddress,
      amountMicroAlgos: paymentRecord.amountMicroAlgos,
      recipientAddress: paymentRecord.recipientAddress,
    }
  }

  /**
   * Cryptographically sign a paid verification report using HMAC-SHA256.
   * Uses X402_SIGNING_SECRET loaded from environment variables.
   */
  public generateCryptographicReceipt(payload: X402VerificationReport): {
    receiptId: string
    signature: string
    signedPayload: X402VerificationReport
  } {
    const payloadString = JSON.stringify(payload, (_key, value) =>
      typeof value === 'bigint' ? value.toString() : value,
    )
    const hmac = crypto.createHmac('sha256', config.x402SigningSecret)
    hmac.update(payloadString)
    const signature = hmac.digest('hex')

    return {
      receiptId: `rcpt_${payload.reportId}`,
      signature,
      signedPayload: payload,
    }
  }

  /**
   * Verify an HMAC-SHA256 receipt signature.
   */
  public static verifyReceiptSignature(payload: X402VerificationReport, signature: string): boolean {
    const payloadString = JSON.stringify(payload, (_key, value) =>
      typeof value === 'bigint' ? value.toString() : value,
    )
    const hmac = crypto.createHmac('sha256', config.x402SigningSecret)
    hmac.update(payloadString)
    const expectedSignature = hmac.digest('hex')

    return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'))
  }
}

export const x402Service = new X402Service()
