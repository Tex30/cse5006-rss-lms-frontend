-- AlterTable
ALTER TABLE "metric_snapshots" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'live';
