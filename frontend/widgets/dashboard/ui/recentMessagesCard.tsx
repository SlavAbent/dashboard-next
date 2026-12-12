import { getRecentChatMessages } from '@dashboard/chat/server';
import { TypographyP } from '@dashboard/ui';
import { TypographySmall } from '@dashboard/ui';
import { formatRelativeTime } from '@lib/formatRelativeTime';
import Link from 'next/link';

import { DashboardCard } from './dashboardCard';

export const RecentMessagesCard = async ({
  compact = false,
}: {
  compact?: boolean;
}) => {
  const recentMessages = await getRecentChatMessages();

  return (
    <DashboardCard title="Recent chat messages">
      <ul
        className={`flex min-h-0 flex-col overflow-hidden ${compact ? 'gap-0.5' : 'gap-1'}`}>
        {recentMessages.map((message) => {
          const authorName = message.author
            ? `${message.author.firstName} ${message.author.lastName}`
            : 'Unknown user';

          return (
            <li key={message.id}>
              <Link
                href={`/chat?roomId=${message.roomId}&messageId=${message.id}`}
                className={`interactive-hover flex min-w-0 flex-col rounded-sm ${compact ? 'gap-0 px-1 py-0.5' : 'gap-0.5 px-2 py-1'}`}>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <TypographySmall
                    text={authorName}
                    className={`min-w-0 truncate ${compact ? 'text-[10px]!' : ''}`}
                  />
                  <TypographySmall
                    text={formatRelativeTime(message.createdAt)}
                    className={`shrink-0 font-normal text-muted-foreground ${compact ? 'text-[9px]!' : 'text-xs!'}`}
                  />
                </div>
                <TypographyP
                  text={`${message.roomName}: ${message.text}`}
                  className={
                    compact
                      ? 'truncate text-[10px] leading-3!'
                      : 'truncate text-sm leading-5!'
                  }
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
      </ul>
    </DashboardCard>
  );
};
