-- AlterTable
ALTER TABLE "request_logs" ADD COLUMN     "clientId" TEXT NOT NULL DEFAULT 'unknown',
ADD COLUMN     "durationMs" INTEGER,
ADD COLUMN     "feedId" TEXT,
ADD COLUMN     "userAgent" TEXT;

-- CreateTable
CREATE TABLE "metric_snapshots" (
    "id" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalRequests" INTEGER NOT NULL,
    "uniqueClients" INTEGER NOT NULL,
    "feedCount" INTEGER NOT NULL,
    "postCount" INTEGER NOT NULL,
    "errorCount" INTEGER NOT NULL,
    "avgDurationMs" INTEGER,
    "perFeed" JSONB NOT NULL,
    "perClient" JSONB NOT NULL,

    CONSTRAINT "metric_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "metric_snapshots_capturedAt_idx" ON "metric_snapshots"("capturedAt");

-- CreateIndex
CREATE INDEX "request_logs_feedId_idx" ON "request_logs"("feedId");

-- CreateIndex
CREATE INDEX "request_logs_clientId_idx" ON "request_logs"("clientId");

-- AddForeignKey
ALTER TABLE "request_logs" ADD CONSTRAINT "request_logs_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "feeds"("id") ON DELETE SET NULL ON UPDATE CASCADE;
