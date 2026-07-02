-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dodoCustomerId" TEXT;

-- CreateTable
CREATE TABLE "DodoEvent" (
    "id" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DodoEvent_pkey" PRIMARY KEY ("id")
);
