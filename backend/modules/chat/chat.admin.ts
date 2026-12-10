import type { SessionUser } from '../../shared/auth/session.ts';

export type ChatAdminResolver = (user: SessionUser) => boolean;

export const createChatAdminResolver = (
  adminEmails: readonly string[]
): ChatAdminResolver => {
  const normalizedEmails = new Set(
    adminEmails.map((email) => email.trim().toLowerCase()).filter(Boolean)
  );

  return (user) =>
    Boolean(user.email && normalizedEmails.has(user.email.toLowerCase()));
};

export const isChatRoomApprovalAuthority = createChatAdminResolver([
  'abentslava@gmail.com',
]);
