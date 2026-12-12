'use client';

import { Button } from '@dashboard/ui';
import { Archive, Trash2 } from 'lucide-react';

export const ProjectArchiveConfirmation = ({
  name,
  action = 'archive',
  busy = false,
  onConfirm,
  onCancel,
}: {
  name: string;
  action?: 'archive' | 'delete';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <div
    role="group"
    aria-label={
      action === 'delete' ? 'Подтверждение удаления' : 'Подтверждение архивации'
    }
    className="w-full min-w-0 space-y-4 p-1 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0">
    <div className="flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        {action === 'delete' ? (
          <Trash2 className="size-5" aria-hidden="true" />
        ) : (
          <Archive className="size-5" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 space-y-1">
        <h3 className="text-sm font-semibold text-foreground">
          {action === 'delete'
            ? 'Удалить проект окончательно?'
            : 'Переместить в архив?'}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {action === 'delete'
            ? `Проект «${name}», его задачи и другие данные будут удалены без возможности восстановления.`
            : `Проект «${name}» можно будет восстановить в течение 30 дней. После этого его задачи и сообщения будут удалены.`}
        </p>
      </div>
    </div>
    <div className="flex justify-end gap-2 border-t border-border pt-3">
      <Button
        type="button"
        variant="outline"
        className="rounded-sm"
        disabled={busy}
        onClick={onCancel}>
        Отмена
      </Button>
      <Button
        type="button"
        variant="destructive"
        className="rounded-sm"
        disabled={busy}
        onClick={onConfirm}>
        {busy
          ? action === 'delete'
            ? 'Удаление…'
            : 'Перемещение…'
          : action === 'delete'
            ? 'Удалить окончательно'
            : 'В архив'}
      </Button>
    </div>
  </div>
);
