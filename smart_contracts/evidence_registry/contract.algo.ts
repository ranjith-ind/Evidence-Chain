import {
  Contract,
  BoxMap,
  arc4,
  uint64,
  Uint64,
  Txn,
  Global,
  assert,
  emit,
  clone,
} from '@algorandfoundation/algorand-typescript'

/**
 * ARC4 EvidenceRecord Struct representing on-chain evidence metadata and integrity anchors.
 */
export class EvidenceRecord extends arc4.Struct<{
  evidenceId: arc4.Str
  caseId: arc4.Str
  evidenceHash: arc4.Str
  ipfsCid: arc4.Str
  uploader: arc4.Address
  createdAt: arc4.Uint64
  status: arc4.Str
  currentCustodian: arc4.Address
}> {}

/**
 * ARC4 CustodyRecord Struct representing an append-only custody transition record.
 */
export class CustodyRecord extends arc4.Struct<{
  evidenceId: arc4.Str
  fromCustodian: arc4.Address
  toCustodian: arc4.Address
  timestamp: arc4.Uint64
  actionReason: arc4.Str
}> {}

/**
 * EvidenceRegistry Smart Contract
 * Blockchain-powered digital evidence protection and verification platform.
 */
export class EvidenceRegistry extends Contract {
  // Box Map Storage
  evidenceRecords = BoxMap<string, EvidenceRecord>({ keyPrefix: 'ev:' })
  custodyCounts = BoxMap<string, uint64>({ keyPrefix: 'cc:' })
  custodyRecords = BoxMap<string, CustodyRecord>({ keyPrefix: 'ch:' })

  /**
   * Register a new evidence record on-chain.
   *
   * @param evidenceId Unique evidence string identifier
   * @param caseId Legal / investigation case identifier
   * @param evidenceHash SHA-256 hash of original evidence file
   * @param ipfsCid IPFS content identifier for off-chain evidence storage
   */
  @arc4.abimethod()
  public registerEvidence(
    evidenceId: arc4.Str,
    caseId: arc4.Str,
    evidenceHash: arc4.Str,
    ipfsCid: arc4.Str,
  ): void {
    // 1. Validation checks
    assert(evidenceId.bytes.length > 2, 'evidenceId cannot be empty')
    assert(caseId.bytes.length > 2, 'caseId cannot be empty')
    assert(evidenceHash.bytes.length > 2, 'evidenceHash cannot be empty')
    assert(ipfsCid.bytes.length > 2, 'ipfsCid cannot be empty')

    const idStr = evidenceId.native
    assert(!this.evidenceRecords(idStr).exists, 'Evidence record already exists')

    const senderAddr = new arc4.Address(Txn.sender)
    const timestamp = new arc4.Uint64(Global.latestTimestamp)
    const initialStatus = new arc4.Str('REGISTERED')

    // 2. Construct EvidenceRecord
    const record = new EvidenceRecord({
      evidenceId: evidenceId,
      caseId: caseId,
      evidenceHash: evidenceHash,
      ipfsCid: ipfsCid,
      uploader: senderAddr,
      createdAt: timestamp,
      status: initialStatus,
      currentCustodian: senderAddr,
    })

    // 3. Store in Box Storage
    this.evidenceRecords(idStr).value = clone(record)

    // 4. Store initial custody record (index 0)
    const initialCustody = new CustodyRecord({
      evidenceId: evidenceId,
      fromCustodian: senderAddr,
      toCustodian: senderAddr,
      timestamp: timestamp,
      actionReason: new arc4.Str('INITIAL_REGISTRATION'),
    })

    this.custodyCounts(idStr).value = Uint64(1)
    const custodyKey = idStr + ':0'
    this.custodyRecords(custodyKey).value = clone(initialCustody)

    // 5. Emit ARC-28 event
    emit('EvidenceRegistered', evidenceId, caseId, evidenceHash, senderAddr)
  }

  /**
   * Retrieve a registered evidence record.
   *
   * @param evidenceId Evidence identifier to lookup
   */
  @arc4.abimethod({ readonly: true })
  public getEvidence(evidenceId: arc4.Str): EvidenceRecord {
    const idStr = evidenceId.native
    assert(this.evidenceRecords(idStr).exists, 'Evidence record does not exist')
    return clone(this.evidenceRecords(idStr).value)
  }

