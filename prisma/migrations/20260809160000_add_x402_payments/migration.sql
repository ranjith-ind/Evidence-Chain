-- AlterTable
ALTER TABLE "verification_records" ADD COLUMN IF NOT EXISTS "paymentTxId" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "x402_payments" (
    "id" TEXT NOT NULL,
    "paymentTxId" TEXT NOT NULL,
    "paymentReference" TEXT NOT NULL,
    "evidenceId" TEXT NOT NULL,
    "payerAddress" TEXT NOT NULL,
    "amountMicroAlgos" BIGINT NOT NULL,
    "recipientAddress" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CONSUMED',
    "consumedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verificationRecordId" TEXT,

    CONSTRAINT "x402_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "x402_payments_paymentTxId_key" ON "x402_payments"("paymentTxId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "x402_payments_paymentReference_key" ON "x402_payments"("paymentReference");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'x402_payments_evidenceId_fkey') THEN
        ALTER TABLE "x402_payments" ADD CONSTRAINT "x402_payments_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "evidence"("evidenceId") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'x402_payments_verificationRecordId_fkey') THEN
        ALTER TABLE "x402_payments" ADD CONSTRAINT "x402_payments_verificationRecordId_fkey" FOREIGN KEY ("verificationRecordId") REFERENCES "verification_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
