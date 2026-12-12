ALTER TABLE "TaskFolder" ADD COLUMN "createdAt" TIMESTAMP(3);
ALTER TABLE "TaskFolder" ADD COLUMN "createdAtEstimated" BOOLEAN NOT NULL DEFAULT false;
UPDATE "TaskFolder" SET "createdAt" = CURRENT_TIMESTAMP, "createdAtEstimated" = true;
ALTER TABLE "TaskFolder" ALTER COLUMN "createdAt" SET NOT NULL;
ALTER TABLE "TaskFolder" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP;