  /**
   * Verify whether a supplied hash matches the registered evidence hash.
   *
   * @param evidenceId Evidence identifier
   * @param providedHash Cryptographic hash to verify
   */
  @arc4.abimethod({ readonly: true })
  public verifyEvidence(evidenceId: arc4.Str, providedHash: arc4.Str): boolean {
    const idStr = evidenceId.native
    assert(this.evidenceRecords(idStr).exists, 'Evidence record does not exist')
    const record = clone(this.evidenceRecords(idStr).value)
    return record.evidenceHash.bytes === providedHash.bytes
  }

  /**
   * Transfer evidence custody to a new custodian.
   * Authorization Rule: Txn.sender MUST BE currentCustodian ONLY.
   *
   * @param evidenceId Evidence identifier
   * @param newCustodian Algorand address of new custodian
   * @param actionReason Reason for custody transfer
   */
  @arc4.abimethod()
  public transferCustody(
    evidenceId: arc4.Str,
    newCustodian: arc4.Address,
    actionReason: arc4.Str,
  ): void {
    const idStr = evidenceId.native
    assert(this.evidenceRecords(idStr).exists, 'Evidence record does not exist')

    const record = clone(this.evidenceRecords(idStr).value)
    const currentCustodianAddr = record.currentCustodian

    // STRICT AUTHORIZATION: Txn.sender MUST match currentCustodian ONLY
    assert(
      Txn.sender === currentCustodianAddr.native,
      'Unauthorized: Txn.sender is not current custodian',
    )
    assert(
      newCustodian.bytes !== currentCustodianAddr.bytes,
      'New custodian must be different from current custodian',
    )

    const senderAddr = new arc4.Address(Txn.sender)
    const timestamp = new arc4.Uint64(Global.latestTimestamp)
    const newStatus = new arc4.Str('CUSTODY_TRANSFERRED')

    // Update Evidence Record
    const updatedRecord = new EvidenceRecord({
      evidenceId: record.evidenceId,
      caseId: record.caseId,
      evidenceHash: record.evidenceHash,
      ipfsCid: record.ipfsCid,
      uploader: record.uploader,
      createdAt: record.createdAt,
      status: newStatus,
      currentCustodian: newCustodian,
    })

    this.evidenceRecords(idStr).value = clone(updatedRecord)

    // Append Custody History
    const currentCount = this.custodyCounts(idStr).value
    const custodyKey = idStr + ':' + currentCount.toString()

    const custodyEntry = new CustodyRecord({
      evidenceId: evidenceId,
      fromCustodian: senderAddr,
      toCustodian: newCustodian,
      timestamp: timestamp,
      actionReason: actionReason,
    })

    this.custodyRecords(custodyKey).value = clone(custodyEntry)
    this.custodyCounts(idStr).value = currentCount + Uint64(1)

    // Emit ARC-28 Event
    emit('CustodyTransferred', evidenceId, senderAddr, newCustodian, actionReason)
  }

  /**
   * Get total custody transitions count for an evidence item.
   *
   * @param evidenceId Evidence identifier
   */
  @arc4.abimethod({ readonly: true })
  public getCustodyCount(evidenceId: arc4.Str): uint64 {
    const idStr = evidenceId.native
    assert(this.evidenceRecords(idStr).exists, 'Evidence record does not exist')
    return this.custodyCounts(idStr).value
  }

  /**
   * Get specific custody transition entry by index.
   *
   * @param evidenceId Evidence identifier
   * @param index Transition index (0-based)
   */
  @arc4.abimethod({ readonly: true })
  public getCustodyEntry(evidenceId: arc4.Str, index: uint64): CustodyRecord {
    const idStr = evidenceId.native
    const custodyKey = idStr + ':' + index.toString()
    assert(this.custodyRecords(custodyKey).exists, 'Custody entry does not exist')
    return clone(this.custodyRecords(custodyKey).value)
  }
}
