import { tw } from '@dashboard/tailwind';
import { TypographyP } from '@dashboard/ui';
import { TypographySmall } from '@dashboard/ui';
import { formatRelativeTime } from '@lib/formatRelativeTime';
import { cookies } from 'next/headers';
import Link from 'next/link';

import { getBoard } from '@/entities/board/api/getBoard';

import { DashboardCard } from './dashboardCard';

const RECENT_TASKS_LIMIT = 4;

export const RecentActivityCard = async ({
  compact = false,
}: {
  compact?: boolean;
}) => {
  const { tasks } = await getBoard();
  const projectId = (await cookies()).get('dashboard_project')?.value;

  const recentTasks = [...tasks]
    .sort(
      (a, b) =>
        new Date(b.updatedAt ?? b.createdAt).getTime() -
        new Date(a.updatedAt ?? a.createdAt).getTime()
    )
    .slice(0, compact ? 2 : RECENT_TASKS_LIMIT);
  const hiddenTasksCount = Math.max(0, tasks.length - recentTasks.length);

  return (
    <DashboardCard title="Recent tasks">
      <ul className="flex min-h-0 flex-col gap-1 overflow-hidden">
        {recentTasks.map((task) => {
          const isEdited = task.updatedAt && task.updatedAt !== task.createdAt;

          return (
            <li key={task.id}>
              <Link
                href={`/projects/${encodeURIComponent(projectId ?? '')}/tasks?taskId=${encodeURIComponent(task.id)}`}
                className={tw`
                  interactive-hover
                  flex
                  min-w-0
                  ${compact ? 'flex-col items-start justify-center gap-0' : 'items-center justify-between gap-2'}
                  rounded-sm
                  ${compact ? 'px-1' : 'px-2'}
                  py-1
                `}>
                <TypographyP
                  text={task.text}
                  className={
                    compact
                      ? 'min-w-0 truncate text-xs leading-4!'
                      : 'min-w-0 truncate text-sm leading-5!'
                  }
                />
                <TypographySmall
                  text={`${isEdited ? 'Edited' : 'Added'} ${formatRelativeTime(task.updatedAt ?? task.createdAt)}`}
                  className={tw`
                    max-w-28
                    shrink-0
                    truncate
                    ${compact ? 'max-w-full text-[9px]!' : 'text-xs!'}
                    font-normal
                    text-muted-foreground
                    sm:max-w-none
                  `}
                />
              </Link>
            </li>
          );
        })}

        {recentTasks.length === 0 && (
          <TypographySmall
            text="No tasks yet"
            className="text-muted-foreground"
          />
        )}
        {hiddenTasksCount > 0 && (
          <TypographySmall
            text={`+${hiddenTasksCount} more tasks`}
            className="px-2 text-xs! font-normal text-muted-foreground"
          />
        )}
      </ul>
    </DashboardCard>
  );
};
