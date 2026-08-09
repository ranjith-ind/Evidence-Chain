import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { EvidenceRegistryFactory } from '../../../smart_contracts/artifacts/evidence_registry/EvidenceRegistryClient'
import { config } from '../config'

export class EvidenceRegistryService {
  private algorand: AlgorandClient
  private appId: bigint

  constructor() {
    this.algorand = AlgorandClient.fromEnvironment()
    this.appId = config.evidenceRegistryAppId
  }

  /**
   * Helper to build method-specific box references.
   */
  private static getEvBox(id: string): Uint8Array {
    return new Uint8Array(Buffer.concat([Buffer.from('ev:'), Buffer.from(id)]))
  }

  private static getCcBox(id: string): Uint8Array {
    return new Uint8Array(Buffer.concat([Buffer.from('cc:'), Buffer.from(id)]))
  }

  private static getChBox(id: string, index: number | bigint): Uint8Array {
    return new Uint8Array(
      Buffer.concat([Buffer.from('ch:'), Buffer.from(id), Buffer.from(`:${index.toString()}`)]),
    )
  }

  /**
   * Acquire client instance.
   * Always configures defaultSender address so AlgoKit transaction composer can build simulate calls for read-only methods.
   * Read-only methods do NOT require a transaction signer.
   */
  private async getClient(senderAddress?: string) {
    const deployer = await this.algorand.account.fromEnvironment('DEPLOYER')
    const activeSender = senderAddress || deployer.addr.toString()

    const factory = this.algorand.client.getTypedAppFactory(EvidenceRegistryFactory, {
      defaultSender: activeSender,
    })

    return factory.getAppClientById({
      appId: this.appId,
      defaultSender: activeSender,
      defaultSigner: senderAddress ? deployer.signer : undefined,
    })
  }

  /**
   * Read evidence record from Algorand (READ-ONLY, NO SIGNER REQUIRED).
   * Box References: ev:<evidenceId> ONLY.
   */
  public async getEvidence(evidenceId: string) {
    const client = await this.getClient()
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)

    const res = await client.send.getEvidence({
      args: { evidenceId },
      boxReferences: [boxEv],
    })

    return res.return
  }

  /**
   * Read-only hash verification against stored on-chain hash (READ-ONLY, NO SIGNER REQUIRED).
   * Box References: ev:<evidenceId> ONLY.
   */
  public async verifyEvidence(evidenceId: string, providedHash: string): Promise<boolean> {
    const client = await this.getClient()
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)

    const res = await client.send.verifyEvidence({
      args: { evidenceId, providedHash },
      boxReferences: [boxEv],
    })

    return res.return ?? false
  }

  /**
   * Get custody transitions count (READ-ONLY, NO SIGNER REQUIRED).
   * Box References: ev:<evidenceId>, cc:<evidenceId>.
   */
  public async getCustodyCount(evidenceId: string): Promise<bigint> {
    const client = await this.getClient()
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)
    const boxCc = EvidenceRegistryService.getCcBox(evidenceId)

    const res = await client.send.getCustodyCount({
      args: { evidenceId },
      boxReferences: [boxEv, boxCc],
    })

    return res.return ?? 0n
  }

  /**
   * Get specific custody transition entry (READ-ONLY, NO SIGNER REQUIRED).
   * Box References: ch:<evidenceId>:<index> ONLY.
   */
  public async getCustodyEntry(evidenceId: string, index: bigint) {
    const client = await this.getClient()
    const boxCh = EvidenceRegistryService.getChBox(evidenceId, index)

    const res = await client.send.getCustodyEntry({
      args: { evidenceId, index },
      boxReferences: [boxCh],
    })

    return res.return
  }

  /**
   * Register a new evidence record on-chain (WRITE OPERATION, REQUIRES SIGNER).
   * Box References: ev:<evidenceId>, cc:<evidenceId>, ch:<evidenceId>:0.
   */
  public async registerEvidence(
    evidenceId: string,
    caseId: string,
    evidenceHash: string,
    ipfsCid: string,
  ): Promise<{ txId: string; appId: bigint }> {
    const deployer = await this.algorand.account.fromEnvironment('DEPLOYER')
    const client = await this.getClient(deployer.addr.toString())

    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)
    const boxCc = EvidenceRegistryService.getCcBox(evidenceId)
    const boxCh0 = EvidenceRegistryService.getChBox(evidenceId, 0)

    const res = await client.send.registerEvidence({
      args: {
        evidenceId,
        caseId,
        evidenceHash,
        ipfsCid,
      },
      boxReferences: [boxEv, boxCc, boxCh0],
    })

    return {
      txId: res.transaction.txID(),
      appId: this.appId,
    }
  }

  /**
   * Transfer custody of evidence (WRITE OPERATION, REQUIRES SIGNER).
   * Box References: ev:<evidenceId>, cc:<evidenceId>, ch:<evidenceId>:<nextIndex>.
   */
  public async transferCustody(
    evidenceId: string,
    newCustodian: string,
    actionReason: string,
    currentCount: bigint,
    senderAddress?: string,
  ): Promise<{ txId: string }> {
    const defaultSender = senderAddress
      ? senderAddress
      : (await this.algorand.account.fromEnvironment('DEPLOYER')).addr.toString()

    const client = await this.getClient(defaultSender)

    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)
    const boxCc = EvidenceRegistryService.getCcBox(evidenceId)
    const boxChNext = EvidenceRegistryService.getChBox(evidenceId, currentCount)

    const res = await client.send.transferCustody({
      args: {
        evidenceId,
        newCustodian,
        actionReason,
      },
      boxReferences: [boxEv, boxCc, boxChNext],
    })

    return {
      txId: res.transaction.txID(),
    }
  }

  /**
   * Retrieve complete chain of custody timeline from Algorand smart contract box storage.
   */
  public async getCustodyHistory(evidenceId: string) {
    const count = await this.getCustodyCount(evidenceId)
    const entries = []

    for (let i = 0n; i < count; i++) {
      const entry = await this.getCustodyEntry(evidenceId, i)
      if (entry) {
        entries.push({
          index: i.toString(),
          evidenceId: entry.evidenceId,
          fromCustodian: entry.fromCustodian,
          toCustodian: entry.toCustodian,
          timestamp: entry.timestamp.toString(),
          actionReason: entry.actionReason,
        })
      }
    }

    return entries
  }
}
