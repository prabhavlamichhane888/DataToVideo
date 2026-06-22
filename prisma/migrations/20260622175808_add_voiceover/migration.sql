-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "voiceoverUrl" TEXT,
ADD COLUMN     "voiceoverVolume" DOUBLE PRECISION NOT NULL DEFAULT 1.0;
