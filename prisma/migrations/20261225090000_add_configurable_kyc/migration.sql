-- CreateEnum
CREATE TYPE "KycDocumentStatus" AS ENUM ('PENDING', 'FLAGGED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "KycUploadStatus" AS ENUM ('INCOMPLETE', 'COMPLETE');

-- AlterTable
ALTER TABLE "KycProfile"
  ADD COLUMN "firmTypeId" TEXT,
  ADD COLUMN "uploadStatus" "KycUploadStatus" NOT NULL DEFAULT 'INCOMPLETE';

-- CreateTable
CREATE TABLE "KycFirmType" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycFirmType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycDocumentType" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "requiresNumber" BOOLEAN NOT NULL DEFAULT true,
    "numberLabel" TEXT,
    "numberRegex" TEXT,
    "numberPlaceholder" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycDocumentType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycFirmDocumentRule" (
    "id" TEXT NOT NULL,
    "firmTypeId" TEXT NOT NULL,
    "documentTypeId" TEXT NOT NULL,
    "isMandatory" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycFirmDocumentRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycDocumentSubmission" (
    "id" TEXT NOT NULL,
    "kycProfileId" TEXT NOT NULL,
    "documentTypeId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "docNameSnapshot" TEXT NOT NULL,
    "wasMandatory" BOOLEAN NOT NULL DEFAULT true,
    "documentNumber" TEXT,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "uploadStatus" "KycUploadStatus" NOT NULL DEFAULT 'INCOMPLETE',
    "reviewStatus" "KycDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycDocumentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycDocumentAccessLog" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "viewerUserId" TEXT NOT NULL,
    "viewerRole" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'VIEW_SIGNED_URL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KycDocumentAccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KycFirmType_code_key" ON "KycFirmType"("code");

-- CreateIndex
CREATE UNIQUE INDEX "KycDocumentType_code_key" ON "KycDocumentType"("code");

-- CreateIndex
CREATE INDEX "KycFirmDocumentRule_firmTypeId_idx" ON "KycFirmDocumentRule"("firmTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "KycFirmDocumentRule_firmTypeId_documentTypeId_key" ON "KycFirmDocumentRule"("firmTypeId", "documentTypeId");

-- CreateIndex
CREATE INDEX "KycDocumentSubmission_kycProfileId_idx" ON "KycDocumentSubmission"("kycProfileId");

-- CreateIndex
CREATE INDEX "KycDocumentSubmission_reviewStatus_idx" ON "KycDocumentSubmission"("reviewStatus");

-- CreateIndex
CREATE INDEX "KycDocumentSubmission_uploadStatus_idx" ON "KycDocumentSubmission"("uploadStatus");

-- CreateIndex
CREATE UNIQUE INDEX "KycDocumentSubmission_kycProfileId_documentTypeId_version_key" ON "KycDocumentSubmission"("kycProfileId", "documentTypeId", "version");

-- CreateIndex
CREATE INDEX "KycDocumentAccessLog_documentId_idx" ON "KycDocumentAccessLog"("documentId");

-- CreateIndex
CREATE INDEX "KycDocumentAccessLog_viewerUserId_idx" ON "KycDocumentAccessLog"("viewerUserId");

-- CreateIndex
CREATE INDEX "KycDocumentAccessLog_createdAt_idx" ON "KycDocumentAccessLog"("createdAt");

-- AddForeignKey
ALTER TABLE "KycProfile" ADD CONSTRAINT "KycProfile_firmTypeId_fkey" FOREIGN KEY ("firmTypeId") REFERENCES "KycFirmType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycFirmDocumentRule" ADD CONSTRAINT "KycFirmDocumentRule_firmTypeId_fkey" FOREIGN KEY ("firmTypeId") REFERENCES "KycFirmType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycFirmDocumentRule" ADD CONSTRAINT "KycFirmDocumentRule_documentTypeId_fkey" FOREIGN KEY ("documentTypeId") REFERENCES "KycDocumentType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycDocumentSubmission" ADD CONSTRAINT "KycDocumentSubmission_kycProfileId_fkey" FOREIGN KEY ("kycProfileId") REFERENCES "KycProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycDocumentSubmission" ADD CONSTRAINT "KycDocumentSubmission_documentTypeId_fkey" FOREIGN KEY ("documentTypeId") REFERENCES "KycDocumentType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycDocumentAccessLog" ADD CONSTRAINT "KycDocumentAccessLog_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "KycDocumentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
