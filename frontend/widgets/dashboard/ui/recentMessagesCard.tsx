import { getChatMessages } from '@dashboard/chat';
import { TypographyP } from '@dashboard/ui';
import { TypographySmall } from '@dashboard/ui';
import { formatRelativeTime } from '@lib/formatRelativeTime';
import Link from 'next/link';

import { DashboardCard } from './dashboardCard';

const RECENT_MESSAGES_LIMIT = 3;

export const RecentMessagesCard = async () => {
  const messages = await getChatMessages();

  const recentMessages = [...messages]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, RECENT_MESSAGES_LIMIT);
  const hiddenMessagesCount = Math.max(
    0,
    messages.length - recentMessages.length
  );

  return (
    <DashboardCard title="Recent chat messages">
      <ul className="flex min-h-0 flex-col gap-1 overflow-hidden">
        {recentMessages.map((message) => {
          const authorName = message.author
            ? `${message.author.firstName} ${message.author.lastName}`
            : 'Unknown user';

          return (
            <li key={message.id}>
              <Link
                href={`/chat?messageId=${message.id}`}
                className="interactive-hover flex min-w-0 flex-col gap-0.5 rounded-sm px-2 py-1">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <TypographySmall
                    text={authorName}
                    className="min-w-0 truncate"
                  />
                  <TypographySmall
                    text={formatRelativeTime(message.createdAt)}
                    className="text-muted-foreground shrink-0 text-xs! font-normal"
                  />
                </div>
                <TypographyP
                  text={message.text}
                  className="truncate text-sm leading-5!"
                />
              </Link>
            </li>
          );
        })}

        {recentMessages.length === 0 && (
          <TypographySmall
            text="No messages yet"
            className="text-muted-foreground"
          />
        )}
        {hiddenMessagesCount > 0 && (
          <TypographySmall
            text={`+${hiddenMessagesCount} more messages`}
            className="text-muted-foreground px-2 text-xs! font-normal"
          />
        )}
      </ul>
    </DashboardCard>
  );
};
