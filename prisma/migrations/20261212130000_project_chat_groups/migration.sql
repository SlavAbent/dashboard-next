CREATE TABLE "ProjectChatGroup" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectChatGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProjectChatGroupMember" (
    "groupId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectChatGroupMember_pkey" PRIMARY KEY ("groupId", "userId")
);

ALTER TABLE "ProjectMessage" ADD COLUMN "groupId" TEXT;

CREATE UNIQUE INDEX "ProjectChatGroup_id_projectId_key" ON "ProjectChatGroup"("id", "projectId");
CREATE INDEX "ProjectChatGroup_projectId_createdAt_idx" ON "ProjectChatGroup"("projectId", "createdAt");
CREATE INDEX "ProjectMessage_groupId_createdAt_idx" ON "ProjectMessage"("groupId", "createdAt");
CREATE INDEX "ProjectChatGroupMember_userId_idx" ON "ProjectChatGroupMember"("userId");

ALTER TABLE "ProjectChatGroup" ADD CONSTRAINT "ProjectChatGroup_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectChatGroup" ADD CONSTRAINT "ProjectChatGroup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectChatGroupMember" ADD CONSTRAINT "ProjectChatGroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectChatGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectChatGroupMember" ADD CONSTRAINT "ProjectChatGroupMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectMessage" ADD CONSTRAINT "ProjectMessage_groupId_projectId_fkey" FOREIGN KEY ("groupId", "projectId") REFERENCES "ProjectChatGroup"("id", "projectId") ON DELETE CASCADE ON UPDATE CASCADE;
