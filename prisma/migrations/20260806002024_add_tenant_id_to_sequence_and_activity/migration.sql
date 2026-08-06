/*
  Warnings:

  - Added the required column `tenantId` to the `sequence_enrollments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenantId` to the `sequence_steps` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "sequence_enrollments" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "sequence_steps" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "sequence_enrollments_tenantId_idx" ON "sequence_enrollments"("tenantId");

-- CreateIndex
CREATE INDEX "sequence_steps_tenantId_idx" ON "sequence_steps"("tenantId");

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
