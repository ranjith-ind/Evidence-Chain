import { AlgorandClient, algos } from '@algorandfoundation/algokit-utils'
import { config } from '../config'
import { EvidenceRegistryFactory } from '../../../smart_contracts/artifacts/evidence_registry/EvidenceRegistryClient'

export class EvidenceRegistryService {
  private algorand: AlgorandClient
  private appId: bigint

  constructor() {
    this.algorand = AlgorandClient.fromEnvironment()
    this.appId = BigInt(config.evidenceRegistryAppId || '1027')
  }

  public static getEvBox(id: string): Uint8Array {
    return new Uint8Array(Buffer.concat([Buffer.from('ev:'), Buffer.from(id)]))
  }

  public static getCcBox(id: string): Uint8Array {
    return new Uint8Array(Buffer.concat([Buffer.from('cc:'), Buffer.from(id)]))
  }

  public static getChBox(id: string, index: number | bigint): Uint8Array {
    return new Uint8Array(
      Buffer.concat([Buffer.from('ch:'), Buffer.from(id), Buffer.from(`:${index.toString()}`)]),
    )
  }

  private async getClient(senderAddress?: string) {
    const deployer = await this.algorand.account.fromEnvironment('DEPLOYER')
    const activeSender = senderAddress || deployer.addr.toString()

    const factory = this.algorand.client.getTypedAppFactory(EvidenceRegistryFactory, {
      defaultSender: activeSender,
    })

    return factory.getAppClientById({
      appId: this.appId,
      defaultSender: activeSender,
    })
  }

  public async getEvidence(evidenceId: string) {
    const client = await this.getClient()
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)

    const res = await client.send.getEvidence({
      args: { evidenceId },
      boxReferences: [boxEv],
    })

    return res.return
  }

  public async verifyEvidence(evidenceId: string, providedHash: string): Promise<boolean> {
    const client = await this.getClient()
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)

    const res = await client.send.verifyEvidence({
      args: { evidenceId, providedHash },
      boxReferences: [boxEv],
    })

    return res.return ?? false
  }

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

  public async getCustodyEntry(evidenceId: string, index: bigint) {
    const client = await this.getClient()
    const boxCh = EvidenceRegistryService.getChBox(evidenceId, index)

    const res = await client.send.getCustodyEntry({
      args: { evidenceId, index },
      boxReferences: [boxCh],
    })

    return res.return
  }

  public async registerEvidence(
    evidenceId: string,
    caseId: string,
    evidenceHash: string,
    ipfsCid: string,
  ): Promise<{ txId: string; appId: bigint }> {
    const deployer = await this.algorand.account.fromEnvironment('DEPLOYER')
    try {
      const dispenser = await this.algorand.account.localNetDispenser()
      await this.algorand.send.payment({
        sender: dispenser.addr,
        receiver: 'F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ',
        amount: algos(50),
      })
    } catch {}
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

export const evidenceRegistryService = new EvidenceRegistryService()
