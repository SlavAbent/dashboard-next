import { AnalogClock, DigitalClock } from '@dashboard/clock';
import { PomodoroPanel } from '@dashboard/pomodoro';
import { CircleProgress } from '@dashboard/ui';
import { CurrentWeather, WeatherPreview } from '@dashboard/weather';
import type { ReactNode } from 'react';

type WidgetPreviewProps = {
  widgetId: string;
};

const PreviewCardContent = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-hidden p-2 text-card-foreground">
    <h4 className="truncate text-left text-[10px] leading-4 font-semibold">
      {title}
    </h4>
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {children}
    </div>
  </div>
);

const BoardOverviewPreview = () => (
  <PreviewCardContent title="Board overview">
    <div className="flex min-h-0 flex-col gap-2">
      {[
        { name: 'Planning', count: '2/5', width: '40%', color: '#B1AB1D' },
        { name: 'Upcoming', count: '1/4', width: '25%', color: '#6884FD' },
      ].map((column) => (
        <div key={column.name} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-[8px] leading-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: column.color }}
              />
              <span className="truncate">{column.name}</span>
            </div>
            <span className="shrink-0 text-muted-foreground">
              {column.count}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: column.width, backgroundColor: column.color }}
            />
          </div>
        </div>
      ))}
      <span className="text-[8px] leading-3 text-muted-foreground">
        +1 more
      </span>
    </div>
  </PreviewCardContent>
);

const TaskProgressPreview = () => (
  <PreviewCardContent title="Tasks progress">
    <div className="flex min-h-0 flex-1 items-center justify-center gap-3">
      {[
        {
          label: 'Done',
          count: '8 tasks',
          percent: 68,
          color: 'text-emerald-500',
        },
        {
          label: 'Undone',
          count: '4 tasks',
          percent: 32,
          color: 'text-amber-500',
        },
      ].map((ring) => (
        <div key={ring.label} className="flex flex-col items-center gap-1">
          <div className="relative flex size-14 shrink-0 items-center justify-center">
            <CircleProgress
              progress={ring.percent / 100}
              size={{ width: 56, height: 56 }}
              strokeWidth={5}
              className={ring.color}
            />
            <span className="absolute text-[9px] font-semibold tabular-nums">
              {ring.count}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {ring.label}
          </span>
        </div>
      ))}
    </div>
  </PreviewCardContent>
);

const RecentTasksPreview = () => (
  <PreviewCardContent title="Recent tasks">
    <ul className="flex min-h-0 flex-col gap-1 overflow-hidden">
      {[
        ['Prepare sprint plan', 'Edited 20 min ago'],
        ['Review dashboard', 'Added yesterday'],
        ['Write release notes', 'Added 2 days ago'],
      ].map(([task, time]) => (
        <li
          key={task}
          className="flex min-w-0 items-center justify-between gap-2 rounded-sm px-1.5 py-1">
          <span className="min-w-0 truncate text-[8px] leading-3">{task}</span>
          <span className="shrink-0 text-[7px] font-normal text-muted-foreground">
            {time}
          </span>
        </li>
      ))}
    </ul>
  </PreviewCardContent>
);

const RecentMessagesPreview = () => (
  <PreviewCardContent title="Recent chat messages">
    <ul className="flex min-h-0 flex-col gap-1 overflow-hidden">
      {[
        ['Alex Morgan', 'Planning: The draft is ready', '2 min ago'],
        ['Sam Lee', 'Team: Thanks, I will review it', '1 hr ago'],
      ].map(([author, message, time]) => (
        <li
          key={author}
          className="flex min-w-0 flex-col gap-0.5 rounded-sm px-1.5 py-1">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="truncate text-[8px] leading-3 font-medium">
              {author}
            </span>
            <span className="shrink-0 text-[7px] font-normal text-muted-foreground">
              {time}
            </span>
          </div>
          <span className="truncate text-[8px] leading-3">{message}</span>
        </li>
      ))}
    </ul>
  </PreviewCardContent>
);

export const WidgetPreview = ({ widgetId }: WidgetPreviewProps) => {
  switch (widgetId) {
    case 'clock':
      return (
        <div
          aria-hidden="true"
          className="flex h-full items-center justify-center overflow-hidden">
          <DigitalClock className="text-3xl!" />
        </div>
      );
    case 'analog-clock':
      return (
        <div
          aria-hidden="true"
          className="flex h-full items-center justify-center">
          <AnalogClock />
        </div>
      );
    case 'pomodoro':
      return (
        <div
          aria-hidden="true"
          inert
          className="pointer-events-none flex h-full items-center justify-center">
          <PomodoroPanel compact />
        </div>
      );
    case 'weather':
      return (
        <div aria-hidden="true" className="h-full overflow-hidden p-2">
          <WeatherPreview />
        </div>
      );
    case 'weather-current':
      return (
        <div
          aria-hidden="true"
          className="flex h-full items-center justify-center p-2">
          <div className="max-w-full overflow-hidden">
            <CurrentWeather />
          </div>
        </div>
      );
    case 'board-overview':
    case 'board-overview-half':
      return <BoardOverviewPreview />;
    case 'task-progress':
    case 'task-progress-medium':
    case 'task-progress-half':
      return <TaskProgressPreview />;
    case 'recent-tasks':
    case 'recent-tasks-medium':
      return <RecentTasksPreview />;
    case 'recent-messages':
    case 'recent-messages-medium':
      return <RecentMessagesPreview />;
    default:
      return null;
  }
};
