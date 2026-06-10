-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "musicUrl" TEXT,
ADD COLUMN     "musicVolume" DOUBLE PRECISION NOT NULL DEFAULT 0.5;
