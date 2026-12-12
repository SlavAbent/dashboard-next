import { tw } from '@dashboard/tailwind';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@dashboard/ui';
import { cn } from '@lib/cn';
import { CheckIcon, CircleIcon, EllipsisVerticalIcon } from 'lucide-react';
import type { DragEvent } from 'react';

import type { Task } from '@/entities/task';
import { calendarItemPriorityClass } from '@/widgets/calendar/lib/calendarItemStyles';
import { isTaskOverdue } from '@/widgets/calendar/lib/calendarTasks';
import { CalendarItemContent } from '@/widgets/calendar/ui/calendarItemContent';

type CalendarTaskItemProps = {
  task: Task;
  onEdit: (taskId: string) => void;
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  draggable?: boolean;
};

export const CalendarTaskItem = ({
  task,
  onEdit,
  onToggle,
  onDelete,
  draggable = true,
}: CalendarTaskItemProps) => {
  const hasHighlightedBorder =
    task.priority === 'high' || task.priority === 'critical';

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/x-dashboard-task-id', task.id);
  };

  return (
    <div
      draggable={draggable}
      onDragStart={handleDragStart}
      title={draggable ? 'Drag to another day or folder' : undefined}
      data-task-id={task.id}
      data-overdue={isTaskOverdue(task) || undefined}
      className={cn(
        tw`
          flex
          min-w-0
          shrink-0
          items-stretch
          rounded-sm
          border
          text-xs
          shadow-sm
          transition-colors
        `,
        calendarItemPriorityClass[task.priority],
        task.completed && 'opacity-60',
        hasHighlightedBorder && 'border-destructive ring-1 ring-destructive/20'
      )}>
      <button
        type="button"
        onClick={() => onEdit(task.id)}
        className="flex min-w-0 flex-1 flex-col items-stretch px-2 py-1.5 text-left">
        <CalendarItemContent
          title={task.text}
          startDate={task.startDate}
          endDate={task.endDate}
          priority={task.priority}
          completed={task.completed}
        />
      </button>
      <button
        type="button"
        aria-label={
          task.completed ? `Reopen ${task.text}` : `Complete ${task.text}`
        }
        aria-pressed={task.completed}
        onClick={() => onToggle(task.id)}
        className="m-1 flex w-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-background/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        {task.completed ? (
          <CheckIcon className="size-4" aria-hidden="true" />
        ) : (
          <CircleIcon className="size-4" aria-hidden="true" />
        )}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${task.text}`}
          className={tw`
            m-1
            flex
            w-6
            shrink-0
            items-center
            justify-center
            rounded-sm
            hover:bg-background/40
          `}>
          <EllipsisVerticalIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem onClick={() => onEdit(task.id)}>
            Move / schedule
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(task.id)}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
