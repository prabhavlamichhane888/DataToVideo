-- AlterEnum
BEGIN;
CREATE TYPE "ProjectStatus_new" AS ENUM ('DRAFT', 'AWAITING_PAYMENT', 'QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING', 'COMPLETED', 'FAILED', 'PAUSED', 'CANCELLED');
ALTER TABLE "Project" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Project" ALTER COLUMN "status" TYPE "ProjectStatus_new" USING ("status"::text::"ProjectStatus_new");
ALTER TYPE "ProjectStatus" RENAME TO "ProjectStatus_old";
ALTER TYPE "ProjectStatus_new" RENAME TO "ProjectStatus";
DROP TYPE "ProjectStatus_old";
ALTER TABLE "Project" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
COMMIT;

-- DropForeignKey
ALTER TABLE "RenderJob" DROP CONSTRAINT "RenderJob_projectId_fkey";

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "failureReason" TEXT,
ADD COLUMN     "progress" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "stage" TEXT NOT NULL DEFAULT 'Queued';

-- DropTable
DROP TABLE "RenderJob";

-- DropEnum
DROP TYPE "RenderJobStatus";

