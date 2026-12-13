-- CreateEnum
CREATE TYPE "PackageModerationStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "DisputeStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('HELD_ESCROW', 'ELIGIBLE', 'PROCESSING', 'PAID', 'FAILED');

-- AlterTable
ALTER TABLE "inquiries" ADD COLUMN     "providerNotes" TEXT,
ADD COLUMN     "respondedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "packages" ADD COLUMN     "moderationNotes" TEXT,
ADD COLUMN     "moderationStatus" "PackageModerationStatus" NOT NULL DEFAULT 'APPROVED';

-- AlterTable
ALTER TABLE "providers" ADD COLUMN     "avgRating" DECIMAL(3,2) NOT NULL DEFAULT 0,
ADD COLUMN     "avgResponseMinutes" INTEGER,
ADD COLUMN     "bankAccountHolder" TEXT,
ADD COLUMN     "bankAccountNumber" TEXT,
ADD COLUMN     "bankIfsc" TEXT,
ADD COLUMN     "baseCity" TEXT,
ADD COLUMN     "destinationsCovered" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "gstin" TEXT,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "maxGroupCapacity" INTEGER,
ADD COLUMN     "panNumber" TEXT,
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "specializations" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "suspensionReason" TEXT,
ADD COLUMN     "totalReviews" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tourismLicenseNo" TEXT,
ADD COLUMN     "upiId" TEXT,
ADD COLUMN     "yearsInBusiness" INTEGER;

-- AlterTable
ALTER TABLE "reviews" ADD COLUMN     "communicationRating" INTEGER,
ADD COLUMN     "guideRating" INTEGER,
ADD COLUMN     "providerId" TEXT,
ADD COLUMN     "providerRating" INTEGER,
ADD COLUMN     "providerRepliedAt" TIMESTAMP(3),
ADD COLUMN     "providerReply" TEXT,
ADD COLUMN     "safetyRating" INTEGER,
ADD COLUMN     "valueRating" INTEGER;

-- CreateTable
CREATE TABLE "platform_reviews" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookingId" TEXT,
    "rating" INTEGER NOT NULL,
    "npsScore" INTEGER,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "comment" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "package_faqs" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "package_faqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_payouts" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "grossAmount" DECIMAL(10,2) NOT NULL,
    "commissionAmount" DECIMAL(10,2) NOT NULL,
    "tdsAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "netPayoutAmount" DECIMAL(10,2) NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'HELD_ESCROW',
    "eligibleAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "utrNumber" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispute_tickets" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "DisputeStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNotes" TEXT,
    "refundAmount" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dispute_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_reviews_bookingId_key" ON "platform_reviews"("bookingId");

-- CreateIndex
CREATE INDEX "platform_reviews_userId_idx" ON "platform_reviews"("userId");

-- CreateIndex
CREATE INDEX "platform_reviews_isPublished_createdAt_idx" ON "platform_reviews"("isPublished", "createdAt");

-- CreateIndex
CREATE INDEX "package_faqs_packageId_isPublished_idx" ON "package_faqs"("packageId", "isPublished");

-- CreateIndex
CREATE INDEX "package_faqs_providerId_idx" ON "package_faqs"("providerId");

-- CreateIndex
CREATE INDEX "package_faqs_userId_idx" ON "package_faqs"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_payouts_bookingId_key" ON "provider_payouts"("bookingId");

-- CreateIndex
CREATE INDEX "provider_payouts_providerId_status_idx" ON "provider_payouts"("providerId", "status");

-- CreateIndex
CREATE INDEX "provider_payouts_status_eligibleAt_idx" ON "provider_payouts"("status", "eligibleAt");

-- CreateIndex
CREATE UNIQUE INDEX "dispute_tickets_referenceCode_key" ON "dispute_tickets"("referenceCode");

-- CreateIndex
CREATE INDEX "dispute_tickets_providerId_status_idx" ON "dispute_tickets"("providerId", "status");

-- CreateIndex
CREATE INDEX "dispute_tickets_status_createdAt_idx" ON "dispute_tickets"("status", "createdAt");

-- CreateIndex
CREATE INDEX "dispute_tickets_userId_idx" ON "dispute_tickets"("userId");

-- CreateIndex
CREATE INDEX "dispute_tickets_bookingId_idx" ON "dispute_tickets"("bookingId");

-- CreateIndex
CREATE INDEX "admin_audit_logs_adminId_createdAt_idx" ON "admin_audit_logs"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "admin_audit_logs_targetType_targetId_idx" ON "admin_audit_logs"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "app_notifications_userId_isRead_createdAt_idx" ON "app_notifications"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "packages_moderationStatus_isActive_idx" ON "packages"("moderationStatus", "isActive");

-- CreateIndex
CREATE INDEX "reviews_providerId_createdAt_idx" ON "reviews"("providerId", "createdAt");

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_reviews" ADD CONSTRAINT "platform_reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_reviews" ADD CONSTRAINT "platform_reviews_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_faqs" ADD CONSTRAINT "package_faqs_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_faqs" ADD CONSTRAINT "package_faqs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "package_faqs" ADD CONSTRAINT "package_faqs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_payouts" ADD CONSTRAINT "provider_payouts_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_payouts" ADD CONSTRAINT "provider_payouts_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispute_tickets" ADD CONSTRAINT "dispute_tickets_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispute_tickets" ADD CONSTRAINT "dispute_tickets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispute_tickets" ADD CONSTRAINT "dispute_tickets_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_notifications" ADD CONSTRAINT "app_notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
