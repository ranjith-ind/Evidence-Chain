import { Request, Response, NextFunction } from 'express'
import { HasherService } from '../utils/hashing.service'
import { x402Service, X402VerificationReport } from '../services/x402.service'
import { EvidenceRegistryService } from '../services/evidence-registry.service'
import { DatabaseEvidenceService } from '../services/database-evidence.service'
import { prisma } from '../services/db.service'

const evidenceRegistryService = new EvidenceRegistryService()
const databaseEvidenceService = new DatabaseEvidenceService()

export class X402Controller {
  /**
   * Commercial Paid Verification Endpoint (x402-compatible Algorand-native payment layer).
   * POST /api/x402/verify
   */
  public async verifyEvidencePaid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const evidenceId = (req.body.evidenceId as string) || (req.query.evidenceId as string)
      const paymentTxId =
        (req.headers['x-payment-proof'] as string) ||
        (req.body.paymentTxId as string) ||
        (req.query.paymentTxId as string)
      const paymentReference =
        (req.headers['x-payment-reference'] as string) ||
        (req.body.paymentReference as string) ||
        (req.query.paymentReference as string)

      // 1. Validation: evidenceId parameter required
      if (!evidenceId || typeof evidenceId !== 'string' || evidenceId.trim().length === 0) {
        res.status(400).json({ error: 'MISSING_EVIDENCE_ID', message: 'evidenceId parameter is required.' })
        return
      }

      const cleanEvidenceId = evidenceId.trim()

      // 2. Check if payment proof is provided
      if (!paymentTxId || paymentTxId.trim().length === 0) {
        const paymentRequirement = x402Service.generatePaymentRequirement(cleanEvidenceId)
        res.setHeader('X-Payment-Required', JSON.stringify(paymentRequirement.payment))
        res.status(402).json(paymentRequirement)
        return
      }

      // 3. Validation: Candidate file required for hash comparison
      if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
        res.status(400).json({ error: 'MISSING_CANDIDATE_FILE', message: 'Candidate evidence file is required for verification.' })
        return
      }

      // 4. Calculate SHA-256 digest of candidate file
      const candidateHash = HasherService.hashBuffer(req.file.buffer)

      // 5. Verify & Consume Algorand Layer-1 Payment Transaction
      const paymentInfo = await x402Service.verifyAndConsumePayment(
        paymentTxId.trim(),
        cleanEvidenceId,
        paymentReference ? paymentReference.trim() : undefined,
      )

      // 6. Fetch authoritative record from Algorand smart contract App #1027 box storage
      let onChainRecord: any
      try {
        onChainRecord = await evidenceRegistryService.getEvidence(cleanEvidenceId)
      } catch (err) {
        // Fallback to database record if smart contract lookups fail on LocalNet
        const dbRecord = await databaseEvidenceService.getEvidenceByEvidenceId(cleanEvidenceId)
        if (!dbRecord) {
          res.status(404).json({ error: 'EVIDENCE_NOT_FOUND', message: `Evidence '${cleanEvidenceId}' not found on blockchain or database.` })
          return
        }
        onChainRecord = {
          evidenceHash: dbRecord.sha256Hash,
          caseId: dbRecord.caseId,
          uploader: dbRecord.uploaderAddress,
        }
      }

      const registeredHash = onChainRecord.evidenceHash || onChainRecord[2] || 'N/A'
      const match = candidateHash.toLowerCase() === registeredHash.toLowerCase()
      const result: 'AUTHENTIC' | 'TAMPERED' = match ? 'AUTHENTIC' : 'TAMPERED'

      // 7. Persist verification record in PostgreSQL database
      const verificationRecord = await prisma.verificationRecord.create({
        data: {
          evidenceId: cleanEvidenceId,
          calculatedHash: candidateHash,
          registeredHash: registeredHash,
          result: result,
          verifierAddress: paymentInfo.payerAddress,
          requestSource: 'X402_COMMERCIAL_API',
          paymentTxId: paymentInfo.paymentTxId,
        },
      })

      // Link payment record to verification record
      await prisma.x402Payment.update({
        where: { paymentTxId: paymentInfo.paymentTxId },
        data: { verificationRecordId: verificationRecord.id },
      })

      // 8. Generate Cryptographic Report Payload
      const reportPayload: X402VerificationReport = {
        reportId: `rep_${Date.now()}_${verificationRecord.id.slice(0, 8)}`,
        evidenceId: cleanEvidenceId,
        caseId: onChainRecord.caseId || undefined,
        result,
        calculatedHash: candidateHash,
        registeredHash,
        match,
        algorandAppId: (process.env.EVIDENCE_REGISTRY_APP_ID || '1006'),
        registrationTxId: onChainRecord.registrationTxId || undefined,
        verifiedAt: verificationRecord.verifiedAt.toISOString(),
        payment: {
          paymentTxId: paymentInfo.paymentTxId,
          paymentReference: paymentInfo.paymentReference,
          payerAddress: paymentInfo.payerAddress,
          amountMicroAlgos: paymentInfo.amountMicroAlgos.toString(),
          recipientAddress: paymentInfo.recipientAddress,
        },
      }

      // 9. Sign Cryptographic Receipt (HMAC-SHA256)
      const receipt = x402Service.generateCryptographicReceipt(reportPayload)

      res.setHeader('X402-Receipt-Signature', receipt.signature)
      res.setHeader('X402-Receipt-Id', receipt.receiptId)

      res.status(200).json({
        success: true,
        report: reportPayload,
        receipt: {
          receiptId: receipt.receiptId,
          signature: receipt.signature,
          signingAlgorithm: 'HMAC-SHA256',
        },
      })
    } catch (err: any) {
      if (err.message?.startsWith('PAYMENT_ALREADY_CONSUMED')) {
        res.status(409).json({ error: 'PAYMENT_ALREADY_CONSUMED', message: err.message })
        return
      }
      if (err.message?.startsWith('TRANSACTION_NOT_FOUND')) {
        res.status(404).json({ error: 'TRANSACTION_NOT_FOUND', message: err.message })
        return
      }
      if (
        err.message?.startsWith('WRONG_RECEIVER') ||
        err.message?.startsWith('INSUFFICIENT_AMOUNT') ||
        err.message?.startsWith('PAYMENT_EVIDENCE_MISMATCH') ||
        err.message?.startsWith('WRONG_PAYMENT_REFERENCE')
      ) {
        res.status(400).json({ error: 'INVALID_PAYMENT', message: err.message })
        return
      }
      next(err)
    }
  }
}

export const x402Controller = new X402Controller()
